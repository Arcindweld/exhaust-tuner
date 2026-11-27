// Muffler round one (docs/MUFFLER_1_2026-11-27.md): the plane-wave muffler model tools/muffler/model.js against textbook
// formulas, the repository's independent transfer-matrix script (validation/muffler-cases/analysis/perf_tmm.py, its CSVs)
// and published measured transmission loss (validation/muffler-cases C01, C04, C05, C07, C08: numbers read from the papers'
// figures, cited in the case files). Node only, no browser, a few seconds.   node web/tests/muf1_unit.js
const path = require('path'), fs = require('fs'), ROOT = path.resolve(__dirname, '..', '..');
const M = require(path.join(ROOT, 'tools', 'muffler', 'model.js'));
const CASES = path.join(ROOT, 'validation', 'muffler-cases');
const csv = n => { const r = fs.readFileSync(path.join(CASES, n), 'utf8').trim().split('\n'); const h = r.shift().split(','); return { h, rows: r.map(l => l.split(',').map(Number)) }; };
const col = (t, name) => { const i = t.h.indexOf(name); return f => { const r = t.rows.find(q => q[0] === f); return r ? r[i] : null; }; };
const fails = [], misses = [], ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); }, miss = m => { misses.push(m); console.log('MISS (documented) ' + m); };
const t0 = Date.now(), fmt = (x, n = 1) => (Math.round(x * 10 ** n) / 10 ** n).toFixed(n);
const worst = (fs_, fn) => fs_.reduce((w, f) => { const e = fn(f); return e != null && Math.abs(e) > Math.abs(w[1]) ? [f, e] : w; }, [0, 0]);
const grid = (a, b, s) => { const o = []; for (let f = a; f <= b + 1e-9; f += s) o.push(f); return o; };

// 1. simple expansion chamber (C01, Selamet and Radavich 1997: pipe 48.59 mm (1.913 in), chamber 153.18 mm (6.031 in),
// 540.0 mm (21.26 in), c 343.7 m/s) against TL = 10 log10(1 + (m - 1/m)^2 sin^2(kL) / 4)
{ const g = M.gasAt(20, { c: 343.7, rho: 1.2 }), d = 0.04859, D = 0.15318, L = 0.540, m = (D / d) ** 2;
  const el = M.chain([M.step(d, D), M.duct(L, D, { loss: false }), M.step(D, d)]);
  const w = worst(grid(20, 2500, 5), f => M.TL(el(f, g), g, d) - 10 * Math.log10(1 + 0.25 * (m - 1 / m) ** 2 * Math.sin(2 * Math.PI * f * L / g.c) ** 2));
  ok(Math.abs(w[1]) < 1e-9, '1. expansion chamber against the textbook formula, 20-2,500 Hz: worst ' + w[1].toExponential(1) + ' dB');
  const peak = 10 * Math.log10(1 + 0.25 * (m - 1 / m) ** 2);
  ok(Math.abs(peak - 14.0) < 0.05, '1. its dome height ' + fmt(peak, 2) + ' dB (Selamet and Radavich: 14.0 dB, area ratio 9.938)');
  const fc = M.crossMode(g, { shape: 'round', D, axisym: true });
  ok(Math.abs(fc - 2737) < 3, '1. the plane-wave limit of that chamber, first radial mode ' + fmt(fc, 0) + ' Hz (stated 2,737 Hz)');
  // with mean flow, no loss: the uniform duct is Munjal's convective matrix, det T = exp(-2 j k M L / (1 - M^2))
  const Md = 0.15, T = M.duct(0.4, 0.05, { M: Md, loss: false })(500, g), k = 2 * Math.PI * 500 / g.c, kc = k / (1 - Md * Md);
  const det = M.sub(M.mul(T[0], T[3]), M.mul(T[1], T[2])), want = M.cexp(M.cx(0, -2 * k * Md * 0.4 / (1 - Md * Md))), t11 = M.mul(M.cexp(M.cx(0, -Md * kc * 0.4)), M.cx(Math.cos(kc * 0.4)));
  ok(M.abs(M.sub(det, want)) < 1e-12 && M.abs(M.sub(T[0], t11)) < 1e-12, '1. duct with mean flow M 0.15: Munjal\'s convective four-pole (T11 = exp(-j M kc L) cos kc L, det = exp(-2 j k M L / (1 - M^2)))'); }

