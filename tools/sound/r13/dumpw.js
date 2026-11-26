// dumpw.js (round thirteen, item 1): print the line object (wsndAutoSys(q).W) the Sound tab plays for the default page and the
// summary of its solver spec, so the isolation runs can be built element by element.  node tools/sound/r13/dumpw.js
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#quick'); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), sp = X.wsndSpec(q, { sys: A.W, whole: true }), s = sp.spec;
    const sum = c => c && { segs: c.segs.map(g => [+g.L.toFixed(3), +(g.d0 * 1000).toFixed(1), +(g.d1 * 1000).toFixed(1)]), perfs: c.perfs, sinks: c.sinks, branches: c.branches, pieces: c.pieces };
    return { W: A.W, what: A.mufWhat, opt: Object.keys(s.opt), collectors: (s.opt.collectors || []).map(sum), merge: s.opt.merge && { pos: s.opt.merge.pos, segs: s.opt.merge.segs.map(g => [+g.L.toFixed(3), +(g.d0 * 1000).toFixed(1), +(g.d1 * 1000).toFixed(1)]), perfs: s.opt.merge.perfs, sinks: s.opt.merge.sinks, branches: s.opt.merge.branches, pieces: s.opt.merge.pieces }, pack: sp.pack, notes: sp.notes, e: { cyl: s.e.cyl, bore: s.e.bore, gas: s.e.gas }, exhaustSegs: s.exhaust.segs.length, optLim: s.opt.limiter, endRad: s.opt.endRad, wallLoss: s.opt.wallLoss }; });
  console.log(JSON.stringify(R, null, 1)); await b.close(); })();
