// heads4list.js (sound round nine, item 4) - which vehicle and engine presets item 4 touches: (a) a stored bench curve
// (PORT_FLOW_PRESET via portFlowFor) now read; (b) a pre-1990 two-valve US pushrod head with no curve (simIron2v's rule), now
// on the early-iron exhaust cap 0.70.
//   node tools/sound/snd9/heads4list.js > tools/sound/snd9/results/heads4list.json
const { chromium } = require('playwright'), path = require('path');
(async () => { const b = await chromium.launch(), pg = await b.newPage();
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html')); await pg.waitForTimeout(1500);
  const L = await pg.evaluate(() => window.__flowfix.vehLists());
  const curve = L.filter(v => v.curve), iron = L.filter(v => v.iron);
  console.log(JSON.stringify({ n: L.length, curve, iron: iron.map(v => [v.name, v.y, v.eng, v.valves]) }, null, 1)); await b.close(); })();
