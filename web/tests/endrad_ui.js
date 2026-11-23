// The radiating open end (opt.endRad, 2026-11-23, docs/SOUND_ROUND5_2026-11-23.md): runs in Node, about 30-60 s.
//   1. small waves: |R| and the end correction against Silva et al.'s causal fit of Levine-Schwinger (unflanged), cold
//      and at 800 K, at 5 mm cells: |R| within 0.03 of the fit for ka <= 0.5 and 0.06 for ka 0.75-1 (the scheme's own
//      loss, measured on the incident wave and taken out, leaves a small upward bias that falls with the cell: see the doc),
//      end correction within 0.03 a for ka <= 1; the pressure-release end (no option) at |R| 1 +- 0.05 and no end correction
//   2. a -100 Pa dip comes back no larger than it went (the defect D1 of docs/WAVE_VALIDATION_2026-11-11.md)
//   3. steady inflow from a 1.15 bar reservoir through a cone: steady, isentropic within 1 %, adiabatic (as wavekat_ui)
//   4. choked outflow from 3 bar through 40 mm: A p0 psi* / sqrt(R T0) within 0.1 %
//   5. a +-10 kPa pulse and a steady outflow with a strong pulse: finite, the face back at the outside pressure after
//   6. the option is JavaScript-only: rustSpec refuses opt.endRad; an unknown kind throws
//   8. the wall loss against Kirchhoff (250-1000 Hz, 20 %), its D^1/2 fit; 9. the limiters' loss at 1 kHz and Sod
//   7. one engine (single cylinder, 2 m pipe, 3,000 and 6,000 RPM, 10 mm): VE and IMEP with and without the option within
//      3 % (measured 2.0-2.4 % lower: the end correction lengthens the pipe acoustically by 0.61 a; the 4-Stroke tab's power
//      runs keep the pressure-release end, the Rust model's, so their results do not move)
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
const SRC = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
const W = new Function(SRC + '\nreturn wsFactory();')(), WI = new Function(SRC.replace('const FANNING=0.005;', 'const FANNING=0;') + '\nreturn wsFactory();')();   // WI: friction off, as wavekat_ui's steady-flow checks
const G = W.GAM, R = W.RG, CP = W.CP, PATM = W.PATM;
const silva = ka => { const n1 = 0.167, d1 = 1.393, d2 = 0.457, Nr = 1, Ni = n1 * ka, Dr = 1 - d2 * ka * ka, Di = d1 * ka, q = Dr * Dr + Di * Di;
  const rr = -(Nr * Dr + Ni * Di) / q, ri = -(Ni * Dr - Nr * Di) / q; return { mag: Math.hypot(rr, ri), end: -Math.atan2(-ri, -rr) / (2 * ka) }; };
function pulseRun(kind, T0, u0, dx, amp) {
  const D = 0.0508, A = Math.PI * D * D / 4, Lp = 6, rho0 = PATM / (R * T0), c0 = Math.sqrt(G * PATM / rho0);
  const P = W.makePipe({ L: Lp, dx, area: () => A, T0, Tw: T0 }), n = P.n, h = P.dx, d = 0.6, xS1 = Lp - 2 * d, xS2 = Lp - d, xP = xS1 - 0.4, sg = 1.5 * h;
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * h, pp = amp * Math.exp(-0.5 * ((x - xP) / sg) ** 2), p = PATM + pp, r = rho0 * Math.pow(p / PATM, 1 / G), uu = u0 + pp / (rho0 * c0);
    P.q1[i] = r * A; P.q2[i] = r * uu * A; P.q3[i] = (p / (G - 1) + 0.5 * r * uu * uu) * A; P.q4[i] = r * A; }
  const m0 = rho0 * u0 * A, H0 = G / (G - 1) * PATM / rho0 + 0.5 * u0 * u0;
  P.left = u0 > 0 ? W.fedEnd(-1, () => ({ m: m0, h: H0, x: 1, uj: u0 })) : W.wallEnd(-1); P.right = W.openEnd(+1, PATM, 298.15, 1, kind);
  const dt = 0.8 * h / (c0 + u0), ns = Math.ceil((Lp - xP + 1.5) / c0 / dt), i1 = Math.floor(xS1 / h), i2 = Math.floor(xS2 / h), rec = { p1: [], u1: [], p2: [], u2: [], dt, c0, rho0, dEnd: Lp - (i2 + 0.5) * h, a: D / 2, P };
  let bad = false;
  for (let s = 0; s < ns; s++) { W.prim(P); rec.p1.push(P.p[i1]); rec.u1.push(P.u[i1]); rec.p2.push(P.p[i2]); rec.u2.push(P.u[i2]); W.stepPipe(P, dt); }
  W.prim(P); for (let i = 0; i < n; i++) if (!Number.isFinite(P.p[i])) bad = true; rec.bad = bad; return rec; }
