// loose2.js (round thirteen, item 1, the loose end): does calling wsndAutoSys(q) (grid12.js does, before building its spec)
// change the stock-like system's spec? The spec flattened before and after, each differing key printed.
//   node tools/sound/r13/loose2.js > tools/sound/r13/results/loose2.json
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#quick'); await pg.waitForTimeout(1500);
  const IN = 25.4, w = 9 * IN, h = 7 * IN, SYS = { on: true, d: 63.5, muf: 1, mufKind: 'chamber', mufDims: { D: 201.3, L: 762, la: 0, lb: 0, rev: true, w, h, type: 'turbo' }, cat2: true, res: { D: 101.6, L: 355.6, por: 0.2, dh: 3, tw: 1.2, rho: 100 }, fix: 'none' };
  const R = await pg.evaluate(SYS => { const X = window.__wsnd; X.simInpRefresh(); X.SND_Q.cat = 'auto'; X.SND_Q.valve = 'none';
    const flat = (o, p, acc) => { if (o && typeof o === 'object') { for (const k of Object.keys(o)) flat(o[k], p + '.' + k, acc); } else acc[p] = o; return acc; };
    const mk = () => { const q = X.simInp(), W0 = Object.assign(JSON.parse(JSON.stringify(X.state().WAM_UI.line)), JSON.parse(JSON.stringify(SYS))); return { W0, s: X.wsndSpec(q, { sys: W0, whole: true }).spec }; };
    const a = mk(); const lineBefore = JSON.stringify(X.state().WAM_UI.line); X.wsndAutoSys(X.simInp()); const lineAfter = JSON.stringify(X.state().WAM_UI.line); const c = mk();
    const A = flat(a.s, '', {}), C = flat(c.s, '', {}), diff = []; new Set(Object.keys(A).concat(Object.keys(C))).forEach(k => { if (A[k] !== C[k]) diff.push([k, A[k], C[k]]); });
    const WA = flat(a.W0, '', {}), WC = flat(c.W0, '', {}), wd = []; new Set(Object.keys(WA).concat(Object.keys(WC))).forEach(k => { if (WA[k] !== WC[k]) wd.push([k, WA[k], WC[k]]); });
    return { lineChanged: lineBefore !== lineAfter, lineBefore: JSON.parse(lineBefore), lineAfter: JSON.parse(lineAfter), nDiff: diff.length, diff: diff.slice(0, 80), W0diff: wd }; }, SYS);
  console.log(JSON.stringify(R, null, 1)); await b.close(); })();
