/* Build package for a loop resonator (a Herschel-Quincke loop on a straight-through pipe: the form candidate B is built
   in).  Writes, for any design from build_b.tloop() or the same fields:
     <out>/build_sheet.html        the sheet: every dimension in inches and mm, cut list, weld order, checks
     <out>/layout_full_size.dxf    full-size layout (pipe, saddle centres, loop centre-line and outline)
     <out>/saddle_wraps.dxf        the branch's fishmouth wrap and the pipe's hole wrap (print or cut, wrap round the tube)
     <out>/brace.dxf               the brace strap between pipe and loop, both ends coped
     <out>/jig_*.stl               tack-jig cradles (PETG / PA-CF), one closed shell each
     <out>/assembly_mockup.stl     the finished part as separate closed shells (a fit / look mock-up, NOT a print body)
     <out>/package.json            everything the sheet states, plus the jig release-check numbers
     node tools/resonator/package.js <outDir>      (builds candidate B-T: 2 in loop, 3 in CLR, on 2.5 in)
   Plastic is for jigs, mock-ups and intake-side versions only: never in the exhaust stream. */
'use strict';
const fs = require('fs'), path = require('path');
const R = require('./design.js'), B = require('./build_b.js');
const IN = R.IN, u = mm => (mm / IN).toFixed(3) + ' in (' + mm.toFixed(1) + ' mm)', u2 = mm => (mm / IN).toFixed(2) + ' in (' + mm.toFixed(0) + ' mm)';

/* ---------- geometry of the loop (x along the pipe, y out towards the loop, z up) ---------- */
function loopPath(d) {   // centre-line polyline of the loop with joint stations
  const Rb = d.RbIn * IN, r0 = d.r0, c = d.c, p = d.p, pts = [], st = [];
  const push = (x, y) => pts.push([x, y]);
  st.push({ name: 'saddle 1', x: 0, y: 0 });
  for (let y = 0; y <= r0; y += 2) push(0, y);
  st.push({ name: 'bend 1 start', x: 0, y: r0 });
  for (let k = 1; k <= 45; k++) { const a = k / 45 * Math.PI / 2; push(Rb - Rb * Math.cos(a), r0 + Rb * Math.sin(a)); }
  st.push({ name: 'bend 1 end', x: Rb, y: r0 + Rb });
  for (let k = 1; k <= 20; k++) push(Rb + p * k / 20, r0 + Rb);
  st.push({ name: 'bend 2 start', x: Rb + p, y: r0 + Rb });
  for (let k = 1; k <= 45; k++) { const a = Math.PI / 2 - k / 45 * Math.PI / 2; push(c - Rb + Rb * Math.cos(a), r0 + Rb * Math.sin(a)); }
  st.push({ name: 'bend 2 end', x: c, y: r0 });
  for (let y = r0 - 2; y >= 0; y -= 2) push(c, y);
  st.push({ name: 'saddle 2', x: c, y: 0 });
  return { pts, st };
}

/* ---------- DXF (R12 ASCII, mm) ---------- */
function dxf() {
  const E = [];
  const api = {
    line: (a, b, layer) => E.push(['LINE', layer || '0', `10\n${a[0].toFixed(4)}\n20\n${a[1].toFixed(4)}\n30\n0\n11\n${b[0].toFixed(4)}\n21\n${b[1].toFixed(4)}\n31\n0`]),
    poly: (pts, layer, closed) => { for (let i = 0; i + 1 < pts.length; i++) api.line(pts[i], pts[i + 1], layer); if (closed) api.line(pts[pts.length - 1], pts[0], layer); },
    circle: (c, r, layer) => E.push(['CIRCLE', layer || '0', `10\n${c[0].toFixed(4)}\n20\n${c[1].toFixed(4)}\n30\n0\n40\n${r.toFixed(4)}`]),
    text: (p, h, s, layer) => E.push(['TEXT', layer || 'TEXT', `10\n${p[0].toFixed(3)}\n20\n${p[1].toFixed(3)}\n30\n0\n40\n${h}\n1\n${s}`]),
    out: () => '0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n' + E.map(([t, l, b]) => `0\n${t}\n8\n${l}\n${b}\n`).join('') + '0\nENDSEC\n0\nEOF\n',
  };
  return api;
}
function offsetPolyline(pts, off) {   // offset a polyline sideways (left normal) by off
  return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty); return [p[0] - ty / L * off, p[1] + tx / L * off]; });
}