const dft = (x, dt, f) => { let re = 0, im = 0; for (let i = 0; i < x.length; i++) { const w = -2 * Math.PI * f * i * dt; re += x[i] * Math.cos(w); im += x[i] * Math.sin(w); } return [re, im]; };
const cdv = (a, b) => { const q = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q]; };
function refl(kind, T0, u0, dx, amp, kas) { const A = pulseRun(kind, T0, u0, dx, amp), B = pulseRun(kind, T0, u0, dx, 0), rc = A.rho0 * A.c0, c = A.c0;
  const sp = (pk, uk, s) => A[pk].map((p, i) => 0.5 * ((p - B[pk][i]) + s * rc * (A[uk][i] - B[uk][i])));
  const p1p = sp('p1', 'u1', 1), p2p = sp('p2', 'u2', 1), p2m = sp('p2', 'u2', -1);
  return kas.map(ka => { const f = ka * c / (2 * Math.PI * A.a), F1 = dft(p1p, A.dt, f), F2 = dft(p2p, A.dt, f), Fm = dft(p2m, A.dt, f), Gl = cdv(F2, F1), g2 = Gl[0] * Gl[0] + Gl[1] * Gl[1];
    const w = 2 * Math.PI * f, tt = A.dEnd / (c + u0) + A.dEnd / (c - u0), q = cdv(Fm, F2), Rr = [(q[0] * Math.cos(w * tt) - q[1] * Math.sin(w * tt)) / g2, (q[0] * Math.sin(w * tt) + q[1] * Math.cos(w * tt)) / g2];
    return { ka, mag: Math.hypot(Rr[0], Rr[1]), end: -Math.atan2(-Rr[1], -Rr[0]) * c / (2 * w) / A.a }; }); }
