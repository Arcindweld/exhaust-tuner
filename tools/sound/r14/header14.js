// header14.js (round fourteen, item 5): "change the pipe, the tone changes" as a regression, and unequal primaries on a boxer four.
// The page's kernel (wsFactory) and wsndSpeedRun in Node; each run from cold on 20 mm cells. Read (iso13.js's way, before any
// after-the-run filter): the tip's volume source rho0 A u summed over the tips, as a monopole at 1 m (3.3 ft) free field.
// PART=double (5a): the 660 twin's one cylinder (round eleven's open 2-into-1 spec, tools/sound/r11/results/twin_spec_r11.json
//   'spec': its first cylinder alone, its primary then the collector's pieces as one line) at full throttle, 5,000 RPM, and the
//   default V8 as the Sound tab plays it (tools/sound/r13/results/specs13.json 'dflt') at full throttle, 3,750 RPM: as built and
//   with every primary twice as long (the primary pieces' lengths doubled), same RPM. The firing pitch: the strongest spectral line of the
//   tip's recorded signal (its raw time series over the recorded cycles, not the averaged cycle) within 25 % of the firing
//   frequency; it must stay at the firing frequency (cylinders x RPM / 120). The third-octave
//   bands 50 Hz to 2.5 kHz (the harmonics summed in each, dB at 1 m, unweighted) and their change.
// PART=boxer (5b): the 2004 Outback 2.5i boxer four (results/specs14_boxer.json, from specs14.js): the Sound tab's spec with
//   "Primary lengths as built" blank, with cylinders 2 and 4 each 12 in (305 mm) longer ('uel') and with 3 and 4 so ('uel2')
//   (assumed examples, specs14.js), no load at
//   2,500 and 3,500 RPM (inside the recording's 1,900 to 3,550 RPM); orders 0.5, 1 and 1.5 against the firing order (2), dB,
//   beside the owner's recording's windows (the target search's boxer_rumble_uel: 0.5: -45 to -36, 1: -35 to -24, 1.5: -24 to -11).
//   PART=double|boxer node tools/sound/r14/header14.js > tools/sound/r14/results/header14_<part>.json
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(ROOT, process.env.PAGE || path.join('web', 'index.html')), 'utf8');
const WS = new Function(html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();')) + '\nreturn wsFactory();')();
const grab = name => { const a = html.indexOf('function ' + name + '('); let d = 0, i = html.indexOf('{', a); for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (!d) break; } } return html.slice(a, i + 1); };
const wsndSpeedRun = new Function('return ' + grab('wsndSpeedRun'))();
const RHO0 = 101325 / (287.05 * 298.15), PART = process.env.PART || 'double', out = { part: PART, rows: [] };
function read(rec, rpm, nFire) { const a = rec.angle, st = [0]; for (let i = 1; i < a.length; i++) if (a[i] < a[i - 1] - 180) st.push(i);
  const cyc = st.map((s0, k) => [s0, k + 1 < st.length ? st[k + 1] : a.length]).filter(([s0, e]) => e - s0 >= 36 && a[e - 1] - a[s0] >= 600), N = 720, Q = new Float64Array(N), raw = new Float64Array(rec.time.length);
  for (const o of rec.outs) { let sm = 0, su = 0; for (let i = 0; i < o.mdot.length; i++) { sm += o.mdot[i]; su += o.rho[i] * o.u[i]; } const A = sm / su, y = o.u.map(u => RHO0 * A * u);
    for (let i = 0; i < y.length; i++) raw[i] += y[i];
    cyc.forEach(([s0, e]) => { let jx = s0; for (let i = 0; i < N; i++) { while (jx < e - 2 && a[jx + 1] <= i) jx++; const d = a[jx + 1] - a[jx]; Q[i] += (d > 0 ? y[jx] + (i - a[jx]) / d * (y[jx + 1] - y[jx]) : y[jx]) / cyc.length; } }); }
  const ho = []; for (let k = 1; k < 200; k++) { const f = k * rpm / 120; if (f > 2900) break; let re = 0, im = 0; for (let i = 0; i < N; i++) { const ph = 2 * Math.PI * k * i / N; re += Q[i] * Math.cos(ph); im -= Q[i] * Math.sin(ph); }
    ho.push({ k, f, L: 20 * Math.log10(Math.max(1e-12, 2 * Math.PI * f * 2 * Math.hypot(re, im) / N / (4 * Math.PI) / Math.SQRT2 / 20e-6)) }); }
  const bands = []; for (let n = 17; n <= 34; n++) { const fc = Math.pow(10, n / 10), h = ho.filter(x => x.f >= fc / Math.pow(2, 1 / 6) && x.f < fc * Math.pow(2, 1 / 6)); bands.push({ fc: Math.round(fc), L: h.length ? +(10 * Math.log10(h.reduce((s, x) => s + Math.pow(10, x.L / 10), 0))).toFixed(2) : null }); }
  // the pitch: the raw signal resampled evenly in time, the strongest line of its spectrum (Hann window, a fine search, a
  // parabola through the three highest points) within 25 % of the firing frequency
  const t = rec.time, T = t[t.length - 1] - t[0], M = 8192, ys = new Float64Array(M); let j = 0; for (let i = 0; i < M; i++) { const ti = t[0] + T * i / (M - 1); while (j < t.length - 2 && t[j + 1] < ti) j++; const w = (ti - t[j]) / ((t[j + 1] - t[j]) || 1); ys[i] = raw[j] + w * (raw[j + 1] - raw[j]); }
  let mu = 0; for (const v of ys) mu += v / M; for (let i = 0; i < M; i++) ys[i] -= mu;
  const dtS = T / (M - 1), fireT = 120 / (rpm * nFire), fF = 1 / fireT, W = i => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (M - 1));
  const mag = f => { let re = 0, im = 0; const w = 2 * Math.PI * f * dtS; for (let i = 0; i < M; i++) { const v = ys[i] * W(i); re += v * Math.cos(w * i); im += v * Math.sin(w * i); } return Math.hypot(re, im); };
  let best = -1, fb = fF; const stp = fF * 0.001; for (let f = 0.75 * fF; f <= 1.25 * fF; f += stp) { const m = mag(f); if (m > best) { best = m; fb = f; } }
  const m0 = mag(fb - stp), m1 = mag(fb), m2 = mag(fb + stp), pitch = fb + stp * 0.5 * (m0 - m2) / (m0 - 2 * m1 + m2);
  return { pitchHz: +pitch.toFixed(3), fireHz: +fF.toFixed(3), ho, bands }; }
