'use strict';
/* tools/muffler/validate.js (muffler round one, item 4): predicted against measured transmission loss for the published
   mufflers closest to catalogue types (no measured curve of a named catalogue muffler is public; docs/MUFFLER_1_2026-11-27.md
   section 1), each twice: with the paper's own inside, and as the stand-in would build it from the case size and pipe alone
   (tools/muffler/layouts.js). Error by octave band: the mean (model - measured) of the measured points in the band, and the
   largest. Then old (what the page plays) against new (the stand-in) for two catalogue cases.
   node tools/muffler/validate.js [OUT.json] */
const fs = require('fs'), path = require('path'), X = require('./model.js'), Lay = require('./layouts.js');
const CASES = path.join(__dirname, '..', '..', 'validation', 'muffler-cases'), J = n => JSON.parse(fs.readFileSync(path.join(CASES, n), 'utf8'));
const BANDS = [125, 250, 500, 1000, 2000], IN = 0.0254;
const byOct = pts => BANDS.map(fc => { const p = pts.filter(q => q[0] >= fc / Math.SQRT2 && q[0] < fc * Math.SQRT2); if (!p.length) return null; const e = p.map(q => q[2] - q[1]);
  return { fc, n: p.length, mean: +(e.reduce((a, b) => a + b, 0) / e.length).toFixed(1), max: +e.reduce((m, v) => Math.abs(v) > Math.abs(m) ? v : m, 0).toFixed(1) }; });
const run = (name, el, g, d, meas, lim) => { const pts = meas.map(([f, v]) => [f, v, M1(el, g, d, f)]); return { name, lim_Hz: lim ? Math.round(lim) : null, pts: pts.map(q => [q[0], q[1], +q[2].toFixed(1)]), oct: byOct(pts) }; };
const M1 = (el, g, d, f) => X.TL(el(f, g), g, d);
const out = [];
// C05: Selamet, Easwaran and Falkowski 1999 (a lab copy of a production three-pass) -> turbo-style
{ const g = X.gasAt(20, { c: 343.7, rho: 1.2 }), d = 0.0489, meas = J('C05_three_pass_selamet1999.json').measured.points.map(p => [p.f_Hz, p.value_dB]);
  const paper = X.threePass({ d, dO: d, D: 0.1651, L: 0.27432, l0: 0.02794, l1: 0.02794, tb: 0.0127, rE: 0.150, lE: 0.102, sigma: 0.045, dh: 0.00234, t: 0.0008 });
  const Lc = 0.102 + 0.150 + 2 * 0.0127 + 0.27432 + 2 * 0.02794, st = Lay.standIn('turbo', { shape: 'round', W: 0.1651, H: 0.1651, L: Lc }, d, { g });
  out.push(run('C05 three-pass, paper inside', paper, g, d, meas, 900), run('C05 three-pass, turbo stand-in from case ' + (0.1651 / IN).toFixed(2) + ' x ' + (Lc / IN).toFixed(2) + ' in only', st.el, g, d, meas, st.lim)); }
// C06: Dickey, Selamet and Novak 1998 three-pass (short end chambers)
{ const g = X.gasAt(20, { c: 344.0, rho: 1.2 }), d = 0.0492, lp = 0.0055, meas = J('C06_three_pass_and_two_pass_dickey1998.json').measured.three_pass.map(p => [p.f_Hz, p.value_dB]);
  const paper = X.threePass({ d, dO: 0.0508, D: 0.1651, L: 0.2548 - 2 * lp, l0: lp, l1: lp, tb: 0.0127, rE: 0.0429, lE: 0.0460, sigma: 0.048, dh: 0.00249, t: 0.00081 });
  const Lc = 0.0429 + 0.0460 + 2 * 0.0127 + 0.2548, st = Lay.standIn('turbo', { shape: 'round', W: 0.1651, H: 0.1651, L: Lc }, d, { g });
  out.push(run('C06 three-pass, paper inside', paper, g, d, meas, 1000), run('C06 three-pass, turbo stand-in from case only (C05 proportions)', st.el, g, d, meas, st.lim)); }
// C07: Kirby 2001 silencer A -> straight-through packed
{ const g = X.gasAt(20, { c: 343, rho: 1.205 }), d = 0.074, meas = J('C07_dissipative_kirby2001.json').measured.A_M0.map(p => [p.f_Hz, p.value_dB]);
  const sp = { d, dO: 0.076, D: 0.1524, L: 0.315, sigma: 0.263, dh: 0.0035, t: 0.001, pack: { sigma: 30716, model: 'db' } };
  const st = Lay.standIn('straight', { shape: 'round', W: 0.1524, H: 0.1524, L: 0.315 }, d, { g });
  out.push(run('C07 packed, paper inside (E-glass 30,716 Pa s/m2)', X.perforated(sp), g, d, meas, X.packedLimit(g, sp)), run('C07 packed, straight stand-in (25 % core, 100 kg/m3 roving assumed)', st.el, g, d, meas, st.packLim)); }
