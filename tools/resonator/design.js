/* Chord resonator design (round one): plane-wave acoustic network with mean flow, the three build styles, sizing to a
   chord of the engine's orders, pressure loss, pitch drift.  Plain JavaScript, Node or browser, no dependencies.

   THE MODEL
   - State at every node: P = rho0 h' (the acoustic total-enthalpy fluctuation, p' + rho0 U0 u' to first order) and
     m = the acoustic mass-flux fluctuation (rho0 S u' + U0 S rho').  These are Munjal's convective variables p_c, v_c
     (Munjal, Acoustics of Ducts and Mufflers, Wiley 1987, ch. 2-3); at a compact junction with no loss both are
     continuous (mass and energy conserved), which is what lets parallel tubes be joined by adding admittances.
   - Uniform duct, Mach M, characteristic Z = c/S:
       T = e^{-j M K L} [[cos KL, j Z sin KL], [j sin KL / Z, cos KL]],  K = (k0 - j alpha) / (1 - M^2)
     (Munjal 1987, the convected uniform-tube matrix; with M = 0 it is the textbook matrix), alpha the viscothermal
     wall attenuation of a wide tube, (1 / (a c)) sqrt(omega nu / 2) (1 + (gamma - 1) / sqrt(Pr)) Np/m
     (Rienstra & Hirschberg, An Introduction to Acoustics, 2004, 4.5).
   - A loss at a sudden area change (contraction into a tube, a jet out of a tube): the quasi-steady total-pressure loss
     dp0 = K 1/2 rho U^2 linearised about the mean flow, d(dp0) = K M Z m (Z, M of the jet's area): a series resistance
     [[1, K M Z], [0, 1]].  This is the linear-in-u' term of Rienstra & Hirschberg 4.4.3 (mean flow through an orifice);
     it is what makes a real notch finite.  K: Borda-Carnot (1 - s)^2 for an expansion, 0.5 (1 - s) for a sharp
     contraction (Crane TP-410), smaller for tapered collectors (stated where used).
   - Closed side branch (quarter-wave): shunt admittance j tan(KL) / Z_b.
   - The whole element is a network of nodes; every 2-port is entered by its admittance form and the node equations are
     solved per frequency, the inlet a semi-infinite pipe carrying an incident wave, the outlet an anechoic pipe.
     TL = 20 log10 |a_in / a_out| for equal pipes at both ends (the convective-variable form; with equal pipes and
     equal Mach the flow prefactor of Munjal's TL is 1).  H = a_out / a_in is the linear transfer used for previews.
   LIMITS: plane waves only (each element warns above 1.8412 c / (pi D) of its widest part); compact junctions;
   uniform temperature; no flow noise, no whistling; TL is the element between anechoic pipes, not the insertion loss
   of the whole exhaust (the pipes before and after it make standing waves of their own).
*/
'use strict';

/* ---------- complex numbers as [re, im] ---------- */
const C = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => { const m = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / m, (a[1] * b[0] - a[0] * b[1]) / m]; },
  sc: (a, s) => [a[0] * s, a[1] * s],
  abs: a => Math.hypot(a[0], a[1]),
  exp: a => { const e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; },
  cos: a => [Math.cos(a[0]) * Math.cosh(a[1]), -Math.sin(a[0]) * Math.sinh(a[1])],
  sin: a => [Math.sin(a[0]) * Math.cosh(a[1]), Math.cos(a[0]) * Math.sinh(a[1])],
  tan: a => C.div(C.sin(a), C.cos(a)),
  j: a => [-a[1], a[0]],
};
const ONE = [1, 0], ZERO = [0, 0];
const mm = (A, B) => [[C.add(C.mul(A[0][0], B[0][0]), C.mul(A[0][1], B[1][0])), C.add(C.mul(A[0][0], B[0][1]), C.mul(A[0][1], B[1][1]))],
                      [C.add(C.mul(A[1][0], B[0][0]), C.mul(A[1][1], B[1][0])), C.add(C.mul(A[1][0], B[0][1]), C.mul(A[1][1], B[1][1]))]];

/* ---------- units ---------- */
const IN = 25.4;                      // mm per inch
const inmm = mm_ => (mm_ / IN).toFixed(2) + ' in (' + mm_.toFixed(1) + ' mm)';

/* ---------- exhaust gas ----------
   gamma of the stoichiometric gasoline exhaust from the tool's own gas table (web/index.html EXH_GAS, GRI-Mech 3.0 NASA
   polynomials checked against NIST-JANAF): 1.373 at 20 C, 1.334 at 343 C, 1.316 at 500 C, 1.300 at 650 C, R 286.63 J/kg K.
   Here interpolated linearly between those four points (within 0.1 % of the page's c from 20 to 650 C); when this is
   wired into the page, sosExh() replaces it. */
const GAS_R = 286.63, G_PTS = [[20, 1.373], [343, 1.334], [500, 1.316], [650, 1.300]];
function gammaAt(tC) {
  if (tC <= G_PTS[0][0]) return G_PTS[0][1];
  for (let i = 1; i < G_PTS.length; i++) if (tC <= G_PTS[i][0]) { const [t0, g0] = G_PTS[i - 1], [t1, g1] = G_PTS[i]; return g0 + (g1 - g0) * (tC - t0) / (t1 - t0); }
  const [t0, g0] = G_PTS[2], [t1, g1] = G_PTS[3]; return g1 + (g1 - g0) * (tC - t1) / (t1 - t0);
}
function gas(tC, pPa) {
  const T = tC + 273.15, g = gammaAt(tC), p = pPa > 0 ? pPa : 101325, rho = p / (GAS_R * T);
  const mu = 1.716e-5 * Math.pow(T / 273.15, 1.5) * (273.15 + 110.4) / (T + 110.4);   // Sutherland (air; exhaust within a few %)
  return { tC, T, gamma: g, c: Math.sqrt(g * GAS_R * T), rho, mu, nu: mu / rho, Pr: 0.71, p };
}
/* Gas temperature at the resonator when no solver value is given (ESTIMATES, stated as such everywhere they are used):
   a gasoline car's exhaust at part load, by position.  Ranges, then the value used. */
