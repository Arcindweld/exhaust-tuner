// corner14.js (round fourteen, item 3): do the valve law's two corners (the orifice's sqrt(dp) slope at zero pressure difference,
// the switch of the upstream side at reversal) add high-band level that changes with the cell (a numerical click)? The page's
// kernel in Node as it is, and a copy with patches14.js 'smooth' (both corners smoothed below 0.3 % of the pressure difference);
// each run through the page's wsndSpeedRun from cold on 20 and 5 mm cells. Read (iso13.js's way, before any after-the-run
// filter): the tip's volume source rho0 A u and the intake mouths' (summed coherently), its recorded cycles averaged at 720
// points a cycle, as a monopole at 1 m (3.3 ft) free field; band levels (dB, unweighted) 1-2 kHz, 2-4 kHz, 4-8 kHz (each only
// up to the cells' own limit, 8 cells a wavelength at the gas's sound speed: about 2.2 kHz on 20 mm hot gas, 8.8 kHz on 5 mm),
// the first 12 half orders and the indicated power. Cases: the default V8 at full throttle (3,750 RPM), a single cylinder (the
// fixtures' first job's engine, intake14.js's single) at full throttle and no load (6,000 RPM).
//   node tools/sound/r14/corner14.js > tools/sound/r14/results/corner14.json   [CASES=v8wot,s1wot,s1none] [DX=0.02,0.005]
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
const K0 = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
let K1 = K0; for (const [a, b] of require('./patches14.js').smooth) { if (K1.split(a).length !== 2) throw new Error('patch text not found once'); K1 = K1.replace(a, b); }
const WSa = new Function(K0 + '\nreturn wsFactory();')(), WSb = new Function(K1 + '\nreturn wsFactory();')();
const grab = name => { const a = html.indexOf('function ' + name + '('); let d = 0, i = html.indexOf('{', a); for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (!d) break; } } return html.slice(a, i + 1); };
const wsndSpeedRun = new Function('return ' + grab('wsndSpeedRun'))();
const S13 = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'sound', 'r13', 'results', 'specs13.json'), 'utf8')).specs;
const jobs = JSON.parse(fs.readFileSync(path.join(ROOT, 'web', 'tests', 'fixtures', 'wave_jobs.json'), 'utf8')), e1 = jobs[0].job.variants[0].spec.e;
const single = { e: e1, intake: { segs: [{ L: 0.3, d0: 0.05, d1: 0.05 }], Tw: 320 }, exhaust: { segs: [{ L: 0.5, d0: 0.0445, d1: 0.0445 }, { L: 0.5, d0: 0.0445, d1: 0.0445 }], Tw: 700, chambers: [] }, opt: { phases: [0], endRad: 'unflanged', wallLoss: true, limiter: 'mc' } };
const ALL = { v8wot: [S13.dflt.spec, 'wot', 3750], s1wot: [single, 'wot', 6000], s1none: [single, 'none', 6000] };
const RHO0 = 101325 / (287.05 * 298.15);
function spec(rec, list, rpm, fLim) { const a = rec.angle, st = [0]; for (let i = 1; i < a.length; i++) if (a[i] < a[i - 1] - 180) st.push(i);
  const cyc = st.map((s0, k) => [s0, k + 1 < st.length ? st[k + 1] : a.length]).filter(([s0, e]) => e - s0 >= 36 && a[e - 1] - a[s0] >= 600), N = 720, Q = new Float64Array(N);
  for (const o of list) { let sm = 0, su = 0; for (let i = 0; i < o.mdot.length; i++) { sm += o.mdot[i]; su += o.rho[i] * o.u[i]; } const A = Math.abs(su) > 1e-12 ? sm / su : 0, y = o.u.map(u => RHO0 * A * u);
    cyc.forEach(([s0, e]) => { let jx = s0; for (let i = 0; i < N; i++) { while (jx < e - 2 && a[jx + 1] <= i) jx++; const d = a[jx + 1] - a[jx]; Q[i] += (d > 0 ? y[jx] + (i - a[jx]) / d * (y[jx + 1] - y[jx]) : y[jx]) / cyc.length; } }); }
  const ho = []; for (let k = 1; k < N / 2; k++) { const f = k * rpm / 120; let re = 0, im = 0; for (let i = 0; i < N; i++) { const ph = 2 * Math.PI * k * i / N; re += Q[i] * Math.cos(ph); im -= Q[i] * Math.sin(ph); }
    ho.push({ f, L: 20 * Math.log10(Math.max(1e-12, 2 * Math.PI * f * 2 * Math.hypot(re, im) / N / (4 * Math.PI) / Math.SQRT2 / 20e-6)) }); }
  const band = (fl, fh) => { const h = ho.filter(x => x.f >= fl && x.f < Math.min(fh, fLim)); return h.length ? +(10 * Math.log10(h.reduce((s, x) => s + Math.pow(10, x.L / 10), 0))).toFixed(3) : null; };
  return { b1_2k: band(1000, 2000), b2_4k: band(2000, 4000), b4_8k: band(4000, 8000), half12: ho.slice(0, 12).map(x => +x.L.toFixed(3)) }; }
const out = { note: 'monopole at 1 m free field, volume source, before any after-the-run filter; bands up to the cells\' limit', rows: [] };
for (const key of (process.env.CASES || 'v8wot,s1wot,s1none').split(',')) for (const dx of (process.env.DX || '0.02,0.005').split(',').map(Number)) {
  const [S, load, rpm] = ALL[key], R = {};
  for (const [nm, WS] of [['asIs', WSa], ['smooth', WSb]]) { globalThis.__SMOOTH = { n: 0 }; const s = JSON.parse(JSON.stringify(S)), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), t0 = Date.now(), o = wsndSpeedRun(WS, eng, rpm, { load, dx }, null), y = o.y;
    const fLim = 0.8 * 531 / (8 * dx) / 0.8;   // 8 cells a wavelength at 531 m/s (700 K)
    R[nm] = y.broken ? { broken: true } : { kW: y.imep * eng.Vd * rpm / 120 / 1000, tip: spec(y.rec, y.rec.outs, rpm, fLim), mouth: spec(y.rec, y.rec.mouths, rpm, 0.8 * 346 / (8 * dx) / 0.8), smoothedSteps: globalThis.__SMOOTH.n, s: (Date.now() - t0) / 1000 }; }
  const d = (a, b) => a == null || b == null ? null : +(b - a).toFixed(3), A = R.asIs, B = R.smooth;
  const row = { key, load, rpm, dx, asIs: A, smooth: B, dPower_pct: +(100 * (B.kW / A.kW - 1)).toFixed(4), dTip: { b1_2k: d(A.tip.b1_2k, B.tip.b1_2k), b2_4k: d(A.tip.b2_4k, B.tip.b2_4k), b4_8k: d(A.tip.b4_8k, B.tip.b4_8k), halfMax: +Math.max(...A.tip.half12.map((v, i) => Math.abs(v - B.tip.half12[i]))).toFixed(3) },
    dMouth: { b1_2k: d(A.mouth.b1_2k, B.mouth.b1_2k), b2_4k: d(A.mouth.b2_4k, B.mouth.b2_4k), b4_8k: d(A.mouth.b4_8k, B.mouth.b4_8k), halfMax: +Math.max(...A.mouth.half12.map((v, i) => Math.abs(v - B.mouth.half12[i]))).toFixed(3) } };
  out.rows.push(row); console.error(JSON.stringify({ key, dx, dP: row.dPower_pct, dTip: row.dTip, dMouth: row.dMouth, steps: B.smoothedSteps })); }
console.log(JSON.stringify(out, null, 1));