/* ---------- meshes ---------- */
function mesh() { return { v: [], f: [] }; }
function addV(m, p) { m.v.push(p); return m.v.length - 1; }
function earClip(poly) {   // simple polygon (CCW) -> triangles of indices
  const idx = poly.map((_, i) => i), tris = [];
  const area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inside = (p, a, b, c) => area(a, b, p) >= 0 && area(b, c, p) >= 0 && area(c, a, p) >= 0;
  let guard = 0;
  while (idx.length > 3 && guard++ < 10000) {
    let cut = false;
    for (let k = 0; k < idx.length; k++) {
      const i0 = idx[(k + idx.length - 1) % idx.length], i1 = idx[k], i2 = idx[(k + 1) % idx.length];
      const a = poly[i0], b = poly[i1], c = poly[i2];
      if (area(a, b, c) <= 1e-12) continue;
      if (idx.some(j => j !== i0 && j !== i1 && j !== i2 && inside(poly[j], a, b, c))) continue;
      tris.push([i0, i1, i2]); idx.splice(k, 1); cut = true; break;
    }
    if (!cut) throw new Error('ear clipping failed');
  }
  tris.push([idx[0], idx[1], idx[2]]);
  return tris;
}
/* sweep a closed 2-D profile (CCW in (u, w)) along frames [{o, nU, nW}] : point = o + u nU + w nW; caps at both ends */
function sweep(m, prof, frames) {
  const N = prof.length, rings = frames.map(fr => prof.map(([uu, ww]) => addV(m, [0, 1, 2].map(k => fr.o[k] + uu * fr.nU[k] + ww * fr.nW[k]))));
  for (let s = 0; s + 1 < rings.length; s++) for (let i = 0; i < N; i++) {
    const a = rings[s][i], b = rings[s][(i + 1) % N], c = rings[s + 1][(i + 1) % N], d = rings[s + 1][i];
    m.f.push([a, b, c]); m.f.push([a, c, d]);
  }
  const tri = earClip(prof);
  for (const [i, j, k] of tri) { m.f.push([rings[0][k], rings[0][j], rings[0][i]]); const L = rings[rings.length - 1]; m.f.push([L[i], L[j], L[k]]); }
  return m;
}
function fixOrientation(m) {   // make the shell's normals point out (signed volume > 0)
  let vol = 0; for (const [a, b, c] of m.f) { const A = m.v[a], Bv = m.v[b], Cv = m.v[c]; vol += (A[0] * (Bv[1] * Cv[2] - Bv[2] * Cv[1]) - A[1] * (Bv[0] * Cv[2] - Bv[2] * Cv[0]) + A[2] * (Bv[0] * Cv[1] - Bv[1] * Cv[0])) / 6; }
  if (vol < 0) m.f = m.f.map(([a, b, c]) => [a, c, b]);
  return Math.abs(vol);
}
function tubeShell(m, frames, ro, ri, N) {   // hollow tube along frames: outer, inner, end rings
  const ring = r => Array.from({ length: N }, (_, i) => [r * Math.cos(2 * Math.PI * i / N), r * Math.sin(2 * Math.PI * i / N)]);
  const O = frames.map(fr => ring(ro).map(([a, b]) => addV(m, [0, 1, 2].map(k => fr.o[k] + a * fr.nU[k] + b * fr.nW[k]))));
  const I = frames.map(fr => ring(ri).map(([a, b]) => addV(m, [0, 1, 2].map(k => fr.o[k] + a * fr.nU[k] + b * fr.nW[k]))));
  for (let s = 0; s + 1 < frames.length; s++) for (let i = 0; i < N; i++) { const j = (i + 1) % N;
    m.f.push([O[s][i], O[s][j], O[s + 1][j]], [O[s][i], O[s + 1][j], O[s + 1][i]]);
    m.f.push([I[s][i], I[s + 1][j], I[s][j]], [I[s][i], I[s + 1][i], I[s + 1][j]]); }
  const L = frames.length - 1;
  for (let i = 0; i < N; i++) { const j = (i + 1) % N;
    m.f.push([O[0][i], I[0][j], O[0][j]], [O[0][i], I[0][i], I[0][j]]);
    m.f.push([O[L][i], O[L][j], I[L][j]], [O[L][i], I[L][j], I[L][i]]); }
  return m;
}
function framesAlong(pts3, up) {   // frames on a 3-D polyline; nW = up projected, nU = nW x t
  return pts3.map((p, i) => { const a = pts3[Math.max(0, i - 1)], b = pts3[Math.min(pts3.length - 1, i + 1)];
    let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const L = Math.hypot(...t); t = t.map(x => x / L);
    const dot = up[0] * t[0] + up[1] * t[1] + up[2] * t[2]; let w = up.map((x, k) => x - dot * t[k]); const lw = Math.hypot(...w); w = w.map(x => x / lw);
    const nU = [w[1] * t[2] - w[2] * t[1], w[2] * t[0] - w[0] * t[2], w[0] * t[1] - w[1] * t[0]];
    return { o: p, nU, nW: w, t }; });
}
function stl(m, name) {
  const L = ['solid ' + name];
  for (const [a, b, c] of m.f) { const A = m.v[a], Bv = m.v[b], Cv = m.v[c], u1 = [0, 1, 2].map(k => Bv[k] - A[k]), v1 = [0, 1, 2].map(k => Cv[k] - A[k]);
    let n = [u1[1] * v1[2] - u1[2] * v1[1], u1[2] * v1[0] - u1[0] * v1[2], u1[0] * v1[1] - u1[1] * v1[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
    L.push(`facet normal ${n.map(x => x.toExponential(6)).join(' ')}\n outer loop\n${[A, Bv, Cv].map(p => '  vertex ' + p.map(x => x.toFixed(5)).join(' ')).join('\n')}\n endloop\nendfacet`); }
  L.push('endsolid ' + name); return L.join('\n') + '\n';
}
/* release check: closed manifold (every edge used by exactly two faces, in opposite directions), one shell, Euler 2 */
function manifoldCheck(m) {
  const E = new Map();
  for (const [a, b, c] of m.f) for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = p + ',' + q; E.set(k, (E.get(k) || 0) + 1); }
  let bad = 0, dup = 0; for (const [k, n] of E) { const [p, q] = k.split(','); if (n > 1) dup++; if (!E.has(q + ',' + p)) bad++; }
  // connected components over faces
  const par = m.v.map((_, i) => i), find = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
  for (const [a, b, c] of m.f) { par[find(a)] = find(b); par[find(b)] = find(c); }
  const used = new Set(m.f.flat()), comps = new Set([...used].map(find));
  const V = used.size, Ecount = E.size / 2, F = m.f.length;
  return { openEdges: bad, repeatedEdges: dup, shells: comps.size, euler: V - Ecount + F, closed: bad === 0 && dup === 0 };
}
/* slice walk: contours of the shell cut by planes across the sweep direction; returns the count of contour loops and
   the cut area at each step (a groove or step shows as a jump in area or an extra loop) */
function sliceWalk(m, axis, from, to, step) {
  const out = [];
  for (let s = from; s <= to + 1e-9; s += step) {
    const segs = [];
    for (const [a, b, c] of m.f) {
      const I = [a, b, c], P = I.map(i => m.v[i]), d = P.map(p => p[axis] - s); let pin = null, pout = null;
      for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if ((d[i] < 0) !== (d[j] < 0)) {
        const [lo, hi] = I[i] < I[j] ? [i, j] : [j, i], t = d[lo] / (d[lo] - d[hi]), x = P[lo].map((v, k) => v + t * (P[hi][k] - v));   // the same point from both faces of the edge
        x.key = Math.min(I[i], I[j]) + '-' + Math.max(I[i], I[j]); if (d[i] < 0) pin = x; else pout = x; } }
      if (pin && pout) segs.push([pout, pin]);   // oriented by the face's winding, so the loops' signed areas add up
    }
    const ax = [0, 1, 2].filter(k => k !== axis);
    let area = 0; for (const [p, q] of segs) area += (p[ax[0]] * q[ax[1]] - q[ax[0]] * p[ax[1]]) / 2;
    // loops: chain segments by shared end points
    const key = p => p.key, adj = new Map();
    for (const [p, q] of segs) { for (const [x, y] of [[p, q], [q, p]]) { const k = key(x); if (!adj.has(k)) adj.set(k, []); adj.get(k).push(key(y)); } }
    const seen = new Set(); let loops = 0;
    for (const k of adj.keys()) { if (seen.has(k)) continue; loops++; const st = [k]; while (st.length) { const x = st.pop(); if (seen.has(x)) continue; seen.add(x); for (const y of adj.get(x)) st.push(y); } }
    out.push({ s, loops, area: Math.abs(area) });
  }
  return out;
}