// 2. quarter-wave side branch: TL = 10 log10(1 + (Sb tan(k l) / (2 S))^2)
{ const g = M.gasAt(20, { c: 343, rho: 1.2 }), d = 0.0508, db = 0.04, l = 0.3, S = M.area(d), Sb = M.area(db);
  const el = M.chain([M.duct(0.2, d, { loss: false }), M.shunt(M.closedTubeY(Sb, l)), M.duct(0.2, d, { loss: false })]);
  const fs_ = grid(20, 1500, 7).filter(f => Math.abs(Math.cos(2 * Math.PI * f * l / g.c)) > 1e-3);
  const w = worst(fs_, f => M.TL(el(f, g), g, d) - 10 * Math.log10(1 + (Sb * Math.tan(2 * Math.PI * f * l / g.c) / (2 * S)) ** 2));
  ok(Math.abs(w[1]) < 1e-8, '2. quarter-wave side branch (40 mm, 1.57 in bore, 300 mm, 11.8 in long on a 50.8 mm, 2.00 in pipe) against its formula: worst ' + w[1].toExponential(1) + ' dB');
  const f0 = g.c / (4 * l), tl0 = M.TL(el(f0 * 1.0001, g), g, d); ok(tl0 > 40, '2. at its quarter-wave frequency ' + fmt(f0, 0) + ' Hz the branch blocks: ' + fmt(tl0, 0) + ' dB'); }

// 3. perforated concentric resonator: C04 long (Dickey, Selamet and Novak, JSV 211, 1998, Table 2: core 50.8 mm (2.00 in) OD,
// 0.79 mm (0.031 in) wall, shell 101.5 mm (4.00 in), perforated 257.2 mm (10.13 in), 2 % open, 2.49 mm (0.098 in) holes,
// 3.6 mm (0.14 in) unperforated at each end), Sullivan-Crocker perforate, c 343 m/s as the reference script
{ const g = M.gasAt(20, { c: 343.0, rho: 1.2 }), d = 0.04922, el = M.perforated({ d, dO: 0.0508, D: 0.1015, L: 0.2572 - 0.0072, l0: 0.0036, l1: 0.0036, sigma: 0.02, dh: 0.00249, t: 0.00079 });
  const tg = col(csv('c04_tmm_target.csv'), 'TL_long_SC_dB'), tl = f => M.TL(el(f, g), g, d), fs_ = grid(100, 2900, 10), y = new Map(fs_.map(f => [f, tl(f)]));
  const w = worst(fs_, f => y.get(f) - tg(f)); ok(Math.abs(w[1]) < 0.02, '3. C04 long against the independent transfer-matrix script (perf_tmm.py), 100-2,900 Hz: worst ' + fmt(w[1], 3) + ' dB at ' + w[0] + ' Hz (the CSV rounds to 0.01)');
  const J = JSON.parse(fs.readFileSync(path.join(CASES, 'C04_concentric_tube_resonator_long_and_short.json'), 'utf8')).measured.long_resonator;
  const err = J.map(p => [p.f_Hz, p.value_dB, tl(p.f_Hz)]); console.log('   C04 long, measured / model (dB): ' + err.map(q => q[0] + ' Hz ' + q[1] + ' / ' + fmt(q[2])).join(', '));
  const ext = (a, b, max) => fs_.filter(f => f >= a && f <= b).reduce((k, f) => (max ? y.get(f) > y.get(k) : y.get(f) < y.get(k)) ? f : k, fs_.find(f => f >= a));
  const tr = ext(600, 800, false); ok(Math.abs(tr - 690) <= 20 && y.get(tr) <= 2, '3. C04 long: first trough ' + fmt(y.get(tr)) + ' dB at ' + tr + ' Hz (measured 0.5 dB at 690 Hz; case file: 690 +- 20 Hz)');
  [[1300, 1600, 1440, 14.5], [1850, 2150, 2020, 25], [2600, 2850, 2720, 23.5]].forEach(([a, b, fm, vm]) => { const pk = ext(a, b, true), dF = Math.abs(pk / fm - 1), dH = y.get(pk) - vm;
    if (dF <= 0.03 && Math.abs(dH) <= 4) ok(true, '3. C04 long peak ' + fmt(y.get(pk)) + ' dB at ' + pk + ' Hz (measured ' + vm + ' dB at ' + fm + ' Hz; 3 %, 4 dB)');
    else if (dF <= 0.03) miss('C04 long peak at ' + pk + ' Hz: ' + fmt(y.get(pk)) + ' dB against the measured ' + vm + ' dB (frequency within 3 %; a narrow peak, the 1-D theory ' + fmt(Math.abs(dH)) + ' dB ' + (dH < 0 ? 'under' : 'over') + ' it, as the research brief section 1.5 found for the same theory)');
    else ok(false, '3. C04 long peak at ' + pk + ' Hz, measured ' + fm + ' Hz (3 %)'); });
  const lowErr = err.filter(q => q[0] <= 1440).map(q => Math.abs(q[2] - q[1])); ok(Math.max(...lowErr) <= 1.5, '3. C04 long to 1,440 Hz within the figure\'s +-1.5 dB of measured: worst ' + fmt(Math.max(...lowErr)) + ' dB'); }

