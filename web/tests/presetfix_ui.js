// Corrections 2026-11-23, item 1 (docs/CORRECTIONS_2026-11-23.md): the preset fixes of docs/RESEARCH_PRESETS_2026-11-23.md.
// Firing orders (5.0 HO roller cam, Toyota UZ, Ford 6.2 Boss, Revolution Max), displacement/bore/stroke (2018-20 Mustang GT,
// C8 LT2, 991.2), redlines, the per-preset warm idle with the class fallback, the LS7 library cam, and the new presets.
//   cd web && node tests/presetfix_ui.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/../index.html'); await p.waitForTimeout(600);
  const P = name => p.evaluate(n => { const { VEH, MOTORS } = window.__presets; const v = VEH.concat(MOTORS).find(x => x.name === n); return v ? JSON.parse(JSON.stringify(v)) : null; }, name);
  const E = k => p.evaluate(k => { const e = window.__presets.ENGLIB[k]; return e ? { order: e.order, gaps: e.gaps || null, banks: e.banks } : null; }, k);
  const set = (id, v) => p.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }, [id, v]);
  const pick = async (cls, mode, re) => { await set('v-class', cls); await set('v-mode', mode); await set('v-make', '');
    const v = await p.$$eval('#v-pick option', (os, src) => { const r = new RegExp(src); const x = os.find(o => r.test(o.textContent)); return x && x.value; }, re.source);
    if (!v) return false; await set('v-pick', v); await p.waitForTimeout(300); return true; };
  // firing orders
  const HO = ['5.0 HO 302 V8 (1985 Mustang GT, carbureted roller-cam)', '1985 Ford Mustang GT 5.0 HO (4-bbl, roller cam)', '1986 Ford Mustang GT 5.0 HO (SEFI)',
    '1993 Ford Mustang SVT Cobra (5.0 GT-40)', '1994–95 Ford Mustang GT (5.0)', '1994–95 Ford Mustang SVT Cobra (5.0)'];
  for (const n of HO) { const v = await P(n); ok(v && v.eng === 'f351' && /1-3-7-2-6-5-4-8/.test(v.fix) && v.fixSrc.length >= 3, n + ': 351W order f351, fix note with ' + (v && v.fixSrc.length) + ' sources'); }
  const f351 = await E('f351');
  const f100 = fs.readFileSync(path.join(__dirname, '..', '..', 'validation', 'f100-302', 'model', 'f100.py'), 'utf8').match(/"ho": \[([\d, ]+)\]/)[1].split(',').map(Number);
  ok(JSON.stringify(f351.order) === JSON.stringify(f100), 'f351 order ' + f351.order.join('-') + ' = the F-100 302 validation model\'s HO order (its scores stand)');
  ok(JSON.stringify((await E('toyuz')).order) === '[1,8,4,3,6,5,7,2]', 'toyuz: 1-8-4-3-6-5-7-2');
  for (const n of ['1UZ-FE 4.0 V8 VVT-i (LS 400, GS 400, SC 400)', '3UZ-FE 4.3 V8 (GS 430, LS 430, SC 430)', '1998–2000 Lexus GS 400 (1UZ-FE VVT-i)', '2001–05 Lexus GS 430 (3UZ-FE)'])
    ok((await P(n)).eng === 'toyuz', n + ': toyuz');
  ok((await P('2008–14 Lexus IS F (2UR-GSE)')).eng === 'toyv8', '2UR stays on toyv8 (the UR order)');
  for (const n of ['6.2 Boss SOHC V8 (Raptor, F-150, Super Duty)', '2010–14 Ford F-150 SVT Raptor (6.2 Boss)']) { const v = await P(n); ok(v.eng === 'f351' && v.cr === 9.8 && /three Ford F-150 owner’s guides/.test(v.fix) && /confirm on the engine’s coil order/.test(v.fix) && /medium confidence/.test(v.fix), n + ': back on 1-3-7-2-6-5-4-8 (f351) with 9.8:1, the owner’s-guide conflict in the note, medium confidence (workshop round 2026-11-24: Ford owner’s guides outweigh the enthusiast sources)'); }
  { const v = await P('2021+ Harley-Davidson Pan America 1250 (60° V-twin, Revolution Max)'), e = await E('mv60o30');
    ok(v.eng === 'mv60o30' && JSON.stringify(e.gaps) === '[270,450]', 'Pan America: mv60o30 gaps ' + JSON.stringify(e.gaps)); }
  // displacement, bore, stroke, redline, rating
  { const v = await P('2018–20 Ford Mustang GT (Coyote 5.0)'); ok(v.cc === 5038 && v.bore === 93 && v.stroke === 92.7 && v.red === 7500, '2018-20 Mustang GT: 5038 cc, 93.0 x 92.7, red 7500'); }
  { const v = await P('2020+ Chevrolet Corvette C8 Stingray (LT2)'); ok(v.cc === 6162 && v.bore === 103.25 && v.red === 6600 && /medium confidence/.test(v.fix), 'C8 LT2: 6162 cc, 103.25 bore, red 6600 (medium)'); }
  for (const [n, hp] of [['2016–19 Porsche 911 Carrera (991.2, 3.0 twin-turbo)', 370], ['2016–19 Porsche 911 Carrera S (991.2, 3.0 twin-turbo)', 420], ['2017–19 Porsche 911 Carrera GTS (991.2, 3.0 twin-turbo)', 444]]) {
    const v = await P(n); ok(v.bore === 91 && v.stroke === 76.4 && v.red === 7500 && v.hp === hp, n + ': 91.0 x 76.4, red 7500, ' + hp + ' hp'); }
  for (const [n, red] of [['LS2 6.0 V8 (Corvette C6, GTO, TrailBlazer SS)', 6600], ['5.7 Hemi V8 (Charger R/T, Challenger R/T)', 5800], ['6.4 Hemi 392 V8 (Scat Pack, SRT 392, Durango SRT, 392 crate)', 6400],
    ['3.6 Pentastar V6 (Challenger, Charger, Wrangler, Ram)', 6400], ['Gen 2 Coyote 5.0 V8 (2015–17 Mustang GT)', 7000], ['2001–02 BMW Z3 M Coupe / Roadster (S54, Europe)', 8000]])
    ok((await P(n)).red === red, n + ': red ' + red);
  // deliberately left (one source, or conflicting): VQ35DE 6,600, M2 Competition 7,000
  ok((await P('2003 Nissan 350Z (VQ35DE)')).red === 6600 && (await P('2019–21 BMW M2 Competition (S55)')).red === 7000, 'VQ35DE and M2 Competition redlines left (single source)');
  for (const [n, bs] of [['1993–98 Toyota Supra (2JZ-GE, naturally aspirated)', [86, 86]], ['1994–95 Mazda MX-5 Miata NA (1.8 BP-ZE)', [83, 85]], ['2008–15 Mitsubishi Lancer Evolution X (4B11T, US)', [86, 86]]]) {
    const v = await P(n); ok(v.bore === bs[0] && v.stroke === bs[1] && /^https?:/.test(v.bsSrc), n + ': bore x stroke ' + bs.join(' x ') + ' with its source'); }
  // LS7 cam
  { const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), L = html.split('\n'), i = L.findIndex(x => /\{k:'ls7'/.test(x)), l = L[i] + L[i + 1];
    ok(/cam:straightUp\(211,230,121\)/.test(l) && /src:\['gmls7c','hawks7c'/.test(l) && /gmls7c:\['GM Performance Motor/.test(html), 'CAM_LIB ls7: 211 / 230 at 121 LSA, with the two GM-parts sources'); }
  // idle: a sourced preset idles at its own speed; others keep the class default
  ok(await pick('bike', 'veh', /2021–24 Aprilia RS 660/), 'pick the 2021-24 RS 660');
  ok(+(await p.inputValue('#s-idle')) === 1400 && +(await p.inputValue('#i-idle')) === 1400, 'RS 660: Sound and Intake idle 1400 rpm (was the bike class 1200)');
  ok(/Warm idle 1,400 RPM/.test(await p.$eval('#v-note', e => e.textContent)), 'RS 660 note names the warm idle and its source');
  ok(await pick('bike', 'veh', /2011–15 Kawasaki Ninja ZX-10R/), 'pick the ZX-10R');
  ok(+(await p.inputValue('#s-idle')) === 1100, 'ZX-10R idle 1100 (owner\'s manual 1,050-1,150)');
  ok(await pick('bike', 'veh', /Panigale V4/) || await pick('bike', 'veh', /1199 Panigale/), 'pick a Ducati with no sourced idle');
  ok(+(await p.inputValue('#s-idle')) === 1200, 'no sourced idle: the class default 1200 stays');
  ok(await pick('car', 'veh', /1989–94 Porsche 911 Carrera 2\/4/), 'pick the 964');
  ok(+(await p.inputValue('#s-idle')) === 880 && /medium confidence/.test(await p.$eval('#v-note', e => e.textContent)), '964 idle 880, marked medium confidence');
  ok(await pick('car', 'veh', /1986 Ford Mustang GT 5\.0 HO/), 'pick the 1986 GT');
  ok(await p.inputValue('#s-eng') === 'f351' && /Corrected 2026-11-23: firing order 1-3-7-2-6-5-4-8/.test(await p.$eval('#v-note', e => e.textContent)), '1986 GT: Sound engine f351 and the correction note');
  ok(/1,3,7,2|1, 3, 7, 2/.test(await p.inputValue('#f-gaps')) || await p.evaluate(() => /1-3-7-2/.test(window.__presets.ENGLIB[document.getElementById('h-eng').value].name)), '1986 GT: Headers engine is the 351W order');
  // new presets
  const NEW = ['2018–19 Porsche 911 Carrera T (991.2, 3.0 twin-turbo)', '2015–17 Ford Mustang V6 (3.7 Cyclone)', '2020 Dodge Challenger R/T manual (5.7 Hemi)', '2020 Dodge Challenger R/T automatic (5.7 Hemi)',
    '2020+ Chevrolet Corvette C8 Stingray, standard exhaust (LT2)', 'LSX376-B15 6.2 V8 crate engine', 'LSX454 7.4 V8 crate engine', '1970–73 Datsun 240Z (L24)', '1987–89 Porsche 911 Carrera 3.2 (US)'];
  for (const n of NEW) { const v = await P(n); const geo = v && Math.PI / 4 * (v.bore / 10) ** 2 * (v.stroke / 10) * (await E(v.eng)).order.length;
    ok(v && v.bore && v.stroke && /^https?:/.test(v.src) && Math.abs(geo - v.cc) / v.cc < 0.01, n + ': present, sourced, cc ' + (v && v.cc) + ' = bore x stroke ' + (geo || 0).toFixed(0)); }
  ok(await pick('car', 'veh', /1970–73 Datsun 240Z/), 'pick the 240Z');
  ok(/Datsun 240Z/.test(await p.$eval('#v-note', e => e.textContent)) && +(await p.inputValue('#s-red')) > 5000, '240Z applies (redline estimated ' + (await p.inputValue('#s-red')) + ')');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  console.log(fails.length ? 'FAILS ' + fails.length : 'all passed'); await b.close(); process.exitCode = fails.length ? 1 : 0;
})();
