// b17_law.js (round seventeen, item B): the valve jet law (sndVJet in the page: Lighthill's K 6e-5 with Hoch's density exponent on
// the fully expanded jet) against measured sound power of six valves (Quaranta and Smith, ISVR Consulting, "Valve noise at high
// pressure ratios", Table 1: air at 300 K stagnation into air; numbers only). Unchoked rows give no mass flow: it is the fully
// expanded jet through the valve's bore. Nothing is fitted: the law's constants are the tailpipe jet's.
//   node tools/sound/r17/b17_law.js OUT.json
const fs = require('fs'); const { pageFn } = require('./k17.js');
const F = pageFn('web/index.html', ['sndVJet'], ['SND_VJ']);
const T = [[12.5, 1.39, null, 111.9], [12.5, 1.79, 0.050, 115.8], [12.5, 2.45, 0.069, 122.0], [12.5, 4.97, 0.140, 111.4], [12.5, 8.74, 0.246, 128.3], [12.5, 11.47, 0.325, 134.0],
  [13.5, 1.53, null, 103.8], [13.5, 1.85, 0.061, 110.3], [13.5, 2.26, 0.075, 115.9], [13.5, 5.97, 0.197, 134.0], [13.5, 11.03, 0.364, 137.3],
  [26.6, 1.61, null, 121.1], [26.6, 2.09, 0.269, 126.4], [26.6, 3.96, 0.508, 137.6], [26.6, 5.31, 0.681, 142.0], [26.6, 11.07, 1.420, 147.0],
  [26.6, 1.42, null, 108.3], [26.6, 1.96, 0.251, 119.0], [26.6, 4.39, 0.564, 141.0], [26.6, 5.65, 0.725, 141.4], [26.6, 10.38, 1.332, 144.9],
  [48.7, 1.58, null, 127.5], [48.7, 2.25, 0.971, 134.5], [48.7, 3.81, 1.647, 143.6], [48.7, 5.99, 2.583, 149.9], [48.7, 8.04, 3.470, 151.7],
  [54, 1.52, null, 127.1], [54, 2.14, 1.135, 134.4], [54, 3.72, 1.978, 144.6], [54, 4.30, 2.284, 146.0], [54, 5.37, 2.851, 150.1], [54, 6.68, 3.546, 151.6]];
const valves = ['1', '1', '1', '1', '1', '1', '2', '2', '2', '2', '2', '3', '3', '3', '3', '3', '3a', '3a', '3a', '3a', '3a', '5', '5', '5', '5', '5', '6', '6', '6', '6', '6', '6'];
const pa = 101325, T0 = 300, g = 1.4, R = 287, rho0 = pa / (R * 293.15), c0 = Math.sqrt(g * R * 293.15), rows = [];
T.forEach(([D, PR, m, Lw], i) => { let mm = m; if (mm == null) { const Mj = Math.sqrt(2 / (g - 1) * (Math.pow(PR, (g - 1) / g) - 1)), Tj = T0 / (1 + 0.2 * Mj * Mj), U = Mj * Math.sqrt(g * R * Tj); mm = pa / (R * Tj) * U * Math.PI / 4 * (D / 1000) ** 2; }
  const J = F.sndVJet({ m: mm, p: PR * pa, T: T0, g, R, pp: pa, A: 1 }, rho0, c0, D / 1000, 1), L = 10 * Math.log10(J.W / 1e-12);
  rows.push({ valve: valves[i], D_mm: D, PR, Mj: +J.M.toFixed(2), mdot: +mm.toFixed(3), Lw_measured: Lw, Lw_law: +L.toFixed(1), diff_dB: +(L - Lw).toFixed(1) }); });
const d = rows.map(r => r.diff_dB), mean = d.reduce((a, b) => a + b, 0) / d.length, sd = Math.sqrt(d.reduce((a, b) => a + (b - mean) ** 2, 0) / d.length);
const out = { source: 'Quaranta and Smith (ISVR Consulting), Valve noise at high pressure ratios, Table 1', law: 'sndVJet: Lighthill K 6e-5, Hoch density exponent, fully expanded jet', rows, mean_dB: +mean.toFixed(1), sd_dB: +sd.toFixed(1), min_dB: Math.min(...d), max_dB: Math.max(...d),
  choked_mean_dB: +(rows.filter(r => r.Mj > 1).reduce((a, r) => a + r.diff_dB, 0) / rows.filter(r => r.Mj > 1).length).toFixed(1), subsonic_mean_dB: +(rows.filter(r => r.Mj <= 1).reduce((a, r) => a + r.diff_dB, 0) / rows.filter(r => r.Mj <= 1).length).toFixed(1) };
fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1)); console.log(rows.map(r => r.valve + ' PR ' + r.PR + ' Mj ' + r.Mj + ' meas ' + r.Lw_measured + ' law ' + r.Lw_law + ' (' + r.diff_dB + ')').join('\n'));
console.log('mean', out.mean_dB, 'sd', out.sd_dB, 'range', out.min_dB, out.max_dB, 'choked', out.choked_mean_dB, 'subsonic', out.subsonic_mean_dB);