/* ---------- the jig ----------
   Cradle blocks in the owner's preferred style: blocks that follow the tube path, each with an open U trough the tube
   drops into (0.4 mm clearance on the radius), the tube's centre 45 mm above the table, a clamp flange each side, kept
   at least 30 mm from every weld.  The blocks are placed on the full-size layout (layout_full_size.dxf, printed or
   laser-cut) and clamped. */
const JIG = { H0: 45, clr: 0.4, wall: 10, flange: 18, tf: 6, len: 40 };
function cradleProfile(odmm) {
  const rt = odmm / 2 + JIG.clr, ztop = JIG.H0 - 0.2 * rt, ue = Math.sqrt(rt * rt - (JIG.H0 - ztop) ** 2), W = rt + JIG.wall, Wb = W + JIG.flange;
  const arc = []; // from the right edge (ue, ztop) down round the bottom to (-ue, ztop): clockwise in (u, w), so walk it reversed for CCW later
  const a0 = Math.atan2(ztop - JIG.H0, ue), a1 = Math.atan2(ztop - JIG.H0, -ue);   // right edge angle (just below 0) down through -90 deg to the left edge (just above -180 deg)
  const NA = 48; for (let k = 0; k <= NA; k++) { const a = a0 + (a1 - a0) * k / NA; arc.push([rt * Math.cos(a), JIG.H0 + rt * Math.sin(a)]); }
  // CCW outline: bottom left -> bottom right -> flange -> block side up -> top right -> trough (right to left, through the bottom) -> top left -> down -> flange
  const P = [[-Wb, 0], [Wb, 0], [Wb, JIG.tf], [W, JIG.tf], [W, ztop]].concat(arc).concat([[-W, ztop], [-W, JIG.tf], [-Wb, JIG.tf]]);
  return { P, rt, ztop, W, Wb };
}
function cradleStraight(odmm, o, dir, len) {   // block centred at o (x, y on the table), axis dir
  const pr = cradleProfile(odmm), m = mesh(), n = 6, d = [dir[0], dir[1], 0], L = Math.hypot(d[0], d[1]); d[0] /= L; d[1] /= L;
  const frames = Array.from({ length: n + 1 }, (_, i) => { const s = -len / 2 + len * i / n; return { o: [o[0] + d[0] * s, o[1] + d[1] * s, 0], nU: [d[1], -d[0], 0], nW: [0, 0, 1] }; });
  sweep(m, pr.P, frames); fixOrientation(m); return { m, pr };
}
function cradleArc(odmm, centre, Rc, aMid, span) {   // block following an arc of radius Rc about centre (table plane)
  const pr = cradleProfile(odmm), m = mesh(), n = 16;
  const frames = Array.from({ length: n + 1 }, (_, i) => { const a = aMid - span / 2 + span * i / n, r = [Math.cos(a), Math.sin(a), 0];
    return { o: [centre[0] + Rc * r[0], centre[1] + Rc * r[1], 0], nU: r, nW: [0, 0, 1] }; });
  sweep(m, pr.P, frames); fixOrientation(m); return { m, pr };
}

