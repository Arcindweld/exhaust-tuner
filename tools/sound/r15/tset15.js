// tset15.js (round fifteen, item 4): the target search's short (screen) runs against settled runs, at each scored speed. The page's own
// kernel and run loops (wsFactory, wsndSpeedRun, tgtShortRun, taken from web/index.html as its worker takes them), on the design the
// search starts from (the Sound tab's played system, wsndSpec on the build) of the default V8 (no vehicle picked) and of the 2021-24
// RS 660 twin; the search's own speeds and loads (tgtCtx: idle and cruise at fixed manifold pressure, the idle's from a no-load run, cruise
// 0.5 atm; the top at full throttle) and cells (20 mm). One design's speeds chained as the worker chains them (idle cold, then each
// from the one before). Ways:
//   settled  wsndSpeedRun (the final ranking's full runs: until the volumetric efficiency settles, six recorded cycles)
//   short    tgtShortRun as the screen runs it (from cold 5 cycles, from warm 3, at most two more pairs to settle VE within 1 %, two
//            recorded)
//   short+1  the same with one more cycle (from cold 6, from warm 4)
//   short+c  the same with the settle test at 0.25 % and up to four more pairs
// Per speed: the tip's level (A-weighted half orders to 1 kHz, iso13's reading) and its 12 first half orders, the VE, the cycles run and
// the time; errors are against settled.   node tools/sound/r15/tset15.js > tools/sound/r15/results/tset15.json
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), PAGE = path.join(ROOT, 'web', 'index.html'), html = fs.readFileSync(PAGE, 'utf8');
const grab = name => { const a = html.indexOf('function ' + name + '('); let d = 0, i = html.indexOf('{', a); for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (!d) break; } } return html.slice(a, i + 1); };
const WS0 = new Function(html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();')) + '\nreturn wsFactory();')();
let NC = 0; const WS = Object.assign({}, WS0, { runSpeed: (e, o) => { NC += (o && o.cycles) || 0; return WS0.runSpeed(e, o); } });
const wsndSpeedRun = new Function('return ' + grab('wsndSpeedRun'))(), tgtShortRun = new Function('wsndSpeedRun', 'return ' + grab('tgtShortRun'))(wsndSpeedRun);
const RHO0 = 101325 / (287.05 * 298.15), aW = f => { const f2 = f * f; return 20 * Math.log10(12194 ** 2 * f2 * f2 / ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))) + 2.0; };
function tipL(rec, rpm) { const a = rec.angle, st = [0]; for (let i = 1; i < a.length; i++) if (a[i] < a[i - 1] - 180) st.push(i);
  const cyc = st.map((s0, k) => [s0, k + 1 < st.length ? st[k + 1] : a.length]).filter(([s0, e]) => e - s0 >= 36 && a[e - 1] - a[s0] >= 600), N = 720, Q = new Float64Array(N);
  for (const o of rec.outs) { let sm = 0, su = 0; for (let i = 0; i < o.mdot.length; i++) { sm += o.mdot[i]; su += o.rho[i] * o.u[i]; } const A = sm / su, y = o.u.map(u => RHO0 * A * u);
    cyc.forEach(([s0, e]) => { let jx = s0; for (let i = 0; i < N; i++) { while (jx < e - 2 && a[jx + 1] <= i) jx++; const d = a[jx + 1] - a[jx]; Q[i] += (d > 0 ? y[jx] + (i - a[jx]) / d * (y[jx + 1] - y[jx]) : y[jx]) / cyc.length; } }); }
  const ho = []; for (let k = 1; k <= 64; k++) { let re = 0, im = 0; for (let i = 0; i < N; i++) { const ph = 2 * Math.PI * k * i / N; re += Q[i] * Math.cos(ph); im -= Q[i] * Math.sin(ph); }
    const f = k * rpm / 120; ho.push({ f, L: 20 * Math.log10(Math.max(1e-12, 2 * Math.PI * f * 2 * Math.hypot(re, im) / N / (4 * Math.PI * 0.5) / Math.SQRT2 / 20e-6)) }); }
  return { la: 10 * Math.log10(ho.filter(h => h.f <= 1000).reduce((s, h) => s + Math.pow(10, (h.L + aW(h.f)) / 10), 0)), half: ho.slice(0, 12).map(h => h.L) }; }
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + PAGE + '#quick'); await pg.waitForTimeout(1500);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(500); };
  const get = name => pg.evaluate(name => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), sp = X.wsndSpec(q, A.W ? { sys: A.W, whole: true } : { line: false, whole: true }), C = window.__tgt.tgtCtx();
    return { name, spec: JSON.parse(JSON.stringify(sp.spec)), idle: C.idle, cruise: C.cruise, top: C.top, pCruise: window.__tgt.TGT_PCRUISE }; }, name);
  const cases = [await get('default V8')];
  await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', await pg.evaluate(() => [...document.getElementById('v-make').options].find(o => /^Aprilia$/.test(o.value)).value));
  await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /2021–24 Aprilia RS 660/.test(o.text)).value));
  cases.push(await get('660 twin (2021-24 RS 660)')); await b.close();
  const ONLY = process.env.CASES ? process.env.CASES.split(',').map(Number) : null, out = { dx: 0.02, cases: [] };
  for (const [ci, C] of cases.entries()) { if (ONLY && !ONLY.includes(ci)) continue;
    const mk = () => { const s = JSON.parse(JSON.stringify(C.spec)); return WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); };
    let e0 = mk(); const t0 = Date.now(), n0 = wsndSpeedRun(WS, e0, C.idle, { dx: 0.02, load: 'none' }, null), pIdle = n0.pIn; const tNoLoad = (Date.now() - t0) / 1000;
    const SP = [['idle', C.idle, 'fixed', pIdle], ['cruise', C.cruise, 'fixed', C.pCruise], ['top', C.top, 'wot', null]];
    const WAYS = { settled: null, short: {}, 'short+1': { coldC: 6, warmC: 4 } };
    const R = { name: C.name, speeds: SP.map(s => ({ a: s[0], rpm: s[1], load: s[2], pFix_kPa: s[3] ? +(s[3] / 1000).toFixed(2) : null })), noLoad_s: tNoLoad, ways: {} };
    for (const [w, extra] of Object.entries(WAYS)) { const eng = mk(); let st = null; const rows = [];
      for (const [a, rpm, load, pFix] of SP) { NC = 0; const t1 = Date.now(), j = Object.assign({ dx: 0.02, load, pFix, short: true }, extra || {});
        const o = extra === null ? wsndSpeedRun(WS, eng, rpm, { dx: 0.02, load, pFix }, st) : tgtShortRun(WS, eng, rpm, j, st), y = o.y;
        st = y.state && isFinite(y.state.th) && y.rec ? y.state : null; const tp = y.rec ? tipL(y.rec, rpm) : null;
        rows.push({ a, rpm, ve: y.ve, la: tp ? tp.la : null, half: tp ? tp.half : null, cycles: NC, s: (Date.now() - t1) / 1000 }); }
      R.ways[w] = rows; console.error(C.name, w, JSON.stringify(rows.map(r => [r.a, r.la && +r.la.toFixed(2), r.cycles, r.s]))); }
    // a tighter settle test on the short runs (0.25 %, up to four more pairs): tgtShortRun's own loop with its bound changed in a copy
    const tight = new Function('wsndSpeedRun', 'return ' + grab('tgtShortRun').replace('<0.01*h[n-1].ve', '<0.0025*h[n-1].ve'))(wsndSpeedRun);
    { const eng = mk(); let st = null; const rows = [];
      for (const [a, rpm, load, pFix] of SP) { NC = 0; const t1 = Date.now(), o = tight(WS, eng, rpm, { dx: 0.02, load, pFix, short: true, convC: 4 }, st), y = o.y; st = y.state && isFinite(y.state.th) && y.rec ? y.state : null; const tp = y.rec ? tipL(y.rec, rpm) : null;
        rows.push({ a, rpm, ve: y.ve, la: tp ? tp.la : null, half: tp ? tp.half : null, cycles: NC, s: (Date.now() - t1) / 1000 }); }
      R.ways['short+c'] = rows; console.error(C.name, 'short+c', JSON.stringify(rows.map(r => [r.a, r.la && +r.la.toFixed(2), r.cycles, r.s]))); }
    const S = R.ways.settled; R.err = {};
    for (const w of Object.keys(R.ways)) if (w !== 'settled') R.err[w] = R.ways[w].map((r, i) => ({ a: r.a, dLa_dB: r.la != null && S[i].la != null ? +(r.la - S[i].la).toFixed(2) : null, dHalfMax_dB: r.half && S[i].half ? +Math.max(...r.half.map((v, k) => Math.abs(v - S[i].half[k]))).toFixed(2) : null, dVE_pct: +(100 * (r.ve / S[i].ve - 1)).toFixed(2), cycles: r.cycles, cyclesSettled: S[i].cycles, s: +r.s.toFixed(1), sSettled: +S[i].s.toFixed(1) }));
    out.cases.push(R); console.error(JSON.stringify(R.err)); }
  console.log(JSON.stringify(out, null, 1)); })();