// 4. packed straight-through: C07 Kirby silencer A (JSV 243, 2001: airway 74 mm (2.91 in), shell 152.4 mm (6.00 in), 315 mm
// (12.4 in), E-glass at 120 kg/m3 (7.5 lb/ft3) of measured flow resistivity 30,716 Pa s/m2, perforate 1 mm (0.039 in) wall,
// 3.5 mm (0.138 in) holes, 26.3 % open, no flow); measured read from the figure +-2 dB; Kirby's own reliable range 150-1,500 Hz
{ const g = M.gasAt(20, { c: 343, rho: 1.205 }), meas = [[250, 6], [500, 16], [750, 25], [1000, 31], [1150, 37], [1500, 37], [2000, 32]];
  const mk = model => M.perforated({ d: 0.074, dO: 0.076, D: 0.1524, L: 0.315, sigma: 0.263, dh: 0.0035, t: 0.001, pack: { sigma: 30716, model } });
  const db = mk('db'), rv = mk('roving'), tl = (el, f) => M.TL(el(f, g), g, 0.074);
  console.log('   C07 A, measured / Delany-Bazley / roving fit (dB): ' + meas.map(([f, v]) => f + ' Hz ' + v + ' / ' + fmt(tl(db, f)) + ' / ' + fmt(tl(rv, f))).join(', '));
  const ref = col(csv('c07_tmm_packed_models.csv'), 'TL_DelanyBazley_type_dB'), wr = worst(grid(250, 2000, 50), f => ref(f) == null ? null : tl(rv, f) - ref(f));
  ok(Math.abs(wr[1]) < 0.15, '4. C07 with the page\'s roving fit against the research script\'s same model (c07_tmm_packed_models.csv): worst ' + fmt(wr[1], 2) + ' dB at ' + wr[0] + ' Hz');
  const lo = meas.filter(q => q[0] <= 1150), eDB = lo.map(([f, v]) => tl(db, f) - v);
  ok(Math.max(...eDB.map(Math.abs)) <= 4.5, '4. C07 Delany-Bazley to 1,150 Hz within 4.5 dB of measured (errors ' + eDB.map(e => fmt(e)).join(', ') + ' dB; the model under the measurement, as the page\'s model and the time-domain brief found)');
  const hi = meas.filter(q => q[0] >= 1500).map(([f, v]) => [f, tl(db, f) - v]);
  miss('C07 above 1.5 kHz the 1-D packed model overshoots the measurement by ' + hi.map(q => fmt(q[1]) + ' dB at ' + q[0] + ' Hz').join(', ') + ' (outside Kirby\'s stated reliable range, 150-1,500 Hz)');
  const X = M.fibre(100, M.gasAt(600, { exhaust: true }), M.resistivity('glass', 100, 600)); ok(X.xRange === 'below', '4. hot packing flag: 100 kg/m3 glass at 600 C (1,112 F) and 100 Hz is below the fitted range (X ' + X.X.toExponential(1) + ' < 0.01)'); }

