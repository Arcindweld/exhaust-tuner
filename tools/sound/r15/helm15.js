// helm15.js (round fifteen, item 3): round fourteen's Helmholtz rig (tools/sound/r14/intake14.js PART=helm, unchanged but for
// these lines) with the plenum port's inner end correction as the page now applies it (plenPortOf): the neck lengthened at its
// plenum end by PLEN_PORT x its radius (read from the page); corr 2: the volume also less the extension's gas (A x the extension),
// the law first tried and not kept. Each case run as-is (corr 0, the page before the round), corr 1 (the page now) and corr 2, on 40 / 20 / 10 mm cells; the analytic resonance tan(k Le) = A / (k V) with
// Le = L + 0.6133 a (the radiating end) + PLEN_PORT a (the inner end), V the plenum's own volume.
//   node tools/sound/r15/helm15.js > tools/sound/r15/results/helm15.json
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
const WS = new Function(html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();')) + '\nreturn wsFactory();')();
const KP = +html.match(/const PLEN_PORT=([0-9.]+);/)[1], out = { part: 'helm', PLEN_PORT: KP, rows: [] };
{
  const GAM = WS.GAM, RG = WS.RG, CV = WS.CV, PA = WS.PATM, T0 = 298.15, C0 = Math.sqrt(GAM * RG * T0);
  const CASES = [{ V: 0.005, L: 0.3, d: 0.05 }, { V: 0.010, L: 0.2, d: 0.075 }, { V: 0.002, L: 0.15, d: 0.04 }];
  for (const cs of CASES) for (const dx of [0.04, 0.02, 0.01]) for (const corr of [0, 1, 2]) {
    const A = Math.PI / 4 * cs.d * cs.d, a = cs.d / 2, Lp = cs.L + (corr ? KP * a : 0), Vp = cs.V - (corr === 2 ? A * KP * a : 0), P = WS.makePipe({ L: Lp, dx: Math.min(dx, Lp / 6), area: () => A, T0, Tw: T0 }); P.slope = WS.LIMITERS.mc; WS.prim(P);
    const PL = { V: Vp, T: T0, x: 1, R: RG, m: (PA + 300) * Vp / (RG * T0) }; PL.p = PL.m * RG * PL.T / PL.V;
    P.left = WS.openEnd(-1, PA, T0, 1, 'unflanged'); P.right = WS.plenEnd(+1, PL);
    const dt = 0.8 * P.dx / C0, tEnd = 0.25, y = [], tt = []; let t = 0;
    while (t < tEnd) { WS.prim(P); PL.p = PL.m * RG * PL.T / PL.V; WS.stepPipe(P, dt); const j = P.n, dm = P.f1[j], dU = P.f3[j]; const U = PL.m * CV * PL.T + dt * dU, m2 = PL.m + dt * dm; PL.m = m2; PL.T = U / (m2 * CV); y.push(PL.p - PA); tt.push(t); t += dt; }
    // the ring: zero crossings of the volume's pressure after the first 10 ms -> frequency; the peaks' log decrement -> Q
    const zc = []; for (let i = 1; i < y.length; i++) if (tt[i] > 0.01 && y[i - 1] < 0 && y[i] >= 0) zc.push(tt[i - 1] + (tt[i] - tt[i - 1]) * (-y[i - 1]) / (y[i] - y[i - 1]));
    const fMeas = zc.length > 2 ? (zc.length - 1) / (zc[zc.length - 1] - zc[0]) : NaN;
    const pk = []; for (let k = 0; k + 1 < zc.length; k++) { let m = 0; for (let i = 0; i < y.length; i++) if (tt[i] >= zc[k] && tt[i] < zc[k + 1]) m = Math.max(m, y[i]); pk.push(m); }
    const good = pk.filter(v => v > 1e-3); const dec = good.length > 3 ? Math.log(good[0] / good[good.length - 1]) / (good.length - 1) : NaN;
    // the analytic resonance: tan(k Le) = A / (k V), the lowest root; Le with the model's end correction, and with a real neck's
    const root = Le => { let lo = 1e-6, hi = Math.PI / 2 / Le - 1e-9; for (let it = 0; it < 200; it++) { const k = 0.5 * (lo + hi); if (Math.tan(k * Le) - A / (k * cs.V) > 0) hi = k; else lo = k; } return 0.5 * (lo + hi) * C0 / (2 * Math.PI); };
    const fModel = root(cs.L + 0.6133 * a), fReal = root(cs.L + 0.6133 * a + KP * a), fLump = C0 / (2 * Math.PI) * Math.sqrt(A / (cs.V * (cs.L + 0.6133 * a)));
    // the radiation's own Q at that frequency (Silva's |R| of the unflanged end, the energy a cycle lost against the stored): Q = 2 pi / (1 - |R|^2) x (the neck's share) is
    // not separated here; the decay is reported as Q = pi / (log decrement)
    out.rows.push({ corr, V_L: cs.V * 1000, neckL_mm: cs.L * 1000, neckD_mm: cs.d * 1000, dx, f_measured: +fMeas.toFixed(2), f_analytic_model: +fModel.toFixed(2), err_pct_vs_no_inner: +(100 * (fMeas / fModel - 1)).toFixed(3), err_pct_vs_with_inner: +(100 * (fMeas / fReal - 1)).toFixed(3), f_lumped: +fLump.toFixed(2), f_with_inner_end_corr: +fReal.toFixed(2), Q: +(Math.PI / dec).toFixed(1), rings: zc.length });
    console.error(JSON.stringify(out.rows[out.rows.length - 1]));
  }
}
console.log(JSON.stringify(out, null, 1));
