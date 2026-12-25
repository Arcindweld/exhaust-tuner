/* System Builder: the exhaust hot. Pure math, no page (tests/sys_heat.js).
   The pipes are a 3D frame of straight beam elements (Euler-Bernoulli, 6 movements a node), each grown by its own temperature, held
   where it bolts on and at its hangers: the flexibility method of pipe stress work. A bend is run as short chords, softened by the
   flexibility factor 1.65/h and its stress raised by 0.9/h^(2/3) (ASME B31.3 Appendix D; h = t R / r^2). mm, N, MPa, degrees C.

   SysHeat.run(sys, L, {temp(partId, x) -> metal C, strain(C) -> growth from the cold build, mat, hangers, wall}) ->
     {nodes, parts: {id: {T0, T1, grow, move: [start, end], smax}}, hangers: [{id, at, move, along, side, up, F, W}], flex, loads, worst} */
(function (root) {
  'use strict';
  const C = typeof module !== 'undefined' && module.exports ? require('./sys_core.js') : root.SysCore, V = C.V, G = 9.80665;
  const MAT = { ss304: { name: '304 stainless', E: 193000, nu: 0.29, rho: 8000, hot: 130, hotSrc: '321 stainless from 427 to 732 °C (Jacquet), the nearest hot yield on file for 304' },
    ss321: { name: '321 stainless', E: 193000, nu: 0.29, rho: 8000, hot: 130, hotSrc: 'yield from 427 to 732 °C (Jacquet)' }, mild: { name: 'mild steel', E: 200000, nu: 0.29, rho: 7870, hot: null, hotSrc: 'no hot yield on file for mild steel' } };
  /* what holds the pipe at a hanger: springs across, up and along the pipe, N/mm. A rubber strap hangs like a pendulum, so it is soft
     sideways; a tab in a grommet is a bush, about as stiff every way; a sliding rod does not hold along the pipe at all; a rigid one is a weld.
     The rubber's own figures are assumed: no maker prints one (docs/RESEARCH_DURABILITY_2026-11-23.md) */
  const HANG = { slide: { name: 'Rod sliding through a rubber', k: [15, 60, 0.5] }, strap: { name: 'Rubber strap, rod across the pipe', k: [8, 60, 8] }, tab: { name: 'Tab in a silicone grommet', k: [60, 60, 60] }, rigid: { name: 'Bolted solid', k: [1e5, 1e5, 1e5] } };
  const FLEX = 0.004;                // a lined bellows' stiffness against the plain tube's, bending and along: assumed, small enough not to matter

  /* symmetric positive definite solve, profile stored a full lower triangle: K x = B for several right sides (Cholesky) */
  function solve(K, n, B) {
    const L = K; for (let j = 0; j < n; j++) { let d = L[j * n + j]; for (let k = 0; k < j; k++) d -= L[j * n + k] ** 2; if (!(d > 0)) throw new Error('nothing holds the exhaust'); d = Math.sqrt(d); L[j * n + j] = d;
      for (let i = j + 1; i < n; i++) { let s = L[i * n + j]; const a = i * n, b = j * n; for (let k = 0; k < j; k++) s -= L[a + k] * L[b + k]; L[a + j] = s / d; } }
    return B.map(b => { const x = Float64Array.from(b); for (let i = 0; i < n; i++) { let s = x[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * x[k]; x[i] = s / L[i * n + i]; } for (let i = n - 1; i >= 0; i--) { let s = x[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k]; x[i] = s / L[i * n + i]; } return x; });
  }
  /* a beam between two points: its stiffness in its own axes, and the axes */
  function beam(a, b, sec) {
    const d = V.sub(b, a), l = V.len(d), x = V.mul(d, 1 / l), t = Math.abs(x[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0], y = V.unit(V.cross(t, x)), z = V.cross(x, y);
    const { E, A, I, J, Gm } = sec, k = new Float64Array(144), s = (i, j, v) => { k[i * 12 + j] = v; k[j * 12 + i] = v; }, ea = E * A / l, gj = Gm * J / l, c1 = 12 * E * I / l ** 3, c2 = 6 * E * I / l ** 2, c3 = 4 * E * I / l, c4 = c3 / 2;
    s(0, 0, ea); s(6, 6, ea); s(0, 6, -ea); s(3, 3, gj); s(9, 9, gj); s(3, 9, -gj);
    s(1, 1, c1); s(7, 7, c1); s(1, 7, -c1); s(1, 5, c2); s(1, 11, c2); s(5, 7, -c2); s(7, 11, -c2); s(5, 5, c3); s(11, 11, c3); s(5, 11, c4);
    s(2, 2, c1); s(8, 8, c1); s(2, 8, -c1); s(2, 4, -c2); s(2, 10, -c2); s(4, 8, c2); s(8, 10, c2); s(4, 4, c3); s(10, 10, c3); s(4, 10, c4);
    return { k, R: [x, y, z], l, ea };
  }
  const toG = (R, v, i) => [0, 1, 2].map(c => R[0][c] * v[i] + R[1][c] * v[i + 1] + R[2][c] * v[i + 2]), toL = (R, v, i) => [0, 1, 2].map(r => R[r][0] * v[i] + R[r][1] * v[i + 1] + R[r][2] * v[i + 2]);

  function run(sys, L, o) {
    const M = MAT[o.mat] || MAT.ss304, wall = sys.start.wall, nodes = [], els = [], at = {}, fix = [], byPart = {}, Gm = M.E / 2 / (1 + M.nu), hang = (o.hangers || []).filter(h => L.parts.some(q => q.p.id === h.on));
    const node = p => { const i = nodes.length; nodes.push(p); return i; };
    const section = (od, k) => { const r = (od - wall) / 2, A = 2 * Math.PI * r * wall, I = Math.PI * r ** 3 * wall; return { E: M.E * (k || 1), Gm: Gm * (k || 1), A, I, J: 2 * I, od, r }; };
    // a run of points (point, distance from the part's inlet) as elements of one part
    const line = (q, a, pts, sec, extra) => { let i = a; for (let j = 1; j < pts.length; j++) { if (V.len(V.sub(pts[j].o, nodes[i])) < 0.05) continue; const n = node(pts[j].o); els.push(Object.assign({ a: i, b: n, sec: pts[j].sec || sec, id: q.p.id, x0: pts[j - 1].x, x1: pts[j].x }, extra)); (byPart[q.p.id].n = byPart[q.p.id].n || []).push([n, pts[j].x]); i = n; } return i; };
    const inlet = q => { const p = q.F.o; return p; }, ends = {};
    // hangers cut the part they are on, so that they hold it at their own place
    const cuts = q => hang.filter(h => h.on === q.p.id).map(h => Math.max(0.02, Math.min(0.98, h.s)) * q.L);
    const joinAt = {}; L.joins.forEach(j => { joinAt[j.id] = j; });
    const pointAt = (q, x) => { const p = q.p; if (p.type === 'bend' || p.type === 'pie' || p.type === 'turndown') { const th = Math.min(1, x / q.L) * p.ang * Math.PI / 180, d = C.clockDir(q.F, q.roll === undefined ? p.roll : q.roll); return V.add(q.F.o, V.add(V.mul(q.F.t, p.clr * Math.sin(th)), V.mul(d, p.clr * (1 - Math.cos(th))))); } return V.add(q.F.o, V.mul(q.F.t, x)); };
    const side = {}; C.walk(sys, (p, par, k, rk) => { side[p.id] = { par, k, rk }; });
    L.parts.forEach(q => {
      const p = q.p, s = side[p.id], from = s.par ? s.par.id + '/' + s.k : 'root/' + s.rk; let a = ends[from]; if (a === undefined) { a = node(inlet(q)); if (!s.par) fix.push({ n: a, F: q.F, rk: s.rk }); }
      byPart[p.id] = { q, a, n: [[a, 0]] };
      if (p.type === 'split' || p.type === 'merge') {
        const W = p.type === 'split' ? p.L * 0.2 : p.L * 0.8 / Math.cos(p.ang * Math.PI / 180), mid = V.add(q.F.o, V.mul(q.F.t, W)), big = section(p.type === 'split' ? q.od : p.od2), legs = section(p.type === 'split' ? p.od2 : q.od), c = line(q, a, [{ o: q.F.o, x: 0 }, { o: mid, x: W }], p.type === 'split' ? big : legs);
        q.ends.forEach((e, i) => { ends[p.id + '/' + i] = line(q, c, [{ o: mid, x: W }, { o: e.o, x: q.L }], p.type === 'split' ? legs : big); });
        if (p.type === 'merge') { const j = joinAt[p.id], n = line(q, c, [{ o: mid, x: W }, { o: j.F.o, x: 0 }], legs); j.node = n; }
        return; }
      const bend = p.type === 'bend' || p.type === 'pie' || p.type === 'turndown', N = bend ? Math.max(2, Math.ceil(p.ang / 10)) : p.type === 'flex' ? 1 : Math.max(1, Math.ceil(q.L / 200)), xs = [0]; for (let i = 1; i <= N; i++) xs.push(q.L * i / N); cuts(q).forEach(x => xs.push(x)); xs.sort((x, y) => x - y);
      let sec = section(q.od), extra = {};
      if (bend) { const h = wall * p.clr / sec.r ** 2, k = Math.max(1, (p.type === 'pie' ? 1.52 / Math.pow(h, 5 / 6) : 1.65 / h)); sec = Object.assign({}, sec, { I: sec.I / k }); extra = { sif: Math.max(1, 0.9 / Math.pow(h, 2 / 3)), I0: section(q.od).I }; }
      else if (p.type === 'flex') { sec = section(q.od, FLEX); extra = { flex: true }; }
      else if (p.type === 'reducer') sec = section((q.od + p.od2) / 2); else if (p.type === 'cat' || p.type === 'muffler') sec = section(p.D);
      ends[p.id + '/0'] = line(q, a, xs.map(x => ({ o: pointAt(q, x), x })), sec, extra);
    });
    L.joins.forEach(j => { if (!j.joined || !j.side || !j.side.root) return; let p = j.side.root; while (p.kids[0]) p = p.kids[0]; const e = ends[p.id + '/0']; if (e !== undefined && j.node !== undefined) els.push({ a: e, b: j.node, tie: true }); });

    const n = nodes.length * 6, K = new Float64Array(n * n), Ft = new Float64Array(n), Fw = new Float64Array(n), add = (i, j, v) => { K[i * n + j] += v; };
    let mass = 0; const load = (i, w) => { Fw[i * 6 + 2] -= w; mass += w / G; };
    const BIG = 1e7;
    els.forEach(e => {
      if (e.tie) { for (let c = 0; c < 6; c++) { const k = c < 3 ? BIG : BIG * 1e3; add(e.a * 6 + c, e.a * 6 + c, k); add(e.b * 6 + c, e.b * 6 + c, k); add(e.a * 6 + c, e.b * 6 + c, -k); add(e.b * 6 + c, e.a * 6 + c, -k); } return; }
      const b = beam(nodes[e.a], nodes[e.b], e.sec); e.bm = b; const T = (o.temp(e.id, e.x0) + o.temp(e.id, e.x1)) / 2; e.T = T; e.eps = o.strain(T); const idx = [0, 1, 2, 3, 4, 5].map(c => e.a * 6 + c).concat([0, 1, 2, 3, 4, 5].map(c => e.b * 6 + c));
      // R' k R, block by block
      for (let I = 0; I < 4; I++) for (let J = 0; J < 4; J++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { let v = 0; for (let m = 0; m < 3; m++) for (let q = 0; q < 3; q++) v += b.R[m][r] * b.k[(I * 3 + m) * 12 + J * 3 + q] * b.R[q][c]; add(idx[I * 3 + r], idx[J * 3 + c], v); }
      const f = b.ea * e.eps * b.l; for (let c = 0; c < 3; c++) { Ft[idx[c]] -= f * b.R[0][c]; Ft[idx[6 + c]] += f * b.R[0][c]; }
      const w = 2 * Math.PI * (e.sec.od - wall) / 2 * wall * b.l * M.rho * 1e-9 * G; load(e.a, w / 2); load(e.b, w / 2); });
    // what a muffler or a converter weighs beyond its shell, when it is given
    L.parts.forEach(q => { const kg = +q.p.kg || 0; if (kg > 0) { const s = byPart[q.p.id].n, w = kg * G; load(s[0][0], w / 2); load(s[s.length - 1][0], w / 2); } });
    fix.forEach(f => { for (let c = 0; c < 6; c++) add(f.n * 6 + c, f.n * 6 + c, c < 3 ? BIG : BIG * 1e3); });
    const out = hang.map(h => { const q = byPart[h.on].q, x = Math.max(0.02, Math.min(0.98, h.s)) * q.L, best = byPart[h.on].n.reduce((m, y) => Math.abs(y[1] - x) < Math.abs(m[1] - x) ? y : m), p = nodes[best[0]], x2 = Math.min(q.L, x + 1), x1 = Math.max(0, x - 1), t = V.unit(V.sub(pointAt(q, x2), pointAt(q, x1))), k = (HANG[h.kind] || HANG.slide).k;
      let up = V.sub([0, 0, 1], V.mul(t, t[2])); up = V.len(up) < 0.1 ? V.unit(V.sub([1, 0, 0], V.mul(t, t[0]))) : V.unit(up); const across = V.cross(t, up), ax = [across, up, t]; ax.forEach((d, i) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) add(best[0] * 6 + r, best[0] * 6 + c, k[i] * d[r] * d[c]); }); return { id: h.id, on: h.on, s: h.s, kind: h.kind, n: best[0], p, ax, k }; });
    const [ut, uw] = solve(K, n, [Ft, Fw]), mv = (u, i) => [u[i * 6], u[i * 6 + 1], u[i * 6 + 2]];
    out.forEach(h => { const m = mv(ut, h.n), g = mv(uw, h.n); h.move = m; h.across = V.dot(m, h.ax[0]); h.up = V.dot(m, h.ax[1]); h.along = V.dot(m, h.ax[2]); h.size = V.len(m); h.weight = -h.k[1] * V.dot(g, h.ax[1]) * h.ax[1][2]; h.push = Math.hypot(...h.ax.map((d, i) => h.k[i] * V.dot(m, d))); h.sag = -g[2]; });
    // forces in each piece: expansion alone and weight alone, the stress at its two ends
    const parts = {}, flex = {}; let worst = null;
    const inside = (e, u, th) => { const b = e.bm, v = [toL(b.R, u, e.a * 6), toL(b.R, u, e.a * 6 + 3), toL(b.R, u, e.b * 6), toL(b.R, u, e.b * 6 + 3)].flat(), f = new Float64Array(12); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) f[i] += b.k[i * 12 + j] * v[j]; if (th) { const t = b.ea * e.eps * b.l; f[0] += t; f[6] -= t; } return f; };
    els.forEach(e => { if (e.tie) return; const P = parts[e.id] = parts[e.id] || { smax: 0, T0: e.T, T1: e.T, grow: 0 }; P.T1 = e.T; P.grow += e.eps * e.bm.l; if (e.flex) return; const f = inside(e, ut, true), Z = (e.I0 || e.sec.I) / (e.sec.od / 2), s = Math.max(...[0, 6].map(i => Math.sqrt((Math.abs(f[i]) / e.sec.A + (e.sif || 1) * Math.hypot(f[i + 4], f[i + 5]) / Z) ** 2 + (f[i + 3] / Z) ** 2))); if (s > P.smax) P.smax = s; if (!worst || s > worst.s) worst = { s, id: e.id }; });
    L.parts.forEach(q => { const b = byPart[q.p.id], a = b.n[0][0], z = b.n[b.n.length - 1][0], P = parts[q.p.id]; if (!P) return; P.move = [mv(ut, a), mv(ut, z)]; P.pts = b.n.map(x => ({ x: x[1], m: mv(ut, x[0]) })).sort((x, y) => x.x - y.x);
      if (q.p.type === 'flex') { const d = V.sub(P.move[1], P.move[0]), al = V.dot(d, q.F.t), r = V.sub([ut[z * 6 + 3], ut[z * 6 + 4], ut[z * 6 + 5]], [ut[a * 6 + 3], ut[a * 6 + 4], ut[a * 6 + 5]]), lat = V.len(V.sub(d, V.mul(q.F.t, al))); flex[q.p.id] = { along: al, across: lat, angle: V.len(r) * 180 / Math.PI, L: q.p.L, bent: Math.max(V.len(r), 2 * lat / q.p.L) * 180 / Math.PI }; } });
    const loads = fix.map(f => { const F = [0, 1, 2].map(c => -BIG * ut[f.n * 6 + c]), m = [3, 4, 5].map(c => -BIG * 1e3 * ut[f.n * 6 + c]), Wz = [0, 1, 2].map(c => -BIG * uw[f.n * 6 + c]), Wm = [3, 4, 5].map(c => -BIG * 1e3 * uw[f.n * 6 + c]); return { rk: f.rk, F: V.len(F), M: V.len(m) / 1000, W: V.len(Wz), WM: V.len(Wm) / 1000 }; });
    const tips = L.open.map(e => { const id = e.par, P = id && parts[id]; return { par: id, move: P ? P.move[1] : [0, 0, 0] }; });
    return { parts, hangers: out, flex, loads, worst, tips, mass, mat: M, moveAt: (id, x) => { const P = parts[id]; if (!P || !P.pts) return [0, 0, 0]; const a = P.pts; let i = 1; while (i < a.length - 1 && a[i].x < x) i++; if (a.length < 2) return a[0].m; const u = Math.max(0, Math.min(1, (x - a[i - 1].x) / Math.max(1e-9, a[i].x - a[i - 1].x))); return V.add(a[i - 1].m, V.mul(V.sub(a[i].m, a[i - 1].m), u)); } };
  }
  /* the layout as it stands hot: every ring moved with the pipe under it (k: how many times over, for looking at) */
  function hotLayout(L, H, k) {
    k = k || 1; return Object.assign({}, L, { parts: L.parts.map(q => Object.assign({}, q, { tubes: q.tubes.map(T => { let x = 0, last = null; return T.map((e, i) => { if (last && !(q.p.type === 'split' || q.p.type === 'merge')) x += V.len(V.sub(e.o, last)); last = e.o; const f = q.p.type === 'split' || q.p.type === 'merge' ? V.dot(V.sub(e.o, q.F.o), q.F.t) : x; return Object.assign({}, e, { o: V.add(e.o, V.mul(H.moveAt(q.p.id, Math.max(0, Math.min(q.L, f))), k)) }); }); }) })) });
  }
  /* what a hanger has to allow, from how far its place moves (mm) and the room wanted on top.
     strap: a strap of spacing s between its holes swings to asin(d / s) and lifts by s - sqrt(s^2 - d^2); held to 20 degrees */
  function room(h, spare, o) {
    o = Object.assign({ bolt: 10, strap: 38, rod: 25 }, o); const al = Math.abs(h.along), sw = Math.hypot(h.across, h.along), side = Math.hypot(h.across, h.up), r = { al, side, sw };
    r.rodPast = al + 2 * spare; r.rodSet = -h.along / 2;                       // the rod's straight end, on top of the rubber's own width; where to sit it cold, so it is centred halfway
    r.slot = o.bolt + al + 2 * spare; r.need = Math.hypot(al, side) + spare; r.strap = Math.sqrt(sw * sw) / Math.sin(20 * Math.PI / 180); r.swing = sw < o.strap ? Math.asin(sw / o.strap) * 180 / Math.PI : 90;
    r.best = al <= 3 && side <= 3 ? 'tab' : 'slide'; return r;
  }
  /* the longest distance between hangers that keeps the pipe's first bending between them over f Hz (a simply supported tube) */
  function span(od, wall, mat, f) { const M = MAT[mat] || MAT.ss304, r = (od - wall) / 2, I = Math.PI * r ** 3 * wall, m = 2 * Math.PI * r * wall * M.rho * 1e-9; return Math.sqrt(Math.PI / 2 / f * Math.sqrt(M.E * 1000 * I / m)); }   // mm: E in N/mm2 = 1000 kg/(mm s2)
  /* somewhere sensible to start: each side of every muffler, near every tip, and none farther apart than the span */
  function place(sys, L, mat, f) {
    const out = [], runs = {}; L.parts.forEach(q => { const k = q.bank + ':' + q.path.map(x => x.join('.')).join(); (runs[k] = runs[k] || []).push(q); });
    Object.values(runs).forEach(R => { const from = R[0].dist, to = R[R.length - 1].dist + R[R.length - 1].L, want = [], flexEnd = R.filter(q => q.p.type === 'flex').reduce((m, q) => Math.max(m, q.dist + q.L), from), lim = span(R[0].od, R[0].wall, mat, f || 42);
      R.forEach(q => { if (q.p.type === 'muffler') want.push(q.dist - 75, q.dist + q.L + 75); }); const last = R[R.length - 1]; if (C.TYPES[last.p.type].end || L.open.some(e => e.par === last.p.id)) want.push(to - 150);
      let X = want.filter(x => x > flexEnd + 50 && x < to - 20).sort((a, b) => a - b); X = X.filter((x, i) => !i || x - X[i - 1] > 200); let at = flexEnd; const all = []; X.concat([null]).forEach(x => { const stop = x === null ? to : x; while (stop - at > lim) { at += Math.min(lim, (stop - at) / Math.ceil((stop - at) / lim)); all.push(at); if (all.length > 40) break; } if (x !== null) { all.push(x); at = x; } });
      all.forEach(x => { let q = R.find(p => x >= p.dist && x < p.dist + p.L); const ok = p => p && ['straight', 'tip'].includes(p.p.type) && p.L > 40; if (!ok(q)) q = R.filter(ok).sort((a, b) => Math.min(Math.abs(a.dist - x), Math.abs(a.dist + a.L - x)) - Math.min(Math.abs(b.dist - x), Math.abs(b.dist + b.L - x)))[0]; if (!q) return; const s = Math.max(30 / q.L, Math.min(1 - 30 / q.L, (x - q.dist) / q.L)); if (!out.some(h => h.on === q.p.id && Math.abs(h.s - s) * q.L < 150)) out.push({ on: q.p.id, s: Math.max(0.05, Math.min(0.95, s)), kind: 'slide' }); }); });
    return out;
  }
  const api = { run, hotLayout, room, span, place, MAT, HANG, solve };
  root.SysHeat = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
