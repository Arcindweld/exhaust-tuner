// The sound-target validation (docs/SOUND_TARGET_2026-11-22.md, section 5). Not a test: long runs on the page's wave model.
//   node ../tools/sound/target/validate.js CASE OUTDIR    (from web/; CASE: ls | rt-v8 | rt-4 | rt-rs | xeng)
// Writes OUTDIR/CASE.json and, for "ls", the listening files and ls_target_report.txt. Recordings are read in place.
const L = require('./lib.js'); const fs = require('fs'); const path = require('path');
const [, , CASE, OUT] = process.argv;
const RS660 = '/home/claude/exhaust-tuner/validation/rs660-2026/recordings/idle_to_5500.wav';
const LS = [/2010–15 Chevrolet Camaro SS manual \(LS3\)/, 180], CIVIC = [/2006–11 Honda Civic Si \(K20Z3\)/, 150], RSV = [/Aprilia RS 660/, 60];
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
    for (const D of desc) { const tg = T.tgtFromDesc(Object.assign({}, T.TGT.desc, D)); const s = R.screen.map(c => ({ c, s: T.tgtScore(c.scr, tg, T.TGT.w).total })).filter(z => z.s != null).sort((a, b) => a.s - b.s || a.c.id - b.c.id);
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
    T.TGT.dx = 0.02; T.tgtRun([j0], X, (j, e) => { cur.runs = { idle: e }; }, () => { const p = cur.runs.idle.pMap; c.runs = {}; T.tgtRun(T.tgtJobsFor(c, X, lays, ['idle', 'cruise', 'top'], p), X, (j, e) => { c.runs[j.a] = e; }, () => { T.TGT.res = { list: [c], cur: c, lays, X }; res(); }, T.TGT.tok); }, T.TGT.tok); }));
  const b64 = await wav(pg, A.id, true);
  const f = path.join(OUT, 'rt_' + name + '_A.wav'); fs.writeFileSync(f, Buffer.from(b64, 'base64'));
  const back = await pg.evaluate(async ([b64, cyl]) => { const T = window.__tgt, { c, X } = window.__A; const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    T.TGT.opt.refCyl = cyl; await T.tgtLoad(new File([u], 'design A.wav', { type: 'audio/wav' }));
    const Cm = T.tgtModelCard(c.runs, X.kf, 0.02, X.ft), Ca = window.__tgtCard, cmp = {};
    for (const a of ['idle', 'cruise', 'top']) { const m = Cm.anchors[a], r = Ca.anchors[a]; if (!m || !r) continue; cmp[a] = { rpmModel: m.rpm, rpmRead: +r.rpm.toFixed(0), domModel: m.dom.o, domRead: r.dom.o, burbleModel: m.burble, burbleRead: r.burble, slopeModel: m.slope, slopeRead: r.slope, hfModel: m.hf, hfRead: r.hf }; }
    return { cmp, cyl: Ca.cyl, how: Ca.cylHow, score: T.tgtScore(Cm, T.TGT.target, T.TGT.w) }; }, [b64, cyl]);
  console.log('read back:', JSON.stringify(back));
  return { A, back };
}
(async () => {
  const { b, pg } = await L.open(); const t0 = Date.now(); let out = { case: CASE };
  if (CASE === 'ls') {
    await L.vehicle(pg, 'car', ...LS);
    await pg.evaluate(() => { const T = window.__tgt; T.TGT.target = T.tgtFromDesc(Object.assign({}, T.TGT.desc, T.TGT_PRESETS.race, { preset: 'race' })); });
    const r = await L.search(pg, { n: 6 }); out.search = r;
    const eng = await pg.evaluate(() => document.getElementById('tgt-engine').innerText); out.engine = eng;
    out.screen = await screenStats(pg, [-2, -1, 0, 1, 2].map(p => ({ pitch: p, smooth: -1, bright: 2, lIdle: null, lCruise: null, lTop: 100, droneOn: false, preset: '' })).concat([{ pitch: 2, smooth: -1, bright: 2, lTop: 100, droneOn: true, droneRpm: 2000, droneMax: 70, preset: '' }]));
    const ids = [String(r.cur.id)].concat(r.list.slice(0, 3).map(c => String(c.id)));
    const names = ['ls_current.wav', 'ls_best_1.wav', 'ls_best_2.wav', 'ls_best_3.wav'];
    for (let i = 0; i < ids.length; i++) fs.writeFileSync(path.join(OUT, names[i]), Buffer.from(await wav(pg, ids[i], false), 'base64'));
    out.missing = await pg.evaluate(() => (document.getElementById('tgt-missing') || {}).innerText || '');
  } else if (CASE === 'xeng') {
    await L.vehicle(pg, 'car', ...LS);
    await pg.selectOption('#tgt-cyl', '2'); await pg.setInputFiles('#tgt-file', RS660);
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
