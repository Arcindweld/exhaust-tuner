// specs13v.js (round thirteen): the 45-degree V-twin preset's played spec (2017+ Milwaukee-Eight 107, the Sound tab's own system,
// wsndAutoSys) for guard13.js.   node tools/sound/r13/specs13v.js  -> tools/sound/r13/results/specs13_vtwin.json
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#quick'); await pg.waitForTimeout(1500);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(400); };
  await chg('v-mode', 'veh'); await chg('v-class', 'bike');
  const mk = await pg.evaluate(() => [...document.getElementById('v-make').options].map(o => o.value).find(v => /Harley/.test(v))); await chg('v-make', mk);
  await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /Milwaukee-Eight 107/.test(o.text)).value)); await pg.waitForTimeout(1200);
  const R = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), sp = X.wsndSpec(q, { sys: A.W, whole: true }); return { spec: sp.spec, what: sp.what, cyl: q.cyl }; });
  fs.writeFileSync(path.join(__dirname, 'results', 'specs13_vtwin.json'), JSON.stringify(R)); console.log(R.cyl, R.what); await b.close(); })();
