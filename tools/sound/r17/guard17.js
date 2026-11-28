// guard17.js (round seventeen): the record's new fields (exhaust valves, the network's mean state) and opts.cfl's default change no
// solver arithmetic: the same spec through the page before the round (BASE) and now (PAGE), every recorded double compared.
//   SPEC=spec.json BASE=old.html [PAGE=web/index.html] [RPM=..] [PIN=Pa] OUT=results/guard17.json node tools/sound/r17/guard17.js
const fs = require('fs'); const { kernel } = require('./k17.js');
const D = JSON.parse(fs.readFileSync(process.env.SPEC, 'utf8')), s = D.spec, dx = +(process.env.DX || 0.02);
const cases = process.env.RPM ? [[+process.env.RPM, +(process.env.PIN || 0)]] : [[D.plan.idle, 25938], [D.plan.wot[D.plan.wot.length - 1], 0]];
const run = (page, rpm, pIn) => { const WS = kernel(page), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); let r = WS.runSpeed(eng, { rpm, cycles: 4, dx, pIn });
  return WS.runSpeed(eng, { rpm, cycles: 2, dx, state: r.state, record: true, recordCycles: 1, pIn }); };
const out = [];
for (const [rpm, pIn] of cases) {
  const a = run(process.env.BASE, rpm, pIn), b = run(process.env.PAGE || 'web/index.html', rpm, pIn);
  let d = 0, n = 0; const cmp = (x, y) => { for (let i = 0; i < x.length; i++) { n++; if (x[i] !== y[i]) d = Math.max(d, Math.abs(x[i] - y[i]) || 1); } };
  a.rec.outs.forEach((o, j) => ['mdot', 'u', 'T', 'rho'].forEach(k => cmp(o[k], b.rec.outs[j][k]))); cmp(a.rec.angle, b.rec.angle); cmp([a.imep, a.ve], [b.imep, b.ve]);
  const V = b.rec.valves, N = b.rec.net;
  out.push({ rpm, pIn, doubles: n, maxDiff: d, imep: b.imep, valves: V ? V.length : 0, steps: b.rec.angle.length, net: N ? { pipes: N.pipes.length, chain: N.chain.length, nodes: N.nodes.length, ports: N.ports, tails: N.tails, other: N.other } : null });
  console.log(JSON.stringify(out[out.length - 1]));
}
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify({ page: 'web/index.html', base: 'the page before the round', cases: out }, null, 1));
