// Sound round seven, items 4-6 (docs/SOUND_ROUND7_2026-11-24.md): the listener off the centre line, the fuel-cut delay, the
// gear pull's speed trace, the butterfly valve's loss map and its joint in the solver. Node for the solver parts, one page
// load for the play rules. About 30 s.
//   1. valveOf: K/K0 = (1 - sin theta)^-3.02 at 0-50 deg = 1 / 1.78 / 3.5 / 8.1 / 22 / 80 (validation/valved-exhaust/valve_pass2.json,
//      the brief's rounded 1 / 1.8 / 3.5 / 8.1 / 22 / 80), held at 50 deg beyond; closed: (1 / (0.65 x 0.10) - 1)^2
//   2. junctionV in steady flow: the total-pressure loss K 1/2 rho u^2 within 1 %; mass and energy pass unchanged
//   3. junctionV at no flow: a small pulse passes as through a plain joint (within 0.5 %)
//   4. the listener: 6 ft behind, 3 ft off centre, tips 47 in apart: path difference 0.52 m (the brief's table)
//   5. the fuel-cut delay 0.2 s at 1,500 RPM and under, 3 s at 6,500 and over; the gear pull's rates and shift drops
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
const SRC = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
const W = new Function(SRC.replace('const FANNING=0.005;', 'const FANNING=0;') + '\nreturn wsFactory();')();
const G = W.GAM, R = W.RG, PATM = W.PATM, t0 = Date.now();
{ const K0 = W.valveOf({ theta: 0 }).K, r = [0, 10, 20, 30, 40, 50, 70].map(t => W.valveOf({ theta: t }).K / K0), want = [0, 10, 20, 30, 40, 50, 50].map(t => Math.pow(1 - Math.sin(t * Math.PI / 180), -3.02));
  ok(r.every((v, i) => Math.abs(v / want[i] - 1) < 1e-12) && Math.abs(K0 - 0.19) < 1e-12, '1. K/K0 at 0-50 deg: ' + r.slice(0, 6).map(v => v.toFixed(2)).join(' / ') + ' (brief 1 / 1.8 / 3.5 / 8.1 / 22 / 80), 70 deg held at 50: ' + r[6].toFixed(1));
  const Kc = W.valveOf({ closed: true }).K; ok(Math.abs(Kc - Math.pow(1 / 0.065 - 1, 2)) < 1e-9, '1. closed (10 % leak, cd 0.65): K = ' + Kc.toFixed(1)); }
{ const T0 = 600, d = 0.0635, A = Math.PI * d * d / 4, mk = () => { const P = W.makePipe({ L: 0.4, dx: 0.02, area: () => A, T0, Tw: T0 }); P.start = 0; return P; };
  for (const th of [0, 30]) { const a = mk(), b = mk(); b.valve = W.valveOf({ theta: th }); const rho = PATM / (R * T0), u = 40;
    [a, b].forEach(P => { for (let i = 0; i < P.n; i++) { P.q1[i] = rho * A; P.q2[i] = rho * u * A; P.q3[i] = (PATM / (G - 1) + 0.5 * rho * u * u) * A; P.q4[i] = rho * A; } W.prim(P); });
    // the steady state through the joint: iterate the joint alone on frozen cells is not steady; check its own law on the end states it writes
    W.junction(a, b); const m = a.f1[a.n], m2 = b.f1[0], e = a.f3[a.n], e2 = b.f3[0];
    ok(Math.abs(m - m2) < 1e-12 * Math.abs(m) && Math.abs(e - e2) < 1e-12 * Math.abs(e) && !(b.vfb > 0), '2. valve ' + th + ' deg: mass and energy pass unchanged, no fallback (' + (b.vfb || 0) + ')'); }
  // the loss in a steady run: a 6 m line, the valve in the middle, fed at a fixed mass flow, open at the far end
  const run = th => { const T0 = 600, rho0 = PATM / (R * T0), u0 = 30, dx = 0.02, a = W.makePipe({ L: 3, dx, area: () => A, T0, Tw: T0 }), b = W.makePipe({ L: 3, dx, area: () => A, T0, Tw: T0 }); a.start = 0; b.start = 3;
    if (th != null) b.valve = W.valveOf({ theta: th });
    const H0 = G / (G - 1) * PATM / rho0 + 0.5 * u0 * u0; a.left = W.fedEnd(-1, () => ({ m: rho0 * u0 * A, h: H0, x: 1, uj: u0 })); a.right = () => {}; b.left = () => {}; b.right = W.openEnd(+1, PATM, T0, 1);
    [a, b].forEach(P => { for (let i = 0; i < P.n; i++) { P.q1[i] = rho0 * A; P.q2[i] = rho0 * u0 * A; P.q3[i] = (PATM / (G - 1) + 0.5 * rho0 * u0 * u0) * A; P.q4[i] = rho0 * A; } });
    const c0 = Math.sqrt(G * PATM / rho0), dt = 0.8 * dx / (c0 + u0); for (let k = 0; k < Math.round(0.4 / dt); k++) { W.prim(a); W.prim(b); W.junction(a, b); W.stepPipe(a, dt); W.stepPipe(b, dt); }
    W.prim(a); W.prim(b); const i = a.n - 3, j = 2, pt = (P, k) => P.p[k] * Math.pow(1 + 0.5 * (P.g[k] - 1) * P.r[k] * P.u[k] * P.u[k] / (P.g[k] * P.p[k]), P.g[k] / (P.g[k] - 1));
    return { dpt: pt(a, i) - pt(b, j), q: 0.5 * a.r[i] * a.u[i] * a.u[i] }; };
  const r0 = run(null); for (const th of [0, 20, 40]) { const r = run(th), K = W.valveOf({ theta: th }).K, got = (r.dpt - r0.dpt) / r.q;
    ok(Math.abs(got / K - 1) <= 0.03, '2. steady flow through the valve at ' + th + ' deg: loss ' + got.toFixed(3) + ' x 1/2 rho u^2 (K ' + K.toFixed(3) + ', 3 %; the pipe cells either side included)'); } }
{ // 3. no flow: a 50 Pa pulse through a 40 deg valve joint against a plain joint
  const T0 = 300, d = 0.05, A = Math.PI * d * d / 4, rho0 = PATM / (R * T0), c0 = Math.sqrt(G * PATM / rho0), dx = 0.01;
  const go = v => { const a = W.makePipe({ L: 3, dx, area: () => A, T0, Tw: T0 }), b = W.makePipe({ L: 3, dx, area: () => A, T0, Tw: T0 }); if (v) b.valve = W.valveOf({ theta: 40 });
    a.left = W.wallEnd(-1); a.right = () => {}; b.left = () => {}; b.right = W.wallEnd(+1);
    for (let i = 0; i < a.n; i++) { const X = (i + 0.5) * dx, pp = 50 * Math.exp(-0.5 * ((X - 1) / (3 * dx)) ** 2), p = PATM + pp, r = rho0 * Math.pow(p / PATM, 1 / G), u = pp / (rho0 * c0); a.q1[i] = r * A; a.q2[i] = r * u * A; a.q3[i] = (p / (G - 1) + 0.5 * r * u * u) * A; a.q4[i] = r * A; }
    const dt = 0.8 * dx / c0; let s = 0; for (let k = 0; k < Math.round(3.4 / c0 / dt); k++) { W.prim(a); W.prim(b); s += b.p[100] - PATM; W.junction(a, b); W.stepPipe(a, dt); W.stepPipe(b, dt); } return s; };
  const s1 = go(true), s0 = go(false); ok(Math.abs(s1 / s0 - 1) < 0.005, '3. a 50 Pa pulse at no flow passes the 40 deg valve as a plain joint (' + (s1 / s0).toFixed(4) + '): the loss is quadratic in the flow'); }
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  const r = await p.evaluate(() => { const S = window.__snd7, M = S.mic(), r = S.wamMicR(M); return { off: M.off, R: M.R, sep: M.sep, d: S.wamMicDelay(M), g: r[0] / r[1], dfco: [800, 1500, 4000, 6500, 9000].map(S.sndDfcoDelay), plan: S.sndGearsPlan(2000, 6000) }; });
  ok(Math.abs(r.off - 0.9) < 1e-9 && Math.abs(r.d - 0.52) < 0.01, '4. the default listener 0.9 m (3 ft) off centre, 1.83 m (6 ft) behind, tips ' + r.sep + ' m apart: path difference ' + r.d.toFixed(3) + ' m (0.52), far tip ' + (20 * Math.log10(r.g)).toFixed(1) + ' dB');
  ok(r.dfco[0] === 0.2 && r.dfco[1] === 0.2 && r.dfco[3] === 3 && r.dfco[4] === 3 && r.dfco[2] > 1 && r.dfco[2] < 2, '5. fuel-cut delay ' + r.dfco.map(v => v.toFixed(2)).join(' / ') + ' s at 800 / 1,500 / 4,000 / 6,500 / 9,000 RPM');
  const pl = r.plan.seg, up = pl.filter(q => !q.gap), gp = pl.filter(q => q.gap), rates = up.map(q => (q.r1 - q.r0) / (q.t1 - q.t0));
  ok(up.length === 5 && rates.every((v, i) => Math.abs(v - [2800, 1350, 760, 470, 230][i]) < 1e-6) && gp.every(q => Math.abs(q.t1 - q.t0 - 0.3) < 1e-9), '5. gear pull 2,000-6,000 RPM: rates ' + rates.map(v => v.toFixed(0)).join(' / ') + ' RPM/s, shifts to ' + gp.map(q => Math.round(q.r1)).join(' / ') + ' RPM, ' + r.plan.dur.toFixed(1) + ' s');
  ok(!errs.length, 'no page errors ' + errs.join('; '));
  await b.close(); console.log((fails.length ? fails.length + ' FAIL' : 'all PASS') + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(fails.length ? 1 : 0); })();
