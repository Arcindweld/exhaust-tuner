// roundtrip.js (sound round eight, item 1) - the target round trip of web/tests/target_ui.js on its small space (two
// families, two mufflers, 40 mm grid), with every row of the score of the played design against its own read-back:
// which measure moves, and by how much. Env: MICOFF (m, the listener off the centre line; default the page's),
// PATH (1: the listening path on while playing), FAM (comma list of families, default cur/none,cur/x).
//   node tools/sound/snd8/roundtrip.js
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', process.env.PAGE || 'index.html') + '#sound'); await pg.waitForTimeout(1500);
  const t0 = Date.now();
  await pg.evaluate(([mo, fam]) => { const T = window.__tgt; if (mo !== '') window.__wamMic.off = +mo; T.TGT.target = T.tgtFromDesc(Object.assign({}, T.TGT.desc, T.TGT_PRESETS.race, { preset: 'race' })); window.__wsnd.WSND.dx = 0.04;
    T.TGT.lim = { fams: fam.split(','), muf: ['cur', 'none'], res: ['none'], cone: false, tail: 1, pipes: 1 }; T.TGT.opt.n = 6; T.TGT.opt.refine = false; T.tgtSearch(); }, [process.env.MICOFF || '', process.env.FAM || 'cur/none,cur/x']);
  await pg.waitForFunction(() => !window.__tgt.TGT.busy && window.__tgt.TGT.res && window.__tgt.TGT.res.stage === 'done', null, { timeout: 900000, polling: 1000 });
  const out = [];
  const n = await pg.evaluate(() => window.__tgt.TGT.res.list.length);
  const VAR = JSON.parse(process.env.VARS || '[{}]');
  for (let j = 0; j < n; j++) for (const vr of VAR) {
    const RT = await pg.evaluate(async ([j, pth, vr]) => { const T = window.__tgt, R = T.TGT.res, A = R.list[j], W = window.__wsnd, X = R.X;
      const sv = Object.assign({}, W.SND_L), si = W.SND_IN.play, sf = W.SND_L.flow; W.SND_L.path = pth; const v2 = Object.assign({}, vr); if (v2.inplay) { W.SND_IN.play = v2.inplay; delete v2.inplay; } Object.assign(W.SND_L, v2); let x, cm = null; try { x = T.tgtClip(A); const MC = T.tgtModelCard({ top: A.runs.top }, X.kf, T.TGT.dx || 0.04, X.ft).anchors.top; cm = MC && ['2.5','4.0','6.0','8.0'].map(k => +(MC.lev[k] - MC.lev['4.0']).toFixed(1)); } finally { Object.assign(W.SND_L, sv); W.SND_IN.play = si; } let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v));
      const f = new File([W.wavPcm16(Float32Array.from(x, v => 0.9 * v / pk), 48000)], 'A.wav', { type: 'audio/wav' }); T.TGT.opt.refCyl = X.cyl; T.TGT.opt.refIdle = X.idle; T.TGT.opt.refTop = X.top; await T.tgtLoad(f);
      const S = T.tgtScore(A.card, T.TGT.target, T.TGT.w), all = R.list.map(c => ({ id: c.id, fam: c.fam, muf: c.muf, tot: T.tgtScore(c.card, T.TGT.target, T.TGT.w).total })).sort((p, q) => p.tot - q.tot);
      const C = window.__tgtCard, top = C.anchors.top, mt = A.card.anchors.top;
      return { vr, cm, id: A.id, fam: A.fam, muf: A.muf, self: S.total, parts: S.parts, rows: S.rows.map(r => ({ k: r.label, a: r.a, v: +(+r.v).toFixed(3), lo: r.b && +(+r.b.lo).toFixed(3), hi: r.b && +(+r.b.hi).toFixed(3), st: +r.steps.toFixed(2) })),
        rank: all.findIndex(c => c.id === A.id) + 1, best: all[0].tot, levR: top && ['2.5','4.0','6.0','8.0'].map(k => +(top.lev[k] - top.lev['4.0']).toFixed(1)), levM: mt && ['2.5','4.0','6.0','8.0'].map(k => +(mt.lev[k] - mt.lev['4.0']).toFixed(1)), rec: top && { rpm: top.rpm, f: top.dom.f, o: top.dom.o, ratio: top.dom.ratio }, model: mt && { rpm: mt.rpm, f: mt.dom.f, o: mt.dom.o, ratio: mt.dom.ratio } }; }, [j, process.env.PATH_ON === '1', vr]);
    out.push(RT); console.log(JSON.stringify(RT));
  }
  console.log('secs', ((Date.now() - t0) / 1000).toFixed(0), 'mic', await pg.evaluate(() => JSON.stringify(window.__wamMic)));
  require('fs').writeFileSync(path.join(__dirname, 'results', 'roundtrip' + (process.env.TAG || '') + '.json'), JSON.stringify(out, null, 1));
  await b.close();
})();
