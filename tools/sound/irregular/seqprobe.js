// the sequence run in Node: statistics of the cylinders' cycles, the speed and the tip, for one design
// node tools/sound/irregular/seqprobe.js rs660|spec.json n [dx] [seed] [out.json]
const { WS, wsndSpeedRun, wsndSeqRun, SND_SEQ } = require('./lib.js');
const which = process.argv[2] || 'rs660', n = +(process.argv[3] || 10), dx = +(process.argv[4] || 0.02), seed = +(process.argv[5] || 777), outp = process.argv[6];
let s, rpm, J;
if (which === 'rs660') { s = require('../rs660_stock.js').spec(false); rpm = 1442; J = 0.255 / 2.5e-3 * 0.66e-3; }
else { s = JSON.parse(require('fs').readFileSync(which, 'utf8')); rpm = s.idle || 750; const e = s.e; J = 0.255 / 2.5e-3 * Math.PI / 4 * e.bore * e.bore * e.stroke * s.opt.phases.length; }
const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); const t0 = Date.now();
const o = wsndSpeedRun(WS, eng, rpm, { dx, load: 'none' }, null); const t1 = Date.now();
const Q = wsndSeqRun(WS, eng, { state: o.y.state, pIn: o.pIn, rpm, n, seed, dx, J, M: SND_SEQ }, m => { if (m.c % 5 === 0) process.stderr.write('cycle ' + m.c + '/' + m.n + '\n'); });
const mean = a => a.reduce((p, q) => p + q, 0) / a.length, sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
const acf = (v, L = 4) => { const m = mean(v), d = v.map(x => x - m), s2 = d.reduce((p, q) => p + q * q, 0); return Array.from({ length: L }, (_, k) => +(d.slice(0, -k - 1).reduce((p, q, i) => p + q * d[i + k + 1], 0) / s2).toFixed(3)); };
const cyl = Q.cyl.filter(c => c.i >= SND_SEQ.xf), im = cyl.map(c => c.imep), byK = {}; cyl.forEach(c => { (byK[c.k] = byK[c.k] || []).push(c); });
const fir = cyl.slice().sort((a, b) => a.i - b.i || eng.phases[a.k] - eng.phases[b.k]).map(c => c.imep);
const res = { which, n, dx, rpm, pIn: Math.round(o.pIn), msConverge: t1 - t0, msSeq: Q.ms, sens: Q.sens, ctl: Q.ctl, fuel: Q.fuel,
  xb: +mean(cyl.map(c => c.xb)).toFixed(4), covPred: +mean(cyl.map(c => c.cov)).toFixed(4), pWeakPred: +mean(cyl.map(c => c.p)).toFixed(4), weakDrawn: cyl.filter(c => c.ce < 0.999).length / cyl.length,
  imepMean: mean(im), imepCov: sd(im) / Math.abs(mean(im)), weak70: im.filter(x => x < 0.7 * mean(im)).length / im.length,
  lagCyl: Object.values(byK).map(a => acf(a.map(c => c.imep), 2)), lagFiring: acf(fir, 4),
  rpm: Q.per.map(p => +p.rpm.toFixed(1)), p: Q.per.map(p => Math.round(p.p)), samples: Q.raw.g.length };
console.log(JSON.stringify(res));
if (outp) require('fs').writeFileSync(outp, JSON.stringify({ res, Q: Object.assign({}, Q, { raw: null }) }));
