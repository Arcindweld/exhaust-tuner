// iso14.js (round fourteen, item 1): tools/sound/r13/iso13.js unchanged but for these two lines: the patches from
// tools/sound/r14/patches14.js (taylor: the linearised entropy-gradient form, globalThis.__TAYLOR.caps counted) and the specs from
// tools/sound/r13/results. Round thirteen's header:
// iso13.js (round thirteen, item 1): which element carries the level's dependence on the cell size. The page's solver (wsFactory)
// and wsndSpeedRun loaded in Node; the specs are the page's own (specs13.js -> results/specs13.json). Each case: no load at the
// test speed (3,750 RPM, the default V8's stationary test), from cold, at each cell size. What is read is the solver's own tip,
// before any after-the-run filter (no packing filter, no ground, no jet): the outlet's volume source rho0 A u of the first exit
// (sndSrcOf's way: A from sum mdot / sum rho u; tipMassFlux: the face's mass flux itself, the source before round five; tipMassOverMeanRho: rho0 mdot / the end cell's mean density, the volume source with the gas's density held at its mean; tipFaceSpeed (PATCH uface): rho0 A u at the open end's face; tipT: the end cell's temperature, its half orders in the same arithmetic, a relative level only), its recorded cycles averaged at 720 points a cycle, and its monopole pressure
// at 0.5 m (20 in) free field, rho0 dQ/dt / (4 pi r). Read in fixed bands, so a finer grid admitting higher harmonics does not
// enter: each of the first 12 half orders (31.25 Hz apart at 3,750 RPM), and the A-weighted sum of every half order to 1 kHz.
// One debug hook in this copy of the kernel, not in the page: the smallest cell (which sets every pipe's time step) and the
// pipes' cell counts and sizes are kept the first step.
//   CASES=a,b,c DX=0.04,0.02,0.01,0.005 [RPM=3750] [PATCH=<name>] [OPT={"endRad":null} (keys set on spec.opt; null deletes)] [LOAD=none|wot|fixed (default none)] [PFIX=50662 (Pa, LOAD fixed: the target search's part throttle)] [VREC=1 (cylinder 1's valve flow and port pressure, harmonics of the 720-degree cycle)] node tools/sound/r13/iso13.js > results/iso13_<name>.json
// PATCH (an experiment on this copy only): see the PATCHES table below.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
let src = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
const H1 = 'let dt=0.8*dmin/Math.max(smax,sj);';
if (src.split(H1).length !== 2) throw new Error('hook line not found once');
src = src.replace(H1, H1 + ' if(globalThis.__H&&!globalThis.__H.pipes){ globalThis.__H.dmin=dmin; globalThis.__H.pipes=all.map(P=>[P.n,+P.dx.toFixed(5),+(P.n*P.dx).toFixed(4)]); }');
const H2 = 'vEx[k]=valveFlow(eng.CdAex(tk),cy,ep,0);';   // VREC=1: cylinder 1's exhaust valve flow and its port cell's pressure over the recorded cycles
if (process.env.VREC) { if (src.split(H2).length !== 2) throw new Error('valve hook not found once'); src = src.replace(H2, H2 + ' if(rec&&c>=nCyc-recN&&k===0&&globalThis.__H){ (globalThis.__H.v=globalThis.__H.v||[]).push([tk,vEx[k].m,ep.p[0]]); }'); }
const PATCHES = require('./patches14.js');
const PATCH = process.env.PATCH || '';
if (PATCH.split(',').includes('taylor')) globalThis.__TAYLOR = { k: +(process.env.TK || 1) };   // TK: a multiple of Taylor's coefficient (1 = his)
if (PATCH) for (const nm of PATCH.split(',')) { for (const [a, b] of PATCHES[nm]) { if (src.split(a).length !== 2) throw new Error('patch ' + PATCH + ': text not found once: ' + a.slice(0, 80)); src = src.replace(a, b); } }
const WS = new Function(src + '\nreturn wsFactory();')();
const grab = name => { const a = html.indexOf('function ' + name + '('); let d = 0, i = html.indexOf('{', a); for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (!d) break; } } return html.slice(a, i + 1); };
const wsndSpeedRun = new Function('return ' + grab('wsndSpeedRun'))();
const SP = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'r13', 'results', process.env.SPECS || 'specs13.json'), 'utf8'));
const RHO0 = 101325 / (287.05 * 298.15), RPM = +(process.env.RPM || 3750);
const CASES = (process.env.CASES || 'open,a,b,c,d,e').split(','), DXS = (process.env.DX || '0.04,0.02,0.01,0.005').split(',').map(Number);
const aW = f => { const f2 = f * f; return 20 * Math.log10(12194 ** 2 * f2 * f2 / ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))) + 2.0; };
function tip(rec, j, mode) { const a = rec.angle, o = rec.outs[j], st = [0]; for (let i = 1; i < a.length; i++) if (a[i] < a[i - 1] - 180) st.push(i);
  const cyc = st.map((s0, k) => [s0, k + 1 < st.length ? st[k + 1] : a.length]).filter(([s0, e]) => e - s0 >= 36 && a[e - 1] - a[s0] >= 600), N = 720;
  let sm = 0, su = 0; for (let i = 0; i < o.mdot.length; i++) { sm += o.mdot[i]; su += o.rho[i] * o.u[i]; } const A = sm / su;
  const rbar = o.rho.reduce((a, v) => a + v, 0) / o.rho.length, y = mode === 'uface' ? o.uf.map(u => RHO0 * A * u) : mode === 'mbar' ? o.mdot.map(m => RHO0 * m / rbar) : mode === 'T' ? o.T.slice() : mode === 'p' ? o.u.map(() => 0) : mode === 'mass' ? o.mdot.slice() : o.u.map(u => RHO0 * A * u), Q = new Float64Array(N);
  cyc.forEach(([s0, e]) => { let jx = s0; for (let i = 0; i < N; i++) { while (jx < e - 2 && a[jx + 1] <= i) jx++; const d = a[jx + 1] - a[jx]; Q[i] += (d > 0 ? y[jx] + (i - a[jx]) / d * (y[jx + 1] - y[jx]) : y[jx]) / cyc.length; } });
  const T = 120 / RPM, ho = []; for (let k = 1; k <= 64; k++) { let re = 0, im = 0; for (let i = 0; i < N; i++) { const ph = 2 * Math.PI * k * i / N; re += Q[i] * Math.cos(ph); im -= Q[i] * Math.sin(ph); }
    const Qk = 2 * Math.hypot(re, im) / N, f = k / T, pk = 1.2 * 2 * Math.PI * f * (Qk / 1.2) / (4 * Math.PI * 0.5); ho.push({ k, f, L: 20 * Math.log10(Math.max(1e-12, pk / Math.SQRT2 / 20e-6)) }); }
  // (Qk above is the volume source's mass form rho0 A u; dQ/dt in mass units over rho0, times rho0: rho0 w |Q| / (4 pi r))
  const la1k = 10 * Math.log10(ho.filter(h => h.f <= 1000).reduce((s, h) => s + Math.pow(10, (h.L + aW(h.f)) / 10), 0));
  const oct = [63, 125, 250, 500, 1000].map(fc => ({ fc, L: +(10 * Math.log10(ho.filter(h => h.f >= fc / Math.SQRT2 && h.f < fc * Math.SQRT2).reduce((s, h) => s + Math.pow(10, h.L / 10), 0) + 1e-30)).toFixed(2) }));
  return { nCyc: cyc.length, area_m2: A, la1k: +la1k.toFixed(3), half12: ho.slice(0, 12).map(h => +h.L.toFixed(2)), oct }; }
