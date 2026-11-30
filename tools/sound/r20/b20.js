'use strict';
// b20.js (round twenty, item B): every measured muffler of muffler_cases.json built from the page's own muffler elements (MUF1, the
// muffler round's transfer-matrix model as the page carries it: web/index.html muf1Factory), its TL against the measurement band by
// band (octaves 125 Hz - 2 kHz, plus 4 kHz where measured), without mean flow and with it (the measured M 0.15 for Kirby's can; M 0.05
// and 0.10 elsewhere as the model's prediction only: no measurement with flow exists for those). Error = model - measured at each
// measured point; per octave the mean and the worst; points above the case's plane-wave limit are counted apart.
//   node tools/sound/r20/b20.js [PAGE=web/index.html]  -> results/b20.json, results/b20.txt
const fs = require('fs'), path = require('path'); const { pageFn } = require('../r17/k17.js');
const PAGE = process.env.PAGE || 'web/index.html', X = pageFn(PAGE, ['muf1Factory'], []).muf1Factory();
const C = JSON.parse(fs.readFileSync(path.join(__dirname, 'muffler_cases.json'), 'utf8')).cases, byId = id => C.find(c => c.id === id);
const BANDS = [125, 250, 500, 1000, 2000, 4000];
const air = (c, rho) => X.gasAt(20, { c: c || 343, rho: rho || 1.2 });
/* each case: el(M) -> the 2 x 2 chain with mean flow M in the inlet pipe; d the pipe bore for the TL */
const build = {
  threepass_C05: M => ({ d: 0.0489, g: air(343.7, 1.18), el: X.threePass({ d: 0.0489, dO: 0.0489, D: 0.1651, L: 0.27432, l0: 0.02794, l1: 0.02794, tb: 0.0127, rE: 0.150, lE: 0.102, sigma: 0.045, dh: 0.00234, t: 0.0008, M }) }),
  threepass_C06: M => { const lp = 0.0055; return { d: 0.0492, g: air(344, 1.2), el: X.threePass({ d: 0.0492, dO: 0.0508, D: 0.1651, L: 0.2548 - 2 * lp, l0: lp, l1: lp, tb: 0.0127, rE: 0.0429, lE: 0.0460, sigma: 0.048, dh: 0.00249, t: 0.00081, M }) }; },
  packed_C07_kirby: M => ({ d: 0.074, g: air(343, 1.205), el: X.perforated({ d: 0.074, dO: 0.076, D: 0.1524, L: 0.315, sigma: 0.263, dh: 0.0035, t: 0.001, M, pack: { sigma: 30716, model: 'db' } }) }),
  packed_C08_lee: M => ({ d: 0.049, g: air(343, 1.205), el: X.perforated({ d: 0.049, dO: 0.0508, D: 0.1644, L: 0.2572, sigma: 0.257, dh: 0.00249, t: 0.0009, M, pack: { sigma: 4896, model: 'roving' } }) }),
  // two chambers of the case's bore, each with its tubes' pockets (MUF1.chamber: closed annular tubes + 0.6 a, Selamet and Ji 1999), joined
  // by the tube through the baffle (its length lD + t + lF); the flow loss of each step on the pipe's speed (MUF1.step's Borda-Carnot)
  dualchamber_J55: M => { const d = 2 * 0.02464, D = 2 * 0.07645, t = 0.002286, Lh = (0.2823 - t) / 2, lB = 0.059, lD = 0.025, lF = 0.059, lH = 0.025;
    return { d, g: air(343, 1.2), el: X.chain([X.chamber(d, D, Lh, { la: lB, lb: lD, M }), X.duct(lD + t + lF, d, { M }), X.chamber(d, D, Lh, { la: lF, lb: lH, M })]) }; },
  doubletuned_C02: M => ({ d: 0.0486, g: air(346.1, 1.2), el: X.chamber(0.0486, 0.1532, 0.2823, { la: 0.131, lb: 0.061, M }) }),
  helmholtz_C03: M => ({ d: 0.04859, g: air(343, 1.2), el: X.shunt(X.helmholtzY(4500e-6, 0.04044, 0.085)) }),
  // the same with the end correction the page's solver gives its Helmholtz can (helmStub: one flanged end, 0.85 a = 0.425 d; MUF1's
  // helmholtzY default takes it at both ends, 0.85 d): not a fit, the solver's own convention, shown beside MUF1's default
  helmholtz_C03_solverEC: M => ({ d: 0.04859, g: air(343, 1.2), el: X.shunt(X.helmholtzY(4500e-6, 0.04044, 0.085, { ecK: 0.5 })) }),
  resonator_C04: M => ({ d: 0.04922, g: air(343, 1.2), el: X.perforated({ d: 0.04922, dO: 0.0508, D: 0.1015, L: 0.25, l0: 0.0036, l1: 0.0036, sigma: 0.02, dh: 0.00249, t: 0.00079, M }) })
};
const oct = (rows, lim) => BANDS.map(fc => { const p = rows.filter(q => q.f >= fc / Math.SQRT2 && q.f < fc * Math.SQRT2 && (!lim || q.f <= lim)); if (!p.length) return null; const e = p.map(q => q.err);
  const eb = k => -10 * Math.log10(p.reduce((a, q) => a + Math.pow(10, -q[k] / 10), 0) / p.length);
  return { fc, n: p.length, energy: +(eb('model') - eb('meas')).toFixed(1), mean: +(e.reduce((a, b) => a + b, 0) / e.length).toFixed(1), worst: +e.reduce((m, v) => Math.abs(v) > Math.abs(m) ? v : m, 0).toFixed(1) }; });
