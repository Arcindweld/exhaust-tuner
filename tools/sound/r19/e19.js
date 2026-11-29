// e19.js (round nineteen, item E): the measured V6 (selamet_v6_spec.json) through the page's own sound functions, against the
// measurement (measured_cases.json): the floor between the orders and the order lines at the measured microphone (0.5 m), in the
// measured analysis bin (2.93 Hz, Hann: noise bandwidth 4.39 Hz).
// The run: wsndSpeedRun as the worker runs it (full throttle, the full band on), so the run carries the page's rec.nmf (sndNMOf: the
// in-pipe flow noise of every change of bore, carried by the network). The floor: the page's sndNMFlow (law 'nm') or, for the round
// before, sndFlowPrep (law 'plane') on the one opening this system has (the pipe into the empty can), plus the page's tailpipe jet
// (jetPower with the page's jetNoise spectrum, on the tip's own cycle); the valves' noise is not added (rounds seventeen and eighteen:
// inaudible). The orders: the played source's harmonics (the tip's mass flow, sndSrcOf, on the 4,096-point cycle: wsndAvg's fine
// average), radiated as the page radiates them (a monopole: p = (1 / 4 pi r) d(mdot)/dt), to the solver's limit.
//   PAGE=web/index.html RPM=4500 [DX=0.02] [COND=2] OUT=tools/sound/r19/results/e19_4500.json node tools/sound/r19/e19.js
const fs = require('fs'), path = require('path'); const { kernel, pageFn } = require('../r17/k17.js');
const PAGE = process.env.PAGE || 'web/index.html', WS = kernel(PAGE);
globalThis.SND_L = { src: 'mass', flowLaw: 'nm' };
const F = pageFn(PAGE, ['wsndSpeedRun', 'sndTrustOf', 'sndValveAvg', 'sndPortY', 'sndNetPrep', 'sndSegT', 'sndPipeT', 'sndItemT', 'sndSinkT', 'sndShuntT', 'sndBoxT', 'sndEndR', 'sndNetSolve', 'sndLinOf', 'sndNMK2', 'sndNMOf', 'sndNMFlow', 'sndFlowPrep', 'wsndAvg', 'sndSrcOf', 'jetPower', 'fftIP', 'muf1Factory'],
  ['SND_NET', 'sndMuT', 'sndCmul', 'SND_NM', 'sndNMShare', 'SND_FLOW', 'SND_P', 'MUF1', 'PACK_A1', 'JET_K', 'sndKD']);
