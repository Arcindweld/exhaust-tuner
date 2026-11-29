// Cone Builder geometry core (web/cone/cone_core.js): chain closure, part operations, undo/redo, mirror, volumes,
// definition groups, the circle through three points.   node web/tests/cone_core.js
const path = require('path');
const C = require(path.join(__dirname, '..', 'cone', 'cone_core.js'));
const V = C.vec;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const f3 = v => v.map(x => x.toFixed(4)).join(', ');

// 1. closure: a pie-cut bend of N equal pieces (each cut half its turn at both ends) turning 90 degrees on a 150 mm
// centreline radius ends at (R, 0, R) pointing +Z; the welds lie on the circle
function pieDesign(N, T, R, rots) {
  const d = C.newDesign({ minLen: 0 });
  const p = T / N, chord = 2 * R * Math.sin(p / 2 * C.D2R);
  for (let i = 0; i < N; i++) d.parts.push(C.makePart({ id: i + 1, d1: 50.8, d2: 50.8, len: chord, a1: p / 2, a2: p / 2, rot: rots ? rots[i] : 0, tube: true }));
  return d;
}
for (const N of [3, 6, 11]) {
  const d = pieDesign(N, 90, 150), pl = C.place(d), last = pl[pl.length - 1];
  ok(V.dist(last.e, [150, 0, 150]) < 0.01, 'closure: ' + N + ' pie-cut pieces turning 90 deg end at (150, 0, 150) (' + f3(last.e) + ')');
  ok(V.angle(last.end.n, [0, 0, 1]) * C.R2D < 1e-6, 'closure: ' + N + ' pieces end pointing +Z');
  const onCircle = pl.every(f => Math.abs(V.dist(f.e, [0, 0, 150]) - 150) < 1e-6);
  ok(onCircle, 'closure: every weld of the ' + N + '-piece bend lies on the 150 mm circle');
}
{
  // the same turn from one mandrel bend, and an S: half the pieces turned 180 degrees
  const d = C.newDesign(); d.parts.push(C.makeBend({ id: 1, od: 50.8, wall: 1.65, angle: 90, clr: 150 }, d));
  ok(V.dist(C.place(d)[0].e, [150, 0, 150]) < 1e-6, 'closure: one 90 deg mandrel bend of 150 mm CLR ends at (150, 0, 150)');
  const s = pieDesign(6, 90, 150, [0, 0, 0, 180, 0, 0]), e = C.place(s)[5];
  ok(V.angle(e.end.n, [1, 0, 0]) * C.R2D < 1e-6, 'closure: an S (the second half turned 180 deg) ends parallel to the start');
  const cl = C.centreline(d);
  ok(cl.every(q => Math.abs(V.dist(q, [0, 0, 150]) - 150) < 1e-6) && V.dist(cl[cl.length - 1], [150, 0, 150]) < 1e-9, 'centreline: the bend arc is sampled on its circle');
  // a 3D chain closes too: 4 x 90 deg bends with rotations 0, 90, 90, 90 make a known end point (hand sum in the doc)
  const q = C.newDesign();
  [0, 90, 90, 90].forEach((r, i) => q.parts.push(C.makeBend({ id: i + 1, od: 50, wall: 1.5, angle: 90, clr: 100, rot: r }, q)));
  const ends = C.place(q).map(f => f.e);
  ok(V.dist(ends[0], [100, 0, 100]) < 1e-9 && V.dist(ends[1], [100, -100, 200]) < 1e-9 && V.dist(ends[2], [200, -200, 200]) < 1e-9 && V.dist(ends[3], [300, -200, 300]) < 1e-9,
    'closure: four 90 deg bends with rotations 0, 90, 90, 90 end at (100,0,100), (100,-100,200), (200,-200,200), (300,-200,300)');
}

