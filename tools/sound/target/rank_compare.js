// Round three (docs/SOUND_TARGET_2026-11-22.md, "Round three"): how the ranking changes when the score moves from round two's
// figures (tgtScoreOld: burble, slope, share above 1 kHz, dB(A), unweighted drone) to the standard measures (tgtScore: firing-order
// dominance, fluctuation strength, sharpness, ISO 532-1 loudness, the drone line in dB(C)), on the cached benchmark's full runs
// (round two's bench_ENGINE.ndjson: no new wave runs). The page builds every design's card from its runs (tgtModelCard, as the
// search does) and scores it both ways against the description presets and the named targets. Writes a report (JSON) and the
// compact fixture web/tests/target_ui.js reads (the cards, numbers only).
//   node ../tools/sound/target/rank_compare.js BENCH_DIR OUT_DIR      (from web/; about a minute, no wave runs)
const fs = require('fs'), path = require('path'), crypto = require('crypto'); const L = require('./lib.js');
const [, , DIR, OUT] = process.argv; if (!DIR || !OUT) { console.error('BENCH_DIR OUT_DIR'); process.exit(2); } fs.mkdirSync(OUT, { recursive: true });
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '..', 'web', 'tests', 'fixtures', 'target_bench.json'), 'utf8'));
(async () => {
  const { b, pg } = await L.open(); await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(800); const rep = {}, fix = {};
  for (const eng of ['rs', 'four', 'v8']) { const f = path.join(DIR, 'bench_' + eng + '.ndjson'); if (!fs.existsSync(f)) continue;
    const meta = JSON.parse(fs.readFileSync(path.join(DIR, 'bench_' + eng + '_meta.json'), 'utf8')), runs = {};
    meta.list.forEach(d => { d.k = crypto.createHash('md5').update(JSON.stringify([d.fam, d.dim, d.W, d.prim])).digest('hex').slice(0, 12); });
    fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).forEach(l => { const o = JSON.parse(l); if (o.m === 'f20') (runs[o.k] = runs[o.k] || {})[o.a] = o.run; });
    const D = meta.list.filter(d => runs[d.k] && runs[d.k].idle && runs[d.k].cruise && runs[d.k].top).map(d => ({ k: d.k, fam: d.fam, dim: d.dim, runs: runs[d.k] }));
    const r = await pg.evaluate(([D, X, cur]) => { const T = window.__tgt, kf = X.kf, ft = X.ft;
      const card = R => T.tgtModelCard({ idle: R.idle, cruise: R.cruise, top: R.top }, kf, 0.02, ft);
      const cards = D.map(d => ({ k: d.k, fam: d.fam, dim: d.dim, c: card(d.runs) })), ref = cur ? card(cur) : null, w = T.TGT_PRI.balanced[1];
      const tg = []; for (const p of Object.keys(T.TGT_PRESETS)) tg.push(['preset ' + p, T.tgtFromDesc(Object.assign({}, T.TGT.desc, T.TGT_PRESETS[p], { preset: p }))]);
      const named = X.cyl === 8 ? ['muscle_crossplane', 'exotic_crossplane_paired', 'clean_180_v8', 'f1_v8_2400', 'sporty', 'refined'] : X.cyl === 2 ? ['twin_270_staccato', 'sporty', 'refined'] : ['sporty_four_cylinder', 'sporty', 'refined'];
      named.forEach(n => tg.push(['named ' + n, T.tgtFromNamed(n, 0, kf)])); if (X.cyl === 8) [-1, 0, 1].forEach(m => tg.push(['muscle-exotic ' + m, T.tgtFromNamed('muscle_to_exotic', m, kf)]));
      const rk = a => { const o = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0] || x[1] - y[1]), r = new Array(a.length); o.forEach(([, i], j) => { r[i] = j; }); return r; };
      const sp = (a, b2) => { const ra = rk(a), rb = rk(b2), n = a.length; let s = 0; for (let i = 0; i < n; i++) s += (ra[i] - rb[i]) ** 2; return 1 - 6 * s / (n * (n * n - 1)); };
      const out = tg.map(([name, t]) => { const nw = cards.map(z => T.tgtScore(z.c, t, w, { ref }).total), ol = cards.map(z => T.tgtScoreOld(z.c, t, w).total);
        const hasOld = !!(t.q.la && Object.keys(t.q.la).length || t.q.slope && Object.keys(t.q.slope).length), ok = nw.map((v, i) => Number.isFinite(v) && (!hasOld || Number.isFinite(ol[i]))), N = nw.filter((v, i) => ok[i]), O = hasOld ? ol.filter((v, i) => ok[i]) : [], idx = cards.map((z, i) => i).filter(i => ok[i]);
        const top = (a, n) => idx.map((i, j) => [a[j], i]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).slice(0, n).map(z => z[1]);
        const tn = top(N, 3), to = O.length ? top(O, 3) : [], rN = rk(N), rO = O.length ? rk(O) : rN, moved = rN.filter((v, i) => Math.abs(v - rO[i]) > 5).length;
        const des = i => ({ dim: cards[i].dim, fam: cards[i].fam, new: +nw[i].toFixed(2), old: Number.isFinite(ol[i]) ? +ol[i].toFixed(2) : null, D: cards[i].c.anchors.top.m && +cards[i].c.anchors.top.m.D.toFixed(1), S: cards[i].c.anchors.top.m && +cards[i].c.anchors.top.m.S.toFixed(2), LN: cards[i].c.anchors.top.m && +cards[i].c.anchors.top.m.LN.toFixed(1), F: cards[i].c.anchors.idle.m && cards[i].c.anchors.idle.m.F != null ? +cards[i].c.anchors.idle.m.F.toFixed(2) : null });
        return { name, n: N.length, rho: O.length > 2 ? +sp(N, O).toFixed(3) : null, top3same: tn.filter(i => to.indexOf(i) >= 0).length, firstSame: tn[0] === to[0], moved5: moved, bestNew: tn.map(des), bestOld: to.map(des), noOld: O.length === 0 }; });
      // the cards, slimmed for the fixture (orders to 8 only, rounded)
      const sl = c => { const A = {}; for (const a in c.anchors) { const z = c.anchors[a], lev = {}; for (const k in z.lev) if (+k <= 8) lev[k] = +z.lev[k].toFixed(1); const m = z.m || {};
          A[a] = { rpm: z.rpm, kf: z.kf, fF: +z.fF.toFixed(1), dom: { o: z.dom.o, f: +z.dom.f.toFixed(1), ratio: +z.dom.ratio.toFixed(3) }, burble: z.burble == null ? null : +z.burble.toFixed(1), slope: z.slope == null ? null : +z.slope.toFixed(2), hf: z.hf == null ? null : +z.hf.toFixed(1), cent: z.cent == null ? null : Math.round(z.cent), lev,
            m: { LN: +m.LN.toFixed(1), N: +m.N.toFixed(2), S: +m.S.toFixed(3), D: m.D == null ? null : +m.D.toFixed(1), Do: m.Do, F: m.F == null ? null : +m.F.toFixed(3), R: m.R == null ? null : +m.R.toFixed(3), aud: m.aud, LA: +m.LA.toFixed(1), drone: m.drone ? { f: +m.drone.f.toFixed(1), LC: +m.drone.LC.toFixed(1) } : null } }; }
        return { anchors: A, la: Object.fromEntries(Object.entries(c.la).map(([a, v]) => [a, +v.toFixed(1)])), drone: c.drone ? { o: c.drone.o, f: +c.drone.f.toFixed(1), L: +c.drone.L.toFixed(1) } : null, lvl: c.lvl == null ? null : +c.lvl.toFixed(2), kf: c.kf }; };
      return { out, fix: { cur: ref ? sl(ref) : null, designs: cards.map(z => ({ fam: z.fam, dim: z.dim, c: sl(z.c) })) } }; }, [D, FX[eng].X, meta.curRuns ? { idle: meta.curRuns.idle, cruise: meta.curRuns.cruise, top: meta.curRuns.top } : null]);
    rep[eng] = r.out; fix[eng] = Object.assign({ X: FX[eng].X }, r.fix);
    console.log('\n' + eng + ' (' + D.length + ' designs): rank correlation old/new, top-3 shared, #1 the same, designs moved more than 5 places');
    r.out.forEach(o => console.log('  ' + o.name.padEnd(32) + (o.noOld ? ' (new score only: round two had no named targets)' : ' rho ' + o.rho + ', top-3 shared ' + o.top3same + ', #1 same ' + o.firstSame + ', moved ' + o.moved5) + '\n      new #1 ' + JSON.stringify(o.bestNew[0]) + (o.noOld ? '' : '\n      old #1 ' + JSON.stringify(o.bestOld[0])))); }
  fs.writeFileSync(path.join(OUT, 'rank_compare.json'), JSON.stringify(rep, null, 1));
  const ff = path.join(__dirname, '..', '..', '..', 'web', 'tests', 'fixtures', 'target_bench_m.json'); fs.writeFileSync(ff, JSON.stringify(fix)); console.log('\nwrote ' + ff + ' (' + (fs.statSync(ff).size / 1024).toFixed(0) + ' kB) and ' + path.join(OUT, 'rank_compare.json'));
  await b.close();
})();
