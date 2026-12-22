// Tests for sound/pulse_sound.js: directions and relationships the physics must keep. Run: node sound/test_pulse_sound.js
const PS = require('./pulse_sound.js')();
let fails = 0;
const ok = (cond, msg) => { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) fails++; };
const sos = t => 20.05 * Math.sqrt(t + 273.15), A = d => Math.PI / 4 * d * d, sr = 44100;

function spectrum(x) {
  let N = 1; while (N < Math.max(x.length, 65536)) N <<= 1;
  const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < x.length; i++) re[i] = x[i];
  PS.fft(re, im, false); return { N, p: i => re[i] * re[i] + im[i] * im[i] };
}
function peaks(h, fmax) { const s = spectrum(h), df = sr / s.N, out = [];
  for (let i = 2; i * df < fmax; i++) { const a = s.p(i - 1), b = s.p(i), c = s.p(i + 1); if (b > a && b > c) out.push(i * df); } return out; }
function bandDb(x, f0, f1) { const s = spectrum(x); let e = 0; for (let i = Math.ceil(f0 * s.N / sr); i <= f1 * s.N / sr; i++) e += s.p(i); return 10 * Math.log10(e + 1e-30); }

// 1. a single closed-open pipe rings at its quarter-wave modes (the page's pipe-mode formula, with the same end correction)
{
  const c = sos(600), d = 0.0635, L = 2.5, ir = PS.impulseResponse({ trunk: [{ L, A: A(d), c, kind: 'pipe' }], mdot: 0 }, sr);
  const Le = L + PS.K.END_CORR * d / 2, pk = peaks(ir.tips[0], 600);
  [3, 5, 7].forEach((k, i) => { const f = k * c / (4 * Le), got = pk.find(x => Math.abs(x - f) < 0.1 * f);
    ok(got && Math.abs(got - f) / f < 0.01, 'pipe mode ' + k + 'c/4L: ' + f.toFixed(1) + ' Hz, response peak ' + (got ? got.toFixed(1) : 'none')); });
}
// 2. the scattering at area steps: an expansion chamber's transmission loss against the classic plane-wave formula
//    TL = 10 log10(1 + ¼ (m − 1/m)² sin² kL) (Munjal, Acoustics of Ducts and Mufflers, eq. for a simple expansion chamber).
//    Long inlet and outlet pipes keep the end reflections out of a window around the first arrival at the tip.
{
  const c = sos(450), d = 0.0635, Lc = 0.4, m = 6, f = c / (4 * Lc), Lp = 20;
  const pipe = [{ L: Lp, A: A(d), c, kind: 'pipe' }, { L: Lc, A: A(d), c, kind: 'pipe' }, { L: Lp, A: A(d), c, kind: 'pipe' }];
  const box = pipe.map((s, i) => i === 1 ? Object.assign({}, s, { A: A(d) * m, kind: 'box' }) : s);
  const t0 = Math.round((2 * Lp + Lc) / c * sr) - 200, win = Math.round(0.03 * sr);
  const cut = h => h.slice(t0, t0 + win);
  const a = cut(PS.impulseResponse({ trunk: pipe, mdot: 0 }, sr).tips[0]), b = cut(PS.impulseResponse({ trunk: box, mdot: 0 }, sr).tips[0]);
  const tl = fq => bandDb(a, fq * 0.97, fq * 1.03) - bandDb(b, fq * 0.97, fq * 1.03);
  const want = fq => 10 * Math.log10(1 + 0.25 * (m - 1 / m) ** 2 * Math.sin(2 * Math.PI * fq / c * Lc) ** 2);
  [f, 0.5 * f, 2 * f].forEach(fq => ok(Math.abs(tl(fq) - want(fq)) < 1.5, '6:1 chamber, 0.4 m: transmission loss at ' + fq.toFixed(0) + ' Hz ' + tl(fq).toFixed(1) + ' dB, formula ' + want(fq).toFixed(1)));
}
// 3. the cylinder at exhaust valve opening
{
  const w = PS.evoState({ vd: 0.5e-3, cr: 10, evo: 60, mapKpa: 101.325, fuel: true, lambda: 0.88 });
  ok(w.pevo > 350 && w.pevo < 600, 'wide-open 10:1 engine opens its exhaust valve at ' + (w.pevo / 100).toFixed(2) + ' bar (3.5–6 × manifold pressure)');
  ok(w.T > 1100 && w.T < 1800, 'and ' + w.T.toFixed(0) + ' K');
  const m = PS.evoState({ vd: 0.5e-3, cr: 10, evo: 60, mapKpa: 25, fuel: false });
  ok(m.pevo < 60, 'a motored cylinder on a closed throttle opens below the port: ' + m.pevo.toFixed(0) + ' kPa');
  const b = PS.evoState({ vd: 0.5e-3, cr: 9, evo: 60, mapKpa: 201, fuel: true, lambda: 0.8 });
  ok(b.pevo > 1.7 * w.pevo, 'a bar of boost roughly doubles it: ' + (b.pevo / 100).toFixed(2) + ' bar');
}
// a cross-plane V8 bank into a 2.5 in system with a packed muffler
const trunk = [{ L: 0.8, A: A(0.042), c: sos(700), kind: 'pipe' }, { L: 0.5, A: A(0.0635), c: sos(600), kind: 'pipe' },
  { L: 0.35, A: A(0.0635) * 4.5, c: sos(500), kind: 'pack' }, { L: 1.0, A: A(0.0635), c: sos(450), kind: 'pipe' }];