for (const k of Object.keys(F)) globalThis[k] = F[k];
const ROOT = path.resolve(__dirname, '..', '..', '..'), H = __dirname;
const D = JSON.parse(fs.readFileSync(path.join(H, 'selamet_v6_spec.json'), 'utf8')), s = D.spec, rpm = +(process.env.RPM || 4500), dx = +(process.env.DX || 0.02);
const cases = JSON.parse(fs.readFileSync(path.join(H, 'measured_cases.json'), 'utf8')).cases, C = cases.find(c => c.id === 'selamet2004_v6'), cond = C.conditions[+(process.env.COND || { 1500: 0, 3000: 1, 4500: 2 }[rpm])];
const t0 = Date.now(), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), o = F.wsndSpeedRun(WS, eng, rpm, { dx, load: 'wot', full: true }, null), y = o.y, rec = y.rec;
const nmf = rec.nmf; if (!nmf || nmf.err) throw new Error('no nmf: ' + (nmf && nmf.err));
const A = F.wsndAvg(rec, 4096), tailP = rec.net.pipes[rec.net.tails[0]], Dt = tailP.D[tailP.D.length - 1];
const W = { nmf, exitMix: [{ g: 1, tau: 0 }], flow: [{ what: 'inlet into the can', Ac: Math.PI / 4 * 0.061 ** 2, S: Math.PI / 4 * 0.166 ** 2, D: 0.166, tr: (0.061 / 0.166) ** 2 }], jet: { u: Array.from(A.outs[0].u.slice(0, 720)), T: Array.from(A.outs[0].T.slice(0, 720)), d: Dt }, exits: 1 };
const r = 0.5, rho0 = 1.2, c0 = 343, enbw = 1.5 * 48000 / 16384, bin = psd => 10 * Math.log10(Math.max(1e-30, psd) * enbw * rho0 * c0 / (4 * Math.PI * r * r) / 4e-10);
const bands = { '0.5-1 kHz': [500, 1000], '1-2 kHz': [1000, 2000], '2-4 kHz': [2000, 4000], '4-8 kHz': [4000, 8000] };
const at = (fl, f) => { if (!fl) return 0; const lf = fl.fs.map(Math.log), x = Math.log(f); if (f < fl.fs[0] || f > fl.fs[fl.fs.length - 1]) return 0; let i = 0; while (i < lf.length - 2 && lf[i + 1] < x) i++; const u = (x - lf[i]) / (lf[i + 1] - lf[i]); return Math.exp(Math.log(fl.psd[i] + 1e-40) * (1 - u) + Math.log(fl.psd[i + 1] + 1e-40) * u); };
// the jet's psd (W/Hz) as the page plays it: power the cycle's mean of jetPower(U), spectrum jetNoise's shape at the cycle's U8 speed
const wj = W.jet.u.map((U, i) => F.jetPower(U, W.jet.T[i], Dt)), Wj = wj.reduce((a, b) => a + b, 0) / 720, U8 = Math.pow(W.jet.u.reduce((a, U) => a + Math.pow(Math.abs(U), 8), 0) / 720, 1 / 8), fp = 0.2 * U8 / Dt, f0 = fp / Math.cbrt(2);
let nj = 0; for (let f = 1; f < 48000; f *= 1.01) { const x = f / f0; nj += x * x / (1 + x * x * x) / f * f * 0.01; }
const jet = f => { const x = f / f0; return Wj * (x * x / (1 + x * x * x) / f) / nj; };
const mean = (fn, lo, hi) => { let s = 0, k = 0; for (let f = lo; f <= hi; f *= Math.pow(2, 1 / 24)) { s += fn(f); k++; } return s / k; };
const nmF = F.sndNMFlow(W); globalThis.SND_L.flowLaw = 'plane'; const plF = F.sndFlowPrep(W);
const out = { case: 'selamet2004_v6', condition: cond, rpm, dx, secs: 0, imep_kPa: +(y.imep / 1000).toFixed(1), tip: { D: Dt, U8: +U8.toFixed(1) }, nmf: { path: nmf.path, sites: nmf.sites.map(q => ({ a: q.a, b: q.b, Ds_mm: +(1000 * q.Ds).toFixed(1), Dl_mm: +(1000 * q.Dl).toFixed(1), U: q.U, expansion: q.exp })), skipped: nmf.skipped }, floor: {}, orders: {} };
for (const [k, [lo, hi]] of Object.entries(bands)) {
  const vNM = mean(f => at(nmF, f), lo, hi), vPL = mean(f => at(plF, f), lo, hi), vJ = mean(jet, lo, hi);
  out.floor[k] = { measured: cond.bands[k].floor, nm: +bin(vNM).toFixed(1), jet: +bin(vJ).toFixed(1), after_nm_plus_jet: +bin(vNM + vJ).toFixed(1), before_plane_plus_jet: +bin(vPL + vJ).toFixed(1) };
  out.floor[k].after_minus_measured = +(out.floor[k].after_nm_plus_jet - cond.bands[k].floor).toFixed(1); out.floor[k].before_minus_measured = +(out.floor[k].before_plane_plus_jet - cond.bands[k].floor).toFixed(1);
}
// the orders: the played cycle's harmonics at 0.5 m, to the solver's limit (c / (8 dx) at the tip's mean temperature)
const cyc = A.fine[0], N = cyc.length, re = Float64Array.from(cyc), im = new Float64Array(N); let mu = 0; for (let i = 0; i < N; i++) mu += re[i] / N; for (let i = 0; i < N; i++) re[i] -= mu; F.fftIP(re, im, false);
const f1 = rpm / 120, Tm = A.outs[0].T.slice(0, 720).reduce((a, b) => a + b, 0) / 720, lim = Math.sqrt(1.35 * 287 * Tm) / (8 * dx);
const Lk = []; for (let k = 1; k < N / 2 && k * f1 <= lim; k++) { const amp = 2 * Math.hypot(re[k], im[k]) / N, w = 2 * Math.PI * k * f1, p = w * amp / (4 * Math.PI * r) / Math.SQRT2; Lk.push([k * f1, 20 * Math.log10(p / 2e-5)]); }
out.orders.loudest = { measured: cond.orders_max_dB, model: +Math.max(...Lk.map(q => q[1])).toFixed(1), at_Hz: Lk.reduce((a, q) => q[1] > a[1] ? q : a)[0] };
for (const [k, [lo, hi]] of Object.entries(bands)) { const sel = Lk.filter(q => q[0] >= lo && q[0] < hi); const mo = cond.bands[k].orders_up_to;
  out.orders[k] = { measured_lines_up_to: mo === undefined ? null : mo, model_max: sel.length && hi <= lim ? +Math.max(...sel.map(q => q[1])).toFixed(1) : null }; if (out.orders[k].model_max !== null && mo) out.orders[k].model_minus_measured = +(out.orders[k].model_max - mo).toFixed(1); }
out.solver_limit_Hz = Math.round(lim); out.secs = (Date.now() - t0) / 1000;
fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
console.log(JSON.stringify({ rpm, secs: out.secs, path: nmf.path, sites: out.nmf.sites.length, skipped: nmf.skipped.length, floor: Object.fromEntries(Object.entries(out.floor).map(([k, v]) => [k, [v.measured, v.after_nm_plus_jet, v.before_plane_plus_jet]])), orders: out.orders }));
