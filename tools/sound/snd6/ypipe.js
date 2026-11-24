// ypipe.js (round six, item 3) - the measured Y-pipe equalising case (Selamet, Kothamasu, Jones and Lim, JSV 275 (2004);
// validation/gaspath/junction_y_pipe_equalizer_selamet2004.json) through the page's wave solver: an even-firing 4.3 L V6
// (bore 101.6, stroke 88.39 mm, CR 9.21, firing 1-6-5-4-3-2; odd cylinders on one bank), each bank's three 38 mm runners
// into its own collector line (57 mm, a catalyst as its length of 59.6 mm pipe: the paper gives its length only), both
// meeting at a Y (the solver's opt.merge), then the 61 mm pipe, a muffler (635 mm long; its inside is not published:
// a plain 150 mm chamber, ASSUMED), the 66 mm x 1,676 mm tailpipe. Baseline: the right bank 539.8 mm shorter; equalised:
// the right bank 19 mm longer. Measured at the tailpipe (0.5 m, 45 deg) at WOT: the half orders 1.5, 4.5, 7.5 drop 5-20 dB
// with the equaliser, the firing order (3) unchanged. Reported here: the model's tip order levels (1 m, its monopole) and
// the baseline-minus-equalised differences against the measured ones.
//   node tools/sound/snd6/ypipe.js [--dx 0.02] [--rpm 2000,3000,4000] [--xlen 0]   (xlen: not used here)
const L = require('../irregular/lib.js'), WS = L.WS, fs = require('fs'), path = require('path');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const DX = +opt('--dx', 0.02), RPMS = opt('--rpm', '2000,3000,4000').split(',').map(Number), MODE = opt('--end', 'r5');
const base = JSON.parse(fs.readFileSync(path.join(__dirname, 'v6_base_spec.json'), 'utf8'));   // the page's default spec, written by ypipe_spec.js
function spec(dR) {
  const s = JSON.parse(JSON.stringify(base));
  Object.assign(s.e, { bore: 0.1016, stroke: 0.08839, cr: 9.21 });
  s.exhaust.segs = [{ L: 0.30, d0: 0.038, d1: 0.038, primary: true }];   // runner to the bank's collector (table ducts a-j, 38 mm; their order is in a drawing only: 0.30 m ASSUMED)
  const bank = extra => [{ L: 0.305, d0: 0.057, d1: 0.057 }, { L: 0.292, d0: 0.0596, d1: 0.0596 }, { L: 0.94 + extra, d0: 0.0596, d1: 0.0596 }];
  const left = bank(0), right = bank(dR), len = c => c.reduce((a, g) => a + g.L, 0);
  s.opt = Object.assign({}, s.opt, { phases: [0, 600, 480, 360, 240, 120],   // cylinder i+1: 1 at 0, 6 at 120, 5 at 240, 4 at 360, 3 at 480, 2 at 600 deg
    collectors: [{ cyls: [0, 2, 4], segs: left.concat([{ L: 0.02, d0: 0.0596, d1: 0.0596 }]), Tw: 650 }, { cyls: [1, 3, 5], segs: right.concat([{ L: 0.02, d0: 0.0596, d1: 0.0596 }]), Tw: 650 }],
    merge: { pos: [len(left), len(right)], segs: [{ L: 0.1016, d0: 0.061, d1: 0.061 }, { L: 1.206, d0: 0.061, d1: 0.061 }, { L: 0.635, d0: 0.15, d1: 0.15 }, { L: 1.676, d0: 0.066, d1: 0.066 }], Tw: 600 } });
  delete s.opt.collector;
  if (MODE === 'r5') Object.assign(s.opt, { endRad: 'unflanged', wallLoss: true, limiter: 'mc' });
  return s;
}
function orders(rec, rpm) { const W = { angle: rec.angle, outs: rec.outs }; const A = L.wsndAvg ? L.wsndAvg(W, 720) : null; return A; }
const grabFn = n => new Function('return ' + L.grab(n))();
const wsndAvg = grabFn('wsndAvg'), wamInsOrders = grabFn('wamInsOrders');
global.SND_L = { src: 'mass' }; global.sndSrcOf = o => o.mdot;
const out = { dx: DX, mode: MODE, rows: [] };
for (const [key, dR] of [['baseline', -0.5398], ['equalised', 0.019]]) {
  const s = spec(dR), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); let st = null;
  for (const rpm of RPMS) { const t0 = Date.now(), o = L.wsndSpeedRun(WS, eng, rpm, { dx: DX, load: 'wot' }, st); st = o.y.state;
    const A = wsndAvg(o.y.rec, 0), b = A.outs[0], O = wamInsOrders(b, 24, null, rpm);
    out.rows.push({ key, rpm, ve: +o.y.ve.toFixed(3), spl: O.spl1.map(v => +v.toFixed(1)), s: (Date.now() - t0) / 1000 });
    console.error(key, rpm, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); } }
const C = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'validation', 'gaspath', 'junction_y_pipe_equalizer_selamet2004.json'), 'utf8')).measured_tailpipe_0p5m_WOT;
out.compare = RPMS.map(rpm => { const B = out.rows.find(r => r.key === 'baseline' && r.rpm === rpm), E = out.rows.find(r => r.key === 'equalised' && r.rpm === rpm), at = (r, o) => r.spl[2 * o - 1];
  const m = o => { const row = (C['order_' + String(o).replace('.', '_')] || []).find(z => z.rpm === rpm); return row ? +(row.baseline_dB - row.equalized_dB).toFixed(1) : null; };
  return { rpm, d15: +(at(B, 1.5) - at(E, 1.5)).toFixed(1), d45: +(at(B, 4.5) - at(E, 4.5)).toFixed(1), d75: +(at(B, 7.5) - at(E, 7.5)).toFixed(1), d3: +(at(B, 3) - at(E, 3)).toFixed(1),
    meas15: m(1.5), meas45: m(4.5), meas75: m(7.5), half_re_firing_base: +(Math.max(at(B, 1.5), at(B, 4.5)) - at(B, 3)).toFixed(1), half_re_firing_eq: +(Math.max(at(E, 1.5), at(E, 4.5)) - at(E, 3)).toFixed(1) }; });
console.log(JSON.stringify(out, null, 1));
