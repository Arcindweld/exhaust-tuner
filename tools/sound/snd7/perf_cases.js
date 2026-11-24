// perf_cases.js (sound round seven, item 2) - the perforated cases for tools/sound/snd6/tl.js with the annulus as a coupled
// line (the page's perfOf / perfStep): C04 long and short (Dickey et al. 1998 Table 2: core 49.22 mm ID / 50.8 mm OD,
// wall 0.79 mm, 2.49 mm holes, 3.6 mm unperforated at each end), each against the transfer-matrix target curve of
// validation/muffler-cases/c04_tmm_target.csv (Sullivan-Crocker perforate; docs/RESEARCH_PERFORATE_TIME_DOMAIN section 1.5).
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..', '..', '..');
function csv(name) { const t = fs.readFileSync(path.join(ROOT, 'validation', 'muffler-cases', name), 'utf8').trim().split('\n'), h = t[0].split(','), rows = t.slice(1).map(l => l.split(',').map(Number));
  const col = k => { const i = h.indexOf(k); return rows.map(r => [r[0], r[i]]); }; return { h, col }; }
const interp = (cv, f) => { for (let i = 1; i < cv.length; i++) if (cv[i][0] >= f) { const [f0, y0] = cv[i - 1], [f1, y1] = cv[i]; return y0 + (y1 - y0) * (f - f0) / (f1 - f0); } return cv[cv.length - 1][1]; };
// T0: the solver's air (gamma 1.35) at the target's c 343 m/s (perf_tmm.py: room air)
const T343 = 343 * 343 / (1.35 * 287);
const c04 = (L, D, por) => ({ d: 0.04922, T0: T343, segs: [{ L, d0: 0.04922, d1: 0.04922 }], perfs: [{ x: 0, L, D, d: 0.04922, tw: 0.00079, dh: 0.00249, por, plain0: 0.0036, plain1: 0.0036, graz: 0 }] });
module.exports = { csv, interp, models: { c04l: c04(0.2572, 0.1015, 0.020), c04s: c04(0.0667, 0.0762, 0.037) } };
