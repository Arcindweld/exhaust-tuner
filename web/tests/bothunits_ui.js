// Both units where the page had one (usability round 1, docs/USABILITY_ROUND1_2026-11-23.md, item 2).
// The Headers tab's skin-temperature inputs (.heatx Tg, Ta, v, Lf) were °C, m/s and mm whatever the unit setting: they now
// show and read in the units chosen at the top, with the other unit under each field, and the results do not move when
// the units are switched. The speed of sound on the Sound tab, the 1-3/4 in tube hint (Headers, 4-Stroke), the slip-joint
// clearances and a few quoted figures (Cats, Hangers, Intake) carry both units. The CAF choice is Expert only.
// Run from web/: node tests/bothunits_ui.js
const { chromium } = require('playwright');
const { reads, settle, uiClick } = require('./settle');
(async () => {
  const t0 = Date.now();
  const b = await chromium.launch(); let fails = 0; const errs = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
  const pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); reads(pg);
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + process.cwd() + '/index.html'); await settle(pg);
  const tab = async t => { await pg.evaluate(t => { location.hash = t; }, t); await settle(pg); };
  const units = async u => { await pg.click(u === 'imp' ? '#u-imp' : '#u-met'); await settle(pg); };
  const heat = () => pg.evaluate(() => {
    const f = k => { const el = document.querySelector('input.heatx[data-k="' + k + '"]'); if (!el) return null; const l = el.closest('label');
      return { v: el.value, ph: el.placeholder, u: (l.querySelector('em') || {}).textContent, hint: (l.querySelector('.hint') || {}).textContent || '' }; };
    const sec = [...document.querySelectorAll('#h-details .sec')].find(s => /Skin temperature and clearance/.test(s.textContent));
    const caf = document.querySelector('select.heatx[data-k="caf"]');
    return { Tg: f('Tg'), Ta: f('Ta'), v: f('v'), Lf: f('Lf'), cap: sec ? (sec.querySelector('p.cap') || {}).textContent : '',
      table: sec ? [...sec.querySelectorAll('tbody tr')].map(r => r.textContent).join('|') : '', cafShown: !!(caf && caf.closest('label').getClientRects().length) };
  });

  await tab('headers'); await units('imp');
  let H = await heat();
  ok(H.Ta && H.Ta.u === '°F' && H.Ta.v === '104' && /40 °C/.test(H.Ta.hint), 'in · °F: the air around the header reads 104 °F with 40 °C under it (' + JSON.stringify(H.Ta) + ')');
  ok(H.Tg && H.Tg.u === '°F' && /^\d+$/.test(H.Tg.ph) && /°C/.test(H.Tg.hint), 'the gas temperature placeholder is in °F with °C under it (' + JSON.stringify(H.Tg) + ')');
  ok(H.v && H.v.u === 'mph' && H.v.v === '0' && /m\/s/.test(H.v.hint), 'the air speed is in mph with m/s under it (' + JSON.stringify(H.v) + ')');
  ok(H.Lf && H.Lf.u === 'in' && H.Lf.v === '11.81' && /300 mm/.test(H.Lf.hint), 'the facing length is 11.81 in with 300 mm under it (' + JSON.stringify(H.Lf) + ')');
  ok(!/as entered/.test(H.cap) && /units chosen at the top/.test(H.cap), 'the caption no longer says "Temperatures in °C, as entered"');
  ok(!H.cafShown, 'Simple mode: the CAF choice is hidden');
  const tImp = H.table;
  await units('met'); H = await heat();
  ok(H.Ta.u === '°C' && H.Ta.v === '40' && /104 °F/.test(H.Ta.hint) && H.v.u === 'm/s' && H.Lf.u === 'mm' && H.Lf.v === '300' && /11\.81 in/.test(H.Lf.hint), 'mm · °C: 40 °C (104 °F), m/s, 300 mm (11.81 in)');
  const temps = t => (t.match(/-?\d+ °C \(-?\d+ °F\)/g) || []).join(' ');
  ok(temps(H.table) && temps(H.table) === temps(tImp), 'the results table\'s temperatures are the same in both unit settings, each in both (' + temps(H.table).slice(0, 60) + ')');
  // typing in °F: the same base value as typing it in °C
  await units('imp'); await pg.fill('input.heatx[data-k="Ta"]', '122'); await pg.press('input.heatx[data-k="Ta"]', 'Tab'); await settle(pg);
  const s122 = await pg.evaluate(() => window.__proj.snapshot('x').ui.heat.Ta);
  ok(Math.abs(parseFloat(s122) - 50) < 1e-6, '122 °F typed is kept as 50 °C (saved projects read back unchanged) (' + s122 + ')');
  H = await heat(); ok(H.Ta.v === '122' && /50 °C/.test(H.Ta.hint), 'and shows 122 °F with 50 °C under it');
  await pg.fill('input.heatx[data-k="v"]', '22.4'); await pg.press('input.heatx[data-k="v"]', 'Tab'); await settle(pg);
  const sv = await pg.evaluate(() => window.__proj.snapshot('x').ui.heat.v);
  ok(Math.abs(parseFloat(sv) - 10.01) < 0.02, '22.4 mph typed is kept as 10.0 m/s (' + sv + ')');
  await uiClick(pg, '#m-expert'); await settle(pg); H = await heat();
  ok(H.cafShown, 'Expert mode: the CAF choice is shown');
  await uiClick(pg, '#m-simple'); await settle(pg);

  // the tube hint on Headers and 4-Stroke, in both units
  const hint = await pg.evaluate(() => [...document.querySelectorAll('#panel-headers .hint, #panel-four .hint')].map(h => h.textContent).filter(t => /1-3\/4 in/.test(t)));
  ok(hint.length === 2 && hint.every(t => /1-3\/4 in \(44\.5 mm\) tube with 0\.065 in \(1\.65 mm\) wall is 1\.62 in \(41\.1 mm\) inside/.test(t)), 'the 1-3/4 in tube hint gives mm too, on both tabs');

  // Sound: the speed of sound and the slip-joint clearances, both units in each setting
  for (const u of ['imp', 'met']) {
    await units(u); await tab('sound');
    const t = await pg.evaluate(() => document.getElementById('panel-sound').textContent);
    const c = t.match(/(Speed of sound at [^.]*? is [^.]*?\)|even gas at [^,]*, [^,]*?\))/);
    ok(c && /m\/s/.test(c[0]) && /ft\/s/.test(c[0]), u + ': the speed of sound in both units (' + (c && c[0]) + ')');
    const sj = t.match(/gives a slip joint ([^;]*?) of diametral clearance on mild steel \(([^)]*\)[^)]*)\)/);
    ok(sj && /in \([\d.]+ to [\d.]+ mm\)|mm \([\d.]+ to [\d.]+ in\)/.test(sj[1]) && /in/.test(sj[1]) && /mm/.test(sj[1]), u + ': the slip-joint clearances in both units (' + (sj && sj[1].slice(0, 120)) + ')');
  }
  // a few quoted figures that had one unit
  await units('imp'); await tab('cats');
  ok(/1\.5 psi \(10\.3 kPa\) cost 4%/.test(await pg.evaluate(() => document.getElementById('panel-cat').textContent)), 'Cats: the dyno test\'s back pressures in psi and kPa');
  await tab('intake');
  ok(/180 ft\/s \(55 m\/s\) as the most/.test(await pg.evaluate(() => document.getElementById('panel-intake').textContent)), 'Intake: 180 ft/s (55 m/s)');

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log((fails ? fails + ' FAILED' : 'ALL PASS') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s'); process.exit(fails ? 1 : 0);
})();
