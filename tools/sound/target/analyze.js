// The screen against the wave model on the benchmark (docs/SOUND_TARGET_2026-11-22.md, "Round two"): each surrogate's
// estimate of every design's sound card against the design's own wave runs (the ground truth), quantity by quantity, per
// search dimension (the one-at-a-time pairs), and as a round trip (each design's own card as the target: where the surrogate
// ranks it). Reads the benchmark from OUTDIR (bench.js); runs nothing on the wave model.
//   node ../tools/sound/target/analyze.js ENGINE OUTDIR      (from web/)  -> OUTDIR/analysis_ENGINE.json and a summary
const L = require('./lib.js'); const fs = require('fs'); const path = require('path');
const [, , ENG, OUT] = process.argv;
const V = { v8: ['car', /2010–15 Chevrolet Camaro SS manual \(LS3\)/, 180], four: ['car', /2006–11 Honda Civic Si \(K20Z3\)/, 150], rs: ['bike', /Aprilia RS 660/, 80] }[ENG];
const meta = JSON.parse(fs.readFileSync(path.join(OUT, 'bench_' + ENG + '_meta.json'), 'utf8'));
const runs = {}; fs.readFileSync(path.join(OUT, 'bench_' + ENG + '.ndjson'), 'utf8').split('\n').filter(Boolean).forEach(l => { const o = JSON.parse(l); ((runs[o.k] = runs[o.k] || {})[o.m] = runs[o.k][o.m] || {})[o.a] = o.run; });
(async () => {
  const { b, pg } = await L.open(); await L.vehicle(pg, V[0], V[1], V[2]);
  const res = await pg.evaluate(([meta, runs]) => {
    const T = window.__tgt, X = meta.X, D = meta.list.filter(d => runs[d.k] && runs[d.k].f20 && ['idle', 'cruise', 'top'].every(a => runs[d.k].f20[a] && !runs[d.k].f20[a].err));
    const E = W => T.tgtExt(W);
    const truth = d => T.tgtModelCard(runs[d.k].f20, X.kf, 0.02, X.ft);
    D.forEach(d => { d.truth = truth(d); d.ext = E(d.W); });
    const fam = {}; D.forEach(d => { (fam[d.fam] = fam[d.fam] || []).push(d); });
    const nd = (a, b) => { let n = 0; for (const k in a.dim) if (JSON.stringify(a.dim[k]) !== JSON.stringify(b.dim[k])) n++; return n; };
    const fitsOf = loads => { const F = {}; for (const a of ['idle', 'cruise', 'top']) { const xs = loads.map(l => ({ ext: l.ext, x: runs[l.k].f20[a] })); const Tg = xs.reduce((u, z) => u + z.x.T, 0) / xs.length;
      F[a] = { fit: T.tgtSrcFit(xs, X[a], Tg), T: Tg, jetLa: xs[0].x.jetLa, fMax: xs[0].x.fMax }; } return F; };
    const pred = {};
    const S = ['old', 'v1', 'z2', 'z3', 's20', 's30', 's40', 'q20', 'r20']; S.forEach(s => { pred[s] = {}; });
    D.forEach(d => { const F = fam[d.fam], rep = F.find(z => z.why === 'rep') || F[0], others = F.filter(z => z !== rep && z !== d).sort((a, b) => nd(b, rep) - nd(a, rep) || (a.k < b.k ? -1 : 1));
      d.isRep = d === rep;
      try { pred.old[d.k] = T.tgtCardShift(Object.assign({}, rep, { anch: ['cruise', 'top'] }), runs[rep.k].f20, { W: d.W }, X); } catch (e) {}
      try { pred.v1[d.k] = T.tgtSrcCard(fitsOf([rep]), d.ext, X); } catch (e) {}
      if (!d.isRep && others.length >= 1) try { pred.z2[d.k] = T.tgtSrcCard(fitsOf([rep, others[0]]), d.ext, X); } catch (e) {}
      if (!d.isRep && others.length >= 2) try { pred.z3[d.k] = T.tgtSrcCard(fitsOf([rep, others[0], others[1]]), d.ext, X); } catch (e) {}
      for (const m of ['s20', 's30', 's40', 'q20', 'r20']) { const r = runs[d.k][m]; if (r && ['idle', 'cruise', 'top'].every(a => r[a] && !r[a].err && r[a].la != null)) pred[m][d.k] = T.tgtModelCard(r, X.kf, +m.slice(1) / 1000, X.ft); } });
    // quantity by quantity on the designs each surrogate did not run (not its family's own run(s))
    const Q = {}, med = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
    const qs = (c) => { const o = {}; for (const a of ['idle', 'cruise', 'top']) { const z = c.anchors[a]; if (!z) continue; o['o_' + a] = z.dom.o; o['bu_' + a] = z.burble; o['sl_' + a] = z.slope; o['hf_' + a] = z.hf; o['la_' + a] = c.la[a]; } return o; };
    for (const s of S) { const P = pred[s], rows = D.filter(d => P[d.k] && !(s !== 'old' && s[0] !== 's' && d.isRep) && !(s === 'old' && d.isRep));
      const acc = { n: rows.length, oHit: {}, err: {} };
      for (const a of ['idle', 'cruise', 'top']) { const r = rows.filter(d => P[d.k].anchors[a] && d.truth.anchors[a]); acc.oHit[a] = r.length ? [r.filter(d => P[d.k].anchors[a].dom.o === d.truth.anchors[a].dom.o).length, r.length] : null;
        for (const q of ['burble', 'slope', 'hf']) acc.err[q + '_' + a] = med(r.map(d => Math.abs(P[d.k].anchors[a][q] - d.truth.anchors[a][q])));
        acc.err['la_' + a] = med(r.map(d => Math.abs(P[d.k].la[a] - d.truth.la[a]))); }
      Q[s] = acc; }
    // per dimension: one-at-a-time pairs (base, variant): the change the wave model gives against the change estimated
    const dims = {}; D.filter(d => /^oat/.test(d.why)).forEach(v => { const [bi, k] = v.why.slice(3).split(':'), B = D.find(d => d.why === 'base' + bi); if (!B) return;
      for (const s of S) { const P = pred[s]; if (!P[v.k] || !P[B.k]) continue; const t1 = qs(v.truth), t0 = qs(B.truth), p1 = qs(P[v.k]), p0 = qs(P[B.k]);
        const Z = ((dims[k] = dims[k] || {})[s] = dims[k][s] || { n: 0, oChg: [0, 0], oRight: [0, 0], sign: {}, mae: {} }); Z.n++;
        for (const a of ['idle', 'cruise', 'top']) { if (t1['o_' + a] == null || p1['o_' + a] == null) continue; const tc = t1['o_' + a] !== t0['o_' + a], pc = p1['o_' + a] !== p0['o_' + a]; Z.oChg[1]++; if (tc === pc) Z.oChg[0]++; Z.oRight[1]++; if (p1['o_' + a] === t1['o_' + a]) Z.oRight[0]++;
          for (const q of ['bu', 'sl', 'hf', 'la']) { const dt = t1[q + '_' + a] - t0[q + '_' + a], dp = p1[q + '_' + a] - p0[q + '_' + a]; if (!Number.isFinite(dt) || !Number.isFinite(dp)) continue; const S2 = (Z.sign[q] = Z.sign[q] || [0, 0]), M = (Z.mae[q] = Z.mae[q] || []); M.push(Math.abs(dt - dp)); if (Math.abs(dt) >= (q === 'sl' ? 1 : 2)) { S2[1]++; if (Math.sign(dt) === Math.sign(dp)) S2[0]++; } } } } });
    for (const k in dims) for (const s in dims[k]) { const Z = dims[k][s]; for (const q in Z.mae) Z.mae[q] = +med(Z.mae[q]).toFixed(1); }
    // round trips on the benchmark: each design's own card (as a recording gives it: the top's pitch, multiple, slope and
    // share above 1 kHz, the idle's burble) as the target; where each surrogate ranks it among the benchmark's designs
    const rank = {}, w = T.TGT.w, spear = (a, b) => { const r = v => { const i = v.map((x, j) => [x, j]).sort((p, q) => p[0] - q[0]), o = new Array(v.length); i.forEach(([, j], k) => { o[j] = k; }); return o; }; const ra = r(a), rb = r(b), n = a.length, m = (n - 1) / 2; let s = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { s += (ra[i] - m) * (rb[i] - m); sa += (ra[i] - m) ** 2; sb += (rb[i] - m) ** 2; } return s / Math.sqrt(sa * sb); };
    for (const s of S) { const P = pred[s], fb = d => P[d.k] || (s[0] === 's' ? null : d.isRep ? d.truth : pred.v1[d.k]); const pool = D.filter(d => fb(d)); if (pool.length < 5) continue;
      const pct = [], sp = [];
      pool.forEach(A => { const tg = T.tgtFromCard(A.truth, 'A'); const tru = pool.map(d => T.tgtScore(d.truth, tg, w).total), est = pool.map(d => T.tgtScore(fb(d), tg, w).total);
        const ia = pool.indexOf(A), better = est.filter((v, i) => i !== ia && v < est[ia]).length; pct.push(better / (pool.length - 1)); sp.push(spear(tru, est)); });
      pct.sort((a, b) => a - b); rank[s] = { n: pool.length, medPct: pct[Math.floor(pct.length / 2)], p90: pct[Math.floor(0.9 * (pct.length - 1))], top3: pct.filter(p => p * (pool.length - 1) < 3).length, spear: sp.reduce((u, v) => u + v, 0) / sp.length }; }
    // the descriptions' presets: rank correlation of each surrogate's scores with the wave model's over the benchmark
    const pre = {}; for (const pk of ['race', 'muscle', 'exotic', 'quiet']) { const tg = T.tgtFromDesc(Object.assign({}, T.TGT.desc, T.TGT_PRESETS[pk], { preset: pk })); pre[pk] = {};
      for (const s of S) { const P = pred[s], fb = d => P[d.k] || (s[0] === 's' ? null : d.isRep ? d.truth : pred.v1[d.k]); const pool = D.filter(d => fb(d)); if (pool.length < 5) continue; pre[pk][s] = +spear(pool.map(d => T.tgtScore(d.truth, tg, w).total), pool.map(d => T.tgtScore(fb(d), tg, w).total)).toFixed(2); } }
    // the cost: mean time of one run per mode and anchor
    const cost = {}; for (const m of ['f20', 's20', 's30', 's40', 'q20', 'r20']) { const t = {}; for (const a of ['idle', 'cruise', 'top']) { const v = D.map(d => runs[d.k][m] && runs[d.k][m][a] && runs[d.k][m][a]._ms).filter(Number.isFinite); if (v.length) t[a] = +(v.reduce((u, x) => u + x, 0) / v.length / 1000).toFixed(1); } const nc = {}; for (const a of ['idle', 'cruise', 'top']) { const v = D.map(d => runs[d.k][m] && runs[d.k][m][a] && runs[d.k][m][a]._nc).filter(x => x > 0); if (v.length) nc[a] = +(v.reduce((u, x) => u + x, 0) / v.length).toFixed(1); } if (Object.keys(t).length) cost[m] = Object.assign(t, Object.keys(nc).length ? { cycles: nc } : {}); }
    return { n: D.length, Q, dims, rank, pre, cost, why: D.map(d => d.why) };
  }, [meta, runs]);
  fs.writeFileSync(path.join(OUT, 'analysis_' + ENG + '.json'), JSON.stringify(res, null, 1));
  const f = v => v == null ? '-' : typeof v === 'number' ? v.toFixed(1) : v;
  console.log(ENG + ': ' + res.n + ' designs with wave runs; mean run time (s) ' + JSON.stringify(res.cost));
  console.log('surrogate | n | loudest order right idle/cruise/top | burble err idle/cruise | slope err cruise/top | share>1k err top | level err idle/cruise/top | round trip: median pct, p90, top3, spearman');
  for (const s in res.Q) { const q = res.Q[s], r = res.rank[s] || {}; console.log([s, q.n, ['idle', 'cruise', 'top'].map(a => q.oHit[a] ? q.oHit[a].join('/') : '-').join(' '), f(q.err.burble_idle) + ' ' + f(q.err.burble_cruise), f(q.err.slope_cruise) + ' ' + f(q.err.slope_top), f(q.err.hf_top), ['idle', 'cruise', 'top'].map(a => f(q.err['la_' + a])).join(' '), r.n ? [(100 * r.medPct).toFixed(0) + '%', (100 * r.p90).toFixed(0) + '%', r.top3 + '/' + r.n, r.spear.toFixed(2)].join(' ') : '-'].join(' | ')); }
  console.log('presets spearman: ' + JSON.stringify(res.pre));
  for (const k in res.dims) console.log('dim ' + k + ': ' + Object.entries(res.dims[k]).map(([s, z]) => s + ' n' + z.n + ' order-change ' + z.oChg.join('/') + ' order ' + z.oRight.join('/') + ' sign ' + Object.entries(z.sign).map(([q, v]) => q + v.join('/')).join(',') + ' mae ' + JSON.stringify(z.mae)).join(' || '));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