// 4b. packed, C08 Lee and Selamet (JASA 120, 2006): shell 164.4 mm (6.47 in) x 257.2 mm (10.13 in), core 49.0 mm (1.93 in) ID,
// 0.9 mm (0.035 in) wall, texturized roving 100 kg/m3 (measured 4,896 Pa s/m2), 8.4 % and 25.7 % open, 2.49 mm holes
{ const g = M.gasAt(20, { c: 343, rho: 1.205 }), J = JSON.parse(fs.readFileSync(path.join(CASES, 'C08_perforated_reactive_vs_dissipative_lee_selamet2006.json'), 'utf8')).measured;
  const mk = sig => M.perforated({ d: 0.049, dO: 0.0508, D: 0.1644, L: 0.2572, sigma: sig, dh: 0.00249, t: 0.0009, pack: { sigma: 4896, model: 'roving' } });
  [['packed100_8.4pct_2.49', 0.084], ['packed100_25.7pct_2.49', 0.257]].forEach(([k, sig]) => { const el = mk(sig), fl = M.packedLimit(g, { d: 0.049, dO: 0.0508, D: 0.1644, pack: { sigma: 4896, model: 'roving' } }), e = J[k].map(p => [p.f_Hz, p.value_dB, M.TL(el(p.f_Hz, g), g, 0.049)]);
    console.log('   C08 ' + k + ', measured / model (dB): ' + e.map(q => q[0] + ' Hz ' + q[1] + ' / ' + fmt(q[2])).join(', ') + '; packed-layer limit ' + fmt(fl, 0) + ' Hz');
    const lo = e.filter(q => q[0] < fl), hi = e.filter(q => q[0] >= fl), wl = Math.max(...lo.map(q => Math.abs(q[2] - q[1])));
    ok(lo.length >= 2 && wl <= 4.5, '4. C08 ' + k + ' below the packed-layer limit (' + fmt(fl, 0) + ' Hz) within 4.5 dB of measured (worst ' + fmt(wl) + ' dB)');
    miss('C08 ' + k + ' above the packed-layer limit: ' + hi.map(q => fmt(q[2] - q[1]) + ' dB at ' + q[0] + ' Hz').join(', ') + ' (radial waves in the 57 mm (2.2 in) fill; flagged, not corrected)'); });
  const fl7 = M.packedLimit(g, { d: 0.074, dO: 0.076, D: 0.1524, pack: { sigma: 30716, model: 'db' } });
  ok(fl7 > 1000 && fl7 < 1500, '4. C07\'s packed-layer limit ' + fmt(fl7, 0) + ' Hz: below the measured turn-down (flat from 1,150, down above 1,500 Hz)'); }

// 5. three-pass network (C05 Selamet, Easwaran and Falkowski, JASA 105, 1999, a lab copy of a production three-pass; C06 Dickey
// et al. 1998) against the reference script and the measured points
{ const g = M.gasAt(20, { c: 343.7, rho: 1.2 }), el = M.threePass({ d: 0.0489, dO: 0.0489, D: 0.1651, L: 0.27432, l0: 0.02794, l1: 0.02794, tb: 0.0127, rE: 0.150, lE: 0.102, sigma: 0.045, dh: 0.00234, t: 0.0008 });
  const tg = col(csv('c05_tmm_target.csv'), 'TL_SC_rec150_lec102_dB'), fs_ = grid(50, 1200, 10), w = worst(fs_, f => M.TL(el(f, g), g, 0.0489) - tg(f));
  ok(Math.abs(w[1]) < 0.02, '5. C05 three-pass against the reference script, 50-1,200 Hz: worst ' + fmt(w[1], 3) + ' dB at ' + w[0] + ' Hz');
  const meas = [[100, 12.5], [150, 18], [190, 22], [245, 33], [308, 4], [410, 14.3], [610, 1.5], [800, 18.5]], e = meas.map(([f, v]) => [f, v, M.TL(el(f, g), g, 0.0489)]);
  console.log('   C05 measured / model (dB): ' + e.map(q => q[0] + ' Hz ' + q[1] + ' / ' + fmt(q[2])).join(', '));
  ok(e.every(q => Math.abs(q[2] - q[1]) <= 3.6), '5. C05 to 800 Hz within 3.6 dB of measured (the research brief\'s transfer matrix: 3.5 dB; 1-D theory good to about 900 Hz, Selamet)');
  const g6 = M.gasAt(20, { c: 344.0, rho: 1.2 }), lp = 0.0055, e6 = M.threePass({ d: 0.0492, dO: 0.0508, D: 0.1651, L: 0.2548 - 2 * lp, l0: lp, l1: lp, tb: 0.0127, rE: 0.0429, lE: 0.0460, sigma: 0.048, dh: 0.00249, t: 0.00081 });
  const t6 = col(csv('c06_tmm_target.csv'), 'TL_3pass_SC_dB'), w6 = worst(fs_, f => M.TL(e6(f, g6), g6, 0.0492) - t6(f));
  ok(Math.abs(w6[1]) < 0.02, '5. C06 three-pass against the reference script: worst ' + fmt(w6[1], 3) + ' dB at ' + w6[0] + ' Hz'); }

