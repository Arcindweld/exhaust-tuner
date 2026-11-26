// street12.js (round twelve, item 2) - the target search's street score against the street panel's, on the default V8:
//   A. the panel's own check (legalRun) and the search's design now on its street run (tgtStreetJob through the workers), the
//      same build on the same grid: the two readings, the search's by the old formula (the run's first 24 half orders, spl24)
//      and by the shared one (legalReading)
//   B. target_ui's small space (two families, two mufflers, 40 mm cells) with the street box on: for every searchable named
//      target, the ranking of the designs scored with the old street figure and with the shared one
//   PAGE=<abs page> node tools/sound/r12/street12.js > tools/sound/r12/results/street12.json
const { chromium } = require('playwright'), path = require('path');
const PAGE = path.resolve(process.env.PAGE || path.join(__dirname, '..', '..', '..', 'web', 'index.html')), DX = +(process.env.DX || 0.04);
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(), out = { page: PAGE, dx: DX };
  pg.on('pageerror', e => console.error('page error: ' + e.message));
  await pg.goto('file://' + PAGE + '#sound'); await pg.waitForTimeout(2500);
  const t0 = Date.now();
  out.panel = await pg.evaluate(dx => new Promise(res => { const Lg = window.__legal, W = window.__wsnd; W.WSND.dx = dx; Lg.LEGAL.res = null; Lg.run();
    const k = setInterval(() => { const L = Lg.LEGAL; if (L.busy) return; clearInterval(k); const r = L.res && L.res.run; if (!r) return res({ err: L.msg && L.msg.t });
      const C = Lg.ctx(), lv = Lg.level(Lg.spl(r), r.rpm, C.h), l24 = Lg.level(r.spl24, r.rpm, C.h); res({ rpm: r.rpm, dx: r.dx, la: lv.la, la24: l24.la, n: Lg.spl(r).length }); }, 500); }), DX);
  out.panel.s = (Date.now() - t0) / 1000;
  // the search: target_ui's small space, a named target, the street box on
  const t1 = Date.now();
  out.search = await pg.evaluate(() => new Promise(res => { const T = window.__tgt, X = window.__wsnd; X.simInpRefresh(); const q = X.simInp();
    T.TGT.opt.street = true; T.TGT.target = T.tgtConstrain(T.tgtFromNamed('muscle_crossplane', T.TGT.opt.mx, q.cyl / 2));
    T.TGT.lim = { fams: ['cur/none', 'cur/x'], muf: ['cur', 'none'], res: ['none'], cone: false, tail: 1, pipes: 1 }; T.TGT.opt.n = 6; T.TGT.opt.refine = false; T.TGT.opt.depth = 'quick';
    T.tgtSearch(); const k = setInterval(() => { if (T.TGT.busy) return; clearInterval(k); const R = T.TGT.res, Lg = window.__legal, C = Lg.ctx();
      const one = c => { const st = c.runs && c.runs.street; if (!st) return null; const o24 = Lg.level(st.spl24, st.rpm, C.h).la; return { id: c.id, fam: c.fam, words: c.words, rpm: st.rpm, dx: st._dx, street: c.card && c.card.street ? c.card.street.la : null, old24: o24, nOrd: Lg.spl(st).length }; };
      res({ cur: one(R.cur), list: R.list.map(one), msg: T.TGT.msg && T.TGT.msg.t }); }, 500); }));
  out.search.s = (Date.now() - t1) / 1000;
  // B: every searchable named target on the cached runs, scored with the old and the shared street figure
  out.named = await pg.evaluate(async () => { const T = window.__tgt, X = window.__wsnd, Lg = window.__legal, C = Lg.ctx(), q = X.simInp(), rows = [];
    const names = T.TGT_NAMED_SRC.targets.map(t => t.name || t.id).filter(n => { const t = T.tgtNamedGet(n); return t && T.tgtNamedCan(t).ok; });
    for (const nm of names) { T.TGT.target = T.tgtConstrain(T.tgtFromNamed(nm, T.TGT.opt.mx, q.cyl / 2)); if (!T.TGT.target) continue;
      T.tgtSearch(); await new Promise(r => { const k = setInterval(() => { if (!T.TGT.busy) { clearInterval(k); r(); } }, 200); });
      const R = T.TGT.res, lim = T.TGT.target.q.street.limit, all = R.list.slice();
      const newer = all.map(c => ({ id: c.id, tot: T.tgtScore(c.card, T.TGT.target, T.TGT.w).total, la: c.card.street && c.card.street.la }));
      const older = all.map(c => { const st = c.runs.street, L = Lg.level(st.spl24, st.rpm, C.h), v = Lg.verdict(L.la, lim, Lg.LEGAL.unc); const card = Object.assign({}, c.card, { street: Object.assign({}, c.card.street, { la: L.la, lc: L.lc, word: v.word, lo: v.lo, hi: v.hi }) });
        return { id: c.id, tot: T.tgtScore(card, T.TGT.target, T.TGT.w).total, la: L.la }; });
      const ord = a => a.slice().sort((x, y) => x.tot - y.tot).map(z => z.id);
      rows.push({ name: nm, newRank: ord(newer), oldRank: ord(older), same: JSON.stringify(ord(newer)) === JSON.stringify(ord(older)), newer, older, cached: R.t && R.t.all }); }
    return rows; });
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
