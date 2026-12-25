/* System Builder core: an exhaust as a tree of parts snapped end to end, placed in the car's axes, with the pressure and
   gas speed worked out along every path. No DOM: runs in Node (web/tests/sys_core.js) and inlined in the page.

   Axes, mm: x toward the REAR of the car, y toward the car's RIGHT, z UP; the origin is the datum the start was measured
   from (x from a point of the builder's choosing, y from the car's centreline, z from the floor).
   A frame at an open end: o (point), t (unit, the way the gas goes), u (unit, square to t: the reference for the clock).
   Clock: 0 = toward u, turning clockwise looking along the flow. A bend carries its frame round with it, so the
   reference does not jump from part to part.

   Flow. Steady, adiabatic, one-dimensional gas at the total temperature given along the pipe. From each tip (static =
   outside air) back to the start in total pressure: friction as Fanno flow, dp0 = f dx/D * g p0 M^2/2; every fitting as
   K x the velocity head g p M^2/2 at its own section. At a split the two sides share the flow so that both need the same
   total pressure at the split. No pulsation, no wave tuning, no sound: those are the 4-Stroke and Sound tabs. */
(function (root) {
  'use strict';
  const D2R = Math.PI / 180, PATM = 101325;
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]), unit: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  };
  const rot = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a); return V.add(V.add(V.mul(v, c), V.mul(V.cross(k, v), s)), V.mul(k, V.dot(k, v) * (1 - c))); };

  /* ---------------- the gas ---------------- */
  // burned gasoline at stoichiometric: the page's EXH_GAS (sys_ui.js checks these against it)
  const GAS = { R: 286.62915254454356,
    lo: [3.2782383704072537, 0.001978895289954189, -0.000003039508263455012, 3.77331664833722e-9, -1.5877046313893994e-12],
    hi: [3.0609272432935444, 0.0019528578768820961, -7.332465555505076e-7, 1.3185877215900395e-10, -9.15887474191185e-15] };
  const gammaOf = T => { const a = T <= 1000 ? GAS.lo : GAS.hi, c = a[0] + T * (a[1] + T * (a[2] + T * (a[3] + T * a[4]))); return c / (c - 1); };
  const visc = T => 1.716e-5 * Math.pow(T / 273.15, 1.5) * (273.15 + 110.4) / (T + 110.4);          // Sutherland, air
  const haaland = (Re, D, ks) => Re < 2300 ? 64 / Math.max(Re, 1) : 1 / Math.pow(-1.8 * Math.log10(Math.pow(ks / D / 3.7, 1.11) + 6.9 / Re), 2);
  const DRAWN = 1.5e-6;                                      // m, drawn tube (Crane TP-410 A-23)
  const area = d => Math.PI * d * d / 4;
  // mass flow per area at Mach M over p0 sqrt(g / R T0)
  const massFn = (M, g) => M * Math.pow(1 + (g - 1) / 2 * M * M, -(g + 1) / (2 * (g - 1)));
  /* the state at a section from the total pressure there: null when the pipe cannot pass the flow (choked) */
  function stateP0(md, d, T0, p0) {
    const g = gammaOf(T0), q = md / area(d) / (p0 * Math.sqrt(g / (GAS.R * T0))); if (!(q < massFn(1, g))) return null;
    let a = 0, b = 1, m = Math.min(0.99, q);               // Newton, kept inside the bracket
    for (let i = 0; i < 40; i++) { const k = 1 + (g - 1) / 2 * m * m, y = massFn(m, g) - q; if (y < 0) a = m; else b = m;
      let n = m - y / ((y + q) * (1 - m * m) / (m * k)); if (!(n > a && n < b)) n = (a + b) / 2; if (Math.abs(n - m) < 1e-13) { m = n; break; } m = n; }
    return stateM(m, g, T0, p0);
  }
  function stateM(M, g, T0, p0) { const k = 1 + (g - 1) / 2 * M * M, T = T0 / k, p = p0 / Math.pow(k, g / (g - 1)); return { M, g, T0, T, p, p0, v: M * Math.sqrt(g * GAS.R * T), H: g * p * M * M / 2, rho: p / (GAS.R * T) }; }
  // the state at an open end: static pressure = outside
  function stateP(md, d, T0, p) {
    const g = gammaOf(T0), G = md / area(d) / (p * Math.sqrt(g / (GAS.R * T0)));       // M sqrt(1 + (g-1)/2 M^2) = G
    const h = (g - 1) / 2, M2 = (Math.sqrt(1 + 4 * h * G * G) - 1) / (2 * h), M = Math.sqrt(M2); if (!(M < 1)) return null;
    return stateM(M, g, T0, p * Math.pow(1 + h * M2, g / (g - 1)));
  }

  /* ---------------- loss coefficients, each with its source ---------------- */
  // Crane TP-410 90 deg bend, multiples of f against R/D, with Idelchik's angle factor: the page's bendK
  const CRANE = [[1, 20], [1.5, 14], [2, 12], [3, 12], [4, 14], [6, 17], [8, 24], [10, 30]];
  const lerpT = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return T[T.length - 1][1]; };
  function bendK(deg, rd, f) {
    let m = lerpT(CRANE, rd); if (rd < 1) m *= Math.pow(1 / rd, 2);
    const s70 = 0.9 * Math.sin(70 * D2R), s100 = 0.7 + 0.35 * 100 / 90, a = Math.max(0, deg);
    return m * f * (a <= 70 ? 0.9 * Math.sin(a * D2R) : a >= 100 ? 0.7 + 0.35 * a / 90 : a <= 90 ? s70 + (1 - s70) * (a - 70) / 20 : 1 + (s100 - 1) * (a - 90) / 10);
  }
  const PIE_C = 0.385;                                      // middle of 0.25 to 0.52 (Hooper 1981; Locklin 1950 via ASHRAE 3-2)
  const pieWelds = (deg, per90) => Math.max(1, Math.round((per90 - 1) * deg / 90));
  // Idelchik 6-16 via ASHRAE 3-13: two bends g diameters apart, as a multiple of one bend
  const PAIR = [[0, 1.70], [1, 1.67], [2, 1.40], [4, 1.38], [8, 1.55]];
  // conical expansion (Idelchik via ASHRAE), on the small section's head, by included angle; area ratio small/large 0.5 and 0.25
  const EXP50 = [[0, 0], [10, 0.11], [15, 0.13], [20, 0.19], [30, 0.32], [45, 0.33], [60, 0.33], [90, 0.32], [180, 0.30]];
  const EXP25 = [[0, 0], [10, 0.16], [15, 0.22], [20, 0.30], [30, 0.46], [45, 0.61], [60, 0.68], [90, 0.64], [180, 0.62]];
  // conical contraction (Idelchik via ASHRAE 4-1), published on the large head; area ratio large/small 2 and 4, put on the small head
  const CON2 = [[0, 0], [10, 0.2], [30, 0.2], [45, 0.22], [60, 0.24], [90, 0.48], [180, 1.0]], CON4 = [[0, 0], [10, 0.8], [15, 0.64], [30, 0.64], [45, 0.88], [60, 1.1], [90, 2.7], [180, 6.6]];
  // a cone's K on the SMALL section's head. d1 -> d2, length L
  function coneK(d1, d2, L) {
    if (Math.abs(d1 - d2) < 1e-6) return 0;
    const s = Math.min(d1, d2), l = Math.max(d1, d2), n = (s / l) ** 2, th = L > 0 ? 2 * Math.atan((l - s) / 2 / L) / D2R : 180;
    if (d2 > d1) { const a = lerpT(EXP50, th), b = lerpT(EXP25, th); return n >= 0.5 ? a * (1 - n) / 0.5 : n >= 0.25 ? b + (a - b) * (n - 0.25) / 0.25 : b * (1 - n) / 0.75; }
    const a = lerpT(CON2, th) / 4, b = lerpT(CON4, th) / 16, r = 1 / n; return r <= 2 ? a * (r - 1) : r <= 4 ? a + (b - a) * (r - 2) / 2 : b;
  }
  // converter brick: Shah and London's developing laminar flow in square cells, and the face's step in and out (the page's catDp)
  function brickDp(Q, rho, mu, g) {
    const pitch = 0.0254 / Math.sqrt(g.cpsi), w = pitch - g.mil * 2.54e-5, ofa = (w / pitch) ** 2, v = Q / (area(g.D) * ofa), Re = rho * v * w / mu, x = g.L / (w * Re);
    const s = 3.44 / Math.sqrt(x), fRe = s + (14.227 + 1.43 / (4 * x) - s) / (1 + 0.00029 / (x * x)), q = rho * v * v / 2;
    return { dp: (4 * (fRe / Re) * (g.L / w) + 0.5 * (1 - ofa) + (1 - ofa) ** 2) * q, Re, v };
  }
  // a maker's flow rating -> K on the inlet head, less one head for the jet leaving the bench (junction of element_flow.csv rows 1 and 2)
  const ratedK = (cfm, inH2O, d) => Math.max(0, inH2O * 249.089 / (0.5 * 1.204 * (cfm * 0.000471947 / area(d)) ** 2) - 1);
  const WYE = r => r <= 0.5 ? 0.30 : r >= 1 ? 0.25 : 0.30 - 0.05 * (r - 0.5) / 0.5;      // dividing symmetrical wye, common head, by branch/common area
  // converging symmetrical wye, equal sides, common head, by the angle of each side (Idelchik 7-30 via ASHRAE 5-33; the drawing's area rule is not legible)
  const MERGE = [[0, 0], [15, 0.10], [30, 0.28], [45, 0.56]], mergeK = a => lerpT(MERGE, a);
  const TURNDOWN = 0.45;                                    // over a straight exit: ASHRAE fitting 2-10 against 2-1
  const VBAND_K = 0.01;                                     // a 1 mm step at the joint, derived (validation/gaspath/bend_loss.csv)

  /* ---------------- parts ---------------- */
  // fields: [key, label, kind ('len' mm small, 'long' mm, 'deg', 'num'), default, min, max]
  const TYPES = {
    straight: { name: 'Straight tube', f: [['L', 'Length', 'long', 304.8, 5, 6000]] },
    bend: { name: 'Mandrel bend', f: [['ang', 'Angle', 'deg', 45, 1, 180], ['clr', 'Centerline radius', 'len', 114.3, 15, 1500], ['roll', 'Clock', 'deg', 0, -360, 360]] },
    pie: { name: 'Pie-cut bend', f: [['ang', 'Angle', 'deg', 90, 5, 180], ['clr', 'Centerline radius', 'len', 114.3, 15, 1500], ['per90', 'Pieces per 90°', 'num', 5, 2, 20], ['roll', 'Clock', 'deg', 0, -360, 360]] },
    flex: { name: 'Flex pipe, lined', f: [['L', 'Length', 'len', 152.4, 30, 1000]] },
    vband: { name: 'V-band joint', f: [['L', 'Length over both flanges', 'len', 25.4, 5, 100]] },
    flange: { name: 'Flange joint, bolted', f: [['L', 'Both flanges and the gasket', 'len', 20.6, 4, 80], ['D', 'Across the flange', 'len', 127, 40, 300], ['bolts', 'Bolts', 'num', 3, 2, 8]] },
    reducer: { name: 'Reducer or expander', f: [['od2', 'Outlet outside diameter', 'len', 88.9, 20, 250], ['L', 'Length', 'len', 101.6, 5, 1000]] },
    cat: { name: 'Converter', f: [['D', 'Brick diameter', 'len', 101.6, 40, 300], ['L', 'Brick length', 'len', 101.6, 20, 400], ['cone', 'Cone length, each end', 'len', 50.8, 0, 300], ['cpsi', 'Cells per square inch', 'num', 200, 50, 1200], ['mil', 'Cell wall, thousandths', 'num', 2, 0.5, 12]] },
    muffler: { name: 'Muffler or resonator', f: [['L', 'Body length', 'long', 355.6, 50, 1500], ['D', 'Body diameter', 'len', 152.4, 40, 500], ['kind', 'Inside', 'pick', 'pack', ['pack', 'chamber', 'rated']], ['cfm', 'Maker’s flow, cfm', 'num', 500, 20, 5000], ['inh', 'at inches of water', 'num', 28, 1, 60]] },
    split: { name: 'Y split', f: [['od2', 'Each outlet, outside diameter', 'len', 63.5, 20, 200], ['ang', 'Angle of each side', 'deg', 20, 5, 60], ['L', 'Length', 'len', 152.4, 40, 600], ['roll', 'Clock', 'deg', 90, -360, 360]] },
    merge: { name: 'Y merge, two into one', f: [['od2', 'Outlet, outside diameter', 'len', 88.9, 20, 250], ['ang', 'Angle of each side', 'deg', 15, 5, 45], ['L', 'Length', 'len', 203.2, 60, 800], ['roll', 'Clock', 'deg', 90, -360, 360]] },
    tip: { name: 'Tip, straight', f: [['L', 'Length', 'len', 152.4, 20, 1000]], end: true },
    turndown: { name: 'Tip, turned down', f: [['ang', 'Angle', 'deg', 60, 10, 90], ['clr', 'Centerline radius', 'len', 114.3, 15, 500]], end: true }
  };
  let seq = 0;
  const uid = () => 'p' + (++seq);                         // counted, never random: layout() moves the count past every id it meets, so a loaded system's are not reused
  function makePart(type, over, od) {
    const T = TYPES[type]; if (!T) throw new Error('no such part: ' + type);
    const p = { id: uid(), type, kids: type === 'split' ? [null, null] : T.end ? [] : [null] };
    T.f.forEach(f => { p[f[0]] = f[3]; });
    if (od > 0) { if (T.f.some(f => f[0] === 'clr')) p.clr = 1.5 * od; if (type === 'reducer' || type === 'merge') p.od2 = od + 12.7; if (type === 'split') p.od2 = Math.max(25.4, od - 12.7); if (type === 'cat') p.D = Math.max(101.6, od + 25.4); if (type === 'flange') p.D = od + 50.8; if (type === 'muffler') p.D = Math.max(127, 2 * od); }
    return Object.assign(p, over || {});
  }
  const newSystem = () => ({ v: 1, start: { kind: 'turbo', od: 76.2, wall: 1.651, x: 0, y: 0, z: 600, yaw: 0, pitch: 0 },
    flow: { by: 'hp', hp: 400, bsfc: 0.55, afr: 11.8, lbmin: 40, T: 800, cool: 40 }, target: { on: false, x: 3500, y: 500, z: 300 }, root: null });
  /* every merge has a side of its own: p.side = {x, y, z, yaw, pitch (its start), od (its tube there; absent: the merge's), clr (radius to
     fit with), pct (percent of all the gas; absent or 0: an even share), match (true: made as long as the run it joins), root (its parts, a
     run whose last ones, auto, are fitted to reach the merge; it can hold merges of its own, as a 4-2-1 header does)}.
     A system saved before there could be several has one side in sys.two and sys.root2: moved onto its merge here */
  function modern(sys) { if (sys.root2 !== undefined || sys.two !== undefined) { const t = sys.two || {}, m = merges(sys)[0]; if (m && !m.side && t.on) m.side = { x: t.x, y: t.y, z: t.z, yaw: t.yaw, pitch: t.pitch, clr: t.clr, root: sys.root2 || null }; delete sys.two; delete sys.root2; } return sys; }
  // the merges in the order of layout's joins: the main run's, then those on each side in turn
  function merges(sys) { const out = [], run = p => { for (; p; p = p.kids[0]) if (p.type === 'merge') out.push(p); }; run(sys.root); for (let i = 0; i < out.length; i++) if (out[i].side) run(out[i].side.root); return out; }
  // each start's part of the gas: [main, side 1, side 2...]; a typed share is kept, the rest is split evenly
  function shares(sys) { const M = merges(sys), typed = M.map(m => m.side && m.side.pct > 0 ? Math.min(0.95, m.side.pct / 100) : null), t = typed.reduce((a, x) => a + (x || 0), 0), f = t > 0.95 ? 0.95 / t : 1, even = (1 - t * f) / (1 + typed.filter(x => x === null).length), s = typed.map(x => x === null ? even : x * f); return [1 - s.reduce((a, x) => a + x, 0)].concat(s); }

  /* edit: every function changes the system given */
  function walk(sys, fn) { modern(sys); (function go(p, par, k, rk) { if (!p) return; fn(p, par, k, rk); if (p.side) go(p.side.root, null, 0, p.id); p.kids.forEach((c, i) => go(c, p, i, rk)); })(sys.root, null, 0, 'root'); }
  // the first part of a run: the main one ('root') or the side of the merge with that id
  const setRoot = (sys, rk, v) => { if (rk === 'root') sys.root = v; else find(sys, rk).p.side.root = v; };
  function find(sys, id) { let r = null; walk(sys, (p, par, k, rk) => { if (p.id === id) r = { p, par, k, rk }; }); return r; }
  // snap a part on an open end ({par: id or null, k})
  function attach(sys, at, part) { if (!at.par) { if (sys.root) return false; sys.root = part; return true; } const f = find(sys, at.par); if (!f || f.rk !== 'root' || !(at.k < f.p.kids.length) || f.p.kids[at.k]) return false; f.p.kids[at.k] = part; return true; }
  // put a part in front of an existing one (it takes the old one's place; the old one follows on its first outlet)
  function insertBefore(sys, id, part) { const f = find(sys, id); if (!f || !part.kids.length) return false; part.kids[0] = f.p; if (f.par) f.par.kids[f.k] = part; else setRoot(sys, f.rk, part); return true; }
  // a side: a part after the one given (which may be the merge itself), or after the last one of your own (the fitted ones always stay last)
  function insertAfterB(sys, id, part) { if (!part.kids.length || part.kids.length > 1 || part.type === 'merge') return false; const f = id && find(sys, id), m = f && f.rk !== 'root' ? find(sys, f.rk).p : f && f.p.type === 'merge' ? f.p : merges(sys)[0]; if (!m || !m.side) return false; let at = f && f.rk !== 'root' && !f.p.auto ? f.p : null;
    if (!at) for (let p = m.side.root; p && !p.auto; p = p.kids[0]) at = p; if (at) { part.kids[0] = at.kids[0]; at.kids[0] = part; } else { part.kids[0] = m.side.root; m.side.root = part; } return true; }
  // take a part out: what follows closes up on its place; a split keeps its first side
  function remove(sys, id) { const f = find(sys, id); if (!f) return false; const next = f.p.kids.find(Boolean) || null; if (f.par) f.par.kids[f.k] = next; else setRoot(sys, f.rk, next); return true; }
  function clone(p) { if (!p) return null; const c = Object.assign({}, p, { id: uid() }); c.kids = p.kids.map(clone); return c; }
  // side B as the mirror of side A about the split's own plane: the same parts, every clock mirrored
  function mirrorSide(sys, id) {
    const f = find(sys, id); if (!f || f.p.type !== 'split' || !f.p.kids[0]) return false;
    const c = clone(f.p.kids[0]), roll = f.p.roll;
    (function go(p) { if (!p) return; if ('roll' in p) p.roll = wrap(2 * roll + 180 - p.roll); p.kids.forEach(go); })(c);
    f.p.kids[1] = c; return true;
  }
  const wrap = a => { a = ((a + 180) % 360 + 360) % 360 - 180; return Math.abs(a) < 1e-9 ? 0 : a; };

  /* ---------------- geometry ---------------- */
  function startFrame(s) {
    const cy = Math.cos(s.yaw * D2R), sy = Math.sin(s.yaw * D2R), cp = Math.cos(s.pitch * D2R), sp = Math.sin(s.pitch * D2R);
    return { o: [s.x, s.y, s.z], t: [cp * cy, cp * sy, sp], u: [-sp * cy, -sp * sy, cp] };
  }
  const clockDir = (F, roll) => V.add(V.mul(F.u, Math.cos(roll * D2R)), V.mul(V.cross(F.t, F.u), Math.sin(roll * D2R)));
  // the clock that turns an end toward a direction in the car's axes; null when the pipe already points along it
  function clockToward(F, dir) { const d = V.sub(dir, V.mul(F.t, V.dot(dir, F.t))); if (V.len(d) < 0.02) return null; return wrap(Math.atan2(V.dot(d, V.cross(F.t, F.u)), V.dot(d, F.u)) / D2R); }
  function sweep(F, ang, clr, roll, n, mitre) {        // the frames round a bend; mitre: straight pieces between weld planes
    const d = clockDir(F, roll), ax = V.cross(F.t, d), c = V.add(F.o, V.mul(d, clr)), R = [];
    const at = th => ({ o: V.add(c, rot(V.mul(d, -clr), ax, th)), t: rot(F.t, ax, th), u: rot(F.u, ax, th) }), A = ang * D2R;
    if (!mitre) { for (let i = 0; i <= n; i++) R.push(Object.assign(at(A * i / n), { d: rot(d, ax, A * i / n), k: 1 })); return { rings: R, end: at(A) }; }
    const w = mitre, a = A / (2 * w); R.push(Object.assign(at(0), { d, k: 1 }));
    for (let i = 0; i < w; i++) { const th = (2 * i + 1) * a, e = at(th), dd = rot(d, ax, th); R.push({ o: V.add(c, V.mul(V.sub(e.o, c), 1 / Math.cos(a))), t: e.t, u: e.u, d: dd, k: 1 / Math.cos(a), weld: true }); }
    R.push(Object.assign(at(A), { d: rot(d, ax, A), k: 1 })); return { rings: R, end: at(A) };
  }
  const wye = p => ({ stub: p.L * 0.2, leg: p.L * 0.8 / Math.cos(p.ang * D2R) }), turn = (F, ax, a) => ({ o: F.o, t: rot(F.t, ax, a), u: rot(F.u, ax, a) });
  const slide = (F, L) => ({ o: V.add(F.o, V.mul(F.t, L)), t: F.t, u: F.u });
  /* lay out the system: {parts: [{p, od, wall, od2, F (in), ends, tubes: [{rings: [{o, t, u, d, k, r}]}], line (centreline points), L}], open: [{par, k, F, od}], tips} */
  function layout(sys) {
    const parts = [], open = [], w = sys.start.wall; const joins = []; let bank = 0;
    const ringS = (F, r) => ({ o: F.o, t: F.t, u: F.u, d: F.u, k: 1, r });
    modern(sys);
    walk(sys, p => { const n = +String(p.id).slice(1); if (n > seq) seq = n; });
    const go = (p, F, od, par, k, dist, path) => {
      if (!p) { open.push({ par: par ? par.id : null, k, F, od, dist, path, bank }); return; }
      const r = od / 2, q = { p, od, od2: od, wall: w, F, dist, path, bank, tubes: [], ends: [], L: 0 };
      if (p.type === 'bend' || p.type === 'pie' || p.type === 'turndown') {
        let roll = p.roll; if (p.type === 'turndown') { roll = clockToward(F, [0, 0, -1]); if (roll === null) roll = 0; }
        const s = sweep(F, p.ang, p.clr, roll, Math.max(4, Math.ceil(p.ang / 6)), p.type === 'pie' ? pieWelds(p.ang, p.per90) : 0);
        q.roll = roll; q.tubes.push(s.rings.map(e => Object.assign(e, { r }))); q.ends = [s.end]; q.L = p.ang * D2R * p.clr;
      } else if (p.type === 'split') {
        // a mitred Y: the inlet's stub, then two straight legs, each turned by the angle
        const r2 = p.od2 / 2, W = wye(p), S = slide(F, W.stub), ax = V.cross(F.t, clockDir(F, p.roll));
        q.tubes.push([ringS(F, r), ringS(S, r)]);
        [1, -1].forEach(sg => { const E = turn(S, ax, sg * p.ang * D2R), e = slide(E, W.leg); q.tubes.push([ringS(E, r), ringS(slide(E, W.leg * 0.35), r2), ringS(e, r2)]); q.ends.push(e); });
        q.od2 = p.od2; q.L = W.stub + W.leg;
      } else if (p.type === 'merge') {
        // the split run backwards: this pipe comes in on side A's leg; clock = where side B comes from
        const r2 = p.od2 / 2, W = wye(p), S = slide(F, W.leg), ax = V.cross(F.t, clockDir(F, p.roll)), O = turn(S, ax, -p.ang * D2R), B = turn(S, ax, -2 * p.ang * D2R), b0 = slide(B, -W.leg), e = slide(O, W.stub);
        [F, b0].forEach(G => q.tubes.push([ringS(G, r), ringS(slide(G, W.leg * 0.65), r), ringS(slide(G, W.leg), r2)])); q.tubes.push([ringS(O, r2), ringS(e, r2)]);
        q.ends = [e]; q.od2 = p.od2; q.L = W.stub + W.leg; joins.push({ id: p.id, p, side: p.side, F: b0, od, at: dist, dist: dist + q.L, endB: null, joined: false, bank: joins.length + 1 });
      } else {
        const L = p.L + (p.type === 'cat' ? 2 * p.cone : 0), e = slide(F, L); q.L = L; q.od2 = p.type === 'reducer' ? p.od2 : od;
        if (p.type === 'reducer') q.tubes.push([ringS(F, r), ringS(e, p.od2 / 2)]);
        else if (p.type === 'cat') q.tubes.push([ringS(F, r), ringS(slide(F, p.cone), p.D / 2), ringS(slide(F, p.cone + p.L), p.D / 2), ringS(e, r)]);
        else if (p.type === 'muffler') { const c = Math.min(12, p.L * 0.08), a = p.D / 2; q.tubes.push([ringS(F, r), ringS(F, a - c), ringS(slide(F, c), a), ringS(slide(F, L - c), a), ringS(e, a - c), ringS(e, r)]); }
        else if (p.type === 'vband') q.tubes.push([ringS(F, r), ringS(F, r + 9), ringS(slide(F, L * 0.35), r + 12), ringS(slide(F, L * 0.65), r + 12), ringS(e, r + 9), ringS(e, r)]);
        else if (p.type === 'flange') { const f = Math.max(r + 1, p.D / 2); q.tubes.push([ringS(F, r), ringS(F, f), ringS(slide(F, L * 0.47), f), ringS(slide(F, L * 0.47), r + 2), ringS(slide(F, L * 0.53), r + 2), ringS(slide(F, L * 0.53), f), ringS(e, f), ringS(e, r)]); }
        else if (p.type === 'flex') { const m = Math.max(4, Math.round(L / 9)), R = [ringS(F, r)]; for (let i = 0; i <= m; i++) R.push(ringS(slide(F, 6 + (L - 12) * i / m), r + (i % 2 ? 6 : 3))); R.push(ringS(e, r)); q.tubes.push(R); }
        else q.tubes.push([ringS(F, r), ringS(e, r)]);
        if (!TYPES[p.type].end) q.ends = [e]; q.end = e;
      }
      if (p.type === 'turndown') { q.end = q.ends[0]; q.ends = []; }
      parts.push(q);
      p.kids.forEach((c, i) => go(c, q.ends[i], q.od2, p, i, dist + q.L, path.concat(p.type === 'split' ? [[p.id, i]] : [])));
      if (TYPES[p.type].end) open.push({ par: p.id, k: -1, F: q.end, od: q.od2, dist: dist + q.L, path, bank, done: true });
    };
    go(sys.root, startFrame(sys.start), sys.start.od, null, 0, 0, []);
    for (let i = 0; i < joins.length; i++) { const m = joins[i]; if (!m.side) continue; bank = m.bank; const n = open.length; go(m.side.root, startFrame(m.side), m.side.od > 0 ? m.side.od : m.od, null, 0, 0, []); m.endB = open.splice(n)[0] || null;
      m.joined = !!m.endB && V.len(V.sub(m.endB.F.o, m.F.o)) < 1 && V.dot(m.endB.F.t, m.F.t) > 0.99995 && Math.abs(m.endB.od - m.od) < 0.01; }
    // the low point, each ring's lowest edge: r x the horizontal share of the ring's plane
    let low = null; parts.forEach(q => q.tubes.forEach(T => T.forEach(e => { const z = e.o[2] - e.r * Math.sqrt(Math.max(0, 1 - e.t[2] ** 2)); if (!low || z < low.z) low = { z, id: q.p.id }; })));
    return { parts, open, low, tips: open, joins, merge: joins[0] || null, endB: joins[0] ? joins[0].endB : null, joined: joins.length > 0 && joins.every(m => m.joined) };
  }

  /* a run of tube from an open end to a point and direction: straight, bend, straight, bend, straight, both bends of one
     radius. The two corners sit on the two ends' own lines (a along the first, b back along the second); a and b are searched
     for the least tube plus a charge for turning, or for the length wanted when it can be had. {parts, turn (deg), len} or null when it cannot be done */
  function routeTo(F, G, od, clr, want) {
    const ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, V.dot(a, b)))), R = clr || 1.5 * od;
    const at = (a, b) => { const c1 = V.add(F.o, V.mul(F.t, a)), c2 = V.sub(G.o, V.mul(G.t, b)), v = V.sub(c2, c1), D = V.len(v), h = D > 1e-9 ? V.mul(v, 1 / D) : F.t, q1 = ang(F.t, h), q2 = ang(h, G.t); if (q1 > 2.8 || q2 > 2.8) return null;
      const T1 = R * Math.tan(q1 / 2), T2 = R * Math.tan(q2 / 2), s = [a - T1, D - T1 - T2, b - T2], short = s.reduce((x, y) => x + Math.max(0, -y), 0); return { a, b, h, q1, q2, s, cost: (want > 0 ? 30 * Math.abs(s[0] + s[1] + s[2] + R * (q1 + q2) - want) : s.reduce((x, y) => x + Math.max(0, y), 0)) + 2.5 * R * (q1 + q2) + 60 * short, short }; };
    const span = Math.max(V.len(V.sub(G.o, F.o)), want ? want / 2 : 0); let best = null; const N = 26, tryAt = (a, b) => { if (a < 0 || b < 0) return; const x = at(a, b); if (x && (!best || x.cost < best.cost)) best = x; };
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) tryAt((span + 4 * R) * (i / N) ** 1.6, (span + 4 * R) * (j / N) ** 1.6);
    if (!best) return null; for (let h = (span + 4 * R) / N; h > 1e-7; h *= 0.6) for (let k = 0; k < 6; k++) { const { a, b } = best; [[h, 0], [-h, 0], [0, h], [0, -h], [h, h], [-h, -h], [h, -h], [-h, h]].forEach(d => tryAt(a + d[0], b + d[1])); if (best.a === a && best.b === b) break; }
    if (best.short > 0.05) return null; const out = []; let f = F;
    const line = L => { if (L > 0.3) { out.push(makePart('straight', { L })); f = slide(f, L); } }, bend = to => { const q = ang(f.t, to); if (q < 1e-4) return; const p = makePart('bend', { ang: q / D2R, clr: R, roll: clockToward(f, to) }), k = clockToward(f, to); p.roll = k === null ? 0 : k; out.push(p); f = sweep(f, p.ang, R, p.roll, 4, 0).end; };
    line(best.s[0]); bend(best.h); line(best.s[1]); bend(G.t); line(best.s[2]);
    if (V.len(V.sub(f.o, G.o)) > 0.99 || V.dot(f.t, G.t) < 0.99995) return null;
    return { parts: out, turn: (best.q1 + best.q2) / D2R, len: out.reduce((x, p) => x + (p.type === 'bend' ? p.ang * D2R * R : p.L), 0) };
  }
  /* the fitted parts of every side, made again: call after every change. {ok, by: {merge id: {ok, turn, len} or {ok: false, size}}}; not ok when
     no pair of bends reaches */
  function fit(sys) {
    modern(sys); const by = {}, old = {}, last = {};
    merges(sys).forEach(m => { if (!m.side) return; const o = old[m.id] = []; let at = null, p = m.side.root; while (p && !p.auto) { at = p; p = p.kids[0]; } for (; p; p = p.kids[0]) if (p.auto) o.push(p.id); if (at) at.kids[0] = null; else m.side.root = null; last[m.id] = at; });
    layout(sys).joins.forEach(j => { const m = j.p; if (!m.side) return; if (!j.endB) { by[m.id] = { ok: false }; return; }
      const size = Math.abs(j.endB.od - j.od) >= 0.01, R = size ? null : routeTo(j.endB.F, j.F, j.od, m.side.clr, m.side.match ? Math.max(1, j.at - j.endB.dist) : 0); if (!R) { by[m.id] = { ok: false, size }; return; }
      let at = last[m.id]; R.parts.forEach((p, i) => { p.auto = true; if (old[m.id][i]) p.id = old[m.id][i]; if (at) at.kids[0] = p; else m.side.root = p; at = p; }); by[m.id] = { ok: true, turn: R.turn, len: R.len, off: R.len + j.endB.dist - j.at }; });
    return { ok: Object.values(by).every(x => x.ok), by };
  }
  /* put a merge on an end of the main run: a bend turns the pipe toward the other side by the merge's angle, so that the outlet
     runs the way the pipe did; the new start is the first one's mirror across the car's centre (or 400 mm beside it, when that is
     the centre or is taken); the side begins as the mirror of the main run's own parts, as many of them as leave room to reach it */
  function addMerge(sys, at) {
    const L = layout(sys), e = L.open.find(o => !o.done && !o.bank && o.par === at.par && o.k === at.k); if (!e || e.path.length) return null; const s = sys.start, had = [s.y].concat(L.joins.map(j => j.side ? j.side.y : 0));
    let y = Math.abs(s.y) > 60 ? -s.y : s.y - 400; while (had.some(v => Math.abs(v - y) < 60)) y -= 400;
    const up = []; for (let f = at.par && find(sys, at.par); f; f = f.par && find(sys, f.par.id)) if (f.p.type !== 'merge') up.unshift(f.p); else up.length = 0;
    const first = !L.joins.length, m = makePart('merge', null, e.od), b = makePart('bend', { ang: m.ang }, e.od), dir = V.sub([e.F.o[0], y, e.F.o[2]], e.F.o); let roll = clockToward(e.F, dir); if (roll === null) roll = 90; b.roll = roll; m.roll = roll;
    m.side = { x: s.x, y, z: s.z, yaw: -s.yaw, pitch: s.pitch, root: null }; attach(sys, at, b); attach(sys, { par: b.id, k: 0 }, m);
    let done = false; for (let n = first ? up.length : 0; n >= 0 && !done; n--) { m.side.root = null; let last = null; up.slice(0, n).forEach(p => { const c = Object.assign({}, p, { id: uid(), kids: [null] }); delete c.side; if ('roll' in c) c.roll = wrap(-c.roll); if (last) last.kids[0] = c; else m.side.root = c; last = c; }); const g = fit(sys).by[m.id]; done = !!g && g.ok && g.turn < 100; }
    if (!done) { m.side.root = null; fit(sys); } return m;
  }

  /* a merge on a side, behind the part given (one of your own there, or the merge the side belongs to): two pipes joined before that merge.
     It keeps the pipe's size, so what follows still fits; its own side starts beside the one it joins */
  function addSideMerge(sys, id) {
    const f = find(sys, id), own = f && f.rk !== 'root' ? find(sys, f.rk).p : f && f.p.type === 'merge' ? f.p : null; if (!own || !own.side) return null; const was = JSON.stringify(own.side);
    let at = f.rk !== 'root' && !f.p.auto ? f.p : null; if (!at) for (let p = own.side.root; p && !p.auto; p = p.kids[0]) at = p; const q = layout(sys).parts.find(x => at && x.p.id === at.id), F = q ? q.ends[0] : startFrame(own.side), od = q ? q.od2 : own.side.od || find(sys, own.id) && layout(sys).joins.find(j => j.id === own.id).od;
    const used = [sys.start].concat(merges(sys).map(m => m.side).filter(Boolean)), s = own.side; let y = s.y; do y += s.y < sys.start.y ? -400 : 400; while (used.some(v => Math.abs(v.y - y) < 60 && Math.abs(v.x - s.x) < 60));
    const m = makePart('merge', { od2: od }, od); let roll = clockToward(F, [0, y - F.o[1], 0]); m.roll = roll === null ? 90 : roll; m.side = { x: s.x, y, z: s.z, yaw: s.yaw, pitch: s.pitch, root: null };
    if (at) { m.kids[0] = at.kids[0]; at.kids[0] = m; } else { m.kids[0] = s.root; s.root = m; }
    const b = makePart('straight', { L: 1.5 * od }, od); if (at) { b.kids[0] = m; at.kids[0] = b; } else { b.kids[0] = m; s.root = b; }
    // as near as the new pipe can reach it, the straight ahead shortened when what follows has no room left
    const L0 = at && at.type === 'straight' ? at.L : 0; for (const cut of [0, 0.25, 0.5, 0.75]) for (const L of [1.5 * od, 200, 350, 500, 700, 900]) { if (cut && L0 * (1 - cut) < 25) continue; if (L0) at.L = L0 * (1 - cut); b.L = L; if (fit(sys).ok) return m; } if (L0) at.L = L0;
    own.side = JSON.parse(was); fit(sys); return null;
  }
  /* a 4-2-1 header from four ports in a line: o = {od1, od2, od3, wall, pitch (port to port), pairs ('14' joins 1 with 4 and 2 with 3, '12', '13'), len1, len2
     (centreline, port to merge and merge to merge), x, y, z (port 1), side (1: ports point right, -1: left), drop (port to collector), clr (x the tube)}.
     Looks for places for the three merges where every pipe gets there at its length with two bends of one radius, and none touches another.
     {sys, off (mm, the worst length missed), gap (mm, the least room between two pipes)} or null */
  function header421(o) {
    o = Object.assign({ od1: 44.45, od2: 50.8, od3: 63.5, wall: 1.651, pitch: 95, pairs: '14', len1: 400, len2: 400, x: 0, y: 200, z: 700, side: 1, drop: 350, clr: 1.5 }, o);
    const P = { 14: [0, 3, 1, 2], 12: [0, 1, 2, 3], 13: [0, 2, 1, 3] }[o.pairs] || [0, 3, 1, 2], port = i => ({ x: o.x + o.pitch * i, y: o.y, z: o.z, yaw: 90 * o.side, pitch: 0 }), D = [1, 0, 0], a = 12, L1 = Math.max(130, 3.2 * o.od1), L2 = Math.max(150, 3.2 * o.od2), leg = L => 0.8 * L / Math.cos(a * D2R);
    // the two inlets of a merge with its throat at S, running along +x, its side coming from the way c
    const inlets = (S, c, L) => [1, -1].map(k => { const t = V.add(V.mul(D, Math.cos(a * D2R)), V.mul(c, k * Math.sin(a * D2R))); return { o: V.sub(S, V.mul(t, leg(L))), t }; });
    const R1 = o.clr * o.od1, R2 = o.clr * o.od2, F = i => startFrame(port(i)), out = o.side, len = r => r.parts.reduce((s, p) => s + (p.type === 'bend' ? p.ang * D2R * p.clr : p.L), 0);
    let seed = 7; const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }, ways = [[0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; let best = null;
    const chain = (list, parts) => { parts.forEach(p => { if (list.last) list.last.kids[0] = p; else list.first = p; list.last = p; }); };
    const line = (from, r) => { const pts = []; let f = from; r.parts.forEach(p => { if (p.type === 'bend') { const s = sweep(f, p.ang, p.clr, p.roll, Math.max(3, Math.ceil(p.ang / 12)), 0); s.rings.forEach(e => pts.push(e.o)); f = s.end; } else { const n = Math.max(1, Math.ceil(p.L / 20)); for (let i = 0; i <= n; i++) pts.push(V.add(f.o, V.mul(f.t, p.L * i / n))); f = slide(f, p.L); } }); return pts; };
    const near = (A, B) => { let m = Infinity; A.forEach(p => B.forEach(q => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < m) m = d; })); return Math.sqrt(m); };
    // a place is ten numbers from 0 to 1: tried at random, then the best one nudged about, always the same way for the same question
    let tried = 0; for (let n = 0, nudge = 0; tried < 8000 && nudge < 420 && n < 200000; n++) { const local = best && tried > 700; if (local) nudge++;
      const wob = 0.15 * Math.pow(0.985, nudge), g01 = Array.from({ length: 10 }, (_, i) => { const v = rnd(); if (!local) return v; const b = best.g[i]; return i > 4 ? b : Math.max(0, Math.min(1, b + (v - 0.5) * 2 * wob)); }), G = i => g01[i];
      const x1 = o.x + o.pitch * (0.2 + 4 * G(0)) + leg(L1), z1 = o.z - o.drop * (0.15 + 0.85 * G(1)), y1 = o.y + out * (o.od1 * 2 + o.len1 * 0.45 * G(2)), sp = o.od2 * (1.7 + 1.8 * G(3)), up = G(5) < 0.5, c1 = ways[Math.floor(G(6) * 3.999)], c2 = ways[Math.floor(G(7) * 3.999)], sx = x1 + o.od1 * 2 * (G(4) - 0.5), sg = G(8) < 0.5 ? 1 : -1;
      const S1 = [x1, y1, z1], S2 = up ? [sx, y1, z1 + sp * sg] : [sx, y1 + sp * sg, z1];
      const G1 = inlets(S1, c1, L1), G2 = inlets(S2, c2, L1), from = [F(P[0]), F(P[1]), F(P[2]), F(P[3])], to = [G1[0], G1[1], G2[0], G2[1]], pts = []; if (S2[1] * out < o.y * out + 1.5 * o.od1 || to.some((t, i) => Math.hypot(...V.sub(t.o, from[i].o)) > o.len1)) continue; tried++;
      let ok = true, off = 0, turned = 0; const runs = []; for (let i = 0; i < 4 && ok; i++) { const r = routeTo(from[i], to[i], o.od1, R1, o.len1); if (!r) { ok = false; break; } off = Math.max(off, Math.abs(len(r) - o.len1)); if (off > 25) { ok = false; break; } turned += r.turn; runs.push(r); pts.push(line(from[i], r)); } if (!ok) continue;
      let gap = Infinity; for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) { const both = (i >> 1) === (j >> 1), cut = q => both ? q.filter(x => Math.hypot(...V.sub(x, q[q.length - 1])) > 1.5 * o.od1) : q; gap = Math.min(gap, near(cut(pts[i]), cut(pts[j])) - o.od1); } if (gap < 3) continue;
      // the two secondaries: from the ends of the merges to the collector's inlets
      const E = [S1, S2].map(S => ({ o: V.add(S, V.mul(D, 0.2 * L1)), t: D, u: [0, 0, 1] })), mid = V.mul(V.add(S1, S2), 0.5), w = V.unit(V.sub(S2, S1)), c3 = Math.abs(w[0]) > 0.9 ? [0, 0, 1] : V.unit([0, w[1], w[2]]); let sec = null;
      for (let k = 0; k < 6 && !sec; k++) { const S3 = [mid[0] + 0.2 * L1 + leg(L2) + o.len2 * (0.97 - 0.07 * k), mid[1], o.z - o.drop], G3 = inlets(k % 2 ? [S3[0], S3[1], mid[2]] : S3, c3, L2), a1 = routeTo(E[0], G3[0], o.od2, R2, o.len2), a2 = a1 && routeTo(E[1], G3[1], o.od2, R2, o.len2); if (!a2) continue; const f2 = Math.max(Math.abs(len(a1) - o.len2), Math.abs(len(a2) - o.len2)), cut = q => q.filter(x => Math.hypot(...V.sub(x, q[q.length - 1])) > 1.5 * o.od2), g = near(cut(line(E[0], a1)), cut(line(E[1], a2))) - o.od2; if (f2 < 25 && g > 3) sec = { a1, a2, off: f2, g }; }
      if (!sec) continue; const all = pts.concat(), l2 = [line(E[0], sec.a1), line(E[1], sec.a2)]; all.forEach(q => l2.forEach(s => { gap = Math.min(gap, near(q, s) - (o.od1 + o.od2) / 2); })); if (gap < 3) continue;
      const worst = Math.max(off, sec.off), score = worst * 10 + turned / 4 + (sec.a1.turn + sec.a2.turn) / 4 + (gap < 12 ? (12 - gap) * 10 : 0); if (best && score >= best.score) continue; best = { g: g01, score, off: worst, gap: Math.min(gap, sec.g), runs, sec, c1, c2, c3, G1, G2 };
    }
    if (!best) return null; const sys = newSystem(), s = sys.start; function line2(f, r) { r.parts.forEach(p => { f = p.type === 'bend' ? sweep(f, p.ang, p.clr, p.roll, 4, 0).end : slide(f, p.L); }); return f; }
    Object.assign(s, port(P[0]), { kind: 'collector', cyls: String(P[0] + 1), od: o.od1, wall: o.wall }); const m1 = makePart('merge', { od2: o.od2, ang: a, L: L1 }, o.od1), m2 = makePart('merge', { od2: o.od2, ang: a, L: L1 }, o.od1), m3 = makePart('merge', { od2: o.od3, ang: a, L: L2 }, o.od2), f1 = line2(F(P[0]), best.runs[0]), f2 = line2(F(P[2]), best.runs[2]); m1.roll = clockToward(f1, best.c1); m2.roll = clockToward(f2, best.c2);
    const main = {}, sd = {}; chain(main, best.runs[0].parts); chain(main, [m1]); sys.root = main.first; chain(sd, best.runs[2].parts); chain(sd, [m2]);
    m1.side = Object.assign(port(P[1]), { cyls: String(P[1] + 1), clr: R1, match: true, root: null }); m2.side = Object.assign(port(P[3]), { cyls: String(P[3] + 1), clr: R1, match: true, root: null });
    let L = layout(sys), e = L.open.find(q => !q.done && !q.bank); const r1 = routeTo(e.F, inletsOf(best), o.od2, R2, o.len2); if (!r1) return null; chain(main, r1.parts); m3.roll = clockToward(line2(e.F, r1), best.c3); chain(main, [m3]);
    m3.side = Object.assign(port(P[2]), { cyls: String(P[2] + 1), od: o.od1, clr: R2, match: true, root: sd.first }); chain(main, [makePart('straight', { L: 200 }, o.od3)]);
    function inletsOf(b) { return line2({ o: V.add(V.add(b.G1[0].o, V.mul(b.G1[0].t, leg(L1))), V.mul(D, 0.2 * L1)), t: D, u: [0, 0, 1] }, b.sec.a1); }
    const g = fit(sys); if (!g.ok) return null; const offs = Object.values(g.by).map(x => Math.abs(x.off)); return { sys, off: Math.max(best.off, ...offs), gap: best.gap };
  }

  /* ---------------- flow ---------------- */
  function massFlow(fl) {        // kg/s of exhaust; air x fuel from the power (hp x lb/hp h x (1 + A/F)), or typed
    if (fl.by === 'flow') return fl.lbmin * 0.45359237 / 60;
    return fl.hp * fl.bsfc * (1 + fl.afr) * 0.45359237 / 3600;
  }
  /* the flow elements of one part, inlet to outlet, bores in metres */
  function elements(q) {
    const p = q.p, d = (q.od - 2 * q.wall) / 1000, m = x => x / 1000, pipe = L => ({ e: 'pipe', d, L: m(L) });
    if (p.type === 'straight' || p.type === 'tip') return [pipe(p.L)];
    if (p.type === 'flex') return [pipe(p.L)];
    if (p.type === 'flange') return [pipe(p.L)];
    if (p.type === 'vband') return [pipe(p.L), { e: 'K', d, K: () => VBAND_K }];
    if (p.type === 'bend') return [{ e: 'K', d, K: f => bendK(p.ang, m(p.clr) / d, f) * (q.pair || 1) }];
    if (p.type === 'pie') return [{ e: 'K', d, K: f => (bendK(p.ang, m(p.clr) / d, f) + PIE_C / pieWelds(p.ang, p.per90)) * (q.pair || 1) }];
    if (p.type === 'turndown') return [{ e: 'K', d, K: () => TURNDOWN }];
    if (p.type === 'reducer') { const d2 = (p.od2 - 2 * q.wall) / 1000; return [{ e: 'cone', d, d2, K: coneK(d, d2, m(p.L)) }]; }
    if (p.type === 'cat') { const D = m(p.D), c = m(p.cone); return [{ e: 'cone', d, d2: D, K: coneK(d, D, c) }, { e: 'brick', d: D, g: { D, L: m(p.L), cpsi: p.cpsi, mil: p.mil } }, { e: 'cone', d: D, d2: d, K: coneK(D, d, c) }]; }
    if (p.type === 'muffler') return p.kind === 'pack' ? [pipe(p.L)] : [{ e: 'K', d, K: () => p.kind === 'rated' ? ratedK(p.cfm, p.inh, d) : 1.2 }];
    return [];
  }
  /* solve: {md, start: state, p0, back (Pa, static above outside at the start), rows: {id: {dp0, v, M, T, md, p, note}}, tips: [{par, k, md, v, M}]} or {err} */
  function solve(sys, L) {
    L = L || layout(sys); const md = massFlow(sys.flow), fl = sys.flow, bad = { choked: true };
    if (!(md > 0) || !(fl.T > -50) || !(fl.cool >= 0)) return { err: 'Fill in the power or the exhaust flow, and the gas temperature.' };
    const byId = {}; L.parts.forEach(q => { byId[q.p.id] = q; q.pair = 1; });
    for (const q of L.parts) if (!(q.od - 2 * q.wall > 5) || !(q.od2 - 2 * q.wall > 5)) return { err: 'A tube’s wall is thicker than the tube allows. Check the diameters.', id: q.p.id };
    // bends closer than 8 diameters share their losses, pair by pair down each run (Idelchik 6-16)
    [sys.root].concat(L.joins.map(j => L.joined && j.side ? j.side.root : null)).forEach(r0 => (function run(p, last, gap) { if (!p) return; const q = byId[p.id], D = q.od - 2 * q.wall;
      if (p.type === 'bend' || p.type === 'pie') { if (last && gap / D < 8) { const k = lerpT(PAIR, gap / D) / 2; last.pair = k; q.pair = k; last = null; } else last = q; gap = 0; }
      else if (p.type === 'straight' || p.type === 'flex' || p.type === 'vband' || p.type === 'flange') gap += p.L; else last = null;
      p.kids.forEach(c => run(c, p.type === 'split' || p.type === 'merge' ? null : last, gap)); })(r0, null, 0));
    const T0 = dist => Math.max(320, fl.T + 273.15 - fl.cool * dist / 1000);
    const exit = (d, T, m) => { const s = stateP(m, d, T, PATM); if (!s) throw bad; return s; };
    // K x the head at the section of bore d, on the upstream side of the loss: p0 up from p0 down
    const upK = (m, d, T, p0, K) => { let a = p0; for (let i = 0; i < 40; i++) { const s = stateP0(m, d, T, a); if (!s) throw bad; const b = p0 + K(s) * s.H; if (Math.abs(b - a) < 1e-4) return b; a = b; } return a; };
    const fOf = (m, d, T) => haaland(4 * m / (Math.PI * d * visc(T)), d, DRAWN);
    // the subtree from p's inlet: total pressure needed there for m; rec: where to write the rows
    const atB = {}, part = shares(sys), sideOf = {}, home = {}; walk(sys, (p, a, k, rk) => { home[p.id] = rk; }); L.joins.forEach((j, i) => { sideOf[j.id] = md * part[i + 1]; }); L.joins.slice().reverse().forEach(j => { if (home[j.id] !== 'root') sideOf[home[j.id]] += sideOf[j.id]; });      // atB: the total pressure each side needs at its merge
    function need(p, od, dist, m, rec, B) {
      if (!p && B) return atB[B];
      if (!p) { const d = (od - 2 * sys.start.wall) / 1000, s = exit(d, T0(dist), m); if (rec) rec.tip = s; return s.p0; }
      const q = byId[p.id]; let p0;
      if (p.type === 'merge') {                             // the losses are on the joined flow
        const mt = L.joined ? m + sideOf[p.id] : m, sub = rec ? { rows: rec.rows, tips: rec.tips } : null, down = need(p.kids[0], p.od2, dist + q.L, mt, sub, B), d2 = (p.od2 - 2 * q.wall) / 1000, T = T0(dist);
        if (sub && sub.tip) rec.tips.push(Object.assign({ par: p.id, k: 0, md: mt }, sub.tip)); p0 = upK(mt, d2, T, down, () => mergeK(p.ang)); atB[p.id] = p0;
        if (rec) { const s = stateP0(mt, d2, T, p0); rec.rows[p.id] = { dp0: p0 - down, in: stateP0(m, (q.od - 2 * q.wall) / 1000, T, p0), v: s.v, M: s.M, md: mt }; } return p0;
      }
      if (p.type === 'split') {
        // share the flow so that both sides need the same total pressure here (a choked side counts as needing any amount)
        const side = (k, x) => { try { return need(p.kids[k], p.od2, dist + q.L, m * x, null); } catch (e) { if (e !== bad) throw e; return 1e9; } }, g = x => side(0, x) - side(1, 1 - x);
        let a = 0.02, b = 0.98, ga = g(a), gb = g(b), x = 0.5, last = 0;
        if (ga > 0) x = a; else if (gb < 0) x = b; else for (let i = 0; i < 60; i++) {      // false position with halving (Illinois); bisection past a choked end
          x = Math.abs(ga) > 1e8 || Math.abs(gb) > 1e8 ? (a + b) / 2 : (a * gb - b * ga) / (gb - ga); const y = g(x); if (Math.abs(y) < 0.05 || b - a < 1e-9) break;
          if (y > 0) { b = x; gb = y; if (last === 1) ga /= 2; last = 1; } else { a = x; ga = y; if (last === -1) gb /= 2; last = -1; } }
        const kids = [m * x, m * (1 - x)];
        const d2 = (p.od2 - 2 * q.wall) / 1000, d = (q.od - 2 * q.wall) / 1000, recs = kids.map(() => rec ? { rows: rec.rows, tips: rec.tips } : null);
        const pa = need(p.kids[0], p.od2, dist + q.L, kids[0], recs[0]), pb = need(p.kids[1], p.od2, dist + q.L, kids[1], recs[1]);
        if (rec) recs.forEach((c, i) => { if (c.tip) rec.tips.push(Object.assign({ par: p.id, k: i, md: kids[i] }, c.tip)); });
        const down = Math.max(pa, pb), T = T0(dist); p0 = upK(m, d, T, down, () => WYE((d2 / d) ** 2));
        if (rec) { const s = stateP0(m, d, T, p0), s2 = kids.map(k => stateP0(k, d2, T, down)); rec.rows[p.id] = { dp0: p0 - down, in: s, v: Math.max(s.v, s2[0].v, s2[1].v), M: Math.max(s.M, s2[0].M, s2[1].M), md: m, share: x, shares: kids }; }
        return p0;
      }
      const sub = rec ? { rows: rec.rows, tips: rec.tips } : null; const end = TYPES[p.type].end;
      p0 = need(end ? null : p.kids[0], q.od2, dist + q.L, m, sub, B);
      if (sub && sub.tip) rec.tips.push(Object.assign({ par: p.id, k: end ? -1 : 0, md: m }, sub.tip));
      const out = p0, T = T0(dist + q.L / 2); let vmax = 0, Mmax = 0, note = '';
      const seen = s => { if (!s) throw bad; if (s.v > vmax) vmax = s.v; if (s.M > Mmax) Mmax = s.M; };
      elements(q).reverse().forEach(e => {
        if (e.e === 'pipe') { const f = fOf(m, e.d, T), n = Math.min(60, Math.max(4, Math.ceil(e.L / e.d))), h = e.L / n / e.d, g = a => { const s = stateP0(m, e.d, T, a); seen(s); return f * h * s.g * a * s.M * s.M / 2; };
          for (let i = 0; i < n; i++) p0 += g(p0 + g(p0) / 2); }
        else if (e.e === 'K') { const f = fOf(m, e.d, T); p0 = upK(m, e.d, T, p0, () => e.K(f)); seen(stateP0(m, e.d, T, p0)); }
        else if (e.e === 'cone') { const s = Math.min(e.d, e.d2); p0 = upK(m, s, T, p0, () => e.K); seen(stateP0(m, s, T, p0)); }
        else { const s = stateP0(m, e.d, T, p0); if (!s) throw bad; const b = brickDp(m / s.rho, s.rho, visc(T), e.g); p0 += b.dp; if (b.Re > 2000) note = 'The cells reach Reynolds ' + Math.round(b.Re) + ', near the end of the laminar range this formula holds in: the real loss is higher.'; if (b.v > vmax) vmax = b.v; }
      });
      if (rec) rec.rows[p.id] = { dp0: p0 - out, in: stateP0(m, (q.od - 2 * q.wall) / 1000, T, p0), v: vmax, M: Mmax, md: m, note };
      return p0;
    }
    try {
      const rec = { rows: {}, tips: [] }, m1 = L.joined ? md * part[0] : md, p0 = need(sys.root, sys.start.od, 0, m1, rec); if (rec.tip) rec.tips.push(Object.assign({ par: null, k: 0, md }, rec.tip));
      const s = stateP0(m1, (sys.start.od - 2 * sys.start.wall) / 1000, T0(0), p0); if (!s) throw bad;
      const sides = L.joined ? L.joins.map((j, i) => { const m2 = md * part[i + 1], b0 = need(j.side.root, j.side.od || j.od, 0, m2, rec, j.id), b = stateP0(m2, ((j.side.od || j.od) - 2 * sys.start.wall) / 1000, T0(0), b0); if (!b) throw bad; return { id: j.id, share: part[i + 1], p0: b0, start: b, back: b.p - PATM, startHead: b0 - b.p }; }) : [];
      // per tip: the parts on the way, what they lose, and the speed change that makes up the rest of the gauge reading
      const paths = L.open.map(o => { const ids = []; let c = o.par; if (o.k === -1) { ids.push(c); } else if (c) ids.push(c); for (let f = c && find(sys, c); f && f.par; f = find(sys, f.par.id)) ids.push(f.par.id); ids.reverse();
        const tip = rec.tips.find(t => t.par === o.par && t.k === o.k), lost = ids.reduce((a, i) => a + rec.rows[i].dp0, 0); return { par: o.par, k: o.k, ids, dist: o.dist, lost, exitHead: tip ? tip.p0 - PATM : NaN, tip, bank: 0, startHead: p0 - s.p, back: s.p - PATM }; });
      const ofRun = { root: paths.slice() }; sides.forEach((two, i) => { const j = L.joins[i], own = [], from = j.id; for (let p = j.side.root; p; p = p.kids[0]) own.push(p.id); const dB = j.endB.dist, dA = byId[from].dist;      // the side's own parts, then its merge and all after it
        ofRun[from] = ofRun[home[from]].map(P => { const ids = own.concat(P.ids.slice(P.ids.indexOf(from))); return Object.assign({}, P, { ids, dist: P.dist - dA + dB, lost: ids.reduce((a, x) => a + rec.rows[x].dp0, 0), bank: i + 1, startHead: two.startHead, back: two.back }); }); paths.push(...ofRun[from]); });
      return { md, start: s, p0, back: s.p - PATM, rows: rec.rows, tips: rec.tips, paths, two: sides[0] || null, sides, share: L.joined ? part[0] : 1, startHead: p0 - s.p };
    } catch (e) { if (e !== bad) throw e; return { err: 'This much gas cannot get through: it would reach the speed of sound in the pipe. Go up in size, or check the flow.', choked: true }; }
  }

  /* ---------------- what to buy and cut ---------------- */
  // one pie-cut bend from straight tube, square-cut ends: pieces, cut angle, stick length (the page's pie-cut sum), mm
  function pieStock(p, od, kerf) { const w = pieWelds(p.ang, p.per90), a = p.ang * D2R / (2 * w), T = Math.tan(a); return { welds: w, full: w - 1, half: 2, cut: a / D2R, inside: 2 * (p.clr - od / 2) * T, centre: 2 * p.clr * T, outside: 2 * (p.clr + od / 2) * T, stock: 2 * w * p.clr * T + w * kerf / Math.cos(a) }; }
  /* the bends to buy, as stock mandrel bends (45, 90, 180 deg): pieces of one tube and radius are packed into 90s (180s for
     anything over 90), biggest first, a saw cut between pieces and off the end; then each takes the smallest stock that holds it */
  const STOCK = [45, 90, 180];
  function bendStock(list, kerf) {
    const by = {}, out = []; list.forEach(b => { const k = b.od.toFixed(2) + '|' + b.clr.toFixed(2); (by[k] = by[k] || { od: b.od, clr: b.clr, a: [] }).a.push(b.ang); });
    Object.values(by).forEach(g => { const kd = kerf / g.clr / D2R, bins = [], used = c => c.reduce((x, y) => x + y, 0) + kd * (c.length - 1), full = (c, s) => { const u = used(c); return u <= s + 1e-9 && (Math.abs(u - s) < 0.05 || u + kd <= s + 1e-9 || c.length === 1); };
      g.a.sort((x, y) => y - x).forEach(a => { const cap = a > 90 ? 180 : 90, b = bins.find(x => full(x.c.concat(a), x.cap)); if (b) b.c.push(a); else bins.push({ cap, c: [a] }); });
      bins.forEach(b => { const st = STOCK.find(x => full(b.c, x)) || 180, cut = b.c.map(x => +x.toFixed(1)).join(', '), e = out.find(o => o.od === g.od && o.clr === g.clr && o.stock === st && o.cut === cut); if (e) e.n++; else out.push({ od: g.od, clr: g.clr, stock: st, cut, whole: b.c.length === 1 && Math.abs(b.c[0] - st) < 0.05, n: 1 }); }); });
    return out.sort((a, b) => b.od - a.od || b.stock - a.stock);
  }
  function order(sys, L, kerf) {
    L = L || layout(sys); kerf = kerf === undefined ? 1.5875 : kerf; const tube = {}, buy = {}, warn = [];
    const addTube = (od, mm, cuts) => { const k = od.toFixed(3); tube[k] = tube[k] || { od, mm: 0, cuts: 0 }; tube[k].mm += mm + kerf * cuts; tube[k].cuts += cuts; }, add = (key, o) => { buy[key] = buy[key] || Object.assign({ n: 0 }, o); buy[key].n++; };
    L.parts.forEach(q => { const p = q.p, od = q.od;
      if (p.type === 'straight' || p.type === 'tip') addTube(od, p.L, 1);
      else if (p.type === 'pie') { const s = pieStock(p, od, 0); addTube(od, s.stock, 0); tube[od.toFixed(3)].mm += pieStock(p, od, kerf).stock - s.stock; tube[od.toFixed(3)].cuts += s.welds; if (s.inside <= 0) warn.push({ id: p.id, t: 'The pie cuts close up on the inside: the radius is no bigger than half the tube.' }); }
      else if (p.type === 'bend' || p.type === 'turndown') { add('b' + od + '|' + p.ang + '|' + p.clr, { type: 'bend', od, ang: p.ang, clr: p.clr }); if (p.clr <= od / 2) warn.push({ id: p.id, t: 'The bend’s radius is no bigger than half the tube: no such bend can be made.' }); }
      else if (p.type === 'merge') add('m' + od + '|' + p.od2 + '|' + p.ang, { type: 'merge', od, od2: p.od2, ang: p.ang });
      else if (p.type === 'split') add('s' + od + '|' + p.od2 + '|' + p.ang, { type: 'split', od, od2: p.od2, ang: p.ang });
      else add(p.type + [od, p.L, p.D, p.od2, p.cpsi, p.kind, p.bolts].join('|'), { type: p.type, od, od2: p.od2, L: p.L, D: p.D, cpsi: p.cpsi, kind: p.kind, bolts: p.bolts });
    });
    L.parts.forEach(q => { const p = q.p; if ((p.type === 'split' || p.type === 'merge') && wye(p).leg * Math.tan(p.ang * D2R) < (p.type === 'split' ? p.od2 : q.od) / 2) warn.push({ id: p.id, t: 'The two legs of the Y still overlap at their ends. Make it longer or open the angle.' }); });
    let joints = 0; L.parts.forEach(q => { const p = q.p; if (p.type === 'pie') joints += pieWelds(p.ang, p.per90); joints += 1; });
    return { tube: Object.values(tube).sort((a, b) => b.od - a.od), buy: Object.values(buy), joints, warn, stock: bendStock(L.parts.filter(q => q.p.type === 'bend' || q.p.type === 'turndown').map(q => ({ od: q.od, clr: q.p.clr, ang: q.p.ang })), kerf) };
  }

  /* ---------------- a scan behind it: STL in, distance out ---------------- */