const T_POS = {
  afterCat: { lo: 400, hi: 650, use: 500, note: 'just after the catalyst, part load to full load [estimate]' },
  mid:      { lo: 250, hi: 500, use: 350, note: 'mid-pipe, 1-2 m after the catalyst [estimate]' },
  rear:     { lo: 150, hi: 450, use: 300, note: 'ahead of a rear muffler, 3 m or more after the catalyst [estimate]' },
  afterMuffler: { lo: 100, hi: 350, use: 200, note: 'after the muffler, in the tailpipe [estimate]' },
};

/* ---------- elements (each returns a function f -> 2x2 complex transfer matrix, upstream = T . downstream) ---------- */
function ductT(L, S, g, M, opt) {     // L m, S m^2, M mean Mach (+ downstream), opt.ahyd m (hydraulic radius for damping), opt.noLoss
  const Z = g.c / S, ah = (opt && opt.ahyd) || Math.sqrt(S / Math.PI), damp = !(opt && opt.noLoss);
  return f => {
    const w = 2 * Math.PI * f, k0 = w / g.c;
    const alpha = damp ? (1 / (ah * g.c)) * Math.sqrt(w * g.nu / 2) * (1 + (g.gamma - 1) / Math.sqrt(g.Pr)) : 0;
    const K = C.sc([k0, -alpha], 1 / (1 - M * M)), KL = C.sc(K, L);
    const e = C.exp(C.j(C.sc(KL, -M)));                 // e^{-j M K L}
    const cs = C.cos(KL), sn = C.sin(KL);
    return [[C.mul(e, cs), C.mul(e, C.j(C.sc(sn, Z)))], [C.mul(e, C.j(C.sc(sn, 1 / Z))), C.mul(e, cs)]];
  };
}
function lossT(K, Sjet, g, Mjet) {    // series resistance K M Z (linearised quasi-steady loss)
  const R = K * Math.abs(Mjet) * g.c / Sjet;
  return () => [[ONE, [R, 0]], [ZERO, ONE]];
}
function chainT(list) { return f => list.reduce((T, e) => mm(T, e(f)), [[ONE, ZERO], [ZERO, ONE]]); }
function T2Y(T) {   // m_i(into element) = y11 Pi + y12 Pj ; m_j(out of element) = y21 Pi + y22 Pj
  const [A, B] = T[0], [Cc, D] = T[1], det = C.sub(C.mul(A, D), C.mul(B, Cc));
  return [[C.div(D, B), C.sc(C.div(det, B), -1)], [C.div(ONE, B), C.sc(C.div(A, B), -1)]];
}

/* ---------- network solver ---------- */
function solveLin(G, b) {   // complex Gaussian elimination, partial pivoting
  const n = b.length, A = G.map((r, i) => r.map(x => x.slice()).concat([b[i].slice()]));
  for (let c = 0; c < n; c++) {
    let p = c, pm = C.abs(A[c][c]);
    for (let r = c + 1; r < n; r++) { const v = C.abs(A[r][c]); if (v > pm) { pm = v; p = r; } }
    if (p !== c) { const t = A[p]; A[p] = A[c]; A[c] = t; }
    for (let r = c + 1; r < n; r++) {
      const fct = C.div(A[r][c], A[c][c]); if (fct[0] === 0 && fct[1] === 0) continue;
      for (let k = c; k <= n; k++) A[r][k] = C.sub(A[r][k], C.mul(fct, A[c][k]));
    }
  }
  const x = new Array(n);
  for (let r = n - 1; r >= 0; r--) { let s = A[r][n]; for (let k = r + 1; k < n; k++) s = C.sub(s, C.mul(A[r][k], x[k])); x[r] = C.div(s, A[r][r]); }
  return x;
}
/* net = {n, inNode, outNode, Zin, Zout, elems:[{i, j, T: f=>2x2}], shunts:[{i, Y: f=>complex}]} */
function netH(net, f) {
  const n = net.n, G = Array.from({ length: n }, () => Array.from({ length: n }, () => [0, 0])), b = Array.from({ length: n }, () => [0, 0]);
  for (const e of net.elems) {
    const Y = T2Y(e.T(f)), i = e.i, j = e.j;
    G[i][i] = C.add(G[i][i], Y[0][0]); G[i][j] = C.add(G[i][j], Y[0][1]);
    G[j][i] = C.sub(G[j][i], Y[1][0]); G[j][j] = C.sub(G[j][j], Y[1][1]);
  }
  for (const s of net.shunts || []) G[s.i][s.i] = C.add(G[s.i][s.i], s.Y(f));
  G[net.inNode][net.inNode] = C.add(G[net.inNode][net.inNode], [1 / net.Zin, 0]); b[net.inNode] = [2 / net.Zin, 0];   // incident a = 1
  G[net.outNode][net.outNode] = C.add(G[net.outNode][net.outNode], [1 / net.Zout, 0]);
  const x = solveLin(G, b);
  return x[net.outNode];          // a_out for a_in = 1 (outlet anechoic: P = a_out)
}
function netTL(net, f) {
  const H = netH(net, f), r = Math.sqrt(net.Zout / net.Zin);   // unequal pipes: power ratio carries S
  return -20 * Math.log10(C.abs(H) * (1 / r));
}

/* ---------- standard tubing ---------- */
const TUBE_OD_IN = [1.0, 1.25, 1.375, 1.5, 1.625, 1.75, 1.875, 2.0, 2.25, 2.5, 2.75, 3.0, 3.5, 4.0, 4.5, 5.0];
const WALL_16GA_IN = 0.065;
const tubeID = (odIn, wallIn) => (odIn - 2 * (wallIn > 0 ? wallIn : WALL_16GA_IN)) * IN;   // mm
// smallest circle holding n equal circles of diameter d (n = 1..6), plus nothing else (centre empty)
const PACK = { 1: 1, 2: 2, 3: 1 + 2 / Math.sqrt(3), 4: 1 + Math.SQRT2, 5: 1 + 1 / Math.sin(Math.PI / 5), 6: 3 };

/* ---------- engine orders ----------
   Pulses of equal shape at the crank angles given (degrees over the 720 deg cycle): the relative strength of cam order k
   (k = 0.5, 1, 1.5 ... in crank orders) is |sum exp(-j k theta)| / n.  Even firing of n cylinders keeps only multiples
   of n/2; uneven firing or unequal header lengths (arrival delays) bring the half orders back. */
