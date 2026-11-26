// trace13.js (round thirteen, item 2): where the 660 twin's run through its played line first goes wrong at 9,750 RPM. The page's
// kernel in Node with debug hooks in this copy only: after every step's prim (the runSpeed loop that finds the fastest wave) each
// pipe is scanned for a cell whose pressure was clamped to the floor (prim's max(1, ...)), whose density hit the q1 floor, or that
// is not finite; and in stepPipe, a face whose MUSCL-Hancock predicted state lost positivity (the fallback to the cell's own
// state). The first of each is kept with its step, time, crank angle, pipe (its place in the line), cell and the states of the
// cell and its two neighbours (rho, u, p, T, Mach), with the time step and the smallest cell; then the run stops.
// WATCH=k [S0=step] [EVERY=5]: the states of pipe k's cells and the last two of pipe k - 1 every EVERY steps from S0.
//   RPM=9750 DX=0.02 [SPEC=specSys] [PATCH=<patches13 name>] node tools/sound/r13/trace13.js > tools/sound/r13/results/trace13_<...>.json
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
let src = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
const rep = (a, b) => { if (src.split(a).length !== 2) throw new Error('hook text not found once: ' + a.slice(0, 70)); src = src.replace(a, b); };
if (process.env.PATCH) for (const nm of process.env.PATCH.split(',')) for (const [a, b] of require('./patches13.js')[nm]) rep(a, b);
// 1. the scan after each step's prim
rep('for(const P of all){ prim(P); const v=maxSpeed(P); if(v>smax) smax=v; if(P.dx<dmin) dmin=P.dx; }',
  'for(const P of all){ prim(P); const v=maxSpeed(P); if(v>smax) smax=v; if(P.dx<dmin) dmin=P.dx; } if(globalThis.__T) globalThis.__T.scan(all,st.th,dmin,smax);');
// 2. the predictor's positivity fallback in stepPipe
rep('if(!(ra>0&&pa>0)){ ra=r[a]; ua=u[a]; pa=p[a]; xa=x[a]; }', 'if(!(ra>0&&pa>0)){ if(globalThis.__T) globalThis.__T.fall(P,a,j,"left"); ra=r[a]; ua=u[a]; pa=p[a]; xa=x[a]; }');
rep('if(!(rb>0&&pb>0)){ rb=r[b]; ub=u[b]; pb=p[b]; xb=x[b]; }', 'if(!(rb>0&&pb>0)){ if(globalThis.__T) globalThis.__T.fall(P,b,j,"right"); rb=r[b]; ub=u[b]; pb=p[b]; xb=x[b]; }');
const WS = new Function(src + '\nreturn wsFactory();')();
const T = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'r11', 'results', 'twin_spec_r11.json'), 'utf8'));
const RPM = +(process.env.RPM || 9750), DX = +(process.env.DX || 0.02), s = JSON.parse(JSON.stringify(T[process.env.SPEC || 'specSys']));
const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt);
let step = 0, names = null; const ev = { watch: [], firstFloor: null, firstNaN: null, firstFallbacks: [], minP: [] };
const cellState = (P, i) => { if (i < 0 || i >= P.n) return null; const T_ = P.p[i] / (P.Rm[i] * P.r[i]), c = Math.sqrt(P.g[i] * P.p[i] / P.r[i]);
  return { i, rho: +P.r[i].toPrecision(5), u: +P.u[i].toFixed(1), p_kPa: +(P.p[i] / 1000).toFixed(2), T_K: +T_.toFixed(0), M: +(P.u[i] / c).toFixed(3), A_cm2: +(P.A[i] * 1e4).toFixed(2) }; };
const where = (all, P) => { const k = all.indexOf(P); return { pipe: k, start_m: P.start != null ? +P.start.toFixed(3) : null, n: P.n, dx_mm: +(P.dx * 1000).toFixed(2), L_m: +(P.n * P.dx).toFixed(3), D0_mm: +(P.D[0] * 1000).toFixed(1), D1_mm: +(P.D[P.n - 1] * 1000).toFixed(1) }; };
let ALL = null, TH = 0;
globalThis.__T = {
  scan(all, th, dmin, smax) { ALL = all; TH = th; step++; let mp = Infinity, mpAt = null;
    for (const P of all) for (let i = 0; i < P.n; i++) { const bad = !(Number.isFinite(P.p[i]) && Number.isFinite(P.r[i]) && Number.isFinite(P.u[i]));
      if (P.p[i] < mp) { mp = P.p[i]; mpAt = [P, i]; }
      if (bad && !ev.firstNaN) ev.firstNaN = { step, th: +th.toFixed(2), where: where(all, P), cells: [cellState(P, i - 1), cellState(P, i), cellState(P, i + 1)], dmin_mm: dmin * 1000, smax };
      if (!bad && P.p[i] <= 1.0000001 && !ev.firstFloor) ev.firstFloor = { step, th: +th.toFixed(2), where: where(all, P), cells: [cellState(P, i - 2), cellState(P, i - 1), cellState(P, i), cellState(P, i + 1), cellState(P, i + 2)], dmin_mm: dmin * 1000, smax };
      if (!bad && P.q1[i] <= 1.0000001e-6 * P.A[i] && !ev.firstFloor) ev.firstFloor = { kind: 'density floor', step, th: +th.toFixed(2), where: where(all, P), cells: [cellState(P, i - 1), cellState(P, i), cellState(P, i + 1)] }; }
    if (process.env.WATCH && step >= +(process.env.S0 || 0) && step % +(process.env.EVERY || 5) === 0 && ev.watch.length < 400) { const k = +process.env.WATCH, P = all[k], Q = all[k - 1];
      ev.watch.push({ step, th: +th.toFixed(2), up: [cellState(Q, Q.n - 2), cellState(Q, Q.n - 1)], cone: [cellState(P, 0), cellState(P, 1), cellState(P, 2), cellState(P, 3), cellState(P, 4), cellState(P, 5)] }); }
    if (step % 200 === 0 || mp < 20000) ev.minP.push([step, +th.toFixed(1), +(mp / 1000).toFixed(2), mpAt ? all.indexOf(mpAt[0]) : null, mpAt ? mpAt[1] : null]);
    if (ev.firstNaN) throw new Error('stop: not finite'); },
  fall(P, i, j, side) { if (ev.firstFallbacks.length < 12) ev.firstFallbacks.push({ step, th: +TH.toFixed(2), side, face: j, where: ALL ? where(ALL, P) : null, cells: [cellState(P, i - 1), cellState(P, i), cellState(P, i + 1)] }); }
};
globalThis.__CHOKE = { n: 0, log: [], nb: [] };
let err = null; const t0 = Date.now();
try { WS.runSpeed(eng, { rpm: RPM, cycles: 2, dx: DX }); } catch (e) { err = e.message; }
const out = { rpm: RPM, dx: DX, spec: process.env.SPEC || 'specSys', patch: process.env.PATCH || null, steps: step, stopped: err, seconds: (Date.now() - t0) / 1000,
  pipes: ALL ? ALL.map((P, k) => where(ALL, P)) : null, firstFloor: ev.firstFloor, firstFallbacks: ev.firstFallbacks, firstNaN: ev.firstNaN, minPressureTrace_step_deg_kPa_pipe_cell: ev.minP.slice(-80), watch: ev.watch, choke: globalThis.__CHOKE };
console.log(JSON.stringify(out, null, 1));
