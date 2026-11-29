/* Cone Builder geometry core: parts, frames, chain placement, definition groups, part operations, volumes.
   Pure functions, no DOM. Loads in a page as window.ConeCore and in Node through require().

   CONVENTIONS (docs/CONE_BUILDER_1_2026-11-29.md has the figure)
   Lengths in mm, angles in degrees in the data, radians inside the maths.
   A joint frame J sits at the centre of a joint face: J.n is the face normal pointing along the flow, J.u and J.v lie in
   the face (v = n x u). The design's start frame is the first joint (the flange face).
   Part i lies between joint i (its start face) and joint i+1 (its end face). Its rotation rot turns J.u about J.n by the
   right-hand rule (clockwise when looking along the flow) to give the tilt direction t. The part's axis leans from the
   start face normal toward t by angle 1 (a1); the end face normal leans a further angle 2 (a2) toward t. Both cuts tilt
   in the one plane spanned by n and t, which is why one rotation per part is enough. The axial length len is measured
   along the axis between the two face centres; d1 and d2 are the diameters square to the axis at those centres.
   The end joint frame is the start frame turned rigidly by a1 + a2 about w = n x t, so a part after it with rotation 0
   keeps turning the same way (a planar bend) and rotation 180 turns back (an S).
   Local part axes: Z along the axis, X = t made square to the axis (the side the cuts lean toward, the inside of the
   bend), Y = Z x X. The start face is the plane Z = X tan(a1); the end face is Z = len - X tan(a2).
   The seam position is the angle round the axis from local X, right-handed about Z, -179 to +180.
   A mandrel bend (kind 'bend') of angle A and centreline radius R is placed as a1 = a2 = A/2 and len = 2 R sin(A/2):
   its chord. Its ends are square to its own arc, so the chain is the same as for an arc. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ConeCore = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const D2R = Math.PI / 180, R2D = 180 / Math.PI, MM_IN = 25.4;

  function cvAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function cvSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cvScale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function cvDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cvCross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function cvLen(a) { return Math.hypot(a[0], a[1], a[2]); }
  function cvNorm(a) { const l = cvLen(a); return l > 0 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0]; }
  function cvDist(a, b) { return cvLen(cvSub(a, b)); }
  function cvLerp(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  /* Rodrigues: v turned by angle th (radians) about the unit axis k */
  function cvRot(v, k, th) {
    const c = Math.cos(th), s = Math.sin(th), kv = cvCross(k, v), kd = cvDot(k, v) * (1 - c);
    return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd];
  }
  /* any unit vector square to n, preferring the direction of hint */
  function cvPerp(n, hint) {
    let h = hint ? cvSub(hint, cvScale(n, cvDot(hint, n))) : null;
    if (!h || cvLen(h) < 1e-9) {
      const a = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      h = cvSub(a, cvScale(n, cvDot(a, n)));
    }
    return cvNorm(h);
  }
  /* signed angle (radians) from a to b about the unit axis k */
  function cvAngleAbout(a, b, k) { return Math.atan2(cvDot(cvCross(a, b), k), cvDot(a, b)); }
  function cvAngle(a, b) { return Math.atan2(cvLen(cvCross(a, b)), cvDot(a, b)); }
  function coneWrapDeg(d) { let x = ((d + 180) % 360 + 360) % 360 - 180; if (x <= -179.9999999) x += 360; return x; }

  function coneClone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------------- parts and designs ---------------- */
  const PART_KEYS = ['d1', 'd2', 'len', 'a1', 'a2', 'rot', 'seam'];
  function coneMakePart(o) {
    const p = Object.assign({ id: 0, kind: 'cone', d1: 50, d2: 50, len: 50, a1: 0, a2: 0, rot: 0, seam: 0, tube: false,
      group: null, linked: false, locked: false, od: null, wall: null, clr: null, angle: null, libId: null, libAngle: null, note: '' }, o || {});
    if (!p.orig) p.orig = coneOrigOf(p);
    return p;
  }
  function coneOrigOf(p) { const o = {}; PART_KEYS.concat(['od', 'wall', 'clr', 'angle']).forEach(k => { o[k] = p[k]; }); return o; }
  function coneNewDesign(o) {
    return Object.assign({ name: 'Design 1', code: '', index: '', sizes: 'outside', t: 1.0, minLen: 20, splitMode: 'within', tubeEqual: true,
      start: { o: [0, 0, 0], n: [1, 0, 0], u: [0, 0, 1] }, offset: [0, 0, 0], groups: [], parts: [], nextId: 1, path: null }, o || {});
  }
  function coneNextId(design) { const id = design.nextId || 1; design.nextId = id + 1; return id; }

  /* a mandrel bend's placement values from its own data (OD, wall, angle, CLR) */
  function coneBendSync(p, design) {
    if (p.kind !== 'bend') return p;
    if (p.angle < 0) { p.angle = -p.angle; p.rot = coneWrapDeg((p.rot || 0) + 180); }
    const A = p.angle * D2R;
    const inside = design && design.sizes === 'inside';
    const d = inside ? p.od - 2 * (p.wall || 0) : p.od;
    p.d1 = d; p.d2 = d; p.a1 = p.angle / 2; p.a2 = p.angle / 2;
    p.len = Math.abs(A) > 1e-12 ? 2 * p.clr * Math.sin(A / 2) : 0;
    return p;
  }
  function coneMakeBend(o, design) {
    const p = coneMakePart(Object.assign({ kind: 'bend', od: 50.8, wall: 1.65, angle: 90, clr: 76.2, tube: true }, o || {}));
    coneBendSync(p, design);
    p.orig = coneOrigOf(p);
    return p;
  }

  /* the design's start joint frame, made orthonormal */
  function coneStartFrame(design) {
    const s = design.start || {};
    const n = cvNorm(s.n || [1, 0, 0]), u = cvPerp(n, s.u || [0, 0, 1]);
    const o = cvAdd(s.o || [0, 0, 0], design.offset || [0, 0, 0]);
    return { o, n, u, v: cvCross(n, u) };
  }

  /* chain placement: one record per part with its start joint, local axes, end joint */
  function conePlace(design) {
    let J = coneStartFrame(design);
    const out = [];
    for (const p of design.parts) {
      const bend = p.kind === 'bend';
      const r = (p.rot || 0) * D2R;
      const a1 = (bend ? p.angle / 2 : (p.a1 || 0)) * D2R, a2 = (bend ? p.angle / 2 : (p.a2 || 0)) * D2R;
      const len = bend ? 2 * p.clr * Math.sin(Math.abs(p.angle) * D2R / 2) : p.len;
      const t = cvAdd(cvScale(J.u, Math.cos(r)), cvScale(J.v, Math.sin(r)));
      const w = cvCross(J.n, t);
      const z = cvRot(J.n, w, a1), ex = cvRot(t, w, a1);
      const e = cvAdd(J.o, cvScale(z, len));
      const th = a1 + a2;
      const nE = cvRot(J.n, w, th), uE = cvRot(t, w, th);
      const endJ = { o: e, n: nE, u: uE, v: cvCross(nE, uE) };
      out.push({ start: J, t, w, o: J.o, z, ex, ey: w, e, end: endJ, part: p });
      J = endJ;
    }
    return out;
  }
  /* the centreline as points: face centres, with arcs sampled through the bends */
  function coneCentreline(design, opt) {
    const pl = conePlace(design), pts = [];
    const segDeg = (opt && opt.bendStepDeg) || 5;
    if (!pl.length) return [coneStartFrame(design).o];
    pts.push(pl[0].o);
    for (const f of pl) {
      const p = f.part;
      if (p.kind === 'bend' && Math.abs(p.angle) > 1e-9) {
        const n = Math.max(2, Math.ceil(Math.abs(p.angle) / segDeg));
        const A = p.angle * D2R, c = cvAdd(f.o, cvScale(f.t, p.clr));
        for (let k = 1; k <= n; k++) {
          const th = A * k / n;
          const q = cvAdd(f.o, cvAdd(cvScale(f.start.n, p.clr * Math.sin(th)), cvScale(f.t, p.clr * (1 - Math.cos(th)))));
          pts.push(k === n ? f.e : q);
        }
        void c;
      } else pts.push(f.e);
    }
    return pts;
  }

  /* the angle of the kink at each joint between parts (degrees; 0 = straight through) */
  function coneJointAngles(design) {
    const pl = conePlace(design), out = [];
    for (let i = 0; i + 1 < pl.length; i++) {
      const A = pl[i], B = pl[i + 1];
      const ta = A.part.kind === 'bend' ? A.end.n : A.z, tb = B.part.kind === 'bend' ? B.start.n : B.z;
      out.push(cvAngle(ta, tb) * R2D);
    }
    return out;
  }

  /* ---------------- sizes ---------------- */
  /* half angle of a cone part (radians) from its entered diameters */
  function coneHalfAngle(p) { return p.len > 0 ? Math.atan(Math.abs(p.d2 - p.d1) / 2 / p.len) : 0; }
  /* radius at the two face centres of a chosen surface: 'neutral', 'inside' or 'outside'.
     The wall thickness is square to the surface, so on a cone of half angle b the radius moves (t/2)/cos(b). */
  function coneRadii(p, design, surface) {
    const t = p.kind === 'bend' || p.tube ? (p.wall != null ? p.wall : design.t) : design.t;
    const entered = (p.kind === 'bend') ? 'outside' : design.sizes;
    const b = coneHalfAngle(p), c = Math.cos(b);
    const off = { outside: { neutral: -t / 2, inside: -t, outside: 0 }, inside: { neutral: t / 2, inside: 0, outside: t } }[entered][surface || 'neutral'];
    let r1 = p.d1 / 2 + off / c, r2 = p.d2 / 2 + off / c;
    if (p.kind === 'bend') { const ro = p.od / 2 + off; r1 = ro; r2 = ro; }
    return { r1, r2, t, half: b };
  }

  /* inside volume of one part (mm^3). Cones and cut tubes: the solid inside the inside surface between the two cut
     planes, by the divergence theorem with the origin at the start face centre (which lies on the start plane, so that
     face adds nothing): V = (1/3) [lateral integral of P.n dA + (distance to the end plane) x (end face area)].
     On the cone r = r0 + k z, P.N dphi dz = r0 (r0 + k z) dphi dz exactly, so the lateral term is a single integral
     round the axis of a closed form (trapezoid rule, periodic: converges fast); the end face area is the shoelace area
     of its exact boundary. Bends: Pappus, pi r^2 R A. */
  function coneVolume(p, design, opt) {
    const N = (opt && opt.n) || 2048;
    const R = coneRadii(p, design, 'inside');
    if (p.kind === 'bend') return Math.PI * R.r1 * R.r1 * p.clr * Math.abs(p.angle) * D2R;
    const L = p.len, r0 = R.r1, k = (R.r2 - R.r1) / L;
    const T1 = Math.tan((p.a1 || 0) * D2R), T2 = Math.tan((p.a2 || 0) * D2R);
    /* end face area: (1/2) of the loop integral of (P x dP/dphi).nE, P on the end curve, dP/dphi in closed form */
    const c2 = Math.cos((p.a2 || 0) * D2R), s2 = Math.sin((p.a2 || 0) * D2R);
    let lat = 0, area = 0;
    for (let i = 0; i < N; i++) {
      const ph = 2 * Math.PI * i / N, c = Math.cos(ph), s = Math.sin(ph);
      const z0 = r0 * c * T1 / (1 - k * c * T1);
      const num = L - r0 * c * T2, den = 1 + k * c * T2, z1 = num / den;
      lat += r0 * (r0 * (z1 - z0) + k * (z1 * z1 - z0 * z0) / 2);
      const dz = (r0 * s * T2 * den + num * k * s * T2) / (den * den), rr = r0 + k * z1, dr = k * dz;
      const P = [rr * c, rr * s, z1], dP = [dr * c - rr * s, dr * s + rr * c, dz];
      const X = cvCross(P, dP);
      area += X[0] * s2 + X[2] * c2;
    }
    lat *= 2 * Math.PI / N;
    area = Math.abs(area) * Math.PI / N;
    return (lat + L * Math.cos((p.a2 || 0) * D2R) * area) / 3;
  }
  /* closed form for square ends, for the checks */
  function coneFrustumVolume(r0, r1, L) { return Math.PI * L * (r0 * r0 + r0 * r1 + r1 * r1) / 3; }

  /* the validity of a part: the cut planes must not run along the cone's sides */
  function coneCheckPart(p, design) {
    const errs = [];
    if (p.kind === 'bend') {
      if (!(p.od > 0)) errs.push('bend outside diameter must be above 0');
      if (!(p.wall >= 0) || p.wall >= p.od / 2) errs.push('bend wall must be under half the diameter');
      if (!(p.clr > 0)) errs.push('bend centreline radius must be above 0');
      if (!(Math.abs(p.angle) > 0 && Math.abs(p.angle) <= 360)) errs.push('bend angle must be 1 to 360 degrees');
      return errs;
    }
    if (!(p.len > 0)) errs.push('length must be above 0');
    if (!(p.d1 > 0 && p.d2 > 0)) errs.push('diameters must be above 0');
    if (Math.abs(p.a1) >= 89 || Math.abs(p.a2) >= 89) errs.push('cut angles must be under 89 degrees');
    if (!errs.length) {
      const R = coneRadii(p, design, 'outside'), k = (R.r2 - R.r1) / p.len;
      const T1 = Math.abs(Math.tan(p.a1 * D2R)), T2 = Math.abs(Math.tan(p.a2 * D2R));
      if (Math.abs(k) * Math.max(T1, T2) >= 0.999) errs.push('a cut plane runs along the side of the cone');
      const zr = (z0, z1) => z1 - z0;
      for (let i = 0; i < 64; i++) {
        const c = Math.cos(2 * Math.PI * i / 64);
        const z0 = R.r1 * c * Math.tan(p.a1 * D2R) / (1 - k * c * Math.tan(p.a1 * D2R));
        const z1 = (p.len - R.r1 * c * Math.tan(p.a2 * D2R)) / (1 + k * c * Math.tan(p.a2 * D2R));
        if (zr(z0, z1) <= 0) { errs.push('the two cuts cross inside the part (too short for its angles)'); break; }
      }
    }
    return errs;
  }

  /* centreline length of a part (the arc for a bend) */
  function conePartCentreLen(p) { return p.kind === 'bend' ? p.clr * Math.abs(p.angle) * D2R : p.len; }

  /* ---------------- definition groups ---------------- */
  function coneMakeGroup(o) {
    return Object.assign({ id: 0, name: 'Section', d1: 50, d2: 50, len: 100, shape: 'straight', split: 'number', n: 1, target: 50, linked: true }, o || {});
  }
  /* included angle of a group's straight cone (degrees) */
  function coneGroupSlope(g) { return g.len > 0 ? 2 * Math.atan(Math.abs(g.d2 - g.d1) / 2 / g.len) * R2D : 0; }
  /* the length that gives a group this included angle, diameters kept */
  function coneLenForSlope(g, deg) { return deg > 0 ? Math.abs(g.d2 - g.d1) / 2 / Math.tan(deg / 2 * D2R) : g.len; }

  /* monotone cubic (Fritsch-Carlson) through the knots: no overshoot past the group-end diameters */
  function conePchip(xs, ys) {
    const n = xs.length, h = [], dl = [], m = new Array(n).fill(0);
    for (let i = 0; i + 1 < n; i++) { h.push(xs[i + 1] - xs[i]); dl.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i])); }
    if (n === 2) { m[0] = m[1] = dl[0]; }
    else {
      for (let i = 1; i + 1 < n; i++) {
        if (dl[i - 1] * dl[i] <= 0) m[i] = 0;
        else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / dl[i - 1] + w2 / dl[i]); }
      }
      const end = (h0, h1, d0, d1) => { let v = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1); if (v * d0 <= 0) v = 0; else if (d0 * d1 <= 0 && Math.abs(v) > Math.abs(3 * d0)) v = 3 * d0; return v; };
      m[0] = end(h[0], h[1], dl[0], dl[1]); m[n - 1] = end(h[n - 2], h[n - 3], dl[n - 2], dl[n - 3]);
    }
    return function (x) {
      let i = 0;
      if (x <= xs[0]) i = 0; else if (x >= xs[n - 1]) i = n - 2; else { while (i < n - 2 && x > xs[i + 1]) i++; }
      const hh = xs[i + 1] - xs[i], t = Math.min(1, Math.max(0, (x - xs[i]) / hh));
      const t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * hh * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * hh * m[i + 1];
    };
  }
  /* the diameter profile of the definition: d(x) along the design's length, with each group straight or on the spline */
  function coneProfile(groups) {
    const xs = [0], ys = [groups.length ? groups[0].d1 : 0];
    let x = 0;
    groups.forEach(g => { x += g.len; xs.push(x); ys.push(g.d2); });
    const spl = groups.length ? conePchip(xs, ys) : (() => 0);
    const total = x;
    function coneProfAt(xq) {
      let x0 = 0;
      for (const g of groups) {
        if (xq <= x0 + g.len + 1e-9 || g === groups[groups.length - 1]) {
          const f = g.len > 0 ? Math.min(1, Math.max(0, (xq - x0) / g.len)) : 0;
          if (g.shape === 'spline') {
            const sx = Math.min(x0 + g.len, Math.max(x0, xq));
            const lin = g.d1 + (g.d2 - g.d1) * f, sp = spl(sx);
            const k0 = groups.indexOf(g);
            const ys0 = ys[k0], ys1 = ys[k0 + 1];
            return sp - (ys0 + (ys1 - ys0) * f) + lin;
          }
          return g.d1 + (g.d2 - g.d1) * f;
        }
        x0 += g.len;
      }
      return groups.length ? groups[groups.length - 1].d2 : 0;
    }
    return { at: coneProfAt, total, knots: xs.map((xx, i) => [xx, ys[i]]) };
  }
  /* split lengths: how many parts a group gets, kept at or above the minimum length */
  function coneSplitCount(len, g, minLen) {
    let n = g.split === 'length' ? Math.max(1, Math.round(len / Math.max(1e-6, g.target || len))) : Math.max(1, Math.round(g.n || 1));
    if (minLen > 0) while (n > 1 && len / n < minLen - 1e-9) n--;
    return n;
  }
  /* parts from the definition groups. opt.groups: ids to regenerate (default all); opt.keepAngles: when a group keeps
     its number of parts, keep each part's angles, rotation and seam. Locked or unlinked parts of a group stop that group
     from being regenerated unless opt.force. Returns {design, skipped:[group names]}. */
  function coneGenerate(design0, opt) {
    opt = opt || {};
    const design = coneClone(design0);
    const prof = coneProfile(design.groups);
    const pick = opt.groups ? new Set(opt.groups) : null;
    const skipped = [];
    const tubeOf = (d1, d2) => !!design.tubeEqual && Math.abs(d1 - d2) < 1e-9;
    const mk = (gid, x0, x1, old) => {
      const d1 = prof.at(x0), d2 = prof.at(x1);
      const p = coneMakePart({ id: old ? old.id : coneNextId(design), d1, d2, len: x1 - x0, group: gid, linked: true, tube: tubeOf(d1, d2) });
      if (old && opt.keepAngles) { ['a1', 'a2', 'rot', 'seam'].forEach(k => { p[k] = old[k]; }); }
      p.orig = coneOrigOf(p);
      return p;
    };
    if (design.splitMode === 'across' && !pick) {
      const old = design.parts.filter(p => p.group != null);
      if (old.some(p => p.locked || !p.linked) && !opt.force) { return { design: coneClone(design0), skipped: design.groups.map(g => g.name) }; }
      const g0 = design.groups[0] || { split: 'length', target: 50 };
      const n = coneSplitCount(prof.total, g0, design.minLen);
      const parts = [];
      for (let i = 0; i < n; i++) {
        const x0 = prof.total * i / n, x1 = prof.total * (i + 1) / n, xm = (x0 + x1) / 2;
        let acc = 0, gid = null;
        for (const g of design.groups) { if (xm <= acc + g.len) { gid = g.id; break; } acc += g.len; }
        parts.push(mk(gid, x0, x1, old.length === n ? old[i] : null));
      }
      design.parts = parts.concat(design.parts.filter(p => p.group == null));
      return { design, skipped };
    }
    /* parts not from any group (bends, added cones) stay after the group whose parts came before them */
    const gids = new Set(design.groups.map(g => g.id));
    const attach = new Map([['__start', []]]);
    design.groups.forEach(g => attach.set(g.id, []));
    let lastG = '__start';
    design.parts.forEach(p => { if (gids.has(p.group)) lastG = p.group; else { p.group = null; attach.get(lastG).push(p); } });
    let x0 = 0;
    const out = attach.get('__start').slice();
    design.groups.forEach(g => {
      const mine = design.parts.filter(p => p.group === g.id);
      const regen = !pick || pick.has(g.id);
      const blocked = mine.some(p => p.locked || !p.linked);
      if (!regen || (blocked && !opt.force)) {
        if (regen && blocked) skipped.push(g.name);
        mine.forEach(p => out.push(p));
      } else {
        const n = coneSplitCount(g.len, g, design.minLen);
        const keep = mine.length === n ? mine : null;
        for (let i = 0; i < n; i++) out.push(mk(g.id, x0 + g.len * i / n, x0 + g.len * (i + 1) / n, keep ? keep[i] : null));
      }
      attach.get(g.id).forEach(p => out.push(p));
      x0 += g.len;
    });
    design.parts = out;
    return { design, skipped };
  }

  /* ---------------- part operations (each returns a new design; throws Error with a plain message) ---------------- */
  function coneNeedRun(design, sel, min) {
    const s = sel.slice().sort((a, b) => a - b);
    if (s.length < (min || 1)) throw new Error(min > 1 ? 'Select at least ' + min + ' parts next to each other.' : 'Select a part first.');
    for (let i = 1; i < s.length; i++) if (s[i] !== s[i - 1] + 1) throw new Error('The selected parts are not next to each other.');
    s.forEach(i => { if (!design.parts[i]) throw new Error('No part ' + (i + 1) + '.'); });
    return s;
  }
  function coneNoLocked(design, s) { s.forEach(i => { if (design.parts[i].locked) throw new Error('Part ' + (i + 1) + ' is locked: unlock it first.'); }); }
  function coneNoBends(design, s, what) { s.forEach(i => { if (design.parts[i].kind === 'bend') throw new Error('Only cones can be ' + what + '; part ' + (i + 1) + ' is a mandrel bend.'); }); }
  function coneUnlink(p) { p.linked = false; return p; }

  /* split cone i at the fraction f of its axial length: the first piece keeps angle 1, the second angle 2 */
  function coneOpSplit(d0, i, f) {
    const d = coneClone(d0); coneNeedRun(d, [i]); coneNoLocked(d, [i]); coneNoBends(d, [i], 'split');
    f = f == null ? 0.5 : f;
    const p = d.parts[i], L1 = p.len * f, L2 = p.len - L1;
    if (d.minLen > 0 && (L1 < d.minLen - 1e-9 || L2 < d.minLen - 1e-9)) throw new Error('A piece would be shorter than the minimum cone length (' + d.minLen + ' mm).');
    const dm = p.d1 + (p.d2 - p.d1) * f;
    const A = coneUnlink(Object.assign(coneClone(p), { d2: dm, len: L1, a2: 0 }));
    const B = coneUnlink(Object.assign(coneClone(p), { id: coneNextId(d), d1: dm, len: L2, a1: 0, rot: 0 }));
    A.orig = coneOrigOf(A); B.orig = coneOrigOf(B);
    d.parts.splice(i, 1, A, B);
    return d;
  }
  /* combine a run of parts into one cone from the first start face to the last end face. Exact when the run is
     straight through or bends in one plane; otherwise the end face is the nearest the one-plane rule allows and the
     parts after move (the move is returned as design.lastMove). */
  function coneOpCombine(d0, sel) {
    const d = coneClone(d0); const s = coneNeedRun(d, sel, 2); coneNoLocked(d, s); coneNoBends(d, s, 'combined');
    const pl = conePlace(d), A = pl[s[0]], B = pl[s[s.length - 1]];
    const after = pl[s[s.length - 1] + 1];
    const np = coneAimPart(A.start, B.e, B.end.n, d.parts[s[0]]);
    np.d1 = d.parts[s[0]].d1; np.d2 = d.parts[s[s.length - 1]].d2; np.seam = d.parts[s[0]].seam;
    np.linked = false; np.orig = coneOrigOf(np);
    d.parts.splice(s[0], s.length, np);
    if (after) {
      const fix = coneFixTwist(d, s[0], B.end);
      d.lastMove = fix;
    } else d.lastMove = 0;
    return d;
  }
  /* a part (copy of tpl) from start joint J aimed at point E, its end face as near the normal nE as one tilt plane allows */
  function coneAimPart(J, E, nE, tpl) {
    const p = coneClone(tpl);
    const dv = cvSub(E, J.o), L = cvLen(dv), z = cvNorm(dv);
    let t = cvSub(z, cvScale(J.n, cvDot(z, J.n)));
    if (cvLen(t) < 1e-12) {
      t = nE ? cvSub(nE, cvScale(J.n, cvDot(nE, J.n))) : null;
      if (!t || cvLen(t) < 1e-12) t = J.u;
    }
    t = cvNorm(t);
    const w = cvCross(J.n, t);
    p.len = L;
    p.a1 = cvAngleAbout(J.n, z, w) * R2D;
    p.rot = coneWrapDeg(Math.atan2(cvDot(t, J.v), cvDot(t, J.u)) * R2D);
    if (nE) {
      const q = cvSub(nE, cvScale(w, cvDot(nE, w)));
      p.a2 = cvLen(q) > 1e-12 ? cvAngleAbout(z, cvNorm(q), w) * R2D : 0;
    } else p.a2 = 0;
    return p;
  }
  /* after part i changed, turn the next part's rotation so its tilt direction stays where it was in space as near as
     possible (exact when the end face normal is unchanged). Returns how far the old end centre moved (mm). */
  function coneFixTwist(d, i, oldEnd) {
    const pl = conePlace(d), f = pl[i];
    const nxt = d.parts[i + 1];
    if (nxt && oldEnd) {
      const dTw = cvAngleAbout(f.end.u, cvSub(oldEnd.u, cvScale(f.end.n, cvDot(oldEnd.u, f.end.n))), f.end.n) * R2D;
      nxt.rot = coneWrapDeg((nxt.rot || 0) + dTw);
    }
    return oldEnd ? cvDist(f.e, oldEnd.o) : 0;
  }
  /* equal lengths and equal joint angles over a run of cones; total length and the run's two end angles kept.
     opt.ends: also share out the two end angles (they are then equal halves of the same joint angle). */
  function coneOpEqualize(d0, sel, opt) {
    const d = coneClone(d0); const s = coneNeedRun(d, sel, 2); coneNoLocked(d, s); coneNoBends(d, s, 'equalized');
    const ps = s.map(i => d.parts[i]), n = ps.length;
    const Ltot = ps.reduce((a, p) => a + p.len, 0);
    const xs = [0]; ps.forEach(p => xs.push(xs[xs.length - 1] + p.len));
    const dAt = x => { for (let k = 0; k < n; k++) if (x <= xs[k + 1] + 1e-9) { const f = (x - xs[k]) / ps[k].len; return ps[k].d1 + (ps[k].d2 - ps[k].d1) * f; } return ps[n - 1].d2; };
    let S = 0; for (let k = 0; k + 1 < n; k++) S += ps[k].a2 + ps[k + 1].a1;
    let first = ps[0].a1, last = ps[n - 1].a2, half;
    if (opt && opt.ends) { half = (first + S + last) / (2 * n); first = half; last = half; } else half = S / (2 * (n - 1));
    ps.forEach((p, k) => {
      p.len = Ltot / n; p.d1 = dAt(Ltot * k / n); p.d2 = dAt(Ltot * (k + 1) / n);
      p.a1 = k === 0 ? first : half; p.a2 = k === n - 1 ? last : half;
      coneUnlink(p);
    });
    return d;
  }
  /* diameters straight from the run's first diameter to its last, along the axial length */
  function coneOpLinearize(d0, sel) {
    const d = coneClone(d0); const s = coneNeedRun(d, sel, 1); coneNoLocked(d, s); coneNoBends(d, s, 'linearized');
    const ps = s.map(i => d.parts[i]), Lt = ps.reduce((a, p) => a + p.len, 0), D1 = ps[0].d1, D2 = ps[ps.length - 1].d2;
    let x = 0;
    ps.forEach(p => { p.d1 = D1 + (D2 - D1) * x / Lt; x += p.len; p.d2 = D1 + (D2 - D1) * x / Lt; coneUnlink(p); });
    return d;
  }
  /* set a value on the selection: key one of d1, d2, len, a1, a2, rot, seam. For len with several parts the value
     is the total, shared out evenly (as the parts' lengths were in proportion) */
  function coneOpSet(d0, sel, key, value, opt) {
    const d = coneClone(d0); const s = coneNeedRun(d, sel, 1); coneNoLocked(d, s);
    if (PART_KEYS.indexOf(key) < 0 && ['od', 'wall', 'clr', 'angle'].indexOf(key) < 0) throw new Error('Unknown value ' + key + '.');
    if (key === 'len') {
      const tot = s.reduce((a, i) => a + d.parts[i].len, 0);
      s.forEach(i => { const p = d.parts[i]; if (p.kind === 'bend') throw new Error('A bend\'s length comes from its angle and radius.'); p.len = (opt && opt.each) ? value : value * p.len / tot; if (d.minLen > 0 && p.len < d.minLen - 1e-9) throw new Error('The entered length is under the minimum cone length (' + d.minLen + ' mm).'); coneUnlink(p); });
    } else {
      s.forEach(i => {
        const p = d.parts[i];
        if (p.kind === 'bend' && ['d1', 'd2', 'a1', 'a2', 'len'].indexOf(key) >= 0) throw new Error('Change a bend through its diameter, angle and radius.');
        p[key] = (key === 'rot' || key === 'seam') ? coneWrapDeg(value) : value;
        if (key === 'd1' || key === 'd2' || key === 'len') coneUnlink(p);
        if (p.kind === 'bend') coneBendSync(p, d);
      });
    }
    return d;
  }
  /* add to a value on the selection (the wheel edit). Lengths share the step evenly. */
  function coneOpNudge(d0, sel, key, step) {
    const d = coneClone(d0); const s = coneNeedRun(d, sel, 1); coneNoLocked(d, s);
    s.forEach(i => {
      const p = d.parts[i];
      if (p.kind === 'bend') { if (key === 'a1' || key === 'a2' || key === 'ang') { p.angle += step; coneBendSync(p, d); return; } if (key === 'rot' || key === 'seam') { p[key] = coneWrapDeg(p[key] + step); return; } if (key === 'd1' || key === 'd2') { p.od += step; coneBendSync(p, d); return; } return; }
      if (key === 'ang') { p.a1 += step / 2; p.a2 += step / 2; }
      else if (key === 'len') { p.len = Math.max(d.minLen > 0 ? d.minLen : 1, p.len + step / s.length); }
      else if (key === 'rot' || key === 'seam') p[key] = coneWrapDeg(p[key] + step);
      else if (key === 'a1' || key === 'a2') p[key] = Math.max(-88, Math.min(88, p[key] + step));
      else if (key === 'd') { p.d1 = Math.max(1, p.d1 + step); p.d2 = Math.max(1, p.d2 + step); }
      else p[key] = Math.max(1, p[key] + step);
      if (key === 'len' || key === 'd1' || key === 'd2') coneUnlink(p);
    });
    return d;
  }
  /* change the selection apart from the rest: apply the step, then aim the part after the selection from its new start
     at the point where it ended before, its end face as near the old one as one tilt plane allows, and turn the part
     after that to keep its lean. The rest of the chain stays where it was (exactly when the old end face can be kept;
     design.lastMove says how far the old end moved otherwise). */
  function coneOpFree(d0, sel, key, step) {
    const s = coneNeedRun(d0, sel, 1);
    const pl0 = conePlace(d0);
    const d = coneOpNudge(d0, s, key, step);
    const j = s[s.length - 1] + 1;
    d.lastMove = 0;
    if (!d.parts[j] || d.parts[j].kind === 'bend' || d.parts[j].locked) return d;
    const old = pl0[j], pl = conePlace(d);
    const np = coneAimPart(pl[j].start, old.e, old.end.n, d.parts[j]);
    np.linked = false;
    d.parts[j] = np;
    d.lastMove = coneFixTwist(d, j, old.end);
    const plN = conePlace(d), last = plN.length - 1;
    if (last > j) d.lastMove = Math.max(d.lastMove, cvDist(plN[last].e, pl0[last].e));
    return d;
  }
  function coneOpLock(d0, sel, on) { const d = coneClone(d0); coneNeedRun(d, sel, 1).forEach(i => { d.parts[i].locked = on == null ? !d.parts[i].locked : !!on; }); return d; }
  function coneOpReset(d0, sel) {
    const d = coneClone(d0); const s = coneNeedRun(d, sel, 1); coneNoLocked(d, s);
    s.forEach(i => { const p = d.parts[i]; Object.keys(p.orig || {}).forEach(k => { p[k] = p.orig[k]; }); if (p.kind === 'bend') coneBendSync(p, d); });
    return d;
  }
  /* mirror the whole design in the plane of the start face normal and the start frame's u: every rotation and seam turns
     the other way round. Twice gives the design back. */
  function coneOpMirror(d0) {
    const d = coneClone(d0);
    d.parts.forEach(p => { p.rot = coneWrapDeg(-(p.rot || 0)); p.seam = coneWrapDeg(-(p.seam || 0)); if (p.orig) { p.orig.rot = coneWrapDeg(-(p.orig.rot || 0)); p.orig.seam = coneWrapDeg(-(p.orig.seam || 0)); } });
    return d;
  }
  /* add a cone after part i (or at the start when i < 0): a straight piece of the joint's diameter */
  function coneOpAdd(d0, i, o) {
    const d = coneClone(d0);
    const prev = d.parts[i];
    const dd = prev ? prev.d2 : (d.parts[0] ? d.parts[0].d1 : 50);
    const p = coneMakePart(Object.assign({ id: coneNextId(d), d1: dd, d2: dd, len: Math.max(d.minLen || 0, prev && prev.kind !== 'bend' ? prev.len : 50), tube: !!d.tubeEqual }, o || {}));
    p.orig = coneOrigOf(p);
    d.parts.splice(i + 1, 0, p);
    return d;
  }
  function coneOpRemove(d0, sel) {
    const d = coneClone(d0); const s = coneNeedRun(d, sel, 1); coneNoLocked(d, s);
    d.parts.splice(s[0], s.length);
    return d;
  }
  /* cone to mandrel bend and back. To a bend: angle a1 + a2, radius from the chord (exact place when a1 = a2). */
  function coneOpToBend(d0, i, o) {
    const d = coneClone(d0); coneNeedRun(d, [i]); coneNoLocked(d, [i]);
    const p = d.parts[i];
    if (p.kind === 'bend') return d;
    const A = (p.a1 + p.a2) || 90, wall = (o && o.wall) || d.t;
    const od = d.sizes === 'inside' ? p.d1 + 2 * wall : p.d1;
    const clr = (o && o.clr) || (Math.abs(p.a1 + p.a2) > 1e-6 ? p.len / (2 * Math.sin(Math.abs(A) / 2 * D2R)) : 1.5 * od);
    const b = coneMakeBend(Object.assign({ id: p.id, od, wall, angle: A, clr, rot: p.rot, seam: p.seam, group: null, linked: false }, o || {}), d);
    d.parts[i] = b;
    return d;
  }
  function coneOpToCone(d0, i) {
    const d = coneClone(d0); coneNeedRun(d, [i]); coneNoLocked(d, [i]);
    const p = d.parts[i];
    if (p.kind !== 'bend') return d;
    const c = coneMakePart({ id: p.id, d1: p.d1, d2: p.d2, len: p.len, a1: p.a1, a2: p.a2, rot: p.rot, seam: p.seam, tube: !!d.tubeEqual, wall: p.wall });
    c.orig = coneOrigOf(c);
    d.parts[i] = c;
    return d;
  }
  /* a library bend into part i (a bend or a cone) */
  function coneOpUseBend(d0, i, lib) {
    let d = coneClone(d0); coneNeedRun(d, [i]); coneNoLocked(d, [i]);
    if (d.parts[i].kind !== 'bend') d = coneOpToBend(d, i);
    const p = d.parts[i];
    Object.assign(p, { od: lib.od_mm, wall: lib.wall_mm != null ? lib.wall_mm : p.wall, clr: lib.clr_mm, angle: lib.angle, libId: lib.id, libAngle: lib.angle, note: lib.brand ? (lib.brand + ' ' + (lib.pn || '')).trim() : '' });
    coneBendSync(p, d); p.orig = coneOrigOf(p);
    return d;
  }
  /* a bend from the library whose angle was changed afterwards */
  function coneBendModified(p) { return p.kind === 'bend' && p.libId != null && p.libAngle != null && Math.abs(p.angle - p.libAngle) > 1e-6; }

  /* line the seams up: each part's seam turned to meet the previous part's seam point on their shared face */
  function coneOpAlignSeams(d0, sel) {
    const d = coneClone(d0);
    const s = sel && sel.length ? coneNeedRun(d, sel, 1) : d.parts.map((_, i) => i);
    for (const i of s) {
      if (i === 0) continue;
      const pl = conePlace(d), A = pl[i - 1], B = pl[i];
      const pa = coneSeamPoint(A, d, 'end'), dir = cvSub(pa, B.o);
      const q = cvSub(dir, cvScale(B.z, cvDot(dir, B.z)));
      d.parts[i].seam = coneWrapDeg(Math.atan2(cvDot(q, B.ey), cvDot(q, B.ex)) * R2D);
    }
    return d;
  }
  /* the seam's point on a part's start or end face (on the neutral surface) */
  function coneSeamPoint(f, design, which) {
    const p = f.part, R = coneRadii(p, design, 'neutral');
    const ph = (p.seam || 0) * D2R, c = Math.cos(ph), s = Math.sin(ph);
    const k = p.len > 0 ? (R.r2 - R.r1) / p.len : 0;
    let z;
    if (which === 'end') { const T2 = Math.tan(p.a2 * D2R); z = (p.len - R.r1 * c * T2) / (1 + k * c * T2); }
    else { const T1 = Math.tan(p.a1 * D2R); z = R.r1 * c * T1 / (1 - k * c * T1); }
    const r = R.r1 + k * z;
    return cvAdd(f.o, cvAdd(cvScale(f.z, z), cvAdd(cvScale(f.ex, r * c), cvScale(f.ey, r * s))));
  }
  /* joints whose seams do not meet: the angle between the two seam points round the joint face (degrees) */
  function coneSeamMismatch(design, tolDeg) {
    const pl = conePlace(design), out = [];
    tolDeg = tolDeg == null ? 1 : tolDeg;
    for (let i = 1; i < pl.length; i++) {
      const A = pl[i - 1], B = pl[i];
      if (A.part.kind === 'bend' || B.part.kind === 'bend') continue;
      const J = B.start, pa = cvSub(coneSeamPoint(A, design, 'end'), J.o), pb = cvSub(coneSeamPoint(B, design, 'start'), J.o);
      const qa = cvSub(pa, cvScale(J.n, cvDot(pa, J.n))), qb = cvSub(pb, cvScale(J.n, cvDot(pb, J.n)));
      const ang = Math.abs(cvAngleAbout(qa, qb, J.n) * R2D);
      if (ang > tolDeg) out.push({ joint: i, between: [i, i + 1], deg: ang });
    }
    return out;
  }

  /* ---------------- selection info ---------------- */
  function coneInfo(design, sel) {
    const s = (sel && sel.length ? sel : design.parts.map((_, i) => i)).filter(i => design.parts[i]);
    let L = 0, V = 0, dmax = -Infinity, dmin = Infinity;
    s.forEach(i => { const p = design.parts[i]; L += conePartCentreLen(p); V += coneVolume(p, design); dmax = Math.max(dmax, p.d1, p.d2); dmin = Math.min(dmin, p.d1, p.d2); });
    return { count: s.length, length: L, volume: V, dmax: s.length ? dmax : 0, dmin: s.length ? dmin : 0 };
  }

  /* ---------------- undo / redo: a stack of whole-design states ---------------- */
  function coneEditor(design) {
    const st = { cur: coneClone(design), past: [], future: [], limit: 200 };
    return {
      get design() { return st.cur; },
      exec(name, fn) {
        const next = fn(coneClone(st.cur));
        if (!next) return st.cur;
        st.past.push({ name, state: st.cur }); if (st.past.length > st.limit) st.past.shift();
        st.future.length = 0; st.cur = next; return st.cur;
      },
      undo() { const e = st.past.pop(); if (!e) return null; st.future.push({ name: e.name, state: st.cur }); st.cur = e.state; return e.name; },
      redo() { const e = st.future.pop(); if (!e) return null; st.past.push({ name: e.name, state: st.cur }); st.cur = e.state; return e.name; },
      replace(d) { st.cur = coneClone(d); },
      canUndo() { return st.past.length > 0; }, canRedo() { return st.future.length > 0; },
      names() { return { undo: st.past.map(e => e.name), redo: st.future.map(e => e.name) }; }
    };
  }

  /* ---------------- start position from three points on a flange ---------------- */
  /* the circle through three points: centre, radius and the plane's normal (right-handed through p1, p2, p3) */
  function coneCircle3(p1, p2, p3) {
    const a = cvSub(p2, p1), b = cvSub(p3, p1), n = cvCross(a, b), nn = cvDot(n, n);
    if (nn < 1e-18) return null;
    const c = cvAdd(p1, cvScale(cvAdd(cvScale(cvCross(n, a), cvDot(b, b)), cvScale(cvCross(b, n), cvDot(a, a))), 1 / (2 * nn)));
    return { c, r: cvDist(c, p1), n: cvNorm(n) };
  }
  /* a new start frame: from three points (flip turns the flow the other way), then tilt (deg, about u x n), spin about n
     (deg), and a move along the normal (mm) */
  function coneStartFrom(design0, o) {
    const d = coneClone(design0);
    const s = d.start;
    let n = cvNorm(s.n), org = s.o.slice(), u = cvPerp(n, s.u);
    if (o.points) { const c = coneCircle3(o.points[0], o.points[1], o.points[2]); if (!c) throw new Error('The three points lie on one line.'); org = c.c; n = c.n; u = cvPerp(n, u); }
    if (o.flip) n = cvScale(n, -1);
    if (o.tilt) { const ax = cvNorm(cvCross(u, n)); n = cvNorm(cvRot(n, ax, o.tilt * D2R)); u = cvNorm(cvRot(u, ax, o.tilt * D2R)); }
    if (o.spin) u = cvNorm(cvRot(u, n, o.spin * D2R));
    if (o.move) org = cvAdd(org, cvScale(n, o.move));
    d.start = { o: org, n, u: cvPerp(n, u) };
    return d;
  }

  /* ---------------- project (several designs) ---------------- */
  function coneNewProject(o) {
    return Object.assign({ format: 'cone-builder-project', version: 1, name: 'Project', designs: [coneNewDesign()], current: 0, compare: null,
      refModels: [], ownBends: [], images: [], settings: {} }, o || {});
  }

  /* the parts with their frames, for a CAD program (the Fusion add-in) to build each part as a solid: every vector in mm
     in the design's axes. A cone: the surface r(z) = r1 + (r2 - r1) z / len about axis.z from axis.o, cut by the planes
     through start.o (normal start.n) and end.o (normal end.n); axis.x is the side the cuts lean toward, the seam is
     seamDeg from it about axis.z. A bend: the arc of radius clr from start.o, starting along start.n and turning toward
     axis.x (the bend's plane), angle deg. Radii outside, inside and on the neutral line. */
  /* opt.codes: one part code per part (the page's ConeExport.codeFor), which the add-in names each body by. Each joint
     carries its frame's u as well (round two): for a bend, end.u is the arc's end normal toward its centre. */
  function coneFusionJson(design, opt) {
    const pl = conePlace(design), r6 = v => v.map(x => +x.toFixed(6)), codes = (opt && opt.codes) || [];
    return { format: 'cone-builder-parts', version: 1, units: 'mm', name: design.name, sizes: design.sizes, sheet: design.t,
      parts: pl.map((f, i) => {
        const p = f.part, Ro = coneRadii(p, design, 'outside'), Ri = coneRadii(p, design, 'inside'), Rn = coneRadii(p, design, 'neutral');
        return { i: i + 1, code: codes[i] != null ? String(codes[i]) : String(i + 1).padStart(2, '0'), kind: p.kind, tube: !!p.tube, d1: p.d1, d2: p.d2, len: p.len, a1: p.a1, a2: p.a2, rot: p.rot, seamDeg: p.seam,
          od: p.od, wall: p.wall, clr: p.clr, angle: p.angle, libId: p.libId,
          radii: { outside: [Ro.r1, Ro.r2], inside: [Ri.r1, Ri.r2], neutral: [Rn.r1, Rn.r2] },
          start: { o: r6(f.o), n: r6(f.start.n), u: r6(f.start.u) }, axis: { o: r6(f.o), z: r6(f.z), x: r6(f.ex), y: r6(f.ey) }, end: { o: r6(f.e), n: r6(f.end.n), u: r6(f.end.u) } };
      }) };
  }

  /* comparisons used by the tests: two designs' parts the same within tol */
  function coneSameParts(a, b, tol) {
    tol = tol == null ? 1e-9 : tol;
    if (a.parts.length !== b.parts.length) return false;
    for (let i = 0; i < a.parts.length; i++) for (const k of PART_KEYS) {
      let x = a.parts[i][k] || 0, y = b.parts[i][k] || 0;
      if (k === 'rot' || k === 'seam') { if (Math.abs(coneWrapDeg(x - y)) > tol) return false; } else if (Math.abs(x - y) > tol) return false;
    }
    return true;
  }

  return {
    D2R, R2D, MM_IN, PART_KEYS,
    vec: { add: cvAdd, sub: cvSub, scale: cvScale, dot: cvDot, cross: cvCross, len: cvLen, norm: cvNorm, dist: cvDist, lerp: cvLerp, rot: cvRot, perp: cvPerp, angleAbout: cvAngleAbout, angle: cvAngle },
    wrapDeg: coneWrapDeg, clone: coneClone,
    makePart: coneMakePart, makeBend: coneMakeBend, bendSync: coneBendSync, origOf: coneOrigOf, newDesign: coneNewDesign, nextId: coneNextId,
    newProject: coneNewProject, makeGroup: coneMakeGroup, groupSlope: coneGroupSlope, lenForSlope: coneLenForSlope,
    startFrame: coneStartFrame, place: conePlace, centreline: coneCentreline, jointAngles: coneJointAngles,
    halfAngle: coneHalfAngle, radii: coneRadii, volume: coneVolume, frustumVolume: coneFrustumVolume, checkPart: coneCheckPart, centreLen: conePartCentreLen,
    pchip: conePchip, profile: coneProfile, splitCount: coneSplitCount, generate: coneGenerate,
    ops: { split: coneOpSplit, combine: coneOpCombine, equalize: coneOpEqualize, linearize: coneOpLinearize, set: coneOpSet, nudge: coneOpNudge,
      lock: coneOpLock, reset: coneOpReset, mirror: coneOpMirror, add: coneOpAdd, remove: coneOpRemove, toBend: coneOpToBend, toCone: coneOpToCone,
      useBend: coneOpUseBend, alignSeams: coneOpAlignSeams, free: coneOpFree },
    aimPart: coneAimPart, fixTwist: coneFixTwist, bendModified: coneBendModified, seamPoint: coneSeamPoint, seamMismatch: coneSeamMismatch,
    info: coneInfo, editor: coneEditor, circle3: coneCircle3, startFrom: coneStartFrom, sameParts: coneSameParts, fusionJson: coneFusionJson
  };
}));