function orderWeights(anglesDeg, maxOrder, delaysDeg) {
  const n = anglesDeg.length, out = [];
  for (let k = 0.5; k <= maxOrder + 1e-9; k += 0.5) {
    let re = 0, im = 0;
    anglesDeg.forEach((a, i) => { const th = (a + ((delaysDeg && delaysDeg[i]) || 0)) * Math.PI / 180; re += Math.cos(k * th); im -= Math.sin(k * th); });
    out.push({ order: k, w: Math.hypot(re, im) / n });
  }
  return out;
}
const firingOrder = anglesDeg => {   // the order at which the firing pattern repeats: n/2 for even firing, 0.5 if only once a cycle
  const n = anglesDeg.length, norm = a => ((a % 720) + 720) % 720, set = anglesDeg.map(norm).sort((a, b) => a - b);
  for (let m = n; m >= 1; m--) {
    if (n % m) continue;
    const sh = set.map(a => norm(a + 720 / m)).sort((a, b) => a - b);
    if (sh.every((a, i) => Math.abs(a - set[i]) < 1e-6)) return m / 2;
  }
  return 0.5;
};

/* ---------- chords ---------- */
const CHORDS = {
  unison: { r: [1], name: 'unison (one note and its octaves)' },
  fifth: { r: [2, 3], name: 'perfect fifth 3:2' },
  major: { r: [4, 5, 6], name: 'major triad 4:5:6' },
  minor: { r: [10, 12, 15], name: 'minor triad 10:12:15' },
  power: { r: [2, 3, 4], name: 'power chord 2:3:4 (root, fifth, octave)' },
};
const cents = (f1, f0) => 1200 * Math.log2(f1 / f0);

/* ---------- mass flow and Mach ---------- */
function massFlow(eng, rpm, load) {   // kg/s; eng {dispL, ve, afr}; load 0..1 scales VE (part throttle) [estimate]
  const rhoAir = 1.184, ve = (eng.ve > 0 ? eng.ve : 0.85) * (load > 0 ? load : 1);
  const air = eng.dispL / 1000 * rpm / 120 * ve * rhoAir;
  return air * (1 + 1 / (eng.afr > 0 ? eng.afr : 12.5));
}
const machOf = (mdot, g, S) => mdot / (g.rho * g.c * S);

/* ---------- end corrections ----------
   bundle (lobed collector, the patent's style): 0.3 d each end (the Mufflers tab's convention);
   a tube end opening into a chamber: unflanged 0.6133 a when it stands out from the baffle (Levine & Schwinger 1948),
   flush in the baffle 0.85 a (1 - 1.25 a / R) with R the radius of the chamber's share per tube (Ingard 1953, JASA 25,
   1037, form for an opening in a duct's end; the share per tube is an assumption). */
const endCorr = {
  bundle: d => 0.3 * d,
  extended: d => 0.6133 * d / 2,
  flush: (d, Rshare) => 0.85 * (d / 2) * Math.max(0.2, 1 - 1.25 * (d / 2) / Rshare),
};

function arcSagitta(s, c) {   // height of a circular arc of length s on a chord c (s >= c)
  if (s <= c * (1 + 1e-9)) return 0;
  let lo = 1e-6, hi = Math.PI;   // half-angle x: sin(x)/x = c/s
  for (let i = 0; i < 80; i++) { const x = (lo + hi) / 2; if (Math.sin(x) / x > c / s) lo = x; else hi = x; }
  const x = (lo + hi) / 2, R = s / (2 * x); return R * (1 - Math.cos(x));
}

/* ---------- the three styles as networks ----------
   geom (all mm): pipeID; tubes [{id, od, L (physical), x0 (start, from the shell inlet plane; shell styles)}];
   bundle: collL (each collector, modelled as pipe-area duct), Kin, Kout (loss of the tapered lobes);
   chamber: shellID, shellL, baffles: one central baffle at xb (thickness tb) for 'annular', two baffles at xb1, xb2
   for 'chamber' (the space between them sealed); tubes extend through the baffles. */