const out = { rpm: RPM, load: process.env.LOAD || 'none', patch: PATCH || null, note: 'solver tip, no after-the-run filters; monopole at 0.5 m free field', rows: [] };
for (const key of CASES) { const S = SP.specs[key]; if (!S) throw new Error('no spec ' + key);
  for (const dx of DXS) { const s = JSON.parse(JSON.stringify(S.spec)); if (process.env.OPT) { const o = JSON.parse(process.env.OPT); for (const k of Object.keys(o)) { if (o[k] === null) delete s.opt[k]; else s.opt[k] = o[k]; } } const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); globalThis.__H = {};
    const t0 = Date.now(), o = wsndSpeedRun(WS, eng, RPM, { load: process.env.LOAD || 'none', pFix: +(process.env.PFIX || 50662), dx }, null), y = o.y, T = y.broken ? null : tip(y.rec, 0), Tm = y.broken ? null : tip(y.rec, 0, 'mass'), TT = y.broken ? null : tip(y.rec, 0, 'T'), TB = y.broken ? null : tip(y.rec, 0, 'mbar'), TF = y.broken || !y.rec.outs[0].uf ? null : tip(y.rec, 0, 'uface');
    const pipes = globalThis.__H.pipes || [], small = pipes.filter(p => p[1] < dx * 0.999);
    const row = { key, dx, broken: !!y.broken, s: (Date.now() - t0) / 1000, pIn_kPa: +(o.pIn / 1000).toFixed(2), imep_bar: +(y.imep / 1e5).toFixed(4), ve: +y.ve.toFixed(4), dmin_mm: +(globalThis.__H.dmin * 1000).toFixed(2),
      courantInFullCells: +(0.8 * globalThis.__H.dmin / dx).toFixed(3), nPipes: pipes.length, smallPipes: small.map(p => p[2] + ' m in ' + p[0] + ' x ' + (p[1] * 1000).toFixed(1) + ' mm'), tip: T, tipMassFlux: Tm && { la1k: Tm.la1k, half12: Tm.half12 }, tipMassOverMeanRho: TB && { la1k: TB.la1k, half12: TB.half12 }, tipFaceSpeed: TF && { la1k: TF.la1k, half12: TF.half12 }, tipT: TT && { meanK: +(y.rec.outs[0].T.reduce((a, v) => a + v, 0) / y.rec.outs[0].T.length).toFixed(1), half12_rel: TT.half12 } };
    if (process.env.VREC && globalThis.__H.v) { const V = globalThis.__H.v, N = 720, m = new Float64Array(N), pp = new Float64Array(N), cnt = new Float64Array(N); V.forEach(([tk, mm, p0]) => { const i = Math.floor(((tk % 720) + 720) % 720); m[i] += mm; pp[i] += p0; cnt[i]++; });
      for (let i = 0; i < N; i++) if (cnt[i]) { m[i] /= cnt[i]; pp[i] /= cnt[i]; }
      const harm = y => { const o = []; for (let k = 1; k <= 24; k++) { let re = 0, im = 0; for (let i = 0; i < N; i++) { const ph = 2 * Math.PI * k * i / N; re += y[i] * Math.cos(ph); im -= y[i] * Math.sin(ph); } o.push(+(20 * Math.log10(2 * Math.hypot(re, im) / N + 1e-30)).toFixed(2)); } return o; };
      row.valve = { mdot_peak: +Math.min(...m).toFixed(4), port_p_peak_kPa: +(Math.max(...pp) / 1000).toFixed(1), mdot_harm_dB: harm(m), port_p_harm_dB: harm(pp) }; }
    if (globalThis.__TAYLOR) { row.taylorCapsFaceSteps = globalThis.__TAYLOR.caps || 0; globalThis.__TAYLOR.caps = 0; }
    out.rows.push(row); console.error(key, dx, 's', row.s, 'la1k', T && T.la1k, 'half', T && T.half12.slice(0, 6).join(' '), 'dmin', row.dmin_mm); } }
console.log(JSON.stringify(out, null, 1));