// 6. orifice baffle: the quasi-steady loss linearised (Durrieu et al. 2001) equals the slope of the steady Borda-Carnot drop
{ const g = M.gasAt(20, { c: 343, rho: 1.2 }), D = 0.15, So = 0.3 * M.area(D), U = 6, Mn = U / g.c, Z = M.orifice(D, So, 0.0015, { M: Mn })(100, g)[1], Z0 = M.orifice(D, So, 0.0015, {})(100, g)[1];
  const sig = So / M.area(D), dp = u => 0.5 * g.rho * u * u * (1 / (0.61 * sig) - 1) ** 2, slope = (dp(U + 1e-4) - dp(U - 1e-4)) / 2e-4 / M.area(D);
  ok(Math.abs((Z.re - Z0.re) / slope - 1) < 1e-6, '6. orifice baffle with flow: its added resistance equals d(Delta p)/dq of the steady drop (' + fmt(Z.re - Z0.re, 0) + ' Pa s/m3)'); }

// 7. (item 4) the stand-ins: the turbo stand-in built from C05's case size and pipe alone reproduces C05's measured points (its
// proportions are C05's: the template must reproduce its source case); the chambered stand-in builds for every chambered case
// in the page's catalogue (read-only regex over web/index.html's parts list) and stays within its stated sizes
{ const Lay = require(path.join(ROOT, 'tools', 'muffler', 'layouts.js')), g = M.gasAt(20, { c: 343.7, rho: 1.2 }), d = 0.0489, Lc = 0.102 + 0.150 + 2 * 0.0127 + 0.27432 + 2 * 0.02794;
  const st = Lay.standIn('turbo', { shape: 'round', W: 0.1651, H: 0.1651, L: Lc }, d, { g }), meas = [[100, 12.5], [150, 18], [190, 22], [245, 33], [308, 4], [410, 14.3], [610, 1.5], [800, 18.5]];
  const e = meas.map(([f, v]) => M.TL(st.el(f, g), g, d) - v); ok(e.every(x => Math.abs(x) <= 3.6), '7. the turbo stand-in from C05\'s case alone, 6.50 x 23.92 in (165.1 x 607.6 mm), within 3.6 dB of C05 measured to 800 Hz (errors ' + e.map(x => fmt(x)).join(', ') + ')');
  const html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8'), rows = [...html.matchAll(/\{brand:'([^']*)',model:'([^']*)',pn:'([^']*)',kind:'muffler',type:'chambered',inD:([\d.]+),[^}]*?shape:'(\w+)',w:([\d.]+|null),h:([\d.]+|null),body:([\d.]+|null)/g)];
  const gH = M.gasAt(650, { exhaust: true }), IN = 0.0254, built = [], none = [];
  rows.forEach(r => { const w = +r[6], h = +r[7], L = +r[8], din = +r[4] * IN; if (!(w > 0 && h > 0 && L > 0)) { none.push(r[3]); return; }
    const S = Lay.standIn('chambered', { shape: r[5] === 'round' ? 'round' : 'oval', W: w * IN, H: h * IN, L: L * IN }, din, { g: gH });
    const sum = S ? S.parts.reduce((a, p) => a + (/tuning/.test(p.what) ? 0 : p.L), 0) + (S.parts.some(p => /tuning/.test(p.what)) ? S.parts.find(p => /tuning/.test(p.what)).L : 0) : 0;
    built.push([r[3], !!S && Math.abs(sum - L * IN) < 1e-6 && Number.isFinite(M.TL(S.el(500, gH), gH, din))]); });
  ok(built.length >= 8 && built.every(b => b[1]), '7. the chambered stand-in builds for all ' + built.length + ' chambered catalogue cases with a full size, its parts filling the case (' + built.map(b => b[0]).join(', ') + '); ' + none.length + ' without a width (' + none.join(', ') + ') keep the empty-box path'); }

console.log('   ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASS' + (misses.length ? ' (' + misses.length + ' documented MISS)' : '')); process.exit(fails.length ? 1 : 0);
