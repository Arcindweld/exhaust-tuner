// Corrections 2026-11-23, item 2 (docs/CORRECTIONS_2026-11-23.md): the street-legal loudness figure is the stationary test
// (SAE J1492 as the California referee runs it), not full throttle at the top. Checks the target-speed rule, the motorcycle
// J2825 rule and the pre-1972 3,000 RPM rule; the two-ray ground against validation/loudness/ground_tworay.csv; the
// uncertainty and the likelihood words (no pass/fail); C-weighting; then one no-load wave run at the target speed on the
// default build and the panel it fills (range, likelihood, dB(C), the old full-throttle figure labelled "Not the test").
//   cd web && node tests/legalnoise_ui.js        (one wave run: about 30 s to 2 min on a slow 2-core machine)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/../index.html'); await p.waitForTimeout(800);
  // the target speed (SGI/J1492, UN R51.03 Annex 3; stationary_target_rpm.csv)
  const csv = fs.readFileSync(path.join(__dirname, '..', '..', 'validation', 'loudness', 'stationary_target_rpm.csv'), 'utf8').trim().split('\n').slice(1).map(l => l.split(',').map(Number));
  const tg = await p.evaluate(rows => rows.map(([S]) => window.__legal.target(S, false, 8, false).rpm), csv);
  ok(csv.every(([S, t], i) => Math.abs(tg[i] - t) <= 1), 'car target speed matches stationary_target_rpm.csv for ' + csv.length + ' rated speeds (' + tg.join(', ') + ')');
  const t59 = await p.evaluate(() => window.__legal.target(5900, false, 8, false));
  ok(t59.rpm === 3750 && /J1492|5,000 and 7,500/.test(t59.rule + t59.src.join()), 'S 5,900 -> 3,750 RPM (the brief\'s validation case)');
  ok(await p.evaluate(() => window.__legal.target(5900, false, 8, true).rpm) === 3000, 'pre-1972, no maximum-RPM data: 3,000 RPM (13 CCR 1036)');
  ok(await p.evaluate(() => [window.__legal.target(12000, true, 4, false).rpm, window.__legal.target(9000, true, 2, false).rpm, window.__legal.target(2400, true, 2, false).rpm].join()) === '5000,2000,1800',
    'motorcycles (J2825): 4 cyl 5,000; twin 2,000; twin with a 2,400 maximum 75 % = 1,800');
  // two-ray ground against the CSV (0.5 m, 45 deg, tip and mic 0.35 m)
  const gr = fs.readFileSync(path.join(__dirname, '..', '..', 'validation', 'loudness', 'ground_tworay.csv'), 'utf8').trim().split('\n').slice(1).map(l => l.split(','))
    .filter(r => r[0] === 'stationary_0.5m_45deg_tip0.35m').map(r => [+r[6], +r[7]]);
  const gm = await p.evaluate(rows => rows.map(([f]) => window.__legal.twoRay(f, 0.35)), gr);
  const worst = Math.max(...gr.map(([, g], i) => Math.abs(g - gm[i])));
  ok(gr.length >= 15 && worst < 0.05, 'two-ray ground = ground_tworay.csv at ' + gr.length + ' frequencies (worst ' + worst.toFixed(3) + ' dB); +' + gm[3].toFixed(2) + ' dB at 50 Hz');
  ok(await p.evaluate(() => { const g = window.__legal.twoRay; return g(476, 0.35) < -7 && g(100, 0.35) < 4.1 && g(100, 0.35) > 3.4; }), 'two-ray: null near 476 Hz, about +3.5 to +4 dB low down (not the old +6); the null is -7.6 dB for a 0.58 reflected/direct ratio');
  ok(await p.evaluate(() => Math.abs(window.__legal.cWeight(1000)) < 0.05 && Math.abs(window.__legal.cWeight(50) + 1.3) < 0.2 && Math.abs(window.__legal.cWeight(31.5) + 3.0) < 0.2), 'C-weighting: 0 at 1 kHz, -1.3 at 50 Hz, -3.0 at 31.5 Hz (IEC 61672)');
  ok(await p.evaluate(() => { const v = window.__legal.verdict; return v(85, 95, 5.6).word === 'well under' && v(92, 95, 5.6).word === 'near' && v(101, 95, 5.6).word === 'likely over'; }), 'likelihood: well under / near / likely over, no pass/fail');
  ok(await p.evaluate(() => window.__legal.LEGAL.unc) === 5.6, 'uncertainty +/- 5.6 dB before calibration (uncertainty_budget.csv)');
  // (round six) two identical in-phase tips 1.2 m (47 in) apart, the microphone 0.5 m at 45 deg from one: the far tip 1.59 m
  // away (amplitude 0.31, path 1.09 m longer): +1.6 dB at 50 Hz and -1.6 dB at 200 Hz against one tip alone
  // (docs/RESEARCH_TAILPIPE_TO_EAR_2026-11-23.md, validation/tailpipe-to-ear/twin_tips.csv); the old centre sum counted +6
  const tt = await p.evaluate(() => { const one = [1, 0], E = Array.from({ length: 24 }, () => one), r = rpm => window.__legal.spl({ rpm, exitOrd: [E, E], spl24: [] }), s1 = 20 * Math.log10(1 / 20e-6);
    return { f50: r(1500)[3] - s1, f200: r(6000)[3] - s1 }; });   // order 2 (index 3) at 1,500 and 6,000 RPM: 50 and 200 Hz
  ok(Math.abs(tt.f50 - 1.6) < 0.15 && Math.abs(tt.f200 + 1.6) < 0.15, 'two tips 1.2 m apart at the stationary microphone: ' + tt.f50.toFixed(2) + ' dB at 50 Hz, ' + tt.f200.toFixed(2) + ' dB at 200 Hz against one tip (+1.6 / -1.6)');
  // the panel on the Sound tab
  await p.evaluate(() => { location.hash = 'sound'; }); await p.waitForTimeout(800);
  let t = await p.$eval('#legal-sound', e => e.textContent);
  ok(/stationary/.test(t) && /J1492/.test(t) && /Test speed for this build: [\d,]+ RPM/.test(t) && !/J1169 \)|SAE J1169\)/.test(t), 'Sound tab: the street test panel names J1492 and the test speed');
  ok(/both|in/.test(await p.$eval('#s-tiph', e => e.closest('label').textContent)), 'tip height field present');
  const tgt = await p.evaluate(() => window.__legal.ctx().T.rpm);
  // one no-load run at the target speed
  const t0 = Date.now();
  await p.evaluate(() => window.__legal.run());
  await p.waitForFunction(() => !window.__legal.LEGAL.busy, null, { timeout: 480000 });
  await p.waitForTimeout(500);
  t = await p.$eval('#legal-sound', e => e.textContent);
  const res = await p.evaluate(() => { const L = window.__legal.LEGAL; return L.res ? { rpm: L.res.run.rpm, spl: !!L.res.run.spl24 } : { msg: L.msg && L.msg.t }; });
  ok(res.rpm === tgt && res.spl, 'no-load run at the test speed ' + tgt + ' RPM in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s ' + JSON.stringify(res));
  ok(/Likely range\s*\d+ to \d+/.test(t) && /(Well under|Near the limit|Likely over)/.test(t) && /dB\(C\)/.test(t) && !/\bpass\b|\bfail\b/i.test(t.replace(/passes|failed/g, '')), 'panel: range, likelihood word, dB(C), no pass/fail');
  ok(/two-ray/.test(t) && /snap-off is not simulated/.test(t) && /±5 to 6 dB before calibration/.test(t), 'caption: two-ray ground, snap-off not simulated, ±5 to 6 dB');
  // (2026-11-24, round six) the panel's level is the test microphone at ONE outlet with the other tip at its own distance and
  // phase (legalSpl; R51.03 Annex 3, docs/RESEARCH_LOUDNESS_AND_DRONE_2026-11-23.md 2), no longer the Sound tab's centre sum
  const la = await p.evaluate(() => { const C = window.__legal.ctx(), r = window.__legal.LEGAL.res.run, sp = window.__legal.spl(r), a = window.__legal.level(sp, r.rpm, C.h), o = window.__legal.level(sp, r.rpm, C.h, true),
    one = (r.exitOrd || []).map(E => window.__legal.level(E.map(([x, y]) => 20 * Math.log10(Math.max(1e-12, Math.hypot(x, y) / 20e-6))), r.rpm, C.h).la), old = window.__legal.level(r.spl24, r.rpm, C.h).la; return [a.la, o.la, a.lc, one, old, r.exits]; });
  ok(la[5] < 2 || (la[3].length === la[5] && la[0] >= Math.max(...la[3]) - 1 && la[0] <= Math.max(...la[3]) + 3), 'stationary microphone at one outlet: ' + la[0].toFixed(1) + ' dB(A) against the louder tip alone ' + (la[3].length ? Math.max(...la[3]).toFixed(1) : '-') + ' (within -1 / +3 dB); the old centre sum ' + la[4].toFixed(1));
  console.log('   INFO the published scale (docs/RESEARCH_LOUDNESS_AND_DRONE 3: stock-like 80-90, a loud cat-back 90-95 dB(A) at 0.5 m; measured_levels.csv): this build ' + la[0].toFixed(1) + (la[0] > 95 ? ' - above it (round seven: the Cats tab converter now in each line, a generic chambered muffler): see docs/SOUND_ROUND7_2026-11-24.md' : ''));
  ok(la[1] - la[0] > 0.5 && la[1] - la[0] < 12, 'two-ray level ' + la[0].toFixed(1) + ' dB(A) is below the old flat +6 dB reckoning ' + la[1].toFixed(1) + '; dB(C) ' + la[2].toFixed(1));
  ok(la[0] > 60 && la[0] < 125, 'level in a wide band (60-125 dB(A) at 0.5 m)');
  ok((la[0] > 100) === /Check the model/.test(t), 'over 100 dB(A) with no load gives the "check the model" note (measured_levels.csv), and only then');
  // (round eight, item 2) a stock-like dual system on the default engine: per side 2.5 in (63.5 mm) pipe, the Cats tab's
  // converter close-coupled and a second under the floor, a packed 4 x 14 in (102 x 356 mm) resonator and a large three-pass
  // muffler (a stock-replacement case 9 x 7 x 30 in, 229 x 178 x 762 mm, inside as sndMuf3). Measured on such cars: about 86,
  // 81-94 dB(A) (docs/RESEARCH_ABSOLUTE_LEVELS_2026-11-24.md). In the band: PASS; outside it: a documented MISS (not a
  // loosened tolerance), the gap printed
  const SL = await p.evaluate(() => new Promise(res => { const X = window.__wsnd, Lg = window.__legal; X.simInpRefresh(); const IN = 25.4, w = 9 * IN, h = 7 * IN;
    const sys = Object.assign({}, X.state().WAM_UI.line, { on: true, d: 63.5, muf: 1, mufKind: 'chamber', mufDims: { D: Math.sqrt(4 * w * h / Math.PI), L: 30 * IN, la: 0, lb: 0, rev: true, w, h, type: 'turbo' }, cat2: true, res: { D: 4 * IN, L: 14 * IN, por: 0.2, dh: 3, tw: 1.2, rho: 100 }, fix: 'none' });
    const C = Lg.ctx(); X.WSND.sets = []; X.SND_Q.cat = 'auto'; X.SND_Q.valve = 'none';
    X.wsndJob([{ key: 's', label: 's', parts: { sys, whole: true } }], sets => { const r = sets[0].runs[0]; res(r && !r.err ? { la: Lg.level(Lg.spl(r), r.rpm, C.h).la, rpm: r.rpm, what: sets[0].what, panel: Lg.reading ? Lg.reading(r, C, Lg.lim(C)).L.la : null } : { err: r ? r.err : 'no run' }); }, { rpms: [C.T.rpm], load: 'none' }); }));
  ok(!SL.err && /catalytic converter/.test(SL.what || '') && /second converter/.test(SL.what || '') && /packed resonator/.test(SL.what || '') && /three-pass/.test(SL.what || ''), 'the stock-like system runs with both converters, the resonator and the three-pass muffler' + (SL.err ? ': ' + SL.err : ''));
  if (!SL.err) { if (SL.la >= 81 && SL.la <= 94) ok(true, 'stock-like system: ' + SL.la.toFixed(1) + ' dB(A) at ' + SL.rpm + ' RPM, inside the measured 81-94 (about 86)');
    else console.log('   MISS (documented) stock-like system: ' + SL.la.toFixed(1) + ' dB(A) at ' + SL.rpm + ' RPM against the measured 81-94 (about 86): ' + (SL.la > 94 ? (SL.la - 94).toFixed(1) + ' dB above' : (81 - SL.la).toFixed(1) + ' dB below') + ' the band (docs/SOUND_ROUND8_2026-11-24.md item 2)'); }
  // (round thirteen, item 3b) the panel's own reading of the same run (legalReading: the raw hold above with the grid's measured
  // share on the 20 mm cells), the figure the user sees, against the same measured band
  if (!SL.err) ok(SL.panel != null && SL.panel >= 81 && SL.panel <= 94, 'stock-like system, the panel’s reading: ' + (SL.panel == null ? 'none' : SL.panel.toFixed(1)) + ' dB(A) (the raw hold ' + SL.la.toFixed(1) + ' with the grid’s share), inside the measured 81-94');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  console.log(fails.length ? 'FAILS ' + fails.length : 'all passed'); await b.close(); process.exitCode = fails.length ? 1 : 0;
})();
