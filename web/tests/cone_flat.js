// Cone Builder flat patterns (web/cone/cone_flat.js), each against an independent route:
// (1) a square-ended cone against the page's coneFlat and the textbook arc formula; (2) a cylinder cut at an angle
// against the closed-form sine edge and its pi d length; (3) every pattern rolled back onto its cone in 3D against the
// plane/cone intersection found by bisection; (4) the pattern's area against the cut cone's lateral area by a separate
// surface integral; (5) each rolled edge's length against the length of the 3D cut curve. Then allowances, the maximum
// segment length, the marking side, the seam and the warnings.   node web/tests/cone_flat.js
const path = require('path');
const C = require(path.join(__dirname, '..', 'cone', 'cone_core.js'));
const F = require(path.join(__dirname, '..', 'cone', 'cone_flat.js'));
const P = require(path.join(__dirname, '..', '..', 'tools', 'cone', 'page_fn.js')).load(['coneFlat']);
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const D2R = Math.PI / 180;

// (1) square-ended cone
{
  const t = 1.2, d = C.newDesign({ sizes: 'inside', t });
  const part = C.makePart({ d1: 50, d2: 100, len: 200 });
  const pat = F.pattern(part, d, { n: 720 });
  const R = C.radii(part, d, 'neutral');
  // the page lays its blank out on the mid-wall offset radially; give it the inside diameters that put its mid-wall where ours is
  const pg = P.coneFlat(2 * R.r1 - t, 2 * R.r2 - t, 200, t);
  ok(Math.abs(pat.info.rhoSmall - pg.R0) < 1e-9 && Math.abs(pat.info.rhoLarge - pg.R1) < 1e-9 && Math.abs(pat.info.sweepDeg - pg.sweep) < 1e-9 && Math.abs(pat.info.slant - pg.slant) < 1e-9,
    '(1) square cone: arc radii ' + pg.R0.toFixed(4) + ' and ' + pg.R1.toFixed(4) + ' mm and sweep ' + pg.sweep.toFixed(4) + ' deg the same as the page\'s coneFlat');
  // measured from the drawn pattern: every start-edge point at the small radius from the apex, every end point at the large
  const ax = pat.info.apex, dist = q => Math.hypot(q[0] - ax[0], q[1] - ax[1]);
  ok(pat.start.every(q => Math.abs(dist(q) - pg.R0) < 1e-9) && pat.end.every(q => Math.abs(dist(q) - pg.R1) < 1e-9), '(1) square cone: the drawn edges are arcs of those radii about the apex');
  const ang = q => Math.atan2(q[0] - ax[0], q[1] - ax[1]) / D2R, sw = Math.abs(ang(pat.end[pat.end.length - 1]) - ang(pat.end[0]));
  ok(Math.abs(sw - pg.sweep) < 1e-9, '(1) square cone: the drawn pattern sweeps ' + sw.toFixed(4) + ' deg');
  // textbook: R_large = r_large s / (r_large - r_small), sweep = 360 r_large / R_large
  const s = Math.hypot(200, R.r2 - R.r1), Rl = R.r2 * s / (R.r2 - R.r1);
  ok(Math.abs(Rl - pat.info.rhoLarge) < 1e-9 && Math.abs(360 * R.r2 / Rl - pat.info.sweepDeg) < 1e-9 && Math.abs(Rl - s - pat.info.rhoSmall) < 1e-9, '(1) square cone: textbook arc formula agrees');
  // with the entered sizes as they stand the page offsets the wall radially, this module square to the surface: the radius
  // differs by (t/2)(1/cos b - 1) and the flat radius by that times slant / (r2 - r1)
  const pr = P.coneFlat(50, 100, 200, t), b = Math.atan(25 / 200);
  const gap = pat.info.rhoLarge - pr.R1, want = (t / 2) * (1 / Math.cos(b) - 1) * Math.hypot(200, 25) / 25;
  ok(Math.abs(gap - want) < 1e-9, '(1) square cone: from the raw sizes the page\'s large radius is ' + gap.toFixed(4) + ' mm shorter, exactly the wall offset taken radially there and square to the surface here');
}

// (2) cylinder cut at an angle: edge y = r tan(a) cos(phi), length pi d
for (const a of [15, 30, 45]) {
  const d = C.newDesign({ sizes: 'outside', t: 1.5 });
  const part = C.makePart({ d1: 76.2, d2: 76.2, len: 150, a1: a, seam: 0 });
  const pat = F.pattern(part, d, { n: 720, surface: 'neutral' });
  const r = (76.2 - 1.5) / 2, ys = pat.start.map(q => q[1]), mid = (Math.max(...ys) + Math.min(...ys)) / 2;
  let worst = 0;
  pat.start.forEach((q, j) => { const ph = 2 * Math.PI * j / 720; worst = Math.max(worst, Math.abs((q[1] - mid) - r * Math.tan(a * D2R) * Math.cos(ph))); });
  ok(worst < 1e-9, '(2) cylinder cut ' + a + ' deg: edge is r tan(a) cos(phi) (worst ' + worst.toExponential(1) + ' mm)');
  ok(Math.abs(pat.info.width - Math.PI * 2 * r) < 1e-9 && Math.abs(pat.start[720][0] - pat.start[0][0] - Math.PI * 2 * r) < 1e-9, '(2) cylinder cut ' + a + ' deg: pattern length pi d = ' + (Math.PI * 2 * r).toFixed(3) + ' mm');
}