/* ---------- saddle (90 deg branch onto a pipe) wraps ---------- */
function saddleWraps(rp, rb) {   // rp pipe outer radius, rb branch outer radius (cut to the outside: a tight fit-up for TIG)
  const N = 180, branch = [], hole = [];
  for (let i = 0; i <= N; i++) { const ph = 2 * Math.PI * i / N, s = rb * Math.sin(ph);
    branch.push([rb * ph, rp - Math.sqrt(rp * rp - s * s)]);                 // along the branch circumference, depth of the cut from the crown
    hole.push([rb * Math.cos(ph), rp * Math.asin(s / rp)]); }                 // on the pipe: axial, round the circumference
  return { branch, hole, depth: rp - Math.sqrt(rp * rp - rb * rb) };
}

/* ---------- build ---------- */
function build(outDir, d) {
  fs.mkdirSync(outDir, { recursive: true });
  const wall = R.WALL_16GA_IN * IN, pOD = 2.5 * IN, lOD = d.odIn * IN, Rb = d.RbIn * IN;
  const { pts, st } = loopPath(d);
  const stub = 101.6;                                 // 2.5 in pipe beyond each saddle centre (4 in): room for a cradle 30 mm clear of the saddle and for the slip joint [assumed]
  const pipeLen = d.c + 2 * stub;
  // checks the sheet states
  const gCold = R.gas(20), netCold = R.buildNet('bundle', d.geom, gCold, 0);
  const coldNotch = R.refineMax(netCold, 450, 620);
  const loopHalfWaveCold = gCold.c / (2 * (d.loopL + 2 * 0.6133 * (lOD - 2 * wall) / 2) / 1000);
  // tolerance: the notch against the loop's length and the spacing (numerical)
  const fAt = geom => R.refineMax(R.buildNet('bundle', geom, R.gas(d.gas), d.mSig), 650, 850).f;
  const f0 = fAt(d.geom), dl = 1;
  const gL = JSON.parse(JSON.stringify(d.geom)); gL.tubes[1].L += dl;
  const gC = JSON.parse(JSON.stringify(d.geom)); gC.tubes[0].L += dl; gC.tubes[1].L += dl;
  const cpmLoop = R.cents(fAt(gL), f0), cpmSpace = R.cents(fAt(gC), f0);
  const tolLoop = 10 / Math.abs(cpmLoop), tolSpace = 10 / Math.abs(cpmSpace);
  const rpmAt = [250, 300, 350, 400, 450].map(t => ({ tC: t, rpm: 4500 * R.gas(t).c / R.gas(d.gas).c }));
  const sw = saddleWraps(pOD / 2, lOD / 2);
  const gap = d.height - pOD / 2 - lOD / 2;           // surface to surface, pipe to the loop's straight
  // ----- DXF: layout -----
  const L = dxf();
  L.poly([[-stub, -pOD / 2], [d.c + stub, -pOD / 2]], 'PIPE'); L.poly([[-stub, pOD / 2], [d.c + stub, pOD / 2]], 'PIPE');
  L.poly([[-stub, -pOD / 2], [-stub, pOD / 2]], 'PIPE'); L.poly([[d.c + stub, -pOD / 2], [d.c + stub, pOD / 2]], 'PIPE');
  L.poly([[-stub - 20, 0], [d.c + stub + 20, 0]], 'CENTRE');
  L.poly(pts.map(p => [p[0], p[1] + 0]), 'CENTRE');
  L.poly(offsetPolyline(pts, lOD / 2).filter(p => p[1] >= pOD / 2 - 0.5), 'LOOP'); L.poly(offsetPolyline(pts, -lOD / 2).filter(p => p[1] >= pOD / 2 - 0.5), 'LOOP');
  for (const s of st) { L.circle([s.x, s.y], 2, 'MARKS'); L.text([s.x + 3, s.y + 3], 3, s.name, 'TEXT'); }
  L.text([-stub, -pOD / 2 - 14], 5, 'Loop resonator layout, FULL SIZE 1:1, mm. Saddle centres ' + d.c.toFixed(1) + ' mm (' + (d.c / IN).toFixed(3) + ' in) apart', 'TEXT');
  L.text([-stub, -pOD / 2 - 22], 4, 'Check: 100 mm scale bar below must measure 100 mm (3.937 in) when printed', 'TEXT');
  L.poly([[-stub, -pOD / 2 - 32], [-stub + 100, -pOD / 2 - 32]], 'MARKS');
  fs.writeFileSync(path.join(outDir, 'layout_full_size.dxf'), L.out());
  // ----- DXF: saddle wraps -----
  const S = dxf();
  S.poly(sw.branch, 'CUT'); S.poly([[0, 0], [0, -20]], 'MARKS'); S.poly([[sw.branch[sw.branch.length - 1][0], 0], [sw.branch[sw.branch.length - 1][0], -20]], 'MARKS');
  S.poly([[0, -20], [sw.branch[sw.branch.length - 1][0], -20]], 'MARKS');
  S.text([0, -30], 4, 'Branch fishmouth wrap: 2 in tube, wrap length ' + (Math.PI * lOD).toFixed(1) + ' mm = circumference; cut on the line; shortest at the ends and the middle (they sit along the pipe), longest at the quarter points (across the pipe)', 'TEXT');
  S.text([0, -37], 4, 'Cut depth crown to flank ' + sw.depth.toFixed(1) + ' mm (' + (sw.depth / IN).toFixed(3) + ' in)', 'TEXT');
  const hx = 0, hy = 70; S.poly(sw.hole.map(([a, b]) => [hx + a, hy + b]), 'CUT', true);
  S.text([hx - 30, hy - 40], 4, 'Pipe hole wrap (2.5 in pipe): axial x, around the pipe y; cut 1 mm inside for a tight fit', 'TEXT');
  fs.writeFileSync(path.join(outDir, 'saddle_wraps.dxf'), S.out());
  // ----- DXF: brace strap (16 ga, 1 in wide, ends coped to the two tubes) -----
  const Bx = dxf(), bw = 25.4, cope = (r, x0, sgn) => Array.from({ length: 21 }, (_, i) => { const y = -bw / 2 + bw * i / 20; return [x0 + sgn * (r - Math.sqrt(r * r - y * y)), y]; });
  const left = cope(pOD / 2, 0, -1), right = cope(lOD / 2, gap, 1).reverse();
  Bx.poly(left.concat(right), 'CUT', true);
  Bx.text([0, -bw / 2 - 8], 3.5, 'Brace strap 16 ga 304, ' + (gap / IN).toFixed(3) + ' in (' + gap.toFixed(1) + ' mm) between the tube surfaces, ends coped', 'TEXT');
  fs.writeFileSync(path.join(outDir, 'brace.dxf'), Bx.out());
  // ----- jig -----
  const jig = [];
  const pc = stub - JIG.len / 2;   // pipe cradles at the pipe's ends: their inner edge stub - len from the saddle centre
  jig.push(Object.assign({ name: 'jig_pipe_inlet', foot: { kind: 'line', x: -pc, y: 0 } }, cradleStraight(pOD, [-pc, 0], [1, 0], JIG.len)));
  jig.push(Object.assign({ name: 'jig_pipe_outlet', foot: { kind: 'line', x: d.c + pc, y: 0 } }, cradleStraight(pOD, [d.c + pc, 0], [1, 0], JIG.len)));
  jig.push(Object.assign({ name: 'jig_loop_bend1', foot: { kind: 'arc', c: [Rb, d.r0], a: Math.PI * 0.75 } }, cradleArc(lOD, [Rb, d.r0], Rb, Math.PI * 0.75, JIG.len / Rb)));
  jig.push(Object.assign({ name: 'jig_loop_bend2', foot: { kind: 'arc', c: [d.c - Rb, d.r0], a: Math.PI * 0.25 } }, cradleArc(lOD, [d.c - Rb, d.r0], Rb, Math.PI * 0.25, JIG.len / Rb)));
  // cradle footprints on the full-size layout (flange outline), so the blocks can be set on it
  for (const j of jig) {
    const pr = j.pr, f = j.foot;
    if (f.kind === 'line') L.poly([[f.x - JIG.len / 2, f.y - pr.Wb], [f.x + JIG.len / 2, f.y - pr.Wb], [f.x + JIG.len / 2, f.y + pr.Wb], [f.x - JIG.len / 2, f.y + pr.Wb]], 'JIG', true);
    else { const sp = JIG.len / Rb, arcPts = (r, a0, a1) => Array.from({ length: 13 }, (_, i) => { const a = a0 + (a1 - a0) * i / 12; return [f.c[0] + r * Math.cos(a), f.c[1] + r * Math.sin(a)]; });
      const o = arcPts(Rb + pr.Wb, f.a - sp / 2, f.a + sp / 2), n = arcPts(Rb - pr.Wb, f.a + sp / 2, f.a - sp / 2); L.poly(o.concat(n), 'JIG', true); }
    L.text([f.kind === 'line' ? f.x - JIG.len / 2 : f.c[0] + (Rb + pr.Wb + 4) * Math.cos(f.a), f.kind === 'line' ? f.y - pr.Wb - 6 : f.c[1] + (Rb + pr.Wb + 4) * Math.sin(f.a)], 3, j.name, 'TEXT');
  }
  fs.writeFileSync(path.join(outDir, 'layout_full_size.dxf'), L.out());
  const jigReport = [];
  for (const j of jig) {
    const chk = manifoldCheck(j.m);
    // slice walk along the block's own length (x for straight blocks, the angle for arc blocks: use z instead, across
    // the height, which crosses every face of a swept block) in 0.25 mm steps
    const zs = sliceWalk(j.m, 2, 0.05, j.pr.ztop - 0.05, 0.25);
    // straight blocks: also walk across the sweep (x) in 0.25 mm steps; every cut must be the profile, the same area
    let xs = null;
    if (j.name.includes('pipe')) { const xv = j.m.v.map(v => v[0]), x0 = Math.min(...xv), x1 = Math.max(...xv); const w = sliceWalk(j.m, 0, x0 + 0.1, x1 - 0.1, 0.25), ar = w.map(r => r.area);
      xs = { slices: w.length, loopsMax: Math.max(...w.map(r => r.loops)), areaMin: Math.min(...ar), areaMax: Math.max(...ar), profileArea: Math.abs(j.pr.P.reduce((acc, p, i, P) => acc + (p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1]) / 2, 0)) }; }
    const jumps = zs.filter((r, i) => i > 0 && Math.abs(r.area - zs[i - 1].area) > 0.5 * Math.max(1, zs[i - 1].area) && Math.abs(r.s - JIG.tf) > 0.3 && Math.abs(r.s - j.pr.ztop) > 0.3);
    const loopsMax = Math.max(...zs.map(r => r.loops));
    const fit = { troughR: j.pr.rt, tubeR: j.name.includes('pipe') ? pOD / 2 : lOD / 2, centreHeight: JIG.H0, cupDepth: JIG.H0 + j.pr.rt - j.pr.ztop };
    fs.writeFileSync(path.join(outDir, j.name + '.stl'), stl(j.m, j.name));
    jigReport.push({ name: j.name, faces: j.m.f.length, ...chk, slices: zs.length, sliceLoopsMax: loopsMax, areaJumps: jumps.length, across: xs, fit });
  }
  // ----- assembly mock-up (separate closed shells) -----
  const A = mesh();
  tubeShell(A, framesAlong([[-stub, 0, 0], [d.c + stub, 0, 0]].flatMap((p, i, arr) => i ? [p] : [p]), [0, 0, 1]), pOD / 2, pOD / 2 - wall, 48);
  const lp3 = pts.filter(p => p[1] >= pOD / 2 - 6).map(p => [p[0], p[1], 0]);
  tubeShell(A, framesAlong(lp3, [0, 0, 1]), lOD / 2, lOD / 2 - wall, 36);
  fs.writeFileSync(path.join(outDir, 'assembly_mockup.stl'), stl(A, 'loop_resonator_mockup'));
  const pkg = { design: { odIn: d.odIn, RbIn: d.RbIn, r0: d.r0, c: d.c, p: d.p, loopL: d.loopL, height: d.height, width: d.width, gas: d.gas, depth: d.depth, w6: d.w6, tl4: d.tl4, tl6: d.tl6, tl10: d.tl10 },
    pipeLen, stub, gap, coldNotch, loopHalfWaveCold, cpmLoop, cpmSpace, tolLoop, tolSpace, rpmAt, saddleDepth: sw.depth, jig: JIG, jigReport, stations: st };
  fs.writeFileSync(path.join(outDir, 'package.json'), JSON.stringify(pkg, null, 1));
  fs.writeFileSync(path.join(outDir, 'build_sheet.html'), sheet(pkg, d, pts));
  return pkg;
}

