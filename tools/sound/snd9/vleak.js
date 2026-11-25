// vleak.js (sound round nine, item 2) - the closed bypass valve on the solver's two-station transmission-loss test (tl.js,
// small pulse, no mean flow): a chamber 180 mm (7.1 in) x 600 mm (23.6 in) on a 63.5 mm (2.5 in) line, a bypass of the line's
// bore from 5 mm before the chamber to 5 mm after it, 0.91 m (35.8 in) long, the butterfly in its middle (as wsndExt builds
// it). Cases: no bypass; the bypass open; closed at leaks 10 / 3 / 1 / 0.1 % with the leak's mass (leff 5 mm) and at 10 %
// without it (round seven's form); the bypass cut into two closed dead legs (the perfect seal's limit). Hot gas 700 K.
//   node tools/sound/snd9/vleak.js [--dx 0.02] > tools/sound/snd9/results/vleak.json
const T = require('../snd6/tl.js'), argv = process.argv.slice(2), dx = +(argv[argv.indexOf('--dx') + 1] || 0.02);
const d = 0.0635, D = 0.18, Lc = 0.6, Lu = 20, x0 = 0.045, x1 = 0.655, Lb = (x1 - x0) + 0.3, T0 = 700;
const segs = [{ L: 0.05, d0: d, d1: d }, { L: Lc, d0: D, d1: D }, { L: 0.05, d0: d, d1: d }];
const by = v => [{ x: x0, bypass: { x1: x1 + Lu, segs: [{ L: Lb / 2, d0: d, d1: d }, Object.assign({ L: Lb / 2, d0: d, d1: d }, v ? { valve: v } : {})] } }];
const legs = [{ x: x0, stub: [{ L: Lb / 2, d0: d, d1: d }] }, { x: x1, stub: [{ L: Lb / 2, d0: d, d1: d }] }];
const CASES = [['no bypass', []], ['open', by({ theta: 0 })], ['closed 10 %, no leak mass (round seven)', by({ closed: true, leak: 0.10, leff: 0 })],
  ['closed 10 %', by({ closed: true, leak: 0.10 })], ['closed 3 %', by({ closed: true, leak: 0.03 })], ['closed 1 %', by({ closed: true, leak: 0.01 })],
  ['closed 0.1 %', by({ closed: true, leak: 0.001 })], ['closed 0.01 %', by({ closed: true, leak: 0.0001 })], ['two closed dead legs (a perfect seal)', legs]];
const F = []; for (let f = 50; f <= 1000; f += 25) F.push(f);
const out = { dx, T0, f: F, cases: [] };
for (const [name, pieces] of CASES) { const t0 = Date.now(); const r = T.tl({ d, T0, segs, pieces }, F, { dx, Lu, Ld: Lu });
  out.cases.push({ name, tl: r.tl, s: (Date.now() - t0) / 1000 }); console.error(name, ((Date.now() - t0) / 1000).toFixed(0) + ' s', r.tl.slice(0, 8).join(' ')); }
console.log(JSON.stringify(out, null, 1));
