/* Candidate B (the fifth pair) worked up for the build: the space it needs and slimmer versions.
     node tools/resonator/build_b.js <outDir>
   A two-tube bundle has two families of transmission zeros: m c / (L1 + L2) (sum of the acoustic lengths) and
   (2m + 1) c / (2 (L1 - L2)).  B uses the first: L1 + L2 sets the notch on harmonic 5 (750 Hz at 4500 rpm, 350 C).
   The split between L1 and L2 is free: the more unequal the tubes, the deeper and wider the notch, but the further the
   long tube bows out.  The second family sits at c / (2 dL) and moves down as the tubes grow unequal.
   Any shape with the same centre-line length has the same plane-wave TL (smooth bends of R/d >= 1.5 act as straight
   pipe below the cross-mode: Boden, Glav & ter Riet, ICSV6 1999), so only the envelope changes with the shape. */
'use strict';
const R = require('./design.js'), fs = require('fs'), path = require('path');
const IN = R.IN, OB = require('./outback.js');
const g = R.gas(350), F = 4500 / 60 * 2, fN = 5 * F;
const pipeID = R.tubeID(2.5), mSig = R.massFlow(OB.ENG.eng, 4500, 0.4), mRated = R.massFlow(OB.ENG.eng, 5600, 1), gR = R.gas(450);
const collL = 50.8;
function version(odIn, L2ac) {
  const id = R.tubeID(odIn), ec = 0.6 * id;
  const geomFor = L1ac => ({ pipeID, collL, Kin: 0.05, Kout: 0.15, tubes: [{ id, od: odIn * IN, L: L1ac - ec }, { id, od: odIn * IN, L: L2ac - ec }] });
  // the notch's place from the sum (secant on L1)
  const notch = L1ac => { const net = R.buildNet('bundle', geomFor(L1ac), g, mSig); return R.refineMax(net, fN * 0.85, fN * 1.15).f; };
  let a = g.c / fN * 1000 - L2ac, b = a * 1.05, fa = notch(a) - fN, fb = notch(b) - fN;
  for (let i = 0; i < 30 && Math.abs(fb) > 1e-4; i++) { const c = b - fb * (b - a) / (fb - fa); a = b; fa = fb; b = c; fb = notch(b) - fN; }
  const geom = geomFor(b), net = R.buildNet('bundle', geom, g, mSig);
  const t1 = geom.tubes[0], t2 = geom.tubes[1], bow = R.arcSagitta(t1.L, t2.L);
  let lo = fN, hi = fN; while (R.netTL(net, lo) > 6 && lo > fN * 0.7) lo -= 1; while (R.netTL(net, hi) > 6 && hi < fN * 1.3) hi += 1;
  const fDiff = g.c / (2 * (b - L2ac) / 1000);
  geom.overallL = t2.L + 2 * collL;
  const pl = R.pressureLoss('bundle', geom, gR, mRated);
  return { odIn, L1ac: b, L2ac, L1: t1.L, L2: t2.L, bow, width: odIn * IN + bow, overall: t2.L + 2 * collL, depth: R.netTL(net, fN), w6: [lo, hi],
    tl4: R.netTL(net, 4 * F), tl6: R.netTL(net, 6 * F), tl10: R.netTL(net, 10 * F), fDiff, extraPsi: pl.extra / 6894.76, area: 2 * (id / pipeID) ** 2, geom };
}
function run() {
  const rows = [];
  for (const od of [1.75, 2.0]) for (const L2 of [200, 230, 260, 290, 320]) rows.push(version(od, L2));
  return rows;
}
if (require.main === module) {
  const rows = run(), u = mm => (mm / IN).toFixed(2) + ' in (' + mm.toFixed(0) + ' mm)';
  console.log('B versions: notch on harmonic 5 = ' + fN.toFixed(0) + ' Hz at 4500 rpm, gas 350 C [estimate]; L = centre-line length crotch to crotch less 0.3 d each end');
  for (const r of rows) console.log((r.odIn + ' in').padEnd(8) + 'long ' + u(r.L1) + ', short ' + u(r.L2) + ' | bow ' + u(r.bow) + ', flat width ' + u(r.width) + ', overall ' + u(r.overall) +
    ' | notch ' + r.depth.toFixed(1) + ' dB, >6 dB ' + r.w6[0].toFixed(0) + '-' + r.w6[1].toFixed(0) + ' Hz | TL h4 ' + r.tl4.toFixed(1) + ', h6 ' + r.tl6.toFixed(1) + ', h10 ' + r.tl10.toFixed(1) + ' | 2nd zero ' + r.fDiff.toFixed(0) + ' Hz | area ' + r.area.toFixed(2) + ', +' + r.extraPsi.toFixed(3) + ' psi');
  if (process.argv[2]) fs.writeFileSync(path.join(process.argv[2], 'b_versions.json'), JSON.stringify(rows));
}
module.exports = { version, run };

/* The "bent back along the pipe" version: a straight-through 2.5 in pipe and one 2 in loop that leaves it on a 45 deg
   lateral, turns parallel on a 45 deg mandrel bend (CLR 1.5 D) and runs alongside the pipe 60 mm centre to centre (a
   3 mm gap), then comes back the same way.  The loop is longer than the pipe between the junctions only by its two
   laterals (excess per end = a + R pi/4 - (a cos45 + R sin45)), so the two paths are nearly equal. */