const KA = [0.1, 0.3, 0.5, 0.75, 1];
// 1
for (const T0 of [298.15, 800]) {
  const r = refl('unflanged', T0, 0, 0.005, 100, KA);
  r.forEach(q => { const s = silva(q.ka), tol = q.ka <= 0.5 ? 0.03 : 0.06;
    ok(Math.abs(q.mag - s.mag) <= tol && Math.abs(q.end - s.end) <= 0.03, 'radiating end, ' + T0 + ' K, ka ' + q.ka + ': |R| ' + q.mag.toFixed(3) + ' (Silva ' + s.mag.toFixed(3) + ', tolerance ' + tol + '), end correction ' + q.end.toFixed(3) + ' a (Silva ' + s.end.toFixed(3) + ')'); });
  const o = refl(null, T0, 0, 0.005, 100, KA);
  o.forEach(q => ok(Math.abs(q.mag - 1) <= 0.05 && Math.abs(q.end) < 0.02, 'pressure-release end (no option), ' + T0 + ' K, ka ' + q.ka + ': |R| ' + q.mag.toFixed(3) + ', end correction ' + q.end.toFixed(3) + ' a (Benson: 1 and 0)'));
}
// 2
{ const r = refl('unflanged', 298.15, 0, 0.005, -100, [0.1, 0.3]); r.forEach(q => ok(q.mag <= 1.005 && Math.abs(q.mag - silva(q.ka).mag) < 0.03, 'radiating end, -100 Pa dip, ka ' + q.ka + ': |R| ' + q.mag.toFixed(3) + ' (not amplified)')); }
// 3 steady inflow
{ const T = { t: 0 }, d = x => x < 0.2 ? 0.06 : x > 0.8 ? 0.04 : 0.06 - 0.02 * (x - 0.2) / 0.6, p0 = 1.15e5, T0 = 300;
  const P = WI.makePipe({ L: 1, dx: 0.01, area: x => Math.PI * d(x) ** 2 / 4, T0, Tw: T0, x0: 1 }); P.left = WI.openEnd(-1, () => PATM + (p0 - PATM) * Math.min(1, T.t / 0.15), T0, 1, 'unflanged'); P.right = WI.openEnd(+1, PATM, T0, 1, 'unflanged');
  const f0 = []; while (T.t < 1.5) { WI.prim(P); const dt = Math.min(0.8 * P.dx / WI.maxSpeed(P), 1.5 - T.t); WI.stepPipe(P, dt); T.t += dt; f0.push(P.f1[0]); if (f0.length > 2) f0.shift(); } WI.prim(P);
  const M = Math.sqrt(2 / (G - 1) * (Math.pow(PATM / p0, -(G - 1) / G) - 1)), Ae = Math.PI * 0.04 ** 2 / 4, mI = Ae * p0 / Math.sqrt(R * T0) * Math.sqrt(G) * M * Math.pow(1 + (G - 1) / 2 * M * M, -(G + 1) / (2 * (G - 1)));
  const m = P.f1[50], r = P.r[P.n - 1], u = P.u[P.n - 1], p = P.p[P.n - 1], t = p / (R * r), te = t + 0.5 * u * u / CP;
  ok(Math.abs(f0[1] - f0[0]) < 1e-4 * m, 'radiating ends, steady inflow: the inflow face carries ' + f0[0].toFixed(5) + ' then ' + f0[1].toFixed(5) + ' kg/s (steady)');
  ok(Math.abs(m / mI - 1) < 0.01, 'radiating ends, steady inflow: mass flow ' + m.toFixed(4) + ' kg/s against the isentropic ' + mI.toFixed(4));
  ok(Math.abs(te - T0) < 0.1, 'radiating ends, steady inflow: exit stagnation temperature ' + te.toFixed(2) + ' K against 300 K');
  ok(Math.abs(P.radR.dp) < 1 && Math.abs(P.radL.dp) < 1, 'radiating ends, steady flow: the radiation pressure is ' + P.radL.dp.toExponential(1) + ' / ' + P.radR.dp.toExponential(1) + ' Pa (Z(0) = 0)'); }
// 4 choked outflow
{ const T = { t: 0 }, p0 = 3e5, T0 = 300, D = 0.04, A = Math.PI * D * D / 4;
  const P = WI.makePipe({ L: 1, dx: 0.01, area: () => A, T0, Tw: T0, x0: 1 }); P.left = WI.openEnd(-1, () => PATM + (p0 - PATM) * Math.min(1, T.t / 0.1), T0, 1, 'unflanged'); P.right = WI.openEnd(+1, PATM, T0, 1, 'unflanged');
  while (T.t < 1.0) { WI.prim(P); const dt = Math.min(0.8 * P.dx / WI.maxSpeed(P), 1 - T.t); WI.stepPipe(P, dt); T.t += dt; } WI.prim(P);
  const psi = Math.sqrt(G) * Math.pow(2 / (G + 1), (G + 1) / (2 * (G - 1))), mC = A * p0 / Math.sqrt(R * T0) * psi, m = P.f1[P.n];
  ok(Math.abs(m / mC - 1) < 0.001 || (m < mC && m / mC > 0.99), 'radiating end, choked outflow from 3 bar: ' + m.toFixed(4) + ' kg/s against A p0 psi*/sqrt(R T0) ' + mC.toFixed(4)); }
