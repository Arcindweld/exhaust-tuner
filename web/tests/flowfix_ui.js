// Flow-fix round (2026-11-24, docs/FLOW_FIX_ROUND_2026-11-24.md).   node tests/flowfix_ui.js index.html   (from web/)
// 1. Tailpipe exit: a straight tip adds no static back pressure (was 0.4 q, an unverified citation; five references,
//    docs/SOURCE_CHECK_TIP_AND_ORIFICE_2026-11-24.md section 1); a turned-down tip 0.45 q (ASHRAE 2-10 against 2-1).
// 2. Baffle holes: a sharp-edged orifice, (1 + 0.707 sqrt(1 - s) - s)^2 on the hole's head (the page's orificeK x s^2),
//    within 3 % of Idelchik 4-15 (thin) for s 0.1 to 0.56 (the source check's table: 243 / 29.9 / 9.14 / 2.82).
// 3. Bends: Idelchik 6-16's pair factor (1.70, 1.67, 1.40, 1.38, 1.55 at 0, 1, 2, 4, 8 D), the march's bends as built,
//    pie cuts as the mandrel bend + 0.385 / welds, the cone's upper end (ASHRAE 4-1 against Rennels, 1.73 at 10 deg).
// 4. Port-flow curves on the engines (validation/port-flow/heads.json), the 4-Stroke tab's valve-flow section.
// 5. The 0.053 in basis on the 4-Stroke tab; the Engine Simulator file's check lift from the library cam (LS3 0.004 in).
// 6. The Mufflers tab's back-pressure budget.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1280, height: 900 } }), errs = [], fails = [];
  const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const near = (a, w, tol, m) => ok(Number.isFinite(a) && Math.abs(a - w) <= tol * Math.abs(w), m + ': page ' + (Number.isFinite(a) ? +a.toPrecision(7) : a) + ', hand ' + (+w.toPrecision(7)));
  pg.on('pageerror', e => errs.push(e.message));
  const file = process.argv[2] || 'index.html';
  await pg.goto('file://' + path.resolve(process.cwd(), file) + '#mufflers'); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { document.getElementById('u-met').click(); document.body.classList.add('expert'); document.body.classList.remove('simple'); }); await pg.waitForTimeout(300);
  const set = (id, v) => pg.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, v]);

  // ---- 1. tip
  const t1 = await pg.evaluate(() => { const F = window.__flowfix, H = 1.4 * 101325 * 0.01 / 2;
    return { tail: F.mufBP(0.1, [{ kind: 'tail' }]).total, down: F.mufBP(0.1, [{ kind: 'turndown' }]).total, H }; });
  ok(t1.tail === 0, 'straight tip: no static back pressure (was 0.4 H = ' + (0.4 * t1.H).toFixed(1) + ' Pa at Mach 0.1)');
  near(t1.down, 0.45 * t1.H, 1e-12, 'turned-down tip: 0.45 H');
  const t1b = await pg.evaluate(() => { const T = window.__tsx;
    const o = { me: 0.2, nt: 1, xn: 1, t4: 600, dOut: 0, d: 72.898, L: 600, n90: 0, xb: 0, cat: null, muf: null, tail: { secs: [{ d: 72.898, L: 2000 }], dExit: 72.898 }, cool: null };
    const a = T.exhMarch(o), c = T.exhMarch(Object.assign({}, o, { tipK: 0.45 })), tip = a.rows.find(r => r.k === 'tip');
    return { a: a.bp, c: c.bp, q: tip.sIn.q, dpTip: tip.dp, pTip: tip.sIn.p }; });
  ok(Math.abs(t1b.dpTip) < 1e-9 && Math.abs(t1b.pTip - 101325) < 1e-6, 'the march: a straight tip’s exit static pressure is the outside air’s');
  ok(t1b.c > t1b.a && Math.abs((t1b.c - t1b.a) / (0.45 * t1b.q) - 1) < 0.25, 'the march, turned-down tip: about 0.45 q more at the turbine outlet (' + (t1b.c - t1b.a).toFixed(0) + ' Pa against 0.45 q = ' + (0.45 * t1b.q).toFixed(0) + ' Pa at the tip)');
  // the source check's worked case: 3 in (76.2 mm) bore, 100 m/s, 400 deg C: 0.4 q = 1.04 kPa (0.15 psi) removed
  const q400 = await pg.evaluate(() => { const T = window.__tsx, A = Math.PI * 0.0381 ** 2, Tk = 673.15, rho = 101325 / (T.EXH_GAS.R * Tk), m = rho * 100 * A; return T.xSt(m, A, 101325, Tk + 100 * 100 / 2 / 1150).q; });
  ok(Math.abs(0.4 * q400 - 1040) < 40, 'the retired term at 3 in, 100 m/s, 400 °C: 0.4 q = ' + (0.4 * q400).toFixed(0) + ' Pa (' + (0.4 * q400 / 6894.757).toFixed(3) + ' psi; the source check: 1.04 kPa, 0.151 psi)');

  // ---- 2. baffle holes
  const t2 = await pg.evaluate(() => { const F = window.__flowfix, A = window.__adv;
    const rows = [0.10, 0.25, 0.391, 0.5625].map(s => ({ s, page: F.mufBP(0.1, [{ kind: 'orifice', n: s }]).total / (1.4 * 101325 * 0.01 / 2) / (s * s), orK: A.orificeK(s), thin: F.orificeKthick(s, 0) }));
    return rows; });
  const idel = [243, 29.9, 9.14, 2.82];
  t2.forEach((r, i) => { near(r.page, r.orK, 1e-9, 'orifice element = orificeK at s ' + r.s); ok(Math.abs(r.page / idel[i] - 1) < (r.s < 0.5 ? 0.04 : 0.085), 'orifice K at s ' + r.s + ' within ' + (r.s < 0.5 ? '4' : '8.5') + ' % of Idelchik 4-15 thin (' + r.page.toFixed(2) + ' against ' + idel[i] + '; the source check’s own table: orificeK 2 to 8 % under 4-15 thin, within 3 % of ASHRAE 6-8 at s 0.25 to 0.56)'); ok(Math.abs(r.thin / idel[i] - 1) < 0.02, 'orificeKthick (lt 0) reproduces Idelchik 4-15 thin at s ' + r.s + ' (' + r.thin.toFixed(2) + ')'); });
  await set('m-plugl', '0'); await set('m-nbaf', '3'); await set('m-bh', '50'); await set('m-mach', '0.1'); await pg.waitForTimeout(500);
  const bt = await pg.evaluate(() => { const s = [...document.querySelectorAll('#m-details .sec')].find(x => /Baffled chambers/.test(x.innerText)); return s ? s.innerText : ''; });
  ok(/The old sum, for comparison/.test(bt) && /With the baffle’s thickness/.test(bt) && /Where the hole formula holds/.test(bt) && /the upper value/.test(bt) && /total/.test(bt), 'the baffle section: orifice formula, thickness row, old sum, validity notes (sharp edges upper value, total hole area)');

  // ---- 3. bends and cones
  const t3 = await pg.evaluate(() => { const F = window.__flowfix, T = window.__tsx;
    const pf = [0, 1, 2, 4, 7.99, 8, 20].map(F.bendPairF), run = F.bendRunK([0.2, 0.2, 0.2], 3), far = F.bendRunK([0.2, 0.2], 9);
    const pie = F.bendOneK({ deg: 90, rd: 1.5, pieces: 8 }, 0.018), mand = F.bendOneK({ deg: 90, rd: 1.5, pieces: 0 }, 0.018);
    const base = { me: 0.2, nt: 1, xn: 1, t4: 700, dOut: 0, d: 72.898, L: 1500, n90: 2, xb: 0, cat: null, muf: null, tail: { secs: [{ d: 72.898, L: 2000 }], dExit: 72.898 }, cool: null };
    const a = T.exhMarch(base).rows.find(r => r.k === 'dp'), b = T.exhMarch(Object.assign({}, base, { dpBends: { list: [90, 45], rmm: 72.898, pieces: 0 } })).rows.find(r => r.k === 'dp');
    const c = F.tsStep({ dUp: 60, dDn: 120, m: 0.2, tC: 600, pAbs: 101325, step: false });
    return { pf, run, far, pie, mand, a: { kb: a.kb, pf: a.pf }, b: { kb: b.kb, n: b.bl.length, rd: b.bl[0].rd, ang: b.bl.map(x => x.deg) }, c: { a: c.alpha, K: c.Kcone, hi: c.KconeHi } }; });
  ok(JSON.stringify(t3.pf.slice(0, 4)) === JSON.stringify([1.7, 1.67, 1.4, 1.38]) && Math.abs(t3.pf[4] - 1.55) < 0.001 && t3.pf[5] === 2 && t3.pf[6] === 2, 'pair factor: Idelchik 6-16 at 0, 1, 2, 4 D, 1.55 just under 8 D, full sum from 8 D (' + t3.pf.map(x => x.toFixed(2)).join(', ') + ')');
  near(t3.run.K, 0.2 * (1.39) + 0.2, 1e-9, 'three equal bends 3 D apart: the first pair at 1.39 × one bend, the third in full');
  ok(t3.far.pf === null && t3.far.K === 0.4, 'bends 9 D apart: summed in full');
  near(t3.pie - t3.mand, 0.385 / 7, 1e-12, 'an 8-piece 90° pie cut: the mandrel bend + 0.385 ÷ 7 welds');
  ok(t3.a.pf > 1.38 && t3.a.pf < 1.7, 'the march’s two 90s in a 1.5 m downpipe share their loss (factor ' + t3.a.pf.toFixed(2) + ')');
  ok(t3.b.n === 2 && Math.abs(t3.b.rd - 1) < 1e-9 && JSON.stringify(t3.b.ang) === '[90,45]' && t3.b.kb > 0, 'a 90 and a 45 at 1 D: each bend at its own angle and radius (K ' + t3.b.kb.toFixed(3) + ', against two 90s at 1.5 D ' + t3.a.kb.toFixed(3) + ': the tighter radius costs more)');
  ok(t3.c.a < 20 && t3.c.hi > t3.c.K && Math.abs(t3.c.hi / t3.c.K - (t3.c.a <= 10 ? 1.73 : 1)) < (t3.c.a <= 10 ? 1e-9 : 0.5), 'a widening cone at its least-loss ' + t3.c.a + '°: Rennels central K ' + t3.c.K.toFixed(3) + ', ASHRAE 4-1 upper end ' + t3.c.hi.toFixed(3));

  // ---- 4. port flow
  await pg.evaluate(() => { location.hash = 'four-stroke'; }); await pg.waitForTimeout(800);
  const t4 = await pg.evaluate(() => { const F = window.__flowfix, L = F.CAM_LIB, g = k => L.find(x => x.k === k);
    return { ls1: g('ls1').flow && g('ls1').flow.src, ls1ex: g('ls1').flow && g('ls1').flow.ex.join(','), ls7: g('ls7').flow && !!g('ls7').flow.closest && g('ls7').flow.dpStated === false, ls3alt: g('ls3').flowAlt && g('ls3').flowAlt.pipe,
      pre: F.PORT_FLOW_PRESET.map(r => r.id).join(','), hemi: (F.portFlowFor({ name: '2011–23 Dodge Charger R/T (5.7 Hemi)' }) || {}).id, ho: (F.portFlowFor({ name: '1985 Ford Mustang GT 5.0 HO (4-bbl, roller cam)' }) || {}).id,
      tab: document.getElementById('pf-tab') ? document.getElementById('pf-tab').innerText : '', cf: document.getElementById('b5-cfld') ? document.getElementById('b5-cfld').innerText : '' }; });
  ok(t4.ls1 === 'pf_sm79' && t4.ls1ex === '24,55,106,141,179,193,203,204,206', 'LS1: the stock 241 head’s curve (heads.json ls1-241-stock) for the wave model');
  ok(t4.ls7 && t4.ls3alt === 'y', 'LS7: the closest sourced head, depression not printed; LS3: the with-stub curve stored as its second curve');
  ok(t4.pre === 'hemi57-eagle,hemi57-0308,bbc-858-l72,ford-e7te-stock' && t4.hemi === 'hemi57-eagle' && t4.ho === 'ford-e7te-stock', 'stored preset curves: both 5.7 Hemi heads, the 427 L72, the 5.0 HO (E7TE), matched to the presets');
  // (sound round nine, item 4a) the preset curves are now read when their preset is picked; the 2003-08 Hemi's has no preset
  ok(/Used by the wave model/.test(t4.tab) && /yes, when its preset is picked/.test(t4.tab) && /stored: no preset of these years/.test(t4.tab) && /28 in H₂O \(6\.97 kPa\)/.test(t4.tab), 'the 4-Stroke tab lists which engines use a measured curve, with depression in both units');
  ok(/Idealised textbook values/.test(t4.cf), 'CF_LD labelled as idealised textbook values (' + t4.cf.slice(0, 60) + ')');
  const pickVeh = (mode, txt) => pg.evaluate(([mode, txt]) => { const s = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }; s('v-mode', mode); const o = [...document.getElementById('v-pick').options].find(o => o.text.startsWith(txt)); if (!o) return null; s('v-pick', o.value); return o.text; }, [mode, txt]);
  ok(!!await pickVeh('veh', '1969–70 Ford Mustang Boss 302'), 'picked a pre-1990 two-valve car with no curve');
  await pg.evaluate(() => { location.hash = 'four-stroke'; }); await pg.waitForTimeout(900);
  ok(await pg.evaluate(() => !!document.getElementById('pf-oldiron') && /pre-1990 two-valve/.test(document.getElementById('pf-oldiron').innerText)), 'old iron: the page says there is no curve and the default reads high');
  ok(!!await pickVeh('eng', '5.0 HO 302'), 'picked the 5.0 HO engine preset');
  await pg.evaluate(() => { location.hash = 'four-stroke'; }); await pg.waitForTimeout(900);
  // (sound round nine, item 4a) the stored E7TE curve now runs: the section names it as what the wave model uses (a close match)
  ok(await pg.evaluate(() => { const n = document.getElementById('pf-now'); return !!n && /Measured:/.test(n.innerText) && /E7TE/.test(n.innerText) && /Closest sourced head/.test(n.innerText) && !document.getElementById('pf-stored'); }), '5.0 HO: the stored E7TE curve is what the wave model runs, named as the closest sourced head');

  // ---- 5. basis and export
  ok(await pg.evaluate(() => [...document.getElementById('f-camat').options].some(o => o.value === '053' && /0\.053 in \(1\.35 mm\)/.test(o.text))), 'the 4-Stroke tab’s basis list has 0.053 in (1.35 mm)');
  await set('f-camlib', 'ls3'); await pg.waitForTimeout(500);
  const t5 = await pg.evaluate(() => window.__flowfix.esSeatCheck());
  near(t5.mm, 0.1016, 1e-9, 'LS3 picked: the Engine Simulator check lift at seat events is its own 0.004 in (0.1016 mm), not 0.006 in');
  await set('f-camlib', ''); await pg.waitForTimeout(300);
  const t5b = await pg.evaluate(() => window.__flowfix.esSeatCheck());
  ok(Math.abs(t5b.mm - 0.1524) < 1e-9 && /assumed/.test(t5b.why), 'no library cam: 0.006 in (0.1524 mm), said to be assumed');
  const E = require(path.join(__dirname, '../../enginesim/export_es.js'));
  const spec = { name: 'test', cylinders: 1, layout: 'inline', bore_mm: 80, stroke_mm: 80, rod_mm: 140, cr: 10, firingOrder: [1], redline_rpm: 7000, idle_rpm: 900,
    cam: { ivo: 10, ivc: 40, evo: 40, evc: 10, liftIn_mm: 10, liftEx_mm: 10, checkLift_mm: 0.1016, checkLiftWhy: 'the seat basis of the test cam, 0.004 in' },
    intake: { runnerL_mm: 200, runnerD_mm: 40, plenumL: 0.5 }, exhaust: { primaryL_mm: 800, primaryD_mm: 40, collectorD_mm: 50, systemL_mm: 1000, tipD_mm: 50, dual: false } };
  let txt = ''; try { txt = E.toEngineSimDetailed(spec, {}).text; } catch (e) { txt = 'ERR ' + e.message; }
  ok(/Check lift: 0\.1016 mm \(0\.0040 in\)/.test(txt) && /the seat basis of the test cam/.test(txt), 'the exported file states the check lift in mm and in, with its basis');

  // ---- 6. budget
  await pg.evaluate(() => { location.hash = 'mufflers'; }); await pg.waitForTimeout(800);
  await set('m-nbaf', '0'); await set('m-mach', '0.15'); await pg.waitForTimeout(600);
  const t6 = await pg.evaluate(() => { const t = document.getElementById('m-bud-tab'), l = document.getElementById('m-bud-lim'); return { rows: t ? [...t.querySelectorAll('tr[data-k]')].map(r => r.dataset.k) : [], lim: l ? l.innerText : '', sec: [...document.querySelectorAll('#m-details .sec')].map(s => s.innerText).find(s => /Back-pressure budget/.test(s)) || '' }; });
  ok(t6.rows.join(',') === 'pipe,muf,cat,tip,total' || t6.rows.join(',') === 'pipe,muf,tip,total', 'the budget lists the pipe, the muffler, the converters, the tip and the whole system (' + t6.rows.join(',') + ')');
  ok(/Power lost to this back pressure/.test(t6.sec) && /kPa/.test(t6.sec) && /psi/.test(t6.sec), 'the budget shows the power-cost band, pressures in both units');
  ok(!!await pickVeh('veh', '2019 Ram HD Cummins'), 'picked a diesel preset');
  await pg.evaluate(() => { location.hash = 'mufflers'; }); await pg.waitForTimeout(900);
  const t6b = await pg.evaluate(() => (document.getElementById('m-bud-lim') || {}).innerText || '');
  ok(/Budget for a diesel/.test(t6b) && /10\.3 kPa \(1\.5 psi\)/.test(t6b) && /29 to 35 kPa/.test(t6b), 'a diesel preset: the makers’ limits with their sources');
  await pg.evaluate(() => { const el = document.querySelector('input.mfrx[data-k="cfm"]'); if (el) { el.value = '900'; el.dispatchEvent(new Event('change', { bubbles: true })); } }); await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => /Maker’s flow rating against its ceiling/.test(([...document.querySelectorAll('#m-details .sec')].find(s => /Back-pressure budget/.test(s.innerText)) || {}).innerText || '')), 'a typed maker’s rating is checked against its ceiling in the budget');

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log(fails.length ? fails.length + ' FAILED' : 'flowfix_ui: all pass'); process.exit(fails.length ? 1 : 0);
})();
