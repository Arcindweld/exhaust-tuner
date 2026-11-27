// scheme16.js (round sixteen, item 1c; round thirteen's scheme13.js with round sixteen's reconstructions in patches16.js): the solver's own scheme on cases with a known answer. The page's kernel (wsFactory) is
// loaded in Node unchanged; its makePipe, stepPipe, junction and openEnd are driven here with boundaries of this script's own:
//   - a driven end: an incoming plane wave p+ = A sin(w t) of small amplitude (linear acoustics), the outgoing wave leaving freely
//     (the characteristic split p' = p+ + p-, u' = (p+ - p-) / (rho c), with the end cell's outgoing p- = (p' - rho c u') / 2);
//   - an anechoic end: the arriving wave leaves, nothing comes back (p' = p+, u' = p+ / (rho c)).
// The gas is the kernel's constant one (gamma 1.35, R 287) at 700 K, 101,325 Pa, still; the wall at the gas temperature (no
// heat flow); friction is the kernel's (it is on u |u| and negligible at these amplitudes). No wall-loss term (the scheme alone).
// The time step is dt = CFL dx / c (the page's runSpeed: 0.8 x the smallest cell anywhere over the fastest wave anywhere, so a
// system's short pieces set it for every pipe: CFL here is the Courant number the pipe's own cells then run at).
// MODE=pipe : a 3 m (118 in), 60 mm pipe, driven at one end, anechoic at the other: the transmitted amplitude at the far
//             face against A (analytic: A, no loss) -> the scheme's loss in dB per metre and per wavelength, at each cell size,
//             frequency, limiter and Courant number.
// MODE=ring : the same pipe closed at one end (the kernel's wallEnd) and open at the other (the kernel's openEnd: a
//             pressure-release end, and with the radiating end of Silva et al. as the Sound tab runs it), rung by the driven
//             wave for a while and then let go: each mode's decay rate -> Q, against the analytic Q (infinite for the
//             pressure-release end; for the radiating end w L / (c (-ln |R|)) with |R| the fit's own at the mode).
// MODE=chamber : an expansion chamber (60 mm pipe, 180 mm x 300 mm chamber, the kernel's step junctions), driven / anechoic:
//             the transmission loss against the analytic plane-wave value 10 log10(1 + (m - 1/m)^2 sin^2(k l) / 4).
// MODE=entropy : a temperature wave carried by a mean flow (U m/s, LEN m): the scheme's loss of entropy waves (analytic: none).
//   MODE=pipe|ring|chamber|entropy [U=30] [LEN=1] [NOFRIC=1] [PATCH=<patches13.js name>] [DX=0.04,0.02,0.01,0.005] [CFL=0.8,0.4,0.2] [LIM=mc,minmod] [F=125,250,500,1000,2000] node tools/sound/r13/scheme13.js
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(ROOT, process.env.PAGE || path.join('web', 'index.html')), 'utf8');
let KSRC = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
// NOFRIC=1: the kernel's wall friction (and with it the Reynolds-analogy wall heat) off in this copy, so the analytic answer is exactly no loss
if (process.env.NOFRIC) { if (KSRC.split('const FANNING=0.005;').length !== 2) throw new Error('FANNING not found'); KSRC = KSRC.replace('const FANNING=0.005;', 'const FANNING=0;'); }
if (process.env.PATCH) { for (const [a, b] of require('./patches16.js')[process.env.PATCH]) { if (KSRC.split(a).length !== 2) throw new Error('patch text not found once: ' + a.slice(0, 80)); KSRC = KSRC.replace(a, b); } }
const WS = new Function(KSRC + '\nreturn wsFactory();')();
const GAM = WS.GAM, RG = WS.RG, G1 = GAM - 1, PA = WS.PATM, T0 = 700, R0 = PA / (RG * T0), C0 = Math.sqrt(GAM * PA / R0), Z0 = R0 * C0;
const list = (k, d) => (process.env[k] || d).split(',').map(s => isNaN(+s) ? s : +s);
const DXS = list('DX', '0.04,0.02,0.01,0.005'), CFLS = list('CFL', '0.8,0.4,0.2'), LIMS = list('LIM', 'mc,minmod'), FS = list('F', '125,250,500,1000,2000');
const AMP = +(process.env.AMP || 100), MODE = process.env.MODE || 'pipe';
const pipe = (L, d, dx, lim) => { const A = Math.PI / 4 * d * d, P = WS.makePipe({ L, dx, area: () => A, T0, Tw: T0 }); P.slope = WS.LIMITERS[lim]; WS.prim(P); return P; };
const setFlux = (P, j, p, u) => { const r = R0 + (p - PA) / (C0 * C0), E = p / G1 + 0.5 * r * u * u, af = P.Af[j]; P.f1[j] = r * u * af; P.f2[j] = (r * u * u + p) * af; P.f3[j] = u * (E + p) * af; P.f4[j] = r * u * af; };
// the driven left end (incoming wave pin(t)), the anechoic right end; each records its face pressure
const driven = (pin, log) => P => { const pp = P.p[0] - PA, pm = 0.5 * (pp - Z0 * P.u[0]), a = pin(), pf = a + pm, uf = (a - pm) / Z0; setFlux(P, 0, PA + pf, uf); if (log) log.push(pf); };
const anech = log => P => { const i = P.n - 1, pp = P.p[i] - PA, pq = 0.5 * (pp + Z0 * P.u[i]); setFlux(P, P.n, PA + pq, pq / Z0); if (log) log.push(pq); };
// amplitude of a sampled record at w over its last nper periods (least squares on sin, cos and a constant)
const fit = (y, t, w, t0) => { let s = 0, c = 0, ss = 0, cc = 0, sc = 0, n = 0, m = 0; for (let i = 0; i < y.length; i++) if (t[i] >= t0) { m += y[i]; n++; } m /= n;
  for (let i = 0; i < y.length; i++) if (t[i] >= t0) { const a = Math.sin(w * t[i]), b = Math.cos(w * t[i]), v = y[i] - m; s += v * a; c += v * b; ss += a * a; cc += b * b; sc += a * b; }
  const det = ss * cc - sc * sc, A = (s * cc - c * sc) / det, B = (c * ss - s * sc) / det; return Math.hypot(A, B); };