// a working design: a bent chamber of cones with kinks, rotations and seams
function chamber() {
  let d = C.newDesign({ name: 'Test chamber', minLen: 10 });
  d.groups = [
    C.makeGroup({ id: 1, name: 'Header', d1: 38, d2: 42, len: 180, n: 3 }),
    C.makeGroup({ id: 2, name: 'Diffuser', d1: 42, d2: 110, len: 300, n: 4 }),
    C.makeGroup({ id: 3, name: 'Belly', d1: 110, d2: 110, len: 120, n: 1 }),
    C.makeGroup({ id: 4, name: 'Baffle', d1: 110, d2: 24, len: 200, split: 'length', target: 70 }),
    C.makeGroup({ id: 5, name: 'Stinger', d1: 24, d2: 24, len: 250, n: 1 })];
  d.nextId = 1;
  d = C.generate(d).design;
  const ang = [[0, 6], [6, 6], [6, 4], [4, 5], [5, 5], [5, 3], [3, 0], [0, 0], [0, 4], [4, 4], [4, 0], [0, 0]];
  d.parts.forEach((p, i) => { if (ang[i]) { p.a1 = ang[i][0]; p.a2 = ang[i][1]; } p.rot = [0, 0, 10, 0, -15, 0, 0, 0, 180, 0, 0, 0][i] || 0; p.seam = (i * 37) % 360 - 180; });
  return d;
}

// 2. definition groups to parts
{
  const d = chamber();
  ok(d.parts.length === 12, 'groups: 3 + 4 + 1 + 3 (200 mm at 70 mm target) + 1 = 12 parts (' + d.parts.length + ')');
  const L = d.parts.reduce((a, p) => a + p.len, 0);
  ok(Math.abs(L - 1050) < 1e-9, 'groups: the parts add up to the 1050 mm definition');
  ok(Math.abs(d.parts[3].d1 - 42) < 1e-9 && Math.abs(d.parts[6].d2 - 110) < 1e-9 && Math.abs(d.parts[4].d1 - 59) < 1e-9, 'groups: straight diameters step linearly (diffuser 42, 59, 76, 93, 110)');
  ok(d.parts.every(p => p.linked && p.group != null), 'groups: generated parts are linked to their group');
  ok(d.parts[7].tube && d.parts[11].tube && !d.parts[3].tube, 'groups: equal-diameter parts are cut tube, cones are rolled sheet');
  const g = C.clone(d); g.minLen = 80;
  const g2 = C.generate(g).design;
  ok(g2.parts.filter(p => p.group === 4).length === 2 && g2.parts.every(p => p.len >= 80 - 1e-9 || p.group === 3 || p.group === 1),
    'groups: the minimum cone length cuts the baffle to 2 parts at 80 mm minimum');
  // spline shape: passes through the group ends, stays inside them (no overshoot)
  const s = C.clone(d); s.groups.forEach(gg => { gg.shape = 'spline'; });
  const prof = C.profile(s.groups);
  ok(Math.abs(prof.at(180) - 42) < 1e-9 && Math.abs(prof.at(480) - 110) < 1e-9 && Math.abs(prof.at(800) - 24) < 1e-9, 'spline: passes through the group-end diameters');
  let mono = true; for (let x = 180; x <= 480; x += 2) mono = mono && prof.at(x + 2) >= prof.at(x) - 1e-9 && prof.at(x) <= 110 + 1e-9;
  ok(mono, 'spline: rises without overshoot through the diffuser (monotone cubic)');
  // locked or unlinked parts block a regeneration; force replaces them; keepAngles keeps angles when the count holds
  const k = C.ops.lock(d, [4], true);
  const r = C.generate(Object.assign(C.clone(k), { groups: k.groups.map(gg => gg.id === 2 ? Object.assign({}, gg, { d2: 120 }) : gg) }));
  ok(r.skipped.indexOf('Diffuser') >= 0 && Math.abs(r.design.parts[6].d2 - 110) < 1e-9, 'groups: a locked part stops its group regenerating, and says so');
  const r2 = C.generate(Object.assign(C.clone(d), { groups: d.groups.map(gg => gg.id === 2 ? Object.assign({}, gg, { d2: 120 }) : gg) }), { keepAngles: true, groups: [2] });
  ok(Math.abs(r2.design.parts[6].d2 - 120) < 1e-9 && r2.design.parts[4].rot === -15 && r2.design.parts[5].a2 === 3, 'groups: regenerating with the angles kept changes the diameters only');
  // a bend added by hand stays where it was through a regeneration
  const b = C.ops.toBend(C.ops.add(d, 2, { d1: 42, d2: 42, a1: 15, a2: 15, len: 40 }), 3);
  const rb = C.generate(b).design;
  ok(rb.parts[3].kind === 'bend' && rb.parts.length === 13, 'groups: a hand-added bend keeps its place when the groups regenerate');
  // across groups
  const ac = C.clone(d); ac.splitMode = 'across'; ac.groups[0].split = 'length'; ac.groups[0].target = 100;
  const ra = C.generate(ac, { force: true }).design;
  ok(ra.parts.length === 11 && ra.parts.every(p => Math.abs(p.len - 1050 / 11) < 1e-9), 'groups: across groups, 1050 mm in 11 equal parts of about 100 mm');
}

