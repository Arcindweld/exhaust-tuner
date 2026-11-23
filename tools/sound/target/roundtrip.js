// Round trips for the round-two search (docs/SOUND_TARGET_2026-11-22.md, "Round two"): design A (one of the search's own
// candidates) run on the full wave model, played as idle and a slow rev (no listening path), read back as the target with its
// cylinders, idle and top RPM given, and the search run from the design now with the default budget (or DEPTH).
//   node ../tools/sound/target/roundtrip.js ENGINE CASE OUTDIR [DEPTH]    (from web/; ENGINE v8 | four | rs; CASE 1-5 or all)
// Writes OUTDIR/rt2_ENGINE_CASE.json (A, its read-back, its own distance, the search's top designs, where A is, the time).
// Success: A, or a design whose full-run card is within A's own read-back distance of the target (+0.05 steps: acoustically
// equivalent), in the top 3 of the search's full-run results. Not a test.
const L = require('./lib.js'); const fs = require('fs'); const path = require('path');
const [, , ENG, CASE, OUT, DEPTH] = process.argv;
const V = { v8: ['car', /2010–15 Chevrolet Camaro SS manual \(LS3\)/, 180, 8], four: ['car', /2006–11 Honda Civic Si \(K20Z3\)/, 150, 4], rs: ['bike', /Aprilia RS 660/, 80, 2] }[ENG];
// the five A's of each engine, across the space (dimensions as tgtDims gives them; the nearest existing design is taken)
const AS = {
  v8: [{ lay: 'alt-direct', xo: 'none', muf: 'ch2', res: 'none', cone: false, d: 'mid', tail: 0, what: '180-degree headers, true duals, two-chamber' },
    { lay: 'cur', xo: 'x', muf: 'pk', res: 'none', cone: true, d: 'small', tail: 0, what: 'X-pipe, megaphone into a smaller pipe, glasspack' },
    { lay: 'cur', xo: 'h', muf: 'cur', res: 'helm@0.67', cone: false, d: 'mid', tail: 0, what: 'H-pipe, Helmholtz resonator, the muffler now' },
    { lay: 'cur', xo: 'y', muf: 'ch3', res: 'none', cone: false, d: 'big', tail: 1, what: 'single exit (Y into one pipe), three-chamber, longer tail' },
    { lay: 'cur~short', xo: 'none', muf: 'none', res: 'jpipe@0.33', cone: false, d: 'mid', tail: 0, what: 'shorter primaries, true duals, no muffler, J-pipe' }],
  four: [{ lay: 'cur', xo: 'none', muf: 'pk', res: 'none', cone: false, d: 'mid', tail: 0, what: 'the header now, glasspack (round one A)' },
    { lay: 'all-direct', xo: 'none', muf: 'ch2', res: 'helm@0.33', cone: false, d: 'mid', tail: 0, what: '4-into-1, two-chamber, Helmholtz resonator' },
    { lay: 'cur', xo: 'none', muf: 'none', res: 'none', cone: true, d: 'small', tail: 0, what: 'cone into a smaller pipe, no muffler' },
    { lay: 'cur', xo: 'none', muf: 'tp', res: 'jpipe@0.33', cone: false, d: 'big', tail: 1, what: 'three-pass, J-pipe, bigger pipe, longer tail' },
    { lay: 'all-direct', xo: 'none', muf: 'ch3', res: 'helm@0.67', cone: true, d: 'mid', tail: 0, what: '4-into-1, three-chamber, resonator, cone' }],
  rs: [{ lay: 'cur', xo: 'none', muf: 'ch2', res: 'none', cone: false, d: 'mid', tail: 0, what: 'the header now, two-chamber (round one A)' },
    { lay: 'cur~short', xo: 'none', muf: 'pk', res: 'none', cone: false, d: 'mid', tail: 0, what: 'shorter primaries, straight-through' },
    { lay: 'cur~long', xo: 'none', muf: 'none', res: 'helm@0.67', cone: false, d: 'mid', tail: 1, what: 'longer primaries, no muffler, resonator' },
    { lay: 'cur', xo: 'none', muf: 'ch2', res: 'none', cone: true, d: 'small', tail: 0, what: 'cone into a smaller pipe, two-chamber' },
    { lay: 'cur', xo: 'none', muf: 'pk', res: 'jpipe@0.33', cone: false, d: 'big', tail: 1, what: 'bigger pipe, straight-through, J-pipe' }] }[ENG];
