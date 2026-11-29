// Reverse engineering from a scan (web/cone/cone_scan.js stations): slices of an STL square to a picked centreline, a
// least-squares circle per slice, its RMS, and slices that are not round refused; the stations feed the Rebuild from
// measurements template. On generated meshes with noise: a cone picked off its axis, a bent tube picked by a few
// rough clicks, an oval tube (every slice refused), a tube that turns oval half way, a scan with a hole in its side
// (kept) and one with only half of the tube (refused), heavy noise (refused); through the STL writer and reader too.
//   node web/tests/cone_scan_fit.js
const path = require('path');
const C = require(path.join(__dirname, '..', 'cone', 'cone_core.js'));
const S = require(path.join(__dirname, '..', 'cone', 'cone_scan.js'));
const K = require(path.join(__dirname, '..', 'cone', 'cone_calc.js'));
const V = C.vec;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const mmIn = mm => mm.toFixed(3) + ' mm (' + (mm / 25.4).toFixed(4) + ' in)';

/* a seeded normal noise (Box-Muller on a 32-bit LCG), so every run makes the same meshes */
function rng(seed) { let s = seed >>> 0; const u = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s + 0.5) / 4294967296; }; return () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()); }
/* a swept tube surface: centreline c(s) with frame (t, e1, e2) from frame(s), radii a(s), b(s) on e1, e2 (an oval when
   they differ), n round, m along over [0, L]; noise sigma (mm) on every vertex, shared vertices moved once; skip(phi)
   true leaves a triangle out (a hole in the scan) */
function sweep(L, frame, a, b, n, m, sigma, seed, skip) {
  const g = rng(seed), P = [];
  for (let j = 0; j <= m; j++) {
    const s = L * j / m, f = frame(s), row = [];
    for (let i = 0; i < n; i++) {
      const ph = 2 * Math.PI * i / n;
      let p = V.add(f.c, V.add(V.scale(f.e1, a(s) * Math.cos(ph)), V.scale(f.e2, b(s) * Math.sin(ph))));
      if (sigma) p = V.add(p, [sigma * g(), sigma * g(), sigma * g()]);
      row.push(p);
    }
    P.push(row);
  }
  const out = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const i2 = (i + 1) % n, ph = 2 * Math.PI * (i + 0.5) / n;
    if (skip && skip(ph)) continue;
    out.push(...P[j][i], ...P[j][i2], ...P[j + 1][i2], ...P[j][i], ...P[j + 1][i2], ...P[j + 1][i]);
  }
  return new Float32Array(out);
}
const straightFrame = (o, dir) => { const t = V.norm(dir), e1 = V.perp(t), e2 = V.cross(t, e1); return s => ({ c: V.add(o, V.scale(t, s)), t, e1, e2 }); };

// 1. a cone, its axis tilted, picked 2 mm off the axis at one end and 1.5 mm at the other
{
  const o = [20, -10, 5], dir = V.norm([1, 0.3, -0.2]), L = 200, r0 = 30, r1 = 15;
  const tris = sweep(L, straightFrame(o, dir), s => r0 + (r1 - r0) * s / L, s => r0 + (r1 - r0) * s / L, 120, 100, 0.05, 7);
  const t = V.perp(dir);
  const pick = [V.add(o, V.scale(t, 2)), V.add(V.add(o, V.scale(dir, L)), V.scale(V.cross(dir, t), 1.5))];
  const r = S.stations(tris, pick, { step: 10, maxR: 45 });
  const errs = r.stations.map(s => { const x = V.dot(V.sub(s.centre, o), dir); return Math.abs(s.d - 2 * (r0 + (r1 - r0) * x / L)); });
  ok(r.refused.length === 0 && r.stations.length === 21 && Math.max(...errs) < 0.06,
    'cone 60 to 30 mm over 200 mm (2.362 to 1.181 in over 7.874 in), 0.05 mm noise, picked off its axis: 21 slices all round, each diameter within ' + mmIn(Math.max(...errs)) + ' of the true one at its place');
  ok(Math.max(...r.stations.map(s => s.rms)) < 0.08 && Math.max(...r.stations.map(s => V.dist(s.centre, V.add(o, V.scale(dir, V.dot(V.sub(s.centre, o), dir)))))) < 0.05,
    'cone: fit RMS at most ' + mmIn(Math.max(...r.stations.map(s => s.rms))) + ' (the noise), every fitted centre on the true axis (the refined slices are square to it)');
  const d = K.template('reverse', { text: r.text });
  const tot = d.parts.reduce((a, p) => a + p.len, 0);
  ok(Math.abs(tot - r.length) < 0.01 && Math.abs(r.length - 199) < 0.1 && Math.abs(d.parts[0].d1 - r.rows[0][1]) < 1e-3 && Math.abs(d.parts[d.parts.length - 1].d2 - r.rows[r.rows.length - 1][1]) < 1e-3,
    'the stations make a Rebuild from measurements design: ' + d.parts.length + ' parts, ' + mmIn(tot) + ' long, ends ' + mmIn(d.parts[0].d1) + ' and ' + mmIn(d.parts[d.parts.length - 1].d2));
  // the same mesh through a binary STL and back (float32)
  const back = S.readStl(S.writeStlBinary(tris, 'cone')).tris;
  const r2 = S.stations(back, pick, { step: 10, maxR: 45 });
  ok(r2.refused.length === 0 && r2.rows.every((q, i) => Math.abs(q[1] - r.rows[i][1]) < 1e-3), 'the cone through a binary STL file: the same stations within 0.001 mm');
}

