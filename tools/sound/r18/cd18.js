// cd18.js (round eighteen, item A; cd17.js with the parts the path now carries: side branches, converters, valve joints, a perforated
// core in its shell with its packing, PACK=1 taking the spec file's packing as the play does): the linear path against the solver,
// and the damping of the system's resonances.
// One settled run of a spec (the page's kernel, 20 mm or DX cells; RPM, PIN as for the Sound tab's idle or full throttle), its tail
// ends' mass flow summed as harmonics of the cycle (Y_solver), and the same harmonics from the linear path (sndLinOf on the run's
// own network and mean gas state) driven by the run's own exhaust valves' mass flow (Y_linear: sndLinHarm's sum without the
// crossover); third-octave levels of both up to FTOP; the resonances of the linear path's transfer (the sum over the ports) with
// their Q (peak frequency over half-power width) and ring-down time T60 = 2.2 Q / f (s); the acoustic boundary layer's thickness
// in wall units at each pipe segment (delta_A+ = sqrt(2 nu / w) u_tau / nu, u_tau from the Blasius friction of the segment's mean
// flow; Tiikoja et al., SAE 2016-01-1816: the no-flow (Kirchhoff) wall loss holds below about 5 to 10) at 500, 1000, 2000 Hz. The ports carry
// the open valves' averaged admittance (sndPortY) unless PORTY=0 (every port a closed end).
//   SPEC=spec.json RPM=800 [PIN=25938] [DX=0.02] [WARM=8] OUT=results/cd17_x.json node tools/sound/r18/cd18.js
const fs = require('fs'); const { kernel, pageFn } = require('../r17/k17.js');
const PAGE = process.env.PAGE || 'web/index.html', WS = kernel(PAGE);
const F = pageFn(PAGE, ['sndNetPrep', 'sndSegT', 'sndPipeT', 'sndItemT', 'sndSinkT', 'sndShuntT', 'sndBoxT', 'sndEndR', 'sndNetSolve', 'sndLinOf', 'sndValveAvg', 'fftIP', 'sndPortY', 'muf1Factory', 'wsndSpeedRun', 'wsndSeqRun'], ['SND_NET', 'sndMuT', 'sndCmul', 'MUF1', 'PACK_A1', 'SND_SEQ']);
const D = JSON.parse(fs.readFileSync(process.env.SPEC, 'utf8')), s = D.spec, dx = +(process.env.DX || 0.02), rpm = +(process.env.RPM || 800), pIn = +(process.env.PIN || 0), WARM = +(process.env.WARM || 8);
// CACHE=file.json (scratch): the run's record saved there the first time and read back after (the 5 mm run takes about 20 minutes)
const t0 = Date.now(); let y;
if (process.env.CACHE && fs.existsSync(process.env.CACHE)) y = JSON.parse(fs.readFileSync(process.env.CACHE, 'utf8'));
else if (process.env.IDLE === '1') {   // IDLE=1: the idle's own engine (wsndSeqRun, settled, nominal cycles), as the played idle loop runs it
  const eng0 = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), o = F.wsndSpeedRun(WS, eng0, rpm, { dx, load: 'none' }, null), N = eng0.phases.length, Vd = Math.PI / 4 * s.e.bore * s.e.bore * s.e.stroke * N;
  const Q = F.wsndSeqRun(WS, eng0, { state: o.y.state, pIn: o.pIn, ve: o.y.ve, resid: o.y.resid, rpm, n: 0, seed: 777, dx, J: 0.255 / 2.5e-3 * Vd, M: Object.assign({}, F.SND_SEQ, { xf: 0 }), idle: { man: 'auto' }, keep: true });
  const eng = Q.eng, U = Array.from({ length: 12 }, () => [0.5, 0.5, 1, 0.5]); eng.e.cyc = eng.phases.map(() => ({ u: U })); eng.e.cycM = { nov: true, th: Q.idle.th, xlim: F.SND_SEQ.xlim };
  const z = WS.runSpeed(eng, { rpm, cycles: 5, dx, state: Q.state, record: true, recordCycles: 4, pIn: o.pIn, imK: Q.ctl.K, cycAt: 0 });
  y = { imep: z.imep, idle: { pMan: Q.p0, pIn: o.pIn }, rec: { angle: z.rec.angle, time: z.rec.time, outs: z.rec.outs, valves: z.rec.valves, net: z.rec.net } };
  if (process.env.CACHE) fs.writeFileSync(process.env.CACHE, JSON.stringify(y)); }