/* ---------- the sheet ---------- */
function sheet(k, d, pts) {
  const D = k.design, lOD = D.odIn * IN, pOD = 63.5, Rb = D.RbIn * IN;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const row = (a, b, c) => '<tr><td>' + a + '</td><td>' + b + '</td><td>' + (c || '') + '</td></tr>';
  // plan view SVG (mm, y up -> flip)
  const W = k.pipeLen + 40, H = D.height + lOD / 2 + pOD / 2 + 60, X = x => x + k.stub + 20, Y = y => H - 40 - (y + pOD / 2);
  const pl = pts.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ');
  const svg = `<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" role="img" aria-label="Plan view of the loop resonator">
<rect x="${X(-k.stub)}" y="${Y(pOD / 2)}" width="${k.pipeLen}" height="${pOD}" class="pipe"/>
<polyline points="${pl}" class="loop" style="stroke-width:${lOD}"/>
<polyline points="${pl}" class="cl"/>
<line x1="${X(-k.stub)}" x2="${X(D.c + k.stub)}" y1="${Y(0)}" y2="${Y(0)}" class="cl"/>
<line x1="${X(0)}" x2="${X(D.c)}" y1="${Y(-pOD / 2) + 18}" y2="${Y(-pOD / 2) + 18}" class="dim"/><text x="${X(D.c / 2)}" y="${Y(-pOD / 2) + 32}" class="t">c = ${(D.c / IN).toFixed(3)} in (${D.c.toFixed(1)} mm)</text>
<line x1="${X(D.c + k.stub) + 8}" x2="${X(D.c + k.stub) + 8}" y1="${Y(0)}" y2="${Y(D.height)}" class="dim"/><text x="${X(D.c + k.stub) - 4}" y="${Y(D.height / 2)}" class="t" text-anchor="end">${(D.height / IN).toFixed(2)} in (${D.height.toFixed(0)} mm)</text>
</svg>`;
  const jr = k.jigReport.map(j => row(esc(j.name), 'closed: ' + (j.closed ? 'yes' : 'NO') + ', shells ' + j.shells + ', Euler ' + j.euler + ', open edges ' + j.openEdges, 'slices ' + j.slices + ' at 0.25 mm: max loops ' + j.sliceLoopsMax + ', unexplained area jumps ' + j.areaJumps + '; trough R ' + j.fit.troughR.toFixed(2) + ' mm on a ' + j.fit.tubeR.toFixed(2) + ' mm tube')).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Loop Resonator Build</title>
<style>:root{--bg:#fff;--fg:#1d1d1f;--mut:#5f6368;--line:#d0d4d9;--acc:#b3541e;--pipe:#c9ced4;--loop:#e7b48f}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#16181b;--fg:#e8eaed;--mut:#9aa0a6;--line:#3a3f45;--acc:#f0a070;--pipe:#4a5058;--loop:#7a4a2c}}
:root[data-theme="dark"]{--bg:#16181b;--fg:#e8eaed;--mut:#9aa0a6;--line:#3a3f45;--acc:#f0a070;--pipe:#4a5058;--loop:#7a4a2c}
body{background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,sans-serif;margin:0;padding:16px;max-width:980px;margin:auto}
h1{font-size:1.5rem}h2{font-size:1.15rem;margin-top:1.6em;border-bottom:1px solid var(--line)}table{border-collapse:collapse;width:100%;font-size:14px}td,th{border-bottom:1px solid var(--line);padding:4px 6px;text-align:left;vertical-align:top}
.wrap{overflow-x:auto}.note{border-left:3px solid var(--acc);padding:6px 10px;margin:10px 0}svg{width:100%;height:auto;background:var(--bg)}.pipe{fill:var(--pipe)}.loop{fill:none;stroke:var(--loop);stroke-linecap:butt}.cl{fill:none;stroke:var(--fg);stroke-dasharray:6 4;stroke-width:1}.dim{stroke:var(--acc);stroke-width:1.5}.t{fill:var(--fg);font-size:13px}small{color:var(--mut)}</style></head><body>
<h1>Loop resonator (candidate B): build sheet</h1>
<p>A straight-through 2.5 in pipe with one 2 in loop beside it. The two paths meet again out of step and cancel the 5th harmonic of the firing tone at about 4,500 rpm (750 Hz), leaving the 4th and 6th: the fifth (3:2) above it. It is the patent bundle's two-path case built as one loop on the pipe, so the main path stays straight through.</p>
<div class="note"><b>Plastic prints are for the jig, mock-ups and intake-side versions only. Never put a printed part in the exhaust stream.</b> The finished part is 304 stainless, TIG welded and back-purged.</div>
<div class="note"><b>Measured vs assumed.</b> Measured: the car's engine orders (the owner's recordings, no-load holds). Assumed: the gas temperature at the resonator (350 C at 4,500 rpm under load: not measured), 16 ga wall, the end allowance at each saddle (0.3 d). The cold sweep below checks the last one before final welding.</div>
<h2>Space it needs (check against the car before cutting)</h2>
<div class="wrap"><table><tr><th>What</th><th>Size</th><th>Note</th></tr>
${row('Pipe section, end to end', u2(k.pipeLen), 'saddle centres ' + u(D.c) + ' apart plus ' + u2(k.stub) + ' of pipe each side for the slip joints')}
${row('Loop height above the pipe centre line', u2(D.height), 'to the loop\'s centre line; add ' + u2(lOD / 2) + ' to its outside')}
${row('Total width, pipe outside to loop outside', u2(D.width), 'the loop lies on one side of the pipe, in a plane through the pipe\'s axis')}
${row('Which side', 'any', 'clock the loop round the pipe to whichever side is clear (sideways or up into the tunnel); keep 1 in (25 mm) from the floor, tank, heat shields and lines; not downwards (ground clearance)')}
${row('Loop length along the pipe', u2(D.c + lOD), 'outside of bend to outside of bend')}
</table></div>
<figure>${svg}<figcaption><small>Plan view to scale (mm). Dashed: centre lines. The full-size layout is layout_full_size.dxf.</small></figcaption></figure>
<h2>What it should do</h2>
<div class="wrap"><table><tr><th>Quantity</th><th>Value</th><th>Note</th></tr>
${row('Notch', '750 Hz, ' + D.depth.toFixed(1) + ' dB deep at ' + D.gas + ' C', 'more than 6 dB from ' + D.w6[0].toFixed(0) + ' to ' + D.w6[1].toFixed(0) + ' Hz (TL between anechoic pipes; the car adds its own standing waves)')}
${row('Harmonics 4 and 6 (600 / 900 Hz)', 'lose ' + D.tl4.toFixed(1) + ' / ' + D.tl6.toFixed(1) + ' dB', 'the chord notes pass')}
${row('RPM where it sounds', k.rpmAt.map(x => x.rpm.toFixed(0) + ' rpm at ' + x.tC + ' C').join('; '), 'hotter gas raises the pitch, so the notch meets the 5th harmonic at a higher rpm')}
${row('Pitch drift', 'about ' + R.cents(R.gas(D.gas + 100).c, R.gas(D.gas).c).toFixed(0) + ' cents per +100 C', 'the 6 dB band is about ±6 % wide: ±45 C of gas temperature keeps it on')}
${row('Added restriction', 'none on the main path', 'the pipe is straight through; the loop only adds flow area')}
</table></div>
<h2>Cut list (304 stainless, 16 ga / 0.065 in wall)</h2>
<div class="wrap"><table><tr><th>Part</th><th>Size</th><th>Note</th></tr>
${row('Main pipe', '2.5 in OD x ' + u2(k.pipeLen), 'straight; two saddle holes, centres ' + u(D.c) + ' apart (saddle_wraps.dxf, hole wrap)')}
${row('Loop bends', '2 x 2 in OD 90 deg mandrel bends, CLR ' + D.RbIn.toFixed(2) + ' in (' + Rb.toFixed(1) + ' mm)', 'stock CLR: confirm with the supplier; a 2 in CLR bend works too: 6.30 in (160 mm) wide, notch 14.5 dB (build_b.js)')}
${row('Loop straight', '2 in OD x ' + u(D.p), 'between the bends; if a bend has tangent legs, its legs count in this length')}
${row('Loop centre-line, saddle to saddle', u(D.loopL), 'the number that sets the pitch: ' + Math.abs(k.cpmLoop).toFixed(1) + ' cents per mm; ±' + k.tolLoop.toFixed(1) + ' mm (±' + (k.tolLoop / IN).toFixed(3) + ' in) keeps it within 10 cents')}
${row('Saddle spacing', u(D.c), Math.abs(k.cpmSpace).toFixed(1) + ' cents per mm (moves both paths); ±' + k.tolSpace.toFixed(1) + ' mm (±' + (k.tolSpace / IN).toFixed(3) + ' in) for 10 cents')}
${row('Radial stub', 'pipe axis to bend start ' + u(D.r0), 'the bend\'s end is coped straight onto the pipe (fishmouth depth ' + u(k.saddleDepth) + ')')}
${row('Brace strap', '16 ga x 1 in, ' + u(k.gap) + ' between surfaces', 'brace.dxf; across the top of the loop, centred between the bends; stops the loop shaking')}
</table></div>
<h2>Weld sequence (TIG, back-purged)</h2>
<ol><li>Lay the full-size layout (print at 100 %, check the 100 mm bar) on the table; set the four cradles on it and clamp them.</li>
<li>Cut the saddle holes in the pipe from the hole wrap, 1 mm inside the line, and dress to a tight fit. Cope both loop ends from the fishmouth wrap.</li>
<li>Fit the pipe and the loop parts in the cradles. Tack the bend-to-straight butt joints: 4 tacks each, opposite pairs. Tack the saddles: crown, crown, flank, flank.</li>
<li>Check the saddle spacing and the loop's centre-line height against the layout. Then do the cold sweep below with the joints taped. Trim or re-tack if it is off.</li>
<li>Purge: tape the pipe ends and the loop's tack gaps, argon in through one end, out through a small vent at the other, 10 volumes before the arc.</li>
<li>Weld the butt joints first, then the saddles, alternating sides to keep the loop from pulling. Let it cool between joints.</li>
<li>Weld the brace strap last, with short stitches. Clean and passivate.</li></ol>
<h2>Checks after tacking and after welding</h2>
<div class="wrap"><table><tr><th>Check</th><th>Expected (cold, 20 C, no flow)</th><th>How</th></tr>
${row('Cold notch', (k.coldNotch.f).toFixed(0) + ' Hz', 'one phone plays a slow sine sweep 300-900 Hz into one end (hold it in a cardboard cone); a second phone records at the other end; the recording dips sharply here. A cold 750 Hz notch would mean the loop is short.')}
${row('Loop alone (before fitting)', loopHalfWaveCold(k) + ' Hz', 'tap the loop held loosely and look at a phone spectrum app; its half-wave note (open both ends)')}
${row('Scale to the hot pitch', 'f_hot = f_cold x ' + (R.gas(D.gas).c / R.gas(20).c).toFixed(3), 'speed of sound at ' + D.gas + ' C over 20 C')}
</table></div>
<h2>Print release pass (the jig)</h2>
<div class="wrap"><table><tr><th>Piece</th><th>Shell</th><th>Slices and fit</th></tr>${jr}</table></div>
<p><small>Each cradle is a single swept body (one profile swept along the tube path), so it has no merged seams. Trough radius = tube radius + ${k.jig.clr} mm; tube centre ${k.jig.H0} mm above the table on every cradle so pipe and loop lie in one plane; cradles sit at least 30 mm from every joint. Print in PETG or PA-CF, 4 walls, 30 % infill, flange down.</small></p>
<h2>Files</h2><ul><li>layout_full_size.dxf: full-size layout</li><li>saddle_wraps.dxf: the loop's fishmouth wrap and the pipe's hole wrap</li><li>brace.dxf: brace strap</li><li>jig_*.stl: four cradles</li><li>assembly_mockup.stl: the finished part as separate shells, for fit and looks only (not a print body: a metal print would need a CAD union, and a fabricated part is the better route here)</li></ul>
</body></html>`;
}
function loopHalfWaveCold(k) { return k.loopHalfWaveCold.toFixed(0); }

if (require.main === module) {
  const out = process.argv[2] || '.';
  const d = B.tloop(2.0, 3.0, 52);   // r0 52 mm: a 20 mm (0.79 in) straight leg above the pipe's crown, enough for the 12.7 mm fishmouth
  const k = build(out, d);
  // the transfer for the linear preview (tools/resonator/preview.js reads key, Hgrid, fCut)
  const net = R.buildNet('bundle', d.geom, R.gas(d.gas), d.mSig), Hgrid = [];
  for (let f = 1; f <= 6000; f++) { const h = R.netH(net, f); Hgrid.push([+h[0].toFixed(6), +h[1].toFixed(6)]); }
  fs.writeFileSync(path.join(out, 'b_t_candidate.json'), JSON.stringify([{ key: 'BT', Hgrid, fCut: 1.8412 * R.gas(d.gas).c / (Math.PI * R.tubeID(2.5) / 1000) }]));
  console.log(JSON.stringify({ c: d.c, loopL: d.loopL, p: d.p, height: d.height, width: d.width, depth: d.depth, w6: d.w6, coldNotch: k.coldNotch, loopHalfWaveCold: k.loopHalfWaveCold, cpmLoop: k.cpmLoop, cpmSpace: k.cpmSpace, tolLoop: k.tolLoop, tolSpace: k.tolSpace, jig: k.jigReport }, null, 1));
}
module.exports = { build, loopPath, saddleWraps, manifoldCheck, sliceWalk, cradleStraight, cradleArc, earClip, sweep };
