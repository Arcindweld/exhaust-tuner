/* Cone Builder reference models: STL scans of the car or engine read (binary and ASCII), moved, turned and scaled,
   measured, scaled to a known dimension, made lighter for drawing while the view moves, and checked against the parts:
   red where a part touches (or goes into) a model or another part, yellow where it comes closer than the clearance.
   Pure functions, no DOM. window.ConeScan in a page; require() in Node.
   Distances: a uniform grid of the model's triangles; each part's outside surface is sampled (rings along it) and
   every sample's nearest triangle is found by searching the grid cells shell by shell, the distance signed by that
   triangle's normal (a sample behind the model's surface is inside it: a touch); the model's vertices are also
   tested against each part's own surface (signed: inside the tube is a touch), so a model that pierces a part between
   samples is still caught. Part to part uses the exact signed distance to the other part's surface. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cone_core.js'));
  else root.ConeScan = factory(root.ConeCore);
}(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';
  const V = C.vec, D2R = Math.PI / 180;

  /* ---------------- STL ---------------- */
  /* an STL file (ArrayBuffer or Uint8Array) to {tris: Float32Array (9 numbers a triangle), count, ascii, name} */
  function csReadStl(buf) {
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (u8.length >= 84) {
      const n = dv.getUint32(80, true);
      if (84 + 50 * n === u8.length) {
        const tris = new Float32Array(9 * n);
        for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) tris[9 * i + k] = dv.getFloat32(84 + 50 * i + 12 + 4 * k, true);
        let name = ''; for (let i = 0; i < 80 && u8[i]; i++) name += String.fromCharCode(u8[i]);
        return { tris, count: n, ascii: false, name: name.trim() };
      }
    }
    let text = '';
    for (let i = 0; i < u8.length; i += 65536) text += String.fromCharCode.apply(null, u8.subarray(i, Math.min(u8.length, i + 65536)));
    if (!/^\s*solid/i.test(text) || !/facet/i.test(text)) throw new Error('This is not an STL file: neither binary STL (its size does not match its triangle count) nor ASCII STL.');
    const nums = [], re = /vertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g;
    let m; while ((m = re.exec(text))) nums.push(+m[1], +m[2], +m[3]);
    if (nums.length % 9) throw new Error('The ASCII STL has a facet without three vertices.');
    const nm = /^\s*solid\s*([^\r\n]*)/i.exec(text);
    return { tris: new Float32Array(nums), count: nums.length / 9, ascii: true, name: nm ? nm[1].trim() : '' };
  }
  function csWriteStlBinary(tris, name) {
    const n = tris.length / 9, out = new Uint8Array(84 + 50 * n), dv = new DataView(out.buffer);
    const nm = String(name || 'cone builder').slice(0, 79); for (let i = 0; i < nm.length; i++) out[i] = nm.charCodeAt(i) & 127;
    dv.setUint32(80, n, true);
    for (let i = 0; i < n; i++) {
      const a = [tris[9 * i], tris[9 * i + 1], tris[9 * i + 2]], b = [tris[9 * i + 3], tris[9 * i + 4], tris[9 * i + 5]], c = [tris[9 * i + 6], tris[9 * i + 7], tris[9 * i + 8]];
      const nr = V.norm(V.cross(V.sub(b, a), V.sub(c, a)));
      for (let k = 0; k < 3; k++) dv.setFloat32(84 + 50 * i + 4 * k, nr[k] || 0, true);
      for (let k = 0; k < 9; k++) dv.setFloat32(84 + 50 * i + 12 + 4 * k, tris[9 * i + k], true);
    }
    return out;
  }
  function csWriteStlAscii(tris, name) {
    const L = ['solid ' + (name || 'cone builder')];
    for (let i = 0; i < tris.length; i += 9) {
      const a = [tris[i], tris[i + 1], tris[i + 2]], b = [tris[i + 3], tris[i + 4], tris[i + 5]], c = [tris[i + 6], tris[i + 7], tris[i + 8]], nr = V.norm(V.cross(V.sub(b, a), V.sub(c, a)));
      L.push(' facet normal ' + nr.join(' '), '  outer loop', '   vertex ' + a.join(' '), '   vertex ' + b.join(' '), '   vertex ' + c.join(' '), '  endloop', ' endfacet');
    }
    L.push('endsolid ' + (name || 'cone builder'));
    return L.join('\n') + '\n';
  }
  /* small meshes for the checks: a box and an open tube */
  function csBoxMesh(min, max) {
    const [x0, y0, z0] = min, [x1, y1, z1] = max;
    const P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    const F = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]];
    return new Float32Array([].concat(...F.map(f => [].concat(...f.map(i => P[i])))));
  }
  function csTubeMesh(r, len, n, axis) {
    const out = [], ax = axis || 'x';
    const pt = (ph, x) => ax === 'x' ? [x, r * Math.cos(ph), r * Math.sin(ph)] : ax === 'y' ? [r * Math.cos(ph), x, r * Math.sin(ph)] : [r * Math.cos(ph), r * Math.sin(ph), x];
    for (let i = 0; i < n; i++) {
      const a = 2 * Math.PI * i / n, b = 2 * Math.PI * (i + 1) / n;
      out.push(...pt(a, 0), ...pt(b, 0), ...pt(b, len), ...pt(a, 0), ...pt(b, len), ...pt(a, len));
    }
    return new Float32Array(out);
  }

  /* ---------------- moving, turning, scaling ---------------- */
  /* a model's placement: world = pos + Rz Ry Rx (scale x local), angles in degrees about the world axes */
  function csMatrix(tf) {
    const [rx, ry, rz] = (tf && tf.rot || [0, 0, 0]).map(a => a * D2R), s = tf && tf.scale != null ? tf.scale : 1;
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    const R = [[cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx], [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx], [-sy, cy * sx, cy * cx]];
    return { R, s, t: (tf && tf.pos) || [0, 0, 0] };
  }
  function csApply(M, p) { const q = [p[0] * M.s, p[1] * M.s, p[2] * M.s]; return [M.R[0][0] * q[0] + M.R[0][1] * q[1] + M.R[0][2] * q[2] + M.t[0], M.R[1][0] * q[0] + M.R[1][1] * q[1] + M.R[1][2] * q[2] + M.t[1], M.R[2][0] * q[0] + M.R[2][1] * q[1] + M.R[2][2] * q[2] + M.t[2]]; }
  function csWorld(tris, tf) {
    const M = csMatrix(tf), out = new Float32Array(tris.length);
    for (let i = 0; i < tris.length; i += 3) { const q = csApply(M, [tris[i], tris[i + 1], tris[i + 2]]); out[i] = q[0]; out[i + 1] = q[1]; out[i + 2] = q[2]; }
    return out;
  }
  function csBounds(tris) {
    const a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < tris.length; i += 3) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], tris[i + k]); b[k] = Math.max(b[k], tris[i + k]); }
    return { min: a, max: b, size: V.sub(b, a), centre: V.lerp(a, b, 0.5) };
  }
  /* measuring between two points: the distance and its X, Y, Z parts */
  function csMeasure(p, q) { const d = V.sub(q, p); return { d: V.len(d), dx: d[0], dy: d[1], dz: d[2] }; }
  /* the scale that makes the distance between two points of the model (world) the wanted one */
  function csScaleTo(tf, p, q, wanted) {
    const now = V.dist(p, q);
    if (!(now > 1e-9)) throw new Error('Pick two different points on the model.');
    if (!(wanted > 0)) throw new Error('Give the dimension the two points should be apart.');
    const t = JSON.parse(JSON.stringify(tf || {})), f = wanted / now;
    const M = csMatrix(tf), base = M.t;
    t.scale = (tf && tf.scale != null ? tf.scale : 1) * f;
    /* keep the first point where it is: world = t + f (p - t) after scaling, so shift by (1 - f)(p - t) */
    t.pos = V.add(base, V.scale(V.sub(p, base), 1 - f));
    return t;
  }

  /* ---------------- render data ---------------- */
  /* indexed positions and flat normals of a triangle soup, for drawing */
  function csDrawable(tris) {
    const n = tris.length / 9, pos = new Float32Array(tris), nrm = new Float32Array(tris.length), idx = new Uint32Array(3 * n);
    for (let i = 0; i < n; i++) {
      const o = 9 * i, a = [tris[o], tris[o + 1], tris[o + 2]], b = [tris[o + 3], tris[o + 4], tris[o + 5]], c = [tris[o + 6], tris[o + 7], tris[o + 8]];
      const nr = V.norm(V.cross(V.sub(b, a), V.sub(c, a)));
      for (let k = 0; k < 3; k++) { nrm[o + 3 * k] = nr[0]; nrm[o + 3 * k + 1] = nr[1]; nrm[o + 3 * k + 2] = nr[2]; idx[3 * i + k] = 3 * i + k; }
    }
    return { pos, nrm, idx };
  }
  /* a lighter copy of a big scan for drawing while the view moves: vertices clustered on a grid, collapsed triangles dropped */
  function csSimplify(tris, target) {
    const n = tris.length / 9;
    if (n <= target) return tris;
    const B = csBounds(tris);
    let area = 0;
    for (let i = 0; i < tris.length; i += 9) area += V.len(V.cross(V.sub([tris[i + 3], tris[i + 4], tris[i + 5]], [tris[i], tris[i + 1], tris[i + 2]]), V.sub([tris[i + 6], tris[i + 7], tris[i + 8]], [tris[i], tris[i + 1], tris[i + 2]]))) / 2;
    /* a surface of area A in cells of side c keeps about A / c^2 vertices and twice that in triangles */
    const cell = Math.max(1e-6, Math.sqrt(area / (target / 2)));
    const key = (x, y, z) => Math.floor((x - B.min[0]) / cell) + ',' + Math.floor((y - B.min[1]) / cell) + ',' + Math.floor((z - B.min[2]) / cell);
    const sum = new Map();
    for (let i = 0; i < tris.length; i += 3) { const k = key(tris[i], tris[i + 1], tris[i + 2]); const s = sum.get(k) || [0, 0, 0, 0]; s[0] += tris[i]; s[1] += tris[i + 1]; s[2] += tris[i + 2]; s[3]++; sum.set(k, s); }
    const out = [];
    for (let i = 0; i < tris.length; i += 9) {
      const ks = [key(tris[i], tris[i + 1], tris[i + 2]), key(tris[i + 3], tris[i + 4], tris[i + 5]), key(tris[i + 6], tris[i + 7], tris[i + 8])];
      if (ks[0] === ks[1] || ks[1] === ks[2] || ks[0] === ks[2]) continue;
      ks.forEach(k => { const s = sum.get(k); out.push(s[0] / s[3], s[1] / s[3], s[2] / s[3]); });
    }
    return new Float32Array(out);
  }

  /* ---------------- the distance grid ---------------- */
  function csGrid(tris, cell) {
    const B = csBounds(tris), n = tris.length / 9;
    const c = cell > 0 ? cell : Math.max(1, Math.cbrt(Math.max(1, B.size[0] * B.size[1] * B.size[2]) / Math.max(1, n)) * 2);
    const dim = B.size.map(s => Math.max(1, Math.ceil(s / c) + 1));
    const cells = new Map();
    for (let i = 0; i < n; i++) {
      const o = 9 * i, lo = [0, 1, 2].map(k => Math.min(tris[o + k], tris[o + 3 + k], tris[o + 6 + k])), hi = [0, 1, 2].map(k => Math.max(tris[o + k], tris[o + 3 + k], tris[o + 6 + k]));
      const a = lo.map((v, k) => Math.floor((v - B.min[k]) / c)), b = hi.map((v, k) => Math.floor((v - B.min[k]) / c));
      for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++) { const k = x + dim[0] * (y + dim[1] * z); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(i); }
    }
    return { tris, B, c, dim, cells };
  }
  /* closest point on triangle abc to p (Ericson, Real-Time Collision Detection, 5.1.5) */
  function csClosestTri(p, a, b, c) {
    const ab = V.sub(b, a), ac = V.sub(c, a), ap = V.sub(p, a);
    const d1 = V.dot(ab, ap), d2 = V.dot(ac, ap); if (d1 <= 0 && d2 <= 0) return a;
    const bp = V.sub(p, b), d3 = V.dot(ab, bp), d4 = V.dot(ac, bp); if (d3 >= 0 && d4 <= d3) return b;
    const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return V.add(a, V.scale(ab, d1 / (d1 - d3)));
    const cp = V.sub(p, c), d5 = V.dot(ab, cp), d6 = V.dot(ac, cp); if (d6 >= 0 && d5 <= d6) return c;
    const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return V.add(a, V.scale(ac, d2 / (d2 - d6)));
    const va = d3 * d6 - d5 * d4; if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) return V.add(b, V.scale(V.sub(c, b), (d4 - d3) / ((d4 - d3) + (d5 - d6))));
    const den = 1 / (va + vb + vc); return V.add(a, V.add(V.scale(ab, vb * den), V.scale(ac, vc * den)));
  }
  /* the nearest distance from p to the grid's triangles, searched out to maxR (Infinity when nothing is that close) */
  function csNearest(G, p, maxR) {
    const t = G.tris, c = G.c, cp = [0, 1, 2].map(k => Math.floor((p[k] - G.B.min[k]) / c));
    let best = Infinity, bestQ = null, bestI = -1;
    const seen = new Set();
    const rings = Math.ceil(Math.min(maxR, 1e9) / c) + 1;
    for (let s = 0; s <= Math.min(rings, Math.max(...G.dim) + Math.max(...cp.map(Math.abs))); s++) {
      if (best < (s - 1) * c) break;
      for (let x = cp[0] - s; x <= cp[0] + s; x++) for (let y = cp[1] - s; y <= cp[1] + s; y++) for (let z = cp[2] - s; z <= cp[2] + s; z++) {
        if (Math.max(Math.abs(x - cp[0]), Math.abs(y - cp[1]), Math.abs(z - cp[2])) !== s) continue;
        if (x < 0 || y < 0 || z < 0 || x >= G.dim[0] || y >= G.dim[1] || z >= G.dim[2]) continue;
        const l = G.cells.get(x + G.dim[0] * (y + G.dim[1] * z)); if (!l) continue;
        for (const i of l) {
          if (seen.has(i)) continue; seen.add(i);
          const o = 9 * i, q = csClosestTri(p, [t[o], t[o + 1], t[o + 2]], [t[o + 3], t[o + 4], t[o + 5]], [t[o + 6], t[o + 7], t[o + 8]]), d = V.dist(p, q);
          if (d < best) { best = d; bestQ = q; bestI = i; }
        }
      }
    }
    if (!(best <= maxR)) return { d: Infinity, q: null, tri: -1, sd: Infinity };
    /* signed by the nearest triangle's own normal: behind the surface is negative (inside a closed model) */
    const o = 9 * bestI, nr = V.cross(V.sub([t[o + 3], t[o + 4], t[o + 5]], [t[o], t[o + 1], t[o + 2]]), V.sub([t[o + 6], t[o + 7], t[o + 8]], [t[o], t[o + 1], t[o + 2]]));
    const side = V.dot(V.sub(p, bestQ), nr);
    return { d: best, q: bestQ, tri: bestI, sd: side < 0 && best > 1e-9 ? -best : best };
  }

  /* ---------------- parts as surfaces ---------------- */
  /* points on a part's outside surface, about every step mm along and round it */
  function csPartSamples(f, design, step) {
    const p = f.part, R = C.radii(p, design, 'outside'), out = [];
    step = step > 0 ? step : 4;
    if (p.kind === 'bend') {
      const A = p.angle * D2R, M = Math.max(2, Math.ceil(p.clr * A / step)), N = Math.max(12, Math.ceil(2 * Math.PI * R.r1 / step));
      for (let j = 0; j <= M; j++) {
        const th = A * j / M, c = V.add(f.o, V.add(V.scale(f.start.n, p.clr * Math.sin(th)), V.scale(f.t, p.clr * (1 - Math.cos(th)))));
        const tg = V.add(V.scale(f.start.n, Math.cos(th)), V.scale(f.t, Math.sin(th))), e1 = V.norm(V.sub(f.t, V.scale(tg, V.dot(f.t, tg)))), e2 = V.cross(tg, e1);
        for (let i = 0; i < N; i++) { const ph = 2 * Math.PI * i / N; out.push(V.add(c, V.scale(V.add(V.scale(e1, Math.cos(ph)), V.scale(e2, Math.sin(ph))), R.r1))); }
      }
      return out;
    }
    const k = (R.r2 - R.r1) / p.len, T1 = Math.tan(p.a1 * D2R), T2 = Math.tan(p.a2 * D2R);
    const N = Math.max(12, Math.ceil(2 * Math.PI * Math.max(R.r1, R.r2) / step)), M = Math.max(1, Math.ceil(p.len / step));
    for (let i = 0; i < N; i++) {
      const ph = 2 * Math.PI * i / N, c = Math.cos(ph), s = Math.sin(ph);
      const z0 = R.r1 * c * T1 / (1 - k * c * T1), z1 = (p.len - R.r1 * c * T2) / (1 + k * c * T2);
      for (let j = 0; j <= M; j++) { const z = z0 + (z1 - z0) * j / M, r = R.r1 + k * z; out.push(V.add(f.o, V.add(V.scale(f.z, z), V.add(V.scale(f.ex, r * c), V.scale(f.ey, r * s))))); }
    }
    return out;
  }
  /* signed distance from a point to a part's outside surface: negative inside the tube (between its two cuts) */
  function csPartDist(f, design, q, insideOnly) {
    const p = f.part, R = C.radii(p, design, 'outside');
    if (p.kind === 'bend') {
      const ctr = V.add(f.o, V.scale(f.t, p.clr)), v = V.sub(q, ctr), w = V.norm(V.cross(f.start.n, f.t));
      const inPlane = V.sub(v, V.scale(w, V.dot(v, w)));
      const ang = Math.atan2(V.dot(inPlane, f.start.n), -V.dot(inPlane, f.t)), A = p.angle * D2R;
      if (ang >= 0 && ang <= A) { const ring = V.len(inPlane), cl = Math.hypot(ring - p.clr, V.dot(v, w)); return cl - R.r1; }
      if (insideOnly) return Infinity;
      const th = ang < 0 ? 0 : A, c = V.add(f.o, V.add(V.scale(f.start.n, p.clr * Math.sin(th)), V.scale(f.t, p.clr * (1 - Math.cos(th)))));
      return Math.max(0, V.dist(q, c) - R.r1);
    }
    const d = V.sub(q, f.o), x = V.dot(d, f.ex), y = V.dot(d, f.ey), z = V.dot(d, f.z);
    const k = (R.r2 - R.r1) / p.len, T1 = Math.tan(p.a1 * D2R), T2 = Math.tan(p.a2 * D2R), rho = Math.hypot(x, y), cb = 1 / Math.sqrt(1 + k * k);
    const inside = z >= x * T1 - 1e-9 && z <= p.len - x * T2 + 1e-9;
    if (inside) return (rho - (R.r1 + k * z)) * cb;
    if (insideOnly) return Infinity;
    let best = Infinity;
    for (let i = 0; i < 72; i++) {
      const ph = 2 * Math.PI * i / 72, c = Math.cos(ph), s = Math.sin(ph);
      for (const zz of [R.r1 * c * T1 / (1 - k * c * T1), (p.len - R.r1 * c * T2) / (1 + k * c * T2)]) { const r = R.r1 + k * zz; best = Math.min(best, Math.hypot(x - r * c, y - r * s, z - zz)); }
    }
    return best;
  }

  /* ---------------- the collision check ---------------- */
  /* models: [{name, world: Float32Array (world triangles), grid (optional), visible}]; others: [{design}] comparison
     designs. opt: clearance (mm), touch (mm, default 0.05), step (sample spacing, mm), self (check this design's parts
     that are not neighbours). Returns {states: [null | 'near' | 'touch'], min: [mm per part], touching, near, pairs} */
  function csCollide(design, models, others, opt) {
    opt = opt || {};
    const clr = opt.clearance != null ? opt.clearance : 5, touch = opt.touch != null ? opt.touch : 0.05, step = opt.step || 4;
    const pl = C.place(design), states = pl.map(() => null), mins = pl.map(() => Infinity), pairs = [];
    const mark = (i, d, what) => { if (d < mins[i]) mins[i] = d; const s = d <= touch ? 'touch' : d < clr ? 'near' : null; if (s === 'touch' || (s === 'near' && states[i] !== 'touch')) states[i] = s; if (s) pairs.push({ part: i, with: what, d }); };
    const samples = pl.map(f => csPartSamples(f, design, step));
    (models || []).filter(m => m.visible !== false).forEach(m => {
      const G = m.grid || csGrid(m.world);
      pl.forEach((f, i) => {
        let best = Infinity;
        for (const q of samples[i]) { const r = csNearest(G, q, clr + 1); if (r.sd < best) best = r.sd; }
        /* model vertices inside the tube (the surface samples cannot see a model that pierces between them) */
        const w = m.world, R = C.radii(f.part, design, 'outside'), ctr = V.lerp(f.o, f.e, 0.5);
        const rad = (f.part.kind === 'bend' ? f.part.clr * f.part.angle * D2R : f.part.len) / 2 + Math.max(R.r1, R.r2) * 2 + 1;
        for (let v = 0; v < w.length; v += 3) {
          const q = [w[v], w[v + 1], w[v + 2]];
          if (Math.abs(q[0] - ctr[0]) > rad || Math.abs(q[1] - ctr[1]) > rad || Math.abs(q[2] - ctr[2]) > rad) continue;
          const d = csPartDist(f, design, q, true);
          if (d < 0 && d < best) best = d;
        }
        if (best < Infinity) mark(i, best, m.name || 'model');
      });
    });
    const vs = (fa, da, sa, fb, db) => { let best = Infinity; for (const q of sa) { const d = csPartDist(fb, db, q); if (d < best) best = d; } return best; };
    if (opt.self !== false) for (let i = 0; i < pl.length; i++) for (let j = i + 2; j < pl.length; j++) {
      const d = Math.min(vs(pl[i], design, samples[i], pl[j], design), vs(pl[j], design, samples[j], pl[i], design));
      mark(i, d, 'part ' + (j + 1)); mark(j, d, 'part ' + (i + 1));
    }
    (others || []).forEach(o => {
      const po = C.place(o.design), so = po.map(f => csPartSamples(f, o.design, step));
      pl.forEach((f, i) => po.forEach((g, j) => { const d = Math.min(vs(f, design, samples[i], g, o.design), vs(g, o.design, so[j], f, design)); mark(i, d, (o.design.name || 'comparison') + ' part ' + (j + 1)); }));
    });
    return { states, min: mins, touching: states.filter(s => s === 'touch').length, near: states.filter(s => s === 'near').length, pairs, clearance: clr };
  }

  /* a model kept with the project: its triangles as base64 of a binary STL */
  function csB64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'latin1').toString('base64'); }
  function csUnB64(b64) { const s = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('latin1'); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function csMakeModel(name, stl) {
    const r = csReadStl(stl);
    return { name: name || r.name || 'Scan', stl: csB64(csWriteStlBinary(r.tris, name)), count: r.count, visible: true, alpha: 0.6, color: [0.55, 0.6, 0.66], tf: { pos: [0, 0, 0], rot: [0, 0, 0], scale: 1 } };
  }
  function csModelTris(model) { return csReadStl(csUnB64(model.stl)).tris; }

  return { readStl: csReadStl, writeStlBinary: csWriteStlBinary, writeStlAscii: csWriteStlAscii, boxMesh: csBoxMesh, tubeMesh: csTubeMesh,
    matrix: csMatrix, apply: csApply, world: csWorld, bounds: csBounds, measure: csMeasure, scaleTo: csScaleTo, drawable: csDrawable, simplify: csSimplify,
    grid: csGrid, closestTri: csClosestTri, nearest: csNearest, partSamples: csPartSamples, partDist: csPartDist, collide: csCollide,
    b64: csB64, unB64: csUnB64, makeModel: csMakeModel, modelTris: csModelTris };
}));
