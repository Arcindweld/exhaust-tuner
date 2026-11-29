// The three Cone Builder designs the add-in's cone-chain construction is checked on (tools/cone/test_conechain.py),
// made from the Cone Builder's own templates (web/cone/cone_calc.js) and exported with ConeCore.fusionJson, each with
// the JS core's own placement at full precision beside it (the reference the Python construction must match).
//   node tools/cone/conechain_designs.js            prints {designs: [{id, what, parts_json, ref}]} as JSON
// 1. 'two': Blair's two-stage chamber (inside sizes, 1.0 mm sheet), bent after the template: a kink of 6 + 6 deg after
//    the first diffuser cone, a part turned 90 deg round the axis with 5 deg cuts both ends, seams moved.
// 2. 'pie': the pie-cut bend (outside sizes, tubes) from a start frame that is not on an axis.
// 3. 'mandrel': the mandrel-bend chain, the three-bend tube of round one plus a 200 deg bend turned 45 deg (an arc of
//    more than half a turn, which the add-in builds as two arcs).
const path = require('path');
const C = require(path.join(__dirname, '..', '..', 'web', 'cone', 'cone_core.js'));
const K = require(path.join(__dirname, '..', '..', 'web', 'cone', 'cone_calc.js'));
const X = require(path.join(__dirname, '..', '..', 'web', 'cone', 'cone_export.js'));

function ccdDesigns() {
  const two = K.template('two', { rpm: 9000, ed: 192, exd: 40, type: 'gp', port: 20 });
  two.code = 'CB2A';
  const P = two.parts;
  Object.assign(P[2], { a2: 6, seam: 30 });
  Object.assign(P[3], { a1: 6, seam: -45 });
  Object.assign(P[5], { rot: 90, a1: 5, a2: 5, seam: 120 });
  Object.assign(P[6], { a1: 5, rot: 0 });
  const pie = K.template('pie', { od: 50.8, wall: 1.65, clr: 101.6, angle: 90, n: 6, lead: 80 });
  pie.code = 'CB2B';
  pie.start = { o: [10, -20, 5], n: C.vec.norm([1, 1, 0.3]), u: [0, 0, 1] };
  const mandrel = K.template('mandrel', { od: 50.8, wall: 1.65, list: '200; 90@100; 150; 90@100 r90; 100; 45@150 r-90; 120; 200@80 r45; 60' });
  mandrel.code = 'CB2C';
  return [['two', 'Blair two-stage chamber, bent after the template', two], ['pie', 'pie-cut bend from a tilted start frame', pie],
    ['mandrel', 'mandrel-bend chain with a 200 deg bend', mandrel]];
}
function ccdRef(d) {
  const pl = C.place(d);
  return pl.map((f, i) => {
    const p = f.part, Ro = C.radii(p, d, 'outside'), Ri = C.radii(p, d, 'inside');
    return { i: i + 1, kind: p.kind, errs: C.checkPart(p, d), start: { o: f.o, n: f.start.n, u: f.start.u }, end: { o: f.e, n: f.end.n, u: f.end.u },
      d_out: [2 * Ro.r1, 2 * Ro.r2], d_in: [2 * Ri.r1, 2 * Ri.r2], centreLen: C.centreLen(p) };
  });
}
function ccdExport() {
  return { designs: ccdDesigns().map(([id, what, d]) => ({ id, what,
    parts_json: C.fusionJson(d, { codes: d.parts.map((p, i) => X.codeFor('{code}-{nn}', d, i, p)) }), ref: ccdRef(d) })) };
}
module.exports = { designs: ccdDesigns, ref: ccdRef, exportAll: ccdExport };
if (require.main === module) process.stdout.write(JSON.stringify(ccdExport()) + '\n');
