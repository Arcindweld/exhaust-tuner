// dsens.js (round thirteen, item 1, the loose end): the stock-like V8 system's spec with the three-pass case's shell at
// 201.27 mm (legalnoise_ui: sqrt(4 w h / pi) for 9 x 7 in) and 201.3 mm (round twelve's grid study, rounded): every key that
// differs, and the pipes the solver builds from each (cell counts of every line piece).  node tools/sound/r13/dsens.js
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html')); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); X.SND_Q.cat = 'auto'; X.SND_Q.valve = 'none'; const IN = 25.4, w = 9 * IN, h = 7 * IN;
    const flat = (o, p, acc) => { if (o && typeof o === 'object') { for (const k of Object.keys(o)) flat(o[k], p + '.' + k, acc); } else acc[p] = o; return acc; };
    const mk = D => { const SYS = { on: true, d: 63.5, muf: 1, mufKind: 'chamber', mufDims: { D, L: 30 * IN, la: 0, lb: 0, rev: true, w, h, type: 'turbo' }, cat2: true, res: { D: 4 * IN, L: 14 * IN, por: 0.2, dh: 3, tw: 1.2, rho: 100 }, fix: 'none' };
      return X.wsndSpec(X.simInp(), { sys: Object.assign({}, X.state().WAM_UI.line, SYS), whole: true }).spec; };
    const a = mk(Math.sqrt(4 * w * h / Math.PI)), c = mk(201.3), A = flat(a, '', {}), C = flat(c, '', {}), diff = [];
    new Set(Object.keys(A).concat(Object.keys(C))).forEach(k => { if (A[k] !== C[k]) diff.push([k, A[k], C[k]]); });
    return { nDiff: diff.length, diff, col0: c.opt.collectors[0] }; });
  console.log(JSON.stringify(R, null, 1)); await b.close(); })();