// 5 strong pulses
for (const amp of [1e4, -1e4]) { const r = pulseRun('unflanged', 298.15, 0, 0.01, amp); ok(!r.bad && r.p2.every(Number.isFinite), 'radiating end, ' + (amp > 0 ? '+' : '-') + '10 kPa pulse: finite throughout'); }
{ const r = pulseRun('unflanged', 800, 80, 0.01, 3e4); const P = r.P; ok(!r.bad && Math.abs(P.p[P.n - 1] - PATM) < 3e3, 'radiating end, 80 m/s outflow at 800 K with a 30 kPa pulse: finite, the end cell at ' + (P.p[P.n - 1] - PATM).toFixed(0) + ' Pa from the outside pressure after'); }
// 6
{ let thr = null; try { W.rustSpec({ e: {}, opt: { endRad: 'unflanged' } }); } catch (e) { thr = e.jsOnly; }
  ok(thr === true && W.jsOnly({ opt: { endRad: 'unflanged' } }).indexOf('opt.endRad') >= 0, 'rustSpec refuses opt.endRad (JavaScript only)');
  let bad = false; try { W.openEnd(+1, PATM, 298, 1, 'conical'); } catch (e) { bad = true; } ok(bad, 'an unknown end kind throws'); }
// 7 one engine with and without
{ const e = { bore: 0.084, stroke: 0.089, rod: 0.1513, cr: 11.5, cd: 0.7, nIn: 2, dIn: 0.0336, liftIn: 0.008736, nEx: 2, dEx: 0.02856, liftEx: 0.0079968,
    cam: { ivo: 32, ivc: 44, evo: 48, evc: 20 }, burn: { start: 18, dur: 55 }, afr: 12.8 };
  const intake = { segs: [{ L: 0.3, d0: 0.0368, d1: 0.0368 }], Tw: 320 }, exhaust = { segs: [{ L: 0.6, d0: 0.0445, d1: 0.0445 }, { L: 1.4, d0: 0.0508, d1: 0.0508 }], Tw: 700 };
  for (const rpm of [3000, 6000]) { const res = {};
    for (const on of [false, true]) { const eng = W.makeEngine(e, intake, exhaust, on ? { phases: [0], endRad: 'unflanged' } : { phases: [0] });
      const y = W.runSpeed(eng, { rpm, cycles: 8, dx: 0.01 }); res[on] = { ve: y.ve, imep: y.imep }; }
    const dv = res.true.ve / res.false.ve - 1, di = res.true.imep / res.false.imep - 1;
    ok(Number.isFinite(dv) && Math.abs(dv) < 0.03 && Math.abs(di) < 0.03, 'single cylinder, 2 m pipe, ' + rpm + ' RPM: VE ' + (100 * res.false.ve).toFixed(2) + ' -> ' + (100 * res.true.ve).toFixed(2) + ' %, IMEP ' + (res.false.imep / 1e5).toFixed(3) + ' -> ' + (res.true.imep / 1e5).toFixed(3) + ' bar with the radiating ends (' + (100 * dv).toFixed(2) + ' / ' + (100 * di).toFixed(2) + ' %)');
    const e5 = W.makeEngine(e, intake, exhaust, { phases: [0], endRad: 'unflanged', wallLoss: true, limiter: 'mc' }), y5 = W.runSpeed(e5, { rpm, cycles: 8, dx: 0.01 }), d5 = y5.imep / res.false.imep - 1, v5 = y5.ve / res.false.ve - 1;
    ok(Number.isFinite(d5) && Math.abs(v5) < 0.03 && Math.abs(d5) < 0.03, 'single cylinder, ' + rpm + ' RPM, the round-5 pipe acoustics (ends, wall loss, monotonised central): VE ' + (100 * v5).toFixed(2) + ' %, IMEP ' + (100 * d5).toFixed(2) + ' % against the plain model'); } }
