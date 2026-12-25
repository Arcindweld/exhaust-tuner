/* System Builder: the shop's paperwork. The tube between flanges, mufflers and the like as the pieces it is welded from: which maker's bend
   each piece is cut out of, where the welds go, the clocking, what to buy. The same rules as the add-in's "Build mandrel tube"
   (fusion-addin/mandreltube.py and bendstock.py; web/tests/sys_shop.js holds the two to the same answers). mm and degrees. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, C = node ? require('./sys_core.js') : root.SysCore, B = node ? require('./bend_stock.js') : root.SysBends, V = C.V, IN = 25.4, R2 = Math.PI / 180;
  const GENERIC = 'Any maker (45, 90 and 180)', ORDER = 'Bent to order at my angles', FIRST = ['JMD Tubes', 'Stainless Bros', 'Vibrant', 'Alucon'], ANG = 0.5, CLR = 0.03 * IN, KERF = 0.0625 * IN, SHARE = 1.5, TRIM = 0.25 * IN, WELD_LEG = 12.7;
  const makers = () => [GENERIC, ORDER].concat([...new Set(B.rows.map(r => r.maker))].sort((a, b) => (FIRST.indexOf(a) + 1 || 9) - (FIRST.indexOf(b) + 1 || 9) || (a < b ? -1 : 1)));
  const materials = m => { const h = new Set(B.rows.filter(r => m === GENERIC || m === ORDER || r.maker === m).map(r => r.mat)); return ['304 stainless', '321 stainless', 'mild steel', 'aluminum', 'titanium', 'inconel 625'].filter(x => h.has(x)); };
  const stock = (maker, mat, od, wall) => B.rows.filter(r => r.maker === maker && r.mat === mat && Math.abs(r.od - od / IN) <= 0.011 && !(wall && r.wall && Math.abs(r.wall - wall / IN) > 0.012)).map(r => { const c = v => v > 0 ? Math.max(0, v * IN - TRIM) : 0; return { maker: r.maker, pn: r.pn, clr: r.clr * IN, angle: r.angle, a: c(r.a), b: c(r.b), known: r.known }; });
  const radii = rows => rows.map(r => r.clr).sort((a, b) => a - b).reduce((o, v) => { if (!o.length || v - o[o.length - 1] > CLR) o.push(v); return o; }, []);
  /* how each bend [{angle, clr}] is got: {use: [{cut, rows, big}], legs, bad: [{i, why, radii}], notes} */
  function match(bends, maker, mat, od, wall, leg) {
    if (maker === ORDER) return { use: bends.map(() => ({ cut: false, rows: [], big: [] })), legs: bends.map(() => leg), bad: [], notes: [] };
    const rows = maker === GENERIC ? [] : stock(maker, mat, od, wall), use = [], legs = [], bad = [], notes = [], la = q => q.known ? q.a : leg;
    bends.forEach((b, i) => {
      const near = maker === GENERIC ? [45, 90, 180].map(a => ({ maker: '', pn: '', clr: b.clr, angle: a, a: leg, b: leg, known: false })) : rows.filter(q => Math.abs(q.clr - b.clr) <= CLR);
      const own = near.filter(q => Math.abs(q.angle - b.angle) <= ANG), big = near.filter(q => q.angle > b.angle + ANG); let u;
      if (own.length) { const top = own.reduce((m, q) => la(q) > la(m) || (la(q) === la(m) && q.b > m.b) ? q : m); u = { cut: false, rows: [top].concat(own.filter(q => q !== top)), big }; }
      else if (big.length) { const top = big.reduce((m, q) => la(q) > la(m) || (la(q) === la(m) && q.angle < m.angle) ? q : m); u = { cut: true, rows: big.filter(q => la(q) >= la(top) - 1).sort((x, y) => x.angle - y.angle), big }; }
      else { bad.push({ i, why: !rows.length && maker !== GENERIC ? 'tube' : !near.length ? 'radius' : 'angle', radii: radii(rows), max: near.length ? Math.max(...near.map(q => q.angle)) : 0 }); u = { cut: false, rows: [], big: [] }; }
      use.push(u); const q = u.rows[0]; legs.push(q ? la(q) : leg); if (q && maker !== GENERIC && !q.known) notes.push(maker + ' does not give the legs of ' + q.pn); });
    return { use, legs, bad, notes: [...new Set(notes)] };
  }
  /* segs: [{kind: 'line' | 'arc', length, radius, sweep}]; legs [[in, out]] per bend; as mandreltube.plan */
  function plan(segs, leg, least, legs) {
    const warn = [], bends = [], runs = [[]]; segs.forEach((s, i) => { if (s.kind === 'line') { runs[runs.length - 1].push(i); return; } bends.push({ seg: i, angle: s.sweep, clr: s.radius, in: 0, out: 0 }); runs.push([]); });
    const straights = []; legs = legs || bends.map(() => [leg, leg]);
    runs.forEach((run, k) => {
      const S = run.reduce((x, i) => x + segs[i].length, 0), a = k ? bends[k - 1] : null, b = k < bends.length ? bends[k] : null; let La = a ? legs[k - 1][1] : 0, Lb = b ? legs[k][0] : 0; const n = !!a + !!b;
      if (!n) { if (S > 1e-3) straights.push({ len: S, from: null, to: null }); return; }
      if (S < 1e-3) { if (n === 2) warn.push('Bends ' + k + ' and ' + (k + 1) + ' meet with no straight between them: the weld is right where both start to curve.'); return; }
      if (S <= La + Lb + 1e-5) {
        if (n === 1) { if (a) a.out = S; else b.in = S; return; }
        if (Math.min(La, Lb) >= S / 2 - 1e-5) a.out = b.in = S / 2; else { a.out = La <= Lb ? La : S - Lb; b.in = S - a.out; }
        if (Math.min(a.out, b.in) < WELD_LEG) warn.push('Only ' + both(Math.min(a.out, b.in)) + ' of straight on one side of the weld between bends ' + k + ' and ' + (k + 1) + '.'); return; }
      const spare = S - La - Lb; if (spare < least - 1e-5) { const cut = Math.min(least - spare, La + Lb), f = La + Lb > 1e-5 ? 1 - cut / (La + Lb) : 0; La *= f; Lb *= f; if (S - La - Lb < least - 1e-5) warn.push('A straight is only ' + both(S) + ' long.'); }
      if (a) a.out = La; if (b) b.in = Lb; straights.push({ len: S - La - Lb, from: a ? k - 1 : null, to: b ? k : null }); });
    return { bends, straights, warn };
  }
  function choose(segs, leg, least, legs, cut) {
    const n = cut.map((c, i) => c ? i : -1).filter(i => i >= 0); let best = null;
    for (let m = 0; m < 1 << Math.min(n.length, 10); m++) { const L = legs.map(v => [v, v]); n.forEach((i, j) => { L[i] = m >> Math.min(j, 9) & 1 ? [legs[i], 0] : [0, legs[i]]; }); const p = plan(segs, leg, least, L), k = [p.straights.length, p.warn.length, -Math.round(p.bends.reduce((a, q) => a + q.in + q.out, 0) * 100) / 100]; if (!best || less(k, best.k)) best = { k, p }; }
    return best.p;
  }
  const less = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
  function pieces(pl, turns) {
    const out = []; for (let i = 0; i <= pl.bends.length; i++) { pl.straights.forEach(s => { if (s.to === i || (s.to === null && i === pl.bends.length)) out.push({ kind: 'Straight', len: s.len }); }); if (i < pl.bends.length) { const q = pl.bends[i]; out.push({ kind: 'Bend', ref: i, angle: q.angle, clr: q.clr, in: q.in, out: q.out, turn: turns ? turns[i] : null, len: q.in + q.out + q.clr * q.angle * R2 }); } }
    out.forEach((q, i) => { q.no = i + 1; }); return out;
  }
  function fits(q, group, leg) {
    const legs = group.map(p => Math.max(p.in, p.out)).filter(v => v > 1e-5).sort((a, b) => b - a), have = (q.known ? [q.a, q.b] : [leg, leg]).sort((a, b) => b - a); if (legs.length > 2 || legs.some((l, i) => l > have[i] + 1e-5)) return null;
    const over = group.reduce((a, p) => a + p.angle, 0) + KERF / q.clr / R2 * (group.length - 1) - q.angle; if (over > (group.length === 1 ? ANG : SHARE)) return null; return group.length > 1 ? Math.max(0, over) / group.length : 0;
  }
  /* the fewest bends that give all the pieces: [{row, parts: [name], short, left}] */
  function buy(items, leg) {
    const out = [], loose = []; items.forEach(q => { if (!q.rows.length) out.push({ row: null, parts: [q.name], short: 0, left: 0 }); else if (q.in > 1e-5 && q.out > 1e-5) { const w = [q.in, q.out].sort((a, b) => a - b), ok = r => { const h = (r.known ? [r.a, r.b] : [leg, leg]).sort((a, b) => a - b); return w[0] <= h[0] + 1e-5 && w[1] <= h[1] + 1e-5; }; out.push({ row: q.rows.find(ok) || q.rows[0], parts: [q.name], short: 0, left: 0 }); } else loose.push(Object.assign({}, q, { all: q.rows.concat((q.big || []).filter(r => !q.rows.includes(r))) })); });
    const pick = g => { let best = null; g[0].all.forEach(r => { if (g.some(x => Math.abs(r.clr - x.clr) > CLR)) return; const s = fits(r, g, leg); if (s !== null && (!best || less([r.angle, r.a + r.b], [best.r.angle, best.r.a + best.r.b]))) best = { r, s }; }); return best; };
    loose.sort((a, b) => b.angle - a.angle); let best = null;
    const place = (i, G) => { if (best && G.length > best.k[0]) return; if (i === loose.length) { const got = G.map(pick), k = [G.length, got.reduce((a, x) => a + x.r.angle, 0), got.reduce((a, x) => a + x.s, 0)]; if (!best || less(k, best.k)) best = { k, G: G.map((g, j) => ({ g: g.slice(), h: got[j] })) }; return; }
      for (const g of G) { g.push(loose[i]); if (pick(g)) place(i + 1, G); g.pop(); if (best && loose.length > 9) break; } G.push([loose[i]]); if (pick(G[G.length - 1])) place(i + 1, G); G.pop(); };
    if (loose.length) { place(0, []); best.G.forEach(({ g, h }) => { const left = h.r.angle - g.reduce((a, q) => a + q.angle, 0); out.push({ row: h.r, parts: g.map(q => q.name), short: h.s, left: left > 5 ? left : 0 }); }); }
    const rank = {}; items.forEach((q, i) => { rank[q.name] = i; }); out.forEach(o => o.parts.sort((a, b) => rank[a] - rank[b])); return out.sort((a, b) => rank[a.parts[0]] - rank[b.parts[0]]);
  }
  function bars(L, bar, cut) { bar = bar || 48 * IN; cut = cut === undefined ? 0.125 * IN : cut; const out = []; L.slice().sort((a, b) => b[1] - a[1]).forEach(([n, l]) => { const need = l + cut; let h = out.find(b => b.left >= need); if (!h) { h = { left: Math.max(bar, need), a: [] }; out.push(h); } h.left -= need; h.a.push(n); }); return { sticks: out.map(b => b.a), total: L.reduce((a, x) => a + x[1] + cut, 0) }; }
  const both = v => (v / IN).toFixed(3) + ' in (' + v.toFixed(1) + ' mm)';

  /* the plain tube of a system: every unbroken run of straights and bends of one size, [{name, od, parts, segs, turns, ends: [has a neighbour before, after]}] */
  function tubes(sys, L) {
    const by = {}, out = [], isT = q => q && ['straight', 'bend', 'tip', 'turndown'].includes(q.p.type), side = {}; L.parts.forEach(q => { by[q.p.id] = q; }); C.walk(sys, (p, par, k, rk) => { side[p.id] = { par, rk }; });
    L.parts.forEach(q => { if (!isT(q)) return; const up = side[q.p.id].par; if (up && isT(by[up.id])) return;
      const run = [q]; for (let c = q.p.kids[0]; c && isT(by[c.id]); c = c.kids[0]) run.push(by[c.id]); const last = run[run.length - 1], n = out.length, t = { name: 'Tube ' + (n < 26 ? String.fromCharCode(65 + n) : n + 1), od: q.od, parts: run.map(x => x.p.id), segs: [], turns: [], ends: [!!up || true, !!last.p.kids[0] || L.joins.some(j => j.side && j.joined && side[last.p.id].rk === j.id)] }; let nrm = null;
      run.forEach(x => { const p = x.p, e = x.ends[0] || x.end; if (p.type === 'straight' || p.type === 'tip') { const z = t.segs[t.segs.length - 1]; if (z && z.kind === 'line') { z.length += p.L; z.p1 = e.o; } else t.segs.push({ kind: 'line', length: p.L, p0: x.F.o, p1: e.o, t0: x.F.t, t1: x.F.t }); return; }
        if (p.ang < 0.5) { t.segs.push({ kind: 'line', length: x.L, p0: x.F.o, p1: e.o, t0: x.F.t, t1: e.t }); return; }
        const m = V.unit(V.cross(x.F.t, C.clockDir(x.F, x.roll === undefined ? p.roll : x.roll))); t.turns.push(nrm ? Math.atan2(V.dot(V.cross(nrm, m), x.F.t), V.dot(nrm, m)) / R2 : null); nrm = m; t.segs.push({ kind: 'arc', length: x.L, radius: p.clr, sweep: p.ang, p0: x.F.o, p1: e.o, t0: x.F.t, t1: e.t, part: p.id }); });
      out.push(t); });
    return out;
  }
  /* the whole job. o: {maker, material, wall, leg (typed), least, shrink (mm a weld takes up)} */
  function job(sys, L, o) {
    o = Object.assign({ maker: 'JMD Tubes', material: '304 stainless', leg: 101.6, least: 25.4, shrink: 0 }, o); const wall = sys.start.wall, T = tubes(sys, L), bad = [], sizes = {}, waste = {};
    T.forEach(t => { const arcs = t.segs.filter(s => s.kind === 'arc'), M = match(arcs.map(s => ({ angle: s.sweep, clr: s.radius })), o.maker, o.material, t.od, wall, o.leg); M.bad.forEach(b => bad.push(Object.assign({ part: arcs[b.i].part, od: t.od, clr: arcs[b.i].radius, angle: arcs[b.i].sweep }, b)));
      const main = Math.max(o.leg * (M.legs.length ? 0 : 1), ...M.legs.filter(v => v > 0), 0) || o.leg, pl = choose(t.segs, main, o.least, M.legs, M.use.map(u => u.cut)); t.pcs = pieces(pl, t.turns); t.use = M.use; t.warn = pl.warn.concat(M.notes.map(n => n + ': ' + both(o.leg) + ' is counted on. Check it before you order.'));
      // what each weld draws up: added to the straight on both sides of it, all of it to one side when the other is cut in the curve
      const n = t.pcs.length; t.pcs.forEach(q => { q.addIn = q.addOut = 0; }); const can = (q, e) => q.kind === 'Straight' || q[e] > 1e-5; if (o.shrink > 0) { t.pcs.forEach((q, i) => { const z = t.pcs[i + 1]; if (!z) return; const a = can(q, 'out'), b = can(z, 'in'); if (a && b) { q.addOut += o.shrink / 2; z.addIn += o.shrink / 2; } else if (a) q.addOut += o.shrink; else if (b) z.addIn += o.shrink; else t.warn.push('Pieces ' + q.no + ' and ' + z.no + ' meet in the curve, so there is no straight to add the weld shrink to.'); }); if (n && t.ends[0] && can(t.pcs[0], 'in')) t.pcs[0].addIn += o.shrink / 2; if (n && t.ends[1] && can(t.pcs[n - 1], 'out')) t.pcs[n - 1].addOut += o.shrink / 2; }
      (sizes[t.od.toFixed(2)] = sizes[t.od.toFixed(2)] || []).push(t); });
    const list = Object.values(sizes).map(ts => { const items = [], straights = []; ts.forEach(t => t.pcs.forEach(q => { q.name = t.name.replace('Tube ', '') + q.no; if (q.kind === 'Straight') straights.push([q.name, q.len + q.addIn + q.addOut]); else { const u = t.use[q.ref]; items.push({ name: q.name, angle: q.angle, clr: q.clr, in: q.in, out: q.out, rows: u.rows, big: u.big, q }); } }));
      const got = buy(items, o.leg); got.forEach(g => g.parts.forEach(n => { const q = items.find(x => x.name === n).q; q.row = g.row; q.shared = g.parts.filter(x => x !== n); q.waste = g.row && g.row.angle - q.angle > ANG ? g.row.angle - q.angle : 0; })); return { od: ts[0].od, got, straights, bars: bars(straights) }; });
    return { tubes: T, list, bad, wall, o, waste };
  }
  /* the welds of one tube: [{a, b, turn, way, round}], as shopsheet.weld_rows */
  function welds(pcs, od) { let seen = false; return pcs.slice(1).map((q, i) => { const p = pcs[i]; seen = seen || p.kind === 'Bend'; let t = q.kind === 'Bend' && seen ? q.turn : null; if (t !== null && t !== undefined) t = ((t + 180) % 360 + 360) % 360 - 180; else t = null; return { a: p.no, b: q.no, turn: t, way: t === null || Math.abs(t) < 0.05 ? null : Math.abs(t) > 179.95 ? 'either way' : t > 0 ? 'clockwise' : 'counterclockwise', round: t === null ? null : Math.abs(t) / 360 * Math.PI * od }; }); }
  const api = { GENERIC, ORDER, makers, materials, stock, radii, match, plan, choose, pieces, buy, bars, tubes, job, welds, both };
  root.SysShop = api; if (node) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