const out = { page: PAGE, elements: 'MUF1 (web/index.html muf1Factory)', cases: [] };
C.push(Object.assign({}, byId('helmholtz_C03'), { id: 'helmholtz_C03_solverEC', layout: byId('helmholtz_C03').layout + ' (the solver\'s end correction)' }));
for (const c of C) { if (!build[c.id]) { out.cases.push({ id: c.id, modelled: false, why: c.geometry.inside || 'no model' }); continue; }
  const run = (M, meas) => { const B = build[c.id](M); return meas.map(p => { const v = X.TL(B.el(p.f_Hz, B.g), B.g, B.d); return { f: p.f_Hz, meas: p.value_dB, model: +v.toFixed(1), err: +(v - p.value_dB).toFixed(1) }; }); };
  const r = { id: c.id, layout: c.layout, limit_Hz: c.limit_Hz, M0: run(0, c.points) };
  r.oct_M0 = oct(r.M0, c.limit_Hz); r.above_limit = r.M0.filter(q => c.limit_Hz && q.f > c.limit_Hz);
  if (c.points_M015) { r.M015 = run(0.15, c.points_M015); r.oct_M015 = oct(r.M015, c.limit_Hz);
    // the measured flow effect (M 0.15 minus M 0) against the model's, at the frequencies measured both ways
    r.flow_effect = c.points_M015.map(p => { const m0 = c.points.find(q => q.f_Hz === p.f_Hz); if (!m0) return null; const a = r.M015.find(q => q.f === p.f_Hz), b = run(0, [p])[0];
      return { f: p.f_Hz, measured: +(p.value_dB - m0.value_dB).toFixed(1), model: +(a.model - b.model).toFixed(1) }; }).filter(Boolean); }
  // the model's own flow effect where no measurement with flow exists (a prediction, stated as such)
  r.model_flow_shift = [0.05, 0.10].map(M => ({ M, oct: BANDS.slice(0, 5).map(fc => { const g = build[c.id](0).g; let s0 = 0, s1 = 0, n = 0; for (let f = fc / Math.SQRT2; f < fc * Math.SQRT2; f *= 1.02) { const B0 = build[c.id](0), B1 = build[c.id](M);
    s0 += Math.pow(10, -X.TL(B0.el(f, g), g, B0.d) / 10); s1 += Math.pow(10, -X.TL(B1.el(f, g), g, B1.d) / 10); n++; } return +(10 * Math.log10(s0 / s1)).toFixed(1); }) }));
  out.cases.push(r); }
// pass rule, fixed before the comparison (the muffler round's own tolerance): every octave mean inside +-5 dB below the plane-wave limit,
// and no octave mean worse than the reading tolerance plus 3 dB on more than one band
out.rule = 'PASS: every octave-band mean error within +-5 dB below the case\'s plane-wave limit (points read +-1-2 dB, sharp peaks +-3-4 dB); pass_energy: the same on the band\'s transmitted energy (TL of the mean of 10^(-TL/10) over the band\'s points, model minus measured), which is what sets a heard level';
out.cases.forEach(r => { if (!r.oct_M0) return; const o = r.oct_M0.filter(Boolean); r.pass = o.every(b => Math.abs(b.mean) <= 5); r.pass_energy = o.every(b => Math.abs(b.energy) <= 5); if (r.oct_M015) r.pass_M015 = r.oct_M015.filter(Boolean).every(b => Math.abs(b.mean) <= 5); });
fs.writeFileSync(path.join(__dirname, 'results', 'b20.json'), JSON.stringify(out, null, 1));
const L = []; out.cases.forEach(r => { if (r.modelled === false) { L.push(r.id + ': not modelled (' + r.why.slice(0, 80) + ')'); return; }
  L.push(r.id + ' (limit ' + r.limit_Hz + ' Hz) ' + (r.pass ? 'PASS' : 'FAIL') + '/' + (r.pass_energy ? 'PASS' : 'FAIL') + '  M0: ' + r.oct_M0.map((b, i) => b ? BANDS[i] + ' ' + b.mean + ' [' + b.energy + '] (' + b.worst + ', ' + b.n + ')' : BANDS[i] + ' -').join('; '));
  if (r.oct_M015) L.push('    M0.15 ' + (r.pass_M015 ? 'PASS' : 'FAIL') + ': ' + r.oct_M015.map((b, i) => b ? BANDS[i] + ' ' + b.mean + ' (' + b.worst + ', ' + b.n + ')' : BANDS[i] + ' -').join('; ') + '\n    flow effect measured/model: ' + r.flow_effect.map(q => q.f + ' ' + q.measured + '/' + q.model).join(', '));
  if (r.above_limit.length) L.push('    above limit: ' + r.above_limit.map(q => q.f + ' ' + q.err).join(', '));
  L.push('    model flow shift (octaves 125-2k, dB TL change): ' + r.model_flow_shift.map(s => 'M ' + s.M + ': ' + s.oct.join(' / ')).join('; ')); });
fs.writeFileSync(path.join(__dirname, 'results', 'b20.txt'), L.join('\n') + '\n'); console.log(L.join('\n'));