// 3. operations
{
  const d = chamber(), pl0 = C.place(d), end0 = pl0[pl0.length - 1].e;
  // split then combine: back to the same part and the same chain
  const sp = C.ops.split(d, 4, 0.4);
  ok(sp.parts.length === 13 && Math.abs(sp.parts[4].len + sp.parts[5].len - d.parts[4].len) < 1e-9, 'split: one cone into two, lengths add up');
  ok(V.dist(C.place(sp)[12].e, end0) < 1e-9, 'split: the rest of the chain does not move');
  const sc = C.ops.combine(sp, [4, 5]);
  const p = sc.parts[4], q = d.parts[4];
  ok(Math.abs(p.len - q.len) < 1e-9 && Math.abs(p.a1 - q.a1) < 1e-9 && Math.abs(p.a2 - q.a2) < 1e-9 && Math.abs(C.wrapDeg(p.rot - q.rot)) < 1e-9 && Math.abs(p.d1 - q.d1) < 1e-9 && Math.abs(p.d2 - q.d2) < 1e-9,
    'split + combine: the same cone back (length, angles, rotation, diameters)');
  ok(V.dist(C.place(sc)[11].e, end0) < 1e-9 && C.sameParts(sc, d, 1e-9), 'split + combine: the whole design back');
  // combining two parts that bend in one plane is exact, with a turned rotation after
  const cb = C.ops.combine(d, [7, 8]);
  ok(V.dist(C.place(cb)[10].e, end0) < 1e-6, 'combine: two parts in one plane (rotation 180) combine with the rest unmoved');
  // equalize keeps total length and end angles
  const run = [3, 4, 5, 6];
  const eq = C.ops.equalize(d, run);
  const Lb = run.reduce((a, i) => a + d.parts[i].len, 0), La = run.reduce((a, i) => a + eq.parts[i].len, 0);
  ok(Math.abs(La - Lb) < 1e-9, 'equalize: total length kept (' + La.toFixed(3) + ' mm)');
  ok(eq.parts[3].a1 === d.parts[3].a1 && eq.parts[6].a2 === d.parts[6].a2, 'equalize: the two end angles kept');
  const lens = run.map(i => eq.parts[i].len), js = [eq.parts[3].a2 + eq.parts[4].a1, eq.parts[4].a2 + eq.parts[5].a1, eq.parts[5].a2 + eq.parts[6].a1];
  ok(lens.every(l => Math.abs(l - lens[0]) < 1e-9) && js.every(j => Math.abs(j - js[0]) < 1e-9), 'equalize: equal lengths and equal joint angles (' + js[0].toFixed(3) + ' deg)');
  const sumB = [3, 4, 5].reduce((a, i) => a + d.parts[i].a2 + d.parts[i + 1].a1, 0);
  ok(Math.abs(js.reduce((a, b) => a + b, 0) - sumB) < 1e-9, 'equalize: the sum of the joint angles kept');
  ok(Math.abs(eq.parts[3].d1 - 42) < 1e-9 && Math.abs(eq.parts[6].d2 - 110) < 1e-9, 'equalize: the run\'s end diameters kept');
  const eqe = C.ops.equalize(d, run, { ends: true });
  ok(Math.abs(eqe.parts[3].a1 - eqe.parts[6].a2) < 1e-9 && Math.abs(2 * eqe.parts[3].a1 - (eqe.parts[3].a2 + eqe.parts[4].a1)) < 1e-9, 'equalize with the end angles: end halves equal the joint halves');
  // linearize
  const li = C.ops.linearize(d, [8, 9, 10]);
  const Ll = [8, 9, 10].reduce((a, i) => a + d.parts[i].len, 0);
  ok(Math.abs(li.parts[9].d1 - (110 + (24 - 110) * d.parts[8].len / Ll)) < 1e-9 && Math.abs(li.parts[10].d2 - 24) < 1e-9, 'linearize: diameters straight along the run');
  // set lengths: a total over several is shared in proportion; the minimum length refuses a short one
  const st = C.ops.set(d, [0, 1, 2], 'len', 240);
  ok(Math.abs(st.parts[0].len + st.parts[1].len + st.parts[2].len - 240) < 1e-9, 'set length over three parts shares the total');
  let threw = false; try { C.ops.set(d, [0], 'len', 5); } catch (e) { threw = /minimum/.test(e.message); }
  ok(threw, 'set length under the minimum cone length is refused with a plain message');
  // lock refuses edits; reset gives the generated values back
  const lk = C.ops.lock(d, [2], true);
  threw = false; try { C.ops.nudge(lk, [2], 'a1', 1); } catch (e) { threw = /locked/.test(e.message); }
  ok(threw, 'lock: a locked part refuses an edit');
  const rs = C.ops.reset(d, [4]);
  ok(rs.parts[4].rot === 0 && rs.parts[4].a1 === 0 && rs.parts[4].seam === 0, 'reset: the part\'s generated values back');
  // mirror twice is the identity; once it reflects every point in the start plane (x, y, z) -> (x, -y, z)
  const m1 = C.ops.mirror(d), m2 = C.ops.mirror(m1);
  ok(C.sameParts(m2, d, 1e-12), 'mirror twice = the same design');
  const a = C.place(d), bm = C.place(m1);
  ok(a.every((f, i) => V.dist(bm[i].e, [f.e[0], -f.e[1], f.e[2]]) < 1e-9), 'mirror: every joint reflected in the start plane (y to -y)');
  const sp0 = C.seamPoint(a[4], d, 'end'), sp1 = C.seamPoint(bm[4], m1, 'end');
  ok(V.dist(sp1, [sp0[0], -sp0[1], sp0[2]]) < 1e-9, 'mirror: the seams are mirrored too');
  // to a bend and back: same place when a1 = a2
  const tb = C.ops.toBend(d, 9);
  ok(tb.parts[9].kind === 'bend' && Math.abs(tb.parts[9].angle - 8) < 1e-9 && V.dist(C.place(tb)[11].e, end0) < 1e-6, 'to bend: an 8 deg cone becomes an 8 deg bend in the same place');
  const tc = C.ops.toCone(tb, 9);
  ok(tc.parts[9].kind === 'cone' && V.dist(C.place(tc)[11].e, end0) < 1e-6, 'to cone: and back');
  // add and remove
  const ad = C.ops.add(d, 5), rm = C.ops.remove(ad, [6]);
  ok(ad.parts.length === 13 && C.sameParts(rm, d, 1e-12), 'add a cone then remove it: the design back');
  // aim: a part from a joint to a point lands on it
  const J = a[3].start, E = [300, 40, -60];
  const aimed = C.aimPart(J, E, V.norm([1, 0.2, -0.3]), d.parts[3]);
  const dd = C.clone(d); dd.parts[3] = aimed;
  ok(V.dist(C.place(dd)[3].e, E) < 1e-9, 'aim: a part aimed from its start joint ends on the point');
  // seams: lined up after alignment
  ok(C.seamMismatch(d).length > 0, 'seams: the test design has seams that do not meet');
  const al = C.ops.alignSeams(d);
  ok(C.seamMismatch(al, 0.01).length === 0, 'seams: after lining up every joint meets within 0.01 deg');
  // free change: the part after the selection takes up the change, the rest stays put
  const fr = C.ops.free(d, [2], 'len', 15);
  const plF = C.place(fr);
  ok(Math.abs(fr.parts[2].len - d.parts[2].len - 15) < 1e-9 && V.dist(plF[3].e, pl0[3].e) < 1e-9 && V.dist(plF[11].e, end0) < 1e-6, 'free: part 3 made 15 mm longer, part 4 shortens to meet the same joint, the rest unmoved');
  const st0 = C.clone(d); st0.parts.forEach(q => { q.rot = 0; });
  const e0 = C.place(st0)[11].e, fa = C.ops.free(st0, [4], 'ang', 3), plA = C.place(fa);
  ok(V.dist(plA[11].e, e0) < 1e-6 && fa.lastMove < 1e-6, 'free: a kink changed 3 deg in a flat chain, the next part re-aimed, the end unmoved');
  // info
  const inf = C.info(d, [7]);
  ok(inf.count === 1 && Math.abs(inf.length - 120) < 1e-9 && Math.abs(inf.dmax - 110) < 1e-9, 'info: count, length, diameters of the selection');
}

