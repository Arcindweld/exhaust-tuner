// twin10.js (round ten, item 3) - the 660 twin's power against speed before and after the bike class inputs. The page's own
// spec for the 2021-24 preset (spec10.js on the page before the round: twin_spec_base.json, and after: twin_spec_r10.json)
// in Node through the Sound tab's run (wsndSpeedRun, full throttle, dx 0.02 m as round nine). Indicated power = net IMEP x
// displacement x RPM / 120 (no friction). Variant 'r10+mildcam': the r10 spec with the brief's middleweight-twin Kawasaki
// row (28 / 58 / 48 / 28), which the page does NOT apply to this high-output twin: a sensitivity only.
//   node tools/sound/r10/twin10.js > tools/sound/r10/results/twin10.json
const L = require('../irregular/lib.js'), WS = L.WS, fs = require('fs'), path = require('path');
const rd = t => JSON.parse(fs.readFileSync(path.join(__dirname, 'results', 'twin_spec_' + t + '.json'), 'utf8'));
const V = [['base', rd('base'), null], ['r10', rd('r10'), null], ['r10+mildcam', rd('r10'), s => { Object.assign(s.e.cam, { ivo: 28, ivc: 58, evo: 48, evc: 28 }); }]];
const RPM = (process.argv[2] || '6000,7000,8000,9000,9500,10000,10400,11000').split(',').map(Number), dx = 0.02, out = { rpms: RPM, rows: [] };
for (const [name, T, f] of V) { const s = JSON.parse(JSON.stringify(T.spec)); if (f) f(s); const q = T.q, Vd = q.cc * 1e-6;
  const kW = (imep, rpm) => +(imep * Vd * rpm / 120 / 1000).toFixed(1);
  const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); let st = null; const runs = [], t0 = Date.now();
  for (const rpm of RPM) { const y = L.wsndSpeedRun(WS, eng, rpm, { dx, load: 'wot' }, st).y; st = y.state; runs.push({ rpm, ve: +y.ve.toFixed(3), kW: kW(y.imep, rpm) }); console.error(name, rpm, runs[runs.length - 1].ve, runs[runs.length - 1].kW, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); }
  out.rows.push({ name, cam: s.e.cam, intakeL: s.intake.segs.map(g => g.L), runs, s: (Date.now() - t0) / 1000 }); }
console.log(JSON.stringify(out, null, 1));