// C08: Lee and Selamet 2006, 100 kg/m3 roving, 25.7 % and 8.4 %
{ const g = X.gasAt(20, { c: 343, rho: 1.205 }), d = 0.049, C = J('C08_perforated_reactive_vs_dissipative_lee_selamet2006.json').measured;
  [['packed100_25.7pct_2.49', 0.257], ['packed100_8.4pct_2.49', 0.084]].forEach(([k, sig]) => { const meas = C[k].map(p => [p.f_Hz, p.value_dB]);
    const sp = { d, dO: 0.0508, D: 0.1644, L: 0.2572, sigma: sig, dh: 0.00249, t: 0.0009, pack: { sigma: 4896, model: 'roving' } };
    out.push(run('C08 ' + k + ', paper inside', X.perforated(sp), g, d, meas, X.packedLimit(g, sp))); });
  const st = Lay.standIn('straight', { shape: 'round', W: 0.1644, H: 0.1644, L: 0.2572 }, d, { g });
  out.push(run('C08 packed100_25.7pct, straight stand-in (25 % / 3 mm / 1.2 mm core assumed)', st.el, g, d, C['packed100_25.7pct_2.49'].map(p => [p.f_Hz, p.value_dB]), st.packLim)); }
// C04 long (concentric resonator; no catalogue type, a check of the perforate) for completeness
{ const g = X.gasAt(20, { c: 343, rho: 1.2 }), d = 0.04922, meas = J('C04_concentric_tube_resonator_long_and_short.json').measured.long_resonator.map(p => [p.f_Hz, p.value_dB]);
  out.push(run('C04 concentric resonator, paper inside', X.perforated({ d, dO: 0.0508, D: 0.1015, L: 0.25, l0: 0.0036, l1: 0.0036, sigma: 0.02, dh: 0.00249, t: 0.00079 }), g, d, meas, 3000)); }

// old (as the page plays) against new (the stand-in), TL octave averages at the Mufflers tab's 650 C
const oldNew = [];
{ const g = X.gasAt(650, { exhaust: true }), octAvg = (el, d) => BANDS.map(fc => { const a = []; for (let f = fc / Math.SQRT2; f < fc * Math.SQRT2; f += fc / 200) a.push(Math.pow(10, -M1(el, g, d, f) / 10)); return +(-10 * Math.log10(a.reduce((s, v) => s + v, 0) / a.length)).toFixed(1); });
  // the Camaro preset: one empty 6.00 x 14.0 in case on 2.12 in -> the chambered stand-in
  const dC = 0.05385, cC = { shape: 'round', W: 6 * IN, H: 6 * IN, L: 14 * IN, centred: true };
  oldNew.push({ what: 'Camaro preset, 942450 (no published width): 6.00 x 14.0 in (152.4 x 356 mm) on 2.12 in (53.85 mm)', old: 'one empty case', oldTL: octAvg(Lay.standIn('empty', cC, dC, { g }).el, dC), newTL: octAvg(Lay.standIn('chambered', cC, dC, { g }).el, dC) });
  // the default V8's Flowmaster 40 Series 42543, 9.75 x 4 x 13 in on 2.5 in: today two chambers of its case joined by holes of the
  // pipe's bore through 1.5 mm plates (sndMufLayout 'baffle', generic), as the page's own transfer chain sndMufTm (plain ducts)
  const dF = 0.0635, w = 9.75 * IN, h = 4 * IN, L = 13 * IN, D = Math.sqrt(4 * w * h / Math.PI), t = 0.0015, le = t + 0.785 * dF, lc = (L - le) / 2;
  const old = X.chain([X.step(dF, D), X.duct(lc, D), X.step(D, dF), X.duct(le, dF), X.step(dF, D), X.duct(lc, D), X.step(D, dF)]);
  oldNew.push({ what: 'default V8, Flowmaster 40 Series 42543: 9.75 x 4 x 13 in (248 x 102 x 330 mm) on 2.5 in (63.5 mm)', old: 'two chambers joined by a pipe-size hole (the page\'s generic layout)', oldTL: octAvg(old, dF), newTL: octAvg(Lay.standIn('chambered', { shape: 'oval', W: w, H: h, L }, dF, { g }).el, dF) }); }
const res = { bands: BANDS, cases: out, oldNew };
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(res, null, 1));
out.forEach(c => console.log(c.name + (c.lim_Hz ? ' (limit ' + c.lim_Hz + ' Hz)' : '') + '\n   ' + c.oct.map(o => o ? o.fc + ' Hz: mean ' + o.mean + ', worst ' + o.max + ' (' + o.n + ')' : '-').join('; ')));
oldNew.forEach(o => console.log(o.what + '\n   old ' + o.oldTL.join(' / ') + '   new ' + o.newTL.join(' / ') + '  (125-2000 Hz octaves, dB)'));
module.exports = res;
