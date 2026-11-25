// spec11.js (round eleven, item 5; a copy of round ten's spec10.js) - the page's own wave-model spec for the 2021-24 660 twin
// preset: the open headers (the 4-Stroke power path) and the whole system the Sound tab plays for How loud 1 (Stock quiet: the
// line and the volume-rule can), with the 4-Stroke inputs it came from.
//   node tools/sound/r11/spec11.js <page.html> <tag>   -> results/twin_spec_<tag>.json
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => { const page = path.resolve(process.argv[2]), tag = process.argv[3] || 'x';
  const b = await chromium.launch(); const pg = await (await b.newContext()).newPage();
  await pg.goto('file://' + page + '#quick'); await pg.waitForTimeout(1500);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(300); };
  await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', await pg.evaluate(() => [...document.getElementById('v-make').options].find(o => /^Aprilia$/.test(o.value)).value));
  await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /2021–24 Aprilia RS 660/.test(o.text)).value));
  await pg.evaluate(() => { location.hash = 'four-stroke'; }); await pg.waitForTimeout(800);
  const tw = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(); const g = id => { const e = document.getElementById(id); return e ? e.value : null; };
    const A = X.wsndAutoSys(q); return { q, spec: X.wsndSpec(q, { line: false, whole: true }).spec, specSys: A && A.W ? X.wsndSpec(q, { sys: A.W, whole: true }).spec : null, sysWhat: A && A.mufWhat, fields: Object.fromEntries(['f-ivo', 'f-ivc', 'f-evo', 'f-evc', 'f-lin', 'f-lex', 'f-vdi', 'f-vde', 'f-valves', 'f-intl', 'f-camat', 'f-cratio', 'f-rpm'].map(k => [k, g(k)])),
      hints: [(document.getElementById('f-bikein-hint') || {}).textContent || null, (document.getElementById('f-bikecam-hint') || {}).textContent || null] }; });
  fs.writeFileSync(path.join(__dirname, 'results', 'twin_spec_' + tag + '.json'), JSON.stringify(tw, null, 1));
  console.log(JSON.stringify({ cam: tw.spec.e.cam, intake: tw.spec.intake.segs.map(s => s.L), fields: tw.fields, hints: tw.hints }, null, 1)); await b.close(); })();
