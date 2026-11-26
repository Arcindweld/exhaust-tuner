// mix14.js (round fourteen, item 1): the reference case for the mixing term itself. The page's kernel (wsFactory) in Node with
// patches14.js 'taylor' applied to this copy only, friction and its wall heat off (FANNING 0), so the only physics is the
// carried temperature and the mixing. A 1 % temperature sine (round thirteen's entropy case, scheme13.js MODE=entropy: the inlet
// face holds U and T0 (1 + eps sin w t), its pressure the first cell's (a subsonic inflow: two quantities given, the outgoing
// sound wave free to leave; the outlet face at the outside pressure with the end cell's density and speed (a subsonic outflow); round thirteen's inlet held the pressure too, which over-specifies the inflow: with any mixing the
// first cell then ran away, an instability of that test inlet, not of the mixing); the outlet lets everything leave) carried at U through a pipe of length L
// with a constant dispersion K. Analytic (advection-diffusion, a time-harmonic inlet): theta ~ exp(i w t + lambda x),
// K lambda^2 - U lambda - i w = 0, lambda = (U - sqrt(U^2 + 4 i w K)) / (2 K): the loss over L is -Re(lambda) L nepers; for
// K k / U << 1 (k = w / U) that is K k^2 t with t = L / U, the brief's exp(-K k^2 t). Read: the scheme with mixing against the
// analytic loss, and the scheme without mixing (its own numerical loss) beside it.
//   [U=30] [LEN=0.5] [KS=0,0.05,0.4545] [DX=0.02,0.01,0.005] [F=31.25,62.5,125,250] node tools/sound/r14/mix14.js > results/mix14.json
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
let K = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
if (K.split('const FANNING=0.005;').length !== 2) throw new Error('FANNING not found'); K = K.replace('const FANNING=0.005;', 'const FANNING=0;');
for (const [a, b] of require('./patches14.js').taylor) { if (K.split(a).length !== 2) throw new Error('patch text not found once'); K = K.replace(a, b); }
const WS = new Function(K + '\nreturn wsFactory();')();
const GAM = WS.GAM, RG = WS.RG, G1 = GAM - 1, PA = WS.PATM, T0 = 700, C0 = Math.sqrt(GAM * RG * T0);
const list = (k, d) => (process.env[k] || d).split(',').map(Number);
const DXS = list('DX', '0.02,0.01,0.005'), FS = list('F', '31.25,62.5,125,250'), KS = list('KS', '0,0.05,0.4545'), U = +(process.env.U || 30), L = +(process.env.LEN || 0.5), d = 0.06, eps = 0.01, CFL = 0.8;
const fit = (y, t, w, t0) => { let s = 0, c = 0, ss = 0, cc = 0, sc = 0, n = 0, m = 0; for (let i = 0; i < y.length; i++) if (t[i] >= t0) { m += y[i]; n++; } m /= n;
  for (let i = 0; i < y.length; i++) if (t[i] >= t0) { const a = Math.sin(w * t[i]), b = Math.cos(w * t[i]), v = y[i] - m; s += v * a; c += v * b; ss += a * a; cc += b * b; sc += a * b; }
  const det = ss * cc - sc * sc, A = (s * cc - c * sc) / det, B = (c * ss - s * sc) / det; return Math.hypot(A, B); };
// complex sqrt for the analytic decay
const csqrt = (re, im) => { const m = Math.hypot(re, im), a = Math.sqrt(0.5 * (m + re)), b = Math.sign(im || 1) * Math.sqrt(0.5 * (m - re)); return [a, b]; };
const analytic = (Kd, w) => { if (!(Kd > 0)) return 0; const [sr] = csqrt(U * U, 4 * w * Kd), lr = (U - sr) / (2 * Kd); return -lr * L * 20 / Math.LN10; };
const out = { U, L_m: L, d_m: d, T0, cfl: CFL, note: 'loss in dB over L: scheme with the mixing, analytic, the scheme with no mixing (numerical only)', rows: [] };
for (const Kd of KS) for (const dx of DXS) for (const f of FS) {
  globalThis.__TAYLOR = { K0: Kd, caps: 0 };
  const A = Math.PI / 4 * d * d, P = WS.makePipe({ L, dx, area: () => A, T0, Tw: T0 }); P.slope = WS.LIMITERS.mc; WS.prim(P);
  for (let i = 0; i < P.n; i++) { P.q2[i] = P.q1[i] * U; P.q3[i] += 0.5 * P.q1[i] * U * U; } WS.prim(P);
  const w = 2 * Math.PI * f, dt = CFL * P.dx / (C0 + U); let t = 0;
  P.left = Q => { const pf = Q.p[0], T = T0 * (1 + eps * Math.sin(w * (t + 0.5 * dt))), r = pf / (RG * T), E = pf / G1 + 0.5 * r * U * U, af = Q.Af[0]; Q.f1[0] = r * U * af; Q.f2[0] = (r * U * U + pf) * af; Q.f3[0] = U * (E + pf) * af; Q.f4[0] = r * U * af; };
  P.right = Q => { const i = Q.n - 1, r = Q.r[i], u = Q.u[i], p = PA, E = p / G1 + 0.5 * r * u * u, af = Q.Af[Q.n]; Q.f1[Q.n] = r * u * af; Q.f2[Q.n] = (r * u * u + p) * af; Q.f3[Q.n] = u * (E + p) * af; Q.f4[Q.n] = r * u * af; };
  const lag = L / U, tEnd = lag + Math.max(10 / f, 0.05), tFit = lag + Math.max(3 / f, 0.02), y = [], tt = [];
  while (t < tEnd) { WS.prim(P); const i = P.n - 1; y.push(P.p[i] / (RG * P.r[i]) - T0); tt.push(t); WS.stepPipe(P, dt); t += dt; }
  const a = fit(y, tt, w, tFit), dB = 20 * Math.log10(eps * T0 / a), an = analytic(Kd, w), k = w / U;
  out.rows.push({ K: Kd, dx, f, loss_dB: +dB.toFixed(3), analytic_dB: +an.toFixed(3), smallKlimit_dB: +(Kd * k * k * L / U * 20 / Math.LN10).toFixed(3), lambdaMax: +(Kd * dt / (P.dx * P.dx)).toFixed(4), caps: globalThis.__TAYLOR.caps });
  console.error('K', Kd, 'dx', dx, 'f', f, 'loss', dB.toFixed(2), 'analytic', an.toFixed(2));
}
console.log(JSON.stringify(out, null, 1));
