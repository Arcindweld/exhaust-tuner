/* Item 1 of the chord-resonator round: what a tube bundle in the patent's ranges does, computed with the plane-wave
   network of design.js (convected waves, linearised junction losses, wall damping).
     node tools/resonator/borla_check.js [out.json]
   The geometry is REPRESENTATIVE, not Borla's: the patent (US 10,808,584 B2) gives ranges only (claims 9-11: 3 to 5
   tubes, about 1 to 1.5 in across, about 1 to 8 in long; FIGS. 7-11 outer tubes longer) and no formula.  Here: four
   1.5 in 16 ga tubes whose acoustic lengths stand 1 : 3/4 : 2/3 : 1/2 (root, fourth, fifth, octave: the Pythagorean
   consonances), the longest 8 in, on a 3.5 in pipe as on the 6.2 L truck part the owner looked at, gas 400 C [assumed]. */
'use strict';
const R = require('./design.js'), fs = require('fs');
const IN = R.IN, A = d => Math.PI * (d / 2000) ** 2;
const g = R.gas(400), gCold = R.gas(20);
const pipeID = R.tubeID(3.5), tID = R.tubeID(1.5);
const Lac0 = 8 * IN + 0.6 * tID;                                    // longest: 8 in physical + 0.3 d each end
const tubes = [1, 3 / 4, 2 / 3, 1 / 2].map(r => ({ id: tID, od: 1.5 * IN, L: Lac0 * r - 0.6 * tID }));
// the truck: 6.2 L V8, even firing (order 4), 3.5 in pipe per side on a dual system; cruise 2000 rpm at 35 % load [estimate]
const eng = { dispL: 6.2, ve: 0.85, afr: 12.5 }, mCruise = R.massFlow(eng, 2000, 0.35) / 2, mRated = R.massFlow(eng, 5600, 1) / 2;
const out = { gas: { tC: g.tC, c: g.c }, pipeID, tubes, cases: {} };
const run = (name, style, geom, m) => {
  const net = R.buildNet(style, geom, g, m), curve = R.tlCurve(net, 20, 6000, 2);
  const notches = R.extrema(curve, 'max', 100, 6000).filter(x => x.tl > 3), passes = R.extrema(curve, 'min', 100, 6000);
  out.cases[name] = { style, curve, notches, passes, Mp: net.Mp, Mt: net.Mt };
  return out.cases[name];
};
const bundle = { pipeID, tubes, collL: 50.8, Kin: 0.05, Kout: 0.15 };
const b0 = run('bundle, no flow', 'bundle', bundle, 0), b1 = run('bundle, cruise flow', 'bundle', bundle, mCruise), b2 = run('bundle, full flow', 'bundle', bundle, mRated);
// the same tubes standing around the axis in a 5 in shell, one central baffle (the "lobes around the pipe" reading of the photo)
const shellID = R.tubeID(5), shellL = Math.max(...tubes.map(t => t.L)) + 2 * 25.4;
const ann = { pipeID, shellID, shellL, xb: (shellL - 3) / 2, tb: 3, tubes: tubes.map(t => ({ ...t, x0: (shellL - 3) / 2 + 1.5 - t.L / 2 })) };
const s1 = run('in a 5 in shell, cruise flow', 'annular', ann, mCruise);
// (ii) a straight 3.5 in pipe with the four tubes beside it as extra paths of the same ends (Herschel-Quincke with a main path)
const hq = { pipeID, tubes: [{ id: pipeID, od: 3.5 * IN, L: Math.min(...tubes.map(t => t.L)) }].concat(tubes), collL: 50.8, Kin: 0.05, Kout: 0.15 };
const h1 = run('pipe plus four side paths, cruise flow', 'bundle', hq, mCruise);
const fHW = tubes.map(t => g.c / (2 * (t.L + 0.6 * t.id) / 1000));
const cut = (dmm, c) => 1.8412 * c / (Math.PI * dmm / 1000);
out.halfWaves = fHW; out.cutOn = { pipe400: cut(pipeID, g.c), pipeCold: cut(pipeID, gCold.c), shell400: cut(shellID, g.c), shellCold: cut(shellID, gCold.c) };
out.flow = { cruise: { m: mCruise, Mp: b1.Mp, Mt: b1.Mt }, rated: { m: mRated, Mp: b2.Mp, Mt: b2.Mt } };
out.pressure = R.pressureLoss('bundle', Object.assign({ overallL: Math.min(...tubes.map(t => t.L)) + 2 * 50.8 }, bundle), R.gas(550), mRated);
const L = [];
L.push('Representative bundle: four 1.5 in tubes, physical ' + tubes.map(t => (t.L / IN).toFixed(2) + ' in').join(', ') + '; half-waves at 400 C ' + fHW.map(f => f.toFixed(0) + ' Hz').join(', '));
L.push('Flow area tubes / 3.5 in pipe: ' + (4 * A(tID) / A(pipeID)).toFixed(2) + '; Mach in the pipe at cruise ' + b1.Mp.toFixed(3) + ', at rated ' + b2.Mp.toFixed(3) + '; extra loss at rated flow (550 C) ' + R.pUnits(out.pressure.extra));
for (const [k, c] of Object.entries(out.cases)) {
  L.push(k + ': notches ' + c.notches.slice(0, 8).map(x => x.f.toFixed(0) + ' Hz ' + x.tl.toFixed(1) + ' dB').join(', '));
  const band = c.curve.f.map((f, i) => [f, c.curve.tl[i]]).filter(([f]) => f > 300 && f < 2500), med = band.map(x => x[1]).sort((a, b) => a - b)[band.length >> 1];
  L.push('   median TL 300-2500 Hz ' + med.toFixed(1) + ' dB; share of 300-2500 Hz losing more than 6 dB ' + (100 * band.filter(x => x[1] > 6).length / band.length).toFixed(0) + ' %');
}
L.push('Plane-wave limit 1.8412 c / (pi D): 3.5 in pipe/collector ' + out.cutOn.pipe400.toFixed(0) + ' Hz at 400 C (' + out.cutOn.pipeCold.toFixed(0) + ' Hz cold); 5 in shell ' + out.cutOn.shell400.toFixed(0) + ' Hz (' + out.cutOn.shellCold.toFixed(0) + ' cold)');
// what that means for the V8's orders (firing order 4): which order each notch takes out at 2000 and 3000 rpm
for (const rpm of [2000, 3000, 5600]) L.push(rpm + ' rpm: firing ' + (rpm / 15).toFixed(0) + ' Hz; the cruise-flow notches sit on crank orders ' + b1.notches.slice(0, 6).map(x => (x.f / (rpm / 60)).toFixed(1)).join(', '));
console.log(L.join('\n'));
out.summary = L;
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(out));
