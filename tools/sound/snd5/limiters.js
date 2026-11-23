// the scheme's own loss and phase error against frequency for each slope limiter (minmod, van Leer, monotonised central):
// a 100 Pa right-going Gaussian pulse down a quiet 6 m pipe (50.8 mm, 800 K or cold), p' at two stations 1 m apart;
// |P(S2)/P(S1)| in dB per metre and the phase speed's error from the unwrapped phase. Plus Sod's shock tube: the largest
// overshoot of density over the exact plateau, and the star pressure.   node tools/sound/snd5/limiters.js [T0]
const L = require('../irregular/lib.js'), WS = L.WS, LIM = WS.LIMITERS;
const T0 = +(process.argv[2] || 800), out = { T0, prop: [], sod: [] };
for (const dx of [0.02, 0.01]) for (const lim of ['minmod', 'vanleer', 'mc']) {
  const D = 0.0508, A = Math.PI * D * D / 4, P0 = WS.PATM, gm = WS.GAM, R = WS.RG, rho0 = P0 / (R * T0), c0 = Math.sqrt(gm * P0 / rho0);
  const P = WS.makePipe({ L: 6, dx, area: () => A, T0, Tw: T0 }), h = P.dx, sg = 1.0 * 0.01;   // pulse 10 mm wide at both grids (the same signal)
  for (let i = 0; i < P.n; i++) { const x = (i + 0.5) * h, pp = 100 * Math.exp(-0.5 * ((x - 1) / sg) ** 2), p = P0 + pp, r = rho0 * Math.pow(p / P0, 1 / gm), u = pp / (rho0 * c0);
    P.q1[i] = r * A; P.q2[i] = r * u * A; P.q3[i] = (p / (gm - 1) + 0.5 * r * u * u) * A; P.q4[i] = r * A; }
  P.left = WS.wallEnd(-1); P.right = WS.wallEnd(+1); P.slope = LIM[lim];
  const dt = 0.8 * h / c0, i1 = Math.floor(2 / h), i2 = Math.floor(4 / h), s1 = [], s2 = [], ns = Math.ceil(4.5 / c0 / dt);
  for (let s = 0; s < ns; s++) { WS.prim(P); s1.push(P.p[i1] - P0); s2.push(P.p[i2] - P0); WS.stepPipe(P, dt); }
  const dist = (i2 - i1) * h, row = { dx, lim, f: [] };
  let prevPh = 0;
  for (let f = 125; f <= 5000; f *= Math.SQRT2) { const w = 2 * Math.PI * f; let a = [0, 0], b = [0, 0];
    for (let i = 0; i < ns; i++) { const t = i * dt; a[0] += s1[i] * Math.cos(w * t); a[1] -= s1[i] * Math.sin(w * t); b[0] += s2[i] * Math.cos(w * t); b[1] -= s2[i] * Math.sin(w * t); }
    const g = Math.hypot(b[0], b[1]) / Math.hypot(a[0], a[1]); let ph = Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]);   // delay phase
    const expect = w * dist / c0; ph += 2 * Math.PI * Math.round((expect - ph) / (2 * Math.PI)); const cn = w * dist / ph;
    row.f.push({ f: Math.round(f), dBperM: +(20 * Math.log10(g) / dist).toFixed(2), cErrPct: +(100 * (cn / c0 - 1)).toFixed(2), cellsPerWl: +(c0 / f / h).toFixed(1) }); }
  out.prop.push(row);
}
// Sod (gamma 1.35, 400 cells): exact star pressure 30,526 Pa; overshoot of density above the exact left-star density
for (const lim of ['minmod', 'vanleer', 'mc']) { const P = WS.makePipe({ L: 1, dx: 1 / 400, area: () => 1e-3, T0: 300, Tw: 300 }), G = WS.GAM;
  for (let i = 0; i < P.n; i++) { const x = (i + 0.5) / 400, s = x < 0.5 ? { r: 1, p: 1e5 } : { r: 0.125, p: 1e4 }; P.q1[i] = s.r * 1e-3; P.q2[i] = 0; P.q3[i] = s.p / (G - 1) * 1e-3; P.q4[i] = s.r * 1e-3; }
  P.left = WS.wallEnd(-1); P.right = WS.wallEnd(+1); P.slope = LIM[lim]; let T = 0; const tE = 0.2 / Math.sqrt(1e5);
  while (T < tE) { WS.prim(P); const dt = Math.min(0.8 * P.dx / WS.maxSpeed(P), tE - T); WS.stepPipe(P, dt); T += dt; } WS.prim(P);
  let pmax = 0, rmin = 1e9, tv = 0; for (let i = 1; i < P.n; i++) tv += Math.abs(P.r[i] - P.r[i - 1]); for (let i = 0; i < P.n; i++) { pmax = Math.max(pmax, P.p[i]); }
  out.sod.push({ lim, star: Math.round(P.p[Math.round(0.62 * 400)]), pmaxOver1e5: +(pmax / 1e5 - 1).toExponential(2), totalVariation: +tv.toFixed(4), exactTV: 0.875 }); }
console.log(JSON.stringify(out));
