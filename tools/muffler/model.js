'use strict';
/* tools/muffler/model.js (muffler round one, item 2; docs/MUFFLER_1_2026-11-27.md section 2)

   Plane-wave transfer-matrix model of a muffler's inside, with mean flow, for standing in for a chambered / baffled /
   perforated / packed muffler whose inside is not published. Node, no dependencies, so the page can take it later.

   Conventions (all SI):
   - time factor exp(+j w t); a wave travelling downstream goes as exp(-j k x).
   - the 2 x 2 chain uses acoustic pressure p and volume velocity q = S u; an element's matrix T maps the downstream state
     to the upstream one: [p; q]_in = T [p; q]_out (Munjal, Acoustics of Ducts and Mufflers, 1987, ch. 2).
   - inside a coupled perforated section the state of each duct is [p, w] with w = rho0 c u (pressure units), so the
     matrices stay well scaled.
   - gas: { c, rho, mu, gamma, Pr } (gasAt below); M the mean-flow Mach number in the element (positive downstream).

   What is in it (each with its source beside the code): uniform duct with convected waves and wall loss; area step with
   a flow loss coefficient; side branches (closed tube, Helmholtz); extended inlet / outlet pockets; orifice baffle
   (quasi-steady orifice with flow and level, inertance with Ingard's end correction); angled or louvred partitions as the
   nearest plane-wave equivalent (an orifice of the passage area over the passage length); flow-reversal chamber; perforated
   sections of N tubes in one cavity (Sullivan-Crocker coupling with mean flow), with or without packing (Delany-Bazley, or
   the roving fit the page uses), solved by their modes with every exponential referred so it is at most 1 (the page's
   round-eleven fix, generalised); the three-pass network of Selamet, Easwaran and Falkowski (1999). */

