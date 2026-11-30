// spec19_selamet.js (round nineteen, item B): the solver spec of the measured case selamet2004_v6 (measured_cases.json): the GM
// Vortec 4300 V6 with its baseline exhaust as Selamet et al. publish it (J. Sound Vib. 275 (2004) 151-175, section 2, Fig. 22,
// Table 1). Written in the page's solver spec format (the same fields wsndSpec writes: e, intake, exhaust, opt, n, portD).
//   node tools/sound/r19/spec19_selamet.js tools/sound/r19/selamet_v6_spec.json
// PUBLISHED: bore 101.60 mm, stroke 88.39 mm, compression 9.21, firing order 1-6-5-4-3-2 (even fire), every pipe's length and
// bore in Table 1, the layout in Fig. 22 (left bank 1-3-5, right bank 2-4-6, one converter per bank, a Y, one muffler, tailpipe).
// ASSUMED (not in the paper), each marked below: the connecting rod and valves (GM's published 4.3 Vortec figures, not in the
// paper), the cam (the page's generic cam, as every preset without one), the log manifolds as primaries of the summed runs to
// one junction per bank, the converters' bore and channels, the muffler (an empty can of the stated 63.5 cm length; its inside
// and size are not given), the intake (the page's default runner).
const fs = require('fs');
const cm = x => x / 100, seg = (L, d0, d1) => ({ L, d0, d1: d1 === undefined ? d0 : d1 });
const D38 = cm(3.8);
// Table 1 sections, cm: a 20.32, b 7.62, c 10.16, d 17.78, e 5.08 (left manifold, 3.8 cm); f 33.02, g 7.62, h 10.16, i 10.16,
// j 5.08 (right manifold, 3.8 cm); k 30.48 x 5.7; l converter 29.21; m 93.98 x 5.96; n 38.1 x 5.7; o converter 29.21;
// p 32.39 x 5.96; q 10.16 x 6.1; r 120.6 x 6.1; s muffler 63.5; t 167.6 x 6.6.
// Fig. 22: cylinder 1 runs a then d, cylinder 3 b then d, cylinder 5 c, all three then e; cylinder 2 runs f then i, 4 g then
// i, 6 h, all three then j. ASSUMED: each cylinder's own run to the bank's last junction is its primary (a log manifold's
// staggered joints taken as one junction): left 38.10 / 25.40 / 10.16 cm, right 43.18 / 17.78 / 10.16 cm.
const prim = L => [seg(cm(L), D38)];
const perCyl = [prim(20.32 + 17.78), prim(33.02 + 10.16), prim(7.62 + 17.78), prim(7.62 + 10.16), prim(10.16), prim(10.16)];
// converters: ASSUMED 105 mm (4.1 in) bore substrate, 50 mm cones inside the stated 29.21 cm, the page's channel width (as
// the Civic preset's converter: sinks w 1.745 mm, the Cats tab's 400 cell substrate)
const DC = 0.105, cone = 0.05, body = cm(29.21) - 2 * cone, W = 0.0017452512242138306;
const catSegs = (din, dout) => [seg(cone, din, DC), seg(body, DC), seg(cone, DC, dout)];
const left = [seg(cm(5.08), D38), seg(cm(30.48), cm(5.7))].concat(catSegs(cm(5.7), cm(5.96)), [seg(cm(93.98), cm(5.96))]);
const right = [seg(cm(5.08), D38), seg(cm(38.1), cm(5.7))].concat(catSegs(cm(5.7), cm(5.96)), [seg(cm(32.39), cm(5.96))]);
const len = a => a.reduce((s, g) => s + g.L, 0), catAt = a => len(a.slice(0, 2)) + cone;
// muffler: ASSUMED an empty can 63.5 cm long of 166 mm equivalent bore (an oval of about 9.5 x 4.5 in, 0.0217 m^2: a common
// OEM truck case; the paper gives no size or inside)
const after = [seg(cm(10.16), cm(6.1)), seg(cm(120.6), cm(6.1)), seg(cm(63.5), 0.166), seg(cm(167.6), cm(6.6))];
const spec = {
  e: { bore: 0.1016, stroke: 0.08839, rod: 0.14478 /* ASSUMED: 5.70 in, GM */, cr: 9.21, cd: 0.7, nIn: 1, dIn: 0.04674 /* ASSUMED 1.84 in */,
    liftIn: 0.010516 /* ASSUMED 0.414 in */, nEx: 1, dEx: 0.0381 /* ASSUMED 1.50 in */, liftEx: 0.010871 /* ASSUMED 0.428 in */,
    cam: { ivo: 20, ivc: 60, evo: 60, evc: 20 } /* the page's generic cam */, burn: { start: 18, dur: 55 }, afr: 12.8, eta: 0.72, capEx: 1.1, burnN: 0.2, burnRef: 4000 },
  intake: { segs: [seg(0.3, 0.038562520581518)], Tw: 320 },
  exhaust: { segs: prim(20.32), per_cyl: perCyl, Tw: 700, chambers: [] },
  opt: {
    // firing 1-6-5-4-3-2 every 120 degrees: cylinder index i = number - 1, its firing angle
    phases: [0, 600, 480, 360, 240, 120],
    collectors: [
      { cyls: [0, 2, 4], segs: left.concat([seg(0.02, cm(5.96))]), Tw: 650, sinks: [{ x: catAt(left), L: body, w: W }] },
      { cyls: [1, 3, 5], segs: right.concat([seg(0.02, cm(5.96))]), Tw: 650, sinks: [{ x: catAt(right), L: body, w: W }] }],
    merge: { pos: [len(left), len(right)], segs: after, Tw: 650 },
    endRad: 'unflanged', wallLoss: true, limiter: 'mc' },
  n: 6, portD: 0.034798 };
fs.writeFileSync(process.argv[2], JSON.stringify({ case: 'selamet2004_v6', spec, plan: { wot: [1500, 3000, 4500] } }, null, 1));
console.log('wrote', process.argv[2], 'lines to the Y', len(left).toFixed(3), len(right).toFixed(3), 'm');