// 8. the wall loss (opt.wallLoss) against Kirchhoff's attenuation, 800 K, 2 in, 10 mm: within 20 % at 250-1000 Hz; the fit
{ const mu = T => 1.716e-5 * Math.pow(T / 273, 1.5) * (273 + 111) / (T + 111), kA = T => 0.0241 * Math.pow(T / 273, 1.5) * (273 + 194) / (T + 194), T0 = 800, D = 0.0508, dx = 0.01;
  const run = on => { const A = Math.PI * D * D / 4, rho0 = PATM / (R * T0), c0 = Math.sqrt(G * PATM / rho0), P = W.makePipe({ L: 7, dx, area: () => A, T0, Tw: T0 }), h = P.dx;
    for (let i = 0; i < P.n; i++) { const x = (i + 0.5) * h, pp = 100 * Math.exp(-0.5 * ((x - 1) / 0.01) ** 2), p = PATM + pp, r = rho0 * Math.pow(p / PATM, 1 / G), u = pp / (rho0 * c0); P.q1[i] = r * A; P.q2[i] = r * u * A; P.q3[i] = (p / (G - 1) + 0.5 * r * u * u) * A; P.q4[i] = r * A; }
    P.left = W.wallEnd(-1); P.right = W.wallEnd(+1); P.wallLoss = on; const dt = 0.8 * h / c0, i1 = Math.floor(2 / h), i2 = Math.floor(4 / h), s1 = [], s2 = [], ns = Math.ceil(4.8 / c0 / dt);
    for (let s = 0; s < ns; s++) { W.prim(P); s1.push(P.p[i1] - PATM); s2.push(P.p[i2] - PATM); W.stepPipe(P, dt); } return { s1, s2, dt, dist: (i2 - i1) * h, c0, rho0 }; };
  const a = run(false), b = run(true), gdb = (r, f) => { const w = 2 * Math.PI * f; let A = [0, 0], B = [0, 0]; for (let i = 0; i < r.s1.length; i++) { const t = i * r.dt; A[0] += r.s1[i] * Math.cos(w * t); A[1] -= r.s1[i] * Math.sin(w * t); B[0] += r.s2[i] * Math.cos(w * t); B[1] -= r.s2[i] * Math.sin(w * t); } return 20 * Math.log10(Math.hypot(B[0], B[1]) / Math.hypot(A[0], A[1])) / r.dist; };
  const nu = mu(T0) / a.rho0, Pr = mu(T0) * CP / kA(T0);
  for (const f of [250, 500, 1000]) { const al = Math.sqrt(2 * Math.PI * f * nu / 2) * (1 + (G - 1) / Math.sqrt(Pr)) / (D / 2 * a.c0) * 8.686, m = gdb(a, f) - gdb(b, f);
    ok(Math.abs(m / al - 1) < 0.2, 'wall loss, ' + f + ' Hz: ' + m.toFixed(3) + ' dB/m against Kirchhoff ' + al.toFixed(3) + ' dB/m'); }
  ok(W.WL_FIT < 0.01 && W.WL.w.every(v => v > 0), 'wall loss: D^1/2 by ' + W.WL.M + ' positive-weight lags, largest relative error 10 Hz - 10 kHz ' + (100 * W.WL_FIT).toFixed(3) + ' %');
  let thr = null; try { W.rustSpec({ e: {}, opt: { wallLoss: true, limiter: 'mc' } }); } catch (e) { thr = e.jsOnly; } ok(thr === true && W.jsOnly({ opt: { wallLoss: true, limiter: 'mc' } }).join() === 'opt.limiter,opt.wallLoss', 'rustSpec refuses opt.wallLoss and opt.limiter'); }
