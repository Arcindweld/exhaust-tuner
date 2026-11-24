// Sound tab, "Design to a target sound" (round eight, item 1): the round trip of target_ui on the twin. The 660 twin
// preset, a tiny space (its own pipe with its own can and with none, the 40 mm grid), searched whole; one of its designs
// played at the search's listener (TGT_EAR: 6 ft, free field) and read back as the target must be found again first and
// within one step of itself. Split from target_ui to keep each test under ten minutes.
//   node tests/targettwin_ui.js   (from web/)
const { chromium } = require('playwright');
const { settle } = require('./settle');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); const fails = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
  await pg.goto('file://' + process.cwd() + '/index.html#quick'); await pg.waitForTimeout(1200);
  const t0 = Date.now(), TW_WORDS = { w: '' };
  const roundTrip = fam => pg.evaluate(async fam => { const T = window.__tgt, R = T.TGT.res, A = R.list.find(c => c.fam === fam), W = window.__wsnd, X = R.X; if (!A) return { none: true };
    const sv = W.SND_L.path; W.SND_L.path = false; let x; try { x = T.tgtClip(A); } finally { W.SND_L.path = sv; } let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v));
    const f = new File([W.wavPcm16(Float32Array.from(x, v => 0.9 * v / pk), 48000)], 'A.wav', { type: 'audio/wav' }); T.TGT.opt.refCyl = X.cyl; T.TGT.opt.refIdle = X.idle; T.TGT.opt.refTop = X.top; await T.tgtLoad(f);
    const self = T.tgtScore(A.card, T.TGT.target, T.TGT.w).total, n0 = T.TGT.cache.size, k0 = new Set(T.TGT.cache.keys()); T.tgtSearch(); await new Promise(r => { const k = setInterval(() => { if (!T.TGT.busy) { clearInterval(k); r(); } }, 200); });
    const L = T.TGT.res.list, i = L.findIndex(c => c.id === A.id); // (the new target can rank a design into the final stage that the first search's final stage left out: its idle full run is
    // then new; every screen run must come from the cache)
    const nk = [...T.TGT.cache.keys()].filter(k => !k0.has(k)), screenNew = nk.filter(k => { const K = JSON.parse(k); return !(K[1] === T.TGT.res.X.idle && K[2] === 'fixed' && K[K.length - 1] !== 'short' && k0.has(JSON.stringify(K.concat(['short'])))); }).length;
    return { i, self, best: L[0].score.total, n: L.length, newRuns: nk.length, screenNew, src: T.TGT.target.src }; }, fam);
  // (round eight) the same round trip on the twin (the 660 twin preset): a tiny space (its own pipe with its own can and
  // with none), searched whole, one of its designs played and read back must be found first within one step of itself
  { const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await settle(pg); };
    await pg.evaluate(() => { location.hash = 'quick'; }); await settle(pg);
    await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', await pg.evaluate(() => [...document.getElementById('v-make').options].find(o => /^Aprilia$/.test(o.value)).value));
    await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /2021–24 Aprilia RS 660/.test(o.text)).value));
    await pg.evaluate(() => { location.hash = 'sound'; }); await settle(pg);
    await pg.evaluate(() => { const T = window.__tgt; T.TGT.target = T.tgtFromDesc(Object.assign({}, T.TGT.desc, T.TGT_PRESETS.race, { preset: 'race' })); window.__wsnd.WSND.dx = 0.04;
      T.TGT.lim = { fams: ['cur/none'], muf: ['cur', 'none'], res: ['none'], cone: false, tail: 1, pipes: 1 }; T.TGT.opt.n = 6; T.TGT.opt.refine = false; T.tgtSearch(); });
    await pg.waitForFunction(() => !window.__tgt.TGT.busy, null, { timeout: 600000, polling: 500 }); await settle(pg);
    const TW = await pg.evaluate(() => ({ cyl: window.__tgt.TGT.res.X.cyl, n: window.__tgt.TGT.res.list.length, stage: window.__tgt.TGT.res.stage, words: document.getElementById('tgt-engine') ? document.getElementById('tgt-engine').innerText : '' }));
    TW_WORDS.w = TW.words;
    const RT = TW.stage === 'done' ? await roundTrip('cur/none') : { none: true };
    ok(TW.cyl === 2 && !RT.none && RT.src === 'rec' && RT.i === 0 && RT.self <= 1.0, 'a round trip on the twin (' + TW.cyl + ' cylinders, ' + TW.n + ' designs on full runs): its design played and read back is found again first, #' + (RT.i + 1) + ', ' + (RT.self == null ? '?' : RT.self.toFixed(2)) + ' steps from itself (at most 1; the best ' + (RT.best == null ? '?' : RT.best.toFixed(2)) + ')'); }

  ok(!/\bbanks?\b|true duals/i.test(TW_WORDS.w), 'the engine panel speaks of the twin, not of a V8’s banks or true duals (“' + TW_WORDS.w.slice(-160).replace(/\n/g, ' ') + '”)');
  ok(!errs.length, 'no page errors ' + errs.join('; '));
  console.log('   ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  await b.close(); console.log(fails.length ? 'targettwin_ui: ' + fails.length + ' FAIL' : 'targettwin_ui: all pass'); process.exit(fails.length ? 1 : 0);
})();
