// ypipe_spec.js - writes the page's default 4-Stroke spec (valves, cam, burn; one collector) to v6_base_spec.json for ypipe.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => { const b = await chromium.launch(); const pg = await (await b.newContext()).newPage();
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#four-stroke'); await pg.waitForTimeout(900);
  const s = await pg.evaluate(() => { const X = window.__wsnd, q = X.simInp(); return X.wsndSpec(q, { line: false }).spec; });
  fs.writeFileSync(path.join(__dirname, 'v6_base_spec.json'), JSON.stringify(s, null, 1)); await b.close(); console.log('written'); })();
