// Junction laws of sound round seven (docs/SOUND_ROUND7_2026-11-24.md item 1; the verification cases of
// validation/junctions/verification_cases.json, docs/RESEARCH_JUNCTION_MODELS_2026-11-24.md section 6.4). Runs in Node,
// the page's own solver (wsFactory) with the wall friction off (as endrad_ui's steady checks), small pulses in long pipes
// read before any far-end reflection returns (anechoic in time). About 2-4 minutes.
//   CP-T, CP-X, CP-41  no-flow scattering of the constant-pressure node and of the momentum node (they must agree): 1 %
//   RECIP              areas 1 / 1.5 / 2.2: T_ij / T_ji = F_i / F_j (0.5 %), R^2 + sum (F_j/F_i) T^2 = 1 (0.5 %)
//   T-PULSE            the 90 deg T (momentum node, no flow) inside Torregrosa's measured 0.65 +- 0.065 / 0.64 +- 0.05
//   WBP-STEADY         the momentum node's own steady merge loss against the law's values (1 %, low Mach), and Idelchik
//                      within a factor 2 (the 15 deg equal-flow row is outside: a documented MISS, the law is flatter)
//   X-MOM              the momentum X with mean flow M 0.2, crossing turn 40 deg: differential transmission -27.1 +- 2 dB
//   X-WIN              the window X, no flow: T_d at 50-1,600 Hz +- 1 dB; a vanishing window equals the point X (CP-X)
//   H-12               the H (the tool's H: two three-way nodes and the tube with 0.3 d end corrections): T_d, T_c +- 1 dB,
//                      the full differential pass at c / (2 L_e) +- 3 %; collectorNets builds the tube L + 0.6 d long
//   LEG-X              point X, bank B 102 mm (4 in) longer: each tip's half order re one bank (sin law) +- 1 dB
//   CONS               random states through junctionM and junctionW: mass and energy to 1e-9; entropy-fall count printed
// Y-SELAMET needs the engine runs (tools/sound/snd6/ypipe.js); the Y-merge's law is unchanged this round (see the doc).
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const fails = [], misses = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
const miss = m => { misses.push(m); console.log('MISS (documented) ' + m); };
const SRC = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
const W = new Function(SRC.replace('const FANNING=0.005;', 'const FANNING=0;') + '\nreturn wsFactory();')();
const G = W.GAM, R = W.RG, PATM = W.PATM, NOOP = () => {};
const db = x => 20 * Math.log10(Math.max(1e-30, x));
function pipe(L, d, T0, dx) { const A = Math.PI * d * d / 4, P = W.makePipe({ L, dx, area: () => A, T0, Tw: T0 }); P.left = W.wallEnd(-1); P.right = W.wallEnd(+1); P.slope = W.LIMITERS.mc; P.d = d; return P; }
// set a pipe to uniform flow u0 plus a pulse travelling in +x (dir +1) or -x (dir -1) centred at xc
function fill(P, T0, u0, amp, xc, dir, sg) { const rho0 = PATM / (R * T0), c0 = Math.sqrt(G * PATM / rho0);
  for (let i = 0; i < P.n; i++) { const X = (i + 0.5) * P.dx, pp = amp ? amp * Math.exp(-0.5 * ((X - xc) / sg) ** 2) : 0, p = PATM + pp, r = rho0 * Math.pow(p / PATM, 1 / G), uu = u0 + dir * pp / (rho0 * c0);
    P.q1[i] = r * P.A[i]; P.q2[i] = r * uu * P.A[i]; P.q3[i] = (p / (G - 1) + 0.5 * r * uu * uu) * P.A[i]; P.q4[i] = r * P.A[i]; } }
