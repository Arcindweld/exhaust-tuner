// guard15.js (round fifteen, item 2): round thirteen's guard13.js against this round's choked collector node (junctionNChoke): OLD the
// page before the round (git show 69a99df:web/index.html, made by the caller), the page now with a counter of the node's choked
// solves (the copy only; nothing else changed); the same 23 runs plus the 660 twin's open 2-into-1 at full throttle 8,500 and 9,250
// RPM (the speeds that did not settle). identical: the IMEP, the tip's level and every one of its 12 half orders the same double.
//   OLD=<copy of the old page> node tools/sound/r15/guard15.js > tools/sound/r15/results/guard15.json
// Below, guard13.js's header:
// guard13.js (round thirteen, item 2): the junction's choked-contraction branch against every run that was finite before. The
// solver of the page before this round (OLD, a copy of web/index.html at 23cac1d made by the caller: git show) and of the page
// now (web/index.html), each with its own wsndSpeedRun, on the same specs: the default V8 as the Sound tab plays it and the
// stock-like V8 system (results/specs13.json 'dflt', 'e'), the 660 twin through its line and open ('specSys', 'spec' of round
// eleven), the 45-degree V-twin (results/specs13_vtwin.json, from specs13v.js); no load at the test speed, full throttle and
// part throttle at the speeds the Sound tab runs; from cold. Per run: both finite, the indicated power's difference (%), the
// tip's A-weighted level to 1 kHz and its 12 first half orders (iso13.js's reading: dB), bit-identical or not.
//   OLD=<copy of the old page> [CASES=dflt,e,twin,twinOpen,vtwin] node tools/sound/r13/guard13.js > tools/sound/r13/results/guard13.json
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const load = (file, hook) => { const html = fs.readFileSync(file, 'utf8'); let src = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
  if (hook) { const H = 'J.nChoke=(J.nChoke||0)+1;'; if (src.split(H).length !== 2) throw new Error('node choke branch not found once'); src = src.replace(H, H + ' globalThis.__NC++;'); }
  const WS = new Function(src + '\nreturn wsFactory();')();
  const a = html.indexOf('function wsndSpeedRun('); let d = 0, i = html.indexOf('{', a); for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (!d) break; } }
  return { WS, run: new Function('return ' + html.slice(a, i + 1))() }; };
const NEW = load(path.join(ROOT, 'web', 'index.html'), true), OLD = load(process.env.OLD);
const RHO0 = 101325 / (287.05 * 298.15), aW = f => { const f2 = f * f; return 20 * Math.log10(12194 ** 2 * f2 * f2 / ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))) + 2.0; };
function tipL(rec, rpm) { const a = rec.angle, o = rec.outs[0], st = [0]; for (let i = 1; i < a.length; i++) if (a[i] < a[i - 1] - 180) st.push(i);
  const cyc = st.map((s0, k) => [s0, k + 1 < st.length ? st[k + 1] : a.length]).filter(([s0, e]) => e - s0 >= 36 && a[e - 1] - a[s0] >= 600), N = 720;
  let sm = 0, su = 0; for (let i = 0; i < o.mdot.length; i++) { sm += o.mdot[i]; su += o.rho[i] * o.u[i]; } const A = sm / su, y = o.u.map(u => RHO0 * A * u), Q = new Float64Array(N);
  cyc.forEach(([s0, e]) => { let jx = s0; for (let i = 0; i < N; i++) { while (jx < e - 2 && a[jx + 1] <= i) jx++; const d = a[jx + 1] - a[jx]; Q[i] += (d > 0 ? y[jx] + (i - a[jx]) / d * (y[jx + 1] - y[jx]) : y[jx]) / cyc.length; } });
  const ho = []; for (let k = 1; k <= 64; k++) { let re = 0, im = 0; for (let i = 0; i < N; i++) { const ph = 2 * Math.PI * k * i / N; re += Q[i] * Math.cos(ph); im -= Q[i] * Math.sin(ph); }
    const f = k * rpm / 120; ho.push({ f, L: 20 * Math.log10(Math.max(1e-12, 2 * Math.PI * f * 2 * Math.hypot(re, im) / N / (4 * Math.PI * 0.5) / Math.SQRT2 / 20e-6)) }); }
  return { la: 10 * Math.log10(ho.filter(h => h.f <= 1000).reduce((s, h) => s + Math.pow(10, (h.L + aW(h.f)) / 10), 0)), half: ho.slice(0, 12).map(h => h.L) }; }
const S13 = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'r13', 'results', 'specs13.json'), 'utf8')).specs, T = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'r11', 'results', 'twin_spec_r11.json'), 'utf8'));
let VT = null; try { VT = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'r13', 'results', 'specs13_vtwin.json'), 'utf8')); } catch (e) { VT = null; }
const CASES = { dflt: [S13.dflt && S13.dflt.spec, [['none', 3750], ['none', 750], ['wot', 1500], ['wot', 2900], ['fixed', 2300]]], e: [S13.e && S13.e.spec, [['none', 3750], ['wot', 2900]]],
  twin: [T.specSys, [['none', 5250], ['none', 1400], ['wot', 2700], ['wot', 5000], ['wot', 7100], ['wot', 9000], ['wot', 9250], ['fixed', 3900]]], twinOpen: [T.spec, [['wot', 9000], ['wot', 10000], ['none', 5250], ['wot', 8500], ['wot', 9250]]],
  vtwin: [VT && VT.spec, [['none', 3750], ['none', 850], ['wot', 1900], ['wot', 2400], ['fixed', 1900]]] };
const out = { rows: [] };
for (const key of (process.env.CASES || 'dflt,e,twin,twinOpen,vtwin').split(',')) { const [spec, runs] = CASES[key]; if (!spec) { out.rows.push({ key, skipped: 'no spec' }); continue; }
  for (const [load, rpm] of runs) { const R = {};
    globalThis.__NC = 0;
    for (const [nm, K] of [['old', OLD], ['new', NEW]]) { const s = JSON.parse(JSON.stringify(spec)), eng = K.WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), o = K.run(K.WS, eng, rpm, { load, dx: 0.02, pFix: 50662 }, null), y = o.y;
      R[nm] = { finite: !y.broken, imep: y.imep, kW: y.imep * eng.Vd * rpm / 120 / 1000, tip: y.broken ? null : tipL(y.rec, rpm) }; }
    const row = { key, load, rpm, finiteOld: R.old.finite, finiteNew: R.new.finite, kW_old: +R.old.kW.toFixed(3), kW_new: +R.new.kW.toFixed(3), dPower_pct: +(100 * (R.new.imep / R.old.imep - 1)).toFixed(4), identical: R.old.imep === R.new.imep && !!R.old.tip === !!R.new.tip && (!R.old.tip || (R.old.tip.la === R.new.tip.la && R.old.tip.half.every((v, i) => v === R.new.tip.half[i]))), nodeChokeSolves: globalThis.__NC,
      dLevel_dB: R.old.tip && R.new.tip ? +(R.new.tip.la - R.old.tip.la).toFixed(4) : null, dHalfMax_dB: R.old.tip && R.new.tip ? +Math.max(...R.new.tip.half.map((v, i) => Math.abs(v - R.old.tip.half[i]))).toFixed(4) : null };
    out.rows.push(row); console.error(JSON.stringify(row)); } }
console.log(JSON.stringify(out, null, 1));
