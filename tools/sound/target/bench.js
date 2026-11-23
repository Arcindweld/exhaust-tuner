// The sound-target benchmark (docs/SOUND_TARGET_2026-11-22.md, "Round two"): designs spread over every search dimension, each
// run on the page's wave model at idle, cruise and the top on the search's grid (the ground truth), and the same designs as
// the screen's short runs, cached on disk one line per run so that every later experiment reads them for free.
//   node ../tools/sound/target/bench.js ENGINE OUTDIR [MODES]     (from web/; ENGINE: v8 | four | rs; MODES: f20,s20,s30)
// OUTDIR/bench_ENGINE.ndjson: one line per run {k: design key, m: mode, a: anchor, run: the run's slim entry (lines, complex
// lines, levels, gas temperature, time)}; OUTDIR/bench_ENGINE_meta.json: the designs (key, family, dimensions, words) and the
// engine's speeds. Resumes where it stopped. Not a test.
const L = require('./lib.js'); const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
const [, , ENG, OUT, MODES] = process.argv;
const V = { v8: ['car', /2010–15 Chevrolet Camaro SS manual \(LS3\)/, 180], four: ['car', /2006–11 Honda Civic Si \(K20Z3\)/, 150], rs: ['bike', /Aprilia RS 660/, 80] }[ENG];
if (!V) { console.error('ENGINE: v8 | four | rs'); process.exit(2); }
// f20 the search's fine runs; s20/s30/s40 short runs (5 cycles cold or 3 warm, up to 2 pairs more, 2 recorded) on a 20/30/40 mm
// grid; q20 shorter still (4 cold / 2 warm, at most one pair more, one recorded); r20 as s20 with the speeds run top first and
// the idle last (its long cycles start from the top's state)
const MODE = { f20: { dx: 0.02, short: false }, s20: { dx: 0.02, short: true }, s30: { dx: 0.03, short: true }, s40: { dx: 0.04, short: true },
  q20: { dx: 0.02, short: true, o: { coldC: 4, warmC: 2, convC: 1, recC: 1 } }, r20: { dx: 0.02, short: true, rev: true }, rq20: { dx: 0.02, short: true, rev: true, o: { coldC: 4, warmC: 2, convC: 1, recC: 2 } },
  // i20: the round-two screen's idle run only (short, from cold), its top and cruise being the full runs (f20)
  i20: { dx: 0.02, short: true, anch: ['idle'] }, i24: { dx: 0.02, short: true, anch: ['idle'], o: { recC: 4 } } };