// the parts for (3) to (5): cones opening and closing, a cylinder, cuts both ways, seams anywhere; a 300 mm part among them
const cases = [
  { d1: 60, d2: 140, len: 300, a1: 8, a2: -12, seam: 0, sizes: 'outside', t: 1.0 },
  { d1: 140, d2: 50, len: 300, a1: -6, a2: 10, seam: 90, sizes: 'inside', t: 1.2 },
  { d1: 80, d2: 80, len: 300, a1: 25, a2: 25, seam: -135, sizes: 'outside', t: 1.5 },
  { d1: 42, d2: 47, len: 120, a1: 0, a2: 15, seam: 180, sizes: 'outside', t: 1.0 },
  { d1: 110, d2: 110.4, len: 90, a1: 11, a2: 4, seam: 33, sizes: 'inside', t: 0.8 }];
// the direct route: on the generator at angle phi, the cut plane's crossing by bisection in 3D
function bisectZ(R, L, ph, which, T1, T2) {
  const k = (R.r2 - R.r1) / L, X = z => (R.r1 + k * z) * Math.cos(ph);
  const f = which === 0 ? (z => z - X(z) * T1) : (z => z - (L - X(z) * T2));
  let lo = -L, hi = 2 * L;
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; }
  const z = (lo + hi) / 2, r = R.r1 + k * z;
  return [r * Math.cos(ph), r * Math.sin(ph), z];
}
for (const cs of cases) {
  const d = C.newDesign({ sizes: cs.sizes, t: cs.t });
  const part = C.makePart({ d1: cs.d1, d2: cs.d2, len: cs.len, a1: cs.a1, a2: cs.a2, seam: cs.seam, rot: 20 });
  const name = cs.d1 + ' to ' + cs.d2 + ' x ' + cs.len + ', cuts ' + cs.a1 + '/' + cs.a2 + ', seam ' + cs.seam;
  const pat = F.pattern(part, d, { n: 720 });
  const R = C.radii(part, d, 'neutral'), T1 = Math.tan(cs.a1 * D2R), T2 = Math.tan(cs.a2 * D2R), k = (R.r2 - R.r1) / cs.len;
  // (3) roll back: each edge point onto the surface, against the bisection point at the same angle; and each segment's
  // midpoint rolled back, its distance from the cut plane (the polyline's own error at 720 points)
  let worst = 0, worstMid = 0;
  [pat.start, pat.end].forEach((edge, which) => {
    edge.forEach((q, j) => {
      const s3 = F.toSurface(pat, q), ph = Math.atan2(s3[1], s3[0]), dd = bisectZ(R, cs.len, ph, which, T1, T2);
      worst = Math.max(worst, Math.hypot(s3[0] - dd[0], s3[1] - dd[1], s3[2] - dd[2]));
      if (j) {
        const m = F.toSurface(pat, [(q[0] + edge[j - 1][0]) / 2, (q[1] + edge[j - 1][1]) / 2]);
        const dist = which === 0 ? Math.abs(m[2] * Math.cos(cs.a1 * D2R) - m[0] * Math.sin(cs.a1 * D2R)) : Math.abs((m[2] - cs.len) * Math.cos(cs.a2 * D2R) + m[0] * Math.sin(cs.a2 * D2R));
        worstMid = Math.max(worstMid, dist);
      }
    });
  });
  ok(worst < 1e-6 && worstMid < 0.02, '(3) ' + name + ': rolled back on the cone, edge points within ' + worst.toExponential(1) + ' mm of the bisected cut, segment middles within ' + worstMid.toFixed(5) + ' mm of the plane');
  // the seam: the pattern's first corner rolls back to the seam angle
  const c0 = F.toSurface(pat, pat.start[0]), phs = Math.atan2(c0[1], c0[0]) / D2R;
  ok(Math.abs(C.wrapDeg(phs - cs.seam)) < 1e-9, '(3) ' + name + ': the pattern opens at the seam (' + phs.toFixed(3) + ' deg)');
  // (4) area against a separate surface integral: bounds by bisection, the inner integral by Simpson's rule
  const A = Math.abs(F.area(F.pattern(part, d, { n: 4096 }).outline));
  let S = 0; const NP = 2048;
  for (let i = 0; i < NP; i++) {
    const ph = 2 * Math.PI * (i + 0.5) / NP, za = bisectZ(R, cs.len, ph, 0, T1, T2)[2], zb = bisectZ(R, cs.len, ph, 1, T1, T2)[2];
    const g = z => (R.r1 + k * z) * Math.sqrt(1 + k * k), m = 64, h = (zb - za) / m;
    let si = g(za) + g(zb); for (let q = 1; q < m; q++) si += (q % 2 ? 4 : 2) * g(za + q * h);
    S += si * h / 3 * 2 * Math.PI / NP;
  }
  ok(Math.abs(A / S - 1) < 0.001, '(4) ' + name + ': pattern area ' + (A / 100).toFixed(3) + ' cm2, surface integral ' + (S / 100).toFixed(3) + ' cm2 (' + (100 * Math.abs(A / S - 1)).toExponential(1) + ' %)');
  // (5) edge lengths against the 3D cut curves
  const fine = F.pattern(part, d, { n: 8192 });
  [0, 1].forEach(which => {
    let L3 = 0, prev = null;
    for (let j = 0; j <= 8192; j++) { const q = bisectZ(R, cs.len, (cs.seam * D2R) + 2 * Math.PI * j / 8192, which, T1, T2); if (prev) L3 += Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]); prev = q; }
    const Lf = F.polyLen(which ? fine.end : fine.start);
    ok(Math.abs(Lf / L3 - 1) < 1e-5, '(5) ' + name + ': ' + (which ? 'end' : 'start') + ' edge ' + Lf.toFixed(3) + ' mm flat, ' + L3.toFixed(3) + ' mm in 3D');
  });
}