// ---------- complex numbers ----------
const cx = (re, im = 0) => ({ re, im });
const add = (a, b) => cx(a.re + b.re, a.im + b.im), sub = (a, b) => cx(a.re - b.re, a.im - b.im);
const mul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const div = (a, b) => { const d = b.re * b.re + b.im * b.im; return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
const sc = (a, s) => cx(a.re * s, a.im * s), neg = a => cx(-a.re, -a.im), conj = a => cx(a.re, -a.im);
const abs = a => Math.hypot(a.re, a.im);
const cexp = a => { const e = Math.exp(a.re); return cx(e * Math.cos(a.im), e * Math.sin(a.im)); };
const csqrt = a => { const r = abs(a); if (r === 0) return cx(0, 0); const s = Math.sqrt((r + Math.abs(a.re)) / 2); return a.re >= 0 ? cx(s, a.im / (2 * s)) : cx(Math.abs(a.im) / (2 * s), a.im >= 0 ? s : -s); };
const ctan = a => { const e = cexp(cx(-2 * a.im, 2 * a.re)); return div(sub(e, cx(1)), mul(cx(0, 1), add(e, cx(1)))); };   // tan z = (e^{2iz} - 1) / (i (e^{2iz} + 1))
const J = cx(0, 1), ONE = cx(1), ZERO = cx(0);

// ---------- 2 x 2 chain ----------
const m2 = (a, b, c, d) => [a, b, c, d];
const m2mul = (A, B) => [add(mul(A[0], B[0]), mul(A[1], B[2])), add(mul(A[0], B[1]), mul(A[1], B[3])), add(mul(A[2], B[0]), mul(A[3], B[2])), add(mul(A[2], B[1]), mul(A[3], B[3]))];
const m2inv = A => { const d = sub(mul(A[0], A[3]), mul(A[1], A[2])); return [div(A[3], d), div(neg(A[1]), d), div(neg(A[2]), d), div(A[0], d)]; };
const I2 = () => [ONE, ZERO, ZERO, ONE];
const area = d => Math.PI / 4 * d * d;

/* gas properties. Air: gamma 1.4, R 287, Sutherland viscosity (mu = 1.458e-6 T^1.5 / (T + 110.4)), Pr 0.71. Exhaust (opt
   exhaust: true): gamma 1.35 and R 287 (ASSUMED: lean-to-stoichiometric burned gas is 1.33-1.36 between 400 and 900 C;
   the page's own gas tables are not copied here), same viscosity law. c given overrides (the case papers state c). */
function gasAt(tC, o = {}) {
  const T = tC + 273.15, g = o.gamma || (o.exhaust ? 1.35 : 1.4), R = 287, P = o.p || 101325;
  const c = o.c || Math.sqrt(g * R * T), rho = o.rho || P / (R * T), mu = 1.458e-6 * Math.pow(T, 1.5) / (T + 110.4);
  return { tC, T, gamma: g, c, rho, mu, nu: mu / rho, Pr: 0.71 };
}

/* wall loss of a duct: Kirchhoff's visco-thermal attenuation for a wide tube, alpha = (1 / (a c)) sqrt(w nu / 2)
   (1 + (gamma - 1) / sqrt(Pr)) nepers per metre (Kinsler et al., Fundamentals of Acoustics, 4th ed., 9.8; Munjal 1987,
   eq. 1.86 form). Smooth cold walls; a hot rough exhaust pipe loses somewhat more (not modelled). */
const wallAlpha = (f, d, g) => (2 / (d * g.c)) * Math.sqrt(Math.PI * f * g.nu) * (1 + (g.gamma - 1) / Math.sqrt(g.Pr));

/* uniform duct, length L, bore d, mean-flow Mach M: waves exp(-j k x / (1 + M)) down and exp(+j k x / (1 - M)) up, both
   with the wall attenuation; the matrix from the two waves (reduces to Munjal's convective matrix, eq. 2.40, with loss 0) */
function duct(L, d, o = {}) {
  const M = o.M || 0, loss = o.loss !== false;
  return (f, g) => {
    const k = 2 * Math.PI * f / g.c, a = loss ? wallAlpha(f, d, g) : 0, Z = g.rho * g.c / area(d);
    const ia = cexp(cx(a * L, k * L / (1 + M))), ib = cexp(cx(-a * L, -k * L / (1 - M)));   // 1/a, 1/b of the two waves over L
    const s = sc(add(ia, ib), 0.5), dd = sc(sub(ia, ib), 0.5);
    return m2(s, sc(dd, Z), sc(dd, 1 / Z), s);
  };
}
/* area step from bore d1 to d2 with mean flow: volume velocity continuous, a pressure loss K (1/2) rho U1^2 linearised,
   d(dp) = K rho U1 u1' = K M1 (rho c / S1) q (the quasi-steady loss: Munjal 1987 sec. 3.2 / 8.4; Borda-Carnot
   K = (1 - S1/S2)^2 for a sudden expansion, about 0.5 (1 - S2/S1) for a sudden contraction). Optional end correction
   (o.ec: true): the higher-mode inertance of a step, a mass rho l / S_small with l = 0.425 d (1 - 1.25 d / D) per
   Ingard's form (Selamet et al. 1999, eq. 40); the case papers' 1-D theory leaves it out, so it is off by default. */
function step(d1, d2, o = {}) {
  const S1 = area(d1), S2 = area(d2), Sn = Math.min(S1, S2), Mn = o.M || 0;   // o.M: the Mach number in the narrow pipe
  const K = o.K != null ? o.K : (S2 > S1 ? (1 - S1 / S2) ** 2 : 0.5 * (1 - S2 / S1));   // both on the narrow pipe's speed
  return (f, g) => {
    let z = cx(K * Math.abs(Mn) * g.rho * g.c / Sn, 0);
    if (o.ec) { const ds = Math.min(d1, d2), D = Math.max(d1, d2), l = 0.425 * ds * (1 - 1.25 * ds / D); z = add(z, cx(0, 2 * Math.PI * f * g.rho * l / area(ds))); }
    return m2(ONE, z, ZERO, ONE);
  };
}
const shunt = Yf => (f, g) => m2(ONE, ZERO, Yf(f, g), ONE);          // a side branch of admittance Y at a node: q drops by Y p
const series = Zf => (f, g) => m2(ONE, Zf(f, g), ZERO, ONE);
// a closed tube (quarter-wave branch, an extended-tube pocket, a reversal chamber) of area S and length l seen from its open
// end: Y = j (S / rho c) tan(k l) (Munjal 1987, 3.7; the page's calcChamber pockets). Wall loss on the tube optional.
const closedTubeY = (S, l, o = {}) => (f, g) => { const k = 2 * Math.PI * f / g.c, a = o.dw ? wallAlpha(f, o.dw, g) : 0; return mul(sc(J, S / (g.rho * g.c)), ctan(cx(k * l, -a * l))); };
// Helmholtz resonator: cavity V, neck d x l (+ 0.85 a per flanged side twice: Ingard), lumped; R adds a neck resistance (Pa s/m3)
const helmholtzY = (V, dn, ln, o = {}) => (f, g) => { const w = 2 * Math.PI * f, Sn = area(dn), le = ln + 2 * 0.425 * dn * (o.ecK != null ? o.ecK : 1);
  const Z = add(cx(o.R || 0, w * g.rho * le / Sn), cx(0, -g.rho * g.c * g.c / (w * V))); return div(ONE, Z); };

/* orifice baffle: a plate of thickness t across a chamber of bore D with one opening of area So (or several of total area
   So; o.n holes). Series impedance on q:
   - inertance rho l_e / So, l_e = t + 2 x 0.425 dh (1 - 1.25 xi), xi = sqrt(So / S): Ingard's end correction per side
     (as Selamet et al. 1999 eq. 40 and Dickey et al. 1998 eq. 13 use for a tube mouth), dh the equivalent hole diameter.
   - linear resistance 0.006 rho c per hole velocity (Sullivan and Crocker, the still-air value the case papers use).
   - mean flow: the quasi-steady orifice loss Delta p = (1/2) rho U^2 (1/(Cc sig) - 1)^2 on the chamber speed U, sig = So/S
     (Borda-Carnot after the vena contracta; Cc 0.61 for a sharp-edged hole, Idelchik's thin plate as the page uses),
     linearised: d(Delta p) = rho U (1/(Cc sig) - 1)^2 du (the quasi-steady acoustic response of an orifice in flow:
     Durrieu, Hofmans, Ajello, Boot, Auregan, Hirschberg, JASA 110(4), 2001).
   - high level, no flow: the fundamental of rho v|v| / (2 Cc^2) on the hole velocity amplitude vh is (4 / 3 pi) rho vh / Cc^2
     (derived, the same law docs/RESEARCH_MUFFLERS_2026-11-23.md pass 3 P3-1 gives; Cummings measured 1.6 mm holes at
     120-150 dB to this law). o.vh: the hole velocity amplitude (m/s), 0 = small signal.
   o.lPath: an angled or louvred partition run as its passage: the passage area So over the passage length lPath (the
   nearest plane-wave equivalent: one inertance and one loss; the turning is in the loss coefficient o.K if given). */
function orifice(D, So, t, o = {}) {
  const S = area(D), sig = Math.min(0.999, So / S), n = o.n || 1, dh = Math.sqrt(4 * So / (Math.PI * n)), xi = Math.min(0.8, Math.sqrt(sig / n));
  const le = (o.lPath != null ? o.lPath : t) + 2 * 0.425 * dh * Math.max(0.2, 1 - 1.25 * xi), Cc = o.Cc || 0.61;
  const K = o.K != null ? o.K : (1 / (Cc * sig) - 1) ** 2;
  return (f, g) => { const w = 2 * Math.PI * f, U = Math.abs(o.M || 0) * g.c;   // o.M: the Mach number in the chamber (bore D)
    let R = 0.006 * g.rho * g.c / So;                                                             // linear, per volume velocity
    R += g.rho * U * K / S;                                                                        // mean flow, on the chamber's q
    if (o.vh) R += (4 / (3 * Math.PI)) * g.rho * o.vh / (Cc * Cc) / So;                            // level, on the hole's q
    return m2(ONE, cx(R, w * g.rho * le / So), ZERO, ONE); };
}

/* ---------- packing (equivalent fluid) ----------
   fibre(f, g, sigma, model): normalized characteristic impedance Zm = Z / (rho0 c0) and wavenumber km = k / k0 of a fibre
   bed of flow resistivity sigma (Pa s / m2), in X = rho0 f / sigma:
   - 'db' Delany and Bazley (1970) as restated by Komatsu (2008) and Kirby (2014), with the wavenumber coefficient 0.0978
     (docs/RESEARCH_MUFFLERS_2026-11-23.md pass 2 M1): Zm = 1 + 0.0571 X^-0.754 - j 0.087 X^-0.732,
     km = 1 + 0.0978 X^-0.700 - j 0.189 X^-0.595. Fitted for 0.01 < X < 1.
   - 'roving' the texturized-roving fit the page uses (Selamet et al. 2003, eqs. 22-23, as folded into X by the page's
     fibreProps): Zm = 1 + 0.09534 X^-0.754 - j 0.08504 X^-0.732, km = 1 + 0.16 X^-0.577 - j 0.18897 X^-0.595.
   Allard-Champoux (1992) was the other model the brief named: its constants were not found in any opened source (three
   research passes), so it is not offered. xRange says where X is. */
function fibre(f, g, sigma, model = 'db') {
  const X = g.rho * f / sigma;
  const P = model === 'roving' ? [0.09534, 0.754, 0.08504, 0.732, 0.16, 0.577, 0.18897, 0.595] : [0.0571, 0.754, 0.087, 0.732, 0.0978, 0.700, 0.189, 0.595];
  return { X, Zm: cx(1 + P[0] * Math.pow(X, -P[1]), -P[2] * Math.pow(X, -P[3])), km: cx(1 + P[4] * Math.pow(X, -P[5]), -P[6] * Math.pow(X, -P[7])), xRange: X < 0.01 ? 'below' : X > 1 ? 'above' : 'in' };
}
/* flow resistivity (Pa s / m2) of a fill at bulk density rho (kg/m3) and gas temperature tC: measured fits at 20 C
   (Williams, Kirby, Malecki and Hill, Applied Acoustics 77, 2014: glass 0.616 rho^1.946, basalt 1.939 rho^1.850; the
   page's roving fit 1.316 rho^1.782), or a measured value (o.sigma0, e.g. Kirby 2001's E-glass 30,716 at 120 kg/m3);
   hot: sigma0 (T / 293 K)^0.6 (Williams et al. 2014: the 0.6 law collapsed rock, basalt and E-glass to 500 C). */
function resistivity(material, rho, tC = 20, o = {}) {
  const s0 = o.sigma0 != null ? o.sigma0 : material === 'basalt' ? 1.939 * Math.pow(rho, 1.850) : material === 'glass' ? 0.616 * Math.pow(rho, 1.946) : 1.316 * Math.pow(rho, 1.782);
  return s0 * Math.pow((tC + 273.15) / 293.15, 0.6);
}

/* perforate impedance, normalized by rho0 c0 of the gas, referred to the wall's area (zeta / sigma form):
   - form 'sc' (default without packing): Sullivan and Crocker, [0.006 + j k (t + 0.75 dh)] / sigma (Selamet et al. 1999,
     eq. 68; Dickey et al. 1998), plus Rao and Munjal's grazing-flow resistance 7.337e-3 x 72.23 M (the flow part of their
     7.337e-3 (1 + 72.23 M); Munjal 1987 eq. 3.155; stated range M 0.05-0.2, sigma 3-10 %), as the page's perfZ does.
   - with packing behind (fb from fibre()): the page's perfZ form, end correction 0.425 dh (1 + Zm km) F(sigma), F the mean
     of Ingard's and Fok's interaction functions (Antebas et al. eqs. 32-34 as in the page), same resistances.
   o.R0 overrides the 0.006 (e.g. Lee, Selamet and Huff 2006's fibre-backed 0.023-0.093). */
function perfZ(k, t, dh, sigma, o = {}) {
  const s = sigma, Rm = (o.R0 != null ? o.R0 : 0.006) + 7.337e-3 * 72.23 * Math.abs(o.M || 0);
  if (o.fb) { const F = ((1 - 0.7 * Math.sqrt(s)) + (1 - 1.41 * Math.sqrt(s) + 0.34 * Math.pow(s, 1.5) + 0.07 * Math.pow(s, 2.5))) / 2;
    const end = sc(add(ONE, mul(o.fb.Zm, o.fb.km)), 0.425 * dh * F); return sc(add(cx(Rm, 0), mul(J, sc(add(cx(t, 0), end), k))), 1 / s); }
  return sc(cx(Rm, k * (t + (o.ec != null ? o.ec : 0.75) * dh)), 1 / s);
}

// ---------- small dense complex linear algebra ----------
function solve(Ain, bin) {   // Gaussian elimination with partial pivoting; A n x n (array of rows), b n (or n x m columns as rows of arrays)
  const n = Ain.length, A = Ain.map(r => r.slice()), multi = Array.isArray(bin[0]), B = multi ? bin.map(r => r.slice()) : bin.map(v => [v]), m = B[0].length;
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (abs(A[r][c]) > abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]]; const piv = A[c][c]; if (abs(piv) === 0) throw new Error('singular');
    for (let r = c + 1; r < n; r++) { const fct = div(A[r][c], piv); if (fct.re === 0 && fct.im === 0) continue; for (let k = c; k < n; k++) A[r][k] = sub(A[r][k], mul(fct, A[c][k])); for (let k = 0; k < m; k++) B[r][k] = sub(B[r][k], mul(fct, B[c][k])); } }
  const X = Array.from({ length: n }, () => new Array(m).fill(ZERO));
  for (let r = n - 1; r >= 0; r--) for (let k = 0; k < m; k++) { let s = B[r][k]; for (let q = r + 1; q < n; q++) s = sub(s, mul(A[r][q], X[q][k])); X[r][k] = div(s, A[r][r]); }
  return multi ? X : X.map(r => r[0]);
}
/* eigenvalues of a small complex matrix: Householder reduction to Hessenberg form, then the shifted QR iteration with
   Wilkinson shifts and deflation (Golub and Van Loan, Matrix Computations, 7.4-7.5); eigenvectors by inverse iteration. */
