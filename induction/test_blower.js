// Tests for induction/blower.js. Run: node induction/test_blower.js
const BL = require('./blower.js')();
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const V8 = { ccTotal: 5700, ve: 0.85, tInC: 30, tAmbC: 25, ice: 0, icDpKpa: 0 };
const rpms = [1500, 2500, 3500, 4500, 5500, 6000];
// a Roots or screw blower boosts from low down; a centrifugal climbs with the square of speed
{
  const pd = BL.curve(Object.assign({ blower: BL.SC_CAT.whipple29, ratio: 1.1 }, V8), rpms), c = BL.curve(Object.assign({ blower: BL.SC_CAT.p1sc1, ratio: 1.4 }, V8), rpms);
  ok(pd[0].boostPsi > 0.5 * pd[pd.length - 1].boostPsi, 'twin-screw: ' + pd[0].boostPsi.toFixed(1) + ' psi at 1500 rpm, ' + pd[pd.length - 1].boostPsi.toFixed(1) + ' at 6000');
  ok(c[0].boostPsi < 0.25 * c[c.length - 1].boostPsi, 'centrifugal: ' + c[0].boostPsi.toFixed(1) + ' psi at 1500 rpm, ' + c[c.length - 1].boostPsi.toFixed(1) + ' at 6000');
  ok(c.every((x, i) => i === 0 || x.boostPsi >= c[i - 1].boostPsi), 'centrifugal boost rises with speed');
}
// a smaller blower pulley (higher ratio) makes more boost and costs more power
{
  const a = BL.point(Object.assign({ blower: BL.SC_CAT.tvs1900, ratio: 1.6, rpm: 5500 }, V8)), b = BL.point(Object.assign({ blower: BL.SC_CAT.tvs1900, ratio: 2.0, rpm: 5500 }, V8));
  ok(b.boostPsi > a.boostPsi && b.driveW > a.driveW, 'TVS R1900 at 5500: ratio 1.6 → ' + a.boostPsi.toFixed(1) + ' psi, ' + (a.driveW / 745.7).toFixed(0) + ' hp to drive; 2.0 → ' + b.boostPsi.toFixed(1) + ' psi, ' + (b.driveW / 745.7).toFixed(0) + ' hp');
  // drive power is the compression work: m cp T (PR^0.286 − 1)/η plus drag, through the belt
  const w = (b.flowKgS * 1005 * 303.15 * (Math.pow(b.pr, 0.286) - 1) / b.eta + 1500 * (b.rotorRpm / 18000) ** 2) / 0.95;
  ok(Math.abs(w - b.driveW) / w < 1e-9, 'drive power is the compression work plus drag over the belt');
}
// efficiency ranks as the makers publish: a Roots M90 heats the charge more than a twin-screw at the same boost
{
  const r = BL.point(Object.assign({ blower: BL.SC_CAT.m90, rpm: 4500, ccTotal: 3800 }, { ve: 0.85, tInC: 30, tAmbC: 25, ice: 0, icDpKpa: 0, ratio: BL.ratioFor(Object.assign({ blower: BL.SC_CAT.m90, ccTotal: 3800 }, { ve: 0.85, tInC: 30, tAmbC: 25, ice: 0, icDpKpa: 0 }), 4500, 7) }));
  const s = BL.point(Object.assign({ blower: BL.SC_CAT.whipple29, rpm: 4500, ccTotal: 3800 }, { ve: 0.85, tInC: 30, tAmbC: 25, ice: 0, icDpKpa: 0, ratio: BL.ratioFor(Object.assign({ blower: BL.SC_CAT.whipple29, ccTotal: 3800 }, { ve: 0.85, tInC: 30, tAmbC: 25, ice: 0, icDpKpa: 0 }), 4500, 7) }));
  ok(Math.abs(r.boostPsi - 7) < 0.1 && Math.abs(s.boostPsi - 7) < 0.1, 'pulley solved for 7 psi on both: ' + r.boostPsi.toFixed(2) + ', ' + s.boostPsi.toFixed(2));
  ok(r.t2C > s.t2C + 10, 'at 7 psi the Roots runs ' + r.t2C.toFixed(0) + ' °C out, the screw ' + s.t2C.toFixed(0) + ' °C');
}
// an intercooler lets the same blower push more air at less boost (the engine swallows more of the cooler charge)
{
  const q = Object.assign({ blower: BL.SC_CAT.whipple29, ratio: 1.3, rpm: 5000 }, V8);
  const hot = BL.point(q), cold = BL.point(Object.assign({}, q, { ice: 0.75 }));
  ok(cold.flowKgS >= hot.flowKgS * 0.99 && cold.boostPsi < hot.boostPsi, 'intercooled: ' + cold.boostPsi.toFixed(1) + ' psi vs ' + hot.boostPsi.toFixed(1) + ' hot, air ' + (cold.flowKgS * 132.28).toFixed(0) + ' vs ' + (hot.flowKgS * 132.28).toFixed(0) + ' lb/min');
}
// overspeed is flagged
{
  const p = BL.point(Object.assign({ blower: BL.SC_CAT.m90, ratio: 2.6, rpm: 6000 }, V8));
  ok(p.overspeed && p.rotorRpm > 14000, 'M90 at ratio 2.6 and 6000 rpm turns ' + Math.round(p.rotorRpm) + ' rpm: over its 14,000');
}
console.log(fails ? 'FAILS: ' + fails : 'all passed'); process.exit(fails ? 1 : 0);
