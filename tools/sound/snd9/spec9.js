// spec9.js (sound round nine, items 3 and 5) - writes the page's own wave-model specs for the Node runs: the 2021-24 660
// twin preset (open headers, the sound path: twin_spec.json) and the default V8 (4-Stroke tab default, open headers:
// v8_spec.json), with the 4-Stroke inputs they came from.
//   node tools/sound/snd9/spec9.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => { const b = await chromium.launch(); const pg = await (await b.newContext()).newPage();
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#four-stroke'); await pg.waitForTimeout(1200);
  const v8 = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(); return { q, spec: X.wsndSpec(q, { line: false, whole: true }).spec }; });
  fs.writeFileSync(path.join(__dirname, 'results', 'v8_spec.json'), JSON.stringify(v8, null, 1));
  await pg.evaluate(() => { location.hash = 'quick'; }); await pg.waitForTimeout(600);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(300); };
  await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', await pg.evaluate(() => [...document.getElementById('v-make').options].find(o => /^Aprilia$/.test(o.value)).value));
  await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /2021–24 Aprilia RS 660/.test(o.text)).value));
  const tw = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(); const g = id => { const e = document.getElementById(id); return e ? e.value : null; };
    return { q, spec: X.wsndSpec(q, { line: false, whole: true }).spec, fields: Object.fromEntries(['f-ivo', 'f-ivc', 'f-evo', 'f-evc', 'f-lin', 'f-lex', 'f-vdi', 'f-vde', 'f-valves', 'f-intl', 'f-camat', 'f-camlib', 'f-intk', 'f-plv', 'f-cratio', 'f-rpm'].map(k => [k, g(k)])) }; });
  fs.writeFileSync(path.join(__dirname, 'results', 'twin_spec.json'), JSON.stringify(tw, null, 1)); await b.close(); console.log('written'); })();
