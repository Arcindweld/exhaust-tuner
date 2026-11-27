// intake14.js (round fourteen, item 2): the intake side, checked for two faults another simulator's author found in his own
// (an airbox modelled as a fat piece of pipe rings between its two area steps; an intake mouth held as a constant-pressure
// reservoir reflects everything). The page's kernel (wsFactory) in Node, unchanged.
// PART=helm: the kernel's lumped volume (plenEnd, the intake plenum's port law; the volume's mass and energy updated as runSpeed
//   updates eng.plenum) on a neck pipe whose outer end is the kernel's radiating open end (openEnd with the unflanged radEnd, as
//   the Sound tab runs every open end), rung by a 300 Pa overpressure in the volume and let go: the ring's frequency and decay
//   against the analytic Helmholtz resonance of a volume with its neck as a transmission line, tan(k Le) = A / (k V), Le the
//   neck plus the end corrections the 1-D model holds (0.6133 a at the radiating end, none where the neck meets the volume, where
//   a real neck has about 0.82 a: stated beside it). Air at 298.15 K.
// PART=levels: the solver's intake mouths against its tailpipe(s) on the same run, the same radiation law for both, a monopole at
//   1 m (3.3 ft) free field: rho0 A du/dt / (4 pi r) (the page's volume source, sndSrcOf's default) and d(mdot)/dt / (4 pi r)
//   (the mass-flux monopole), every mouth and every tip summed coherently; A-weighted over the harmonics to 2 kHz and in
//   octave bands. Before any after-the-run filter (no throttle, airbox, packing, ground or listener path). Cases: the default V8
//   as the Sound tab plays it (tools/sound/r13/results/specs13.json 'dflt'), and a single cylinder (the fixtures' first job's
//   engine, tests/fixtures/wave_jobs.json, a 300 mm (11.8 in) runner of 50 mm (1.97 in), a 1 m (39 in) 44.5 mm (1.75 in) header and
//   tail), each at full throttle and no load, 20 mm cells, the Sound tab's run options (endRad unflanged, wallLoss, MC).
//   PART=helm|levels node tools/sound/r14/intake14.js > results/intake14_<part>.json
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
const WS = new Function(html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();')) + '\nreturn wsFactory();')();
const grab = name => { const a = html.indexOf('function ' + name + '('); let d = 0, i = html.indexOf('{', a); for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (!d) break; } } return html.slice(a, i + 1); };
const PART = process.env.PART || 'levels', out = { part: PART, rows: [] };
const aW = f => { const f2 = f * f; return 20 * Math.log10(12194 ** 2 * f2 * f2 / ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))) + 2.0; };
if (PART === 'helm') {
  const GAM = WS.GAM, RG = WS.RG, CV = WS.CV, PA = WS.PATM, T0 = 298.15, C0 = Math.sqrt(GAM * RG * T0);
  const CASES = [{ V: 0.005, L: 0.3, d: 0.05 }, { V: 0.010, L: 0.2, d: 0.075 }, { V: 0.002, L: 0.15, d: 0.04 }];
  for (const cs of CASES) for (const dx of [0.02, 0.01, 0.005]) {
    const A = Math.PI / 4 * cs.d * cs.d, a = cs.d / 2, P = WS.makePipe({ L: cs.L, dx, area: () => A, T0, Tw: T0 }); P.slope = WS.LIMITERS.mc; WS.prim(P);
    const PL = { V: cs.V, T: T0, x: 1, R: RG, m: (PA + 300) * cs.V / (RG * T0) }; PL.p = PL.m * RG * PL.T / PL.V;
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
    const fModel = root(cs.L + 0.6133 * a), fReal = root(cs.L + 0.6133 * a + 0.82 * a), fLump = C0 / (2 * Math.PI) * Math.sqrt(A / (cs.V * (cs.L + 0.6133 * a)));
    // the radiation's own Q at that frequency (Silva's |R| of the unflanged end, the energy a cycle lost against the stored): Q = 2 pi / (1 - |R|^2) x (the neck's share) is
    // not separated here; the decay is reported as Q = pi / (log decrement)
    out.rows.push({ V_L: cs.V * 1000, neckL_mm: cs.L * 1000, neckD_mm: cs.d * 1000, dx, f_measured: +fMeas.toFixed(2), f_analytic_model: +fModel.toFixed(2), err_pct: +(100 * (fMeas / fModel - 1)).toFixed(3), f_lumped: +fLump.toFixed(2), f_with_inner_end_corr: +fReal.toFixed(2), Q: +(Math.PI / dec).toFixed(1), rings: zc.length });
    console.error(JSON.stringify(out.rows[out.rows.length - 1]));
  }
}
if (PART === 'levels') {
  const wsndSpeedRun = new Function('return ' + grab('wsndSpeedRun'))();
  const S13 = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'sound', 'r13', 'results', 'specs13.json'), 'utf8')).specs;
  const jobs = JSON.parse(fs.readFileSync(path.join(ROOT, 'web', 'tests', 'fixtures', 'wave_jobs.json'), 'utf8')), e1 = jobs[0].job.variants[0].spec.e;
  const single = { e: e1, intake: { segs: [{ L: 0.3, d0: 0.05, d1: 0.05 }], Tw: 320 }, exhaust: { segs: [{ L: 0.5, d0: 0.0445, d1: 0.0445 }, { L: 0.5, d0: 0.0445, d1: 0.0445 }], Tw: 700, chambers: [] }, opt: { phases: [0], endRad: 'unflanged', wallLoss: true, limiter: 'mc' } };
  const CASES = [['V8 default', S13.dflt.spec, 3750], ['single', single, 6000]];
  const RHO0 = 101325 / (287.05 * 298.15);
  const lev = (rec, list, rpm, how) => { const a = rec.angle, st = [0]; for (let i = 1; i < a.length; i++) if (a[i] < a[i - 1] - 180) st.push(i);
    const cyc = st.map((s0, k) => [s0, k + 1 < st.length ? st[k + 1] : a.length]).filter(([s0, e]) => e - s0 >= 36 && a[e - 1] - a[s0] >= 600), N = 720, Q = new Float64Array(N);
    for (const o of list) { let sm = 0, su = 0; for (let i = 0; i < o.mdot.length; i++) { sm += o.mdot[i]; su += o.rho[i] * o.u[i]; } const A = Math.abs(su) > 1e-12 ? sm / su : 0;
      const y = how === 'mass' ? o.mdot : o.u.map(u => RHO0 * A * u);
      cyc.forEach(([s0, e]) => { let jx = s0; for (let i = 0; i < N; i++) { while (jx < e - 2 && a[jx + 1] <= i) jx++; const d = a[jx + 1] - a[jx]; Q[i] += (d > 0 ? y[jx] + (i - a[jx]) / d * (y[jx + 1] - y[jx]) : y[jx]) / cyc.length; } }); }
    const ho = []; for (let k = 1; k <= 359; k++) { const f = k * rpm / 120; if (f > 2000) break; let re = 0, im = 0; for (let i = 0; i < N; i++) { const ph = 2 * Math.PI * k * i / N; re += Q[i] * Math.cos(ph); im -= Q[i] * Math.sin(ph); }
      ho.push({ f, L: 20 * Math.log10(Math.max(1e-12, 2 * Math.PI * f * 2 * Math.hypot(re, im) / N / (4 * Math.PI * 1.0) / Math.SQRT2 / 20e-6)) }); }
    const sum = (fl, fh, w) => 10 * Math.log10(ho.filter(h => h.f >= fl && h.f < fh).reduce((s, h) => s + Math.pow(10, (h.L + (w ? aW(h.f) : 0)) / 10), 0) + 1e-30);
    return { la2k: +sum(0, 2000, true).toFixed(2), oct: [63, 125, 250, 500, 1000].map(fc => +sum(fc / Math.SQRT2, fc * Math.SQRT2, false).toFixed(2)), half12: ho.slice(0, 12).map(h => +h.L.toFixed(2)) }; };
  for (const [name, spec, rpmTest] of CASES) for (const [load, rpm] of [['wot', rpmTest], ['none', rpmTest]]) {
    const s = JSON.parse(JSON.stringify(spec)), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), t0 = Date.now(), o = wsndSpeedRun(WS, eng, rpm, { load, dx: 0.02 }, null), y = o.y;
    if (y.broken) { out.rows.push({ name, load, rpm, broken: true }); continue; }
    const R = y.rec, mouths = R.mouths, tips = R.outs;
    const row = { name, load, rpm, mouths: mouths.length, mouthD_mm: +(mouths[0].d * 1000).toFixed(1), tips: tips.length, pIn_kPa: +(o.pIn / 1000).toFixed(1), ve: +y.ve.toFixed(3),
      volume: { mouth: lev(R, mouths, rpm, 'vol'), tip: lev(R, tips, rpm, 'vol') }, mass: { mouth: lev(R, mouths, rpm, 'mass'), tip: lev(R, tips, rpm, 'mass') }, s: (Date.now() - t0) / 1000 };
    row.mouthMinusTip_dBA_volume = +(row.volume.mouth.la2k - row.volume.tip.la2k).toFixed(2); row.mouthMinusTip_dBA_mass = +(row.mass.mouth.la2k - row.mass.tip.la2k).toFixed(2);
    out.rows.push(row); console.error(name, load, rpm, 'mouth-tip (vol)', row.mouthMinusTip_dBA_volume, '(mass)', row.mouthMinusTip_dBA_mass, 's', row.s); }
}
console.log(JSON.stringify(out, null, 1));