const run = (spec, load, rpm, nFire) => { const s = JSON.parse(JSON.stringify(spec)), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), t0 = Date.now(), o = wsndSpeedRun(WS, eng, rpm, { load, dx: 0.02 }, null), y = o.y; if (y.broken) return { broken: true };
  return Object.assign(read(y.rec, rpm, nFire), { kW: +(y.imep * eng.Vd * rpm / 120 / 1000).toFixed(3), s: (Date.now() - t0) / 1000 }); };
const dbl = spec => { const s = JSON.parse(JSON.stringify(spec)), f = segs => segs.map(g => g.primary && !g.port ? Object.assign({}, g, { L: 2 * g.L }) : g); s.exhaust.segs = f(s.exhaust.segs); if (s.exhaust.per_cyl) s.exhaust.per_cyl = s.exhaust.per_cyl.map(sg => sg ? f(sg) : sg); return s; };
if (PART === 'double') {
  const T = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'sound', 'r11', 'results', 'twin_spec_r11.json'), 'utf8')).spec;
  const one = JSON.parse(JSON.stringify(T)); one.exhaust.segs = one.exhaust.segs.concat(one.opt.collector.segs.map(g => Object.assign({}, g, { primary: false }))); delete one.opt.collector; one.opt.phases = [0];
  const V8 = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'sound', 'r13', 'results', 'specs13.json'), 'utf8')).specs.dflt.spec;
  for (const [name, spec, rpm, nF] of [['660 twin, one cylinder', one, 5000, 1], ['default V8', V8, 3750, 8]]) {
    const A = run(spec, 'wot', rpm, nF), B = run(dbl(spec), 'wot', rpm, nF);
    const dB = A.bands.map((b, i) => ({ fc: b.fc, base: b.L, doubled: B.bands[i].L, d: b.L != null && B.bands[i].L != null ? +(B.bands[i].L - b.L).toFixed(2) : null }));
    const row = { name, rpm, load: 'wot', primaryL_m: spec.exhaust.segs.filter(g => g.primary && !g.port).map(g => +g.L.toFixed(4)), pitch: { base: A.pitchHz, doubled: B.pitchHz, firing: A.fireHz }, kW: { base: A.kW, doubled: B.kW }, bands: dB,
      maxBandMove_dB: Math.max(...dB.filter(x => x.d != null).map(x => Math.abs(x.d))), bandsOver2dB: dB.filter(x => x.d != null && Math.abs(x.d) > 2).length, bandsOver5dB: dB.filter(x => x.d != null && Math.abs(x.d) > 5).length };
    out.rows.push(row); console.error(name, 'pitch', A.pitchHz, B.pitchHz, 'firing', A.fireHz, 'max band move', row.maxBandMove_dB, 'bands > 2 dB', row.bandsOver2dB); } }
if (PART === 'boxer') {
  const B4 = JSON.parse(fs.readFileSync(path.join(__dirname, 'results', 'specs14_boxer.json'), 'utf8')).specs;
  for (const rpm of [2500, 3500]) for (const key of ['equal', 'uel', 'uel2']) { const R = run(B4[key].spec, 'none', rpm, 4), L = k => R.ho[k - 1].L, F = L(4);
    const row = { key, rpm, load: 'none', primaries_m: (B4[key].spec.exhaust.per_cyl || [B4[key].spec.exhaust.segs]).map(s => +(s || B4[key].spec.exhaust.segs).reduce((a, g) => a + g.L, 0).toFixed(3)), firing_dB: +F.toFixed(2), order0_5: +(L(1) - F).toFixed(2), order1: +(L(2) - F).toFixed(2), order1_5: +(L(3) - F).toFixed(2), pitchHz: R.pitchHz, fireHz: R.fireHz, kW: R.kW };
    out.rows.push(row); console.error(JSON.stringify(row)); }
  out.measuredWindows = { order0_5: [-45, -36], order1: [-35, -24], order1_5: [-24, -11], source: 'the target search boxer_rumble_uel (the owner\'s 2004 Outback recording, no load 1,900-3,550 RPM)' }; }
console.log(JSON.stringify(out, null, 1));
