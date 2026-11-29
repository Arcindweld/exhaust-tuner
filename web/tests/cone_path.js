// Cone Builder paths (web/cone/cone_path.js): a design aligned to its own exported path moves by less than 0.01 mm;
// cones laid on an arc end on it with their lengths kept and run on straight past its end; laid on another design's
// path from a marked cone, the parts before it stay; bends and locked parts are refused plainly; the path file reads
// back (mm and inches).   node web/tests/cone_path.js
const path = require('path');
const C = require(path.join(__dirname, '..', 'cone', 'cone_core.js'));
const P = require(path.join(__dirname, '..', 'cone', 'cone_path.js'));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const V = C.vec;
function chamber() {
  const d = C.newDesign({ name: 'Bent chamber', minLen: 0 });
  const spec = [[38, 42, 120, 0, 6, 0], [42, 60, 140, 6, 6, 0], [60, 85, 140, 6, 4, 15], [85, 110, 120, 4, 5, 0], [110, 110, 130, 5, 5, -30], [110, 80, 110, 5, 3, 0], [80, 40, 120, 3, 0, 180], [40, 24, 90, 0, 7, 0], [24, 24, 200, 7, 0, 40]];
  spec.forEach((s, i) => d.parts.push(C.makePart({ id: i + 1, d1: s[0], d2: s[1], len: s[2], a1: s[3], a2: s[4], rot: s[5], seam: 0 })));
  return d;
}
{
  const d = chamber(), pth = P.path(d), r = P.align(d, P.read(JSON.stringify(pth)).points);
  ok(pth.format === 'cone-builder-path' && pth.points.length === 10, 'the path file: 10 points (start and nine joints) of the bent chamber');
  ok(r.moved < 0.01 && r.deviation < 0.01 && r.design.parts.every((q, i) => q.len === d.parts[i].len), 'aligned to its own path: every joint moves ' + r.moved.toExponential(1) + ' mm (under 0.01), lengths kept, largest deviation ' + r.deviation.toExponential(1) + ' mm');
  ok(r.straightFrom === null && r.startOff < 1e-6, 'no part runs past the path; the start is on it');
  ok(/9 cones aligned to the path\. Largest deviation 0\.00 mm\./.test(P.report(r)), 'the report: ' + P.report(r));
}
{
  // cones of 100 mm laid on a 90 deg arc of 300 mm radius (471 mm long) then past its end
  const arc = []; for (let k = 0; k <= 90; k++) { const a = k * Math.PI / 180; arc.push([300 * Math.sin(a), 0, 300 * (1 - Math.cos(a))]); }
  const d = C.newDesign({ minLen: 0 });
  for (let i = 0; i < 7; i++) d.parts.push(C.makePart({ id: i + 1, d1: 50, d2: 50, len: 100 }));
  const r = P.align(d, arc), pl = C.place(r.design);
  ok(r.deviation < 1e-9 && pl.slice(0, 4).every(f => P.nearest(arc, f.e).d < 1e-9), 'on the arc: the first four cones end on the path (deviation ' + r.deviation.toExponential(1) + ' mm)');
  ok(r.design.parts.every(q => Math.abs(q.len - 100) < 1e-12), 'every cone keeps its 100 mm length');
  const tEnd = V.norm(V.sub(arc[90], arc[89]));
  ok(r.straightFrom === 4 && V.angle(pl[5].z, tEnd) < 1e-9 && V.angle(pl[6].z, tEnd) < 1e-9 && [4, 5, 6].every(i => V.len(V.cross(V.sub(pl[i].e, arc[90]), tEnd)) < 1e-9),
    'past the arc\'s end (from part 5) the chain carries on along the path\'s last piece, extended straight');
  // the joint faces: each cut lies in its part's plane, the chain is planar here so all rotations are 0 or 180
  ok(r.design.parts.every(q => Math.abs(Math.sin(q.rot * Math.PI / 180)) < 1e-9), 'a flat path gives rotations of 0 or 180 deg');
  const kinks = C.jointAngles(r.design).slice(0, 3);
  // the test arc is a polygon of 1 deg pieces, so equal chords on it turn equally only to about 1e-3 deg
  ok(kinks.every(k => Math.abs(k - kinks[0]) < 1e-3) && Math.abs(r.design.parts[1].a1 - r.design.parts[1].a2) < 1e-3, 'equal chords on the arc give equal kinks (' + kinks[0].toFixed(3) + ' deg), cut half each side (mitres)');
}
{
  // a 3D path: a helix; cones of 60 mm end on it
  const hx = []; for (let k = 0; k <= 400; k++) { const a = k * Math.PI / 100; hx.push([200 * Math.sin(a), 200 * (1 - Math.cos(a)), 40 * a]); }
  const d = C.newDesign({ minLen: 0 }); for (let i = 0; i < 12; i++) d.parts.push(C.makePart({ id: i + 1, d1: 40, d2: 40, len: 60 }));
  const r = P.align(d, hx), pl = C.place(r.design);
  ok(r.deviation < 1e-9 && r.straightFrom === null && pl.every(f => P.nearest(hx, f.e).d < 1e-9), 'on a helix: all twelve cones end on the path; angles and rotations worked out from the faces');
  const bad = r.design.parts.map(q => C.checkPart(q, r.design)).filter(e => e.length);
  ok(bad.length === 0, 'every cone laid on the helix is a valid part');
}
{
  // lay the cones of one design on another design's path from a marked cone
  const a = chamber(), b = chamber();
  b.parts.forEach(q => { q.rot = 0; q.a1 = 0; q.a2 = 0; });
  const bpl0 = C.place(b), r = P.align(b, P.path(a).points, { from: 3 }), bpl = C.place(r.design);
  ok([0, 1, 2].every(i => V.dist(bpl[i].e, bpl0[i].e) < 1e-12 && JSON.stringify(r.design.parts[i]) === JSON.stringify(b.parts[i])), 'laid from the marked part 4: parts 1 to 3 stay as they were');
  ok(r.count === 6 && r.startOff > 1, 'six cones laid; the marked cone\'s start was ' + r.startOff.toFixed(2) + ' mm off the other path');
  ok(/6 cones laid on the path of "Bent chamber"/.test(P.report(r, 'Bent chamber')), 'the report names the other design');
  // refusals
  const withBend = chamber(); withBend.parts[5] = C.makeBend({ id: 99, od: 110, wall: 1, angle: 20, clr: 300 }, withBend);
  let msg = ''; try { P.align(withBend, P.path(a).points); } catch (e) { msg = e.message; }
  ok(/part 6 is a mandrel bend/.test(msg), 'a mandrel bend in the run is refused: ' + msg);
  const lk = C.ops.lock(chamber(), [2], true); msg = ''; try { P.align(lk, P.path(a).points); } catch (e) { msg = e.message; }
  ok(/locked/.test(msg), 'a locked part is refused: ' + msg);
  msg = ''; try { P.read('{"format":"other"}'); } catch (e) { msg = e.message; }
  ok(/not a Cone Builder path/.test(msg), 'a file that is not a path is refused');
  const inch = P.read({ format: 'cone-builder-path', units: 'in', points: [[0, 0, 0], [1, 2, 3]] });
  ok(V.dist(inch.points[1], [25.4, 50.8, 76.2]) < 1e-12, 'a path written in inches reads in mm');
}
console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