function eig(A0) {
  const n = A0.length, H = A0.map(r => r.slice());
  for (let k = 0; k < n - 2; k++) {   // Householder to Hessenberg
    let al = 0; for (let i = k + 1; i < n; i++) al += abs(H[i][k]) ** 2; al = Math.sqrt(al); if (al === 0) continue;
    const x0 = H[k + 1][k], ph = abs(x0) > 0 ? sc(x0, 1 / abs(x0)) : ONE, v = []; for (let i = 0; i < n; i++) v.push(ZERO);
    v[k + 1] = add(x0, sc(ph, al)); for (let i = k + 2; i < n; i++) v[i] = H[i][k];
    let vn = 0; for (let i = k + 1; i < n; i++) vn += abs(v[i]) ** 2; if (vn === 0) continue;
    for (let j = 0; j < n; j++) { let s = ZERO; for (let i = k + 1; i < n; i++) s = add(s, mul(conj(v[i]), H[i][j])); s = sc(s, 2 / vn); for (let i = k + 1; i < n; i++) H[i][j] = sub(H[i][j], mul(v[i], s)); }
    for (let i = 0; i < n; i++) { let s = ZERO; for (let j = k + 1; j < n; j++) s = add(s, mul(H[i][j], v[j])); s = sc(s, 2 / vn); for (let j = k + 1; j < n; j++) H[i][j] = sub(H[i][j], mul(s, conj(v[j]))); }
  }
  const lam = []; let hi = n - 1, it = 0;
  while (hi >= 0) {
    if (hi === 0) { lam.push(H[0][0]); hi--; continue; }
    let l = hi; while (l > 0 && abs(H[l][l - 1]) > 1e-14 * (abs(H[l][l]) + abs(H[l - 1][l - 1]))) l--;
    if (l === hi) { lam.push(H[hi][hi]); hi--; it = 0; continue; }
    if (++it > 400) throw new Error('eig: no convergence');
    // Wilkinson shift from the trailing 2 x 2
    const a = H[hi - 1][hi - 1], b = H[hi - 1][hi], c = H[hi][hi - 1], d = H[hi][hi], tr = add(a, d), det = sub(mul(a, d), mul(b, c));
    const disc = csqrt(sub(mul(tr, tr), sc(det, 4))), e1 = sc(add(tr, disc), 0.5), e2 = sc(sub(tr, disc), 0.5);
    let mu = abs(sub(e1, d)) < abs(sub(e2, d)) ? e1 : e2; if (it % 11 === 10) mu = add(mu, sc(H[hi][hi - 1], 0.75));   // exceptional shift
    for (let i = l; i <= hi; i++) H[i][i] = sub(H[i][i], mu);
    const G = [];
    for (let i = l; i < hi; i++) {   // Givens QR on the active block
      const x = H[i][i], y = H[i + 1][i], r = Math.hypot(abs(x), abs(y)); if (r === 0) { G.push([ONE, ZERO]); continue; }
      const cg = sc(x, 1 / r), sg = sc(y, 1 / r); G.push([cg, sg]);
      for (let j = i; j < n; j++) { const u = H[i][j], w = H[i + 1][j]; H[i][j] = add(mul(conj(cg), u), mul(conj(sg), w)); H[i + 1][j] = sub(mul(cg, w), mul(sg, u)); }
    }
    for (let i = l; i < hi; i++) { const [cg, sg] = G[i - l];
      for (let j = 0; j <= Math.min(i + 2, hi); j++) { const u = H[j][i], w = H[j][i + 1]; H[j][i] = add(mul(u, cg), mul(w, sg)); H[j][i + 1] = sub(mul(w, conj(cg)), mul(u, conj(sg))); } }
    for (let i = l; i <= hi; i++) H[i][i] = add(H[i][i], mu);
  }
  // eigenvectors: inverse iteration with a shift just off each eigenvalue. Equal tubes (a three-pass at rest) give repeated
  // eigenvalues: within such a cluster each new vector is kept orthogonal to the ones already found (Gram-Schmidt inside the
  // eigenspace), so the modal matrix keeps full rank
  const nrm = Math.max(...A0.map(r => r.reduce((s, v) => s + abs(v), 0))), vecs = [];
  const dot = (a, b) => a.reduce((s, v, i) => add(s, mul(conj(a[i]), b[i])), ZERO);
  lam.forEach((L, idx) => {
    const sh = add(L, cx(nrm * 1e-10, nrm * 1e-10)), Ash = A0.map((r, i) => r.map((v, j) => i === j ? sub(v, sh) : v));
    const clus = vecs.filter((_, q) => abs(sub(lam[q], L)) <= 1e-7 * (nrm + abs(L)));
    let x = A0.map((_, i) => cx(Math.cos(1.7 * i + 0.9 * idx + 0.3), Math.sin(2.3 * i + 1.1 * idx)));
    for (let s = 0; s < 4; s++) { x = solve(Ash, x); clus.forEach(u => { const pr = dot(u, x); x = x.map((v, i) => sub(v, mul(pr, u[i]))); });
      const m = Math.sqrt(x.reduce((q, v) => q + abs(v) ** 2, 0)); x = x.map(v => sc(v, 1 / m)); }
    vecs.push(x); });
  return { lam, vecs };
}

