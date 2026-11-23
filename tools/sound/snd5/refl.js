// the wave solver's open end: reflection coefficient R(ka) and end correction, from a small pulse down a quiet pipe
// (or a pipe with a steady outflow), against Levine-Schwinger (Silva et al.'s causal fit) for the unflanged pipe.
//   node tools/sound/snd5/refl.js [endRad: off|unflanged|flanged] [T0 K] [u0 m/s] [dx m] [d mm bore]
// Method: two runs, with and without a 100 Pa right-going Gaussian pulse (the difference is the pulse's response, so the
// steady flow's own transients cancel); at two stations d apart the pulse's p' and u' split into the waves toward the end
// (p+ = (p' + rho c u') / 2) and back (p-); the scheme's own loss over d is P+(S2) / P+(S1), taken out twice; then
// R = P-(S2) / P+(S2) / |G|^2 x exp(i w (d/(c+u) + d/(c-u))). End correction delta / a from -arg(-R) c / (2 w a).
const L = require('../irregular/lib.js'), WS = L.WS;
const kind = process.argv[2] || 'off', T0 = +(process.argv[3] || 298.15), u0 = +(process.argv[4] || 0), dx = +(process.argv[5] || 0.005), Dmm = +(process.argv[6] || 50.8);
function run(kind, T0, u0, dx, Dmm, amp) {
  const D = Dmm / 1000, A = Math.PI * D * D / 4, Lp = 6, P0 = WS.PATM, gm = WS.GAM, R = WS.RG;
  const P = WS.makePipe({ L: Lp, dx, area: () => A, T0, Tw: T0 }), n = P.n, h = P.dx;
  const rho0 = P0 / (R * T0), c0 = Math.sqrt(gm * P0 / rho0), d = 0.6, xS1 = Lp - 2 * d, xS2 = Lp - d, xP = xS1 - 0.4, sg = 1.5 * h;
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * h, pp = amp * Math.exp(-0.5 * ((x - xP) / sg) ** 2), p = P0 + pp, r = rho0 * Math.pow(p / P0, 1 / gm), uu = u0 + pp / (rho0 * c0);
    P.q1[i] = r * A; P.q2[i] = r * uu * A; P.q3[i] = (p / (gm - 1) + 0.5 * r * uu * uu) * A; P.q4[i] = r * A; }
  const m0 = rho0 * u0 * A, H0 = gm / (gm - 1) * P0 / rho0 + 0.5 * u0 * u0;
  P.left = u0 > 0 ? WS.fedEnd(-1, () => ({ m: m0, h: H0, x: 1, uj: u0 })) : WS.wallEnd(-1);
  P.right = WS.openEnd(+1, P0, 298.15, 1, kind === 'off' ? null : kind);
  const dt = 0.8 * h / (c0 + u0), T = (Lp - xP + 1.5) / c0, ns = Math.ceil(T / dt), i1 = Math.floor(xS1 / h), i2 = Math.floor(xS2 / h);
  const rec = { p1: [], u1: [], p2: [], u2: [], r: [], c: [], dt, c0, rho0, d: (i2 - i1) * h, xS2: (i2 + 0.5) * h };
  for (let s = 0; s < ns; s++) { WS.prim(P); rec.p1.push(P.p[i1]); rec.u1.push(P.u[i1]); rec.p2.push(P.p[i2]); rec.u2.push(P.u[i2]); WS.stepPipe(P, dt); }
  rec.dEnd = Lp - rec.xS2; rec.a = D / 2; return rec;
}
function dft(x, dt, f) { let re = 0, im = 0; for (let i = 0; i < x.length; i++) { const w = -2 * Math.PI * f * i * dt; re += x[i] * Math.cos(w); im += x[i] * Math.sin(w); } return [re, im]; }
const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], cd = (a, b) => { const q = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q]; };
function measure(kind, T0, u0, dx, Dmm) {
  const A = run(kind, T0, u0, dx, Dmm, 100), B = run(kind, T0, u0, dx, Dmm, 0), rc = A.rho0 * A.c0, c = A.c0;
  const sp = (pk, uk, s) => A[pk].map((p, i) => 0.5 * ((p - B[pk][i]) + s * rc * (A[uk][i] - B[uk][i])));
  const p1p = sp('p1', 'u1', 1), p2p = sp('p2', 'u2', 1), p2m = sp('p2', 'u2', -1), out = [];
  for (const ka of [0.05, 0.1, 0.2, 0.3, 0.5, 0.75, 1, 1.25, 1.5, 2]) {
    const f = ka * c / (2 * Math.PI * A.a), F1 = dft(p1p, A.dt, f), F2 = dft(p2p, A.dt, f), Fm = dft(p2m, A.dt, f);
    const G = cd(F2, F1), g2 = G[0] * G[0] + G[1] * G[1], w = 2 * Math.PI * f, tt = A.dEnd / (c + u0) + A.dEnd / (c - u0);
    let Rr = cd(Fm, F2); Rr = cm(Rr, [Math.cos(w * tt), Math.sin(w * tt)]); Rr = [Rr[0] / Math.sqrt(g2) ** 2 * 1, Rr[1] / g2];
    Rr[0] = cd(cm(cd(Fm, F2), [Math.cos(w * tt), Math.sin(w * tt)]), [g2, 0])[0]; Rr[1] = cd(cm(cd(Fm, F2), [Math.cos(w * tt), Math.sin(w * tt)]), [g2, 0])[1];
    // the scheme's loss is taken from p+ alone over d; |G| ~ 1 up to the grid's limit
    const mag = Math.hypot(Rr[0], Rr[1]), ph = Math.atan2(-Rr[1], -Rr[0]), dl = -ph * c / (2 * w) / A.a;
    // Silva's fit (time factor exp(i w t): s = i ka) and Levine-Schwinger's low-ka limit
    const s = [0, ka], N = [1 + 0.167 * s[0], 0.167 * s[1]], s2 = cm(s, s), Dn = [1 + 1.393 * s[0] + 0.457 * s2[0], 1.393 * s[1] + 0.457 * s2[1]], Rs = cd(N, Dn); Rs[0] = -Rs[0]; Rs[1] = -Rs[1];
    const ms = Math.hypot(Rs[0], Rs[1]), ls = -Math.atan2(-Rs[1], -Rs[0]) / (2 * ka);
    out.push({ ka, f: Math.round(f), R: +mag.toFixed(3), endCorr: +dl.toFixed(3), G: +Math.sqrt(g2).toFixed(3), silvaR: +ms.toFixed(3), silvaEnd: +ls.toFixed(3) });
  }
  return { kind, T0, u0, dx, Dmm, c: Math.round(c), out };
}
console.log(JSON.stringify(measure(kind, T0, u0, dx, Dmm)));
