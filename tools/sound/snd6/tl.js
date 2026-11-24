// tl.js (round six) - a numerical two-station transmission-loss test of the page's own wave-solver elements (pipes with
// sudden area steps through the solver's junction, lumped side volumes through branchOf / branchStep), the way the
// published tests measured TL with an anechoic end: a small right-going pulse in a long quiet inlet pipe, the incident
// wave p+ = (p' + rho c u') / 2 at a station upstream, the transmitted p+ at a station downstream, both pipes long enough
// that nothing reflected from either far end comes back inside the window (an anechoic end in time). The scheme's own
// loss and the travel are taken out by a straight-pipe reference run with the same stations:
//   TL(f) = 20 log10 | T_ref(f) / T(f) |,  T = P+(downstream) / P+(upstream).
//   node tools/sound/snd6/tl.js CASE [--dx 0.01] [--amp 10] [--cc 1]       (CASE: c01 c02 c03 c04 c05 c06 or all)
// Prints JSON: per case the model TL at the case file's frequencies against the measured values and the tolerance.
const L = require('../irregular/lib.js'), WS = L.WS, fs = require('fs'), path = require('path');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const DXG = +opt('--dx', 0.01), AMP = +opt('--amp', 10), CC = opt('--cc', null);
function run(M, o) {
  const DX = o.dx || DXG;   // (round seven) o.dx: this run's cell (else --dx)
  const d = M.d, T0 = M.T0 || 293.15, Lu = o.Lu || 40, Ld = o.Ld || 40, Lm = (M.segs || []).reduce((a, s) => a + s.L, 0);
  const segs = [{ L: Lu, d0: d, d1: d }].concat(o.ref ? (Lm > 0 ? [{ L: Lm, d0: d, d1: d }] : []) : M.segs || []).concat([{ L: Ld, d0: d, d1: d }]);
  // pieces (a closed stub off a node: the 1-D axial side branch) through the page's lineWithPieces and junctionN
  const LP = WS.lineWithPieces(segs, o.ref ? [] : (M.pieces || []).map(q => Object.assign({}, q, { x: q.x + Lu })), DX, T0, 0, null);
  const pipes = LP.blines, every = [].concat(...LP.lines);
  every.forEach(P => { P.slope = WS.LIMITERS.mc; P.left = () => {}; P.right = () => {}; });
  pipes[0].left = WS.wallEnd(-1); pipes[pipes.length - 1].right = WS.wallEnd(+1); LP.walls.forEach(w => { w.P.right = WS.wallEnd(+1); });
  const R0 = WS.RG, at = X => { let q = pipes.findIndex(P => X >= P.start && X < P.start + P.n * P.dx); if (q < 0) q = pipes.length - 1; const P = pipes[q]; return { P, i: Math.min(P.n - 1, Math.max(0, Math.floor((X - P.start) / P.dx))) }; };
  const ch = o.ref ? [] : (M.branches || []).map(b => { const s = at(Lu + b.x); return WS.branchOf({ P: s.P, cell: s.i, V: b.V, CdA: b.CdA, Le: b.Le, Rp: b.Rp || 0, cc: CC != null ? +CC : b.cc }, T0, null, R0); });
  // (round seven) perforated cores as coupled annulus lines (the page's perfOf / perfStep): M.perfs [{x (m from the element's start), L, D, d, tw, dh, por, ...}]
  // (round eight) q.share: cores sharing one annulus (a three-pass cavity, length q.La, area q.Aa), as the page's makeEngine
  const shP = {}, pf = o.ref ? [] : (M.perfs || []).map(q => { const c = Object.assign({}, q, { x: q.x + Lu });
    if (q.share != null) { c.Pa = shP[q.share] || (shP[q.share] = WS.makePipe({ L: q.La, dx: Math.min(DX, q.La / 6), area: () => q.Aa, T0, Tw: T0 })); c.Pa.start = 0; }
    return WS.perfOf(c, pipes, DX, T0, null); });
  [...new Set(pf.map(f => f.Pa))].forEach(Pa => { Pa.slope = WS.LIMITERS.mc; Pa.left = WS.wallEnd(-1); Pa.right = WS.wallEnd(+1); every.push(Pa); });
  const P0 = WS.PATM, gm = WS.GAM, rho0 = P0 / (R0 * T0), c0 = Math.sqrt(gm * P0 / rho0), xP = Lu * 0.4, sg = o.sg || 1.5 * DX;
  every.forEach(P => { const main = pipes.indexOf(P) >= 0; for (let i = 0; i < P.n; i++) { const X = main ? P.start + (i + 0.5) * P.dx : -1e9, pp = AMP * Math.exp(-0.5 * ((X - xP) / sg) ** 2), p = P0 + pp, r = rho0 * Math.pow(p / P0, 1 / gm), uu = pp / (rho0 * c0);
    P.q1[i] = r * P.A[i]; P.q2[i] = r * uu * P.A[i]; P.q3[i] = (p / (gm - 1) + 0.5 * r * uu * uu) * P.A[i]; P.q4[i] = r * P.A[i]; } });
  const S1 = at(Lu * 0.6), S3 = at(Lu + Lm + Ld * 0.25), dmin = Math.min(...every.map(P => P.dx)), dt = 0.8 * dmin / c0;
  if (WS.setJdt) WS.setJdt(dt);   // (round nine) the closed valve's leak mass needs the step
  const pb = [], pq = [];
  const tEnd = Math.min((2 * Lu * 0.6 + 0.6 * Lu) / c0, (Lu * 0.6 + Lm + 1.5 * Ld) / c0) * 0.98, ns = Math.ceil(tEnd / dt), p1 = [], p3 = [];
  for (let s = 0; s < ns; s++) { every.forEach(P => WS.prim(P));
    p1.push(0.5 * (S1.P.p[S1.i] - P0 + rho0 * c0 * S1.P.u[S1.i])); p3.push(0.5 * (S3.P.p[S3.i] - P0 + rho0 * c0 * S3.P.u[S3.i])); if (ch[0]) { pb.push(ch[0].P.p[ch[0].cell] - P0); pq.push(S3.P.p[S3.i] - P0); }
    for (const Ln of LP.lines) for (let q = 1; q < Ln.length; q++) WS.junction(Ln[q - 1], Ln[q]);
    for (const J of LP.juncs) WS.junctionN(J);
    for (const b of ch) WS.branchStep(b, b.P, b.cell, dt, null);
    for (const f of pf) WS.perfStep(f, dt);
    every.forEach(P => WS.stepPipe(P, dt)); }
  return { p1, p3, pb, pq, dt, c0, tEnd, ch, pf };
}
function dft(x, dt, f) { let re = 0, im = 0; for (let i = 0; i < x.length; i++) { const w = -2 * Math.PI * f * i * dt; re += x[i] * Math.cos(w); im += x[i] * Math.sin(w); } return [re, im]; }
const mag = a => Math.hypot(a[0], a[1]);
function tl(M, fs_, o) { const A = run(M, Object.assign({}, o, { ref: false })), B = run(M, Object.assign({}, o, { ref: true }));
  return { c0: A.c0, window_s: +A.tEnd.toFixed(3), tl: fs_.map(f => { const Ta = mag(dft(A.p3, A.dt, f)) / mag(dft(A.p1, A.dt, f)), Tb = mag(dft(B.p3, B.dt, f)) / mag(dft(B.p1, B.dt, f)); return +(20 * Math.log10(Tb / Ta)).toFixed(2); }) }; }
