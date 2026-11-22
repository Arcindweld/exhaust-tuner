// Step 1: one cycle of one cylinder perturbed, the tip pulse and the cylinder for that and the next cycles
// node tools/sound/irregular/perturb.js [rs660|v8json path] [idle|part] [dx]
const { WS, wsndSpeedRun, firingEnergy, pulseCentres } = require('./lib.js');
const which = process.argv[2] || 'rs660', load = process.argv[3] || 'idle', dx = +(process.argv[4] || 0.02);
let s, rpm;
if (which === 'rs660') { s = require('../rs660_stock.js').spec(false); rpm = load === 'idle' ? 1442 : 3000; }
else { s = JSON.parse(require('fs').readFileSync(which, 'utf8')); rpm = load === 'idle' ? (s.idle || 750) : 2500; }
const N = s.opt.phases.length, P = 2, NC = 6;
const e0 = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt);
const o = load === 'idle' ? wsndSpeedRun(WS, e0, rpm, { dx, load: 'none' }, null) : wsndSpeedRun(WS, e0, rpm, { dx, load: 'fixed', pFix: 0.55 * 101325 }, null);
const { cloneState } = require('./lib.js'), state0 = o.y.state, pIn = o.pIn, cen = pulseCentres(o.y.rec, e0);
const G = e0.gas, qxAt = afr => WS.gas.makeGas(afr, s.e.fuel !== 'air').qx;
const qRich = qxAt(s.e.afr / 1.1) / qxAt(s.e.afr), qLean = qxAt(s.e.afr * 1.1) / qxAt(s.e.afr);
const run = mod => { const e = WS.makeEngine(JSON.parse(JSON.stringify(s.e)), s.intake, s.exhaust, s.opt);
  e.e.cyc = Array.from({ length: N }, () => ({})); if (mod) mod(e.e.cyc[0]);
  const st = cloneState(state0); const r = WS.runSpeed(e, { rpm, cycles: NC, dx, state: st, record: true, recordCycles: NC, pIn, cycAt: 0 });
  const cyl = {}; r.history.forEach(h => h.perCyl.forEach((q, k) => { if (q.seq) cyl[k + ':' + q.seq.i] = q; }));
  return { cyl, fir: firingEnergy(r.rec, cen) }; };
const arr = (i, v) => { const a = []; a[i] = v; return a; };
const B = run(null);
const cases = [['burn duration x1.3', c => { c.dur = arr(P, 1.3); }], ['burn duration x0.7', c => { c.dur = arr(P, 0.7); }],
  ['burn 10 deg later', c => { c.ign = arr(P, 10); }], ['burn 10 deg earlier', c => { c.ign = arr(P, -10); }],
  ['combustion 70 %', c => { c.ce = arr(P, 0.7); }], ['combustion 30 %', c => { c.ce = arr(P, 0.3); }], ['misfire (0 %)', c => { c.ce = arr(P, 0); }],
  ['fuel +10 % (heat x' + qRich.toFixed(3) + ')', c => { c.q = arr(P, qRich); }], ['fuel -10 % (heat x' + qLean.toFixed(3) + ')', c => { c.q = arr(P, qLean); }],
  ['trapped air +10 %', c => { c.air = arr(P, 1.1); }], ['trapped air -10 %', c => { c.air = arr(P, 0.9); }],
  ['residual +30 %', c => { c.res = arr(P, 1.3); }], ['residual -30 %', c => { c.res = arr(P, 0.7); }]];
// cylinder 0's firing in sequence cycle i: the tip window whose centre follows its exhaust opening in that cycle
const firOf = (R, i) => { const cyc0 = R.cyl['0:' + i]; return R.fir.filter(f => f.j === 0); };
const b0 = B.cyl['0:' + P];
const pct = (a, b) => (100 * (a / b - 1)).toFixed(1);
const rows = [];
const fz = R => R.fir.filter(f => f.j === cen.indexOf(Math.min(...cen)) || true);
for (const [name, mod] of cases) { const R = run(mod), L = [];
  for (let i = P - 1; i <= P + 2; i++) { const a = R.cyl['0:' + i], b = B.cyl['0:' + i]; if (!a || !b) continue;
    L.push({ i: i - P, imep: pct(a.imep, b.imep), pEvo: pct(a.pEvo, b.pEvo), tEvo: (a.tEvo - b.tEvo).toFixed(0), mTrap: pct(a.seq.m, b.seq.m), resid: ((1 - a.seq.x) - (1 - b.seq.x)).toFixed(4), xEx: (a.xEx - b.xEx).toFixed(3) }); }
  // tip pulses: every firing window, ratio to the baseline's same window
  const T = R.fir.map((f, q) => ({ at: f.at, j: f.j, r: f.e / B.fir[q].e }));
  rows.push({ name, cyl: L, tip: T.map(z => ({ at: Math.round(z.at), cylOrder: z.j, pct: +(100 * (z.r - 1)).toFixed(1) })) });
  console.error(name, 'done'); }
console.log(JSON.stringify({ which, load, rpm, pIn: Math.round(pIn), dx, centres: cen, evo: e0.evo, phases: e0.phases, base: { imep: b0.imep, pEvo: b0.pEvo, tEvo: b0.tEvo, mTrap: b0.seq.m, resid: 1 - b0.seq.x }, qRich, qLean, rows }, null, 1));