// 4. undo/redo round-trips every operation
{
  const d0 = chamber();
  const ops = [
    ['split', d => C.ops.split(d, 4)], ['combine', d => C.ops.combine(d, [1, 2])], ['equalize', d => C.ops.equalize(d, [3, 4, 5])],
    ['linearize', d => C.ops.linearize(d, [8, 9, 10])], ['set', d => C.ops.set(d, [2], 'a2', 7)], ['nudge', d => C.ops.nudge(d, [5], 'rot', 5)],
    ['lock', d => C.ops.lock(d, [1], true)], ['reset', d => C.ops.reset(d, [4])], ['mirror', d => C.ops.mirror(d)], ['add', d => C.ops.add(d, 3)],
    ['remove', d => C.ops.remove(d, [3])], ['toBend', d => C.ops.toBend(d, 9)], ['seams', d => C.ops.alignSeams(d)],
    ['generate', d => C.generate(Object.assign(d, { groups: d.groups.map(g => g.id === 3 ? Object.assign({}, g, { n: 2 }) : g) })).design],
    ['start', d => C.startFrom(d, { tilt: 10, spin: 20, move: 5 })]];
  const ed = C.editor(d0);
  const states = [C.clone(ed.design)];
  let allOk = true;
  for (const [name, fn] of ops) {
    const before = JSON.stringify(ed.design);
    ed.exec(name, fn);
    const after = JSON.stringify(ed.design);
    const changed = before !== after;
    ed.undo(); const u = JSON.stringify(ed.design) === before;
    ed.redo(); const r = JSON.stringify(ed.design) === after;
    ok(changed && u && r, 'undo/redo: ' + name + ' changes the design, undo restores it, redo gives it again');
    allOk = allOk && changed && u && r;
    states.push(C.clone(ed.design));
  }
  let n = 0; while (ed.undo()) n++;
  ok(n === ops.length && JSON.stringify(ed.design) === JSON.stringify(states[0]), 'undo all ' + ops.length + ' steps: the first design back');
  while (ed.redo()) n--;
  ok(n === 0 && JSON.stringify(ed.design) === JSON.stringify(states[states.length - 1]), 'redo all: the last design back');
}

