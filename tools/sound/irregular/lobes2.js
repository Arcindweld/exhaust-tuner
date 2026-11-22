// the RS 660 estimate's idle tip pulse: which lobe is which cylinder's, and what the box and the 2-into-1 do to the
// envelope's cycle-rate and half-cycle components (node tools/sound/irregular/lobes2.js)
const { WS, wsndSpeedRun, tipDeriv } = require('./lib.js');
const base = require('../rs660_stock.js').spec(false), dx = 0.02;
const env = rec => { const { d, t } = tipDeriv(rec), a = rec.angle, E = new Float64Array(720), n = new Float64Array(720);
  for (let i = 1; i < a.length; i++) { const b = Math.floor(a[i]) % 720; E[b] += d[i] * d[i] * (t[i] - t[i - 1]); n[b] += t[i] - t[i - 1]; }
  const v = Array.from(E, (x, i) => x / (n[i] || 1)), m = v.reduce((p, q) => p + q, 0) / 720; return v.map(x => x / m); };
const harm = (v, k) => { let re = 0, im = 0; v.forEach((x, i) => { re += x * Math.cos(2 * Math.PI * k * i / 720); im -= x * Math.sin(2 * Math.PI * k * i / 720); }); return 2 * Math.hypot(re, im) / 720; };
const bins = v => Array.from({ length: 24 }, (_, b) => v.slice(30 * b, 30 * b + 30).reduce((p, q) => p + q, 0) / 30);
const cases = { stock: s => s, 'cylinder B not firing': s => { s.e.dead = [1]; return s; }, 'cylinder A not firing': s => { s.e.dead = [0]; return s; },
  'no box (58 mm pipe instead)': s => { s.opt.collectors[0].segs = s.opt.collectors[0].segs.map(g => g.d0 > 0.1 ? Object.assign({}, g, { d0: 0.058, d1: 0.058 }) : g); return s; },
  'separate pipes (no 2-into-1)': s => { delete s.opt.collectors; return s; } };
for (const [k, f] of Object.entries(cases)) { const s = f(JSON.parse(JSON.stringify(base))), e = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt);
  const o = k.indexOf('not firing') > 0 ? wsndSpeedRun(WS, e, 1442, { dx, load: 'fixed', pFix: 30361 }, null) : wsndSpeedRun(WS, e, 1442, { dx, load: 'none' }, null);
  const v = env(o.y.rec), B = bins(v);
  console.log(JSON.stringify({ case: k, pIn: Math.round(o.pIn), outs: o.y.rec.outs.length, h1: +harm(v, 1).toFixed(3), h2: +harm(v, 2).toFixed(3), h4: +harm(v, 4).toFixed(3), bins: B.map(x => +x.toFixed(2)) })); }
