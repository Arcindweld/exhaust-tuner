/* Cone Builder paths: the centreline saved as 3D points, and cones laid along a path.
   Pure functions, no DOM. window.ConePath in a page; require() in Node.
   Aligning: from the part's start joint, each cone's end goes on the path at its own length from its start (the first
   crossing of a sphere of that radius with the path beyond the last point used), so every cone ends on the line and
   keeps its length. The joint faces between cones are then chosen: each lies in the plane of its part's start-face
   normal and axis (one rotation per part, cone_core.js) as near the half-way (mitre) direction between the two axes as
   that allows; angle 1, angle 2 and the rotation of every cone follow from the faces. A chain longer than the path
   carries on along the path's last segment, extended straight. The largest deviation is the farthest any joint on the
   path ends from it. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cone_core.js'));
  else root.ConePath = factory(root.ConeCore);
}(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';
  const V = C.vec;

  /* the centreline as a path file */
  function cpPath(design, opt) {
    const pts = C.centreline(design, { bendStepDeg: (opt && opt.bendStepDeg) || 2 });
    return { format: 'cone-builder-path', version: 1, name: design.name || 'Design', units: 'mm', points: pts.map(p => p.map(v => +v.toFixed(6))) };
  }
  function cpRead(text) {
    const o = typeof text === 'string' ? JSON.parse(text) : text;
    if (!o || o.format !== 'cone-builder-path' || !Array.isArray(o.points) || o.points.length < 2) throw new Error('This is not a Cone Builder path file (it needs at least two points).');
    const k = o.units === 'in' ? 25.4 : 1;
    return { name: o.name || 'Path', points: o.points.map(p => [+p[0] * k, +p[1] * k, +p[2] * k]) };
  }
  /* arc length to each point of the path */
  function cpCum(pts) { const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + V.dist(pts[i], pts[i - 1])); return s; }
  /* the nearest point of the path to p: distance, arc length, segment */
  function cpNearest(pts, p) {
    const cum = cpCum(pts);
    let best = { d: Infinity, s: 0, q: pts[0], seg: 0, t: 0 };
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], ab = V.sub(pts[i + 1], a), L2 = V.dot(ab, ab);
      const t = L2 > 0 ? Math.max(0, Math.min(1, V.dot(V.sub(p, a), ab) / L2)) : 0, q = V.add(a, V.scale(ab, t)), d = V.dist(p, q);
      if (d < best.d - 1e-12) best = { d, s: cum[i] + t * Math.sqrt(L2), q, seg: i, t };
    }
    return best;
  }
  /* the first point beyond (seg, t) along the path at distance L from P, or null past the path's end */
  function cpSphereHit(pts, seg, t0, P, L) {
    for (let i = seg; i + 1 < pts.length; i++) {
      const A = pts[i], D = V.sub(pts[i + 1], A), M = V.sub(A, P);
      const a = V.dot(D, D), b = 2 * V.dot(M, D), c = V.dot(M, M) - L * L;
      if (a < 1e-18) continue;
      const disc = b * b - 4 * a * c;
      if (disc < 0) continue;
      const sq = Math.sqrt(disc), lo = i === seg ? t0 : 0;
      for (const t of [(-b - sq) / (2 * a), (-b + sq) / (2 * a)]) if (t >= lo - 1e-12 && t <= 1 + 1e-12) return { q: V.add(A, V.scale(D, Math.max(0, Math.min(1, t)))), seg: i, t: Math.max(0, Math.min(1, t)) };
    }
    /* the path's last point at the length within rounding (a path saved to six decimals) */
    const last = pts[pts.length - 1];
    if (Math.abs(V.dist(last, P) - L) < 1e-5 * Math.max(1, L)) return { q: last, seg: pts.length - 2, t: 1 };
    return null;
  }
  /* past the path's end: the path carried on straight along its last segment */
  function cpSphereExt(pts, P, L) {
    const A = pts[pts.length - 1], D = V.norm(V.sub(A, pts[pts.length - 2])), M = V.sub(A, P);
    const b = 2 * V.dot(M, D), c = V.dot(M, M) - L * L, disc = b * b - 4 * c;
    if (disc < 0) return null;
    const t = (-b + Math.sqrt(disc)) / 2;
    return t >= -1e-9 ? V.add(A, V.scale(D, Math.max(0, t))) : null;
  }
  /* lay the cones from part `from` (default 0) on the path. Returns {design, moved: largest joint move, deviation:
     largest distance of a joint from the path, startOff: how far the start was from the path, straightFrom: the part
     from which the chain runs past the path's end (or null), count} */
  function cpAlign(design0, pathPts, opt) {
    opt = opt || {};
    const d = C.clone(design0), from = opt.from || 0, n = d.parts.length;
    if (pathPts.length < 2) throw new Error('The path needs at least two points.');
    for (let i = from; i < n; i++) {
      if (d.parts[i].kind === 'bend') throw new Error(from ? 'Only cones can be laid on a path: part ' + (i + 1) + ' after the marked cone is a mandrel bend. Mark a cone after the last bend.' : 'Only cones can be aligned to a path: part ' + (i + 1) + ' is a mandrel bend.');
      if (d.parts[i].locked) throw new Error('Part ' + (i + 1) + ' is locked: unlock it first, or mark a cone after the last locked part.');
    }
    const pl0 = C.place(design0);
    const J0 = from === 0 ? C.startFrame(d) : pl0[from - 1].end;
    const near = cpNearest(pathPts, J0.o);
    /* the joint points: on the path, each a part's length from the last */
    const Q = [], straightAt = [];
    let P = J0.o, seg = near.seg, t = near.t, dir = null, straightFrom = null;
    for (let i = from; i < n; i++) {
      const L = d.parts[i].len, hit = straightFrom == null ? cpSphereHit(pathPts, seg, t, P, L) : null;
      if (hit) { dir = V.norm(V.sub(hit.q, P)); Q.push(hit.q); seg = hit.seg; t = hit.t; P = hit.q; straightAt.push(false); }
      else {
        if (straightFrom == null) straightFrom = i;
        const ext = cpSphereExt(pathPts, P, L);
        if (ext) { dir = V.norm(V.sub(ext, P)); P = ext; }
        else { if (!dir) dir = V.norm(V.sub(pathPts[pathPts.length - 1], pathPts[pathPts.length - 2])); P = V.add(P, V.scale(dir, L)); }
        Q.push(P); straightAt.push(true);
      }
    }
    /* the axes, then the faces between them and the parts from the faces */
    const Z = Q.map((q, k) => V.norm(V.sub(q, k ? Q[k - 1] : J0.o)));
    let J = J0;
    for (let k = 0; k < Q.length; k++) {
      const i = from + k, z = Z[k];
      let nE;
      if (k + 1 < Q.length) {
        const bis = V.norm(V.add(z, Z[k + 1]));
        const w = V.cross(J.n, z);
        if (V.len(w) < 1e-9) nE = bis;
        else { const wn = V.norm(w); nE = V.norm(V.sub(bis, V.scale(wn, V.dot(bis, wn)))); }
      } else nE = opt.endSquare === false ? null : z;
      const np = C.aimPart(J, Q[k], nE, d.parts[i]);
      np.linked = false; np.len = d.parts[i].len;
      d.parts[i] = np;
      J = C.place(d)[i].end;
    }
    const pl = C.place(d);
    let dev = 0, moved = 0;
    for (let i = from; i < n; i++) { if (!straightAt[i - from]) dev = Math.max(dev, cpNearest(pathPts, pl[i].e).d); moved = Math.max(moved, V.dist(pl[i].e, pl0[i].e)); }
    return { design: d, deviation: dev, moved, startOff: near.d, straightFrom, count: n - from };
  }
  /* the plain sentence for the status line */
  function cpReport(r, otherName, fmt) {
    fmt = fmt || (v => v.toFixed(2) + ' mm');
    const s = [(otherName ? r.count + ' cones laid on the path of "' + otherName + '"' : r.count + ' cones aligned to the path') + '. Largest deviation ' + fmt(r.deviation) + '.'];
    if (r.startOff > 0.01) s.push('The start is ' + fmt(r.startOff) + ' from the path; aligned from the nearest point of it.');
    if (r.straightFrom != null) s.push('From part ' + (r.straightFrom + 1) + ' the pipe is longer than the path and carries on straight.');
    return s.join(' ');
  }

  return { path: cpPath, read: cpRead, nearest: cpNearest, sphereHit: cpSphereHit, align: cpAlign, report: cpReport, cum: cpCum };
}));