function buildNet(style, geom, g, mdot, opt) {
  opt = opt || {};
  const A = d => Math.PI * (d / 2000) ** 2, Sp = A(geom.pipeID), Mp = machOf(mdot, g, Sp);
  const elems = [], shunts = [];
  let n = 0; const node = () => n++;
  const nl = opt.noLoss;
  const Stubes = (geom.tubes || []).reduce((s, t) => s + A(t.id), 0), Mt = Stubes > 0 ? machOf(mdot, g, Stubes) : 0;   // flow splits by area [assumed]
  if (style === 'pipe') {   // a plain pipe of the same length (reference)
    const a = node(), b = node(); elems.push({ i: a, j: b, T: ductT(geom.L / 1000, Sp, g, Mp, { noLoss: nl }) });
    return { n, inNode: a, outNode: b, Zin: g.c / Sp, Zout: g.c / Sp, elems, shunts, Mp, Mt: Mp };
  }
  if (style === 'bundle') {
    const a = node(), b = node(), c = node(), d = node();
    const Sc = geom.collID ? A(geom.collID) : Sp, Mc = machOf(mdot, g, Sc);   // the collector can (default: the pipe's own area)
    elems.push({ i: a, j: b, T: ductT(geom.collL / 1000, Sc, g, Mc, { noLoss: nl }) });
    for (const t of geom.tubes) {
      const St = A(t.id), Lac = (t.L + 2 * endCorr.bundle(t.id)) / 1000;
      elems.push({ i: b, j: c, T: chainT([lossT(geom.Kin, St, g, Mt), ductT(Lac, St, g, Mt, { noLoss: nl }), lossT(geom.Kout, St, g, Mt)]) });
    }
    elems.push({ i: c, j: d, T: ductT(geom.collL / 1000, Sc, g, Mc, { noLoss: nl }) });
    return { n, inNode: a, outNode: d, Zin: g.c / Sp, Zout: g.c / Sp, elems, shunts, Mp, Mt };
  }
  if (style === 'annular' || style === 'chamber') {
    // shell from x = 0 to shellL; baffle(s); tubes [x0, x0 + L]; chambers are ducts of the shell's free area
    const Ss = A(geom.shellID), Rs = geom.shellID / 2;
    const bafs = style === 'annular' ? [[geom.xb, geom.xb + geom.tb]] : [[geom.xb1, geom.xb1 + geom.tb], [geom.xb2, geom.xb2 + geom.tb]];
    const upEnd = bafs[0][0], dnStart = bafs[bafs.length - 1][1];
    const ntub = geom.tubes.length, Rshare = Rs / Math.sqrt(ntub);
    // stations in the inlet chamber [0, upEnd] and the outlet chamber [dnStart, shellL]
    const stUp = [0, ...geom.tubes.map(t => t.x0)].concat([upEnd]).sort((a, b) => a - b);
    const stDn = [dnStart, ...geom.tubes.map(t => t.x0 + t.L)].concat([geom.shellL]).sort((a, b) => a - b);
    const uniq = s => s.filter((x, i) => i === 0 || x - s[i - 1] > 1e-6);
    const su = uniq(stUp), sd = uniq(stDn);
    const nu = su.map(() => node()), nd = sd.map(() => node());
    const odA = t => A(t.od);
    const freeUp = x => Math.max(Ss * 0.05, Ss - geom.tubes.filter(t => t.x0 < x - 1e-6).reduce((s, t) => s + odA(t), 0));      // tubes present in the inlet chamber beyond their start
    const freeDn = x => Math.max(Ss * 0.05, Ss - geom.tubes.filter(t => t.x0 + t.L > x + 1e-6).reduce((s, t) => s + odA(t), 0));
    const inN = node(), outN = node();
    const Kexp = (1 - Sp / Ss) ** 2, Kcon = 0.5 * (1 - Sp / Ss);
    // inlet pipe -> shell (sudden expansion: the loss on the pipe's jet)
    elems.push({ i: inN, j: nu[0], T: lossT(geom.Kinlet != null ? geom.Kinlet : Kexp, Sp, g, Mp) });
    for (let k = 0; k + 1 < su.length; k++) { const Sx = freeUp((su[k] + su[k + 1]) / 2), dh = Math.sqrt(Sx / Math.PI); elems.push({ i: nu[k], j: nu[k + 1], T: ductT((su[k + 1] - su[k]) / 1000, Sx, g, machOf(mdot, g, Sx) * 0, { noLoss: nl, ahyd: dh }) }); }
    for (let k = 0; k + 1 < sd.length; k++) { const Sx = freeDn((sd[k] + sd[k + 1]) / 2), dh = Math.sqrt(Sx / Math.PI); elems.push({ i: nd[k], j: nd[k + 1], T: ductT((sd[k + 1] - sd[k]) / 1000, Sx, g, machOf(mdot, g, Sx) * 0, { noLoss: nl, ahyd: dh }) }); }
    // the chambers' gas is nearly still (the flow crosses as jets); their ducts carry no mean flow [assumed]
    elems.push({ i: nd[nd.length - 1], j: outN, T: lossT(geom.Koutlet != null ? geom.Koutlet : Kcon, Sp, g, Mp) });
    // a sealed annulus between two baffles is dead space: nothing to add
    if (geom.tubes.some(t => t.x0 < -1e-6 || t.x0 + t.L > geom.shellL + 1e-6)) throw new Error('a tube is longer than the shell: lengthen the space or raise the chord');
    for (const t of geom.tubes) {
      const St = A(t.id), x1 = t.x0 + t.L;
      const i = nu[su.findIndex(x => Math.abs(x - t.x0) < 1e-6)], j = nd[sd.findIndex(x => Math.abs(x - x1) < 1e-6)];
      const flushIn = Math.abs(t.x0 - upEnd) < 0.5, flushOut = Math.abs(x1 - dnStart) < 0.5;
      const dIn = flushIn ? endCorr.flush(t.id, Rshare) : endCorr.extended(t.id), dOut = flushOut ? endCorr.flush(t.id, Rshare) : endCorr.extended(t.id);
      const Kc = 0.5 * (1 - St / Ss), Ke = (1 - St / Ss) ** 2;
      elems.push({ i, j, T: chainT([lossT(Kc, St, g, Mt), ductT((t.L + dIn + dOut) / 1000, St, g, Mt, { noLoss: nl }), lossT(Ke, St, g, Mt)]), tube: t, dIn, dOut });
    }
    return { n, inNode: inN, outNode: outN, Zin: g.c / Sp, Zout: g.c / Sp, elems, shunts, Mp, Mt, fCut: 1.8412 * g.c / (Math.PI * geom.shellID / 1000) };
  }
  if (style === 'side') {   // quarter-wave closed branches on a straight-through pipe (the "cancel these orders" option)
    const a = node(); let prev = a;
    for (const br of geom.branches) {
      const b = node(), Sb = A(br.id);
      elems.push({ i: prev, j: b, T: ductT(br.gap / 1000, Sp, g, Mp, { noLoss: nl }) });
      const Lac = (br.L + endCorr.extended(br.id) * (br.mouthCorr != null ? br.mouthCorr : 1)) / 1000, bdamp = ductT(Lac, Sb, g, 0, { noLoss: nl });
      shunts.push({ i: b, Y: f => { const T = bdamp(f); return C.div(T[1][0], T[0][0]); } });   // closed end: m = 0 at the far end -> Y = C/A
      prev = b;
    }
    const z = node(); elems.push({ i: prev, j: z, T: ductT((geom.tail || 1) / 1000, Sp, g, Mp, { noLoss: nl }) });
    return { n, inNode: a, outNode: z, Zin: g.c / Sp, Zout: g.c / Sp, elems, shunts, Mp, Mt: Mp };
  }
  throw new Error('unknown style ' + style);
}

