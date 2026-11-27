// plen15.js (round fifteen, item 3): what the plenum port's end correction moves on the 4-Stroke tab. The tab's own spec (simSpec on its
// inputs, simJob's speeds and cells: simRpms(tune), 10 mm for one simulated cylinder, 12.5 mm for more) for three builds with a plenum:
// the page's default engine with "A plenum fed through a throttle body" chosen (its default plenum, throttle and inlet tube), and two
// intake manifolds from the tab's own list (f-imani: Honda RBC, Skunk2 Pro; kManiFill fills runner, plenum and throttle). Each spec is
// swept as the tab sweeps it (WS.sweep, 8 first cycles, 3 after, up to 5 more to settle) by the kernel of the page before the round
// (OLD, git show 69a99df:web/index.html, made by the caller) and of the page now. Per speed: VE, IMEP, the simulated cylinders' power;
// the tuned speed: the speed of the highest VE and of the highest torque, each with a parabola through the best point and its two
// neighbours.   OLD=<copy of the old page> node tools/sound/r15/plen15.js > tools/sound/r15/results/plen15.json
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), PAGE = path.join(ROOT, 'web', 'index.html');
const load = file => { const html = fs.readFileSync(file, 'utf8'); return new Function(html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();')) + '\nreturn wsFactory();')(); };
const peak = (x, y) => { let k = 0; y.forEach((v, i) => { if (v > y[k]) k = i; }); if (k === 0 || k === y.length - 1) return x[k];
  const [x0, x1, x2] = [x[k - 1], x[k], x[k + 1]], [y0, y1, y2] = [y[k - 1], y[k], y[k + 1]], d = (x0 - x1) * (x0 - x2) * (x1 - x2), A = (x2 * (y1 - y0) + x1 * (y0 - y2) + x0 * (y2 - y1)) / d, B = (x2 * x2 * (y0 - y1) + x1 * x1 * (y2 - y0) + x0 * x0 * (y1 - y2)) / d;
  return A < 0 ? -B / (2 * A) : x[k]; };
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + PAGE + '#quick'); await pg.waitForTimeout(1500);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(300); };
  const grab = name => pg.evaluate(name => { window.__wsnd.simInpRefresh(); const S = window.__sim, q = window.__wsnd.simInp(), rpms = S.simRpms(q.tune), sp = S.simSpec(q);
    return { name, spec: JSON.parse(JSON.stringify({ e: sp.e, intake: sp.intake, exhaust: sp.exhaust, opt: sp.opt })), n: sp.n, cyl: q.cyl, rpms, dx: sp.n > 1 ? 0.0125 : 0.01, plenum: sp.intake.plenum || null, runner: sp.intake.segs }; }, name);
  const cases = [];
  await chg('f-intk', 'plenum'); cases.push(await grab('default engine, its default plenum'));
  await chg('f-imani', 'rbc'); cases.push(await grab('Honda RBC manifold'));
  await chg('f-imani', 'sk2pro'); cases.push(await grab('Skunk2 Pro manifold'));
  await b.close();
  const K = { old: load(process.env.OLD), now: load(PAGE) }, out = { cases: [] };
  for (const c of cases) { const R = { name: c.name, dx: c.dx, rpms: c.rpms, n: c.n, cyl: c.cyl, plenum_L: c.plenum ? c.plenum.V_m3 * 1000 : null, runner_mm: c.runner.map(s => [+(s.L * 1000).toFixed(1), +(s.d0 * 1000).toFixed(1)]) };
    for (const [nm, WS] of Object.entries(K)) { const s = JSON.parse(JSON.stringify(c.spec)), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), t0 = Date.now();
      const res = WS.sweep(eng, c.rpms, { dx: c.dx, cycles: 3, firstCycles: 8, maxExtra: 5 }), ve = res.map(r => r.ve), tq = res.map(r => r.imep * eng.Vd / (4 * Math.PI)), kW = res.map((r, i) => r.imep * eng.Vd * c.rpms[i] / 120 / 1000);
      R[nm] = { ve: ve.map(v => +v.toFixed(4)), imep_bar: res.map(r => +(r.imep / 1e5).toFixed(3)), kW: kW.map(v => +v.toFixed(3)), tunedVE_rpm: Math.round(peak(c.rpms, ve)), tunedTq_rpm: Math.round(peak(c.rpms, tq)), peak_kW: +Math.max(...kW).toFixed(3), s: (Date.now() - t0) / 1000 }; }
    R.dVE_pct = R.now.ve.map((v, i) => +(100 * (v / R.old.ve[i] - 1)).toFixed(2)); R.dkW_pct = R.now.kW.map((v, i) => +(100 * (v / R.old.kW[i] - 1)).toFixed(2));
    out.cases.push(R); console.error(JSON.stringify({ name: R.name, plenum_L: R.plenum_L, tuned: [R.old.tunedVE_rpm, R.now.tunedVE_rpm, R.old.tunedTq_rpm, R.now.tunedTq_rpm], peak: [R.old.peak_kW, R.now.peak_kW], dVE: R.dVE_pct })); }
  console.log(JSON.stringify(out, null, 1)); })();