else { const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); let r = WS.runSpeed(eng, { rpm, cycles: WARM, dx, pIn });
  for (let k = 0; k < 6; k++) { const h = r.history, n = h.length; if (n >= 2 && Math.abs(h[n - 1].ve - h[n - 2].ve) < 0.003 * h[n - 1].ve) break; r = WS.runSpeed(eng, { rpm, cycles: 2, dx, state: r.state, pIn }); }
  const z = WS.runSpeed(eng, { rpm, cycles: 5, dx, state: r.state, record: true, recordCycles: 4, pIn }); y = { imep: z.imep, rec: { angle: z.rec.angle, time: z.rec.time, outs: z.rec.outs, valves: z.rec.valves, net: z.rec.net } };
  if (process.env.CACHE) fs.writeFileSync(process.env.CACHE, JSON.stringify(y)); }
const rec = y.rec, NF = 4096, f1 = rpm / 120; if (process.env.NOVJ === '1') rec.net.vjs = []; if (process.env.NOLVL === '1') F.SND_NET.lvl = false;   // NOLVL=1: the joints' level loss left out   // NOVJ=1: the valve joints left out of the path (a diagnosis)
// the tail ends' summed mass flow and each valve's, on NF points a cycle, averaged over the recorded cycles
const V = F.sndValveAvg(rec, NF), tip = F.sndValveAvg({ angle: rec.angle, valves: [{ m: rec.outs[0].mdot.map((v, i) => rec.outs.reduce((a, o) => a + o.mdot[i], 0)), p: rec.angle.map(() => 0), T: rec.angle.map(() => 0), g: rec.angle.map(() => 0), R: rec.angle.map(() => 0), pp: rec.angle.map(() => 0), A: rec.angle.map(() => 0) }] }, NF).v[0].m;
const fft = a => { const re = Float64Array.from(a), im = new Float64Array(a.length); F.fftIP(re, im, false); return { re, im }; };
// SRC=vol: the valve's gas as the volume it occupies at the port's pressure (isentropic from the cylinder, its own gamma), times the port's
// mean density (the acoustic mass flux of that displacement); the tip as rho_mean u A (no hot and cool slugs); SRC=volsrc: that source
// against the tip's mass flow as the page plays it (SND_L.src 'mass'); else the mass flows as recorded
const VOL = process.env.SRC === 'vol' || process.env.SRC === 'volsrc', TIPM = process.env.SRC === 'volsrc', PY = process.env.PORTY === '0' ? null : F.sndPortY(rec), LO = { pack: process.env.PACK === '1' && D.pack && D.pack.rho > 0 ? D.pack : null }, L = F.sndLinOf(rec.net, PY, LO); if (L.err) throw new Error(L.err);
const tipU = F.sndValveAvg({ angle: rec.angle, valves: [{ m: rec.outs[0].u.map((v, i) => rec.outs.reduce((a, o, j) => a + o.u[i] * Math.PI / 4 * (rec.net.pipes[rec.net.tails[j]].D.slice(-1)[0]) ** 2 * (rec.net.pipes[rec.net.tails[j]].r.slice(-1)[0]), 0)), p: rec.angle.map(() => 0), T: rec.angle.map(() => 0), g: rec.angle.map(() => 0), R: rec.angle.map(() => 0), pp: rec.angle.map(() => 0), A: rec.angle.map(() => 0) }] }, NF).v[0].m;
const srcOf = (v, p) => VOL ? v.m.map((m, i) => { const g = v.g[i] > 1 ? v.g[i] : 1.35, R = v.R[i] > 0 ? v.R[i] : 287, pr = v.p[i] > 0 && v.pp[i] > 0 ? v.pp[i] / v.p[i] : 1, Ti = m > 0 ? v.T[i] * Math.pow(Math.min(1, pr), (g - 1) / g) : 0, rin = m > 0 ? v.pp[i] / (R * Ti) : 0, pm = rec.net.pipes[rec.net.ports[p]].r[0]; return m > 0 && rin > 0 ? m * pm / rin : m; }) : v.m;
const Ys = fft(VOL && !TIPM ? tipU : tip), Q = V.v.map((v, p) => fft(srcOf(v, p)));
const df = L.sr / L.N, at = (p, f) => { const x = f / df, k = Math.floor(x), u = x - k; let a = 0, b = 0; for (let t = 0; t < L.nT; t++) { a += L.re[p][t][k] * (1 - u) + L.re[p][t][k + 1] * u; b += L.im[p][t][k] * (1 - u) + L.im[p][t][k + 1] * u; } return [a, b]; };
const T = rec.outs[0].T.reduce((a, b) => a + b, 0) / rec.outs[0].T.length, c = Math.sqrt(1.35 * 287 * T), fg = c / (8 * dx), FTOP = +(process.env.FTOP || Math.min(12000, (NF / 2 - 1) * f1));
const thirds = {}; for (let h = 1; h < NF / 2 && h * f1 <= FTOP; h++) { const f = h * f1; let yr = 0, yi = 0; for (let p = 0; p < Q.length; p++) { const [a, b] = at(p, f); yr += a * Q[p].re[h] - b * Q[p].im[h]; yi += a * Q[p].im[h] + b * Q[p].re[h]; }
  const w2 = (2 * Math.PI * f) ** 2, bi = Math.round(3 * Math.log2(f / 1000)), B = thirds[bi] || (thirds[bi] = { s: 0, l: 0 }); B.s += (Ys.re[h] ** 2 + Ys.im[h] ** 2) * w2; B.l += (yr * yr + yi * yi) * w2; }