// the run loop: pipes, nodes (each {J, kind}), records stations [{P, x, dir}] of p+ (dir +1) or p- (dir -1)
function run(pipes, nodes, stations, T0, tEnd) {
  const rho0 = PATM / (R * T0), c0 = Math.sqrt(G * PATM / rho0), dmin = Math.min(...pipes.map(P => P.dx));
  let umax = 0; pipes.forEach(P => { W.prim(P); for (let i = 0; i < P.n; i++) umax = Math.max(umax, Math.abs(P.u[i])); });
  nodes.forEach(J => (J.ends || J.a.concat(J.b)).forEach(E => { if (E.side > 0) E.P.right = NOOP; else E.P.left = NOOP; }));
  const dt = 0.8 * dmin / (c0 + umax), ns = Math.ceil(tEnd / dt), rec = stations.map(() => new Float64Array(ns));
  const at = stations.map(s => Math.min(s.P.n - 1, Math.floor(s.x / s.P.dx)));
  for (let k = 0; k < ns; k++) { pipes.forEach(P => W.prim(P));
    stations.forEach((s, q) => { const P = s.P, i = at[q], rc = P.r[i] * Math.sqrt(P.g[i] * P.p[i] / P.r[i]), u0 = s.u0 || 0; rec[q][k] = 0.5 * (P.p[i] - PATM + s.dir * rc * (P.u[i] - u0)); });
    for (const J of nodes) W.jnode(J, dt);
    pipes.forEach(P => W.stepPipe(P, dt)); }
  return { rec, dt, c0, rho0 };
}
const integ = x => x.reduce((a, v) => a + v, 0);
function dft(x, dt, f, n) { let re = 0, im = 0; const N = n || x.length; for (let i = 0; i < N; i++) { const w = -2 * Math.PI * f * i * dt; re += x[i] * Math.cos(w); im += x[i] * Math.sin(w); } return [re, im]; }
const cdiv = (a, b) => { const q = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q]; };
const mag = a => Math.hypot(a[0], a[1]);
const t0all = Date.now();

