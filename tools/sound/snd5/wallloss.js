// the wall loss (opt.wallLoss) against Kirchhoff: a 100 Pa pulse down a quiet 2 in pipe, p' at stations 2 m apart,
// the extra loss in dB/m with the option on less off, against alpha = sqrt(w nu / 2) (1 + (g - 1)/sqrt(Pr)) / (a c)
//   node tools/sound/snd5/wallloss.js [T0] [dx] [D mm]
const L = require('../irregular/lib.js'), WS = L.WS;
const T0 = +(process.argv[2] || 800), dx = +(process.argv[3] || 0.01), D = (+(process.argv[4] || 50.8)) / 1000;
const mu = T => 1.716e-5 * Math.pow(T / 273, 1.5) * (273 + 111) / (T + 111), kA = T => 0.0241 * Math.pow(T / 273, 1.5) * (273 + 194) / (T + 194);
function run(on) { const A = Math.PI * D * D / 4, P0 = WS.PATM, gm = WS.GAM, R = WS.RG, rho0 = P0 / (R * T0), c0 = Math.sqrt(gm * P0 / rho0);
  const P = WS.makePipe({ L: 7, dx, area: () => A, T0, Tw: T0 }), h = P.dx;
  for (let i = 0; i < P.n; i++) { const x = (i + 0.5) * h, pp = 100 * Math.exp(-0.5 * ((x - 1) / 0.01) ** 2), p = P0 + pp, r = rho0 * Math.pow(p / P0, 1 / gm), u = pp / (rho0 * c0);
    P.q1[i] = r * A; P.q2[i] = r * u * A; P.q3[i] = (p / (gm - 1) + 0.5 * r * u * u) * A; P.q4[i] = r * A; }
  P.left = WS.wallEnd(-1); P.right = WS.wallEnd(+1); P.wallLoss = on;
  const dt = 0.8 * h / c0, i1 = Math.floor(2 / h), i2 = Math.floor(4 / h), s1 = [], s2 = [], ns = Math.ceil(4.8 / c0 / dt);
  for (let s = 0; s < ns; s++) { WS.prim(P); s1.push(P.p[i1] - P0); s2.push(P.p[i2] - P0); WS.stepPipe(P, dt); }
  return { s1, s2, dt, dist: (i2 - i1) * h, c0, rho0 }; }
const a = run(false), b = run(true), out = [];
const g = (r, f) => { const w = 2 * Math.PI * f; let A = [0, 0], B = [0, 0]; for (let i = 0; i < r.s1.length; i++) { const t = i * r.dt; A[0] += r.s1[i] * Math.cos(w * t); A[1] -= r.s1[i] * Math.sin(w * t); B[0] += r.s2[i] * Math.cos(w * t); B[1] -= r.s2[i] * Math.sin(w * t); } return 20 * Math.log10(Math.hypot(B[0], B[1]) / Math.hypot(A[0], A[1])) / r.dist; };
const nu = mu(T0) / a.rho0, cp = WS.GAM * WS.RG / (WS.GAM - 1), Pr = mu(T0) * cp / kA(T0);
for (const f of [63, 125, 250, 500, 1000, 2000]) { const w = 2 * Math.PI * f, al = Math.sqrt(w * nu / 2) * (1 + (WS.GAM - 1) / Math.sqrt(Pr)) / (D / 2 * a.c0) * 8.686;
  out.push({ f, model_dBm: +(g(a, f) - g(b, f)).toFixed(3), kirchhoff_dBm: +al.toFixed(3) }); }
console.log(JSON.stringify({ T0, dx, D, out }));
