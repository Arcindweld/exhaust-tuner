// The search's policy (tgtPolicy / tgtPolicyNext) played on the benchmark's cached runs, with no new wave runs: every design of
// the benchmark in turn as design A (its full-run card as the target, as a recording of it reads back), the policy choosing
// which designs get "short runs" (their cached short-run cards), the best N then ranked by their cached full runs. Only for
// an engine whose benchmark holds every design (the RS 660: 111). docs/SOUND_TARGET_2026-11-22.md, "Round two".
//   node ../tools/sound/target/simsearch.js ENGINE OUTDIR [MODE]    (from web/; MODE the short runs' mode, default r20)
const L = require('./lib.js'); const fs = require('fs'); const path = require('path');
const [, , ENG, OUT, MODE] = process.argv;
const V = { v8: ['car', /2010–15 Chevrolet Camaro SS manual \(LS3\)/, 180], four: ['car', /2006–11 Honda Civic Si \(K20Z3\)/, 150], rs: ['bike', /Aprilia RS 660/, 80] }[ENG];
const meta = JSON.parse(fs.readFileSync(path.join(OUT, 'bench_' + ENG + '_meta.json'), 'utf8'));
const runs = {}; fs.readFileSync(path.join(OUT, 'bench_' + ENG + '.ndjson'), 'utf8').split('\n').filter(Boolean).forEach(l => { const o = JSON.parse(l); ((runs[o.k] = runs[o.k] || {})[o.m] = runs[o.k][o.m] || {})[o.a] = o.run; });
(async () => {
  const { b, pg } = await L.open(); await L.vehicle(pg, V[0], V[1], V[2]);
  const res = await pg.evaluate(([meta, runs, M]) => { const T = window.__tgt, X0 = T.tgtCtx(), C = T.tgtCandidates(X0), X = meta.X, w = T.TGT.w;
    const ok3 = a => ['idle', 'cruise', 'top'].every(k => a && a[k] && !a[k].err && a[k].la != null);
    const byId = new Map(meta.list.map(d => [d.id, d])), list = C.list.filter(c => byId.has(c.id) && runs[byId.get(c.id).k] && ok3(runs[byId.get(c.id).k].f20) && ok3(runs[byId.get(c.id).k][M]));
    list.forEach(c => { const d = byId.get(c.id); c.fine = T.tgtModelCard(runs[d.k].f20, X.kf, 0.02, X.ft); c.shortC = T.tgtModelCard(runs[d.k][M], X.kf, 0.02, X.ft); });
    const SP = T.tgtSpace(list, X0), fams = [...new Set(list.map(c => c.fam))], reps = fams.map(F => T.tgtRep(F, list, C.cur.W) || list.find(c => c.fam === F));
    const variants = [{ n: 'one-part changes, hard score', kexp: 5, recomb: false }, { n: 'recombination, kexp 8, hard score', kexp: 8, recomb: true }, { n: 'one-part changes, guide', kexp: 5, recomb: false, g: 1 }, { n: 'recombination, kexp 8, guide', kexp: 8, recomb: true, g: 1 }];
    const out = [];
    for (const Bu of [25, 40]) for (const v of variants) { let okN = 0, nRuns = 0, ranks = [];
      for (const A of list) { const tg = T.tgtFromCard(A.fine, 'A'); const s = new Map(), h = new Map(), tried = new Set(), pool = [];
        const P = T.tgtPolicy({ list, nbrs: SP.nbrs, fams, rep: F => reps[fams.indexOf(F)], est: null, scoreOf: c => s.has(c.id) ? s.get(c.id) : null, tried: c => tried.has(c.id), byKey: SP.byKey, near: SP.near, kexp: v.kexp, recomb: v.recomb, seeds: 0 });
        while (pool.length < Bu) { const nx = T.tgtPolicyNext(P, pool); if (!nx) break; for (const c of nx.cs) { if (pool.length >= Bu) break; tried.add(c.id); s.set(c.id, v.g ? T.tgtGuide(c.shortC, tg, w) : T.tgtScore(c.shortC, tg, w).total); h.set(c.id, T.tgtScore(c.shortC, tg, w).total); pool.push(c); } }
        nRuns += pool.length; const pick = pool.slice().sort((a, b) => h.get(a.id) - h.get(b.id) || a.id - b.id).slice(0, 8), fin = pick.map(c => ({ c, f: T.tgtScore(c.fine, tg, w).total })).sort((a, b) => a.f - b.f || a.c.id - b.c.id);
        const i = fin.findIndex(z => z.c === A || z.f <= 0.1); ranks.push(i < 0 ? null : i + 1); if (i >= 0 && i < 3) okN++; }
      out.push({ budget: Bu, variant: v.n, ok: okN, of: list.length, meanRuns: +(nRuns / list.length).toFixed(1), miss: ranks.filter(r => r == null).length }); }
    return { n: list.length, fams: fams.length, out }; }, [meta, runs, MODE || 'r20']);
  console.log(ENG + ': ' + res.n + ' designs, ' + res.fams + ' families; every design as A, success = A or a design within 0.1 steps of its card in the top 3 of the 8 run on full runs');
  res.out.forEach(r => console.log('  budget ' + r.budget + ', ' + r.variant + ': ' + r.ok + ' of ' + r.of + ' (mean ' + r.meanRuns + ' designs run; ' + r.miss + ' not in the 8)'));
  fs.writeFileSync(path.join(OUT, 'simsearch_' + ENG + '.json'), JSON.stringify(res, null, 1)); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
