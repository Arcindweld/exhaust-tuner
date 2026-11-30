'use strict';
// c20.js (round twenty, item C): the page's default muffler insides by type, each from its measured case, checked with the page's own
// functions: (1) sndMufDual built in the measured dual-chamber muffler's own case gives the same transfer matrix as item B's model of it
// (so the default IS the validated model, not a look-alike) and its TL against the measurement; (2) for the cases the presets play, the
// muffler alone's TL by octave (band energy, at the Mufflers tab's 650 C) before this round and now: the chambered default (round two's
// generic chambers, or one empty case where the width is unpublished) against the measured two-chamber layout; the turbo / OEM three-pass
// (unchanged: already C05's proportions) and the packed straight-through (unchanged: C08's family) shown for the record.
//   node tools/sound/r20/c20.js -> results/c20.json
const fs = require('fs'), path = require('path'); const { pageFn } = require('../r17/k17.js');
const PAGE = process.env.PAGE || 'web/index.html';
const F = pageFn(PAGE, ['muf1Factory', 'sndMufDual'], ['pocketStub', 'POCKET_LE']);
globalThis.MUF1 = F.muf1Factory(); globalThis.pocketStub = F.pocketStub; globalThis.POCKET_LE = F.POCKET_LE; globalThis.cdim = v => v.toFixed(1) + ' mm'; globalThis.clen = globalThis.cdim;
const X = globalThis.MUF1, IN = 0.0254, C = JSON.parse(fs.readFileSync(path.join(__dirname, 'muffler_cases.json'), 'utf8')).cases.find(c => c.id === 'dualchamber_J55');
const out = { page: PAGE };
// (1) the default in the measured case
{ const d = 2 * 0.02464, D = 2 * 0.07645, L = 0.2823, g = X.gasAt(20, { c: 343, rho: 1.2 }), S = F.sndMufDual(D, L, d), el = S.tm[0].muf;
  const t = 0.002286, Lh = (L - t) / 2, ref = X.chain([X.chamber(d, D, Lh, { la: 0.059, lb: 0.025 }), X.duct(0.025 + t + 0.059, d), X.chamber(d, D, Lh, { la: 0.059, lb: 0.025 })]);
  const rows = C.points.filter(p => p.f_Hz <= C.limit_Hz).map(p => ({ f: p.f_Hz, meas: p.value_dB, page: +X.TL(el(p.f_Hz, g), g, d).toFixed(2), itemB: +X.TL(ref(p.f_Hz, g), g, d).toFixed(2) }));
  out.inMeasuredCase = { geometry_mm: S.segs.map(q => [+(q.L * 1000).toFixed(1), +(q.d0 * 1000).toFixed(1)]), pockets: S.brs.map(b => b.what), maxPageMinusItemB_dB: +Math.max(...rows.map(r => Math.abs(r.page - r.itemB))).toFixed(2), rows }; }
// (2) the presets' cases, TL alone by octave (band energy), 650 C exhaust gas
const g = X.gasAt(650, { exhaust: true }), BANDS = [125, 250, 500, 1000, 2000];
const oct = (el, d) => BANDS.map(fc => { let s = 0, n = 0; for (let f = fc / Math.SQRT2; f < fc * Math.SQRT2; f *= 1.01) { s += Math.pow(10, -X.TL(el(f, g), g, d) / 10); n++; } return +(-10 * Math.log10(s / n)).toFixed(1); });
const generic = (D, L, d) => { const t = 0.0015, le = t + 0.785 * d, lc = (L - le) / 2; return X.chain([X.step(d, D), X.duct(lc, D), X.step(D, d), X.duct(le, d), X.step(d, D), X.duct(lc, D), X.step(D, d)]); };
const cases = [
  { what: '1967-69 Camaro SS 350 preset: Flowmaster 50 Series 942450, width unpublished, so the Mufflers tab\'s 6.00 x 14.0 in (152.4 x 356 mm) case, 2.12 in (53.85 mm) pipe', D: 6 * IN, L: 14 * IN, d: 0.05385, old: 'one empty case', oldEl: (D, L, d) => X.chamber(d, D, L, {}) },
  { what: 'the page\'s default V8: Flowmaster 40 Series 42543, 9.75 x 4 x 13 in (248 x 102 x 330 mm) oval, 2.5 in (63.5 mm) pipe', D: Math.sqrt(4 * 9.75 * 4 / Math.PI) * IN, L: 13 * IN, d: 0.0635, old: 'two chambers joined by a hole the pipe\'s size (round two)', oldEl: generic },
  { what: 'GM 4.3 V6 measured case\'s muffler shell, 166 x 635 mm (6.54 x 25.0 in), 61 mm (2.40 in) pipe (for item D)', D: 0.166, L: 0.635, d: 0.061, old: 'one empty case', oldEl: (D, L, d) => X.chamber(d, D, L, {}) }];
out.presets = cases.map(c => { const S = F.sndMufDual(c.D, c.L, c.d); return { what: c.what, old: c.old, oldTL: oct(c.oldEl(c.D, c.L, c.d), c.d), newTL: S ? oct(S.tm[0].muf, c.d) : null, newWhat: S ? S.segs.map(q => (q.L * 1000).toFixed(1) + ' x ' + (q.d0 * 1000).toFixed(1)).join(' | ') : 'case too small: falls back', crossMode_Hz: S ? Math.round(S.fc) : null }; });
out.bands = BANDS;
fs.writeFileSync(path.join(__dirname, 'results', 'c20.json'), JSON.stringify(out, null, 1));
console.log('in the measured case: page minus item B max', out.inMeasuredCase.maxPageMinusItemB_dB, 'dB');
out.presets.forEach(p => console.log(p.what + '\n  old ' + p.old + ': ' + p.oldTL.join(' / ') + '\n  new: ' + (p.newTL || []).join(' / ') + '  [' + p.newWhat + '] cross mode ' + p.crossMode_Hz));
