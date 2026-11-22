// glasspack.js (round 4, Task B2) - the packing's extra loss (packed less bare can, calcAbsorb: Sullivan and Crocker's coupled
// ducts, the page's fibre fit, which gives Owens Corning's measured 4,896 / 17,378 Pa s/m^2 at 100 / 200 kg/m^3 within 1-4 %,
// I.-J. Lee, PhD thesis, The Ohio State University, Table 5.1) for the case round three modelled and for real glasspacks
//   node tools/sound/round4/glasspack.js
const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const pg = await b.newPage(); await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html')); await pg.waitForTimeout(800);
  const r = await pg.evaluate(() => { const A = window.__calcAbsorb, F = [250, 500, 1000, 2000, 4000], out = [];
    const cases = [['round three: the Mustang case as a packed can', 60.2, 179, 330], ['Thrush 24214 glasspack (4 in case, 23 in body, 2.5 in core)', 63.5, 101.6, 584], ['MagnaFlow 18129 round glasspack (4 in case, 18 in body, 3 in core)', 76.2, 101.6, 457]];
    const st = [['100 kg/m3, new', 100], ['200 kg/m3, tightly packed', 200], ['50 kg/m3, burned out', 50]];
    for (const [n, dp, ds, L] of cases) for (const [sn, rho] of st) { const base = { dpipe: dp, dsh: ds, len: L, dh: 3.0, tw: 1.2, sigma: 0.10, tC: 550, M: 0.15, Rk: 1.72 };
      const pk = A(Object.assign({}, base, { rho })), bare = A(Object.assign({}, base, { rho: 0 }));
      out.push({ case: n, state: sn, R: Math.round(pk.R), extra: F.map(f => +(pk.tl(f) - bare.tl(f)).toFixed(1)), packed: F.map(f => +pk.tl(f).toFixed(1)), bare: F.map(f => +bare.tl(f).toFixed(1)) }); }
    return out; });
  console.log(JSON.stringify(r, null, 0)); await b.close(); })();
