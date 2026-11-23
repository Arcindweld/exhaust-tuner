// The sound-target validation (docs/SOUND_TARGET_2026-11-22.md, section 5). Not a test: long runs on the page's wave model.
//   node ../tools/sound/target/validate.js CASE OUTDIR    (from web/; CASE: ls | ls2 (round two's search) | rt-v8 | rt-4 | rt-rs | xeng)
// Writes OUTDIR/CASE.json and, for "ls" / "ls2", the listening files (ls2_*.wav for round two). Recordings are read in place.
// (rt-*, mono and xeng were round one's; mono reads round one's screen estimates and does not apply to round two's search,
// whose round trips are tools/sound/target/roundtrip.js)
const L = require('./lib.js'); const fs = require('fs'); const path = require('path');
const [, , CASE, OUT] = process.argv;
const RS660 = '/home/claude/exhaust-tuner/validation/rs660-2026/recordings/idle_to_5500.wav';
const LS = [/2010–15 Chevrolet Camaro SS manual \(LS3\)/, 180], CIVIC = [/2006–11 Honda Civic Si \(K20Z3\)/, 150], RSV = [/Aprilia RS 660/, 80];
const save = (n, o) => fs.writeFileSync(path.join(OUT, n), JSON.stringify(o, null, 1));
// a design's clip (idle, then a slow rev; the Sound tab's listening path or none), peak-normalised 16-bit 48 kHz WAV bytes
async function wav(pg, id, pathOff) {
  return pg.evaluate(([id, off]) => { const T = window.__tgt, W = window.__wsnd, c = T.tgtFind(id); const sv = W.SND_L.path; if (off) W.SND_L.path = false;
    let x; try { x = T.tgtClip(c); } finally { W.SND_L.path = sv; } let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); const y = Float32Array.from(x, v => 0.9 * v / pk);
    const b = new Uint8Array(W.wavPcm16(y, 48000)); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }, [id, !!pathOff]);
}
// the features of a design for the literature check
const feat = c => ({ lay: c.parts.lay, xo: c.parts.xo, cone: !!c.W.cone, d: +c.W.d.toFixed(1), muf: c.parts.muf.k, res: c.parts.res.k });
async function screenStats(pg, desc) {
  return pg.evaluate(desc => { const T = window.__tgt, R = T.TGT.res, out = [];
    for (const D of desc) { const tg = T.tgtFromDesc(Object.assign({}, T.TGT.desc, D)); const s = (R.short && R.short.length ? R.short.map(c => ({ c, s: T.tgtScore(c.scard, tg, T.TGT.w).total })) : R.screen.map(c => ({ c, s: T.tgtScore(c.scr, tg, T.TGT.w).total }))).filter(z => z.s != null).sort((a, b) => a.s - b.s || a.c.id - b.c.id);
      const top = s.slice(0, 20).map(z => z.c), fr = f => top.filter(f).length / top.length, mean = (f, k) => { const a = s.filter(z => f(z.c)).map(z => z.s); return a.length ? a.reduce((u, v) => u + v, 0) / a.length : null; };
      const d0 = [...new Set(R.screen.map(c => +c.W.d.toFixed(1)))].sort((a, b) => a - b);
      out.push({ D, top3: top.slice(0, 3).map(c => T.tgtWords(c, R.lays).join('; ')), frac: { alt: fr(c => c.parts.lay === 'alt-direct'), triy: fr(c => c.parts.lay === 'bank-triy'), x: fr(c => c.parts.xo === 'x'), h: fr(c => c.parts.xo === 'h'), y: fr(c => c.parts.xo === 'y'), none: fr(c => c.parts.xo === 'none'), cone: fr(c => !!c.W.cone), small: fr(c => +c.W.d.toFixed(1) === d0[0]), big: fr(c => +c.W.d.toFixed(1) === d0[d0.length - 1]), res: fr(c => c.parts.res.k !== 'none'), pk: fr(c => c.parts.muf.k === 'pk'), nomuf: fr(c => c.parts.muf.k === 'none') },
        mean: { alt: mean(c => c.parts.lay === 'alt-direct'), cur: mean(c => c.parts.lay === 'cur'), x: mean(c => c.parts.xo === 'x'), h: mean(c => c.parts.xo === 'h'), none: mean(c => c.parts.xo === 'none'), cone: mean(c => !!c.W.cone), nocone: mean(c => !c.W.cone) }, n: s.length, best: s[0] && s[0].s }); }
    return out; }, desc);
}
// round trip: design A (a candidate of the search) synthesised, read back as the target, searched for
async function roundTrip(pg, pick, cyl, name) {
  await pg.evaluate(() => { const T = window.__tgt; T.TGT.target = T.tgtFromDesc(T.TGT.desc); });
  const A = await pg.evaluate(p => { const T = window.__tgt, X = T.tgtCtx(), C = T.tgtCandidates(X), c = C.list.find(c => c.fam === p.fam && c.parts.muf.k === p.muf && c.parts.res.k === p.res && !c.W.cone === !p.cone && c.parts.tailI === 0 && Math.abs(c.W.d - X.W.d) < 1);
    if (!c) return null; window.__A = { c, X, lays: C.lays }; return { id: c.id, words: T.tgtWords(c, C.lays), fam: c.fam }; }, pick);
  if (!A) throw new Error('no design A for ' + JSON.stringify(pick));
  console.log('design A:', A.words.join('; '));
  // A's own runs, the same three speeds and loads the search uses (its no-load idle pressure from the design now)
  await pg.evaluate(() => new Promise(res => { const T = window.__tgt, { c, X, lays } = window.__A, cur = T.tgtCandidates(X).cur; cur.S = T.tgtSpec(cur, lays);
    const j0 = { c: cur, a: 'idle', rpm: X.idle, load: 'none', pFix: null, key: JSON.stringify([cur.S.spec, X.idle, 'none', 0, 0.02, window.__wsnd.state().WAM_MIC]) };
    T.TGT.dx = 0.02; T.tgtRun([j0], X, (j, e) => { cur.runs = { idle: e }; }, () => { const p = cur.runs.idle.pMap; c.runs = {}; T.tgtRun(T.tgtJobsFor(c, X, lays, ['idle', 'cruise', 'top'], p), X, (j, e) => { c.runs[j.a] = e; }, () => { T.TGT.res = { list: [c], cur: c, lays, X, screen: [], nCand: 1, nFam: 1, t: {}, stage: 'run' }; res(); }, T.TGT.tok); }, T.TGT.tok); }));
  const b64 = await wav(pg, A.id, true);
  const f = path.join(OUT, 'rt_' + name + '_A.wav'); fs.writeFileSync(f, Buffer.from(b64, 'base64'));
  const back = await pg.evaluate(async ([b64, cyl]) => { const T = window.__tgt, { c, X } = window.__A; const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    T.TGT.opt.refCyl = cyl; T.TGT.opt.refIdle = X.idle; T.TGT.opt.refTop = X.top; await T.tgtLoad(new File([u], 'design A.wav', { type: 'audio/wav' }));
    const Cm = T.tgtModelCard(c.runs, X.kf, 0.02, X.ft), Ca = window.__tgtCard, cmp = {};
    for (const a of ['idle', 'cruise', 'top']) { const m = Cm.anchors[a], r = Ca.anchors[a]; if (!m || !r) continue; cmp[a] = { rpmModel: m.rpm, rpmRead: +r.rpm.toFixed(0), domModel: m.dom.o, domRead: r.dom.o, burbleModel: m.burble, burbleRead: r.burble, slopeModel: m.slope, slopeRead: r.slope, hfModel: m.hf, hfRead: r.hf }; }
    return { cmp, cyl: Ca.cyl, how: Ca.cylHow, score: T.tgtScore(Cm, T.TGT.target, T.TGT.w) }; }, [b64, cyl]);
  console.log('read back:', JSON.stringify(back));
  return { A, back };
}
(async () => {
  const { b, pg } = await L.open(); const t0 = Date.now(); let out = { case: CASE };
  if (CASE === 'ls' || CASE === 'ls2' || CASE === 'ls2t') { const P = CASE;   // (ls2t: round two's search, Thorough)
    await L.vehicle(pg, 'car', ...LS);
    await pg.evaluate(() => { const T = window.__tgt; T.TGT.target = T.tgtFromDesc(Object.assign({}, T.TGT.desc, T.TGT_PRESETS.race, { preset: 'race' })); });
    const r = await L.search(pg, { n: 6, depth: CASE === 'ls2t' ? 'thorough' : undefined }); out.search = r;
    const eng = await pg.evaluate(() => document.getElementById('tgt-engine').innerText); out.engine = eng;
    out.screen = await screenStats(pg, [-2, -1, 0, 1, 2].map(p => ({ pitch: p, smooth: -1, bright: 2, lIdle: null, lCruise: null, lTop: 100, droneOn: false, preset: '' })).concat([{ pitch: 2, smooth: -1, bright: 2, lTop: 100, droneOn: true, droneRpm: 2000, droneMax: 70, preset: '' }]));
    const ids = [String(r.cur.id)].concat(r.list.slice(0, 3).map(c => String(c.id)));
    const names = [P + '_current.wav', P + '_best_1.wav', P + '_best_2.wav', P + '_best_3.wav'];
    for (let i = 0; i < ids.length; i++) fs.writeFileSync(path.join(OUT, names[i]), Buffer.from(await wav(pg, ids[i], false), 'base64'));
    out.missing = await pg.evaluate(() => (document.getElementById('tgt-missing') || {}).innerText || '');
  } else if (CASE === 'mono') {
    // the slider checks on the screen of the LS3 case (every design estimated, so the ranking can be read at each position)
    await L.vehicle(pg, 'car', ...LS);
    await pg.evaluate(() => { const T = window.__tgt; T.TGT.target = T.tgtFromDesc(Object.assign({}, T.TGT.desc, T.TGT_PRESETS.race, { preset: 'race' })); });
    out.search = await L.search(pg, { n: 6, lim: { screenOnly: true } });
    out.mono = await pg.evaluate(() => { const T = window.__tgt, R = T.TGT.res, res = {};
      const rank = (D, w) => { const tg = T.tgtFromDesc(Object.assign({}, T.TGT.desc, { lIdle: null, lCruise: null, lTop: null, droneOn: false, preset: '' }, D)); return R.screen.map(c => ({ c, s: T.tgtScore(c.scr, tg, w).total })).filter(z => z.s != null).sort((a, b) => a.s - b.s || a.c.id - b.c.id).slice(0, 20).map(z => z.c); };
      const d0 = [...new Set(R.screen.map(c => +c.W.d.toFixed(1)))].sort((a, b) => a - b), mean = a => a.reduce((u, v) => u + v, 0) / a.length;
      const stats = top => ({ fTop: mean(top.map(c => c.scr.anchors.top.dom.f)), emphTop: mean(top.map(c => c.scr.anchors.top.dom.ratio)), fCruise: mean(top.map(c => c.scr.anchors.cruise.dom.f)), dPipe: mean(top.map(c => +c.W.d)),
        small: top.filter(c => +c.W.d.toFixed(1) === d0[0]).length, cone: top.filter(c => c.W.cone).length, alt: top.filter(c => c.parts.lay === 'alt-direct').length, triy: top.filter(c => c.parts.lay === 'bank-triy').length, x: top.filter(c => c.parts.xo === 'x').length, h: top.filter(c => c.parts.xo === 'h').length, y: top.filter(c => c.parts.xo === 'y').length,
        res: top.filter(c => c.parts.res.k !== 'none').length, drone: mean(top.map(c => c.scr.drone ? c.scr.drone.L : NaN)), straight: top.filter(c => c.parts.muf.k === 'none' || c.parts.muf.k === 'pk' || /straight|glass/.test(c.parts.muf.what || '')).length });
      res.pitchOnly = [-2, -1, 0, 1, 2].map(p => Object.assign({ p }, stats(rank({ pitch: p, smooth: 0, bright: 0 }, { pitch: 1, emph: 1, burble: 0, bright: 0, loud: 0, drone: 0 }))));
      res.pitchAll = [-2, -1, 0, 1, 2].map(p => Object.assign({ p }, stats(rank({ pitch: p, smooth: -1, bright: 2 }, T.TGT.w))));
      const all = R.screen; res.base = { n: all.length, resShare: all.filter(c => c.parts.res.k !== 'none').length / all.length, drone: mean(all.map(c => c.scr.drone ? c.scr.drone.L : NaN)) };
      res.drone = [70, 75, 80].map(mx => Object.assign({ mx }, stats(rank({ pitch: 0, smooth: 0, bright: 0, droneOn: true, droneRpm: 2000, droneMax: mx }, { pitch: 0, emph: 0, burble: 0, bright: 0, loud: 0, drone: 1 }))));
      res.noDrone = stats(rank({ pitch: 0, smooth: 0, bright: 0 }, { pitch: 1, emph: 1, burble: 1, bright: 1, loud: 0, drone: 0 }));
      // the drone line at 2,000 RPM of each resonator choice, the rest of the design the same (the screen's transfer matrix)
      const by = {}; all.forEach(c => { const k = c.parts.res.k + (c.parts.res.at ? '@' + c.parts.res.at.toFixed(2) : ''); (by[k] = by[k] || []).push(c.scr.drone ? c.scr.drone.L : NaN); });
      res.byRes = Object.fromEntries(Object.entries(by).map(([k, v]) => [k, mean(v.filter(Number.isFinite))]));
      res.fDrone = R.X.kf * R.X.cruise / 60;
      return res; });
    // the screen against the wave model: eight designs of different families and mufflers run at cruise and the top on the
    // screen's own grid, their wave cards against their screen estimates (smoothed transfer matrix, and without the smoothing)
    out.scrChk = await pg.evaluate(() => new Promise(res => { const T = window.__tgt, R = T.TGT.res, X = T.tgtCtx(), seen = {}, pick = [];
      for (const c of R.screen.slice().sort((a, b) => a.id - b.id)) { const k = c.fam + '|' + c.parts.muf.k; if (seen[k] || c.parts.res.k !== 'none' || c.parts.tailI) continue; if ((c.id * 7919) % 13) continue; seen[k] = 1; pick.push(c); if (pick.length >= 8) break; }
      const jobs = [].concat(...pick.map(c => T.tgtJobsFor(c, X, R.lays, ['cruise', 'top'], 0))); pick.forEach(c => { c.wr = {}; });
      T.tgtRun(jobs, X, (j, e) => { j.c.wr[j.a] = e; }, () => { const out = pick.map(c => { const rep = R.repOf[c.fam]; const w = T.tgtCardShift(c, c.wr, c, X); T.TGT.smooth = true; const s1 = T.tgtCardShift(rep, rep.runs, c, X); T.TGT.smooth = false; const s0 = T.tgtCardShift(rep, rep.runs, c, X);
        const q = z => Object.fromEntries(['cruise', 'top'].map(a => [a, z.anchors[a] ? { o: z.anchors[a].dom.o, burble: z.anchors[a].burble, slope: z.anchors[a].slope, hf: z.anchors[a].hf, la: z.la[a] } : null]));
        return { fam: c.fam, muf: c.parts.muf.k, d: c.W.d, rep: rep === c, wave: q(w), smooth: q(s1), raw: q(s0), sWave: T.tgtScore(w, T.TGT.target, T.TGT.w).total, sSmooth: T.tgtScore(s1, T.TGT.target, T.TGT.w).total, sRaw: T.tgtScore(s0, T.TGT.target, T.TGT.w).total }; }); res(out); }, T.TGT.tok); }));
  } else if (CASE === 'xeng') {
    await L.vehicle(pg, 'car', ...LS);
    await pg.selectOption('#tgt-cyl', '2'); await pg.evaluate(() => { window.__tgt.TGT.opt.refIdle = 0; window.__tgt.TGT.opt.refTop = 0; }); await pg.setInputFiles('#tgt-file', RS660);
    await pg.waitForFunction(() => window.__tgt.TGT.readMsg && !/^Reading/.test(window.__tgt.TGT.readMsg.t), null, { timeout: 300000 });
    out.read = await pg.evaluate(() => ({ msg: window.__tgt.TGT.readMsg.t, card: document.getElementById('tgt-card').innerText, q: window.__tgt.TGT.target.q }));
    out.engine = await pg.evaluate(() => document.getElementById('tgt-engine').innerText);
    out.search = await L.search(pg, { n: 6 });
    out.missing = await pg.evaluate(() => (document.getElementById('tgt-missing') || {}).innerText || '');
  } else {
    const V = { 'rt-v8': LS, 'rt-4': CIVIC, 'rt-rs': RSV }[CASE], cls = CASE === 'rt-rs' ? 'bike' : 'car';
    await L.vehicle(pg, cls, ...V);
    const pick = { 'rt-v8': { fam: 'cur/h', muf: 'ch2', res: 'none', cone: false }, 'rt-4': { fam: 'cur/none', muf: 'pk', res: 'none', cone: false }, 'rt-rs': { fam: 'cur/none', muf: 'ch2', res: 'none', cone: false } }[CASE];
    const cyl = { 'rt-v8': 8, 'rt-4': 4, 'rt-rs': 2 }[CASE];
    const rt = await roundTrip(pg, pick, cyl, CASE); out.rt = rt;
    out.search = await L.search(pg, { n: 6 });
    // where A ranks: the same design (same spec), or one the wave model cannot tell apart on the card
    out.rankA = await pg.evaluate(A => { const R = window.__tgt.TGT.res, sp = JSON.stringify(window.__A.c.S.spec), i = R.list.findIndex(c => c.S && JSON.stringify(c.S.spec) === sp), si = R.screen.findIndex(c => c.id === A.id);
      return { wave: i >= 0 ? i + 1 : null, of: R.list.length, screen: si >= 0 ? si + 1 : null, ofScreen: R.screen.length, top: R.list.slice(0, 3).map(c => ({ fam: c.fam, words: c.words, total: c.score.total })) }; }, rt.A);
    console.log('rank of A:', JSON.stringify(out.rankA));
  }
  out.ms = Date.now() - t0; save(CASE + '.json', out); console.log('done', CASE, (out.ms / 1000).toFixed(0) + ' s');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