/* ---------- coupled perforated section: N tubes in one cavity ----------
   spec: { tubes: [{ d, dO, sigma, dh, t, M, R0 }], Sc (cavity open area), L (perforated length), pack: null | { sigma, model } }
   Equations per unit length (Sullivan and Crocker 1978; with mean flow in each tube as Selamet et al. 1999 eqs. 14-23,
   the axial momentum of the radial jets neglected; time exp(+j w t)), state per duct [p, w], w = rho0 c u:
     tube j:  j k w + M w' + p' = 0;  j k p + M p' + w' + (4 dO / d^2) g_j = 0,   g_j = (p_j - p_c) / zeta_j
     cavity:  p' = -j k (Zm km) w;     w' = -j k (km / Zm) p + sum_j (pi dO_j / Sc) g_j      (Zm = km = 1 with no packing)
   zeta_j from perfZ (with the packing's fb when packed). Returns the 2(N+1) x 2(N+1) system matrix at f. */
function sectionA(spec, f, g) {
  const N = spec.tubes.length, n = 2 * (N + 1), k = 2 * Math.PI * f / g.c, A = Array.from({ length: n }, () => new Array(n).fill(ZERO));
  const fb = spec.pack ? fibre(f, g, spec.pack.sigma, spec.pack.model) : null, Zk = fb ? mul(fb.Zm, fb.km) : ONE, kZ = fb ? div(fb.km, fb.Zm) : ONE, ic = 2 * N;
  spec.tubes.forEach((tb, j) => {
    const M = tb.M || 0, D = 1 - M * M, zeta = perfZ(k, tb.t, tb.dh, tb.sigma, { M, fb, R0: tb.R0, ec: tb.ec }), y = div(ONE, zeta), aT = 4 * tb.dO / (tb.d * tb.d), aC = Math.PI * tb.dO / spec.Sc;
    const ip = 2 * j, iw = 2 * j + 1;
    // w' = (-j k p + j k M w - aT g) / D ; p' = -j k w - M w'
    const wq = []; for (let q = 0; q < n; q++) wq.push(ZERO);
    wq[ip] = add(wq[ip], cx(0, -k / D)); wq[iw] = add(wq[iw], cx(0, k * M / D)); wq[ip] = sub(wq[ip], sc(y, aT / D)); wq[ic] = add(wq[ic], sc(y, aT / D));
    for (let q = 0; q < n; q++) { A[iw][q] = wq[q]; A[ip][q] = sc(wq[q], -M); } A[ip][iw] = add(A[ip][iw], cx(0, -k));
    // cavity gains aC g_j
    A[ic + 1][ip] = add(A[ic + 1][ip], sc(y, aC)); A[ic + 1][ic] = sub(A[ic + 1][ic], sc(y, aC));
  });
  A[ic][ic + 1] = add(A[ic][ic + 1], sc(mul(J, Zk), -k)); A[ic + 1][ic] = add(A[ic + 1][ic], sc(mul(J, kZ), -k));
  return { A, fb };
}
// modes of a section: z(x) = sum_i c_i v_i exp(lam_i (x - x_ref,i)), x_ref = L for growing modes (Re lam > 0), 0 otherwise,
// so E0 = exp(-lam L) or 1 and EL = 1 or exp(lam L): every exponential is at most 1 (the page's ctwModes rule, for any N)
function sectionModes(spec, f, g) {
  const { A, fb } = sectionA(spec, f, g), { lam, vecs } = eig(A), L = spec.L;
  const md = lam.map((l, i) => { const grow = l.re > 0; return { lam: l, v: vecs[i], E0: grow ? cexp(sc(l, -L)) : ONE, EL: grow ? ONE : cexp(sc(l, L)) }; });
  return { md, fb, A };
}
// a plain (unperforated) stretch of a multi-duct section: each duct on its own, the cavity with its packing. Returns the
// n x n matrix P with z(x0) = P z(x0 + l) (block diagonal, analytic), in [p, w] per duct
function plainP(spec, l, f, g) {
  const N = spec.tubes.length, n = 2 * (N + 1), k = 2 * Math.PI * f / g.c, P = Array.from({ length: n }, () => new Array(n).fill(ZERO));
  const blk = (i, kd1, kd2, Zr) => {   // waves exp(-j kd1 x) down, exp(+j kd2 x) up; Zr = p / w of the down wave
    const ia = cexp(mul(J, sc(kd1, l))), ib = cexp(neg(mul(J, sc(kd2, l)))), s = sc(add(ia, ib), 0.5), d = sc(sub(ia, ib), 0.5);
    P[i][i] = s; P[i][i + 1] = mul(d, Zr); P[i + 1][i] = div(d, Zr); P[i + 1][i + 1] = s; };
  spec.tubes.forEach((tb, j) => { const M = tb.M || 0; blk(2 * j, cx(k / (1 + M)), cx(k / (1 - M)), ONE); });
  const fb = spec.pack ? fibre(f, g, spec.pack.sigma, spec.pack.model) : null, km = fb ? sc(fb.km, k) : cx(k), Zr = fb ? fb.Zm : ONE;
  blk(2 * N, km, km, Zr);
  return P;
}
const matMul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, q) => add(s, mul(v, B[q][j])), ZERO)));
const rowMul = (r, P) => P[0].map((_, j) => r.reduce((s, v, q) => add(s, mul(v, P[q][j])), ZERO));
function matInv(P) { const n = P.length, I = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? ONE : ZERO)); return solve(P, I); }

