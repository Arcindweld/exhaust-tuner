// orders of a cached run set (round4/runcache.js output): the tip's d(mdot)/dt (all tips summed, free field, the
// monopole's source units), the recorded cycles averaged on crank angle, as dB re the strongest order and the total level
//   node tools/sound/snd5/orders.js A.json [B.json]   (prints both, and B - A per order where both are given)
const fs = require('fs');
function fftR(x) { const n = x.length, re = Float64Array.from(x), im = new Float64Array(n);
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const p = i + k + len / 2, xr = re[p] * cr - im[p] * ci, xi = re[p] * ci + im[p] * cr; re[p] = re[i + k] - xr; im[p] = im[i + k] - xi; re[i + k] += xr; im[i + k] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  return { re, im }; }
// the cycle-averaged d(mdot)/dt on NP points a cycle; spectrum: cycle harmonic k = order k/2
function cyc(rec, NP) { const t = rec.time, a = rec.angle, md = rec.outs.map(o => o.mdot), n = t.length, d = new Float64Array(n);
  for (let i = 1; i < n; i++) { let s = 0; md.forEach(m => { s += (m[i] - m[i - 1]) / (t[i] - t[i - 1]); }); d[i] = s; }
  const u = new Float64Array(n); let off = 0; for (let i = 0; i < n; i++) { if (i && a[i] < a[i - 1] - 180) off += 720; u[i] = a[i] + off; }
  const nc = Math.floor((u[n - 1] - u[0]) / 720), y = new Float64Array(NP); let j = 1;
  for (let c = 0; c < nc; c++) for (let k = 0; k < NP; k++) { const th = u[0] + c * 720 + k * 720 / NP; while (j < n - 1 && u[j] < th) j++; const w = (th - u[j - 1]) / (u[j] - u[j - 1] || 1); y[k] += (d[j - 1] * (1 - w) + d[j] * w) / nc; }
  return { y, nc }; }
function orders(run, NP = 4096) { const { y, nc } = cyc(run.rec, NP), F = fftR(y), K = NP / 2, P = new Float64Array(K);
  for (let k = 1; k < K; k++) P[k] = (F.re[k] ** 2 + F.im[k] ** 2) * 2 / (NP * NP);
  const hz = run.rpm / 120, tot = P.reduce((s, v) => s + v, 0), mx = Math.max(...P);
  return { rpm: run.rpm, mode: run.mode, nc, P, hz, totDb: 10 * Math.log10(tot), maxDb: 10 * Math.log10(mx), kmax: P.indexOf(mx) };
}
module.exports = { orders, cyc, fftR };
if (require.main === module) {
  const [fa, fb] = process.argv.slice(2), A = JSON.parse(fs.readFileSync(fa, 'utf8')), B = fb ? JSON.parse(fs.readFileSync(fb, 'utf8')) : null;
  const runs = C => C.runs || [].concat(...C.sets.map(s => s.runs.map(r => Object.assign({ set: s.key }, r))));
  const ra = runs(A), rb = B ? runs(B) : null;
  ra.forEach((r, i) => { const a = orders(r), b = rb ? orders(rb[i]) : null, show = [1, 2, 3, 4, 6, 8, 9, 12, 16, 18, 24].filter(k => k < a.P.length);
    const bands = o => [[0, 500], [500, 1000], [1000, 2000], [2000, 4000]].map(([lo, hi]) => { let s = 0; for (let k = 1; k < o.P.length; k++) { const f = k * o.hz; if (f >= lo && f < hi) s += o.P[k]; } return 10 * Math.log10(s + 1e-30); });
    const ba = bands(a), bb = b ? bands(b) : null;
    console.log(JSON.stringify({ set: r.set, mode: r.mode, rpm: r.rpm, totA: +a.totDb.toFixed(1), totB: b ? +b.totDb.toFixed(1) : null, strongestA: a.kmax / 2, strongestB: b ? b.kmax / 2 : null,
      bandsA_0_500_1k_2k_4k: ba.map(v => +v.toFixed(1)), bandsBminusA: bb ? bb.map((v, j) => +(v - ba[j]).toFixed(1)) : null,
      orderLvlA: show.map(k => [k / 2, +(10 * Math.log10(a.P[k] / Math.max(...a.P))).toFixed(1)]), orderBminusA: b ? show.map(k => [k / 2, +(10 * Math.log10(b.P[k] / a.P[k])).toFixed(1)]) : null })); });
}