// 2. a bent tube: 100 straight, 90 deg on 120 CLR, 100 straight, 50.8 OD, picked by seven rough clicks (1 mm off)
{
  const R = 120, A = Math.PI / 2, L1 = 100, L2 = 100, arc = R * A, Lt = L1 + arc + L2, rr = 25.4;
  const frame = s => {
    if (s <= L1) return { c: [s, 0, 0], t: [1, 0, 0], e1: [0, 1, 0], e2: [0, 0, 1] };
    if (s <= L1 + arc) { const th = (s - L1) / R; return { c: [L1 + R * Math.sin(th), R * (1 - Math.cos(th)), 0], t: [Math.cos(th), Math.sin(th), 0], e1: [-Math.sin(th), Math.cos(th), 0], e2: [0, 0, 1] }; }
    const q = s - L1 - arc; return { c: [L1 + R, R + q, 0], t: [0, 1, 0], e1: [-1, 0, 0], e2: [0, 0, 1] };
  };
  const tris = sweep(Lt, frame, () => rr, () => rr, 96, 240, 0.08, 11);
  const g = rng(3);
  const pick = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1].map(f => V.add(frame(f * Lt).c, [g() * 0.7, g() * 0.7, g() * 0.7]));
  const r = S.stations(tris, pick, { step: 8, maxR: 40 });
  const kept = r.stations.filter(s => s.ok), L = r.stations[r.stations.length - 1].x + 0.5;
  const dmax = Math.max(...kept.map(s => Math.abs(s.d - 2 * rr)));
  // the clicked ends lie up to a millimetre or two past the scan's ends: only slices there may be refused
  const endsOnly = r.refused.every(s => s.x < 4 || s.x > L - 4);
  ok(endsOnly && r.refused.length <= 2 && kept.length >= 48 && dmax < 0.08, 'bent tube 50.8 mm (2.000 in) with a 90 deg bend on 120 mm (4.724 in) CLR, 0.08 mm noise, seven rough clicks: ' + kept.length + ' of ' + r.stations.length +
    ' slices round, diameters within ' + mmIn(dmax) + '; refused only at the clicked ends past the scan (' + r.refused.map(s => s.why.split(' (')[0]).join('; ') + ')');
  // where each kept slice really is along the tube: the nearest point of the true centreline to its fitted centre
  const trueS = c => { let best = 1e9, at = 0; for (let k = 0; k <= 8000; k++) { const q = Lt * k / 8000, dd = V.dist(frame(q).c, c); if (dd < best) { best = dd; at = q; } } return [at, best]; };
  const sa = trueS(kept[0].centre), sb = trueS(kept[kept.length - 1].centre), off = Math.max(...kept.map(s => trueS(s.centre)[1]));
  ok(Math.abs(r.length - (sb[0] - sa[0])) < 0.3 && off < 0.05 && r.rows.every((q, i) => i === 0 || q[0] > r.rows[i - 1][0]),
    'bent tube: the stations run on round the bend, ' + mmIn(r.length) + ' from the first round slice to the last against ' + mmIn(sb[0] - sa[0]) + ' along the true centreline; every fitted centre within ' + mmIn(off) + ' of it');
}