/* a perforated section inside a shell, as one 2 x 2 element of the chain (concentric resonator, packed straight-through,
   or a plug muffler's halves are built from this). c: { d core ID, dO core OD (porosity basis), D shell ID, L perforated
   length, l0 / l1 unperforated core at each end inside the shell (the annulus continues there as a closed duct),
   sigma, dh, t, M, pack: { sigma, model } | null, R0, ec }. The annulus ends are rigid (w_c = 0). TL-ready: returns T
   in [p, q] of the core. */
function perforated(c) {
  return (f, g) => {
    const spec = { tubes: [{ d: c.d, dO: c.dO || c.d, sigma: c.sigma, dh: c.dh, t: c.t, M: c.M || 0, R0: c.R0, ec: c.ec }], Sc: area(c.D) - area(c.dO || c.d), L: c.L, pack: c.pack || null };
    const { md } = sectionModes(spec, f, g);
    const P0 = c.l0 > 0 ? plainP(spec, c.l0, f, g) : null, P1i = c.l1 > 0 ? matInv(plainP(spec, c.l1, f, g)) : null;
    // rows on the outer faces: core p(0), core w(0), cavity w(0) = 0, cavity w(L) = 0; unknowns c_i
    const at0 = r => { const rr = P0 ? rowMul(r, P0) : r; return md.map(q => mul(rr.reduce((s, v, i) => add(s, mul(v, q.v[i])), ZERO), q.E0)); };
    const atL = r => { const rr = P1i ? rowMul(r, P1i) : r; return md.map(q => mul(rr.reduce((s, v, i) => add(s, mul(v, q.v[i])), ZERO), q.EL)); };
    const e = i => [0, 1, 2, 3].map(j => j === i ? ONE : ZERO);
    const Msys = [at0(e(0)), at0(e(1)), at0(e(3)), atL(e(3))], out = [atL(e(0)), atL(e(1))];
    const X = solve(Msys, [[ONE, ZERO], [ZERO, ONE], [ZERO, ZERO], [ZERO, ZERO]]);   // columns: [p,w](0) = [1,0], [0,1]
    const F = [0, 1].map(col => out.map(r => r.reduce((s, v, i) => add(s, mul(v, X[i][col])), ZERO)));   // F[col] = [pL, wL]
    // forward map [p0; w0] -> [pL; wL] is [[F0p, F1p], [F0w, F1w]]; T = inverse; then to q = S w / (rho c)
    const Fw = m2(F[0][0], F[1][0], F[0][1], F[1][1]), T = m2inv(Fw), Zc = g.rho * g.c / area(c.d);
    return m2(T[0], sc(T[1], Zc), sc(T[2], 1 / Zc), T[3]);
  };
}