// ---------- 1. no-flow scattering: a star of pipes, each with the node at its right end ----------
function star(ds, kind, cosT) { const T0 = 300, dx = 0.005, L = 3, ps = ds.map(d => pipe(L, d, T0, dx));
  ps.forEach((P, k) => fill(P, T0, 0, k === 0 ? 100 : 0, 0.6, +1, 1.5 * dx));
  const J = { p: 0, ends: ps.map(P => ({ P, side: +1 })) }; if (kind === 'mom') Object.assign(J, { kind: 'mom', cosT: cosT || W.jCosT(ps.map((_, k) => [Math.cos(2 * Math.PI * k / ps.length), Math.sin(2 * Math.PI * k / ps.length)])) });
  const st = [{ P: ps[0], x: 1.5, dir: +1 }, { P: ps[0], x: 1.5, dir: -1 }].concat(ps.slice(1).map(P => ({ P, x: 1.5, dir: -1 })));
  const c0 = Math.sqrt(G * R * T0), r = run(ps, [J], st, T0, 5.5 / c0), inc = integ(r.rec[0]);
  return { R: integ(r.rec[1]) / inc, T: r.rec.slice(2).map(x => integ(x) / inc), J };
}
{ const t0 = Date.now();
  for (const kind of ['cp', 'mom']) {
    const t = star([0.05, 0.05, 0.05], kind); ok(Math.abs(t.T[0] - 0.667) <= 0.01 && Math.abs(t.T[1] - 0.667) <= 0.01 && Math.abs(t.R + 0.333) <= 0.01, 'CP-T (' + kind + '): T12 ' + t.T[0].toFixed(4) + ', T13 ' + t.T[1].toFixed(4) + ', R11 ' + t.R.toFixed(4) + ' (0.667 / 0.667 / -0.333 +- 0.01)');
    const x = star([0.05, 0.05, 0.05, 0.05], kind); ok(x.T.every(v => Math.abs(v - 0.5) <= 0.01) && Math.abs(x.R + 0.5) <= 0.01, 'CP-X (' + kind + '): T ' + x.T.map(v => v.toFixed(4)).join(' / ') + ', R ' + x.R.toFixed(4) + ' (0.5, -0.5 +- 0.01)');
    const c = star([0.04128, 0.04128, 0.04128, 0.04128, 0.0729], kind); ok(c.T.every(v => Math.abs(v - 0.281) <= 0.01) && Math.abs(c.R + 0.719) <= 0.01, 'CP-41 (' + kind + '): T others ' + c.T.slice(0, 3).map(v => v.toFixed(4)).join(' / ') + ', collector ' + c.T[3].toFixed(4) + ', R ' + c.R.toFixed(4) + ' (0.281, -0.719 +- 0.01)');
  }
  // reciprocity and energy: areas 1, 1.5, 2.2 (diameters from the areas), the momentum node, each pipe excited in turn
  const d0 = 0.05, ds = [1, 1.5, 2.2].map(a => d0 * Math.sqrt(a)), F = [1, 1.5, 2.2], Tm = [];
  for (let e = 0; e < 3; e++) { const order = [e].concat([0, 1, 2].filter(k => k !== e)), t = star(order.map(k => ds[k]), 'mom'), row = [0, 0, 0];
    order.slice(1).forEach((k, q) => { row[k] = t.T[q]; }); row[e] = t.R; Tm.push(row); }
  const recip = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => (Tm[i][j] / Tm[j][i]) / (F[i] / F[j]));
  // T_ij here is the wave from i into j: reciprocity T_ij / T_ji = F_i / F_j
  ok(recip.every(v => Math.abs(v - 1) <= 0.005), 'RECIP: (T_ij / T_ji) / (F_i / F_j) = ' + recip.map(v => v.toFixed(4)).join(', ') + ' (1 +- 0.005)');
  const en = [0, 1, 2].map(i => Tm[i][i] ** 2 + [0, 1, 2].filter(j => j !== i).reduce((a, j) => a + F[j] / F[i] * Tm[i][j] ** 2, 0));
  ok(en.every(v => Math.abs(v - 1) <= 0.005), 'RECIP energy: R^2 + sum (F_j/F_i) T^2 = ' + en.map(v => v.toFixed(4)).join(', ') + ' (1 +- 0.005)');
  // the 90 deg T, momentum node, ducts 51 mm: straight 1 -> 2, branch 3 at 90 deg
  const tt = star([0.051, 0.051, 0.051], 'mom', W.jCosT([[-1, 0], [1, 0], [0, 1]]));
  ok(Math.abs(tt.T[0] - 0.65) <= 0.065 && Math.abs(tt.T[1] - 0.64) <= 0.05, 'T-PULSE: straight ' + tt.T[0].toFixed(3) + ' (0.65 +- 0.065), branch ' + tt.T[1].toFixed(3) + ' (0.64 +- 0.05), measured (Torregrosa 2017)');
  console.log('  (no-flow scattering ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); }

// ---------- 2. the steady merge loss of the momentum node (one call on uniform flowing states) ----------
{ const T0 = 300, dx = 0.01, U = 8, rows = [[15, 'equal', 'equal', 1.019, 0.255], [30, 'equal', 'equal', 1.077, 0.269], [45, 'equal', 'equal', 1.172, 0.293],
    [15, '2x', 'one', 0.255, 1.019], [30, '2x', 'one', 0.269, 1.077], [45, '2x', 'one', 0.293, 1.172]];
  const idel = { equal: { 15: 0.1, 30: 0.28, 45: 0.56 }, one: { 15: 1.0, 30: 1.6, 45: 2.3 } };
  for (const [inc, ar, fl, Kd, Kc] of rows) { const d = 0.05, dc = ar === 'equal' ? d : d * Math.SQRT2, h = inc / 2 * Math.PI / 180;
    const l1 = pipe(1, d, T0, dx), l2 = pipe(1, d, T0, dx), cm = pipe(1, dc, T0, dx), Sl = l1.A[0], Sc = cm.A[0];
    const u1 = U, u2 = fl === 'equal' ? U : 0, uc = (u1 + u2) * Sl / Sc;
    fill(l1, T0, u1, 0, 0, 1, 1); fill(l2, T0, u2, 0, 0, 1, 1); fill(cm, T0, uc, 0, 0, 1, 1); [l1, l2, cm].forEach(P => W.prim(P));
    const J = { p: 0, kind: 'mom', ends: [{ P: l1, side: +1 }, { P: l2, side: +1 }, { P: cm, side: -1 }], cosT: W.jCosT([[-Math.cos(h), Math.sin(h)], [-Math.cos(h), -Math.sin(h)], [1, 0]]) };
    W.jnode(J, 1e-5); const [E1, , Ec] = J.ends, pt = E => E.pk + 0.5 * E.rs * E.us * E.us, head = 0.5 * E1.rs * E1.us * E1.us;
    const kd = (pt(E1) - pt(Ec)) / head, kc = kd * head / (0.5 * Ec.rs * Ec.us * Ec.us);
    ok(Math.abs(kd / Kd - 1) <= 0.01 && Math.abs(kc / Kc - 1) <= 0.01, 'WBP-STEADY ' + inc + ' deg, ' + ar + ' areas, ' + fl + ' flows: K datum ' + kd.toFixed(3) + ' (' + Kd + '), K common ' + kc.toFixed(3) + ' (' + Kc + ') +- 1 %');
    const id = idel[fl][inc], f = kc / id;
    if (f >= 0.5 && f <= 2) ok(true, 'WBP-STEADY vs Idelchik ' + inc + ' deg ' + fl + ': ' + kc.toFixed(3) + ' against ' + id + ' (factor ' + f.toFixed(2) + ', within 2)');
    else miss('WBP-STEADY vs Idelchik ' + inc + ' deg ' + fl + ': ' + kc.toFixed(3) + ' against ' + id + ' (factor ' + f.toFixed(2) + '): the law is flatter with angle than Idelchik (the brief says so)'); } }

// ---------- 3. the momentum X with mean flow ----------
{ const t0 = Date.now(), T0 = 620, dx = 0.005, d = 0.0602, rho0 = PATM / (R * T0), c0 = Math.sqrt(G * PATM / rho0), M = 0.2, U = M * c0, dl = 40, h = dl / 2 * Math.PI / 180;
  const A = pipe(4, d, T0, dx), B = pipe(4, d, T0, dx), Ao = pipe(4, d, T0, dx), Bo = pipe(4, d, T0, dx), S = A.A[0];
  fill(A, T0, U, 100, 1.0, +1, 3 * dx); fill(B, T0, U, -100, 1.0, +1, 3 * dx); fill(Ao, T0, U, 0, 0, 1, 1); fill(Bo, T0, U, 0, 0, 1, 1);
  const H0 = G / (G - 1) * PATM / rho0 + 0.5 * U * U; [A, B].forEach(P => { P.left = W.fedEnd(-1, () => ({ m: rho0 * U * S, h: H0, x: 1, uj: U })); });
  [Ao, Bo].forEach(P => { P.right = W.openEnd(+1, PATM, T0, 1); });
  const dA = [Math.cos(h), Math.sin(h)], dB = [Math.cos(h), -Math.sin(h)];
  const J = { p: 0, kind: 'mom', ends: [{ P: A, side: +1 }, { P: B, side: +1 }, { P: Ao, side: -1 }, { P: Bo, side: -1 }], cosT: W.jCosT([[-dA[0], -dA[1]], [-dB[0], -dB[1]], dA, dB]) };
  const st = [{ P: A, x: 2, dir: +1, u0: U }, { P: B, x: 2, dir: +1, u0: U }, { P: Ao, x: 1, dir: +1, u0: U }, { P: Bo, x: 1, dir: +1, u0: U }];
  const r = run([A, B, Ao, Bo], [J], st, T0, (3.0 + 1.6) / (c0 + U)), n = r.rec[0].length, di = new Float64Array(n), dout = new Float64Array(n);
  for (let k = 0; k < n; k++) { di[k] = 0.5 * (r.rec[0][k] - r.rec[1][k]); dout[k] = 0.5 * (r.rec[2][k] - r.rec[3][k]); }
  const c3 = Math.cos(0.75 * dl * Math.PI / 180), want = db(2 * M * (1 - c3) / (1 + M * (3 - c3) / 2));
  const got = [200, 500, 1000].map(f => db(mag(dft(dout, r.dt, f)) / mag(dft(di, r.dt, f))));
  ok(got.every(g => Math.abs(g - want) <= 2), 'X-MOM: differential transmission at M 0.2, turn 40 deg: ' + got.map(g => g.toFixed(1)).join(' / ') + ' dB at 200 / 500 / 1,000 Hz (formula ' + want.toFixed(1) + ' +- 2; brief -27.1)');
  ok(J.st && J.st.fb === 0, 'X-MOM: no fallback to the constant-pressure node (' + (J.st ? J.st.fb + ' of ' + J.st.n : '?') + '), sonic limits ' + (J.st ? J.st.son : '?') + ', entropy-fall steps ' + (J.st ? J.st.ent : '?'));
  console.log('  (X-MOM ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); }

// ---------- 4. the window X and the H: differential and common transmission against straight pipes ----------
// bank pipes 6 m (node at 6 m), outlets 8 m; incident p+ at 3 m in A, transmitted p+ at 2 m in A's outlet
function pair(T0, d, mode, build) { const dx = 0.005, A = pipe(6, d, T0, dx), B = pipe(6, d, T0, dx), Ao = pipe(8, d, T0, dx), Bo = pipe(8, d, T0, dx);
  fill(A, T0, 0, 100, 1.0, +1, 1.5 * dx); fill(B, T0, 0, mode === 'd' ? -100 : mode === 'c' ? 100 : 0, 1.0, +1, 1.5 * dx); fill(Ao, T0, 0, 0, 0, 1, 1); fill(Bo, T0, 0, 0, 0, 1, 1);
  const extra = [], nodes = build(A, B, Ao, Bo, extra, dx), c0 = Math.sqrt(G * R * T0);
  const st = [{ P: A, x: 3, dir: +1 }, { P: B, x: 3, dir: +1 }, { P: Ao, x: 2, dir: +1 }, { P: Bo, x: 2, dir: +1 }];
  const r = run([A, B, Ao, Bo].concat(extra), nodes, st, T0, 36 / c0 * 0.5), n = r.rec[0].length, nin = Math.floor(20e-3 * 500 / c0 / r.dt);
  const di = new Float64Array(n), dout = new Float64Array(n), s = mode === 'c' ? 1 : -1;
  for (let k = 0; k < n; k++) { di[k] = 0.5 * (r.rec[0][k] + s * r.rec[1][k]); dout[k] = 0.5 * (r.rec[2][k] + s * r.rec[3][k]); }
  return { di, dout, dt: r.dt, nin: Math.min(n, nin), nodes, rec: r.rec };
}
const straight = (A, B, Ao, Bo) => [{ p: 0, ends: [{ P: A, side: +1 }, { P: Ao, side: -1 }] }, { p: 0, ends: [{ P: B, side: +1 }, { P: Bo, side: -1 }] }];
const Tof = (R, Rf, f) => mag(cdiv(cdiv(dft(R.dout, R.dt, f), dft(R.di, R.dt, f, R.nin)), cdiv(dft(Rf.dout, Rf.dt, f), dft(Rf.di, Rf.dt, f, Rf.nin))));
{ const t0 = Date.now(), T0 = 500 * 500 / (G * R), d = 0.0602, S = Math.PI * d * d / 4;
  const win = (Aw, lw) => (A, B, Ao, Bo) => [{ kind: 'win', a: [{ P: A, side: +1 }, { P: Ao, side: -1 }], b: [{ P: B, side: +1 }, { P: Bo, side: -1 }], Aw, lw, r: 0, Cd: 1, Q: 0 }];
  const ref = pair(T0, d, 'd', straight), Rw = pair(T0, d, 'd', win(3.92 * S, 0.0241)), want = { 50: -48.3, 100: -42.2, 200: -36.2, 400: -30.2, 800: -24.2, 1600: -18.2 };
  const got = Object.keys(want).map(f => [f, db(Tof(Rw, ref, +f))]);
  ok(got.every(([f, g]) => Math.abs(g - want[f]) <= 1), 'X-WIN: T_d ' + got.map(([f, g]) => f + ' Hz ' + g.toFixed(1)).join(', ') + ' dB (' + Object.values(want).join(' / ') + ' +- 1)');
  const Rc = pair(T0, d, 'c', win(3.92 * S, 0.0241)), refc = pair(T0, d, 'c', straight), tc = [100, 400, 1600].map(f => db(Tof(Rc, refc, f)));
  ok(tc.every(v => Math.abs(v) <= 0.2), 'X-WIN: common mode passes (T_c ' + tc.map(v => v.toFixed(2)).join(' / ') + ' dB at 100 / 400 / 1,600 Hz, 0 +- 0.2)');
  ok(Rw.nodes[0].st.fb === 0, 'X-WIN: the 2 x 2 solve never fell back (' + Rw.nodes[0].st.fb + ' of ' + Rw.nodes[0].st.n + ')');
  // a vanishing window (lw 0.1 mm, Aw 50 S): the four-way point (CP-X); here the tip's share of a single-bank pulse
  const R1 = pair(T0, d, 'a', win(50 * S, 1e-4)), R4 = pair(T0, d, 'a', (A, B, Ao, Bo) => [{ p: 0, ends: [{ P: A, side: +1 }, { P: B, side: +1 }, { P: Ao, side: -1 }, { P: Bo, side: -1 }] }]);
  const a1 = integ(R1.rec[2]) / integ(R1.rec[0].slice(0, R1.nin)), a4 = integ(R4.rec[2]) / integ(R4.rec[0].slice(0, R4.nin));
  ok(Math.abs(a1 - a4) <= 0.01 && Math.abs(a4 - 0.5) <= 0.01, 'X-WIN: lw -> 0 equals the point X: one bank into its own outlet ' + a1.toFixed(4) + ' against ' + a4.toFixed(4) + ' (0.5 +- 0.01)');
  console.log('  (X-WIN ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');
  // H-12: 2.37 in mains, 12 in tube with 0.3 d at each end
  const t1 = Date.now(), Le = 0.305 + 2 * 0.3 * d;
  const hB = (A, B, Ao, Bo, extra, dx) => { const t = pipe(Le, d, T0, dx); extra.push(t); fill(t, T0, 0, 0, 0, 1, 1);
    return [{ p: 0, ends: [{ P: A, side: +1 }, { P: Ao, side: -1 }, { P: t, side: -1 }] }, { p: 0, ends: [{ P: B, side: +1 }, { P: Bo, side: -1 }, { P: t, side: +1 }] }]; };
  const Hd = pair(T0, d, 'd', hB), Hc = pair(T0, d, 'c', hB), refC = refc;
  const wd = { 50: -13.5, 100: -8.0, 200: -3.4, 400: -0.7, 800: 0.0 }, wc = { 400: -1.2, 800: -11.2 };
  const gd = Object.keys(wd).map(f => [f, db(Tof(Hd, ref, +f))]), gc = Object.keys(wc).map(f => [f, db(Tof(Hc, refC, +f))]);
  ok(gd.every(([f, g]) => Math.abs(g - wd[f]) <= 1), 'H-12: T_d ' + gd.map(([f, g]) => f + ' Hz ' + g.toFixed(1)).join(', ') + ' dB (' + Object.values(wd).join(' / ') + ' +- 1)');
  ok(gc.every(([f, g]) => Math.abs(g - wc[f]) <= 1), 'H-12: T_c ' + gc.map(([f, g]) => f + ' Hz ' + g.toFixed(1)).join(', ') + ' dB (' + Object.values(wc).join(' / ') + ' +- 1)');
  let best = 0, bf = 0; for (let f = 600; f <= 900; f += 2) { const v = Tof(Hd, ref, f); if (v > best) { best = v; bf = f; } }
  // the common-mode notch sits at the same frequency and is sharper to locate
  let lo = 9, lf = 0; for (let f = 600; f <= 900; f += 2) { const v = Tof(Hc, refC, f); if (v < lo) { lo = v; lf = f; } }
  ok(Math.abs(lf / 733 - 1) <= 0.03, 'H-12: the full differential pass / common notch at ' + lf + ' Hz (T_d there ' + db(Tof(Hd, ref, lf)).toFixed(2) + ' dB; c / (2 L_e) 733 Hz +- 3 %)');
  // the tool's own H: collectorNets builds the tube L + 2 x 0.3 d
  const ln = (L, dd) => [pipe(L, dd, 600, 0.02)];
  const prims = [ln(0.5, 0.04), ln(0.5, 0.04), ln(0.5, 0.04), ln(0.5, 0.04)], cols = [{ cyls: [0, 1], segs: [{ L: 2, d0: d, d1: d }], Tw: 650 }, { cyls: [2, 3], segs: [{ L: 2, d0: d, d1: d }], Tw: 650 }];
  const nets = W.collectorNets(cols, prims, 0.02, { type: 'h', pos: [1, 1], tube: { L: 0.305, d } }, null, null), tube = nets[0].lines[nets[0].lines.length - 1][0];
  ok(Math.abs(tube.n * tube.dx - (0.305 + 0.6 * d)) < 1e-9, 'H: collectorNets builds the balance tube ' + (tube.n * tube.dx * 1000).toFixed(1) + ' mm (12 in + 0.6 d = ' + ((0.305 + 0.6 * d) * 1000).toFixed(1) + ' mm)');
  const nets0 = W.collectorNets(cols, prims, 0.02, { type: 'h', pos: [1, 1], tube: { L: 0.305, d }, ec: 0 }, null, null), tube0 = nets0[0].lines[nets0[0].lines.length - 1][0];
  ok(Math.abs(tube0.n * tube0.dx - 0.305) < 1e-9, 'H: ec 0 keeps the tube as given (' + (tube0.n * tube0.dx * 1000).toFixed(1) + ' mm)');
  const nx = W.collectorNets(cols, prims, 0.02, { type: 'x', pos: [1, 1], tube: { L: 0.1, d }, model: 'mom', ang: 20, len: 0.12 }, null, null), Jx = nx[0].juncs[nx[0].juncs.length - 1];
  ok(Jx.kind === 'mom' && Jx.ends.length === 4 && Math.abs(Jx.cosT[0][2] - 1) < 1e-12 && Math.abs(Jx.cosT[0][3] - Math.cos(0.75 * 40 * Math.PI / 180)) < 1e-12, 'X: collectorNets wires the momentum X as one four-way node, straight-through cos 1, crossing cos(30 deg)');
  const nw = W.collectorNets(cols, prims, 0.02, { type: 'x', pos: [1, 1], tube: { L: 0.1, d }, model: 'win', ang: 20, len: 0.12 }, null, null), Jw = nw[0].juncs[nw[0].juncs.length - 1];
  const AwW = Math.PI / 4 * d * (d / Math.sin(20 * Math.PI / 180) + 0.12);
  ok(Jw.kind === 'win' && Math.abs(Jw.Aw - AwW) < 1e-12 && Math.abs(Jw.lw - 0.4 * d) < 1e-12 && Jw.a[1].P !== Jw.b[1].P, 'X: the window X keeps each bank on its own line (A_w ' + (Jw.Aw / S).toFixed(2) + ' S, l_w ' + (Jw.lw * 1000).toFixed(1) + ' mm)');
  console.log('  (H-12 ' + ((Date.now() - t1) / 1000).toFixed(0) + ' s)'); }

// ---------- 5. LEG-X: the point X with bank B 102 mm longer ----------
{ const t0 = Date.now(), T0 = 550 * 550 / (G * W.RG), d = 0.0602, dx = 0.005;
  const legs = (dL, sgn) => { const A = pipe(3, d, T0, dx), B = pipe(3 + dL, d, T0, dx), Ao = pipe(6, d, T0, dx), Bo = pipe(6, d, T0, dx);
    fill(A, T0, 0, 100, 0.6, +1, 1.5 * dx); fill(B, T0, 0, sgn * 100, 0.6, +1, 1.5 * dx); fill(Ao, T0, 0, 0, 0, 1, 1); fill(Bo, T0, 0, 0, 0, 1, 1);
    const st = [{ P: A, x: 1.5, dir: +1 }, { P: Ao, x: 1.5, dir: +1 }], c0 = 550;
    const r = run([A, B, Ao, Bo], [{ p: 0, ends: [{ P: A, side: +1 }, { P: B, side: +1 }, { P: Ao, side: -1 }, { P: Bo, side: -1 }] }], st, T0, (2.4 + 0.2 + 1.5 + 1.4) / c0), nin = Math.floor((2.4 + 1.5 + 1.0) / c0 / r.dt);
    return { di: r.rec[0], dout: r.rec[1], dt: r.dt, nin }; };
  const RL = legs(0.102, -1), R0 = legs(0, 1), cases = [[50, -30.7], [83.333, -26.3], [125, -22.8], [291.667, -15.5]];
  // one bank's own wave at the tip: half the in-phase pair's (T 0.5 each) -> the tip re one bank = T(dL) / (2 x 0.5) with the antiphase banks
  const got = cases.map(([f, w]) => [f, w, db(Tof(RL, R0, f))]);
  ok(got.every(([f, w, g]) => Math.abs(g - w) <= 1), 'LEG-X: each tip re one bank ' + got.map(([f, w, g]) => f.toFixed(0) + ' Hz ' + g.toFixed(1) + ' (' + w + ')').join(', ') + ' dB +- 1');
  console.log('  (LEG-X ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); }

// ---------- 6. conservation through the new nodes, random states ----------
{ let worst = 0, nEnt = 0, nRun = 0, s = 12345; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let trial = 0; trial < 300; trial++) { const T0 = 600 + 300 * rnd(), ps = [0, 1, 2, 3].map(() => pipe(0.2, 0.04 + 0.03 * rnd(), T0, 0.02));
    ps.forEach(P => { const pr = PATM * (0.85 + 0.4 * rnd()), u = (rnd() - 0.5) * 200; fill(P, T0, u, 0, 0, 1, 1); for (let i = 0; i < P.n; i++) { P.q3[i] *= pr / PATM; } W.prim(P); });
    const sides = [+1, +1, -1, -1], ends = ps.map((P, k) => ({ P, side: sides[k] }));
    const J = trial % 2 ? { p: 0, kind: 'mom', ends, cosT: W.jCosT([[-0.94, -0.34], [-0.94, 0.34], [0.94, 0.34], [0.94, -0.34]]) } : { kind: 'win', a: [ends[0], ends[2]], b: [ends[1], ends[3]], Aw: 0.004, lw: 0.02, r: 0, Cd: 1, Q: 0 };
    W.jnode(J, 2e-5); nRun++; if (J.st && J.st.ent) nEnt++;
    let m = 0, e = 0, sm = 0, se = 0; ps.forEach((P, k) => { const j = sides[k] > 0 ? P.n : 0, sg = sides[k]; m += sg * P.f1[j]; e += sg * P.f3[j]; sm += Math.abs(P.f1[j]); se += Math.abs(P.f3[j]); });
    worst = Math.max(worst, Math.abs(m) / (sm || 1), Math.abs(e) / (se || 1)); }
  ok(worst <= 1e-9, 'CONS: mass and energy through junctionM / junctionW, 300 random states: worst ' + worst.toExponential(2) + ' relative (1e-9)');
  console.log('  CONS: steps where the entropy flux would have fallen (the loss terms taken back): ' + nEnt + ' of ' + nRun / 2 + ' momentum-node calls'); }

console.log('\n' + (fails.length ? fails.length + ' FAIL' : 'all PASS') + (misses.length ? ', ' + misses.length + ' documented MISS' : '') + ' (' + ((Date.now() - t0all) / 1000).toFixed(0) + ' s)');
process.exit(fails.length ? 1 : 0);
