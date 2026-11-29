/* Cone Builder flat patterns: the exact development of a cone (or cylinder) cut by two planes.
   Pure functions, no DOM. window.ConeFlat in a page; require() in Node (needs cone_core.js beside it).

   METHOD (derived here). In the part's local axes (cone_core.js) the chosen surface is r(z) = r1 + k z, k = (r2 - r1)/L,
   the start plane Z = X tan(a1) and the end plane Z = L - X tan(a2). A generator at angle phi (X = r cos phi) meets them
   where z is linear in itself, so in closed form:
     z0(phi) = r1 c T1 / (1 - k c T1),   z1(phi) = (L - r1 c T2) / (1 + k c T2),   c = cos phi, T = tan(angle).
   Developing: a cylinder unrolls to (r (phi - seam), z). A cone of half angle b (sin b = |k| / sqrt(1 + k^2)) unrolls about
   its apex: a point at radius r lies rho = r / sin b from the apex in the flat, at the angle psi = (phi - seam) sin b,
   the whole pattern sweeping 360 sin b degrees. Lengths and areas on the surface are kept exactly.
   The pattern opens at the seam. With the outside face up, phi increases to the right with the flow upward (as seen
   from outside the part); inside face up is that mirrored.
   Sizes: the neutral surface (the mid-wall) is the entered surface moved half the sheet thickness square to the
   surface: (t/2) / cos b in radius (cone_core.js coneRadii). Wrap templates for tube (pie cuts) use the outside.
   Allowances: the length allowance is added at each cut edge, along the sheet's generator lines, as the exact
   development of the surface carried on past the cut; the circumference allowance (a total) is shared half each side
   of the seam: each cut edge is carried on round the part by half of it, and the two ends joined straight. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cone_core.js'));
  else root.ConeFlat = factory(root.ConeCore);
}(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;

  /* the developing map of one part: (phi, z) to flat and back, plus the cut curves */
  function cfMap(part, design, opt) {
    opt = opt || {};
    const surface = opt.surface || (part.tube ? 'outside' : 'neutral');
    const R = C.radii(part, design, surface);
    const L = part.len, r1 = R.r1, k = (R.r2 - R.r1) / L;
    const T1 = Math.tan((part.a1 || 0) * D2R), T2 = Math.tan((part.a2 || 0) * D2R);
    const seam = (part.seam || 0) * D2R;
    const cyl = Math.abs(k) < 1e-9;
    const sq = Math.sqrt(1 + k * k), sb = cyl ? 0 : Math.abs(k) / sq;
    const sweep = cyl ? 0 : 2 * Math.PI * sb;
    const z0 = ph => { const c = Math.cos(ph); return r1 * c * T1 / (1 - k * c * T1); };
    const z1 = ph => { const c = Math.cos(ph); return (L - r1 * c * T2) / (1 + k * c * T2); };
    /* raw development before mirroring and moving: cylinder centred on x = 0, cone apex at the origin, middle up */
    let flip = 1;
    function cfRaw(ph, z) {
      const u = ph - seam;
      if (cyl) return [r1 * (u - Math.PI), z];
      const rho = (r1 + k * z) / sb, ps = u * sb - sweep / 2;
      return [rho * Math.sin(ps), rho * Math.cos(ps)];
    }
    /* outside face up needs cross(dF/dphi, dF/dz) > 0: rho k sign for a cone, r for a cylinder */
    const sideFlip = cyl ? 1 : Math.sign(k);
    flip = sideFlip * ((opt.side || 'outside') === 'inside' ? -1 : 1);
    const fwd = (ph, z) => { const q = cfRaw(ph, z); return [q[0] * flip, q[1]]; };
    function cfBack(x, y) {
      const xr = x * flip;
      let ph, z;
      if (cyl) { ph = seam + xr / r1 + Math.PI; z = y; }
      else { const rho = Math.hypot(xr, y), ps = Math.atan2(xr, y); ph = seam + (ps + sweep / 2) / sb; z = (rho * sb - r1) / k; }
      const r = r1 + k * z;
      return [r * Math.cos(ph), r * Math.sin(ph), z];
    }
    return { surface, r1, r2: R.r2, L, k, T1, T2, seam, cyl, sb, sq, sweep, z0, z1, fwd, back: cfBack, flip, t: R.t, half: R.half };
  }

  /* exact points along one cut edge from phi a to phi b, subdivided until no piece is longer than maxSeg */
  function cfEdge(M, zf, n, a, b, maxSeg, dz) {
    const pts = [];
    const at = ph => M.fwd(ph, zf(ph) + (dz ? dz(ph) : 0));
    let prev = null, prevPh = a;
    for (let j = 0; j <= n; j++) {
      const ph = a + (b - a) * j / n, q = at(ph);
      if (prev && maxSeg > 0) {
        const dd = Math.hypot(q[0] - prev[0], q[1] - prev[1]);
        if (dd > maxSeg) { const m = Math.ceil(dd / maxSeg); for (let s = 1; s < m; s++) pts.push(at(prevPh + (ph - prevPh) * s / m)); }
      }
      pts.push(q); prev = q; prevPh = ph;
    }
    return pts;
  }
  /* a straight piece from p to q, cut into pieces no longer than maxSeg (the end point not repeated) */
  function cfLine(p, q, maxSeg) {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]), m = maxSeg > 0 ? Math.max(1, Math.ceil(d / maxSeg)) : 1, out = [];
    for (let s = 1; s < m; s++) out.push([p[0] + (q[0] - p[0]) * s / m, p[1] + (q[1] - p[1]) * s / m]);
    return out;
  }
  function cfPolyLen(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; }
  function cfArea(poly) { let s = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }

  /* the flat pattern of one cone or cut-tube part.
     opt: n (points round, default 720), maxSeg (mm, 0 = no limit), allowLen (mm at each cut edge), allowCirc (mm in
     all, half each side of the seam), side ('outside' | 'inside' face up), surface ('neutral' | 'outside' | 'inside'),
     marks (true: ticks a quarter turn apart from the cut's lean, both edges), tick (tick length, mm).
     Returns null for a bend (bought, no pattern). Coordinates in mm, the outline's lowest-left corner at (0, 0). */
  function cfPattern(part, design, opt) {
    opt = opt || {};
    if (part.kind === 'bend') return null;
    const errs = C.checkPart(part, design);
    if (errs.length) return { error: errs.join('; ') };
    const M = cfMap(part, design, opt);
    const n = Math.max(16, Math.round(opt.n || 720)), maxSeg = opt.maxSeg > 0 ? opt.maxSeg : 0;
    const aL = opt.allowLen > 0 ? opt.allowLen : 0, aC = opt.allowCirc > 0 ? opt.allowCirc : 0;
    const dzL = aL / M.sq;
    const a = M.seam, b = M.seam + 2 * Math.PI;
    const rAt = z => M.r1 + M.k * z;
    const ex0 = aC > 0 ? (aC / 2) / rAt(M.z0(a) - dzL) : 0, ex1 = aC > 0 ? (aC / 2) / rAt(M.z1(a) + dzL) : 0;
    const nn = (span) => Math.max(8, Math.round(n * span / (2 * Math.PI)));
    const start = cfEdge(M, M.z0, nn(b - a + 2 * ex0), a - ex0, b + ex0, maxSeg, () => -dzL);
    const endE = cfEdge(M, M.z1, nn(b - a + 2 * ex1), a - ex1, b + ex1, maxSeg, () => dzL);
    const outline = start.slice();
    outline.push(...cfLine(start[start.length - 1], endE[endE.length - 1], maxSeg));
    for (let j = endE.length - 1; j >= 0; j--) outline.push(endE[j]);
    outline.push(...cfLine(endE[0], start[0], maxSeg));
    /* move the lowest-left corner to (0, 0) */
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    outline.forEach(q => { minX = Math.min(minX, q[0]); minY = Math.min(minY, q[1]); maxX = Math.max(maxX, q[0]); maxY = Math.max(maxY, q[1]); });
    const mv = q => [q[0] - minX, q[1] - minY];
    const out = outline.map(mv);
    if (cfArea(out) < 0) out.reverse();
    /* marks: ticks into the sheet from each cut edge at the cut's lean (phi 0) and every quarter turn from it */
    const marks = [];
    if (opt.marks) {
      const tick = opt.tick > 0 ? opt.tick : 4;
      for (let q4 = 0; q4 < 4; q4++) {
        let ph = q4 * Math.PI / 2;
        while (ph < a) ph += 2 * Math.PI;
        while (ph >= b) ph -= 2 * Math.PI;
        const z0 = M.z0(ph), z1 = M.z1(ph), dz = tick / M.sq;
        marks.push({ what: q4 === 0 ? 'lean' : 'quarter', pts: [mv(M.fwd(ph, z0)), mv(M.fwd(ph, Math.min(z0 + dz, (z0 + z1) / 2)))] });
        marks.push({ what: q4 === 0 ? 'lean' : 'quarter', pts: [mv(M.fwd(ph, z1)), mv(M.fwd(ph, Math.max(z1 - dz, (z0 + z1) / 2)))] });
      }
    }
    /* a place for the part code: the middle of the sheet, upright along the generator */
    const phm = a + Math.PI, zm = (M.z0(phm) + M.z1(phm)) / 2;
    const cm = mv(M.fwd(phm, zm)), up = (() => { const p1 = M.fwd(phm, zm), p2 = M.fwd(phm, zm + 1); const l = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]); return [(p2[0] - p1[0]) / l, (p2[1] - p1[1]) / l]; })();
    const info = {
      kind: M.cyl ? 'cylinder' : 'cone', surface: M.surface, side: opt.side || 'outside', r1: M.r1, r2: M.r2, slant: M.L * M.sq,
      sweepDeg: M.cyl ? 0 : M.sweep * R2D, width: maxX - minX, height: maxY - minY,
      apex: M.cyl ? null : mv([0, 0]), circumference1: 2 * Math.PI * M.r1, circumference2: 2 * Math.PI * M.r2,
      startLen: cfPolyLen(start), endLen: cfPolyLen(endE), seamLen: Math.hypot(start[0][0] - endE[0][0], start[0][1] - endE[0][1]),
      allowLen: aL, allowCirc: aC, thickness: M.t, points: out.length
    };
    if (!M.cyl) { info.rhoSmall = Math.min(M.r1, M.r2) / M.sb; info.rhoLarge = Math.max(M.r1, M.r2) / M.sb; }
    return { outline: out, start: start.map(mv), end: endE.map(mv), marks, text: { at: cm, up }, info, map: M, shift: [minX, minY] };
  }
  /* a flat point (in the pattern's coordinates) back on the part's surface, in the part's local axes */
  function cfToSurface(pat, q) { return pat.map.back(q[0] + pat.shift[0], q[1] + pat.shift[1]); }

  /* warnings before cutting: sheet thicker than the limit, seams not lined up, a cone under the minimum length */
  function cfWarnings(design, opt) {
    opt = opt || {};
    const out = [], lim = opt.thickLimit > 0 ? opt.thickLimit : 2;
    if (design.t > lim) out.push({ k: 'thick', t: 'The sheet is ' + design.t + ' mm thick, over the ' + lim + ' mm limit set for rolled cones.' });
    C.seamMismatch(design, opt.seamTol).forEach(m => out.push({ k: 'seam', t: 'The seams of parts ' + m.between[0] + ' and ' + m.between[1] + ' are ' + m.deg.toFixed(1) + ' degrees apart round their joint.' }));
    design.parts.forEach((p, i) => { if (p.kind !== 'bend' && design.minLen > 0 && p.len < design.minLen - 1e-9) out.push({ k: 'short', t: 'Part ' + (i + 1) + ' is ' + p.len.toFixed(1) + ' mm long, under the ' + design.minLen + ' mm minimum.' }); });
    design.parts.forEach((p, i) => { const e = C.checkPart(p, design); if (e.length) out.push({ k: 'bad', t: 'Part ' + (i + 1) + ': ' + e.join('; ') + '.' }); });
    return out;
  }

  return { map: cfMap, pattern: cfPattern, toSurface: cfToSurface, warnings: cfWarnings, polyLen: cfPolyLen, area: cfArea };
}));
