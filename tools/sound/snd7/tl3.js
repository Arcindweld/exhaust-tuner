// tl3.js (sound round seven, item 2) - the three-pass and two-pass perforated mufflers (C05 Selamet et al. 1999, C06 Dickey
// et al. 1998) as a network of the page's own solver pieces, the layout of docs/RESEARCH_PERFORATE_TIME_DOMAIN section 5.4:
// tubes T1 (inlet), T2 (pass), T3 (outlet) through one shared cavity line C (area pi/4 (D^2 - 3 d_o^2), rigid baffles),
// each coupled to C through its holes (perfOf with the shared annulus, perfStep); the tube mouths run on through the
// baffle plus Ingard's end correction 0.425 d (1 - 1.25 d / D_eff) and meet their end chamber at a constant-pressure node
// (junctionN): J_R = {T1, T2, E_R}, J_L = {T2, T3, E_L}, each end chamber a closed stub of the shell area less the one tube
// passing through it. Two-pass cross-flow: T1 sealed at the right baffle, T3 sealed at the left, no T2, no chambers.
// The TL measurement is tl.js's: a pulse in a long inlet, p+ upstream and downstream, a straight-pipe reference.
//   node tools/sound/snd7/tl3.js c05|c06|c06two [--dx 0.005]
const L = require('../irregular/lib.js'), WS = L.WS, path = require('path'), T = require('../snd6/tl.js');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const RL = process.env.RLIN != null ? +process.env.RLIN : 0.006;
const G = {
  // C05: Selamet, Easwaran and Falkowski 1999 Fig. 6 (the TMM script's g5: thin walls, the porosity on the bore); c 343.7
  c05: { c: 343.7, d: 0.0489, dO: 0.0489, D: 0.1651, la: 0.02794, lp: 0.27432, lb: 0.02794, tb: 0.0127, l_rec: 0.150, l_lec: 0.102, t: 0.0008, dh: 0.00234, s: 0.045, three: true },
  // C06: Dickey, Selamet and Novak 1998 / Dickey 2000 Table I (g6); c 344
  c06: { c: 344.0, d: 0.0492, dO: 0.0508, D: 0.1651, la: 0.0055, lp: 0.2548 - 0.011, lb: 0.0055, tb: 0.0127, l_rec: 0.0429, l_lec: 0.0460, t: 0.00081, dh: 0.00249, s: 0.048, three: true },
  c06two: { c: 344.0, d: 0.0492, dO: 0.0508, D: 0.1651, la: 0.0055, lp: 0.2548 - 0.011, lb: 0.0055, tb: 0.0127, t: 0.00081, dh: 0.00249, s: 0.048, three: false }
};
function run(g, DX, Lu, Ld, AMP) {
  const T0 = g.c * g.c / (WS.GAM * WS.RG), d = g.d, A = Math.PI * d * d / 4, Lc = g.la + g.lp + g.lb, Deff = Math.sqrt(g.D * g.D - g.dO * g.dO), de = 0.425 * d * (1 - 1.25 * d / Deff), lm = g.tb + de;
  const mk = (Lp, area) => { const P = WS.makePipe({ L: Lp, dx: Math.min(DX, Lp / 6), area: () => area, T0, Tw: T0 }); P.slope = WS.LIMITERS[process.env.LIM || "mc"]; P.left = WS.wallEnd(-1); P.right = WS.wallEnd(+1); P.start = 0; return P; };   // (round eight) env LIM: the slope limiter (mc default)
  const NOOP = () => {}, pipes = [], nodes = [];
  const nT = g.three ? 3 : 2, Ac = Math.PI / 4 * (g.D * g.D - nT * g.dO * g.dO), C = mk(Lc, Ac); pipes.push(C);
  const T1 = mk(Lu + Lc + (g.three ? lm : 0), A), T3 = mk((g.three ? lm : 0) + Lc + Ld, A); pipes.push(T1, T3);
  const pf = [WS.perfOf({ Pa: C, xa: 0, x: Lu, L: Lc, D: g.D, d, dO: g.dO, tw: g.t, dh: g.dh, por: g.s, plain0: g.la, plain1: g.lb, graz: 0, Rlin: RL }, [T1], DX, T0, null),
    WS.perfOf({ Pa: C, xa: 0, x: g.three ? lm : 0, L: Lc, D: g.D, d, dO: g.dO, tw: g.t, dh: g.dh, por: g.s, plain0: g.la, plain1: g.lb, graz: 0, Rlin: RL }, [T3], DX, T0, null)];
  if (g.three) { const T2 = mk(lm + Lc + lm, A), Arec = Math.PI / 4 * (g.D * g.D - g.dO * g.dO), ER = mk(g.l_rec, Arec), EL = mk(g.l_lec, Arec); pipes.push(T2, ER, EL);
    pf.push(WS.perfOf({ Pa: C, xa: 0, x: lm, L: Lc, D: g.D, d, dO: g.dO, tw: g.t, dh: g.dh, por: g.s, plain0: g.la, plain1: g.lb, graz: 0, Rlin: RL }, [T2], DX, T0, null));
    T1.right = NOOP; T2.right = NOOP; ER.left = NOOP; T2.left = NOOP; T3.left = NOOP; EL.left = NOOP;
    nodes.push({ p: 0, ends: [{ P: T1, side: +1 }, { P: T2, side: +1 }, { P: ER, side: -1 }] }, { p: 0, ends: [{ P: T2, side: -1 }, { P: T3, side: -1 }, { P: EL, side: -1 }] }); }
  const R0 = WS.RG, gm = WS.GAM, P0 = WS.PATM, rho0 = P0 / (R0 * T0), c0 = Math.sqrt(gm * P0 / rho0), xP = Lu * 0.4, sg = 1.5 * DX;
  { const P = T1; for (let i = 0; i < P.n; i++) { const X = (i + 0.5) * P.dx, pp = AMP * Math.exp(-0.5 * ((X - xP) / sg) ** 2), p = P0 + pp, r = rho0 * Math.pow(p / P0, 1 / gm), uu = pp / (rho0 * c0);
    P.q1[i] = r * P.A[i]; P.q2[i] = r * uu * P.A[i]; P.q3[i] = (p / (gm - 1) + 0.5 * r * uu * uu) * P.A[i]; P.q4[i] = r * P.A[i]; } }
  const i1 = Math.floor(Lu * 0.6 / T1.dx), x3 = (g.three ? lm : 0) + Lc + Ld * 0.25, i3 = Math.floor(x3 / T3.dx), dmin = Math.min(...pipes.map(P => P.dx)), dt = 0.8 * dmin / c0;
  const Lm = Lc + (g.three ? 2 * lm : 0), tEnd = Math.min((2 * Lu * 0.6 + 0.6 * Lu) / c0, (Lu * 0.6 + Lm + 1.5 * Ld) / c0) * 0.98, ns = Math.ceil(tEnd / dt), p1 = [], p3 = [];
  for (let k = 0; k < ns; k++) { pipes.forEach(P => WS.prim(P));
    p1.push(0.5 * (T1.p[i1] - P0 + rho0 * c0 * T1.u[i1])); p3.push(0.5 * (T3.p[i3] - P0 + rho0 * c0 * T3.u[i3]));
    for (const J of nodes) WS.junctionN(J);
    for (const f of pf) WS.perfStep(f, dt);
    pipes.forEach(P => WS.stepPipe(P, dt)); }
  return { p1, p3, dt, c0, Lm, T0, pf, mass: pf.reduce((a, f) => a + f.acc.m, 0) };
}
function dft(x, dt, f) { let re = 0, im = 0; for (let i = 0; i < x.length; i++) { const w = -2 * Math.PI * f * i * dt; re += x[i] * Math.cos(w); im += x[i] * Math.sin(w); } return Math.hypot(re, im); }
function tl3(key, fs, o) { o = o || {}; const g = G[key], DX = o.dx || 0.005, Lu = o.Lu || 40, Ld = o.Ld || 40, A = run(g, DX, Lu, Ld, o.amp || 10);
  // the reference: tl.js's straight pipe of the element's length at the same stations and cells
  const B = T.run({ d: g.d, T0: A.T0, segs: [{ L: A.Lm, d0: g.d, d1: g.d }] }, { ref: true, Lu, Ld, dx: DX });
  return fs.map(f => +(20 * Math.log10((dft(B.p3, B.dt, f) / dft(B.p1, B.dt, f)) / (dft(A.p3, A.dt, f) / dft(A.p1, A.dt, f)))).toFixed(2)); }
module.exports = { tl3, G, run };
if (require.main === module) { const k = argv[0] || 'c05', fs = []; for (let f = +opt('--f0', 50); f <= +opt('--f1', 1200); f += +opt('--fs', 25)) fs.push(f); const t0 = Date.now();
  const r = tl3(k, fs, { dx: +opt('--dx', 0.005) }); console.log(JSON.stringify({ case: k, s: (Date.now() - t0) / 1000, tl: fs.map((f, i) => [f, r[i]]) })); }
