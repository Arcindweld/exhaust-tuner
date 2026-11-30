'use strict';
// e20.js (round twenty, item E): the perforated core's integration scheme in the page's solver (perfStep), checked on the measured
// concentric resonator C04 (long: Dickey, Selamet and Novak 1998) against the repository's independent transfer matrix of it
// (validation/muffler-cases/c04_tmm_target.csv, Sullivan and Crocker's perforate: the analytic case) and the measured points, with the
// round-six two-station TL harness (tools/sound/snd6/tl.js, the page's own kernel), at 5, 10 and 20 mm cells, for each scheme:
//   theta  the cells' response implicit with the weight a / (a + 0.25), a = (omega_h dt)^2 (this round's default)
//   trap   the trapezoidal rule at every step (tried this round; unstable on the stiff core: not chosen)
//   (a third try, explicit sub-cycled with each cell's whole hole area followed through the sub-steps, went unstable on the stiff
//   core at 10 and 20 mm too, rms 23 and 41 dB from the target, and was taken out of the page)
//   auto   before this round: explicit while omega_h dt <= 0.5, backward Euler above it (the switch)
//   impl   backward Euler at every step;  expl  explicit at every step
// For each: the worst and rms difference from the transfer matrix over 100-2,900 Hz away from its three narrow peaks (+-50 Hz), and the
// largest hole (omega_h dt) of the run. Also the same run at half the time step's cell (the time-step consistency of each scheme is
// what the Milwaukee-Eight check exercises: tools/sound/r19/h19.js).
//   DX=0.02 SCHEMES=trap,auto,impl,expl node tools/sound/r20/e20.js  -> results/e20_c04_<dx mm>.json
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..', '..', '..');
const T = require(path.join(ROOT, 'tools', 'sound', 'snd6', 'tl.js')), PC = require(path.join(ROOT, 'tools', 'sound', 'snd7', 'perf_cases.js'));
const dx = +(process.env.DX || 0.02), schemes = (process.env.SCHEMES || 'theta,trap,auto,impl,expl').split(','), IMPL = { theta: 'theta', trap: 'trap', auto: 'auto', impl: true, expl: false };
// CASE=c07bare: a stiff core (Kirby's 26.3 % open airway, 3.5 mm holes, 1 mm wall, in its 152.4 mm shell, no packing), where the
// hole's oscillation is not resolved at 20 mm cells; its target the page's own transfer matrix of the same can (MUF1.perforated)
const CASE = process.env.CASE || 'c04', { pageFn } = require('../r17/k17.js'), X = pageFn('web/index.html', ['muf1Factory'], []).muf1Factory();
const c07 = { d: 0.074, T0: 343 * 343 / (1.35 * 287), segs: [{ L: 0.315, d0: 0.074, d1: 0.074 }], perfs: [{ x: 0, L: 0.315, D: 0.1524, d: 0.074, tw: 0.001, dh: 0.0035, por: 0.263, plain0: 0, plain1: 0, graz: 0 }] };
const g07 = X.gasAt(20, { c: 343, rho: 1.2, gamma: 1.35 }), el07 = X.perforated({ d: 0.074, dO: 0.076, D: 0.1524, L: 0.315, sigma: 0.263, dh: 0.0035, t: 0.001 });
const tg = CASE === 'c07bare' ? null : PC.csv('c04_tmm_target.csv').col('TL_long_SC_dB'), f = []; for (let x = 100; x <= 2900; x += 20) f.push(x);
// the hole's own (omega_h dt) at this cell: omega_h^2 = c^2 por pi dO (1 / A_core + 1 / A_annulus) / leq (independent of the cell), dt = 0.8 dx / c
const PM = CASE === 'c07bare' ? c07 : PC.models.c04l, pq = PM.perfs[0], dO = pq.d + 2 * pq.tw, wh = 343 * Math.sqrt(pq.por * Math.PI * dO * (1 / (Math.PI / 4 * pq.d ** 2) + 1 / (Math.PI / 4 * (pq.D ** 2 - dO ** 2))) / (pq.tw + 0.75 * pq.dh));
const meas = JSON.parse(fs.readFileSync(path.join(ROOT, 'validation', 'muffler-cases', 'C04_concentric_tube_resonator_long_and_short.json'), 'utf8')).measured.long_resonator;
const ty = f.map(x => tg ? PC.interp(tg, x) : X.TL(el07(x, g07), g07, 0.074)), peaks = [[1300, 1600], [1850, 2150], [2600, 2850]].map(([a, b]) => { let k = -1; f.forEach((x, i) => { if (x >= a && x <= b && (k < 0 || ty[i] > ty[k])) k = i; }); return f[k]; });
const out = { dx, case: CASE === 'c07bare' ? 'C07 airway bare (stiff core)' : 'C04 long', target: CASE === 'c07bare' ? 'MUF1.perforated of the same can' : 'validation/muffler-cases/c04_tmm_target.csv TL_long_SC_dB', omega_h_dt: +(wh * 0.8 * dx / 343).toFixed(3), rows: [] };
for (const s of schemes) {
  const M = JSON.parse(JSON.stringify(PM)); M.perfs.forEach(p => { p.impl = IMPL[s]; });
  const t0 = Date.now(), r = T.tl(M, f, { dx }), y = r.tl, d = f.map((x, i) => [x, y[i] - ty[i]]).filter(([x]) => !peaks.some(p => Math.abs(x - p) <= 50));
  const w = d.reduce((m, q) => Math.abs(q[1]) > Math.abs(m[1]) ? q : m, [0, 0]), rms = Math.sqrt(d.reduce((a, q) => a + q[1] * q[1], 0) / d.length);
  const lo = d.filter(([x]) => x < 1400), wl = lo.reduce((m, q) => Math.abs(q[1]) > Math.abs(m[1]) ? q : m, [0, 0]);
  const vm = CASE === 'c07bare' ? [] : meas.map(p => { const i = f.reduce((k, x, j) => Math.abs(x - p.f_Hz) < Math.abs(f[k] - p.f_Hz) ? j : k, 0); return { f: p.f_Hz, measured: p.value_dB, model: y[i], tmm: +ty[i].toFixed(1) }; });
  const row = { scheme: s, impl: IMPL[s], secs: (Date.now() - t0) / 1000, worst_vs_tmm: { f: w[0], dB: +w[1].toFixed(2) }, worst_below_1400: { f: wl[0], dB: +wl[1].finite === false ? null : +wl[1].toFixed(2) }, rms_vs_tmm: +rms.toFixed(2),
    finite: y.every(Number.isFinite), at_measured: vm };
  out.rows.push(row); console.log(JSON.stringify({ dx, wdt: out.omega_h_dt, scheme: s, worst: row.worst_vs_tmm, below1400: row.worst_below_1400, rms: row.rms_vs_tmm, secs: row.secs }));
}
fs.writeFileSync(path.join(__dirname, 'results', 'e20_' + CASE + '_' + Math.round(dx * 1000) + 'mm.json'), JSON.stringify(out, null, 1));
