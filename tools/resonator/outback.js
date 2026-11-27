/* The 2004 Outback 2.5i candidates (chord-resonator round one).
     node tools/resonator/outback.js <outDir>
   writes <outDir>/outback_candidates.json (geometry, curves, numbers) and prints the design table.
   ENGINE (validation/outback-2004/model/outback04.py, from Subaru's service data): EJ251 flat four, 2457 cc, firing
   1-3-2-4 at even 180 deg (order 2 is the firing tone), 165 hp at 5600 rpm.  The stock header is an unequal-length
   4-2-1 (its lengths in the model are placeholders, not measured); the recordings show its half orders.
   EXHAUST: stock to the rear differential, then the owner's 2.5 in stainless (16 ga assumed) and a Spintech 3331.
   The resonator would sit in the 2.5 in section ahead of the Spintech.  Gas temperature there is NOT measured:
   250-450 C by load [estimate]; each candidate states the one it is tuned at and how its RPM moves with it. */
'use strict';
const R = require('./design.js'), fs = require('fs'), path = require('path');
const IN = R.IN;
const ENG = { cylinders: 4, anglesDeg: [0, 180, 360, 540], ratedRpm: 5600, eng: { dispL: 2.457, ve: 0.85, afr: 12.5 }, pipeOD_in: 2.5, wall_in: 0.065, tRatedC: 450 };
const CANDS = [
  { key: 'A', title: 'Triad bundle', style: 'bundle', inp: { chord: 'major', signatureRpm: 3000, tGasC: 300, space: { len_in: 18, dia_in: 4 }, tubeOD_in: 1.5 } },
  { key: 'B', title: 'Fifth pair', style: 'bundle', inp: { chord: 'fifth', signatureRpm: 4500, tGasC: 350, space: { len_in: 18, dia_in: 4 }, tubeOD_in: 1.75 } },
  { key: 'C', title: 'Triad in a 3.5 in shell', style: 'annular', inp: { chord: 'major', signatureRpm: 3000, tGasC: 300, space: { len_in: 16, dia_in: 3.5 }, tubeOD_in: 1.375 } },
];
function run() {
  const out = [];
  for (const c of CANDS) {
    const res = R.design(Object.assign({}, ENG, c.inp));
    const d = res.designs.find(x => x.style === c.style);
    if (!d) throw new Error(c.key + ': ' + res.warnings.join('; '));
    const net = R.buildNet(d.style, d.geom, res.gas, res.mSig);
    // the RPM where the chord sits, by gas temperature: the notes scale with c, the orders with rpm
    const rpmAt = [250, 300, 350, 400, 450].map(t => ({ tC: t, rpm: c.inp.signatureRpm * R.gas(t).c / res.gas.c }));
    // fine curve for previews (1 Hz to 6 kHz) and the plane-wave limit of the widest part
    const grid = []; for (let f = 1; f <= 6000; f += 1) { const h = R.netH(net, f); grid.push([+h[0].toFixed(6), +h[1].toFixed(6)]); }
    out.push({ key: c.key, title: c.title, style: d.style, mode: d.mode, chord: res.chord, gas: { tC: res.gas.tC, c: res.gas.c }, geom: d.geom,
      carve: d.carve, atTargets: d.atTargets, stopMean: d.stopMean, drift: d.driftCentsPer100C, flowShift: d.flowShiftCents,
      tolerance: d.tolerance, pressure: d.pressure, areaRatio: d.areaRatio, fCut: d.fCut, notes: d.notes, rpmAt, Hgrid: grid,
      curve: d.curve, Mt: d.Mt, Mp: d.Mp, mSig: res.mSig, mRated: res.mRated, summary: R.summary({ ...res, designs: [d] }) });
  }
  return out;
}
function table(cands) {
  const L = [], u = mm => (mm / IN).toFixed(2) + ' in (' + mm.toFixed(0) + ' mm)';
  for (const c of cands) {
    const g = c.geom;
    L.push(c.key + '. ' + c.title + ' [' + c.style + ']: ' + c.chord.name + ' on firing harmonics ' + c.chord.harmonics.join('/') + ' (orders ' + c.chord.orders.join('/') + ') = ' + c.chord.targets.map(f => f.toFixed(0)).join('/') + ' Hz at ' + c.rpmAt.find(x => x.tC === c.gas.tC).rpm.toFixed(0) + ' rpm, gas ' + c.gas.tC + ' C');
    L.push('   overall ' + u(g.overallL) + (g.shellOD ? ', shell ' + u(g.shellOD) + ' OD' : ', flat package ' + u(g.width) + ' x ' + u(g.thick)) + '; tubes ' + (g.tubes[0].od / IN).toFixed(3) + ' in OD 16 ga, centre-line ' + g.tubes.map(t => u(t.L)).join(' / ') + (g.tubes.some(t => t.bow > 0) ? ' (bows ' + g.tubes.map(t => (t.bow / IN).toFixed(2)).join(' / ') + ' in)' : ''));
    if (c.carve) L.push('   notches on harmonics ' + c.carve.harmonics.join('/') + ': ' + c.carve.notches.map((x, k) => x.toFixed(0) + ' Hz, ' + c.carve.depth[k].toFixed(1) + ' dB deep, over 6 dB ' + c.carve.width6dB[k].map(v => v.toFixed(0)).join('-') + ' Hz').join('; ') + (c.carve.converged ? '' : ' (NOT on target: worst ' + c.carve.worstCents.toFixed(0) + ' cents)'));
    L.push('   TL at the chord notes ' + c.atTargets.map(a => a.tl.toFixed(1)).join('/') + ' dB, mean across the chord band ' + c.stopMean.toFixed(1) + ' dB; flow area ' + c.areaRatio.toFixed(2) + ' x the pipe; extra loss at 5600 rpm full load (450 C) ' + R.pUnits(c.pressure.extra));
    L.push('   drift ' + (c.carve && c.carve.driftCentsPer100C ? c.carve.driftCentsPer100C : c.drift).map(x => x.toFixed(0)).join('/') + ' cents per +100 C; full flow lowers it ' + (-c.flowShift).toFixed(0) + ' cents; sits at ' + c.rpmAt.map(x => x.rpm.toFixed(0) + ' rpm (' + x.tC + ' C)').join(', '));
    for (const n of c.notes) L.push('   note: ' + n);
  }
  return L.join('\n');
}
if (require.main === module) {
  const dir = process.argv[2] || '.';
  const c = run();
  fs.writeFileSync(path.join(dir, 'outback_candidates.json'), JSON.stringify(c));
  console.log(table(c));
}
module.exports = { run, table, CANDS, ENG };