const base = { sr, seconds: 2, cycle: 720, angles: [0, 90, 270, 450], cylTotal: 8, ccTotal: 6200, bore: 103, cr: 10.7, evo: 60, evc: 10,
  overlap: 0, plan: { mode: 'hold', rpm: 4000 }, load: 'wot', sys: { trunk, split: null, turbo: false }, micM: 1, space: 'off', seed: 1 };
const run = o => PS.render(Object.assign({}, base, o));
// 4. load and speed
{
  const w = run({}), p = run({ load: 'part' }), i = run({ load: 'idle' }), o = run({ load: 'overrun' });
  ok(w.leq > p.leq && p.leq > i.leq, 'at 4000 rpm: wide open ' + w.leq.toFixed(1) + ' > part ' + p.leq.toFixed(1) + ' > idle-pressure ' + i.leq.toFixed(1) + ' dB');
  ok(o.leq < w.leq - 2, 'the overrun (fuel cut) is quieter than wide open: ' + o.leq.toFixed(1) + ' dB');
  const lo = run({ plan: { mode: 'hold', rpm: 800 } });
  ok(w.leq > lo.leq + 6, 'wide open at 4000 rpm is louder than at 800: ' + w.leq.toFixed(1) + ' vs ' + lo.leq.toFixed(1));
  ok([w, p, i, o].every(r => r.left.every(Number.isFinite)), 'every sample is finite');
  ok(w.events === 2 * 4000 / 120 * 4 || Math.abs(w.events - 2 * 4000 / 120 * 4) <= 4, 'event count ' + w.events + ' (4 cylinders × 33.3 cycles/s × 2 s)');
}
// 5. parts that should make it quieter
{
  const w = run({});
  const pipeOnly = run({ sys: { trunk: trunk.map(s => s.kind === 'pack' ? Object.assign({}, s, { A: A(0.0635), kind: 'pipe' }) : s) } });
  const hi = r => bandDb(r.left, 1000, 4000);
  ok(hi(pipeOnly) > hi(w) + 5, 'a packed muffler takes the top end off: 1–4 kHz ' + (hi(pipeOnly) - hi(w)).toFixed(1) + ' dB lower than a straight pipe');
  ok(pipeOnly.leq > w.leq, 'and the straight pipe is louder overall: ' + pipeOnly.leq.toFixed(1) + ' vs ' + w.leq.toFixed(1));
  const withCat = run({ sys: { trunk: [trunk[0], { L: 0.3, A: A(0.0635) * 2.4, c: sos(650), kind: 'cat' }].concat(trunk.slice(1)) } });
  ok(withCat.leq < w.leq - 1, 'adding a converter is quieter: ' + withCat.leq.toFixed(1));
  const turbo = run({ sys: { trunk, turbo: true } });
  ok(turbo.leq < w.leq - 3, 'a turbine ahead of the pipe is quieter: ' + turbo.leq.toFixed(1));
}
// 6. the rhythm comes from the firing angles: a cross-plane bank carries half orders, a flat-plane bank does not
{
  const rpm = 3000, f1 = rpm / 60;
  const xp = run({ plan: { mode: 'hold', rpm }, seconds: 3 }), fp = run({ plan: { mode: 'hold', rpm }, seconds: 3, angles: [0, 180, 360, 540] });
  const half = r => bandDb(r.left, 0.45 * f1, 0.55 * f1) - bandDb(r.left, 1.9 * f1, 2.1 * f1);
  ok(half(xp) > half(fp) + 10, 'cross-plane bank half-order vs 2nd order ' + half(xp).toFixed(1) + ' dB; flat-plane ' + half(fp).toFixed(1) + ' dB');
}
// 6b. a flat-4 firing every 180°: equal-length primaries carry little half-order sound, unequal-length ones (Subaru 4-2-1) a lot,
//     at no load (2000 rpm, 23 kPa manifold) where the valves feel the waves coming back up the primaries
{
  const rpm = 2000, f1 = rpm / 60, pipe = [{ L: 0.5, A: A(0.0508), c: sos(450), kind: 'pipe' }, { L: 2.5, A: A(0.0508), c: sos(350), kind: 'pipe' }];
  const hdr = (Ls, Ss) => ({ prim: Ls.map(L => ({ L, A: A(0.038), c: sos(550), kind: 'pipe' })), stages: [{ groups: [[0, 2], [1, 3]], secs: Ss.map(L => [{ L, A: A(0.045), c: sos(500) }]) }] });
  const q = h => run({ plan: { mode: 'hold', rpm }, seconds: 3, angles: [0, 360, 180, 540], cylTotal: 4, ccTotal: 2457, bore: 99.5, cr: 10, evo: 48, evc: 12,
    load: 'idle', mapKpa: 23, sys: { trunk: pipe, header: h }, seed: 3 });
  const half = r => Math.max(...[2.5, 3.5].map(o => bandDb(r.left, (o - 0.06) * f1, (o + 0.06) * f1))) - bandDb(r.left, 1.94 * f1, 2.06 * f1);
  const el = q(hdr([0.5, 0.5, 0.5, 0.5], [0.45, 0.45])), uel = q(hdr([0.43, 0.6, 0.43, 0.6], [0.29, 0.59]));
  ok(half(uel) > half(el) + 8, 'flat-4 at no load: unequal-length 4-2-1 strongest of orders 2.5/3.5 ' + half(uel).toFixed(1) + ' dB re order 2; equal-length ' + half(el).toFixed(1) + ' dB');
}
// 7. dual tips come out in stereo; renders repeat with the same seed; a sweep retunes its response
{
  const split = { a: [{ L: 1.2, A: A(0.0635), c: sos(450), kind: 'pipe' }], b: [{ L: 1.4, A: A(0.0635), c: sos(450), kind: 'pipe' }] };
  const d = run({ sys: { trunk: trunk.slice(0, 3), split } });
  let diff = 0; for (let i = 0; i < d.left.length; i++) diff += Math.abs(d.left[i] - d.right[i]);
  ok(d.stereo && diff > 0 && d.left.every(Number.isFinite), 'a split into two tips renders in stereo');
  const a = run({}), b = run({}); let same = true; for (let i = 0; i < a.left.length; i += 97) if (a.left[i] !== b.left[i]) { same = false; break; }
  ok(same, 'same seed, same sound');
  const s = run({ plan: { mode: 'sweep', from: 1500, to: 6000 }, seconds: 3 });
  ok(s.irCount > 3, 'a 1500→6000 sweep recomputed the pipe response ' + s.irCount + ' times as the flow rose');
}
// 8. the space and the WAV
{
  const dry = run({ load: 'idle', plan: { mode: 'hold', rpm: 800 } }), wet = run({ load: 'idle', plan: { mode: 'hold', rpm: 800 }, space: 'shop' });
  ok(Math.abs(wet.leq - dry.leq) < 3, 'the shop adds a tail without changing the level much: ' + (wet.leq - dry.leq).toFixed(1) + ' dB');
  const w = PS.wav(dry, 100), dv = new DataView(w.buf);
  ok(String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) === 'RIFF' && dv.getUint32(24, true) === sr && w.buf.byteLength === 44 + dry.left.length * 4,
    'WAV: RIFF header, 44.1 kHz, 16-bit stereo');
}
console.log(fails ? 'FAILS: ' + fails : 'all passed');
process.exit(fails ? 1 : 0);
