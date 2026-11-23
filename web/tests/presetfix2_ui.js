// Workshop round 2026-11-24, item 2 (docs/WORKSHOP_ROUND_2026-11-24.md): preset research passes 3 and 4 applied with
// tools/validation/presets/make_p34.py + apply_corrections.js. Values only where the preset had none; a high-confidence
// maker value goes in, a medium one only with two sources; a value that differs is left (M2 Competition 7,000 stays:
// one source). The Ford 6.2 Boss back on 1-3-7-2-6-5-4-8 (owner's guides). New presets with full records, and the
// stock exhaust text in the note.   cd web && node tests/presetfix2_ui.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
(async () => {
  const b = await chromium.launch(); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/../index.html'); await p.waitForTimeout(600);
  const P = name => p.evaluate(n => { const { VEH, MOTORS } = window.__presets; const v = VEH.concat(MOTORS).find(x => x.name === n); return v ? JSON.parse(JSON.stringify(v)) : null; }, name);
  const E = k => p.evaluate(k => { const e = window.__presets.ENGLIB[k]; return e ? { order: e.order } : null; }, k);
  const set = (id, v) => p.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }, [id, v]);
  const pick = async (cls, mode, re) => { await set('v-class', cls); await set('v-mode', mode); await set('v-make', '');
    const v = await p.$$eval('#v-pick option', (os, src) => { const r = new RegExp(src); const x = os.find(o => r.test(o.textContent)); return x && x.value; }, re.source);
    if (!v) return false; await set('v-pick', v); await p.waitForTimeout(300); return true; };
  const ROOT = path.join(__dirname, '..', '..');
  // the apply script is idempotent: nothing left to change
  const chk = execFileSync('node', [path.join(ROOT, 'tools/validation/presets/apply_corrections.js'), '--check']).toString();
  ok(/\[check\] 0 preset lines would change/.test(chk), 'apply_corrections.js --check: 0 lines would change (' + chk.trim().split('\n').pop() + ')');
  const L = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/validation/presets/p34_corrections.json'), 'utf8'));
  ok(L.fixes.filter(f => f.set.red).length === 12 && L.fixes.filter(f => f.set.bore).length >= 13 && L.fixes.filter(f => f.set.cr).length >= 100, 'p34 list: 12 redlines, ' + L.fixes.filter(f => f.set.bore).length + ' bore/stroke, ' + L.fixes.filter(f => f.set.cr).length + ' compression ratios');
  // pass 4 redlines and bore/stroke (GM Gen V, Ford)
  let v = await P('2014–19 Chevrolet Silverado / GMC Sierra 1500 (5.3 L83)');
  ok(v.red === 5800 && v.bore === 96 && v.stroke === 92 && v.cr === 11 && /maker data/.test(v.bsQ), 'L83 Silverado: 5,800, 96 × 92 mm, 11.0:1, maker data');
  ok((await P('2016+ Chevrolet Camaro SS (LT1)')).red === 6600 && (await P('2012–15 Chevrolet Camaro ZL1 (LSA)')).red === 6200 && (await P('L8T 6.6 iron-block V8 (Silverado HD, crate)')).red === 5600, 'LT1 6,600, LSA 6,200, L8T 5,600');
  v = await P('2016–18 Ford Focus RS (2.3 EcoBoost)'); ok(v.cr === 9.4 && v.bore === 87.6 && v.stroke === 94, 'Focus RS 87.6 × 94.0 mm, 9.4:1');
  // pass 3: compression on lines that had none, Milwaukee-Eight idle
  ok((await P('2007–09 Nissan GT-R R35 (VR38DETT)')).cr === 9 && (await P('2019+ Mazda MX-5 Miata ND2 (2.0 Skyactiv-G)')).cr === 13, 'VR38 9.0:1, ND2 13.0:1');
  v = await P('2017+ Harley-Davidson Milwaukee-Eight 107 (45° V-twin)'); ok(v.idle === 850 && /mo_m8|motorcycle\.com/i.test(v.idleSrc + ''), 'Milwaukee-Eight 107 idles at 850 (was the bike class 1,200)');
  ok(await pick('bike', 'veh', /Milwaukee-Eight 107/), 'pick the Milwaukee-Eight 107');
  ok(+(await p.inputValue('#s-idle')) === 850, 'Milwaukee-Eight 107: Sound idle 850 rpm');
  // differing values left alone, as the rule says
  ok((await P('2019–21 BMW M2 Competition (S55)')).red === 7000, 'M2 Competition stays 7,000 (7,600 has one source: the two-source rule is not met)');
  ok((await P('2017–20 Ford F-150 Raptor (3.5 EcoBoost HO)')).cr === 10, '2017-20 Raptor HO keeps 10:1 (10.5 is the 2021 sheet: listed, not changed)');
  // Ford 6.2 Boss: reverted to the owner's guides' order
  for (const n of ['6.2 Boss SOHC V8 (Raptor, F-150, Super Duty)', '2010–14 Ford F-150 SVT Raptor (6.2 Boss)']) {
    v = await P(n); ok(v.eng === 'f351' && v.cr === 9.8 && /three Ford F-150 owner’s guides/.test(v.fix) && /1-5-4-8-6-3-7-2/.test(v.fix) && v.fixSrc.some(u => /manualsdir/.test(u)), n + ': f351, 9.8:1, the conflict and the owner’s guides cited'); }
  ok(JSON.stringify((await E('f351')).order) === '[1,3,7,2,6,5,4,8]', 'f351 is 1-3-7-2-6-5-4-8');
  // new presets: full records, cc from bore × stroke
  const NEW = ['2018+ Jeep Wrangler JL (3.6 Pentastar)', '2018+ Jeep Wrangler JL (2.0 turbo)', '2021+ Jeep Wrangler Rubicon 392 (6.4 Hemi)', '2023+ Toyota GR Corolla (G16E-GTS)',
    '2020+ Honda Africa Twin CRF1100L (270° parallel twin)', '2006–08 Audi RS 4 B7 (4.2 FSI V8)'];
  for (const n of NEW) { v = await P(n); const geo = v && Math.PI / 4 * (v.bore / 10) ** 2 * (v.stroke / 10) * (await E(v.eng)).order.length;
    ok(v && /^https?:/.test(v.src) && /^https?:/.test(v.bsSrc) && v.hp > 0 && v.tq > 0 && Math.abs(geo - v.cc) / v.cc < 0.01, n + ': present, maker-sourced, cc ' + (v && v.cc) + ' = bore × stroke ' + (geo || 0).toFixed(0)); }
  ok((await P('2018+ Jeep Wrangler JL (3.6 Pentastar)')).red === 6600 && (await P('3.6 Pentastar V6 (Challenger, Charger, Wrangler, Ram)')).red === 6400, 'Wrangler JL Pentastar 6,600 on its own line; the engine preset keeps the Challenger’s 6,400');
  // stock exhaust text (no field in the preset format) in the note
  ok(await pick('car', 'veh', /2016\+ Chevrolet Camaro SS \(LT1\)/), 'pick the 2016+ Camaro SS');
  const note = await p.$eval('#v-note', e => e.textContent);
  ok(/Stock exhaust and intake, as the maker or a teardown states them/.test(note) && /X-pipe/.test(note) && /2\.75/.test(note), 'Camaro SS note: stock exhaust as text (two 2.75 in runs, X-pipe)');
  ok(/rev limit 6,600 RPM added/.test(note), 'Camaro SS note: the redline correction and its source');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  console.log(fails.length ? 'FAILS ' + fails.length : 'all passed'); await b.close(); process.exitCode = fails.length ? 1 : 0;
})();