/* packed straight-through with a locally reacting liner: each element of the core's wall sees only the fibre layer behind
   it, radial waves in a cylindrical layer of equivalent fluid (km, Zm) between the perforate (r1) and the rigid shell (r2),
   no axial wave in the packing. The layer's impedance at r1 comes from p'' + p'/r + (k km)^2 p = 0 integrated from the shell
   (p = 1, p' = 0) inward (fourth-order Runge-Kutta, 200 steps): Z = -j w rho_e p / p' at r1, rho_e = rho0 Zm km. The core is
   then one duct with the wall admittance: Gamma^2 = k^2 - j k (4 dO / d^2) / (zeta_perf + Z / rho0 c), characteristic
   p / w = k / Gamma (from the tube equations of sectionA with p_c = 0; no mean flow in the core waves, the perforate's
   grazing-flow resistance kept). The "point-reacting" approximation Kirby (JSV 243, 2001) set against the bulk-reacting
   (two-duct) model; it suits a thick, resistive fill where the axial wave in the fibre dies out. c: as perforated(), pack
   required. */
function layerZ(f, g, r1, r2, pk) {
  const fb = fibre(f, g, pk.sigma, pk.model), k = 2 * Math.PI * f / g.c, kap = sc(fb.km, k), k2 = mul(kap, kap), N = 200, h = (r1 - r2) / N;
  let p = ONE, q = ZERO, r = r2;   // q = dp/dr
  const F = (r, p, q) => [q, sub(neg(sc(q, 1 / r)), mul(k2, p))];
  for (let i = 0; i < N; i++) { const a = F(r, p, q), b = F(r + h / 2, add(p, sc(a[0], h / 2)), add(q, sc(a[1], h / 2))), c2 = F(r + h / 2, add(p, sc(b[0], h / 2)), add(q, sc(b[1], h / 2))), d = F(r + h, add(p, sc(c2[0], h)), add(q, sc(c2[1], h)));
    p = add(p, sc(add(add(a[0], sc(b[0], 2)), add(sc(c2[0], 2), d[0])), h / 6)); q = add(q, sc(add(add(a[1], sc(b[1], 2)), add(sc(c2[1], 2), d[1])), h / 6)); r += h; }
  const wre = mul(cx(0, -2 * Math.PI * f * g.rho), mul(fb.Zm, fb.km));   // -j w rho_e
  return { Z: div(mul(wre, p), q), fb };   // outward wall impedance at r1 (Pa s / m), radial velocity outward
}
function packedLocal(c) {
  return (f, g) => {
    const k = 2 * Math.PI * f / g.c, { Z, fb } = layerZ(f, g, (c.dO || c.d) / 2, c.D / 2, c.pack), zp = perfZ(k, c.t, c.dh, c.sigma, { M: c.M || 0, fb, R0: c.R0 });
    const zt = add(zp, sc(Z, 1 / (g.rho * g.c))), G2 = sub(cx(k * k), mul(cx(0, k * 4 * (c.dO || c.d) / (c.d * c.d)), div(ONE, zt))), G = csqrt(G2);
    const Gm = G.im > 0 ? neg(G) : G;   // the decaying root (Im < 0 for exp(-j Gamma x))
    const Zw = div(cx(k), Gm), Zc = g.rho * g.c / area(c.d), L = c.L + (c.l0 || 0) + (c.l1 || 0);
    const cs = sc(add(cexp(mul(J, sc(Gm, L))), cexp(neg(mul(J, sc(Gm, L))))), 0.5), sn = sc(sub(cexp(mul(J, sc(Gm, L))), cexp(neg(mul(J, sc(Gm, L))))), 0.5);   // cos, j sin
    return m2(cs, sc(mul(sn, Zw), Zc), sc(div(sn, Zw), 1 / Zc), cs);
  };
}

