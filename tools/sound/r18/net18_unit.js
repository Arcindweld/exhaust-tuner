// net18_unit.js (round eighteen, item A): the linear path's new items against analytic answers and the muffler round's model.
//   node tools/sound/r18/net18_unit.js [OUT.json]
// 1 the converter segment with no channel loss = the convected lossless duct (MUF1.duct, loss off), with flow
// 2 the converter segment without flow = the lossy line k = (w / c) sqrt(1 - i eps / w), Z = rho c sqrt(1 - i eps / w) / A
// 3 the side branch = MUF1's Helmholtz admittance times the density (mass flux)
// 4 the perforated box's (p, m') transfer, mapped back to (p, q), = MUF1.perforated, with and without flow and packing
const fs = require('fs'); const { pageFn } = require('../r17/k17.js');
const F = pageFn('web/index.html', ['sndSegT', 'sndItemT', 'sndSinkT', 'sndShuntT', 'sndBoxT', 'muf1Factory'], ['SND_NET', 'sndMuT', 'sndCmul', 'MUF1', 'PACK_A1']);
const X = F.MUF1, rows = [], err = (a, b) => Math.hypot(a.re - b.re, a.im - b.im) / Math.max(1e-30, Math.hypot(b.re, b.im));
const cx = (r, i) => ({ re: r, im: i }), toM = S => [cx(S[0], S[1]), cx(S[2], S[3]), cx(S[4], S[5]), cx(S[6], S[7])];
const T = 900, c = Math.sqrt(1.35 * 287 * T), rho = 101325 / (287 * T), d = 0.0539, A = Math.PI / 4 * d * d;
const gs = { tC: T - 273.15, T, gamma: 1.35, c, rho, mu: F.sndMuT(T), nu: F.sndMuT(T) / rho, Pr: 0.71 };
// (p, q) out -> in matrix to (p, m') in -> out: S = C T^-1 C^-1, C = [[1, 0], [M A / c, rho]]
const pq2pm = (Tq, M) => { const Ti = X.m2inv(Tq), k = M * A / c, C = [X.ONE, X.ZERO, cx(k, 0), cx(rho, 0)], Ci = [X.ONE, X.ZERO, cx(-k / rho, 0), cx(1 / rho, 0)]; return X.m2mul(X.m2mul(C, Ti), Ci); };
const worst = (Sa, Sb) => Math.max(...[0, 1, 2, 3].map(i => err(Sa[i], Sb[i])));
for (const M of [0, 0.05, 0.15]) for (const f of [200, 1000, 5000]) { const w = 2 * Math.PI * f, L = 0.15;
  const a = toM(F.sndSinkT({ L, A, a: d / 2, rho, c, T, M, eps: 1e-9 }, w)), b = pq2pm(X.duct(L, d, { M, loss: false })(f, gs), M);
  rows.push({ check: 'converter segment, no loss, M ' + M + ', ' + f + ' Hz, against the convected duct', relErr: +worst(a, b).toExponential(2), pass: worst(a, b) < 1e-6 }); }
for (const eps of [50, 500, 5000]) for (const f of [100, 1000]) { const w = 2 * Math.PI * f, L = 0.15, s = X.csqrt(cx(1, -eps / w)), k = X.sc(s, w / c), Z = X.sc(s, rho * c / A);
  const ca = X.sc(X.add(X.cexp(X.mul(X.J, X.sc(k, L))), X.cexp(X.mul(X.J, X.sc(k, -L)))), 0.5), sa = X.sc(X.sub(X.cexp(X.mul(X.J, X.sc(k, L))), X.cexp(X.mul(X.J, X.sc(k, -L)))), 0.5);   // cos kL, j sin kL
  const Tq = [ca, X.mul(sa, Z), X.div(sa, Z), ca], a = toM(F.sndSinkT({ L, A, a: d / 2, rho, c, T, M: 0, eps }, w)), b = pq2pm(Tq, 0);
  rows.push({ check: 'converter segment, no flow, eps ' + eps + ' 1/s, ' + f + ' Hz, against the lossy line', relErr: +worst(a, b).toExponential(2), pass: worst(a, b) < 1e-6 }); }
for (const f of [80, 205, 600]) { const V = 1.3e-3, dn = 0.027, ln = 0.072, le = ln + 0.85 * dn, w = 2 * Math.PI * f;
  const S = F.sndShuntT({ shunt: { V, CdA: Math.PI / 4 * dn * dn, Le: le, Rp: 0, T }, p: rho * 287 * T }, w), Y = X.sc(X.helmholtzY(V, dn, ln)(f, gs), rho);
  const e = err(cx(-S[4], -S[5]), Y); rows.push({ check: 'side branch at ' + f + ' Hz against MUF1.helmholtzY x rho', relErr: +e.toExponential(2), pass: e < 1e-9 }); }
for (const M of [0, 0.08]) for (const pk of [null, { rho: 100, fib: 1 }]) for (const f of [300, 1500]) { const w = 2 * Math.PI * f;
  const f0 = { D: 0.1886, d, dO: d + 0.002, tw: 0.001, dh: 0.003, por: 0.1, plain0: 0.02, plain1: 0.02 }, L = 0.5;
  const a = toM(F.sndBoxT({ L, A, a: d / 2, rho, c, T, M, box: f0, pk: pk ? { rho: pk.rho, fib: pk.fib } : null }, w));
  const b = pq2pm(X.perforated({ d, dO: f0.dO, D: f0.D, L: L - 0.04, l0: 0.02, l1: 0.02, sigma: 0.1, dh: 0.003, t: 0.001, M, pack: pk ? { sigma: F.PACK_A1 * Math.pow(100, 1.782163) * Math.pow(T / 293.15, 0.6), model: 'roving' } : null })(f, gs), M);
  rows.push({ check: 'perforated box, M ' + M + (pk ? ', packed 100 kg/m3' : ', bare') + ', ' + f + ' Hz, against MUF1.perforated', relErr: +worst(a, b).toExponential(2), pass: worst(a, b) < 1e-9 }); }
rows.forEach(r => console.log((r.pass ? 'PASS ' : 'FAIL ') + r.check + ' (' + r.relErr + ')'));
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ page: 'web/index.html', rows }, null, 1));