// 3. an oval tube (semi-axes 27 and 24 mm): every slice refused as not round, with the RMS said
{
  const o = [0, 0, 0], dir = [0, 0, 1];
  const tris = sweep(150, straightFrame(o, dir), () => 27, () => 24, 120, 60, 0.05, 5);
  const r = S.stations(tris, [[0, 0, 0], [0, 0, 150]], { step: 15, maxR: 40 });
  ok(r.rows.length === 0 && r.refused.length === r.stations.length && r.refused.every(s => /not round/.test(s.why) && s.rms > 0.5),
    'oval 54 x 48 mm (2.126 x 1.890 in): all ' + r.refused.length + ' slices refused: ' + r.refused[0].why);
  // half round, half turning oval
  const tris2 = sweep(200, straightFrame(o, dir), s => s < 100 ? 25 : 25 + 3 * (s - 100) / 100, s => s < 100 ? 25 : 25 - 3 * (s - 100) / 100, 120, 100, 0.05, 9);
  const r2 = S.stations(tris2, [[0, 0, 0], [0, 0, 200]], { step: 10, maxR: 40 });
  const lastOk = Math.max(...r2.stations.filter(s => s.ok).map(s => s.x)), firstBad = Math.min(...r2.refused.map(s => s.x));
  ok(r2.refused.length > 0 && r2.rows.length > 0 && lastOk < 130 && firstBad > 100 && r2.stations.filter(s => s.ok).every(s => Math.abs(s.d - 50) < 0.1),
    'a tube that turns oval past 100 mm: round slices kept up to ' + lastOk.toFixed(1) + ' mm, refused from ' + firstBad.toFixed(1) + ' mm on');
}

// 4. holes and half scans; heavy noise
{
  const o = [0, 0, 0], dir = [1, 0, 0];
  const holed = sweep(120, straightFrame(o, dir), () => 30, () => 30, 120, 40, 0.05, 13, ph => ph > 1 && ph < 2);
  const r = S.stations(holed, [[0, 0, 0], [120, 0, 0]], { step: 12, maxR: 45 });
  ok(r.refused.length === 0 && r.stations.every(s => s.how === 'open' && s.span > 290 && Math.abs(s.d - 60) < 0.08),
    'a scan with a 57 deg hole down its side: open sections, about ' + r.stations[0].span.toFixed(0) + ' deg of each circle, still fitted to 60 mm within 0.08');
  const half = sweep(120, straightFrame(o, dir), () => 30, () => 30, 120, 40, 0.05, 17, ph => ph > Math.PI);
  const r2 = S.stations(half, [[0, 0, 0], [120, 0, 0]], { step: 12, maxR: 45 });
  ok(r2.rows.length === 0 && r2.refused.every(s => /too little of the circle/.test(s.why)), 'only half the tube scanned: refused (' + r2.refused[0].why + ')');
  const rough = sweep(120, straightFrame(o, dir), () => 30, () => 30, 120, 40, 0.8, 19);
  const r3 = S.stations(rough, [[0, 0, 0], [120, 0, 0]], { step: 12, maxR: 45 });
  ok(r3.rows.length === 0 && r3.refused.every(s => /not round/.test(s.why)), 'noise of 0.8 mm (0.031 in): every slice refused as not round (RMS ' + mmIn(r3.refused[0].rms) + ')');
  const lax = S.stations(rough, [[0, 0, 0], [120, 0, 0]], { step: 12, maxR: 45, rmsAbs: 1.5 });
  ok(lax.refused.length === 0 && lax.stations.every(s => Math.abs(s.d - 60) < 0.5), 'the same with the allowed RMS raised to 1.5 mm: kept, diameters within 0.5 mm');
  let threw = 0;
  try { S.stations(holed, [[0, 0, 0]]); } catch (e) { threw += /two points/.test(e.message); }
  try { S.stations(holed, [[1, 1, 1], [1, 1, 1]]); } catch (e) { threw += /one place/.test(e.message); }
  ok(threw === 2, 'one point, or two in one place: a plain message');
  const empty = S.stations(holed, [[0, 200, 0], [120, 200, 0]], { maxR: 45 });
  ok(empty.rows.length === 0 && /no section here/.test(empty.refused[0].why), 'a line beside the scan: ' + empty.refused[0].why);
}
// the circle fit on its own: exact points give the circle back
{
  const pts = [], w = [];
  for (let i = 0; i < 40; i++) { const a = 0.3 + i * 0.05; pts.push([3 + 12 * Math.cos(a), -4 + 12 * Math.sin(a)]); w.push(1); }
  const f = S.fitCircle(pts, w);
  ok(Math.abs(f.cx - 3) < 1e-9 && Math.abs(f.cy + 4) < 1e-9 && Math.abs(f.r - 12) < 1e-9 && f.rms < 1e-9, 'circle fit: points on a 115 deg arc of a 12 mm circle give it back to 1e-9');
}
console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