function alongside(odIn) {
  const id = R.tubeID(odIn), Rb = 1.5 * odIn * IN, off = (63.5 + odIn * IN) / 2 + 3;
  const a = (off - Rb * (1 - Math.SQRT1_2)) / Math.SQRT1_2, excess = 2 * (a + Rb * Math.PI / 4 - (a * Math.SQRT1_2 + Rb * Math.SQRT1_2));
  const geomFor = c => ({ pipeID, collL, Kin: 0.05, Kout: 0.15, tubes: [{ id: pipeID, od: 63.5, L: c }, { id, od: odIn * IN, L: c + excess }] });
  let best = null;
  for (let c = 150; c <= 600; c += 2) { const net = R.buildNet('bundle', geomFor(c), g, mSig), t = R.netTL(net, fN); if (!best || t > best.tl) best = { c, tl: t }; }
  const net = R.buildNet('bundle', geomFor(best.c), g, mSig);
  return { odIn, offset: off, excess, span: best.c, depth: best.tl, tl4: R.netTL(net, 4 * F), tl6: R.netTL(net, 6 * F), width: 63.5 / 2 + off + odIn * IN / 2 };
}
module.exports.alongside = alongside;
if (require.main === module) { const v = alongside(2.0); console.log('alongside (bent back along the pipe), 2 in loop: centre offset ' + v.offset.toFixed(0) + ' mm, path excess ' + v.excess.toFixed(1) + ' mm; best span ' + v.span + ' mm gives only ' + v.depth.toFixed(1) + ' dB at 750 Hz (h4 ' + v.tl4.toFixed(1) + ', h6 ' + v.tl6.toFixed(1) + '); package width ' + v.width.toFixed(0) + ' mm'); }

/* B-T, the buildable form: the straight 2.5 in pipe is the short path (straight through: no added loss in the main
   path) and one 2 in loop is the long path.  The loop leaves the pipe square (a saddle joint), runs a radial stub r0
   (pipe axis to the bend's start), turns parallel on a stock 90 deg mandrel bend (CLR Rb), runs straight p, turns back on
   a second 90 deg bend and re-enters square.  Loop centre-line = 2 r0 + pi Rb + p; junction spacing c = 2 Rb + p.
   Each loop end gets 0.3 d of end allowance at its saddle [assumed, the cold sweep checks it]. */
function tloop(odIn, RbIn, r0) {
  const id = R.tubeID(odIn), Rb = RbIn * IN;
  const geomFor = c => { const p = c - 2 * Rb; return { pipeID, collL, Kin: 0.3, Kout: 0.5, p, tubes: [{ id: pipeID, od: 63.5, L: c - 0.6 * pipeID }, { id, od: odIn * IN, L: 2 * r0 + Math.PI * Rb + p }] }; };
  // the pipe path carries no end allowance of its own (it is the main pipe): subtract the bundle's 0.3 d each end
  // the spacing that puts the deepest loss on fN: a scan (1 mm) then golden-section on TL(fN)
  const at = c => R.netTL(R.buildNet('bundle', geomFor(c), g, mSig), fN);
  let best = 2 * Rb; for (let c = 2 * Rb; c <= 2 * Rb + 500; c += 1) if (at(c) > at(best)) best = c;
  let a = Math.max(2 * Rb, best - 1), b = best + 1; const gr = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 40; i++) { const x1 = b - gr * (b - a), x2 = a + gr * (b - a); if (at(x1) > at(x2)) b = x2; else a = x1; }
  b = (a + b) / 2;
  const geom = geomFor(b), net = R.buildNet('bundle', geom, g, mSig);
  let lo = fN, hi = fN; while (R.netTL(net, lo) > 6 && lo > fN * 0.6) lo -= 1; while (R.netTL(net, hi) > 6 && hi < fN * 1.4) hi += 1;
  const loopL = geom.tubes[1].L, height = r0 + Rb;
  // the loop carries part of the flow: the main path is unchanged, so the extra loss is ~0 (the loop only adds area)
  const curve = R.tlCurve(net, 20, 3200, 2);
  return { odIn, RbIn, r0, c: b, p: geom.p, loopL, height, width: 63.5 / 2 + height + odIn * IN / 2, depth: R.netTL(net, fN), w6: [lo, hi],
    tl4: R.netTL(net, 4 * F), tl6: R.netTL(net, 6 * F), tl10: R.netTL(net, 10 * F), geom, curve, gas: g.tC, mSig };
}
module.exports.tloop = tloop;
if (require.main === module) {
  for (const [od, rb, r0] of [[2.0, 3.0, 52], [2.0, 2.0, 52], [1.75, 2.625, 50]]) {
    const v = tloop(od, rb, r0); console.log('B-T loop ' + od + ' in, CLR ' + rb + ' in: spacing ' + (v.c / IN).toFixed(2) + ' in (' + v.c.toFixed(0) + ' mm), loop ' + (v.loopL / IN).toFixed(2) + ' in (' + v.loopL.toFixed(0) + ' mm), straight p ' + v.p.toFixed(0) + ' mm, height above pipe axis ' + (v.height / IN).toFixed(2) + ' in, package width ' + (v.width / IN).toFixed(2) + ' in (' + v.width.toFixed(0) + ' mm) | notch ' + v.depth.toFixed(1) + ' dB, >6 dB ' + v.w6.map(x => x.toFixed(0)).join('-') + ' Hz | h4 ' + v.tl4.toFixed(1) + ' h6 ' + v.tl6.toFixed(1) + ' h10 ' + v.tl10.toFixed(1));
  }
}
