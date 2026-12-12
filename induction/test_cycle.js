// Tests for induction/cycle.js. Run: node induction/test_cycle.js
const C = require('./cycle.js')(), F = require('./fuel.js')().FUELS;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
// a GM LS1 at peak power (5.7 L, 99 × 92 mm, 10.25:1), wide open, lambda 0.874
const ls1 = { ccTotal: 5665, cyl: 8, boreMm: 99, strokeMm: 92, cr: 10.25, rpm: 5600, mapKpa: 100, intakeC: 40, ve: 0.9, lambda: 0.874, ivcAbdc: 55 };
const run = (o, f) => C.analyse(Object.assign({}, ls1, o || {}, { fuel: F[f || 'g93'] }));
// against ECU Lab's own table for this engine (docs/accuracy.md: 29.4° timing, 59 bar peak, 757 °C EGT at peak power)
{
  const r = run();
  ok(Math.abs(r.spark - 29.4) < 5, 'LS1 at 5600: spark ' + r.spark.toFixed(1) + '° (ECU Lab 29.4°; this port has no bore flame factor or cam fit)');
  ok(Math.abs(r.peakBar - 59) / 59 < 0.1, 'peak cylinder pressure ' + r.peakBar.toFixed(1) + ' bar (ECU Lab 59)');
  ok(Math.abs(r.egtC - 757) < 60, 'exhaust ' + r.egtC.toFixed(0) + ' °C (ECU Lab 757)');
  ok(r.evoKpa > 350 && r.evoKpa < 600, 'cylinder at exhaust opening ' + (r.evoKpa / 100).toFixed(2) + ' bar (3.5–6 × manifold)');
  ok(r.mbt > 20 && r.mbt < 35, 'best-torque spark ' + r.mbt.toFixed(1) + '° BTDC: 50% burned at 8.5° ATDC');
}
// a stock 10:1 engine on 91 is knock-limited in the midrange and not at the top (ECU Lab's README, and real calibrations)
{
  const lo = run({ rpm: 2000 }, 'g91'), hi = run({}, 'g91');
  ok(lo.knockLimited && !hi.knockLimited, 'on 91: knock-limited at 2000 rpm (limit ' + lo.kls.toFixed(1) + '° against best torque ' + lo.mbt.toFixed(1) + '°), not at 5600');
}
// octane ranks: 91 < 93 < 100, and E85 resists knock like a race fuel
{
  const k = f => run({ rpm: 2500 }, f).kls;
  ok(k('g91') < k('g93') && k('g93') < k('r100'), 'knock limit at 2500 rpm: 91 ' + k('g91').toFixed(1) + '°, 93 ' + k('g93').toFixed(1) + '°, 100 ' + k('r100').toFixed(1) + '°');
  ok(k('e85') > k('g93') + 3, 'E85 ' + k('e85').toFixed(1) + '°');
  ok(run({}, 'e85').egtC < run({}, 'g93').egtC, 'E85 runs a cooler exhaust (its charge cooling): ' + run({}, 'e85').egtC.toFixed(0) + ' vs ' + run({}, 'g93').egtC.toFixed(0) + ' °C');
}
// boost and charge temperature pull the limit in; an intercooler and direct injection push it out
{
  const b = x => run({ cr: 9.5, lambda: 0.8, rpm: 4000, mapKpa: 100 + x, empKpa: 100 + 1.2 * x, intakeC: 50 });
  ok(b(0).kls > b(50).kls && b(50).kls > b(100).kls, 'boost: limit ' + [0, 50, 100].map(x => b(x).kls.toFixed(1)).join(', ') + '° at 0, 0.5, 1 bar');
  ok(b(100).peakBar > b(0).peakBar, 'and peak pressure rises: ' + b(0).peakBar.toFixed(0) + ' → ' + b(100).peakBar.toFixed(0) + ' bar');
  const hot = run({ rpm: 3000, intakeC: 70 }), cold = run({ rpm: 3000, intakeC: 30 });
  ok(cold.kls > hot.kls + 2, 'a 40 °C cooler charge: limit ' + hot.kls.toFixed(1) + '° → ' + cold.kls.toFixed(1) + '°');
  ok(run({ rpm: 3000, direct: true }).kls > run({ rpm: 3000 }).kls, 'direct injection cools the cylinder\'s own air and holds off knock');
  // spark held back from best torque costs work, and more of it with more boost
  ok(b(100).imepLossPct > b(50).imepLossPct && b(50).imepLossPct >= b(0).imepLossPct, 'work lost to the knock retard: ' + [0, 50, 100].map(x => b(x).imepLossPct.toFixed(1) + '%').join(', '));
}
// more compression knocks sooner
ok(run({ cr: 11.5, rpm: 3000 }).kls < run({ cr: 9.5, rpm: 3000 }).kls, 'compression 11.5 vs 9.5: ' + run({ cr: 11.5, rpm: 3000 }).kls.toFixed(1) + '° vs ' + run({ cr: 9.5, rpm: 3000 }).kls.toFixed(1) + '°');
console.log(fails ? 'FAILS: ' + fails : 'all passed'); process.exit(fails ? 1 : 0);