/* the system for Fusion (fusion-addin/sysbuild.py): every part in build order with its sizes, what it sits on, the expression
     of the tube size it starts with, and where its ends come out; mm, degrees, the car's axes */
  function fusionDoc(sys, o) {
    const L = layout(sys), num = {}, ode = {}, r = v => Math.round(v * 1e6) / 1e6, f3 = a => a.map(r), fr = F => ({ o: f3(F.o), t: f3(F.t), u: f3(F.u) });
    L.parts.forEach((q, i) => { num[q.p.id] = 'P' + String(i + 1).padStart(2, '0'); });
    const key = id => { const i = L.joins.findIndex(j => j.id === id); return i ? 'two' + (i + 1) : 'two'; }, side = {}; walk(sys, (p, par, k, rk) => { side[p.id] = { par, k, rk }; });
    const sideOd = {}; L.joins.forEach(j => { if (j.side && j.side.od > 0 && Math.abs(j.side.od - j.od) > 0.01) sideOd[j.id] = Math.abs(j.side.od - sys.start.od) < 0.01 ? 'Pipe_OD' : r(j.side.od) + ' mm'; });
    const parts = L.parts.map(q => {
      const p = q.p, n = num[p.id], at = side[p.id], out = { n, type: p.type, name: TYPES[p.type].name.replace(/, .*/, ''), on: at.par ? num[at.par.id] : at.rk === 'root' ? 'start' : key(at.rk), k: at.par ? at.k : 0, od: r(q.od), F: fr(q.F), ends: q.ends.concat(q.end && !q.ends.length ? [q.end] : []).map(fr) };
      TYPES[p.type].f.forEach(f => { out[f[0]] = typeof p[f[0]] === 'number' ? r(p[f[0]]) : p[f[0]]; });
      if (p.type === 'turndown') out.roll = r(q.roll); if (p.type === 'pie') out.welds = pieWelds(p.ang, p.per90);
      ode[p.id] = at.par ? (/^(reducer|merge)$/.test(at.par.type) ? num[at.par.id] + '_OutletOD' : at.par.type === 'split' ? num[at.par.id] + '_LegOD' : ode[at.par.id]) : at.rk === 'root' ? 'Pipe_OD' : sideOd[at.rk] || ode[at.rk];
      if (p.type === 'split' || p.type === 'merge') { const W = wye(p), F = q.F, mg = p.type === 'merge', S = slide(F, mg ? W.leg : W.stub), ax = V.cross(F.t, clockDir(F, p.roll)), a = p.ang * D2R, neg = v => V.mul(v, -1);
        const arm = (t, l) => ({ o: f3(S.o), t: f3(t), L: r(l) });
        if (mg) { const O = turn(S, ax, -a); out.axis = f3(O.t); out.arms = [arm(neg(F.t), W.leg), arm(neg(turn(S, ax, -2 * a).t), W.leg), arm(O.t, W.stub)]; }
        else { out.axis = f3(F.t); out.arms = [arm(neg(F.t), W.stub), arm(turn(S, ax, a).t, W.leg), arm(turn(S, ax, -a).t, W.leg)]; } }
      return out; });
    const s = sys.start, st = x => ({ x: r(x.x), y: r(x.y), z: r(x.z), yaw: r(x.yaw), pitch: r(x.pitch) });
    const sides = L.joins.filter(j => j.side && j.side.root).map(j => Object.assign(st(j.side), { key: key(j.id), od_e: j.side.od > 0 && Math.abs(j.side.od - j.od) > 0.01 ? (Math.abs(j.side.od - s.od) < 0.01 ? 'Pipe_OD' : r(j.side.od) + ' mm') : ode[j.id], match: j.side.match || undefined, merge: num[j.id], clr: r(j.side.clr || 1.5 * j.od) }));
    parts.forEach((p, i) => { if (L.parts[i].p.auto) p.fitted = true; });
    return { format: 'system-builder', version: 1, units: o && o.units === 'mm' ? 'mm' : 'in', title: o && o.title || 'Exhaust system', start: Object.assign(st(s), { od: r(s.od), wall: r(s.wall) }), two: sides[0] || null, sides, parts };
  }
  function readStl(buf) {          // ArrayBuffer -> Float32Array of triangle corners, in the file's units (mm)
    const dv = new DataView(buf), n = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0;
    if (n > 0 && 84 + 50 * n === buf.byteLength) { const o = new Float32Array(n * 9); for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) o[i * 9 + k] = dv.getFloat32(84 + 50 * i + 12 + 4 * k, true); return o; }
    const s = new TextDecoder().decode(buf), re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g, a = []; let m; while ((m = re.exec(s))) a.push(+m[1], +m[2], +m[3]);
    if (!a.length || a.length % 9 || !a.every(Number.isFinite)) throw new Error('This is not an STL mesh.'); return new Float32Array(a);
  }
  function closest(p, a, b, c) {   // nearest point of a triangle (Ericson, Real-Time Collision Detection 5.1.5)
    const ab = V.sub(b, a), ac = V.sub(c, a), ap = V.sub(p, a), d1 = V.dot(ab, ap), d2 = V.dot(ac, ap); if (d1 <= 0 && d2 <= 0) return a;
    const bp = V.sub(p, b), d3 = V.dot(ab, bp), d4 = V.dot(ac, bp); if (d3 >= 0 && d4 <= d3) return b;
    const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return V.add(a, V.mul(ab, d1 / (d1 - d3)));
    const cp = V.sub(p, c), d5 = V.dot(ab, cp), d6 = V.dot(ac, cp); if (d6 >= 0 && d5 <= d6) return c;
    const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return V.add(a, V.mul(ac, d2 / (d2 - d6)));
    const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return V.add(b, V.mul(V.sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6)));
    const k = 1 / (va + vb + vc); return V.add(a, V.add(V.mul(ab, vb * k), V.mul(ac, vc * k)));
  }
  function scanGrid(tris, cell) {
    const g = new Map(), c = cell || 40, key = (i, j, k) => i + ',' + j + ',' + k, n = tris.length / 9;
    for (let i = 0; i < n; i++) { const lo = [0, 1, 2].map(k => Math.floor(Math.min(tris[i * 9 + k], tris[i * 9 + 3 + k], tris[i * 9 + 6 + k]) / c)), hi = [0, 1, 2].map(k => Math.floor(Math.max(tris[i * 9 + k], tris[i * 9 + 3 + k], tris[i * 9 + 6 + k]) / c));
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const q = key(x, y, z); let L = g.get(q); if (!L) g.set(q, L = []); L.push(i); } }
    return { g, c, tris, key };
  }
  function scanDist(G, p, max) {
    const c = G.c, lo = p.map(v => Math.floor((v - max) / c)), hi = p.map(v => Math.floor((v + max) / c)); let best = max, seen = new Set();
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const L = G.g.get(G.key(x, y, z)); if (!L) continue;
      for (const i of L) { if (seen.has(i)) continue; seen.add(i); const t = G.tris, a = i * 9, q = closest(p, [t[a], t[a + 1], t[a + 2]], [t[a + 3], t[a + 4], t[a + 5]], [t[a + 6], t[a + 7], t[a + 8]]), d = V.len(V.sub(p, q)); if (d < best) best = d; } }
    return best < max ? best : Infinity;
  }
  /* clearance of each part to the scan: the centreline's distance less the radius there, sampled every `step` mm; only down
     to `near` mm (further reads as clear). Within `skip` mm of the start is left out: the flange it bolts to touches. */
  function clearance(L, G, near, step, skip) {
    const out = {}; near = near || 50; step = step || 12; const s0 = L.parts.filter(q => !q.dist).map(q => q.F.o);
    L.parts.forEach(q => { let m = Infinity; q.tubes.forEach(T => { for (let i = 1; i < T.length; i++) { const a = T[i - 1], b = T[i], n = Math.max(1, Math.ceil(V.len(V.sub(b.o, a.o)) / step)); for (let k = i === 1 ? 0 : 1; k <= n; k++) { const x = k / n, o = V.add(a.o, V.mul(V.sub(b.o, a.o), x)), r = a.r + (b.r - a.r) * x; if (s0.some(z => V.len(V.sub(o, z)) < (skip === undefined ? 40 : skip))) continue; const d = scanDist(G, o, r + near) - r; if (d < m) m = d; } } }); out[q.p.id] = m; });
    return out;
  }

  const api = { modern, merges, shares, fusionDoc, V, TYPES, GAS, PATM, gammaOf, visc, haaland, stateP0, stateP, bendK, coneK, brickDp, ratedK, pieWelds, WYE, mergeK, routeTo, fit, addMerge, addSideMerge, header421, insertAfterB, newSystem, makePart, attach, insertBefore, remove, mirrorSide, find, walk, clone, wrap,
    startFrame, clockDir, clockToward, layout, massFlow, elements, solve, order, bendStock, pieStock, readStl, scanGrid, scanDist, clearance };
  root.SysCore = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