/* ---------- curves, extrema ---------- */
function tlCurve(net, fmin, fmax, step) { const f = [], tl = []; for (let x = fmin; x <= fmax + 1e-9; x += step) { f.push(x); tl.push(netTL(net, x)); } return { f, tl }; }
function extrema(curve, kind, fmin, fmax) {   // local minima ('min') or maxima ('max') of TL
  const { f, tl } = curve, out = [];
  for (let i = 1; i + 1 < f.length; i++) {
    if (f[i] < fmin || f[i] > fmax) continue;
    const isMin = tl[i] < tl[i - 1] && tl[i] <= tl[i + 1], isMax = tl[i] > tl[i - 1] && tl[i] >= tl[i + 1];
    if ((kind === 'min' && isMin) || (kind === 'max' && isMax)) {
      const a = tl[i - 1], b = tl[i], c = tl[i + 1], den = a - 2 * b + c, dx = den !== 0 ? 0.5 * (a - c) / den : 0;   // parabolic refine
      out.push({ f: f[i] + dx * (f[1] - f[0]), tl: b - 0.25 * (a - c) * dx });
    }
  }
  return out;
}
function refineMax(net, a, b) {   // golden-section for the TL maximum (a notch) in [a, b]
  const gr = (Math.sqrt(5) - 1) / 2; let c = b - gr * (b - a), d = a + gr * (b - a);
  for (let it = 0; it < 60; it++) { if (netTL(net, c) > netTL(net, d)) b = d; else a = c; c = b - gr * (b - a); d = a + gr * (b - a); }
  const x = (a + b) / 2; return { f: x, tl: netTL(net, x) };
}
function refineMin(net, f0, span) {   // golden-section on TL near f0 (pass band centre)
  let a = f0 * (1 - span), b = f0 * (1 + span); const gr = (Math.sqrt(5) - 1) / 2;
  let c = b - gr * (b - a), d = a + gr * (b - a);
  for (let it = 0; it < 50; it++) { if (netTL(net, c) < netTL(net, d)) b = d; else a = c; c = b - gr * (b - a); d = a + gr * (b - a); }
  const x = (a + b) / 2; return { f: x, tl: netTL(net, x) };
}

/* ---------- pressure loss at full flow ----------
   Each path: sum of K * 1/2 rho V^2 (local losses) + f L / d (Haaland friction, roughness 0.0015 mm drawn stainless).
   The tubes in parallel see one pressure drop; the flow splits so each tube's drop is equal (solved by bisection on the
   common drop).  Reported as the extra over a plain pipe of the same overall length. */
function fric(Re, d) { if (Re < 2300) return 64 / Math.max(Re, 1); const e = 0.0015 / d; return Math.pow(-1.8 * Math.log10(Math.pow(e / 3.7, 1.11) + 6.9 / Re), -2); }
function pipeDrop(mdot, g, dmm, Lmm, K) {
  const S = Math.PI * (dmm / 2000) ** 2, V = mdot / (g.rho * S), Re = g.rho * V * dmm / 1000 / g.mu;
  return (K + fric(Re, dmm / 1000) * Lmm / dmm) * 0.5 * g.rho * V * V;
}
function pressureLoss(style, geom, g, mdot) {
  const Sp = Math.PI * (geom.pipeID / 2000) ** 2, q = 0.5 * g.rho * (mdot / (g.rho * Sp)) ** 2;
  const overall = geom.overallL;
  const plain = pipeDrop(mdot, g, geom.pipeID, overall, 0);
  if (style === 'side') return { dp: plain, plain, extra: 0, q };
  let Kin, Kout, coll = 0;
  if (style === 'bundle') { Kin = geom.Kin; Kout = geom.Kout; coll = pipeDrop(mdot, g, geom.pipeID, 2 * geom.collL, 0); }
  else { const Ss = Math.PI * (geom.shellID / 2000) ** 2; coll = ((1 - Sp / Ss) ** 2 + 0.5 * (1 - Sp / Ss)) * q; }
  const tubeDrop = (t, m) => { const Ss = geom.shellID ? Math.PI * (geom.shellID / 2000) ** 2 : Infinity, St = Math.PI * (t.id / 2000) ** 2;
    const ki = style === 'bundle' ? Kin : 0.5 * (1 - St / Ss), ko = style === 'bundle' ? Kout : (1 - St / Ss) ** 2; return pipeDrop(m, g, t.id, t.L, ki + ko); };
  let lo = 0, hi = 1e6;
  for (let it = 0; it < 80; it++) {   // common drop -> sum of flows
    const dp = (lo + hi) / 2; let sum = 0;
    for (const t of geom.tubes) { let a = 0, b = mdot; for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (tubeDrop(t, m) > dp) b = m; else a = m; } sum += (a + b) / 2; }
    if (sum > mdot) hi = dp; else lo = dp;
  }
  const dp = (lo + hi) / 2 + coll;
  return { dp, plain, extra: dp - plain, q };
}
const pUnits = pa => (pa / 1000).toFixed(2) + ' kPa = ' + (pa / 6894.76).toFixed(3) + ' psi = ' + (pa / 249.09).toFixed(1) + ' inH2O';

/* ---------- design ----------
   inp: {
     name, cylinders, anglesDeg (firing crank angles over 720), delaysDeg (optional arrival delays from header lengths),
     rpmRange [lo, hi], signatureRpm, ratedRpm, eng {dispL, ve, afr}, loadAtSignature (0..1, default 0.4 [estimate]),
     tGasC (or position: afterCat | mid | rear | afterMuffler), pipeOD_in, wall_in,
     space {len_in, dia_in}, chord ('unison'|'fifth'|'major'|'minor'|'power'|'cancel'), cancelOrders [..],
     notes: optional explicit multiple q (the chord sits on firing harmonics q * ratios)
   } */