/* the packed layer's own plane-wave limit (derived this round, docs/MUFFLER_1_2026-11-27.md 2.4): the lowest f at which the
   fibre layer between core and shell is a quarter-wavelength thick, h = c / (4 f Re(km)), h = (D - dO) / 2. Above it the
   pressure is no longer uniform across the layer and neither the bulk-reacting two-duct model nor the locally reacting one
   holds (C07 flattens above about 1.15 kHz and turns down above 1.5 kHz, C08's 100 kg/m3 cans peak near 1.45 kHz and its 200 kg/m3
   can near 950 Hz; the rule gives 1.24, 1.13 and 0.82 kHz: 15-25 % below the measured turn-downs, on the safe side). */
function packedLimit(g, c) {
  const h = (c.D - (c.dO || c.d)) / 2; let f = g.c / (4 * h);
  for (let i = 0; i < 30; i++) { const fb = fibre(f, g, c.pack.sigma, c.pack.model); f = g.c / (4 * h * fb.km.re); }
  return f;
}

/* the three-pass muffler (Selamet, Easwaran and Falkowski, JASA 105(3), 1999, the network of section III; also Dickey et al.
   1998 / 2000): inlet tube T1, pass tube T2 (flow reversed), outlet tube T3 through one shared centre cavity between two
   baffles, perforated over L with unperforated lengths l0 / l1 at each end inside the cavity; left end chamber (length lE,
   T2 and T3 open into it, T1 passes through), right end chamber (rE, T1 and T2 open, T3 passes through). Tube mouths are
   lengthened through the baffle tb plus Ingard's 0.425 d (1 - 1.25 d / Deff), Deff = sqrt(D^2 - dO^2) (Selamet eq. 40).
   End chambers: closed ducts of the shell area less one tube, Y = j (A / rho c) tan(k l) (Selamet eq. 37). c: { d, dO, D,
   L, l0, l1, tb, lE, rE, sigma, dh, t, M (in each tube, T2 reversed), pack } */
function threePass(c) {
  return (f, g) => {
    const tube = s => ({ d: c.d, dO: c.dO, sigma: c.sigma, dh: c.dh, t: c.t, M: s * (c.M || 0), R0: c.R0, ec: c.ec });
    const spec = { tubes: [tube(1), tube(-1), tube(1)], Sc: area(c.D) - 3 * area(c.dO), L: c.L, pack: c.pack || null };
    const { md } = sectionModes(spec, f, g), n = 8, k = 2 * Math.PI * f / g.c;
    const P0 = c.l0 > 0 ? plainP(spec, c.l0, f, g) : null, P1i = c.l1 > 0 ? matInv(plainP(spec, c.l1, f, g)) : null;
    const coef = (r, end) => { const rr = end ? (P1i ? rowMul(r, P1i) : r) : (P0 ? rowMul(r, P0) : r); return md.map(q => mul(rr.reduce((s, v, i) => add(s, mul(v, q.v[i])), ZERO), end ? q.EL : q.E0)); };
    const e = i => Array.from({ length: n }, (_, j) => j === i ? ONE : ZERO), comb = (a, b, sa = ONE, sb = ONE) => a.map((v, i) => add(mul(sa, v), mul(sb, b[i])));
    const Deff = Math.sqrt(c.D * c.D - c.dO * c.dO), lm = c.tb + 0.425 * c.d * (1 - 1.25 * c.d / Deff);
    // a tube's mouth state from its cavity-face state through the plain length lm: T(lm) in [p, w] (lossless, the tube's M)
    const mouth = (M, toward) => { const T = duct(lm, c.d, { M, loss: false })(f, g), Zc = g.rho * g.c / area(c.d); const Tw = m2(T[0], sc(T[1], 1 / Zc * 1), sc(T[2], Zc), T[3]);
      return toward === 'up' ? Tw : m2inv(Tw); };   // up: state further upstream (x < 0) = Tw x face state; down: x > L, = Tw^-1 x face state
    // rows giving a tube's mouth p and w (pressure units) in terms of its face state components ip, iw
    const mrow = (j, Tm) => { const ip = 2 * j, iw = ip + 1; return [comb(e(ip), e(iw), Tm[0], Tm[1]), comb(e(ip), e(iw), Tm[2], Tm[3])]; };
    const Ach = area(c.D) - area(c.dO), Ytl = l => mul(J, ctan(cx(k * l, 0)));   // Y (rho c / A) normalised: w_into_chamber = j tan(k l) p (pressure units, chamber area)
    const Sr = area(c.d) / Ach;   // a tube's w over the chamber's: volume flow S_t w_t / (rho c) into A_ch -> chamber w = S_t / A_ch w_t
    // left chamber: T2 mouth (T2 flows -x: its x = 0 face, mouth upstream at x < 0 in the cavity frame) and T3 mouth (x = 0 face)
    const [p2L, w2L] = mrow(1, mouth(-(c.M || 0), 'up')), [p3L, w3L] = mrow(2, mouth(c.M || 0, 'up'));
    const [p1R, w1R] = mrow(0, mouth(c.M || 0, 'down')), [p2R, w2R] = mrow(1, mouth(-(c.M || 0), 'down'));
    const rows = [], rhs = [];
    // cavity walls
    rows.push(coef(e(7), false)); rhs.push([ZERO, ZERO]); rows.push(coef(e(7), true)); rhs.push([ZERO, ZERO]);
    // left chamber: p2 = p3; flow into the chamber = -(S w2 + S w3) / A (x < 0 side) = Y p
    rows.push(comb(coef(p2L, false), coef(p3L, false), ONE, cx(-1))); rhs.push([ZERO, ZERO]);
    rows.push(comb(comb(coef(w2L, false), coef(w3L, false), cx(-Sr), cx(-Sr)), coef(p2L, false), ONE, neg(Ytl(c.lE)))); rhs.push([ZERO, ZERO]);
    // right chamber: p1 = p2; flow in = (S w1 + S w2) / A = Y p
    rows.push(comb(coef(p1R, true), coef(p2R, true), ONE, cx(-1))); rhs.push([ZERO, ZERO]);
    rows.push(comb(comb(coef(w1R, true), coef(w2R, true), cx(Sr), cx(Sr)), coef(p1R, true), ONE, neg(Ytl(c.rE)))); rhs.push([ZERO, ZERO]);
    // inlet: T1 face state at x = 0 = given basis (the plain run through the left chamber is chained outside)
    rows.push(coef(e(0), false)); rhs.push([ONE, ZERO]); rows.push(coef(e(1), false)); rhs.push([ZERO, ONE]);
    const X = solve(rows, rhs);
    const F = [0, 1].map(col => [coef(e(4), true), coef(e(5), true)].map(r => r.reduce((s, v, i) => add(s, mul(v, X[i][col])), ZERO)));
    const Fw = m2(F[0][0], F[1][0], F[0][1], F[1][1]), T = m2inv(Fw), Zc = g.rho * g.c / area(c.d);
    let Tq = m2(T[0], sc(T[1], Zc), sc(T[2], 1 / Zc), T[3]);
    // T1's plain run through the left chamber and baffle, T3's through the right (lossless, convected)
    Tq = m2mul(m2mul(duct(c.lE + c.tb, c.d, { M: c.M || 0, loss: false })(f, g), Tq), duct(c.rE + c.tb, c.d, { M: c.M || 0, loss: false })(f, g));
    return Tq;
  };
}