// the 1-D plane-wave theory for a simple chamber (for the harness's own check): TL = 10 log10(1 + 1/4 (m - 1/m)^2 sin^2 kl)
const chamberTL = (m, l, f, c) => 10 * Math.log10(1 + 0.25 * (m - 1 / m) ** 2 * Math.sin(2 * Math.PI * f / c * l) ** 2);
module.exports = { run, tl, chamberTL };
if (require.main === module) {
  const VC = path.join(L.ROOT, 'validation', 'muffler-cases'), J = f => JSON.parse(fs.readFileSync(path.join(VC, f), 'utf8'));
  const CASES = require('./tl_cases.js')(J), want = argv[0] || 'all', out = [];
  for (const k of Object.keys(CASES)) { if (want !== 'all' && want !== k) continue; const C = CASES[k], t0 = Date.now();
    const r = tl(C.model, C.f, C.opt || {}); out.push({ case: k, what: C.what, f: C.f, model: r.tl, measured: C.meas, tol: C.tol, theory: C.theory ? C.f.map(f => +C.theory(f, r.c0).toFixed(2)) : null, within: C.meas ? C.f.map((f, i) => C.meas[i] == null ? null : Math.abs(r.tl[i] - C.meas[i]) <= C.tol) : null, window_s: r.window_s, s: (Date.now() - t0) / 1000, note: C.note || '' });
    console.error(k, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); }
  console.log(JSON.stringify({ dx: DXG, amp: AMP, cc: CC, cases: out }, null, 1));
}