function design(inp) {
  const wall = inp.wall_in > 0 ? inp.wall_in : WALL_16GA_IN;
  const pos = inp.position && T_POS[inp.position];
  const tGas = Number.isFinite(inp.tGasC) ? inp.tGasC : pos ? pos.use : 300;
  const tNote = Number.isFinite(inp.tGasC) ? 'given' : pos ? pos.note : 'assumed 300 C [estimate]';
  const g = gas(tGas), pipeID = tubeID(inp.pipeOD_in, wall), Sp = Math.PI * (pipeID / 2000) ** 2;
  const fo = firingOrder(inp.anglesDeg), Fsig = inp.signatureRpm / 60 * fo;   // firing frequency at the signature RPM
  const mSig = massFlow(inp.eng, inp.signatureRpm, inp.loadAtSignature > 0 ? inp.loadAtSignature : 0.4);
  const mRated = massFlow(inp.eng, inp.ratedRpm, 1);
  const gRated = gas(Number.isFinite(inp.tRatedC) ? inp.tRatedC : (pos ? pos.hi : tGas + 150));
  const space = inp.space || { len_in: 18, dia_in: 4 };
  const out = { input: inp, gas: g, tGasNote: tNote, pipeID, firingOrder: fo, Fsig, mSig, mRated, gRated, designs: [], warnings: [] };
  if (inp.chord === 'cancel') { out.designs.push(designCancel(inp, g, pipeID, mSig, mRated, gRated, space, wall, fo)); return out; }
  const ch = CHORDS[inp.chord] || CHORDS.major;
  // the chord's notes: firing harmonics q * r_i; q the smallest integer whose longest tube fits the space
  const Mtyp = machOf(mSig, g, Sp);
  const lenFor = f => g.c * (1 - Mtyp * Mtyp) / (2 * f) * 1000;   // acoustic half-wave length, mm
  const maxTube = space.len_in * IN - 2 * 25.4;                    // the shell's ends and end caps take about 1 in each [assumed]
  let q = inp.notes > 0 ? inp.notes : 1;
  if (!(inp.notes > 0)) while (lenFor(q * ch.r[0] * Fsig) - 2 * 0.3 * 34.8 > maxTube && q < 64) q++;
  const targets = ch.r.map(r => q * r * Fsig);
  out.chord = { key: inp.chord, name: ch.name, q, harmonics: ch.r.map(r => q * r), orders: ch.r.map(r => q * r * fo), targets };
  for (const style of ['bundle', 'annular', 'chamber']) {
    try { out.designs.push(designStyle(style, Object.assign({}, inp, { _h0: q * ch.r[0] }), g, pipeID, targets, mSig, mRated, gRated, space, wall, fo)); }
    catch (e) { out.warnings.push(style + ': ' + e.message); }
  }
  return out;
}

function pickTubeOD(n, shellIDmm, pipeIDmm, wall, clearance) {   // largest standard OD whose n-pack fits the shell with clearance
  let best = null;
  for (const od of TUBE_OD_IN) { const D = PACK[n] * od * IN + 2 * clearance; if (D <= shellIDmm && od <= 1.75 + 1e-9) best = od; }
  return best;
}