// 5. volumes: square ends against the closed form, cut ends against slicing (an independent route)
{
  const d = C.newDesign({ sizes: 'inside', t: 1.2 });
  const sq = C.makePart({ d1: 60, d2: 120, len: 250 });
  const v = C.volume(sq, d), vc = C.frustumVolume(30, 60, 250);
  ok(Math.abs(v / vc - 1) < 1e-9, 'volume: square-ended frustum equals pi L (r0^2 + r0 r1 + r1^2) / 3 (' + (v / 1000).toFixed(3) + ' cm3)');
  const cyl = C.makePart({ d1: 76, d2: 76, len: 200, a1: 20, a2: 35 });
  ok(Math.abs(C.volume(cyl, d) / (Math.PI * 38 * 38 * 200) - 1) < 1e-9, 'volume: a cylinder cut at two angles keeps pi r^2 L (the cuts trade equal wedges)');
  // slicing: across Z, the cross-section is the disk of radius r(Z) between two chords X = xlo and X = xhi
  function sliced(p, dd, nz) {
    const R = C.radii(p, dd, 'inside'), k = (R.r2 - R.r1) / p.len, T1 = Math.tan(p.a1 * C.D2R), T2 = Math.tan(p.a2 * C.D2R);
    const F = (x, r) => { if (x <= -r) return 0; if (x >= r) return Math.PI * r * r; return r * r * (Math.PI - Math.acos(x / r)) + x * Math.sqrt(r * r - x * x); };
    const rmax = Math.max(R.r1, R.r2) * 1.5, zlo = -rmax * Math.abs(T1) - 1, zhi = p.len + rmax * Math.abs(T2) + 1;
    let s = 0; const h = (zhi - zlo) / nz;
    for (let i = 0; i < nz; i++) {
      const z = zlo + (i + 0.5) * h, r = R.r1 + k * z;
      if (r <= 0) continue;
      let lo = -Infinity, hi = Infinity;
      if (Math.abs(T1) > 1e-15) { if (T1 > 0) hi = Math.min(hi, z / T1); else lo = Math.max(lo, z / T1); } else if (z < 0) continue;
      if (Math.abs(T2) > 1e-15) { if (T2 > 0) hi = Math.min(hi, (p.len - z) / T2); else lo = Math.max(lo, (p.len - z) / T2); } else if (z > p.len) continue;
      if (hi <= lo) continue;
      s += (F(Math.min(hi, r), r) - F(Math.max(lo, -r), r)) * h;
    }
    return s;
  }
  for (const pp of [{ d1: 60, d2: 120, len: 250, a1: 12, a2: -7 }, { d1: 110, d2: 30, len: 180, a1: 5, a2: 9 }, { d1: 40, d2: 44, len: 60, a1: -15, a2: 15 }]) {
    const p = C.makePart(pp), a = C.volume(p, d), b = sliced(p, d, 200000);
    ok(Math.abs(a / b - 1) < 2e-5, 'volume: cut cone ' + pp.d1 + ' to ' + pp.d2 + ' x ' + pp.len + ', cuts ' + pp.a1 + ' / ' + pp.a2 + ' deg: ' + (a / 1000).toFixed(4) + ' cm3, slicing ' + (b / 1000).toFixed(4) + ' cm3');
  }
  const out = C.newDesign({ sizes: 'outside', t: 2 });
  const vo = C.volume(C.makePart({ d1: 64, d2: 64, len: 100 }), out);
  ok(Math.abs(vo - Math.PI * 30 * 30 * 100) < 1e-6, 'volume: outside sizes take the wall off (64 OD, 2 mm wall: 60 bore)');
  const bd = C.makeBend({ od: 50.8, wall: 1.65, angle: 90, clr: 76.2 }, out);
  ok(Math.abs(C.volume(bd, out) - Math.PI * Math.pow(25.4 - 1.65, 2) * 76.2 * Math.PI / 2) < 1e-6, 'volume: a bend by Pappus, pi r^2 R A');
}