const tab = Object.keys(thirds).map(Number).sort((a, b) => a - b).map(b => ({ hz: +(1000 * Math.pow(2, b / 3)).toFixed(0), solver_dB: +(10 * Math.log10(thirds[b].s + 1e-30)).toFixed(1), linear_dB: +(10 * Math.log10(thirds[b].l + 1e-30)).toFixed(1), diff_dB: +(10 * Math.log10((thirds[b].l + 1e-30) / (thirds[b].s + 1e-30))).toFixed(1) }));
// resonances of the summed transfer, 100 Hz - 4 kHz
const NP = F.sndNetPrep(rec.net, LO), mag = []; for (let k = 1; k * df <= 4000; k++) { let a = 0, b = 0; for (let p = 0; p < L.nP; p++) { for (let t = 0; t < L.nT; t++) { a += L.re[p][t][k]; b += L.im[p][t][k]; } } mag.push([k * df, Math.hypot(a, b)]); }
const res = []; for (let i = 1; i + 1 < mag.length; i++) if (mag[i][0] > 100 && mag[i][1] > mag[i - 1][1] && mag[i][1] >= mag[i + 1][1]) { const h = mag[i][1] / Math.SQRT2; let lo = i, hi = i; while (lo > 0 && mag[lo][1] > h) lo--; while (hi < mag.length - 1 && mag[hi][1] > h) hi++; const Qv = mag[i][0] / (mag[hi][0] - mag[lo][0]); if (Qv > 3) res.push({ f: +mag[i][0].toFixed(1), Q: +Qv.toFixed(1), T60_ms: +(2200 * Qv / mag[i][0]).toFixed(0), level_dB: +(20 * Math.log10(mag[i][1])).toFixed(1) }); }
res.sort((a, b) => b.level_dB - a.level_dB);
const dplus = NP.pipes.map((segs, pi) => segs.map(g => { const U = Math.abs(g.M) * g.c, Re = U * 2 * g.a / g.nu, cf = Re > 3000 ? 0.0791 * Math.pow(Re, -0.25) : 16 / Math.max(1, Re), ut = U * Math.sqrt(cf / 2);
  if (!(g.A > 0) || g.box) return [0, 0, 0]; return [500, 1000, 2000].map(f => +(Math.sqrt(2 * g.nu / (2 * Math.PI * f)) * ut / g.nu).toFixed(1)); })).flat();
const dmax = [0, 1, 2].map(k => Math.max(...dplus.map(d => d[k])));
const out = { page: 'web/index.html', engine: process.env.IDLE === '1' ? 'the idle engine (wsndSeqRun), nominal cycles' : 'the spec as run', idle: y.idle || null, packed: L.packed, carried: L.carried, portY: PY ? PY.map(v => +v.toExponential(3)) : null, src: TIPM ? 'volume at the valves, mass at the tip' : VOL ? 'volume' : 'mass', rpm, pIn, dx, secs: (Date.now() - t0) / 1000, imep: y.imep, tipT: +T.toFixed(0), gridLimit_Hz: Math.round(fg), thirds: tab, resonances: res.slice(0, 12), deltaAplus_max_500_1000_2000Hz: dmax, segments: dplus.length };
fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
console.log(JSON.stringify({ rpm, dx, fg: out.gridLimit_Hz, thirds: tab.filter(r => r.hz >= 100).map(r => r.hz + ':' + r.diff_dB).join(' '), res: res.slice(0, 6).map(r => r.f + 'Hz Q' + r.Q + ' T60 ' + r.T60_ms + 'ms').join(', '), dAplus: dmax }));