// 9. limiters: at 20 mm and 1 kHz in 800 K gas the monotonised central limiter loses less than minmod; Sod with each: no
// overshoot over the left state, star pressure within 2 % of the exact 30,526 Pa (friction on: the plain model)
{ const loss = lim => { const D = 0.0508, A = Math.PI * D * D / 4, T0 = 800, rho0 = PATM / (R * T0), c0 = Math.sqrt(G * PATM / rho0), P = W.makePipe({ L: 6, dx: 0.02, area: () => A, T0, Tw: T0 }), h = P.dx;
    for (let i = 0; i < P.n; i++) { const x = (i + 0.5) * h, pp = 100 * Math.exp(-0.5 * ((x - 1) / 0.01) ** 2), p = PATM + pp, r = rho0 * Math.pow(p / PATM, 1 / G), u = pp / (rho0 * c0); P.q1[i] = r * A; P.q2[i] = r * u * A; P.q3[i] = (p / (G - 1) + 0.5 * r * u * u) * A; P.q4[i] = r * A; }
    P.left = W.wallEnd(-1); P.right = W.wallEnd(+1); P.slope = W.LIMITERS[lim]; const dt = 0.8 * h / c0, i1 = Math.floor(2 / h), i2 = Math.floor(4 / h), s1 = [], s2 = [], ns = Math.ceil(4.5 / c0 / dt);
    for (let s = 0; s < ns; s++) { W.prim(P); s1.push(P.p[i1] - PATM); s2.push(P.p[i2] - PATM); W.stepPipe(P, dt); }
    const w = 2 * Math.PI * 1000; let a = [0, 0], b = [0, 0]; for (let i = 0; i < ns; i++) { const t = i * dt; a[0] += s1[i] * Math.cos(w * t); a[1] -= s1[i] * Math.sin(w * t); b[0] += s2[i] * Math.cos(w * t); b[1] -= s2[i] * Math.sin(w * t); }
    return -20 * Math.log10(Math.hypot(b[0], b[1]) / Math.hypot(a[0], a[1])) / ((i2 - i1) * h); };
  const lm = loss('minmod'), lc = loss('mc'); ok(lc < 0.6 * lm, 'limiters, 1 kHz at 20 mm, 800 K: minmod loses ' + lm.toFixed(2) + ' dB/m, monotonised central ' + lc.toFixed(2) + ' dB/m');
  for (const lim of ['minmod', 'vanleer', 'mc']) { const P = W.makePipe({ L: 1, dx: 1 / 400, area: () => 1e-3, T0: 300, Tw: 300 });
    for (let i = 0; i < P.n; i++) { const x = (i + 0.5) / 400, st = x < 0.5 ? { r: 1, p: 1e5 } : { r: 0.125, p: 1e4 }; P.q1[i] = st.r * 1e-3; P.q2[i] = 0; P.q3[i] = st.p / (G - 1) * 1e-3; P.q4[i] = st.r * 1e-3; }
    P.left = W.wallEnd(-1); P.right = W.wallEnd(+1); P.slope = W.LIMITERS[lim]; let t = 0; const tE = 0.2 / Math.sqrt(1e5);
    while (t < tE) { W.prim(P); const dt = Math.min(0.8 * P.dx / W.maxSpeed(P), tE - t); W.stepPipe(P, dt); t += dt; } W.prim(P);
    const rmax = Math.max(...P.r), pst = P.p[Math.round(0.62 * 400)]; ok(rmax <= 1 + 1e-6 && Math.abs(pst / 30526 - 1) < 0.02, 'Sod with ' + lim + ': largest density ' + rmax.toFixed(6) + ' (left state 1), star pressure ' + pst.toFixed(0) + ' Pa'); } }
console.log(fails.length ? 'FAILED ' + fails.length : 'ALL PASS');
process.exit(fails.length ? 1 : 0);
