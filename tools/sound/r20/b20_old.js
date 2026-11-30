'use strict';
// b20_old.js (round twenty, item B): the page's chambered default before this round (round two's generic: two chambers of the case
// joined by a hole the pipe's size through a plate, run as a tube of t + 0.785 d) and one empty case, built in the measured dual-chamber
// muffler's own case (Selamet, Denia and Besa 2003), against its measured TL, by the band's transmitted energy.
//   node tools/sound/r20/b20_old.js -> results/b20_oldlayouts_J55.json
const fs = require('fs'), path = require('path'); const { pageFn } = require('../r17/k17.js');
const X = pageFn(process.env.PAGE || 'web/index.html', ['muf1Factory'], []).muf1Factory();
const C = JSON.parse(fs.readFileSync(path.join(__dirname, 'muffler_cases.json'), 'utf8')).cases.find(c => c.id === 'dualchamber_J55'), g = X.gasAt(20, { c: 343, rho: 1.2 });
const d = 2 * 0.02464, D = 2 * 0.07645, t = 0.002286, L = 0.2823, le = t + 0.785 * d, lc = (L - le) / 2;
const gen = X.chain([X.step(d, D), X.duct(lc, D), X.step(D, d), X.duct(le, d), X.step(d, D), X.duct(lc, D), X.step(D, d)]), emp = X.chamber(d, D, L, {});
const B = [125, 250, 500, 1000, 2000], out = { case: 'dualchamber_J55', what: 'band energy TL (dB): model / measured', rows: [] };
const band = (fn, fc) => { const p = C.points.filter(q => q.f_Hz >= fc / Math.SQRT2 && q.f_Hz < fc * Math.SQRT2); const e = k => -10 * Math.log10(p.reduce((a, q) => a + Math.pow(10, -k(q) / 10), 0) / p.length); return { fc, model: +e(q => fn(q.f_Hz)).toFixed(1), measured: +e(q => q.value_dB).toFixed(1) }; };
for (const [n, el] of [['round two generic two chambers', gen], ['one empty case', emp]]) out.rows.push({ layout: n, bands: B.map(fc => band(f => X.TL(el(f, g), g, d), fc)) });
fs.writeFileSync(path.join(__dirname, 'results', 'b20_oldlayouts_J55.json'), JSON.stringify(out, null, 1));
out.rows.forEach(r => console.log(r.layout + ': ' + r.bands.map(b => b.fc + ' ' + b.model + '/' + b.measured).join('; ')));
