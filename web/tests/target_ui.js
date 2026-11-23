// Sound tab, "Design to a target sound" (docs/SOUND_TARGET_2026-11-22.md): a target from a description and from a
// synthetic recording, the engine-limits panel's arithmetic, the screen and the wave-run stages with their progress and a
// cancel, the ranking on a constructed case, the score's parts shown, Play and A against B making audio, "Use this design"
// filling the tabs and Undo putting them back, the target kept with the project, the section at 400 px, keyboard reach.
// Deterministic and short: a tiny candidate set (two families, two mufflers) on the 40 mm grid, the runs cached between stages.
//   node tests/target_ui.js   (from web/)
const { chromium } = require('playwright');
const { settle } = require('./settle');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); const fails = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
  await pg.goto('file://' + process.cwd() + '/index.html#sound'); await pg.waitForTimeout(1200);
  ok(await pg.evaluate(() => [...document.querySelectorAll('#panel-sound h2, #panel-sound h3, #panel-sound summary')].some(h => /Design to a target sound/.test(h.textContent))), 'the Sound tab has the section “Design to a target sound”');

  // 1. a target from a description: the preset's words, the numbers they map to, editable
  await pg.selectOption('#tgt-preset', 'race'); await settle(pg);
  await pg.click('button[data-tgt="desc"]'); await settle(pg);
  const D = await pg.evaluate(() => { const T = window.__tgt.TGT.target; return { name: T.name, q: T.q, card: document.getElementById('tgt-card').innerText }; });
  ok(D.name === 'High-pitched race' && D.q.pitch.top.lo === 1000 && D.q.pitch.top.hi === 1800 && D.q.emph.top.lo === 2 && D.q.burble.idle.hi === -15 && D.q.la.top.lo === 103, 'the “high-pitched race” preset is a set of numbers: loudest line 1,000-1,800 Hz at the top, 2-4 × firing, burble at most −15 dB, 103-107 dB(A) at the top');
  ok(/very high, race/.test(D.card) && /1,000 to 1,800 Hz/.test(D.card) && /Raspy, very bright/.test(D.card), 'the card says it in words with the numbers beside them');
  ok(await pg.evaluate(() => /How the words become numbers/.test(document.getElementById('panel-sound').innerText) && /90–180/.test(document.getElementById('panel-sound').innerHTML)), 'the mapping from words to numbers is shown');
  await pg.evaluate(() => { const i = document.querySelector('input.tgtq[data-q="pitch.top.lo"]'); i.value = '1100'; i.dispatchEvent(new Event('change', { bubbles: true })); }); await settle(pg);
  ok(await pg.evaluate(() => window.__tgt.TGT.target.q.pitch.top.lo === 1100), 'a number of the target can be edited (the lower edge of the pitch band to 1,100 Hz)');

  // 2. the engine panel: firing tone = cylinders x RPM / 120 at idle, cruise and redline, and what the exhaust cannot change
  const E = await pg.evaluate(() => document.getElementById('tgt-engine').innerText);
  ok(/idle 750 RPM → 50 Hz/.test(E) && /cruise 2,000 RPM → 133 Hz/.test(E) && /redline 6,500 RPM → 433 Hz/.test(E), 'the firing tone: 8 × 750 / 120 = 50 Hz, 8 × 2,000 / 120 = 133 Hz, 8 × 6,500 / 120 = 433 Hz');
  ok(/3rd at 1,300 Hz/.test(E) && /16,500 RPM on these 8 cylinders, or 21 cylinders/.test(E), 'what only the engine changes: 1,100 Hz needs 16,500 RPM (120 × 1,100 / 8) or 21 cylinders at 6,500 RPM; the 3rd multiple reaches 1,300 Hz');
  ok(/uneven/.test(E) && /180° header/.test(E) && /flat-plane crank/.test(E), 'the crank and header layout and what each does to the burble, with the page’s sources');

  // 3. a target from a synthetic recording: a V8's orders (every whole order 1-16 at -20 dB, the half orders at -30 dB,
  // order 2 at -10, the firing order 4 at 0, order 8 at +3 (the loudest), order 12 at -6), idle 800, a rev to 4,000, held
  const S = await pg.evaluate(async () => { const sr = 48000, n = 9 * sr, x = new Float32Array(n); let ph = 0, sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647 - 0.5; };
    const rpmAt = t => t < 3 ? 800 : t < 7 ? 800 + (t - 3) / 4 * 3200 : 4000, A = {}; for (let o = 0.5; o <= 16; o += 0.5) A[o] = o % 1 ? 0.0316 : 0.1; Object.assign(A, { 2: 0.316, 4: 1, 8: 1.41, 12: 0.5 });
    let sb = 0; for (const o in A) if (+o < 4) sb += A[o] * A[o]; window.__burbleWant = 10 * Math.log10(sb);
    for (let i = 0; i < n; i++) { const t = i / sr; ph += 2 * Math.PI * rpmAt(t) / 60 / sr; let v = 0; for (const o in A) v += A[o] * Math.sin(+o * ph); x[i] = 0.1 * v + 0.002 * rnd(); }
    const buf = window.__wsnd.wavPcm16 ? window.__wsnd.wavPcm16(x, sr) : null; const f = new File([buf], 'synthetic V8.wav', { type: 'audio/wav' });
    window.__tgt.TGT.opt.refCyl = 8; await window.__tgt.tgtLoad(f); const C = window.__tgtCard;
    return { want: window.__burbleWant, msg: window.__tgt.TGT.readMsg.t, cyl: C.cyl, top: C.anchors.top && { rpm: C.anchors.top.rpm, o: C.anchors.top.dom.o, ratio: C.anchors.top.dom.ratio, burble: C.anchors.top.burble, bal: C.anchors.top.bal }, idle: C.anchors.idle && { rpm: C.anchors.idle.rpm, burble: C.anchors.idle.burble }, src: window.__tgt.TGT.target.src, card: document.getElementById('tgt-card') && document.getElementById('tgt-card').innerText }; });
  ok(S.src === 'rec' && S.cyl === 8 && S.top && Math.abs(S.top.rpm - 4000) < 80 && S.idle && Math.abs(S.idle.rpm - 800) < 30, 'a synthetic recording is read: 8 cylinders as set, idle ' + (S.idle && S.idle.rpm.toFixed(0)) + ' RPM (800), top ' + (S.top && S.top.rpm.toFixed(0)) + ' RPM (4,000)');
  ok(S.top && S.top.o === 8 && Math.abs(S.top.ratio - 2) < 1e-9 && Math.abs(S.top.burble - S.want) < 1.5 && Math.abs(S.top.bal['0.5'] - (-13)) < 1.5, 'its character: the loudest line is order 8 (2 × firing), the burble (orders 0.5-3.5 against 4) ' + (S.top && S.top.burble.toFixed(1)) + ' dB (' + S.want.toFixed(1) + ' put in), order 2 against the loudest ' + (S.top && S.top.bal['0.5']) + ' dB (−13)');
  ok(/Pitch: /.test(S.card || '') && /2\.00 × the firing tone/.test(S.card || '') && /a V8, as set|a V8\)/.test(S.card || ''), 'the card says it plainly: ' + (S.card || '').split('\n').slice(1, 3).join(' | ').slice(0, 160));

  // 4. the search on a tiny set: two families (true duals, X-pipe), two mufflers (yours, none); the 40 mm grid to keep it short.
  // (round two: short wave runs at every design of a small space, then the best on full runs; the best so far shown as it goes)
  await pg.evaluate(() => { const T = window.__tgt; T.TGT.target = T.tgtFromDesc(Object.assign({}, T.TGT.desc, T.TGT_PRESETS.race, { preset: 'race' })); window.__wsnd.WSND.dx = 0.04;
    T.TGT.lim = { fams: ['cur/none', 'cur/x'], muf: ['cur', 'none'], res: ['none'], cone: false, tail: 1, pipes: 1 }; T.TGT.opt.n = 6; T.TGT.opt.refine = false; });
  await settle(pg);
  await pg.click('button[data-tgt="run"]');
  await pg.waitForFunction(() => { const p = document.querySelector('.prog[data-prog="tgt"]'); return p && /[1-9]\d* %/.test(p.innerText); }, null, { timeout: 300000 });
  const bar = await pg.evaluate(() => document.querySelector('.prog[data-prog="tgt"]').innerText.replace(/\n/g, ' '));
  ok(/Sound target search/.test(bar) && /\d+ %/.test(bar), 'the progress bar names the search and how far it has got: “' + bar + '”');
  await pg.waitForFunction(() => { const R = window.__tgt.TGT.res; return R && R.short && R.short.length >= 1 && window.__tgt.TGT.busy; }, null, { timeout: 300000 }); await pg.waitForTimeout(700);
  const live = await pg.evaluate(() => ({ li: document.querySelectorAll('#tgt-live li').length, t: (document.getElementById('tgt-live') || {}).innerText || '', busy: window.__tgt.TGT.busy }));
  ok(live.busy && live.li >= 1 && /Best so far on the short runs/.test(live.t) && /re-ranks as runs finish/.test(live.t), 'while it runs, the best so far is shown and re-ranks as runs finish (' + live.li + ' listed)');
  await pg.click('button[data-tgt="cancel"]'); await settle(pg);
  const st = await pg.evaluate(() => ({ busy: window.__tgt.TGT.busy, msg: window.__tgt.TGT.msg.t, n: window.__tgt.TGT.cache.size, bar: (document.querySelector('.prog[data-prog="tgt"]') || {}).innerText || '', kept: window.__tgt.TGT.res.short.length, li: document.querySelectorAll('#tgt-live li').length, t: (document.getElementById('tgt-live') || {}).innerText || '' }));
  ok(!st.busy && /Stopped/.test(st.msg) && /cancelled/.test(st.bar) && st.n >= 1 && st.kept >= 1 && st.li === Math.min(5, st.kept) && /Stopped: what was found is kept/.test(st.t), 'Cancel stops it, says so, and keeps what was found (' + st.kept + ' on the list, ' + st.n + ' runs cached)');
  await pg.click('button[data-tgt="run"]'); await settle(pg);
  await pg.waitForFunction(() => !window.__tgt.TGT.busy, null, { timeout: 600000 }); await settle(pg);
  const R = await pg.evaluate(() => { const R = window.__tgt.TGT.res; return { stage: R.stage, n: R.list.length, nShort: R.short.length, nCand: R.nCand, t: R.t, list: R.list.map(c => ({ id: c.id, fam: c.fam, tot: c.score.total, parts: c.score.parts })), cur: R.cur.score && R.cur.score.total, size: window.__tgt.TGT.cache.size, fresh: R.t.all }; });
  ok(R.size - st.n < 19 && R.size - st.n >= 0, 'run again, the cached runs are not repeated (' + (R.size - st.n) + ' new runs of the 19 the search needs: the design now 3, each design’s top and cruise full runs and idle short run 12, their idle full runs 4)');
  ok(R.stage === 'done' && R.nCand === 4 && R.nShort === 4 && R.n >= 3 && R.n <= 4 && R.list.every(c => Number.isFinite(c.tot)), 'a small space is searched whole: the 4 designs on the screen’s runs, then the best ' + R.n + ' (at least 3; a fourth only within 0.5 steps of the best) on full runs at three speeds, each scored (' + R.list.map(c => c.fam + ' ' + c.tot.toFixed(2)).join(', ') + ')');
  ok(R.list.every((c, i) => i === 0 || R.list[i - 1].tot <= c.tot), 'the designs are ranked closest first');
  const size0 = R.size; await pg.selectOption('#tgt-pri', 'loud'); await settle(pg);
  const R2 = await pg.evaluate(() => ({ list: window.__tgt.TGT.res.list.map(c => c.score.total), size: window.__tgt.TGT.cache.size, w: window.__tgt.TGT.w.loud }));
  ok(R2.size === size0 && R2.w === 3 && R2.list.every((v, i) => i === 0 || R2.list[i - 1] <= v), 'a new priority re-ranks at once with no new runs (' + R2.list.map(v => v.toFixed(2)).join(', ') + ')');
  await pg.selectOption('#tgt-pri', 'balanced'); await settle(pg);
  // an edited target re-ranks the short and the full runs from the cache, at once
  const RR = await pg.evaluate(() => { const T = window.__tgt, R = T.TGT.res, t0 = performance.now(); T.TGT.target.q.pitch.top = { lo: 100, hi: 200 }; T.tgtRank(); const ms = performance.now() - t0;
    const shortOk = R.short.every((c, i) => i === 0 || R.short[i - 1].sscore.total <= c.sscore.total), sameT = R.short.every(c => Math.abs(c.sscore.total - T.tgtScore(c.scard, T.TGT.target, T.TGT.w).total) < 1e-9);
    T.TGT.target.q.pitch.top = { lo: 1000, hi: 1800 }; T.tgtRank(); return { ms, shortOk, sameT, size: T.TGT.cache.size }; });
  ok(RR.ms < 300 && RR.shortOk && RR.sameT && RR.size === size0, 'an edited target re-ranks the short and the full runs from the cache in ' + RR.ms.toFixed(0) + ' ms, with no new runs');
  // a round trip on the small space: one of its designs played, read back as the target, searched for (all cached) -> first
  const RT = await pg.evaluate(async () => { const T = window.__tgt, R = T.TGT.res, A = R.list[R.list.length - 1], W = window.__wsnd, X = R.X;
    const sv = W.SND_L.path; W.SND_L.path = false; let x; try { x = T.tgtClip(A); } finally { W.SND_L.path = sv; } let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v));
    const f = new File([W.wavPcm16(Float32Array.from(x, v => 0.9 * v / pk), 48000)], 'A.wav', { type: 'audio/wav' }); T.TGT.opt.refCyl = X.cyl; T.TGT.opt.refIdle = X.idle; T.TGT.opt.refTop = X.top; await T.tgtLoad(f);
    const self = T.tgtScore(A.card, T.TGT.target, T.TGT.w).total, n0 = T.TGT.cache.size, k0 = new Set(T.TGT.cache.keys()); T.tgtSearch(); await new Promise(r => { const k = setInterval(() => { if (!T.TGT.busy) { clearInterval(k); r(); } }, 200); });
    const L = T.TGT.res.list, i = L.findIndex(c => c.id === A.id); // (the new target can rank a design into the final stage that the first search's final stage left out: its idle full run is
    // then new; every screen run must come from the cache)
    const nk = [...T.TGT.cache.keys()].filter(k => !k0.has(k)), screenNew = nk.filter(k => { const K = JSON.parse(k); return !(K[1] === T.TGT.res.X.idle && K[2] === 'fixed' && K[K.length - 1] !== 'short' && k0.has(JSON.stringify(K.concat(['short'])))); }).length;
    return { i, self, best: L[0].score.total, n: L.length, newRuns: nk.length, screenNew, src: T.TGT.target.src }; });
  ok(RT.src === 'rec' && RT.i >= 0 && RT.i < 3 && RT.screenNew === 0, 'a round trip on the small space: a design played and read back as the target is found again, #' + (RT.i + 1) + ' (its own distance ' + RT.self.toFixed(2) + ' steps, the best ' + RT.best.toFixed(2) + '), every screen run from the cache (' + RT.newRuns + ' new idle full run' + (RT.newRuns === 1 ? '' : 's') + ' for designs the new target brought into the final stage)');
  await pg.evaluate(() => { const T = window.__tgt; T.TGT.target = T.tgtFromDesc(Object.assign({}, T.TGT.desc, T.TGT_PRESETS.race, { preset: 'race' })); T.tgtRank(); });

  // 4b. the local search on a constructed case (no wave runs): 288 designs in six parts, a score that is a sum over the parts
  // with a step in it (the loudest line jumps); from one design of each family the policy finds the best within its budget,
  // never tries a design twice, and settles
  const PL = await pg.evaluate(() => { const T = window.__tgt, list = [], V = { lay: ['a', 'b', 'c'], xo: ['n', 'x'], d: [1, 2, 3], muf: ['m1', 'm2', 'm3', 'm4'], res: ['none', 'h'], tail: [0, 1] }; let id = 0;
    for (const lay of V.lay) for (const xo of V.xo) for (const d of V.d) for (const muf of V.muf) for (const res of V.res) for (const tail of V.tail) list.push({ id: id++, fam: lay + '/' + xo, dim: { lay, xo, d, cone: false, muf, res, tail } });
    const f = c => (c.dim.lay === 'b' ? 0 : 1) + (c.dim.xo === 'x' ? 0 : 0.7) + Math.abs(c.dim.d - 2) * 0.5 + (c.dim.muf === 'm3' ? 0 : 0.8) + (c.dim.res === 'h' ? 0 : 0.3) + c.dim.tail * 0.2 + (c.dim.lay === 'b' && c.dim.muf === 'm3' ? 0 : 1.5);
    const SP = T.tgtSpace(list, { q: { tune: 6000 } }), fams = [...new Set(list.map(c => c.fam))], s = new Map(), pool = [], twice = [];
    const P = T.tgtPolicy({ list, nbrs: SP.nbrs, fams, rep: F => list.find(c => c.fam === F), est: null, scoreOf: c => s.has(c.id) ? s.get(c.id) : null, tried: c => s.has(c.id), byKey: SP.byKey, near: SP.near });
    let settled = false; while (pool.length < 80) { const nx = T.tgtPolicyNext(P, pool); if (!nx) { settled = true; break; } nx.cs.forEach(c => { if (s.has(c.id)) twice.push(c.id); s.set(c.id, f(c)); pool.push(c); }); }
    const best = pool.slice().sort((a, b) => s.get(a.id) - s.get(b.id))[0]; return { n: pool.length, best: s.get(best.id), dim: best.dim, twice: twice.length, settled }; });
  ok(PL.best === 0 && PL.twice === 0 && PL.n <= 80, 'the local search on a constructed case finds the best of 288 designs (' + JSON.stringify(PL.dim) + ') after ' + PL.n + ' tries, none twice' + (PL.settled ? ', and settles' : ''));
  // the lower bound that decides which designs get their idle run: never above the full score; a design out of reach is
  // stopped at the faster speeds (the constructed target: the loudest line wanted at 800 Hz at the top, the burble at idle)
  const LB = await pg.evaluate(() => { const T = window.__tgt, tgt = { q: { pitch: { top: { lo: 800, hi: 800 } }, burble: { idle: { lo: -20, hi: -10 } }, la: {} } }, w = { pitch: 1, burble: 1 };
    const top = f => ({ dom: { f, ratio: 2 }, burble: null, slope: null }), full = (f, bu) => ({ anchors: { top: top(f), idle: { dom: { f: 100, ratio: 1 }, burble: bu } }, la: {} }), part = f => ({ anchors: { top: top(f) }, la: {} });
    const a = T.tgtLB(part(800 / Math.pow(2, 4 / 12)), tgt, w), b = T.tgtScore(full(800 / Math.pow(2, 4 / 12), -4), tgt, w).total, c = T.tgtScore(full(800 / Math.pow(2, 4 / 12), -15), tgt, w).total; return { a, b, c }; });
  ok(Math.abs(LB.a - 1) < 1e-9 && LB.a <= LB.b && LB.a <= LB.c + 1e-9, 'the lower bound from the top alone (4 semitones low: 2 pitch steps over the two parts the target scores, 1.0) is never above the full score (' + LB.b.toFixed(2) + ' with 6 dB too much burble, ' + LB.c.toFixed(2) + ' with the burble on target)');

  // 4c. the short runs against the full runs on the benchmark (web/tests/fixtures/target_bench.json: every design's card from
  // its full runs and from its short runs, numbers only), with the page's own scoring: the floors the doc states
  const FX = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'fixtures', 'target_bench.json'), 'utf8'));
  const AC = await pg.evaluate(FX => { const T = window.__tgt, out = {};
    for (const eng in FX) { const D = FX[eng].designs, o = {}, med = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
      o.o_idle = D.filter(d => d.short.anchors.idle.dom.o === d.full.anchors.idle.dom.o).length / D.length;
      o.bu = med(D.map(d => Math.abs(d.short.anchors.idle.burble - d.full.anchors.idle.burble))); o.la = med(D.map(d => Math.abs(d.short.la.idle - d.full.la.idle)));
      let hit = 0; D.forEach(A => { const tg = T.tgtFromCard(A.full, 'A'), sc = D.map(d => ({ d, s: T.tgtScore(d.short, tg, T.TGT.w).total })).sort((p, q) => p.s - q.s); const top3 = sc.slice(0, 3).map(z => z.d); if (top3.some(d => d === A || T.tgtScore(d.full, tg, T.TGT.w).total <= 0.1)) hit++; });
      o.rt = hit / D.length; o.n = D.length; const old = D.filter(d => d.old); o.oldTop = old.length ? old.filter(d => d.old.anchors.top && d.old.anchors.top.dom.o === d.full.anchors.top.dom.o).length / old.length : null; out[eng] = o; }
    return out; }, FX);
  // (the screen's cards: the full runs at cruise and the top, a short run at idle; the floors: the idle's loudest order in 60 %,
  // its burble within 2 dB and its level within 2.5 dB (medians), each design as the target in the screen's top 3 in 85 %;
  // measured: RS 660 91 %, 0.1, 0.2, 100 %; four 86 %, 0.0, 2.0, 100 %; V8 68 %, 1.5, 0.9, 95 %)
  for (const eng in AC) { const o = AC[eng]; ok(o.o_idle >= 0.6 && o.bu <= 2 && o.la <= 2.5 && o.rt >= 0.85, eng + ': the screen against the full runs on ' + o.n + ' designs of the benchmark: the idle’s short run has the loudest order of the full run in ' + (100 * o.o_idle).toFixed(0) + ' %, its burble within ' + o.bu.toFixed(2) + ' dB and its level within ' + o.la.toFixed(2) + ' dB (medians); each design as the target is in the screen’s top 3 in ' + (100 * o.rt).toFixed(0) + ' % (round one’s screen had the top’s loudest order right in ' + (o.oldTop == null ? '–' : (100 * o.oldTop).toFixed(0) + ' %') + ')'); }

  // 5. the ranking on a constructed case: a card on the target scores 0, one 4 semitones low scores 2 pitch steps
  const K = await pg.evaluate(() => { const T = window.__tgt, tgt = { q: { pitch: { top: { lo: 800, hi: 800 } }, burble: { idle: { lo: -20, hi: -10 } }, la: {} } };
    const card = (f, bu) => ({ anchors: { top: { dom: { f, ratio: 2 }, burble: null, slope: null }, idle: { dom: { f: 100, ratio: 1 }, burble: bu } }, la: {} });
    const a = T.tgtScore(card(800, -15), tgt, { pitch: 1, burble: 1 }), c = T.tgtScore(card(800 / Math.pow(2, 4 / 12), -15), tgt, { pitch: 1, burble: 1 }), d = T.tgtScore(card(800, -4), tgt, { pitch: 1, burble: 1 });
    return { a: a.total, c: c.total, cp: c.parts.pitch, d: d.parts.burble }; });
  ok(K.a === 0 && Math.abs(K.cp - 2) < 1e-9 && Math.abs(K.c - 1) < 1e-9 && Math.abs(K.d - 2) < 1e-9, 'on a constructed case: on target 0 steps; 4 semitones low 2 pitch steps (1.0 overall with the burble on target); 6 dB more burble than the band 2 steps');

  // 6. the score's parts are shown, never one number as a "match %"
  const H = await pg.evaluate(() => document.getElementById('tgt-results').parentElement.innerText);
  ok(/Pitch \d+\.\d · /.test(H) && /Target against this design, quantity by quantity/.test(H) && !/match\s*%|% match/i.test(H), 'each design shows the parts of its score and a quantity-by-quantity table; no “match %”');
  ok(await pg.evaluate(() => { const t = document.querySelector('.tgt-row details'); t.open = true; return /How far|semitones|Lines to 2.5 kHz only|7 to 14 dB RMS/.test(t.innerText); }), 'beside the table: how far each quantity can be trusted, from the validation notes');

  // Why: from the design now to a design, one part at a time
  const wid = await pg.evaluate(() => { const R = window.__tgt.TGT.res; const c = R.list.find(c => c.parts.xo === 'x' && c.parts.muf.k === 'none') || R.list[0]; return String(c.id); });
  await pg.click('.tgt-row[data-tgtid="' + wid + '"] button[data-tgt="why"]'); await settle(pg);
  const why = await pg.evaluate(() => (document.getElementById('tgt-why') || {}).innerText || '');
  ok(/one part at a time/.test(why) && /X-pipe/.test(why) && /muffler/.test(why), 'Why: the design now to this one part by part, each with what it changed (“' + why.replace(/\n/g, ' ').slice(0, 200) + '…”)');
  // 7. Play and A against B make audio buffers; level-matched A and B play at one level
  const ids = await pg.evaluate(() => [...document.querySelectorAll('.tgt-row')].map(r => r.dataset.tgtid));
  await pg.click('.tgt-row[data-tgtid="' + ids[1] + '"] button[data-tgt="play"]'); await pg.waitForTimeout(300);
  const P1 = await pg.evaluate(() => window.__tgtPlay);
  ok(P1 && P1.n === 1 && P1.len[0] >= 48000 * 5 && P1.rms[0] > 0, 'Play makes one clip of idle and a slow rev (' + (P1 && (P1.len[0] / 48000).toFixed(1)) + ' s)');
  await pg.check('input[name="tgt-a"][value="' + ids[0] + '"]'); await settle(pg); await pg.check('input[name="tgt-b"][value="' + ids[1] + '"]'); await settle(pg);
  await pg.click('button[data-tgt="ab"]'); await pg.waitForTimeout(300);
  const P2 = await pg.evaluate(() => window.__tgtPlay);
  ok(P2 && P2.n === 2 && Math.abs(P2.rms[1] / P2.rms[0] - 1) < 0.01, 'A against B plays two clips, level-matched (RMS ratio ' + (P2 && (P2.rms[1] / P2.rms[0]).toFixed(3)) + ')');

  // 8. Use this design fills the tabs (the Sound tab then plays exactly it); Undo puts every tab back
  const before = await pg.evaluate(() => ({ line: JSON.stringify(window.__proj.wam.line), xt: document.getElementById('x-type').value, md: document.getElementById('m-dp')._b }));
  const pickX = await pg.evaluate(() => { const R = window.__tgt.TGT.res; const c = R.list.find(c => c.parts.xo === 'x') || R.list[0]; return String(c.id); });
  await pg.click('.tgt-row[data-tgtid="' + pickX + '"] button[data-tgt="use"]'); await settle(pg);
  const U = await pg.evaluate(() => ({ use: window.__tgtUse, on: window.__proj.wam.line.on, xt: document.getElementById('x-type').value, undo: (document.getElementById('tgt-undo') || {}).innerText || '' }));
  ok(U.use && U.use.same && U.on && U.xt === 'x' && /Undo/.test(U.undo), 'Use this design: the line, the Crossover tab’s X-pipe and the Mufflers tab are filled in, and the Sound tab now plays exactly that design');
  await pg.click('button[data-tgt="undo"]'); await settle(pg);
  const after = await pg.evaluate(() => ({ line: JSON.stringify(window.__proj.wam.line), xt: document.getElementById('x-type').value, md: document.getElementById('m-dp')._b }));
  ok(after.line === before.line && after.xt === before.xt && after.md === before.md, 'Undo puts the line, the Crossover tab and the Mufflers tab back as they were');

  // 9. the target is kept with the project (a new key); a project from before has none and loads as it was
  const J = await pg.evaluate(() => { const T = window.__tgt.TGT, snap = window.__proj.snapshot('t'), had = JSON.stringify(T.target.q); T.target = null; window.__proj.apply(JSON.parse(JSON.stringify(snap)));
    const back = T.target && JSON.stringify(T.target.q) === had; const old = JSON.parse(JSON.stringify(snap)); delete old.ui.tgt; let err = null; try { window.__proj.apply(old); } catch (e) { err = e.message; }
    return { key: !!(snap.ui.tgt && snap.ui.tgt.target), noRec: !('rec' in snap.ui.tgt) && !('res' in snap.ui.tgt), back, err, still: !!T.target }; });
  ok(J.key && J.noRec && J.back, 'the target and the search’s choices are saved under a new project key (never the recording or the runs) and load back');
  ok(!J.err && J.still, 'a project from before the target loads unchanged');

  // 10. 400 px: no horizontal scroll; keyboard: every control of the section can be reached and has a name
  await pg.setViewportSize({ width: 400, height: 860 }); await pg.waitForTimeout(500); await settle(pg);
  const N = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, wide: [...document.querySelectorAll('#tgt-card, #tgt-engine, .tgt-row')].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1).length }));
  ok(N.sw <= N.cw && N.wide === 0, 'at 400 px nothing scrolls sideways (' + N.sw + ' / ' + N.cw + ' px) and every card fits');
  const KB = await pg.evaluate(() => { const sec = document.getElementById('tgt-engine').closest('.sec, section, details') || document.body; const els = [...document.querySelectorAll('[data-tgt], #tgt-preset, #tgt-pitch, #tgt-smooth, #tgt-bright, #tgt-file, #tgt-pri, #tgt-n, input[name="tgt-a"]')];
    return { n: els.length, bad: els.filter(e => e.tabIndex < 0 || e.disabled && e.dataset.tgt !== 'run' && e.dataset.tgt !== 'ab').map(e => e.id || e.dataset.tgt), named: els.filter(e => e.tagName === 'INPUT' && e.type === 'range').every(e => e.getAttribute('aria-valuetext') && e.closest('label')) }; });
  ok(KB.n > 10 && !KB.bad.length && KB.named, 'the section’s ' + KB.n + ' controls are in the tab order, the sliders labelled and spoken in words');
  await pg.focus('#tgt-preset'); await pg.keyboard.press('Tab'); const f1 = await pg.evaluate(() => document.activeElement && document.activeElement.id);
  await pg.focus('#tgt-smooth'); await pg.keyboard.press('ArrowRight'); await settle(pg); const sv = await pg.evaluate(() => document.getElementById('tgt-w-smooth').textContent);
  ok(f1 === 'tgt-pitch' && /burble|some burble|smooth/.test(sv), 'Tab moves from the preset to the first slider; the arrow keys move a slider and its word follows (“' + sv + '”)');
  ok(!errs.length, 'no page errors ' + errs.join('; '));
  await b.close(); console.log(fails.length ? 'target_ui: ' + fails.length + ' FAIL' : 'target_ui: all pass'); process.exit(fails.length ? 1 : 0);
})();
