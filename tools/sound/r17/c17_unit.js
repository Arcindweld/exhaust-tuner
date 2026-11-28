// c17_unit.js (round seventeen, item C): the linear path's network solver (sndNetSolve in the page) against analytic answers.
//   1. a pipe closed at one end and open at the other, no flow: the resonances (2n - 1) c / (4 (L + 0.6133 a)) to the end correction
//      the reflection fit carries (and Kirchhoff's slower wave, c / (1 + e)), and each resonance's Q against the round trip's loss (|R| e^{-2 alpha L}; alpha Kirchhoff's), from
//      the transfer's peak and half-power width;
//   2. the same pipe cut into two pipes joined in a chain and into a three-end node with a closed stub of zero length: the same answer;
//   3. with mean flow M = 0.1 the downstream and upstream waves' wave numbers k / (1 +/- M) (the resonances move by 1 - M^2).
//   node tools/sound/r17/c17_unit.js OUT.json
const fs = require('fs'); const { pageFn } = require('./k17.js');
const F = pageFn('web/index.html', ['sndNetPrep', 'sndSegT', 'sndPipeT', 'sndEndR', 'sndNetSolve', 'sndNetTF'], ['SND_NET', 'sndMuT', 'sndCmul', 'ENDRAD']);
const L = 1.0, D = 0.05, T = 293.15, rho = 101325 / (287 * T), dx = 0.01, n = L / dx;
const pipe = (nn, u) => ({ n: nn, dx, D: Array(nn).fill(D), T: Array(nn).fill(T), u: Array(nn).fill(u || 0), r: Array(nn).fill(rho) });
const c = Math.sqrt(1.35 * 287 * T), a = D / 2, nu = F.sndMuT(T) / rho;
const res = {};
function scan(net, f0, f1, df) { const NP = F.sndNetPrep(net), fs = []; for (let f = f0; f <= f1; f += df) fs.push(f); const H = F.sndNetTF(NP, fs); return fs.map((f, i) => [f, Math.hypot(H.re[0][i], H.im[0][i])]); }
function peaks(S) { const P = []; for (let i = 1; i + 1 < S.length; i++) if (S[i][1] > S[i - 1][1] && S[i][1] >= S[i + 1][1]) { const h = S[i][1] / Math.SQRT2; let lo = i, hi = i; while (lo > 0 && S[lo][1] > h) lo--; while (hi < S.length - 1 && S[hi][1] > h) hi++;
  const fl = S[lo][0] + (h - S[lo][1]) / (S[lo + 1][1] - S[lo][1]) * (S[lo + 1][0] - S[lo][0]), fh = S[hi - 1][0] + (h - S[hi - 1][1]) / (S[hi][1] - S[hi - 1][1]) * (S[hi][0] - S[hi - 1][0]); P.push({ f: S[i][0], Q: S[i][0] / (fh - fl) }); } return P; }
// 1
const one = { pipes: [pipe(n)], chain: [], nodes: [], ports: [0], tails: [0], walls: [] };
const S1 = scan(one, 20, 1500, 0.05), P1 = peaks(S1).slice(0, 4);
res.closedOpen = P1.map((p, i) => { const k = 2 * Math.PI * p.f / c, ka = k * a, R = F.sndEndR(ka), Rm = Math.hypot(R[0], R[1]), dl = -Math.atan2(-R[1], -R[0]) / (2 * k);
  const s = a * Math.sqrt(2 * Math.PI * p.f / nu), e = (1 + 0.35 / Math.sqrt(0.71)) / (Math.SQRT2 * s), al = k * e, rt = Rm * Math.exp(-2 * al * L), sig = -Math.log(rt) / (2 * L / c), Qa = Math.PI * p.f / sig;
  const fa = (2 * i + 1) * c / (1 + e) / (4 * (L + dl));   // Kirchhoff's wave also travels slower by 1 + e (Re of G)
  return { n: i + 1, f: +p.f.toFixed(2), f_analytic: +fa.toFixed(2), df_pct: +(100 * (p.f / fa - 1)).toFixed(3), endCorr_a: +(dl / a).toFixed(4), Q: +p.Q.toFixed(1), Q_analytic: +Qa.toFixed(1), dQ_pct: +(100 * (p.Q / Qa - 1)).toFixed(1) }; });
// 2
const two = { pipes: [pipe(40), pipe(60)], chain: [[0, 1]], nodes: [], ports: [0], tails: [1], walls: [] };
const three = { pipes: [pipe(40), pipe(60), pipe(1)], chain: [], nodes: [[{ p: 0, side: 1 }, { p: 1, side: -1 }, { p: 2, side: -1 }]], ports: [0], tails: [1], walls: [{ p: 2, side: 1 }] };
three.pipes[2].dx = 1e-6;
const fsT = [50, 123.4, 321, 777, 1234], cmp = net => { const H0 = F.sndNetTF(F.sndNetPrep(one), fsT), H = F.sndNetTF(F.sndNetPrep(net), fsT); return Math.max(...fsT.map((_, i) => Math.hypot(H.re[0][i] - H0.re[0][i], H.im[0][i] - H0.im[0][i]) / Math.hypot(H0.re[0][i], H0.im[0][i]))); };
res.chainVsOne_relErr = cmp(two); res.nodeStubVsOne_relErr = cmp(three);
// 3
const flow = { pipes: [pipe(n, 0.1 * c)], chain: [], nodes: [], ports: [0], tails: [0], walls: [] };
const P3 = peaks(scan(flow, 20, 600, 0.05)).slice(0, 2);
res.flowM01 = P3.map((p, i) => ({ n: i + 1, f: +p.f.toFixed(2), noFlow: res.closedOpen[i].f, ratio: +(p.f / res.closedOpen[i].f).toFixed(4), want_1_minus_M2: 0.99, Q: +p.Q.toFixed(1) }));
console.log(JSON.stringify(res, null, 1));
fs.writeFileSync(process.argv[2], JSON.stringify(res, null, 1));
