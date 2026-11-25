// restl.js (round eleven, item 4) - the packed resonator's loss (calcAbsorb, the page's own packed-can model, the filter the
// sound applies) for the size each pipe gets (qResDims), against the 4 x 14 in (102 x 356 mm) on a 3 in (76.2 mm) pipe; gas at
// 400 C, no flow; 20 % open 3 mm holes, 1.2 mm wall, 100 kg/m3 (the resonator's own core and packing).
//   node tools/sound/r11/restl.js > tools/sound/r11/results/restl.json
const { chromium } = require('playwright'), path = require('path');
(async () => { const b = await chromium.launch(), pg = await (await b.newContext()).newPage();
  await pg.goto('file://' + path.join(__dirname, '..', '..', '..', 'web', 'index.html') + '#quick'); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => { const L = window.__legal, X = window.__wsnd, F = [125, 250, 500, 1000, 2000];
    return [44.5, 50.8, 57.2, 60.2, 63.5, 69.9, 76.2, 88.9, 101.6].map(d => { const R = L.qResDims(d), ab = X.calcAbsorb({ dpipe: d, dsh: R.D, len: R.L, dh: R.dh, tw: R.tw, rho: R.rho, sigma: R.por, tC: 400, M: 0 }), ab0 = X.calcAbsorb({ dpipe: d, dsh: R.D, len: R.L, dh: R.dh, tw: R.tw, rho: 0, sigma: R.por, tC: 400, M: 0 });
      return { pipe_mm: d, shell_mm: +R.D.toFixed(1), body_mm: +R.L.toFixed(1), basis: R.basis, part: R.part ? R.part.brand + ' ' + R.part.pn : null, f: F, tl: F.map(f => +ab.tl(f).toFixed(1)), packing_dB: F.map(f => +(ab.tl(f) - ab0.tl(f)).toFixed(1)) }; }); });
  console.log(JSON.stringify(r, null, 1)); await b.close(); })();
