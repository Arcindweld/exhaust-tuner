// idle16.js (round sixteen, item 1-0): the solver's repeatability at a held idle, in Node on a copy of the page's kernel. The played
// system's spec (spec16.js) at its idle speed and a fixed manifold pressure, every cycle the same (no burn variation): WARM cycles
// to settle, then REC cycles recorded; the tip's mass flow (both exits summed) on 2,048 points a cycle by crank angle, and per band
// of half orders the correlation of each cycle's harmonics with the next cycle's (1: the cycles repeat). Options to find what
// breaks the repeat: OPT (JSON merged into spec.opt, e.g. {"endRad":null,"wallLoss":false,"limiter":"minmod"}), PATCH (a
// patches16.js name), DX, PIN (Pa), RPM, WARM, REC.
//   SPEC=cam_spec.json OUT=result.json node tools/sound/r16/idle16.js
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.resolve(ROOT, process.env.PAGE || path.join('web', 'index.html')), 'utf8');
let KSRC = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
if (process.env.PATCH) for (const nm of process.env.PATCH.split('+')) for (const [a, b] of (nm.startsWith('r14:') ? require('../r14/patches14.js')[nm.slice(4)] : require('./patches16.js')[nm])) { if (KSRC.split(a).length !== 2) throw new Error('patch text not found once: ' + a.slice(0, 80)); KSRC = KSRC.replace(a, b); }
// KREPL: [[text, replacement], ...] further one-off replacements in the kernel copy (each text once), e.g. the time step's Courant number
for (const [x, y] of JSON.parse(process.env.KREPL || '[]')) { if (KSRC.split(x).length !== 2) throw new Error('KREPL text not found once: ' + x); KSRC = KSRC.replace(x, y); }
const WS = new Function(KSRC + '\nreturn wsFactory();')();
const D = JSON.parse(fs.readFileSync(process.env.SPEC, 'utf8')), s = JSON.parse(JSON.stringify(D.spec)); Object.assign(s.opt = s.opt || {}, JSON.parse(process.env.OPT || '{}'));
Object.keys(s.opt).forEach(k => { if (s.opt[k] === null) delete s.opt[k]; });
const dx = +(process.env.DX || 0.02), rpm = +(process.env.RPM || D.plan.idle), pIn = +(process.env.PIN || 25938), WARM = +(process.env.WARM || 10), REC = +(process.env.REC || 12), NF = 2048;
const t0 = Date.now(), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt);
let r = WS.runSpeed(eng, { rpm, cycles: WARM, dx, pIn });
if (process.env.VCAP) globalThis.__VCAP = { k: +process.env.VCAP || 1 };
if (process.env.VC) globalThis.__VC = { c: [], rec: process.env.VCREC ? { t: [], e: [], i: [] } : null };
const y = WS.runSpeed(eng, { rpm, cycles: REC + 1, dx, state: r.state, record: true, recordCycles: REC, pIn });
const ang = y.rec.angle, md = ang.map((_, i) => y.rec.outs.reduce((a, o) => a + o.mdot[i], 0)); let off = 0; const au = ang.map((a, i) => { if (i && a < ang[i - 1] - 300) off += 720; return a + off; });
const nc = Math.floor(au[au.length - 1] / 720), g = [], j0 = [0];
// linear resampling onto the angle grid
const grid = new Float64Array(nc * NF); { let j = 0; for (let i = 0; i < nc * NF; i++) { const a = i * 720 / NF; while (j < au.length - 2 && au[j + 1] <= a) j++; const d = au[j + 1] - au[j]; grid[i] = d > 0 ? md[j] + (a - au[j]) / d * (md[j + 1] - md[j]) : md[j]; } }
// each cycle's harmonics (a plain DFT at the bands' harmonics)
const bands = [[8, 20], [20, 40], [40, 80], [80, 160], [160, 340]], H = [];
for (let c = 1; c < nc; c++) { const row = []; let m = 0; for (let i = 0; i < NF; i++) m += grid[c * NF + i] / NF;
  for (let k = 1; k <= 340; k++) { let re = 0, im = 0; for (let i = 0; i < NF; i++) { const v = grid[c * NF + i] - m, a = 2 * Math.PI * k * i / NF; re += v * Math.cos(a); im -= v * Math.sin(a); } row.push([re, im]); } H.push(row); }
const res = { dx, rpm, pIn, opt: s.opt, patch: process.env.PATCH || null, cycles: H.length, secs: (Date.now() - t0) / 1000, imep: y.history.map(h => +h.imep.toFixed(0)), bands: [] };
for (const [lo, hi] of bands) { let num = 0, d1 = 0, d2 = 0, E = 0;
  for (let c = 0; c + 1 < H.length; c++) for (let k = lo; k < hi; k++) { const [a, b] = H[c][k - 1], [p, q] = H[c + 1][k - 1], w = k * k; num += w * (a * p + b * q); d1 += w * (a * a + b * b); d2 += w * (p * p + q * q); }
  for (let c = 0; c < H.length; c++) for (let k = lo; k < hi; k++) { const [a, b] = H[c][k - 1]; E += k * k * (a * a + b * b); }
  res.bands.push({ half_orders: [lo, hi], Hz: [Math.round(lo * rpm / 120), Math.round(hi * rpm / 120)], lag1_corr: +(num / Math.sqrt(d1 * d2)).toFixed(3), energy: E / H.length }); }
const tot = res.bands.reduce((a, b) => a + b.energy, 0); res.bands.forEach(b => { b.energy_share_dB = +(10 * Math.log10(b.energy / tot)).toFixed(2); delete b.energy; });
if (globalThis.__VC) { const C = globalThis.__VC.c, nc1 = REC + 1; res.chatter = { per_cycle_per_cylinder: { ex_flow_sign_changes: +(C.reduce((a, s) => a + s.e, 0) / C.length / nc1).toFixed(2), in_flow_sign_changes: +(C.reduce((a, s) => a + s.i, 0) / C.length / nc1).toFixed(2), ex_dp_sign_changes: +(C.reduce((a, s) => a + s.de, 0) / C.length / nc1).toFixed(2), in_dp_sign_changes: +(C.reduce((a, s) => a + s.di, 0) / C.length / nc1).toFixed(2), ex_open_steps: Math.round(C.reduce((a, s) => a + s.ne, 0) / C.length / nc1), in_open_steps: Math.round(C.reduce((a, s) => a + s.ni, 0) / C.length / nc1) } }; if (globalThis.__VC.rec) res.vrec = globalThis.__VC.rec; if (globalThis.__VCAP) res.capSteps = globalThis.__VCAP.n || 0; if (globalThis.__SMOOTH) res.smoothCalls = globalThis.__SMOOTH.n || 0; }
res.tipNegShare = +(md.filter(v => v < 0).length / md.length).toFixed(3); res.tipMeanMdot = +(md.reduce((a, v) => a + v, 0) / md.length).toFixed(5);
console.log(JSON.stringify({ cap: res.capSteps, chatter: res.chatter ? res.chatter.per_cycle_per_cylinder : null, opt: process.env.OPT || '', patch: res.patch, dx, pIn, neg: res.tipNegShare, mdot: res.tipMeanMdot, imep: res.imep.slice(-3), secs: res.secs.toFixed(0), corr: res.bands.map(b => b.Hz.join('-') + ':' + b.lag1_corr).join('  ') }));
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(res, null, 1));
