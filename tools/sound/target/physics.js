// The physics-direction checks (docs/SOUND_TARGET_2026-11-22.md, "Round two"), on the benchmark's full wave runs, no new runs:
// (1) one part changed at a time from each base design (the benchmark's one-at-a-time pairs): what the wave model gives for
// the loudest line at the top (Hz, multiple of the firing tone), the burble at idle and cruise, the slope and the share above
// 1 kHz at the top, the level at the top; (2) the "deeper / higher" slider: the benchmark's designs ranked by the wave model
// (full runs) and by the short runs at each position, pitch only, and which parts the closest ten have.
//   node ../tools/sound/target/physics.js ENGINE OUTDIR      (from web/)  -> OUTDIR/physics_ENGINE.json and a summary
const L = require('./lib.js'); const fs = require('fs'); const path = require('path');
const [, , ENG, OUT] = process.argv;
const V = { v8: ['car', /2010–15 Chevrolet Camaro SS manual \(LS3\)/, 180], four: ['car', /2006–11 Honda Civic Si \(K20Z3\)/, 150], rs: ['bike', /Aprilia RS 660/, 80] }[ENG];
const meta = JSON.parse(fs.readFileSync(path.join(OUT, 'bench_' + ENG + '_meta.json'), 'utf8'));
const runs = {}; fs.readFileSync(path.join(OUT, 'bench_' + ENG + '.ndjson'), 'utf8').split('\n').filter(Boolean).forEach(l => { const o = JSON.parse(l); ((runs[o.k] = runs[o.k] || {})[o.m] = runs[o.k][o.m] || {})[o.a] = o.run; });
(async () => {
  const { b, pg } = await L.open(); await L.vehicle(pg, V[0], V[1], V[2]);
  const res = await pg.evaluate(([meta, runs]) => { const T = window.__tgt, X = meta.X, ok3 = r => r && ['idle', 'cruise', 'top'].every(a => r[a] && !r[a].err && r[a].la != null);
    const D = meta.list.filter(d => runs[d.k] && ok3(runs[d.k].f20)); D.forEach(d => { d.card = T.tgtModelCard(runs[d.k].f20, X.kf, 0.02, X.ft); d.sc = ok3(runs[d.k].r20) ? T.tgtModelCard(runs[d.k].r20, X.kf, 0.02, X.ft) : null; });
    const q = c => ({ fTop: c.anchors.top.dom.f, mTop: c.anchors.top.dom.ratio, fCru: c.anchors.cruise.dom.f, buI: c.anchors.idle.burble, buC: c.anchors.cruise.burble, slT: c.anchors.top.slope, hfT: c.anchors.top.hf, laT: c.la.top, laC: c.la.cruise });
    // every pair of designs that differ in one part only (the one-at-a-time designs and any others), from the first base's
    // value where one of the two has it
    const B0 = D.find(d => d.why === 'base0'), pairs = [], J = x => JSON.stringify(x);
    for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) { const P = D[i], Q = D[j], diff = Object.keys(P.dim).filter(k => J(P.dim[k]) !== J(Q.dim[k])); if (diff.length !== 1) continue; const k = diff[0];
      let [B, Vv] = B0 && J(Q.dim[k]) === J(B0.dim[k]) ? [Q, P] : [P, Q]; const a = q(B.card), z = q(Vv.card);
      pairs.push({ base: B === B0 ? 0 : B.why, dim: k, from: B.dim[k], to: Vv.dim[k], baseWords: B.words, d: Object.fromEntries(Object.keys(a).map(x => [x, z[x] - a[x]])), from_fTop: a.fTop, to_fTop: z.fTop }); }
    pairs.sort((a, b) => (a.dim < b.dim ? -1 : a.dim > b.dim ? 1 : 0));
    // the slider, pitch only
    const sl = []; const d0 = [...new Set(D.map(d => d.dim.d))].sort((x, y) => x - y);
    for (const p of [-2, -1, 0, 1, 2]) { const tg = T.tgtFromDesc(Object.assign({}, T.TGT.desc, { pitch: p, smooth: 0, bright: 0, lIdle: null, lCruise: null, lTop: null, droneOn: false, preset: '' })), w = { pitch: 1, emph: 1, burble: 0, bright: 0, loud: 0, drone: 0 };
      for (const src of ['card', 'sc']) { const r = D.filter(d => d[src]).map(d => ({ d, s: T.tgtScore(d[src], tg, w).total })).sort((x, y) => x.s - y.s || x.d.id - y.d.id).slice(0, 10).map(z => z.d), m = f => r.reduce((u, d) => u + f(d), 0) / r.length;
        sl.push({ p, src, n: r.length, fTop: m(d => d[src].anchors.top.dom.f), mult: m(d => d[src].anchors.top.dom.ratio), alt: r.filter(d => /alt/.test(d.dim.lay)).length, triy: r.filter(d => /triy/.test(d.dim.lay)).length, short: r.filter(d => /~short/.test(d.dim.lay)).length, long: r.filter(d => /~long/.test(d.dim.lay)).length,
          small: r.filter(d => d.dim.d === d0[0]).length, big: r.filter(d => d.dim.d === d0[d0.length - 1]).length, cone: r.filter(d => d.dim.cone).length, straight: r.filter(d => d.dim.muf === 'pk' || d.dim.muf === 'none' || /straight|glass/i.test(d.words.join(' '))).length, x: r.filter(d => d.dim.xo === 'x').length, h: r.filter(d => d.dim.xo === 'h').length, y: r.filter(d => d.dim.xo === 'y').length }); } }
    return { n: D.length, kf: X.kf, X, pairs, sl }; }, [meta, runs]);
  fs.writeFileSync(path.join(OUT, 'physics_' + ENG + '.json'), JSON.stringify(res, null, 1));
  const f = (v, n) => v == null || !Number.isFinite(v) ? '-' : (v >= 0 ? '+' : '') + v.toFixed(n == null ? 1 : n);
  console.log(ENG + ': ' + res.n + ' designs with full runs; one part at a time (wave model, change from the base):');
  console.log('base | part: from -> to | loudest line at top Hz (x firing) | burble idle, cruise dB | slope top dB/oct | share>1k top dB | level top, cruise dB(A)');
  res.pairs.forEach(p => console.log(p.base + ' | ' + p.dim + ': ' + JSON.stringify(p.from) + ' -> ' + JSON.stringify(p.to) + ' | ' + p.from_fTop.toFixed(0) + ' -> ' + p.to_fTop.toFixed(0) + ' (' + f(p.d.mTop, 2) + ') | ' + f(p.d.buI) + ', ' + f(p.d.buC) + ' | ' + f(p.d.slT) + ' | ' + f(p.d.hfT) + ' | ' + f(p.d.laT) + ', ' + f(p.d.laC)));
  console.log('slider (pitch only), closest 10 of the benchmark: position | ranked by | mean loudest line at top Hz (x firing) | 180 / TriY / short prim / long prim | smallest / biggest pipe | cone | straight-through or none | X / H / Y');
  res.sl.forEach(s => console.log(s.p + ' | ' + (s.src === 'card' ? 'full runs' : 'short runs') + ' | ' + s.fTop.toFixed(0) + ' (' + s.mult.toFixed(2) + ') | ' + [s.alt, s.triy, s.short, s.long].join(' / ') + ' | ' + s.small + ' / ' + s.big + ' | ' + s.cone + ' | ' + s.straight + ' | ' + [s.x, s.h, s.y].join(' / ')));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