const out = { mode: MODE, gas: { T_K: T0, c_m_s: +C0.toFixed(1), rho: +R0.toFixed(4) }, amp_Pa: AMP, rows: [] };
const t0all = Date.now();
if (MODE === 'pipe') {
  const L = 3.0, d = 0.06;
  for (const lim of LIMS) for (const dx of DXS) for (const cfl of CFLS) for (const f of FS) {
    const P = pipe(L, d, dx, lim), w = 2 * Math.PI * f, dt = cfl * P.dx / C0, tEnd = L / C0 + Math.max(12 / f, 0.03), tFit = L / C0 + Math.max(4 / f, 0.01);
    const yR = [], tt = []; let t = 0; P.left = driven(() => AMP * Math.sin(w * (t + 0.5 * dt)) * Math.min(1, t * f / 2)); P.right = anech(yR);
    const t1 = Date.now(); while (t < tEnd) { WS.prim(P); tt.push(t + 0.5 * dt - L / C0); WS.stepPipe(P, dt); t += dt; }
    const a = fit(yR, tt, w, tFit - L / C0), dB = 20 * Math.log10(AMP / a), lam = C0 / f;
    out.rows.push({ lim, dx, cellsPerWavelength: +(lam / P.dx).toFixed(1), cfl, f, amp: +a.toFixed(4), loss_dB: +dB.toFixed(4), dB_per_m: +(dB / L).toFixed(4), dB_per_wavelength: +(dB / L * lam).toFixed(5), s: (Date.now() - t1) / 1000 });
    console.error(lim, dx, cfl, f, 'loss', dB.toFixed(3), 'dB over 3 m');
  }
}
if (MODE === 'chamber') {
  const d = 0.06, D = 0.18, lc = 0.3, L1 = 1.0, L2 = 1.0, m = (D * D) / (d * d);
  for (const lim of LIMS) for (const dx of DXS) for (const cfl of CFLS) for (const f of FS) {
    const a1 = pipe(L1, d, dx, lim), ch = pipe(lc, D, dx, lim), a2 = pipe(L2, d, dx, lim), w = 2 * Math.PI * f, dmin = Math.min(a1.dx, ch.dx, a2.dx), dt = cfl * dmin / C0;
    const yR = [], tt = []; let t = 0; a1.left = driven(() => AMP * Math.sin(w * (t + 0.5 * dt)) * Math.min(1, t * f / 2)); a1.right = () => {}; ch.left = () => {}; ch.right = () => {}; a2.left = () => {}; a2.right = anech(yR);
    const tEnd = (L1 + lc + L2) / C0 + Math.max(16 / f, 0.06), tFit = tEnd - Math.max(6 / f, 0.025), lag = (L1 + lc + L2) / C0;
    const stepAll = () => { [a1, ch, a2].forEach(WS.prim); WS.junction(a1, ch); WS.junction(ch, a2); [a1, ch, a2].forEach(P => WS.stepPipe(P, dt)); };
    // stepPipe calls P.left / P.right itself; the junctions fill the joined ends' fluxes before it: keep those, the no-op ends leave them
    while (t < tEnd) { tt.push(t + 0.5 * dt - lag); stepAll(); t += dt; }
    const at = fit(yR, tt, w, tFit - lag), TL = 20 * Math.log10(AMP / at), k = w / C0, TLa = 10 * Math.log10(1 + 0.25 * Math.pow(m - 1 / m, 2) * Math.pow(Math.sin(k * lc), 2));
    out.rows.push({ lim, dx, cfl, f, chamberCells: ch.n, TL_dB: +TL.toFixed(3), TL_analytic_dB: +TLa.toFixed(3), diff_dB: +(TL - TLa).toFixed(3) });
    console.error('chamber', lim, dx, cfl, f, 'TL', TL.toFixed(2), 'analytic', TLa.toFixed(2));
  }
}
if (MODE === 'ring') {
  // closed at x = 0, open at x = L: quarter-wave modes f_n = (2n - 1) c / (4 L). Rung by a short pressure pulse at the closed end
  // (the start state), then the open end's face flow is recorded; each mode's decay from the envelope of a band-passed record
  const L = 2.0, d = 0.06, a = d / 2, RAD = process.env.RAD || 'none';
  for (const lim of LIMS) for (const dx of DXS) for (const cfl of CFLS) {
    const P = pipe(L, d, dx, lim); for (let i = 0; i < P.n; i++) { const x = (i + 0.5) * P.dx, dp = AMP * Math.exp(-Math.pow(x / 0.05, 2)); P.q1[i] += dp / (C0 * C0) * P.A[i]; P.q3[i] += dp / G1 * P.A[i]; }
    P.left = WS.wallEnd(-1); P.right = WS.openEnd(+1, PA, T0, 1, RAD === 'none' ? null : RAD); const dt = cfl * P.dx / C0, tEnd = 0.6, y = [], tt = []; let t = 0;
    while (t < tEnd) { WS.prim(P); WS.stepPipe(P, dt); y.push(P.f1[P.n]); tt.push(t); t += dt; }
    const modes = [];
    for (let n = 1; n <= 8; n++) { const fn = (2 * n - 1) * C0 / (4 * L), w = 2 * Math.PI * fn;
      // complex demodulation in windows of 10 periods; ln |amplitude| against time -> sigma
      const win = 10 / fn, pts = []; for (let ts = 0.05; ts + win < tEnd; ts += win / 2) { let re = 0, im = 0, cnt = 0; for (let i = 0; i < y.length; i++) if (tt[i] >= ts && tt[i] < ts + win) { re += y[i] * Math.cos(w * tt[i]); im += y[i] * Math.sin(w * tt[i]); cnt++; } pts.push([ts + win / 2, Math.log(Math.hypot(re, im) / cnt)]); }
      const N = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / N, my = pts.reduce((s, p) => s + p[1], 0) / N, sl = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
      const sig = -sl, Q = w / (2 * sig);
      let Qa = null; if (RAD !== 'none') { const [n1, d1, d2] = WS.ENDRAD[RAD], s = { re: 0, im: w * a / C0 }; const num = { re: 1, im: n1 * s.im }, den = { re: 1 - d2 * s.im * s.im, im: d1 * s.im }, R = Math.hypot(num.re, num.im) / Math.hypot(den.re, den.im); Qa = w * L / (C0 * (-Math.log(R))); }
      modes.push({ n, f: +fn.toFixed(1), cellsPerWavelength: +(C0 / fn / P.dx).toFixed(1), sigma: +sig.toFixed(3), Q: +Q.toFixed(1), Q_analytic: Qa == null ? 'infinite (no loss)' : +Qa.toFixed(1), numerical_dB_per_m: +(sig * 20 / Math.LN10 / C0).toFixed(4) }); }
    out.rows.push({ lim, dx, cfl, rad: RAD, modes }); console.error('ring', lim, dx, cfl, RAD, modes.map(m => m.f.toFixed(0) + ':Q' + m.Q).join(' '));
  }
}
if (MODE === 'entropy') {
  // an entropy (temperature) wave carried by a mean flow U: the inlet face holds p = 101,325 Pa and u = U and a gas temperature
  // T0 (1 + eps sin w t) (so a density wave, no pressure wave: a pure contact, Toro ch. 3), the outlet lets everything leave
  // (its face takes the end cell's state). Analytic: the wave arrives unchanged (the walls at the mean gas temperature and the
  // friction are the only physics here, and both are negligible at eps 1 %): its amplitude at the outlet over the inlet's -> the
  // scheme's own loss for entropy waves. The time step is the acoustic one, CFL dx / (c + U), as in the engine runs, so the
  // entropy wave runs at a Courant number of CFL U / (c + U).
  const L = +(process.env.LEN || 1.0), d = 0.06, U = +(process.env.U || 30), eps = 0.01;
  for (const lim of LIMS) for (const dx of DXS) for (const cfl of CFLS) for (const f of FS) {
    const P = pipe(L, d, dx, lim), w = 2 * Math.PI * f, dt = cfl * P.dx / (C0 + U); let t = 0;
    for (let i = 0; i < P.n; i++) { P.q2[i] = P.q1[i] * U; P.q3[i] += 0.5 * P.q1[i] * U * U; } WS.prim(P);
    P.left = Q => { const T = T0 * (1 + eps * Math.sin(w * (t + 0.5 * dt))), r = PA / (RG * T), E = PA / G1 + 0.5 * r * U * U, af = Q.Af[0]; Q.f1[0] = r * U * af; Q.f2[0] = (r * U * U + PA) * af; Q.f3[0] = U * (E + PA) * af; Q.f4[0] = r * U * af; };
    P.right = Q => { const i = Q.n - 1, r = Q.r[i], u = Q.u[i], p = Q.p[i], E = p / G1 + 0.5 * r * u * u, af = Q.Af[Q.n]; Q.f1[Q.n] = r * u * af; Q.f2[Q.n] = (r * u * u + p) * af; Q.f3[Q.n] = u * (E + p) * af; Q.f4[Q.n] = r * u * af; };
    const lag = L / U, tEnd = lag + Math.max(10 / f, 0.05), tFit = lag + Math.max(3 / f, 0.02), y = [], tt = [];
    while (t < tEnd) { WS.prim(P); const i = P.n - 1; y.push(P.p[i] / (RG * P.r[i]) - T0); tt.push(t); WS.stepPipe(P, dt); t += dt; }
    const a = fit(y, tt, w, tFit), dB = 20 * Math.log10(eps * T0 / a), lamS = U / f;
    out.rows.push({ lim, dx, cfl, U, L, f, entropyWavelength_mm: +(lamS * 1000).toFixed(1), cellsPerEntropyWavelength: +(lamS / P.dx).toFixed(1), courantEntropy: +(cfl * U / (C0 + U)).toFixed(4), amp_K: +a.toFixed(4), loss_dB: +dB.toFixed(3) });
    console.error('entropy', lim, dx, cfl, 'U', U, 'f', f, 'cells/lambda', (lamS / P.dx).toFixed(1), 'loss', dB.toFixed(2), 'dB over', L, 'm');
  }
}
out.seconds = (Date.now() - t0all) / 1000;
console.log(JSON.stringify(out, null, 1));
