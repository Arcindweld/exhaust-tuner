// pipe-mode Q: a quiet pipe closed at one end (a shut valve) and open at the other, rung by a 100 Pa pulse at the closed
// end; the open face's mass flow over 4 s (TT), its spectrum, each quarter-wave mode's peak frequency and -3 dB width
// (Q = f / width, by interpolation between bins; rectangular window, 4 s: the ring-down decays well inside it). node tools/sound/snd5/pipeq.js [L m] [D mm] [T K] [dx m] [lim]
const L = require('../irregular/lib.js'), WS = L.WS, { fftR } = require('./orders.js');
const Lp = +(process.argv[2] || 2), D = (+(process.argv[3] || 50.8)) / 1000, T0 = +(process.argv[4] || 800), dx = +(process.argv[5] || 0.02), lim = process.argv[6] || 'minmod';
const res = {};
for (const kind of [null, 'unflanged']) {
  const A = Math.PI * D * D / 4, P0 = WS.PATM, gm = WS.GAM, R = WS.RG, rho0 = P0 / (R * T0), c0 = Math.sqrt(gm * P0 / rho0);
  const P = WS.makePipe({ L: Lp, dx, area: () => A, T0, Tw: T0 }), h = P.dx;
  for (let i = 0; i < P.n; i++) { const x = (i + 0.5) * h, pp = 100 * Math.exp(-0.5 * (x / (2 * h)) ** 2), p = P0 + pp, r = rho0 * Math.pow(p / P0, 1 / gm);
    P.q1[i] = r * A; P.q2[i] = 0; P.q3[i] = p / (gm - 1) * A; P.q4[i] = r * A; }
  P.left = WS.wallEnd(-1); P.right = WS.openEnd(+1, P0, 298.15, 1, kind); P.slope = WS.LIMITERS[lim]; P.wallLoss = !!process.env.WL;   // WL=1: opt.wallLoss
  const dt = 0.8 * h / c0, Tt = +(process.env.TT || 4), ns = Math.ceil(Tt / dt), m = new Float64Array(ns);
  for (let s = 0; s < ns; s++) { WS.prim(P); WS.stepPipe(P, dt); m[s] = P.f1[P.n]; }
  // resample to 2^k points over the record
  const N = 1 << 20, y = new Float64Array(N); for (let k = 0; k < N; k++) { const t = k * Tt / N, i = Math.min(ns - 2, Math.floor(t / dt)), w = t / dt - i; y[k] = (m[i] * (1 - w) + m[i + 1] * w); }
  const F = fftR(y), df = N / Tt / N * 1, fs = N / Tt, S = new Float64Array(N / 2); for (let k = 0; k < N / 2; k++) S[k] = F.re[k] ** 2 + F.im[k] ** 2;
  const modes = [];
  for (let n = 1; n <= 12; n++) { const fe = (2 * n - 1) * c0 / (4 * Lp), k0 = Math.round(fe / (fs / N)), w = Math.round(0.3 * c0 / (2 * Lp) / (fs / N)); let kp = k0;
    for (let k = Math.max(1, k0 - w); k <= Math.min(N / 2 - 2, k0 + w); k++) if (S[k] > S[kp]) kp = k;
    const half = S[kp] / 2; let a = kp, b = kp; while (a > 1 && S[a] > half) a--; while (b < N / 2 - 1 && S[b] > half) b++;
    const fa = (a + (half - S[a]) / (S[a + 1] - S[a])) * fs / N, fb = (b - 1 + (S[b - 1] - half) / (S[b - 1] - S[b])) * fs / N, fp = kp * fs / N;
    modes.push({ n, fExpect: Math.round(fe), f: +fp.toFixed(1), Q: +(fp / (fb - fa)).toFixed(1), peakDb: +(10 * Math.log10(S[kp])).toFixed(1) }); }
  const ref = modes[0].peakDb; modes.forEach(q => { q.reDb = +(q.peakDb - ref).toFixed(1); delete q.peakDb; });
  res[kind || 'ideal'] = modes;
}
console.log(JSON.stringify({ Lp, D, T0, dx, lim, res }));