// ---------- chain, TL, limits ----------
const chain = els => (f, g) => els.reduce((T, e) => m2mul(T, e(f, g)), I2());
/* transmission loss between an inlet pipe d1 and an outlet pipe d2 with an anechoic end: the incident wave over the
   transmitted (Munjal 1987 eq. 2.65 with the mean-flow factors; equal pipes and Mach: 20 log10 |(T11 + T12/Z + Z T21 + T22) / 2|) */
function TL(T, g, d1, d2 = d1) {
  const Z1 = g.rho * g.c / area(d1), Z2 = g.rho * g.c / area(d2);
  const r = add(add(T[0], sc(T[1], 1 / Z2)), add(sc(T[2], Z1), sc(T[3], Z1 / Z2)));
  return 20 * Math.log10(abs(r) / 2) + 10 * Math.log10(Z2 / Z1);   // (Z2 / Z1 term: unequal pipes; 0 for equal)
}
/* first cross mode of a case (the plane-wave limit). Round: 1.8412 c / (pi D), the first diametral mode, excited by any
   off-centre pipe; with both pipes on the axis only axisymmetric modes are driven and the first is the radial one,
   3.8317 c / (pi D) (Selamet and Radavich 1997 state 2,737 Hz for their 153.18 mm chamber at 343.7 m/s: 3.8317 c / pi D).
   Flat oval or rectangle of width W: about c / (2 W) (the rectangle's first mode across the width; for a circle the same
   rule is 15 % below the exact value, on the safe side). Above it the 1-D result is flagged, not corrected: no published
   correction for a general case was found (Selamet and Radavich measured the TL rising above the 1-D domes there). */
const crossMode = (g, cs) => cs.shape === 'round' ? (cs.axisym ? 3.8317 : 1.8412) * g.c / (Math.PI * cs.D) : g.c / (2 * cs.W);

/* a chamber of bore D and length L between pipes of bore d, with the inlet tube run la into it and the outlet tube run lb
   back from the far end (0 = flush): the pockets between each tube and the shell are closed tubes of the annulus area seen at
   the tube's mouth, each lengthened by 0.6 a of the tube (Selamet and Ji 1999's end correction, the page's pocketStub), the
   open middle a duct of the chamber's bore (Munjal 1987, 2.13-2.14 and 3.7). Mean flow: the steps' losses, M in the pipe. */
function chamber(d, D, L, o = {}) {
  const la = o.la || 0, lb = o.lb || 0, Mp = o.M || 0, Mc = Mp * area(d) / area(D), San = area(D) - area(d), els = [];
  els.push(step(d, D, { M: Mp, K: la > 0 ? 1 : undefined }));
  if (la > 0) els.push(shunt(closedTubeY(San, la + 0.3 * d)));
  els.push(duct(L - la - lb, D, { M: Mc, loss: o.loss }));
  if (lb > 0) els.push(shunt(closedTubeY(San, lb + 0.3 * d)));
  els.push(step(D, d, { M: Mp }));
  return chain(els);
}
/* flow-reversal chamber: the pipe enters one end wall and the gas turns round and leaves by a second pipe through the same
   wall (or the tubes end at a baffle with the end chamber beyond): at low frequency a node with the chamber as a closed tube
   of its area less the tubes passing through, seen from the mouths (Munjal 1987, 3.7; Selamet et al. 1999 eq. 37; the
   page's reverse-flow can). Mean flow: one dynamic head in and half out (Munjal 1987, Table 3.1, as the page's mufElems),
   on the pipe speed. Above the first cross mode a 90-degree offset outlet acts as a side branch (Selamet and Ji 1998,
   analytic and BEM only): not modelled. */
function reversal(D, L, d, o = {}) {
  const A = area(D) - (o.nPass || 0) * area(o.dPass || d), Mp = o.M || 0;
  return chain([step(d, d, { M: Mp, K: 1.5 }), shunt(closedTubeY(A, L + (o.ec || 0)))]);
}
module.exports = { cx, add, sub, mul, div, sc, abs, cexp, csqrt, ctan, J, ONE, ZERO, m2, m2mul, m2inv, I2, area, gasAt, wallAlpha,
  duct, step, shunt, series, closedTubeY, helmholtzY, orifice, fibre, resistivity, perfZ, solve, eig, sectionA, sectionModes, plainP,
  perforated, packedLocal, layerZ, packedLimit, threePass, chain, TL, crossMode, chamber, reversal };