// 6. start position from three points on a flange
{
  const c = C.circle3([10, 0, 0], [0, 10, 0], [-10, 0, 0]);
  ok(V.dist(c.c, [0, 0, 0]) < 1e-12 && Math.abs(c.r - 10) < 1e-12 && V.dist(c.n, [0, 0, 1]) < 1e-12, 'three points: centre, radius and normal of the circle');
  const pts = [[5, 3, 7], [1, -2, 4], [-3, 6, 2]], c2 = C.circle3(...pts);
  ok(pts.every(q => Math.abs(V.dist(q, c2.c) - c2.r) < 1e-9) && pts.every(q => Math.abs(V.dot(V.sub(q, c2.c), c2.n)) < 1e-9), 'three points: a skew circle\'s centre is equidistant and in the plane');
  const d = C.startFrom(chamber(), { points: [[100, 0, 0], [100, 20, 20], [100, 0, 40]] });
  ok(V.dist(d.start.o, [100, 0, 20]) < 1e-9 && Math.abs(Math.abs(d.start.n[0]) - 1) < 1e-9, 'three points: the design starts at the flange centre along its normal');
  const f = C.startFrom(d, { flip: true, move: 10 });
  ok(V.dist(V.add(f.start.n, d.start.n), [0, 0, 0]) < 1e-12 && V.dist(f.start.o, V.add(d.start.o, V.scale(f.start.n, 10))) < 1e-9, 'start: flip reverses the flow, move goes along the normal');
}

// the parts with frames for the CAD add-in: the joints chain up and the cut planes hold the face centres
{
  const d = chamber(), j = C.fusionJson(d);
  ok(j.format === 'cone-builder-parts' && j.parts.length === 12 && j.parts.every((q, i) => i === 0 || V.dist(q.start.o, j.parts[i - 1].end.o) < 1e-5), 'add-in JSON: 12 parts, each starting where the last ended');
  ok(j.parts.every(q => Math.abs(V.dot(V.sub(q.end.o, q.axis.o), q.axis.z) - q.len) < 1e-4 && Math.abs(V.angle(q.axis.z, q.start.n) * C.R2D - Math.abs(q.a1)) < 1e-3), 'add-in JSON: axis length and the start cut angle agree with each part');
}
console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
