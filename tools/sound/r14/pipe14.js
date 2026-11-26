// pipe14.js (round fourteen, item 4b): a closed-open pipe's note against f = c / (4 (L + 0.61 a)). The page's kernel (wsFactory) in
// Node, unchanged: makePipe, stepPipe, the kernel's wallEnd at x = 0 and its openEnd with the radiating unflanged end (as the
// Sound tab runs every open end) at x = L; gas at 700 K, 101,325 Pa, still (c 531 m/s, the kernel's constant gas); a 50 mm
// (1.97 in) pipe, 0.5 m (19.7 in) and 1.5 m (59.1 in) long, on 40, 20, 10 and 5 mm cells; the MC limiter; the time step at
// Courant 0.8 and 0.34 (what a car's 20 mm cells run at, the page setting one step from the smallest cell anywhere). Rung by a
// 100 Pa Gaussian at the closed end, let go for 0.6 s; the closed end's pressure recorded; the first mode's frequency is the
// peak of the record's spectrum (a Hann-windowed DFT searched on a fine grid near the analytic value, then a parabola through
// the three highest points). Reported: measured, analytic, the error in Hz and in cents (1200 log2(f / f_a)).
//   node tools/sound/r14/pipe14.js > tools/sound/r14/results/pipe14.json
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(ROOT, process.env.PAGE || path.join('web', 'index.html')), 'utf8');
const WS = new Function(html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();')) + '\nreturn wsFactory();')();
const GAM = WS.GAM, RG = WS.RG, G1 = GAM - 1, PA = WS.PATM, T0 = 700, R0 = PA / (RG * T0), C0 = Math.sqrt(GAM * PA / R0), d = 0.05, a = d / 2;
const LS = (process.env.LS || '0.5,1.5').split(',').map(Number), DXS = (process.env.DX || '0.04,0.02,0.01,0.005').split(',').map(Number), CFLS = (process.env.CFL || '0.8,0.34').split(',').map(Number);
const out = { T0, c: +C0.toFixed(2), d_m: d, rows: [] };
function note(L, dx, cfl) {
  const A = Math.PI / 4 * d * d, P = WS.makePipe({ L, dx, area: () => A, T0, Tw: T0 }); P.slope = WS.LIMITERS.mc; WS.prim(P);
  for (let i = 0; i < P.n; i++) { const x = (i + 0.5) * P.dx, dp = 100 * Math.exp(-Math.pow(x / 0.05, 2)); P.q1[i] += dp / (C0 * C0) * P.A[i]; P.q3[i] += dp / G1 * P.A[i]; }
  P.left = WS.wallEnd(-1); P.right = WS.openEnd(+1, PA, T0, 1, 'unflanged');
  const dt = cfl * P.dx / C0, tEnd = 0.6, y = [], tt = []; let t = 0;
  while (t < tEnd) { WS.prim(P); WS.stepPipe(P, dt); y.push(P.p[0] - PA); tt.push(t); t += dt; }
  const fa = C0 / (4 * (L + 0.61 * a)), n = y.length, W = i => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1));
  const mag = f => { let re = 0, im = 0; const w = 2 * Math.PI * f; for (let i = 0; i < n; i++) { const v = y[i] * W(i); re += v * Math.cos(w * tt[i]); im += v * Math.sin(w * tt[i]); } return Math.hypot(re, im); };
  let best = 0, fb = fa; const step = fa * 0.0005; for (let f = fa * 0.9; f <= fa * 1.1; f += step) { const m = mag(f); if (m > best) { best = m; fb = f; } }
  const m0 = mag(fb - step), m1 = mag(fb), m2 = mag(fb + step), fm = fb + step * 0.5 * (m0 - m2) / (m0 - 2 * m1 + m2);
  return { L, dx, cfl, cells: P.n, f_measured: +fm.toFixed(3), f_analytic: +fa.toFixed(3), err_Hz: +(fm - fa).toFixed(3), err_cents: +(1200 * Math.log2(fm / fa)).toFixed(2) };
}
for (const L of LS) for (const dx of DXS) for (const cfl of CFLS) { const r = note(L, dx, cfl); out.rows.push(r); console.error(JSON.stringify(r)); }
console.log(JSON.stringify(out, null, 1));