function designStyle(style, inp, g, pipeID, targets, mSig, mRated, gRated, space, wall, fo) {
  const n = targets.length;
  let shellOD = inp.shellOD_in || space.dia_in, shellID = tubeID(shellOD, wall);
  const notes = [];
  let od;
  if (style === 'bundle') od = inp.tubeOD_in || Math.min(1.5, Math.max(1.0, Math.sqrt((inp.pipeOD_in - 2 * wall) ** 2 / Math.max(1, n)) + 2 * wall));
  else od = inp.tubeOD_in || pickTubeOD(Math.max(n, 2), shellID, pipeID, wall, 3);
  if (!od) throw new Error('no standard tube fits ' + n + ' around the axis in a ' + shellOD + ' in shell');
  od = TUBE_OD_IN.reduce((a, b) => Math.abs(b - od) < Math.abs(a - od) ? b : a);
  const id = tubeID(od, wall);
  if (style === 'annular' && !inp.shellOD_in) {   // the smallest standard shell that holds the pack with 3 mm all round
    const need = PACK[Math.max(n, 2)] * od * IN + 6, s2 = TUBE_OD_IN.find(o => tubeID(o, wall) >= need && o <= space.dia_in + 1e-9);
    if (s2) { shellOD = s2; shellID = tubeID(s2, wall); }
  }
  const Mt0 = machOf(mSig, g, n * Math.PI * (id / 2000) ** 2);
  // first guess: acoustic length from the half-wave with flow; physical = acoustic - end corrections
  let tubes = targets.map(f => ({ od: od * IN, id, Lac: g.c * (1 - Mt0 * Mt0) / (2 * f) * 1000, target: f }));
  let geom;
  const collL = 50.8;                              // bundle: each collector 2 in [assumed, the patent gives none]
  const capL = 25.4, tb = 3.0;                     // shell styles: end cap with its pipe stub 1 in each end, baffle 1/8 in (3 mm) [assumed]
  const mk = () => {
    if (style === 'bundle') {
      const t = tubes.map(t => ({ od: t.od, id: t.id, L: t.Lac - 2 * endCorr.bundle(t.id), target: t.target }));
      // packaging (the patent's FIGS. 7-11: outer tubes longer, bent): the collectors' throats sit the shortest tube's
      // length apart; every longer tube bows out on a circular arc between the same ends (its centre-line length is what
      // the acoustics need; mandrel bends of R/d >= 1.5 act as straight pipe below the cross-mode, Boden et al. 1999)
      const Lmin = Math.min(...t.map(x => x.L));
      t.forEach(x => { x.bow = arcSagitta(x.L, Lmin); });
      const bows = t.map(x => x.bow).sort((a, b) => b - a);
      const width = od * IN + (bows[0] || 0) + (bows[1] || 0);   // the two biggest bows on opposite sides, the rest stacked
      return { pipeID, tubes: t, collL, Kin: 0.05, Kout: 0.15, overallL: Lmin + 2 * collL, envelope: PACK[Math.max(n, 3)] * od * IN, width, thick: od * IN };
    }
    const shellL = space.len_in * IN - 2 * capL;
    if (style === 'annular') {
      const xb = (shellL - tb) / 2, Rshare = shellID / 2 / Math.sqrt(n);
      const t = tubes.map(t => { const L = t.Lac - 2 * endCorr.extended(t.id); return { od: t.od, id: t.id, L, x0: xb + tb / 2 - L / 2, target: t.target }; });
      return { pipeID, tubes: t, shellID, shellOD: shellOD * IN, shellL, xb, tb, overallL: shellL + 2 * capL, Rshare };
    }
    // chamber: two baffles at the ends of the shortest tube; longer tubes stand out of both baffles equally
    const t0 = tubes.map(t => ({ ...t }));
    const Lmin = Math.min(...t0.map(t => t.Lac - 2 * endCorr.flush(t.id, shellID / 2 / Math.sqrt(n)))), mid = shellL / 2;
    const xb1 = mid - Lmin / 2 - tb, xb2 = mid + Lmin / 2;
    const t = t0.map(tt => { const flushL = tt.Lac - 2 * endCorr.flush(tt.id, shellID / 2 / Math.sqrt(n));
      if (flushL <= Lmin + 0.5) return { od: tt.od, id: tt.id, L: Lmin + 2 * tb, x0: xb1, target: tt.target };
      const L = tt.Lac - 2 * endCorr.extended(tt.id); return { od: tt.od, id: tt.id, L, x0: mid - L / 2, target: tt.target }; });
    return { pipeID, tubes: t, shellID, shellOD: shellOD * IN, shellL, xb1, xb2, tb, overallL: shellL + 2 * capL };
  };
  // tune: move each tube's acoustic length until its feature sits on the target
  //   bundle: the tube's own half-wave with flow (where the bundle passes everything);
  //   shell styles: the pass band (TL minimum) nearest the target
  geom = mk();
  let carve = null;
  const mode = inp.mode || (style === 'chamber' ? 'pass' : 'carve');
  if (mode === 'carve' && n > 1) {
    // CARVE: the bundle passes everything except narrow notches between neighbouring tubes' notes, so the chord is cut out
    // of the harmonic series by putting each notch on the harmonic that lies between two chord notes (the 9th between the
    // 8th and 10th, ...).  The middle tube stays on its note; the others move until notches 1..n-1 sit on those
    // harmonics (damped Newton, numerical Jacobian).  The other tubes' own notes then sit off the chord, which does not
    // matter: between equal pipes the bundle passes every harmonic but the notched ones.  Where no whole harmonic lies between two notes, the notch is left where it falls.
    const F = targets[0] / (inp._h0 || 1), hs = targets.map(f => f / F);
    const want = hs.slice(1).map((h, k) => { const a = hs[k], b = h, m = Math.round((a + b) / 2); return (m > a + 0.5 && m < b - 0.5) ? m * F : NaN; });
    if (want.every(Number.isFinite)) {
      const fHW = t => g.c * (1 - Mt0 * Mt0) / (2 * t.Lac / 1000);   // a tube's half-wave: neighbouring ones bracket the notch between them
      const notchAt = () => { const nt = buildNet(style, mk(), g, mSig); return want.map((w, k) => refineMax(nt, fHW(tubes[k]) * 1.002, fHW(tubes[k + 1]) * 0.998).f); };
      const pin = Math.floor((n - 1) / 2), free = tubes.map((_, i) => i).filter(i => i !== pin);   // the middle tube stays on its note
      for (let it = 0; it < 60; it++) {
        const cur = notchAt(), err = cur.map((x, k) => x / want[k] - 1);
        if (Math.max(...err.map(Math.abs)) < 2e-5) break;
        const J = [];   // d notch_k / d ln Lac_i over the free tubes
        for (const i of free) { const keep = tubes[i].Lac; tubes[i].Lac *= 1.001; const pert = notchAt(); tubes[i].Lac = keep; J.push(pert.map((x, k) => (x / want[k] - 1 - err[k]) / Math.log(1.001))); }
        const M = Array.from({ length: n - 1 }, (_, k) => Array.from({ length: n - 1 }, (_, i) => [J[i][k], 0])), rhs = err.map(e => [-e, 0]);
        const raw = solveLin(M, rhs).map(x => x[0]), big = Math.max(...raw.map(Math.abs)), d = raw.map(x => x * Math.min(1, 0.04 / big));   // damped: at most 4 % a step
        d.forEach((x, i) => { tubes[free[i]].Lac *= Math.exp(x); });
        tubes.sort((a, b) => b.Lac - a.Lac);   // keep the order: longest (lowest) first, so neighbours bracket each notch
      }
      const got = notchAt(), worst = Math.max(...got.map((x, k) => Math.abs(cents(x, want[k]))));
      carve = { harmonics: want.map(w => w / F), notches: got, converged: worst < 2, worstCents: worst };
      if (!carve.converged) notes.push('the notches could not be put on harmonics ' + carve.harmonics.join(', ') + ' (worst ' + worst.toFixed(0) + ' cents off): ' + (style === 'bundle' ? 'try other tube sizes' : 'the shell\'s end spaces act as chambers and their own resonances take over; use the bundle style or a slimmer shell'));
    }
    geom = mk();
  }
  if (mode === 'pass') {
    for (let it = 0; it < 20; it++) {
      const net = buildNet(style, geom, g, mSig);
      let moved = 0;
      // each tube's pass band: the TL minimum within 6 % of its note, its length scaled so the band moves onto the note
      // (at most 5 % a step)
      tubes.forEach(t => { const m = refineMin(net, t.target, 0.06);
        const r = Math.min(1.05, Math.max(0.95, m.f / t.target)); t.Lac *= r; moved = Math.max(moved, Math.abs(r - 1)); });
      geom = mk(); if (moved < 1e-4) break;
    }
  }
  const net = buildNet(style, geom, g, mSig);
  const fmax = Math.min(6000, 3.5 * Math.max(...targets));
  const curve = tlCurve(net, 20, fmax, 2);
  const tooLong = geom.tubes.filter(t => t.L > (style === 'bundle' ? 1e9 : geom.shellL - 2)).length;
  if (tooLong) notes.push(tooLong + ' tube(s) longer than the shell: the space is too short for this chord at this q');
  if (geom.tubes.some(t => t.L < 20)) notes.push('a tube is shorter than 20 mm: the chord sits too high for this style');
  // pass bands and notches below fmax
  const mins = extrema(curve, 'min', 50, fmax), maxs = extrema(curve, 'max', 50, fmax);
  const at = targets.map(f => ({ f, tl: netTL(net, f) }));
  // stop-band level: mean TL across the octave around the chord, outside +-3 % of each note
  const band = curve.f.map((f, i) => [f, curve.tl[i]]).filter(([f]) => f > targets[0] / 1.41 && f < targets[n - 1] * 1.41 && targets.every(t => Math.abs(f / t - 1) > 0.03));
  const stopMean = band.length ? band.reduce((s, x) => s + x[1], 0) / band.length : NaN;
  // temperature drift: the same geometry at +100 C, tracked feature
  const g2 = gas(g.tC + 100), net2 = buildNet(style, geom, g2, mSig);
  const f2 = targets.map(f => mode === 'carve' ? f * g2.c / g.c : refineMin(net2, f * g2.c / g.c, 0.05).f);
  const drift = f2.map((x, i) => cents(x, targets[i]));
  if (carve) { const nh = carve.notches.map(x => refineMax(net2, x * g2.c / g.c * 0.97, x * g2.c / g.c * 1.03).f); carve.driftCentsPer100C = nh.map((x, k) => cents(x, carve.notches[k]));
    carve.depth = carve.notches.map(x => netTL(net, x));
    // the notch's width: the band around it that loses at least 6 dB
    carve.width6dB = carve.notches.map(x => { let a = x, b = x; while (netTL(net, a) > 6 && a > x * 0.8) a *= 0.999; while (netTL(net, b) > 6 && b < x * 1.2) b *= 1.001; return [a, b]; }); }
  // the flow shift: the same at full flow (rated RPM, hot) against no flow
  const flowShift = cents(1 - machOf(mRated, gRated, geom.tubes.reduce((s, t) => s + Math.PI * (t.id / 2000) ** 2, 0)) ** 2, 1);
  // tolerances: a length error dL moves the pitch by 1200 log2(Lac / (Lac + dL)); 10 cents -> dL = Lac (2^(10/1200) - 1)
  const tol = geom.tubes.map((t, i) => ({ target: t.target, Lac: tubes[i].Lac, tol10c: tubes[i].Lac * (Math.pow(2, 10 / 1200) - 1) }));
  const pl = pressureLoss(style, geom, gRated, mRated);
  const Aratio = geom.tubes.reduce((s, t) => s + (t.id / 2) ** 2, 0) / (pipeID / 2) ** 2;
  const fCut = 1.8412 * g.c / (Math.PI * ((geom.shellID || geom.envelope || pipeID)) / 1000);
  if (Math.max(...targets) > 0.9 * fCut) notes.push('a note is near or above the plane-wave limit ' + Math.round(fCut) + ' Hz of the ' + (geom.shellID ? 'shell' : 'collector') + ': the model is not reliable there');
  return { style, mode, geom, carve, tubesAc: tubes, net: null, curve, passBands: mins, peaks: maxs, atTargets: at, stopMean, driftCentsPer100C: drift,
    flowShiftCents: flowShift, tolerance: tol, pressure: pl, areaRatio: Aratio, fCut, notes, Mt: net.Mt, Mp: net.Mp };
}