const modes = (MODES || 'f20,s20,s30').split(',');
const nd = path.join(OUT, 'bench_' + ENG + '.ndjson'), metaF = path.join(OUT, 'bench_' + ENG + '_meta.json');
const have = new Set(); if (fs.existsSync(nd)) fs.readFileSync(nd, 'utf8').split('\n').filter(Boolean).forEach(l => { try { const o = JSON.parse(l); have.add(o.k + '|' + o.m + '|' + o.a); } catch (e) {} });
(async () => {
  const { b, pg } = await L.open(); const t0 = Date.now();
  await L.vehicle(pg, V[0], V[1], V[2]);
  // the designs: every family's own representative (the old screen's runs), three base designs and each of them changed one
  // dimension at a time through every value the search has, and (on a small space) every design
  const meta = await pg.evaluate(([eng, NB, EX]) => { const T = window.__tgt, X = T.tgtCtx(), C = T.tgtCandidates(X), Ls = C.list;
    const dim = c => ({ lay: c.lay + (c.prim ? (c.prim.rpm > (X.q.tune || 6000) ? '~short' : '~long') : ''), xo: c.parts.xo, d: +c.W.d.toFixed(1), cone: !!c.W.cone, muf: c.parts.muf.k, res: c.parts.res.k + (c.parts.res.at ? '@' + c.parts.res.at.toFixed(2) : ''), tail: c.parts.tailI });
    const key = c => JSON.stringify(dim(c)), by = new Map(); Ls.forEach(c => { if (!by.has(key(c))) by.set(key(c), c); });
    const vals = {}; Ls.forEach(c => { const d = dim(c); for (const k in d) { (vals[k] = vals[k] || new Set()).add(JSON.stringify(d[k])); } });
    const pick = new Map(), add = (c, why) => { if (c && !pick.has(c.id)) pick.set(c.id, why); };
    const fams = [...new Set(Ls.map(c => c.fam))]; fams.forEach(F => add(T.tgtRep(F, Ls, C.cur.W), 'rep'));
    let bases = [];
    if (Ls.length <= 160) Ls.forEach(c => add(c, 'all'));
    else {
      const ds = [...vals.d].map(Number).sort((a, b) => a - b), want = [
        { lay: 'cur', xo: dim(C.cur).xo === 'y' ? 'none' : (vals.xo.has('"h"') ? 'h' : 'none'), d: ds[1] || ds[0], cone: false, muf: 'cur', res: 'none', tail: 0 },
        { lay: [...vals.lay].map(JSON.parse).find(l => /alt|triy/.test(l) && !/~/.test(l)) || 'cur', xo: vals.xo.has('"x"') ? 'x' : 'none', d: ds[0], cone: true, muf: 'pk', res: 'helm@0.33', tail: 0 },
        { lay: [...vals.lay].map(JSON.parse).find(l => /~long/.test(l)) || 'cur', xo: vals.xo.has('"y"') ? 'y' : 'none', d: ds[ds.length - 1], cone: false, muf: 'ch3', res: 'jpipe@0.33', tail: 1 }];
      // the nearest design that exists to each wanted base (fewest dimensions different)
      bases = want.map(w => { let bst = null, bd = 1e9; Ls.forEach(c => { const d = dim(c); let n = 0; for (const k in w) if (JSON.stringify(d[k]) !== JSON.stringify(w[k])) n++; if (n < bd) { bd = n; bst = c; } }); return bst; });
      (eng === 'v8' ? bases.slice(0, NB) : bases).forEach((B, bi) => { add(B, 'base' + bi); const d0 = dim(B); for (const k in vals) for (const v of vals[k]) { const d = Object.assign({}, d0, { [k]: JSON.parse(v) }); if (JSON.stringify(d[k]) === JSON.stringify(d0[k])) continue; add(by.get(JSON.stringify(d)), 'oat' + bi + ':' + k); } });
      // designs named by their parts (EXTRA: a JSON list of parts changed from the first base)
      (EX || []).forEach(w => { const c = by.get(JSON.stringify(Object.assign({}, dim(bases[0]), w))); if (c) add(c, 'extra'); });
      // and a few more at random (a fixed seed) to fill the space between
      let s = 12345; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < (eng === 'v8' ? 4 : 12); i++) add(Ls[Math.floor(r() * Ls.length)], 'rand');
    }
    const list = [...pick.entries()].map(([id, why]) => { const c = Ls.find(z => z.id === id); return { id, why, fam: c.fam, dim: dim(c), W: c.W, prim: c.prim || null, words: T.tgtWords(c, C.lays) }; });
    return { X: { idle: X.idle, cruise: X.cruise, top: X.top, kf: X.kf, cyl: X.q.cyl, ft: X.ft, scope: X.scope }, nCand: Ls.length, nFam: fams.length, fams, list, cur: { fam: C.cur.fam, W: C.cur.W, dim: dim(C.cur) } };
  }, [ENG, +(process.env.BASES || 2), process.env.EXTRA ? JSON.parse(process.env.EXTRA) : null]);
  meta.list.forEach(d => { d.k = crypto.createHash('md5').update(JSON.stringify([d.fam, d.dim, d.W, d.prim])).digest('hex').slice(0, 12); });
  meta.cur.k = 'cur';
  // the design now's no-load idle: the manifold pressure every design idles at
  const cur = await pg.evaluate(() => new Promise(res => { const T = window.__tgt, X = T.tgtCtx(), C = T.tgtCandidates(X), c = C.cur; c.S = T.tgtSpec(c, C.lays);
    const j0 = { c, a: 'idle', a0: 'idle0', rpm: X.idle, load: 'none', pFix: null, dx: 0.02, key: JSON.stringify([c.S.spec, X.idle, 'none', 0, 0.02, window.__wsnd.state ? 0 : 0]) };
    const runs = {}; T.tgtRunG([j0], X, (j, e) => { runs.idle0 = e; }, () => { const p = runs.idle0.pMap; T.tgtRunG(T.tgtJobsFor(c, X, C.lays, ['idle', 'cruise', 'top'], p, 0.02), X, (j, e) => { runs[j.a] = e; }, () => {
      const sl = {}; for (const a in runs) sl[a] = T.tgtSlim(runs[a], X.ft); res({ pIdle: p, runs: sl }); }, T.TGT.tok); }, T.TGT.tok); }));
  meta.pIdle = cur.pIdle; meta.curRuns = cur.runs; fs.writeFileSync(metaF, JSON.stringify(meta));
  console.log(ENG + ': ' + meta.list.length + ' designs of ' + meta.nCand + ' (' + meta.nFam + ' families); idle ' + meta.X.idle + ', cruise ' + meta.X.cruise + ', top ' + meta.X.top + ' RPM; idle manifold ' + (cur.pIdle / 1000).toFixed(1) + ' kPa');
  for (const m of modes) {
    const pri = d => /^base/.test(d.why) ? 0 : /^oat|^extra/.test(d.why) ? 1 : d.why === 'rep' ? 2 : 3;   // (the one-at-a-time designs first: the physics checks read them)
    const todo = meta.list.filter(d => (MODE[m].anch || ['idle', 'cruise', 'top']).some(a => !have.has(d.k + '|' + m + '|' + a))).sort((a, b) => pri(a) - pri(b));
    console.log('mode ' + m + ': ' + todo.length + ' designs to run');
    for (let i = 0; i < todo.length; i += 2) {
      const batch = todo.slice(i, i + 2), tb = Date.now();
      const got = await pg.evaluate(([ids, M, pIdle]) => new Promise(res => { const T = window.__tgt, X = T.tgtCtx(), C = T.tgtCandidates(X), out = [];
        const cs = ids.map(id => C.list.find(c => c.id === id)); const jobs = [].concat(...cs.map(c => { c.S = T.tgtSpec(c, C.lays); return T.tgtJobsFor(c, X, C.lays, M.anch || ['idle', 'cruise', 'top'], pIdle, M.dx, M.short).map(j => Object.assign(j, M.o || {}, M.rev ? { ord: { top: 1, cruise: 2, idle: 3 }[j.a] } : {}, { key: j.key + '|' + M.tag })); }));
        T.tgtRunG(jobs, X, (j, e) => { out.push({ id: j.c.id, a: j.a, run: e.slim ? e : T.tgtSlim(e, X.ft) }); }, () => res(out), T.TGT.tok); }), [batch.map(d => d.id), Object.assign({ tag: m }, MODE[m]), meta.pIdle]);
      const lines = got.map(g => JSON.stringify({ k: batch.find(d => d.id === g.id).k, m, a: g.a, run: g.run })).join('\n') + '\n';
      fs.appendFileSync(nd, lines);
      console.log('  [' + ((Date.now() - t0) / 1000).toFixed(0) + ' s] ' + m + ' ' + (i + batch.length) + '/' + todo.length + ' (' + ((Date.now() - tb) / 1000).toFixed(0) + ' s: ' + got.map(g => g.a + ' ' + (g.run._ms / 1000).toFixed(1)).join(', ') + ')');
    }
  }
  console.log('done', ENG, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
