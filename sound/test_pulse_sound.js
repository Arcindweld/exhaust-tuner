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
// 9. what a real exhaust has and a clean simulation lacks, held to the owner's 2004 Outback recording (docs/SOUND_ROUGHNESS_2026-12-23.md):
//    the rough 2-8 kHz part sits 34-38 dB under the whole at every no-load speed, it pulses with the firings without going silent between
//    them, a cycle repeats closely at 2,000 rpm but not at idle, and a held speed drifts about 1 %
{
  const pow = (x, lo, hi) => { const N = 1 << 17, re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = x[i + 8000] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
    PS.fft(re, im, false); let s = 0; for (let k = Math.ceil(lo * N / sr); k < hi * N / sr; k++) s += re[k] * re[k] + im[k] * im[k]; return s; };
  const p4 = [430, 600, 430, 600].map(L => ({ L: L / 1000, A: A(0.038), c: sos(500), kind: 'pipe' }));
  const tr = [{ L: 0.5, A: A(0.0508), c: sos(420), kind: 'pipe' }, { L: 0.1, A: 2.4 * A(0.0508), c: sos(400), kind: 'cat' }, { L: 2.7, A: A(0.0483), c: sos(300), kind: 'pipe' }, { L: 0.33, A: 0.0219, c: sos(210), kind: 'pack' }, { L: 0.5, A: A(0.0603), c: sos(190), kind: 'pipe' }];
  const q = (rpm, map, o) => PS.render(Object.assign({ sr, seconds: 4, cycle: 720, angles: [0, 360, 180, 540], cylTotal: 4, ccTotal: 2457, bore: 99.5, cr: 10, evo: 48, evc: 12, overlap: 0,
    plan: { mode: 'hold', rpm }, load: 'idle', mapKpa: map, sys: { trunk: tr, split: null, turbo: false, header: { prim: p4, stages: [] } }, micM: 1, space: 'off', seed: 3 }, o || {}));
  const share = r => 10 * Math.log10(pow(r.left, 2000, 8000) / pow(r.left, 40, 16000));
  const idle = q(735, 21.5), hold = q(1980, 24.1), top = q(3550, 27.3), clean = q(735, 21.5, { rough: false });
  for (const [n, r, want] of [['735', idle, -32.2], ['1,980', hold, -32.1], ['3,550', top, -30.0]]) ok(Math.abs(share(r) - want) < 4, 'at ' + n + ' rpm the 2-8 kHz part is ' + share(r).toFixed(1) + ' dB of the whole (recording ' + want + ')');
  ok(share(clean) < share(idle) - 15, 'without the flow roughness it is ' + share(clean).toFixed(1) + ' dB: that was the missing part');
  const v = { L: 1, A: A(0.05), c: sos(300), kind: 'pipe' }, mk = u => { const m = new Float32Array(sr * 2); m.fill(u * 0.6 * v.A); return PS.roughness(m, { s: v, rho: 0.6, D: 0.05 }, sr * 2, sr, 5); };
  const rms = x => Math.sqrt(x.reduce((t, y) => t + y * y, 0) / x.length), ex = Math.log2(rms(mk(40)) / rms(mk(20)));
  ok(Math.abs(ex - PS.K.ROUGH_EXP) < 0.02, 'twice the gas speed: the roughness rises by a power of ' + ex.toFixed(2));
  const d = [3, 4, 5, 6, 7, 8].map(seed => q(1980, 24.1, { seed, seconds: 20, rough: false, sr: 11025 }).driftPct), dm = d.reduce((a, b) => a + b) / d.length;
  ok(dm > 0.6 && dm < 1.4, 'a held speed drifts ' + dm.toFixed(2) + ' % (recording 1.1-1.4)');
}
// 10. a strong rarefaction never drives the port below vacuum: that made the flow NaN and the pipe silent for the rest of the render
{
  const prim = [800, 820, 810, 790].map(L => ({ L: L / 1000, A: A(0.0445), c: sos(500), kind: 'pipe' }));
  const tr = [{ L: 0.15, A: A(0.076), c: sos(440), kind: 'pipe' }, { L: 1.5, A: A(0.0635), c: sos(350), kind: 'pipe' }, { L: 0.48, A: 7.4 * A(0.0635), c: sos(300), kind: 'pack' }, { L: 1.3, A: A(0.0635), c: sos(240), kind: 'pipe' }];
  for (const load of ['overrun', 'part', 'wot']) for (const rpm of [3000, 4500, 5800]) {
    const r = PS.render({ sr, seconds: 1.5, cycle: 720, angles: [0, 270, 450, 540], cylTotal: 8, ccTotal: 5733, bore: 101.6, cr: 9.5, evo: 52, evc: 20, overlap: 12, plan: { mode: 'hold', rpm }, load, sys: { trunk: tr, split: null, turbo: false, header: { prim, stages: [] } }, micM: 1, space: 'off', seed: 7, rough: false });
    const rms = (a, b) => { let t = 0; for (let i = a * sr | 0; i < (b * sr | 0); i++) t += r.left[i] ** 2; return Math.sqrt(t / ((b - a) * sr)); };
    const drop = 20 * Math.log10(rms(1, 1.4) / rms(0.1, 0.4));
    ok(r.left.every(Number.isFinite) && drop > -12, 'V8 bank, ' + load + ' at ' + rpm + ' rpm still sounds after a second: ' + drop.toFixed(1) + ' dB');
  }
}
// 11. a cross-plane V8 on true duals: both pipes together fire evenly every 90° (order 4 leads), one bank alone lopes (orders 0.5-3.5)
{
  const tr = [{ L: 1.8, A: A(0.0635), c: sos(500), kind: 'pipe' }, { L: 1.3, A: A(0.0635), c: sos(350), kind: 'pipe' }];
  const q = o => PS.render(Object.assign({ sr, seconds: 2, cycle: 720, angles: [0, 270, 450, 540], cylTotal: 8, ccTotal: 5733, bore: 101.6, cr: 9.5, evo: 52, evc: 20, overlap: 0, plan: { mode: 'hold', rpm: 3000 }, load: 'wot', sys: { trunk: tr, split: null, turbo: false, header: null }, micM: 1, space: 'off', seed: 7, rough: false }, o));
  const one = q({}), two = q({ other: { angles: [90, 180, 360, 630] } });
  const f1 = 50, m = r => { const x = new Float64Array(r.left.length); for (let i = 0; i < x.length; i++) x[i] = r.left[i] + r.right[i]; return x; };
  const od = (r, o) => bandDb(m(r), (o - 0.1) * f1, (o + 0.1) * f1), low = r => Math.max(...[1.5, 2.5, 3.5].map(o => od(r, o))) - od(r, 4);
  ok(two.stereo && Math.abs(two.events - 2 * one.events) <= 2, 'both banks play: ' + two.events + ' firings against ' + one.events);
  ok(low(two) < low(one) - 6, 'the half orders fall against order 4 when both banks are heard: ' + low(two).toFixed(1) + ' against ' + low(one).toFixed(1) + ' dB');
}
// 12. a test run: the speed follows the throttle, the pull is the loudest part, a lift never cracks, and a chambered system stays sane
{
  const pl = PS.drivePlan(750, 6000), top = Math.max(...pl.rpm);
  ok(pl.seconds > 12 && pl.seconds < 22 && top > 5800 && Math.abs(pl.rpm[pl.rpm.length - 1] - 750) < 40, 'test run: ' + pl.seconds.toFixed(1) + ' s, up to ' + top.toFixed(0) + ' rpm and back to idle');
  const p = [0.97, 0.97, 0.97, 0.97].map(L => ({ L, A: A(0.0411), c: sos(500), kind: 'pipe' }));
  const tr = [{ L: 0.12, A: A(0.078), c: sos(290), kind: 'pipe' }, { L: 0.33, A: A(0.088), c: sos(270), kind: 'pipe' }, { L: 0.17, A: A(0.0602), c: sos(248), kind: 'pipe' }, { L: 0.141, A: A(0.179), c: sos(236), kind: 'box' }, { L: 0.049, A: A(0.0602), c: sos(228), kind: 'pipe' }, { L: 0.141, A: A(0.179), c: sos(219), kind: 'box' }, { L: 0.67, A: A(0.0602), c: sos(183), kind: 'pipe' }];
  const r = PS.render({ sr, seconds: 4, cycle: 720, angles: [0, 270, 450, 540], cylTotal: 8, ccTotal: 5735, bore: 103, cr: 11, evo: 60, evc: 20, overlap: 0, plan: { mode: 'drive', idle: 750, red: 6000 }, load: 'wot', sys: { trunk: tr, split: null, turbo: false, header: { prim: p, stages: [] } }, micM: 1, space: 'off', seed: 7 });
  const lev = (a, b) => { let t = 0, n = 0; for (let i = a * sr | 0; i < (b * sr | 0); i++, n++) t += r.left[i] ** 2; return 20 * Math.log10(Math.sqrt(t / n) / 2e-5); };
  const at = f => pl.rpm.findIndex((n, i) => f(n, i, pl.th[i])) * pl.dt, i0 = at((n, i, th) => i > 600 && th > 0.9), lift = at((n, i, th) => i * pl.dt > i0 + 2 && th < -0.9);
  const idle = lev(0.5, 2), pull = lev(i0 + 1, lift - 0.3), cut = lev(lift + 1.2, lift + 2.2);
  ok(Math.abs(r.left.length / sr - pl.seconds) < 0.1 && r.left.every(Number.isFinite), 'the run is as long as its plan');
  ok(pull > idle + 8 && pull < idle + 28 && cut < pull - 1, 'idle ' + idle.toFixed(0) + ', pull ' + pull.toFixed(0) + ', lifted ' + cut.toFixed(0) + ' dB');
  ok(r.lpk - pull < 24, 'no pulse stands more than 24 dB over the pull: ' + (r.lpk - pull).toFixed(1) + ' dB (39 without the losses at the changes of bore)');
}
// 13. the two banks of a cross-plane V8 joined by an X or an H: all eight cylinders in one system, and in one ear the uneven orders of a
//     single bank fall as the joint shares every pulse between both tips; the X shares more than the H
{
  const P = L => ({ L, A: A(0.0411), c: sos(500), kind: 'pipe' }), T = (L, t, d) => ({ L, A: A(d || 0.0602), c: sos(t), kind: 'pipe' });
  const ang = [0, 270, 450, 540, 90, 180, 360, 630], pre = [T(0.6, 420)], post = [T(1.4, 300)];
  const base = { sr, seconds: 1.6, cycle: 720, cylTotal: 8, ccTotal: 5733, bore: 101.6, cr: 9.5, evo: 52, evc: 20, overlap: 0, plan: { mode: 'hold', rpm: 3000 }, load: 'wot', micM: 1, space: 'off', seed: 7, rough: false, wander: false };
  const run = type => PS.render(Object.assign({}, base, type ? { angles: ang, sys: { trunk: pre.concat(post), split: null, turbo: false, header: { prim: ang.map(() => P(0.9)), stages: [] }, xo: { type, tube: T(0.25, 380, 0.05), groups: [[0, 1, 2, 3], [4, 5, 6, 7]], pre: [pre, pre], post: [post, post] } } }
    : { angles: ang.slice(0, 4), sys: { trunk: pre.concat(post), split: null, turbo: false, header: { prim: [1, 2, 3, 4].map(() => P(0.9)), stages: [] } } }));
  // what leaves one tip: the left channel less the far tip's share (left = a + 0.6 b, right = 0.6 a + b)
  const near = r => { const x = new Float64Array(r.left.length); for (let i = 0; i < x.length; i++) x[i] = (r.left[i] - 0.6 * r.right[i]) / 0.64; return x; };
  const un = r => { const x = r.stereo ? near(r) : r.left, od = o => bandDb(x, (o - 0.1) * 50, (o + 0.1) * 50); return Math.max(...[1.5, 2.5, 3.5].map(od)) - od(4); };
  const d = run(null), h = run('h'), x = run('x');
  ok(x.stereo && h.stereo && Math.abs(x.events - 2 * d.events) <= 3 && [x, h].every(r => r.left.every(Number.isFinite)), 'X and H run all eight cylinders: ' + x.events + ' firings, one bank ' + d.events);
  ok(un(x) < un(h) - 1 && un(h) < un(d) - 1, 'uneven orders against order 4 at one tip: duals ' + un(d).toFixed(1) + ', H ' + un(h).toFixed(1) + ', X ' + un(x).toFixed(1) + ' dB');
}
// 14. pipes that join as a tree: the same header as pairs or as a tree sounds the same to the last bit; one level more still runs, and
//     puts out the same mean flow
{
  const P = L => ({ L, A: A(0.0411), c: sos(500), kind: 'pipe' }), S = L => [{ L, A: A(0.0475), c: sos(450), kind: 'pipe' }], tr = [{ L: 1.8, A: A(0.0602), c: sos(350), kind: 'pipe' }];
  const go = h => PS.render({ sr, seconds: 0.8, cycle: 720, angles: [0, 540, 180, 360], cylTotal: 4, ccTotal: 1998, bore: 86, cr: 11, evo: 50, evc: 10, overlap: 0, plan: { mode: 'hold', rpm: 4000 }, load: 'wot', micM: 1, space: 'off', seed: 7, rough: false, wander: false, sys: { trunk: tr, split: null, turbo: false, header: h } });
  const prim = [0.45, 0.5, 0.48, 0.47].map(P), a = go({ prim, stages: [{ groups: [[0, 3], [1, 2]], secs: [S(0.4), S(0.5)] }] }), b = go({ prim, tree: { in: [{ in: [0, 3], secs: S(0.4) }, { in: [1, 2], secs: S(0.5) }] } });
  let d = 0, m = 0; a.left.forEach((v, i) => { d = Math.max(d, Math.abs(v - b.left[i])); m = Math.max(m, Math.abs(v)); }); ok(d <= 1e-9 * m, 'a 4-2-1 as pairs and as a tree: the same sound (' + (d / m).toExponential(1) + ')');
  const c = go({ prim, tree: { in: [{ in: [{ in: [0, 3], secs: S(0.4) }, 1], secs: S(0.3) }, 2] } }); ok(c.left.every(Number.isFinite) && c.events === a.events && Math.abs(c.lpk - a.lpk) < 8, 'one merge after another runs: ' + c.lpk.toFixed(0) + ' against ' + a.lpk.toFixed(0) + ' dB peak');
}
console.log(fails ? 'FAILS: ' + fails : 'all passed');
process.exit(fails ? 1 : 0);