function designCancel(inp, g, pipeID, mSig, mRated, gRated, space, wall, fo) {
  // quarter-wave closed tubes on a straight-through pipe, one per order to cancel at the signature RPM
  const fs = (inp.cancelOrders || []).map(o => o * inp.signatureRpm / 60);
  const od = inp.tubeOD_in || 1.5, id = tubeID(od, wall);
  const branches = fs.map(f => ({ id, od: od * IN, L: g.c / (4 * f) * 1000 - endCorr.extended(id), gap: 60, target: f }));
  const geom = { pipeID, branches, tail: 60, overallL: branches.length * 60 + 60 };
  const net = buildNet('side', geom, g, mSig);
  const curve = tlCurve(net, 20, Math.min(4000, 4 * Math.max(...fs, 100)), 2);
  return { style: 'side', geom, curve, notches: extrema(curve, 'max', 30, 4000), pressure: pressureLoss('side', geom, gRated, mRated), notes: ['side branches take sound out; they add no note'] };
}

/* ---------- linear preview filter: H(f) on a frequency grid ---------- */
function transfer(net, freqs) { return freqs.map(f => netH(net, f)); }

/* ---------- report helpers ---------- */
function summary(res) {
  const L = [];
  L.push('Gas ' + res.gas.tC + ' C (' + res.tGasNote + '): c ' + res.gas.c.toFixed(0) + ' m/s; firing order ' + res.firingOrder + ', ' + res.Fsig.toFixed(1) + ' Hz at ' + res.input.signatureRpm + ' rpm');
  if (res.chord) L.push('Chord ' + res.chord.name + ' on firing harmonics ' + res.chord.harmonics.join(', ') + ' (crank orders ' + res.chord.orders.join(', ') + '): ' + res.chord.targets.map(f => f.toFixed(0) + ' Hz').join(', '));
  for (const d of res.designs) {
    if (d.style === 'side') { L.push('side branches: ' + d.geom.branches.map(b => inmm(b.L)).join(', ')); continue; }
    L.push('[' + d.style + '] overall ' + inmm(d.geom.overallL) + (d.geom.shellOD ? ', shell ' + inmm(d.geom.shellOD) + ' OD' : '') + ', tubes ' + (d.geom.tubes[0].od / IN).toFixed(3) + ' in OD x ' + d.geom.tubes.map(t => inmm(t.L)).join(' / '));
    L.push('   TL at the notes ' + d.atTargets.map(a => a.tl.toFixed(1)).join(' / ') + ' dB, mean between them ' + d.stopMean.toFixed(1) + ' dB; area ratio ' + d.areaRatio.toFixed(2) + '; extra loss at rated ' + pUnits(d.pressure.extra) + '; drift ' + d.driftCentsPer100C.map(x => x.toFixed(0)).join('/') + ' cents per 100 C; flow shift ' + d.flowShiftCents.toFixed(0) + ' cents');
    if (d.carve) L.push('   carved: notches on harmonics ' + d.carve.harmonics.join(', ') + ' at ' + d.carve.notches.map((x, k) => x.toFixed(0) + ' Hz (' + d.carve.depth[k].toFixed(1) + ' dB, >6 dB over ' + d.carve.width6dB[k].map(v => v.toFixed(0)).join('-') + ' Hz)').join(', '));
    for (const n of d.notes) L.push('   note: ' + n);
  }
  return L.join('\n');
}

const API = { C, gas, gammaAt, T_POS, ductT, lossT, chainT, T2Y, buildNet, netH, netTL, tlCurve, extrema, refineMin, orderWeights, firingOrder,
  CHORDS, cents, massFlow, arcSagitta, refineMax, machOf, endCorr, pressureLoss, pipeDrop, pUnits, design, designStyle, transfer, summary, tubeID, TUBE_OD_IN, PACK, IN, inmm, WALL_16GA_IN };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.__res = API;