(async () => {
  const cases = CASE === 'all' ? [1, 2, 3, 4, 5] : [+CASE];
  for (const ci of cases) {
    const out = { eng: ENG, case: ci, want: AS[ci - 1], depth: DEPTH || 'normal' }, t0 = Date.now(), f = path.join(OUT, 'rt2_' + ENG + '_' + ci + (process.env.BUDGET ? '_b' + process.env.BUDGET : '') + (DEPTH ? '_' + DEPTH : '') + '.json');
    if (fs.existsSync(f)) { console.log('have', f); continue; }
    const { b, pg } = await L.open(); await L.vehicle(pg, V[0], V[1], V[2]);
    // A: the nearest candidate to the wanted parts
    out.A = await pg.evaluate(w => { const T = window.__tgt, X = T.tgtCtx(), C = T.tgtCandidates(X), ds = [...new Set(C.list.map(c => +c.W.d.toFixed(1)))].sort((a, b) => a - b);
      const want = Object.assign({}, w, { d: w.d === 'small' ? ds[0] : w.d === 'big' ? ds[ds.length - 1] : ds[Math.floor(ds.length / 2)] }); delete want.what;
      let best = null, bd = 1e9; C.list.forEach(c => { const d = window.__tgt.tgtDims(c, X); let n = 0; for (const k in want) if (JSON.stringify(d[k]) !== JSON.stringify(want[k])) n++; if (n < bd) { bd = n; best = c; } });
      window.__A = { c: best, X, lays: C.lays }; return { id: best.id, off: bd, dim: T.tgtDims(best, X), words: T.tgtWords(best, C.lays), n: C.list.length }; }, AS[ci - 1]);
    console.log(ENG + ' case ' + ci + ': A = ' + out.A.words.join('; ') + (out.A.off ? ' (' + out.A.off + ' parts differ from the wish)' : ''));
    // A's full runs (as the search runs them: the design now's no-load idle sets the idle's manifold pressure; chained speeds)
    await pg.evaluate(() => new Promise(res => { const T = window.__tgt, { c, X, lays } = window.__A, cur = T.tgtCandidates(X).cur; cur.S = T.tgtSpec(cur, lays); c.S = T.tgtSpec(c, lays);
      const j0 = { c: cur, a: 'idle', a0: 'idle0', rpm: X.idle, load: 'none', pFix: null, dx: 0.02, key: 'rt-cur-idle' };
      T.tgtRunG([j0], X, (j, e) => { cur.runs = { idle: e }; }, () => { const p = cur.runs.idle.pMap; c.runs = {}; T.tgtRunG(T.tgtJobsFor(c, X, lays, ['idle', 'cruise', 'top'], p, 0.02), X, (j, e) => { c.runs[j.a] = e; }, () => { T.TGT.res = { list: [c], cur: c, lays, X, screen: [], nCand: 1, nFam: 1, t: {}, stage: 'run' }; res(); }, T.TGT.tok); }, T.TGT.tok); }));
    const b64 = await pg.evaluate(() => { const T = window.__tgt, W = window.__wsnd, c = window.__A.c; const sv = W.SND_L.path; W.SND_L.path = false; let x; try { x = T.tgtClip(c); } finally { W.SND_L.path = sv; }
      let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); const y = Float32Array.from(x, v => 0.9 * v / pk); const u = new Uint8Array(W.wavPcm16(y, 48000)); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); });
    out.back = await pg.evaluate(async ([b64, cyl]) => { const T = window.__tgt, { c, X } = window.__A; const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      T.TGT.opt.refCyl = cyl; T.TGT.opt.refIdle = X.idle; T.TGT.opt.refTop = X.top; await T.tgtLoad(new File([u], 'design A.wav', { type: 'audio/wav' }));
      const Cm = T.tgtModelCard(c.runs, X.kf, 0.02, X.ft), sc = T.tgtScore(Cm, T.TGT.target, T.TGT.w); window.__Aself = sc.total;
      return { self: sc.total, parts: sc.parts, q: T.TGT.target.q, msg: T.TGT.readMsg && T.TGT.readMsg.t, readAnch: Object.keys(window.__tgtCard.anchors), readTop: window.__tgtCard.anchors.top && { rpm: window.__tgtCard.anchors.top.rpm, o: window.__tgtCard.anchors.top.dom.o }, model: { top: Cm.anchors.top && { o: Cm.anchors.top.dom.o, f: Cm.anchors.top.dom.f, slope: Cm.anchors.top.slope, hf: Cm.anchors.top.hf }, idleBurble: Cm.anchors.idle && Cm.anchors.idle.burble } }; }, [b64, V[3]]);
    console.log('  read back: A against its own target ' + out.back.self.toFixed(2) + ' steps; anchors read ' + out.back.readAnch.join(', ') + '; ' + (out.back.msg || '').slice(0, 200));
    if (!out.back.q.pitch || !out.back.q.pitch.top) { out.invalid = 'the read-back target has no top-of-the-revs figures'; console.log('  INVALID: ' + out.invalid); }
    // the search, from the design now, nothing cached (A's runs are not reused)
    await pg.evaluate(d => { const T = window.__tgt.TGT; T.cache.clear(); T.res = null; T.lim = d.b ? { budget: d.b } : null; T.opt.depth = d.d; T.opt.n = 6; T.opt.refine = true; }, { d: DEPTH || 'normal', b: +process.env.BUDGET || 0 });
    const ts = Date.now(); await pg.evaluate(() => window.__tgt.tgtSearch()); let last = '';
    for (;;) { await pg.waitForTimeout(5000); const s = await pg.evaluate(() => ({ busy: window.__tgt.TGT.busy, msg: window.__tgt.TGT.msg && window.__tgt.TGT.msg.t, bar: (document.querySelector('.prog[data-prog="tgt"]') || {}).innerText || '' }));
      if (s.msg !== last) { console.log('  [' + ((Date.now() - ts) / 1000).toFixed(0) + ' s] ' + s.msg + ' | ' + s.bar.replace(/\n/g, ' ')); last = s.msg; } if (!s.busy) break; }
    out.searchMs = Date.now() - ts;
    out.res = await pg.evaluate(() => { const T = window.__tgt, R = T.TGT.res, A = window.__A.c, sp = JSON.stringify(A.S.spec), self = window.__Aself;
      const same = c => c.S && JSON.stringify(c.S.spec) === sp, one = c => ({ same: same(c), total: c.score && c.score.total, parts: c.score && c.score.parts, words: c.words || T.tgtWords(c, R.lays), dim: c.dim });
      const list = R.list.map(one), iA = R.list.findIndex(same), sh = R.short.slice().sort((a, b) => a.sscore.total - b.sscore.total), iS = sh.findIndex(same);
      const eq = list.findIndex(c => c.same || c.total <= self + 0.05), tried = R.short.concat(R.pruned || []).find(same), triedA = tried ? { pruned: !!tried.pruned, s: tried.sscore && tried.sscore.total, lb: tried.sLB } : null;
      // the stricter check, free of the reading: the final full-run list re-ranked against A's own model card (as a recording of
      // it would read if the reading were exact); "found" if one of that re-rank's top 3 is A or within 0.15 steps of A's card
      const tm = T.tgtFromCard(T.tgtModelCard(A.runs, R.X.kf, 0.02, R.X.ft), 'A exact'), ex = R.list.map(c => ({ c, s: T.tgtScore(c.card, tm, T.TGT.w).total })).sort((a, b) => a.s - b.s), exact = { top3: ex.slice(0, 3).map(z => ({ same: same(z.c), s: z.s })), found: ex.slice(0, 3).some(z => same(z.c) || z.s <= 0.15) };
      const cards = R.list.map(c => ({ dim: c.dim, card: { la: c.card.la, anchors: Object.fromEntries(Object.entries(c.card.anchors).map(([a, z]) => [a, { rpm: z.rpm, dom: z.dom, burble: z.burble, slope: z.slope, hf: z.hf }])) } }));
      return { exact, cards, nShort: R.nShort, nTried: R.nTried, nDone: R.short.length, nPruned: (R.pruned || []).length, budget: R.budget, conv: R.conv, expanded: R.expanded, t: R.t, nCand: R.nCand, top: list.slice(0, 5), rankA: iA >= 0 ? iA + 1 : null, rankAshort: iS >= 0 ? iS + 1 : null, firstEquiv: eq >= 0 ? eq + 1 : null, self, triedA, ok: eq >= 0 && eq < 3, cur: R.cur.score && R.cur.score.total }; });
    out.ms = Date.now() - t0;
    console.log('  ' + (out.invalid ? 'INVALID' : out.res.ok ? 'OK' : 'FAIL') + ' (against A’s exact card: ' + (out.res.exact.found ? 'found' : 'not found') + ' ' + out.res.exact.top3.map(z => z.s.toFixed(2)).join('/') + '): A at ' + out.res.rankA + ' of the full runs (' + out.res.rankAshort + ' of ' + out.res.nDone + ' completed short, ' + out.res.nTried + ' tried), first equivalent at ' + out.res.firstEquiv + '; best ' + (out.res.top[0] && out.res.top[0].total.toFixed(2)) + ' steps against A self ' + out.res.self.toFixed(2) + '; search ' + (out.searchMs / 1000).toFixed(0) + ' s');
    fs.writeFileSync(f, JSON.stringify(out, null, 1)); await b.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