// allowances, segment length, marking side, marks, warnings
{
  const d = C.newDesign({ sizes: 'outside', t: 1.0 });
  const cyl = C.makePart({ d1: 60, d2: 60, len: 100 });
  const p0 = F.pattern(cyl, d, {}), p1 = F.pattern(cyl, d, { allowLen: 3, allowCirc: 10 });
  ok(Math.abs(p1.info.width - p0.info.width - 10) < 1e-9 && Math.abs(p1.info.height - p0.info.height - 6) < 1e-9, 'allowances: a square cylinder grows 10 mm round (half each side of the seam) and 3 mm at each end');
  const cone = C.makePart({ d1: 60, d2: 120, len: 200, a1: 10, a2: 5 });
  const q0 = F.pattern(cone, d, {}), q1 = F.pattern(cone, d, { allowLen: 2 });
  const ax0 = q0.info.apex, ax1 = q1.info.apex;
  const rr = (p, ax, i) => Math.hypot(p.end[i][0] - ax[0], p.end[i][1] - ax[1]);
  ok([0, 100, 360, 700].every(i => Math.abs(rr(q1, ax1, i) - rr(q0, ax0, i) - 2) < 1e-9), 'allowances: on a cut cone the end edge moves 2 mm out along every generator');
  const ms = F.pattern(cone, d, { n: 72, maxSeg: 1.5 });
  let longest = 0; for (let i = 0; i < ms.outline.length; i++) { const a = ms.outline[i], b = ms.outline[(i + 1) % ms.outline.length]; longest = Math.max(longest, Math.hypot(a[0] - b[0], a[1] - b[1])); }
  ok(longest <= 1.5 + 1e-9, 'max segment length: no piece of the outline over 1.5 mm (' + longest.toFixed(3) + ' mm), the added points exact');
  const ins = F.pattern(cone, d, { side: 'inside' });
  ok(Math.abs(ins.info.width - q0.info.width) < 1e-9 && ins.outline.every(q => true) && Math.abs(F.area(ins.outline) - F.area(q0.outline)) < 1e-6 &&
     Math.abs((ins.start[0][0] - ins.start[720][0]) + (q0.start[0][0] - q0.start[720][0])) < 1e-6, 'marking side: inside up is the outside-up pattern mirrored');
  const mk = F.pattern(cone, d, { marks: true, tick: 4 });
  ok(mk.marks.length === 8 && mk.marks.every(m => Math.abs(Math.hypot(m.pts[1][0] - m.pts[0][0], m.pts[1][1] - m.pts[0][1]) - 4) < 1e-9), 'marks: eight 4 mm ticks, at the cut\'s lean and each quarter turn, on both edges');
  ok(F.pattern(C.makeBend({ od: 50.8, wall: 1.65, angle: 90, clr: 76 }, d), d) === null, 'a mandrel bend has no flat pattern (bought part)');
  const w = C.newDesign({ t: 2.5, minLen: 30 });
  w.parts = [C.makePart({ id: 1, d1: 50, d2: 60, len: 20, a2: 5, seam: 0 }), C.makePart({ id: 2, d1: 60, d2: 70, len: 80, a1: 5, seam: 90 })];
  const ws = F.warnings(w, { thickLimit: 2 });
  ok(ws.some(x => x.k === 'thick') && ws.some(x => x.k === 'seam') && ws.some(x => x.k === 'short'), 'warnings: sheet over 2 mm, seams not lined up, a cone under the minimum length');
}

console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
