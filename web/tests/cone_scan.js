// Cone Builder reference models and collision (web/cone/cone_scan.js): STL read back in binary and ASCII from small
// meshes made here; placement, measuring and scaling to a dimension; the grid's nearest distance against brute force;
// a cube and a tube at known gaps from a part (touching, inside, below and above the clearance), part against part of a
// comparison design, non-neighbouring parts of one design; the lighter copy for drawing.   node web/tests/cone_scan.js
const path = require('path');
const C = require(path.join(__dirname, '..', 'cone', 'cone_core.js'));
const S = require(path.join(__dirname, '..', 'cone', 'cone_scan.js'));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const V = C.vec;

// STL both ways
{
  const box = S.boxMesh([0, 0, 0], [10, 20, 30]);
  const bin = S.writeStlBinary(box, 'box'), asc = S.writeStlAscii(box, 'box');
  const rb = S.readStl(bin), ra = S.readStl(Buffer.from(asc, 'latin1'));
  ok(!rb.ascii && rb.count === 12 && rb.tris.every((v, i) => v === box[i]) && rb.name === 'box', 'STL binary: 12 triangles back exactly, with the name');
  ok(ra.ascii && ra.count === 12 && ra.tris.every((v, i) => Math.abs(v - box[i]) < 1e-6) && ra.name === 'box', 'STL ASCII: 12 triangles back, with the name');
  const tube = S.tubeMesh(25, 100, 48), rt = S.readStl(S.writeStlBinary(tube));
  ok(rt.count === 96 && S.bounds(rt.tris).size.every((v, i) => Math.abs(v - [100, 50, 50][i]) < 1e-4), 'STL: a 48-sided tube of 96 triangles, 100 x 50 x 50 mm');
  let threw = ''; try { S.readStl(Buffer.from('hello world, not a mesh')); } catch (e) { threw = e.message; }
  ok(/not an STL/.test(threw), 'STL: a file that is neither kind is refused plainly');
  const mdl = S.makeModel('Box', bin);
  ok(S.modelTris(mdl).every((v, i) => v === box[i]) && typeof mdl.stl === 'string', 'a model keeps its triangles with the project (base64 of a binary STL)');
}
// placement, measure, scale to a dimension
{
  const tf = { pos: [100, 0, 0], rot: [0, 0, 90], scale: 2 }, M = S.matrix(tf);
  const q = S.apply(M, [10, 0, 0]);
  ok(V.dist(q, [100, 20, 0]) < 1e-9, 'placement: scale 2, turned 90 deg about Z, moved 100 in X: (10,0,0) to (100,20,0)');
  const m = S.measure([0, 0, 0], [30, 40, 120]);
  ok(Math.abs(m.d - 130) < 1e-12 && m.dx === 30 && m.dy === 40 && m.dz === 120, 'measure: 130 mm with its X, Y and Z parts');
  const box = S.boxMesh([0, 0, 0], [10, 10, 10]), w = S.world(box, tf);
  const p1 = S.apply(M, [0, 0, 0]), p2 = S.apply(M, [10, 0, 0]);
  const t2 = S.scaleTo(tf, p1, p2, 50), M2 = S.matrix(t2);
  ok(Math.abs(V.dist(S.apply(M2, [0, 0, 0]), S.apply(M2, [10, 0, 0])) - 50) < 1e-9 && V.dist(S.apply(M2, [0, 0, 0]), p1) < 1e-9, 'scale to a dimension: the two points end 50 mm apart, the first one stays put');
  ok(S.bounds(w).size.every((v, i) => Math.abs(v - [20, 20, 20][i]) < 1e-9), 'the world copy of a 10 mm box at scale 2 is 20 mm');
}
// the grid's nearest distance against brute force
{
  const tris = S.tubeMesh(30, 200, 40, 'z'), G = S.grid(tris, 12);
  let worst = 0, rnd = 1;
  const r = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
  for (let k = 0; k < 300; k++) {
    const p = [r() * 160 - 80, r() * 160 - 80, r() * 280 - 40];
    let bf = Infinity;
    for (let i = 0; i < tris.length; i += 9) bf = Math.min(bf, V.dist(p, S.closestTri(p, [tris[i], tris[i + 1], tris[i + 2]], [tris[i + 3], tris[i + 4], tris[i + 5]], [tris[i + 6], tris[i + 7], tris[i + 8]])));
    worst = Math.max(worst, Math.abs(S.nearest(G, p, Infinity).d - bf));
  }
  ok(worst < 1e-9, 'grid: the nearest triangle found through the grid is the brute-force nearest for 300 points (worst ' + worst.toExponential(1) + ' mm)');
}
// a part (76.2 mm OD tube along X from 0 to 300) and a 100 mm cube above it at known gaps
function onePart() { const d = C.newDesign({ sizes: 'outside', t: 1.5 }); d.parts = [C.makePart({ id: 1, d1: 76.2, d2: 76.2, len: 300, tube: true, wall: 1.5 })]; return d; }
{
  const d = onePart(), r = 38.1;
  for (const [gap, want] of [[0, 'touch'], [-6, 'touch'], [3, 'near'], [4.9, 'near'], [5.2, null], [20, null]]) {
    const cube = S.boxMesh([100, -50, r + gap], [200, 50, r + gap + 100]);
    const res = S.collide(d, [{ name: 'cube', world: cube }], [], { clearance: 5, step: 3 });
    const md = res.min[0];
    ok(res.states[0] === want && (gap < 0 ? md < -5 : gap >= 20 ? md === Infinity : Math.abs(md - gap) < 0.05),
      'cube ' + (gap < 0 ? Math.abs(gap) + ' mm into the tube' : gap + ' mm above it') + ': ' + (want || 'clear') + ' (nearest ' + (md === Infinity ? 'beyond the clearance' : md.toFixed(3) + ' mm') + ')');
  }
  const res = S.collide(d, [{ name: 'cube', world: S.boxMesh([100, -50, r + 3], [200, 50, r + 103]) }], [], { clearance: 5 });
  ok(res.touching === 0 && res.near === 1 && res.pairs[0].with === 'cube', 'the counts for the status line: 0 touching, 1 closer than the clearance, and with what');
  // a big cube with no vertex inside the tube but its face through it: caught by the surface samples
  const thru = S.boxMesh([100, -500, -10], [120, 500, 500]);
  ok(S.collide(d, [{ name: 'wall', world: thru }], [], { clearance: 5 }).states[0] === 'touch', 'a wall through the tube (no model vertex inside it) is a touch');
  // a scanned tube parallel to the part
  for (const [gap, want] of [[0, 'touch'], [2, 'near'], [12, null]]) {
    const tube = S.world(S.tubeMesh(25, 300, 64), { pos: [0, r + 25 + gap, 0] });
    const res2 = S.collide(d, [{ name: 'tube', world: tube }], [], { clearance: 5, step: 2 });
    ok(res2.states[0] === want, 'a scanned 50 mm tube alongside, ' + gap + ' mm off: ' + (want || 'clear') + ' (nearest ' + (res2.min[0] === Infinity ? 'beyond' : res2.min[0].toFixed(3) + ' mm') + ')');
  }
  const hidden = S.collide(d, [{ name: 'cube', world: S.boxMesh([100, -50, r], [200, 50, r + 100]), visible: false }], [], { clearance: 5 });
  ok(hidden.states[0] === null, 'a hidden model is left out of the check');
}
// part against a comparison design, and parts of one design folding back on themselves
{
  const a = onePart();
  for (const [gap, want] of [[0, 'touch'], [3, 'near'], [8, null]]) {
    const b = onePart(); b.start = { o: [0, 76.2 + gap, 0], n: [1, 0, 0], u: [0, 0, 1] };
    const res = S.collide(a, [], [{ design: b }], { clearance: 5 });
    ok(res.states[0] === want && (want === null || Math.abs(res.min[0] - gap) < 0.05), 'comparison pipe beside it ' + gap + ' mm off: ' + (want || 'clear') + ' (' + res.min[0].toFixed(3) + ' mm)');
  }
  // a U of three parts: 200 mm, a 180 deg bend on 60 CLR (centres 120 apart), 200 mm back: 120 - 76.2 = 43.8 mm gap
  const u = C.newDesign({ sizes: 'outside' });
  u.parts = [C.makePart({ id: 1, d1: 76.2, d2: 76.2, len: 200, tube: true, wall: 1.5 }), C.makeBend({ id: 2, od: 76.2, wall: 1.5, angle: 180, clr: 60 }, u), C.makePart({ id: 3, d1: 76.2, d2: 76.2, len: 200, tube: true, wall: 1.5 })];
  const ru = S.collide(u, [], [], { clearance: 50 });
  ok(ru.states[0] === 'near' && ru.states[2] === 'near' && Math.abs(ru.min[0] - 43.8) < 0.05, 'a U-bend: the two legs (not neighbours) are ' + ru.min[0].toFixed(3) + ' mm apart, under a 50 mm clearance');
  const ru2 = S.collide(u, [], [], { clearance: 40 });
  ok(ru2.states.every(s => s === null), 'the same U with a 40 mm clearance: clear; neighbours are never checked against each other');
  // the signed distance to a bend
  const pl = C.place(u), f = pl[1];
  ok(Math.abs(S.partDist(f, u, [200, 0, 60]) - (60 - 38.1)) < 1e-9 && Math.abs(S.partDist(f, u, [260, 0, 60]) + 38.1) < 1e-9 && Math.abs(S.partDist(f, u, [260 + 50, 0, 60]) - (50 - 38.1)) < 1e-9,
    'bend surface: the centre of curvature is CLR - r outside, a point on the arc r inside, 50 mm out from it 50 - r');
}
// a lighter copy of a big mesh
{
  /* a scan-like surface: a tube in 200 rings of 64, 25600 triangles */
  const tri = [], at = (i, j) => [400 * j / 200, 40 * Math.cos(2 * Math.PI * i / 64), 40 * Math.sin(2 * Math.PI * i / 64)];
  for (let j = 0; j < 200; j++) for (let i = 0; i < 64; i++) tri.push(...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j), ...at(i + 1, j + 1), ...at(i, j + 1));
  const big = new Float32Array(tri);
  const lite = S.simplify(big, 2000);
  ok(lite.length / 9 < 3000 && lite.length / 9 > 1000 && S.bounds(lite).size.every((v, i) => Math.abs(v - S.bounds(big).size[i]) < 30), 'lighter copy: ' + big.length / 9 + ' triangles down to ' + lite.length / 9 + ', the same size');
}
console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
