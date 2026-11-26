// specs13.js (round thirteen, item 1): the solver specs of the isolation cases, built by the page's own wsndSpec on the default
// V8 (the page as it opens, every cylinder, the Headers tab's two collectors): one element added at a time on a 2.5 in
// (63.5 mm) line 98.4 in (2,500 mm) long with a 19.7 in (500 mm) tailpipe (the stock-like case's line):
//   open   the open headers (no line)
//   a      headers and a plain pipe (no converter, no muffler)
//   b      a + the Cats tab's converter (SND_Q.cat 'auto', the page's default) and a second under the floor
//   c      b + the default build's chambered muffler (the 9.75 x 4 x 13 in case, generic two chambers)
//   d      c + the packed resonator (4 x 14 in, 102 x 356 mm, 20 % open, 100 kg/m3)
//   e      b + the packed resonator + the stock-like three-pass (9 x 7 x 30 in case; legalnoise_ui's system exactly)
//   e201   e with the case's shell 201.3 mm (round twelve's grid study's system)
//   dflt   the default build as the Sound tab plays it (wsndAutoSys)
//   node tools/sound/r13/specs13.js   -> tools/sound/r13/results/specs13.json
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html')); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); X.SND_Q.valve = 'none'; const q = X.simInp(), IN = 25.4, w = 9 * IN, h = 7 * IN;
    const base = { on: true, d: 63.5, L: 2500, tail: 500, muf: 0, mufKind: 'volume', mufDims: null, cat2: false, res: null, fix: 'none', cone: null };
    const cham = { mufKind: 'chamber', mufDims: { D: 178.98683125462657, L: 330.2, la: 0, lb: 0, rev: false, w: 247.65, h: 101.6, type: 'chambered', says: '' } };
    const res = { res: { D: 4 * IN, L: 14 * IN, por: 0.2, dh: 3, tw: 1.2, rho: 100 } };
    const three = D => ({ mufKind: 'chamber', mufDims: { D, L: 30 * IN, la: 0, lb: 0, rev: true, w, h, type: 'turbo' } });
    const C = { a: [{}, 'off'], b: [{ cat2: true }, 'auto'], c: [Object.assign({ cat2: true }, cham), 'auto'], d: [Object.assign({ cat2: true }, cham, res), 'auto'],
      e: [Object.assign({ cat2: true }, res, three(Math.sqrt(4 * w * h / Math.PI))), 'auto'], e201: [Object.assign({ cat2: true }, res, three(201.3)), 'auto'] };
    const out = {};
    const one = (key, parts, cat) => { const c0 = X.SND_Q.cat; X.SND_Q.cat = cat; try { const sp = X.wsndSpec(q, parts); out[key] = { spec: sp.spec, pack: sp.pack || null, what: sp.what, notes: sp.notes, cat }; } finally { X.SND_Q.cat = c0; } };
    one('open', { line: false, whole: true }, 'auto');
    for (const k of Object.keys(C)) one(k, { sys: Object.assign({}, X.state().WAM_UI.line, base, JSON.parse(JSON.stringify(C[k][0]))), whole: true }, C[k][1]);
    const A = X.wsndAutoSys(q); one('dflt', { sys: A.W, whole: true }, X.SND_Q.cat);
    return { rpm: window.__legal.ctx().T.rpm, cc: q.cc || null, specs: out }; });
  fs.writeFileSync(path.join(__dirname, 'results', 'specs13.json'), JSON.stringify(R));
  for (const k of Object.keys(R.specs)) console.log(k, '|', R.specs[k].what);
  await b.close(); })();
