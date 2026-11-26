// twin12.js (round twelve, item 4) - the 660 twin's power dip through its played system at 9,500 to 10,000 RPM (round eleven,
// tools/sound/r11/results/twin11.json row 'sys': 79.3 kW at 9,000, 69.1 at 9,500, 70.1 at 10,000, 79.8 at 10,400).
// The page's solver loaded in Node (tools/sound/irregular/lib.js's way) with ONE line added to the copy run here, not to the
// page: each step, cylinder k's crank angle, the pressure in the first cell of its exhaust primary (at the valve) and the
// cylinder pressure are kept for the recorded cycles. The spec is round eleven's (results/twin_spec_r11.json: the page's
// own spec for the 2021-24 RS 660 preset; 'spec' the open 2-into-1, 'specSys' the Sound tab's played line and can).
//   MODE=sweep  the speeds 8,500 to 11,000 RPM by 250 through the played system, (a) chained warm from the speed below as round
//               eleven ran them, (b) each from cold, (c) the page's run then 24 more cycles: net and gross IMEP, VE, the
//               residual, the port pressure over overlap (the solver's overlapPort), cycle by cycle, and the indicated kW
//   MODE=trace  the pressure at cylinder 1's exhaust valve and in the cylinder over the cycle at RPMS (default 9000,9750,10400),
//               the mean of the 6 recorded cycles, every 2 degrees; with the valve events
//   MODE=len    the dip against one length at a time (the link pipe before the can, the tailpipe, the primaries): a tuning
//               effect moves in speed as 1 / the length that sets it
//   MODE=<mode> [SPEC=spec|specSys] node tools/sound/r12/twin12.js > tools/sound/r12/results/twin12_<mode>.json
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
let src = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
const HOOK = 'if(tk>345&&tk<375){ cy.ovP+=ep.p[0]; cy.ovN++; }';
if (src.split(HOOK).length !== 2) throw new Error('hook line not found once');
src = src.replace(HOOK, HOOK + ' if(rec&&c>=nCyc-recN){ if(!rec.ep) rec.ep=[]; (rec.ep[k]=rec.ep[k]||[]).push([tk,ep.p[0],cy.p]); }');
const WS = new Function(src + '\nreturn wsFactory();')();
const grab = name => { const a = html.indexOf('function ' + name + '('); let d = 0, i = html.indexOf('{', a); for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (!d) break; } } return html.slice(a, i + 1); };
const wsndSpeedRun = new Function('return ' + grab('wsndSpeedRun'))();
const T = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'r11', 'results', 'twin_spec_r11.json'), 'utf8')), Vd = T.q.cc * 1e-6, dx = 0.02;
const kW = (imep, rpm) => +(imep * Vd * rpm / 120 / 1000).toFixed(2), MODE = process.env.MODE || 'sweep', SPEC = process.env.SPEC || 'specSys';
const spec = () => JSON.parse(JSON.stringify(T[SPEC]));
const hrow = h => ({ ve: +h.ve.toFixed(4), imep: +(h.imep / 1e5).toFixed(3), gimep: +(h.gimep / 1e5).toFixed(3), pmep: +((h.gimep - h.imep) / 1e5).toFixed(3), resid: +h.resid.toFixed(4), ovP_kPa: +(h.overlapPort / 1000).toFixed(1), pEvo_kPa: +(h.pEvo / 1000).toFixed(0) });
const out = { mode: MODE, spec: SPEC, dx, cam: T[SPEC].e.cam, sysWhat: T.sysWhat };
if (MODE === 'sweep') {
  const RPM = (process.env.RPMS || '').split(',').filter(Boolean).map(Number); if (!RPM.length) for (let r = 8500; r <= 11000; r += 250) RPM.push(r);
  out.rows = [];
  { const s = spec(), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); let st = null;
    for (const rpm of RPM) { const o = wsndSpeedRun(WS, eng, rpm, { dx, load: 'wot' }, st), y = o.y; st = y.state;
      // (c) 24 more cycles from where the page's run stopped
      const z = WS.runSpeed(eng, { rpm, cycles: 24, dx, state: y.state });
      const cold = wsndSpeedRun(WS, WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), rpm, { dx, load: 'wot' }, null).y;
      const zr = z.history.map(hrow), last8 = zr.slice(-8), mean = k => last8.reduce((a, r) => a + r[k], 0) / last8.length, sd = k => Math.sqrt(last8.reduce((a, r) => a + (r[k] - mean(k)) ** 2, 0) / last8.length);
      const row = { rpm, warm: Object.assign(hrow(y), { kW: kW(y.imep, rpm), cycles: y.history.length, finite: isFinite(y.state.th), hist: y.history.map(hrow) }), cold: Object.assign(hrow(cold), { kW: kW(cold.imep, rpm), finite: isFinite(cold.state.th) }), longFinite: isFinite(z.state.th),
        long: { kW_last8: +(mean('imep') * 1e5 * Vd * rpm / 120 / 1000).toFixed(2), imep_sd_last8: +sd('imep').toFixed(4), ve_last8: +mean('ve').toFixed(4), cycles: zr } };
      out.rows.push(row); console.error(rpm, 'finite', row.warm.finite, row.cold.finite, row.longFinite, 'warm', row.warm.kW, 'cold', row.cold.kW, 'long', row.long.kW_last8, 'sd', row.long.imep_sd_last8, 'pmep', row.warm.pmep, 'ovP', row.warm.ovP_kPa); } }
}
if (MODE === 'trace') {
  const RPMS = (process.env.RPMS || '9000,9750,10400').split(',').map(Number); out.traces = [];
  for (const rpm of RPMS) { const s = spec(), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt);
    // the page's way: warm from the speed below (as the Sound tab's run list), then the recorded cycles
    let st = null; for (const r0 of [rpm - 1000, rpm - 500]) st = wsndSpeedRun(WS, eng, r0, { dx, load: 'wot' }, st).y.state;
    const y = wsndSpeedRun(WS, eng, rpm, { dx, load: "wot" }, st).y; if (!y.rec.ep) { console.error("no ep at", rpm, Object.keys(y.rec), y.history.length, isFinite(y.state.th)); continue; } const ep = y.rec.ep[0];
    const bins = Array.from({ length: 360 }, () => [0, 0, 0]);
    ep.forEach(([tk, pe, pc]) => { const b = Math.floor((((tk % 720) + 720) % 720) / 2); bins[b][0] += pe; bins[b][1] += pc; bins[b][2]++; });
    const tr = bins.map((b, i) => [2 * i, b[2] ? +(b[0] / b[2] / 1000).toFixed(1) : null, b[2] ? +(b[1] / b[2] / 1000).toFixed(1) : null]);
    out.traces.push({ rpm, kW: kW(y.imep, rpm), h: hrow(y), events: { ivo: eng.ivo, ivc: eng.ivc, evo: eng.evo, evc: eng.evc }, trace_deg_exhaustValve_kPa_cyl_kPa: tr });
    console.error(rpm, kW(y.imep, rpm), 'events', JSON.stringify({ ivo: eng.ivo, ivc: eng.ivc, evo: eng.evo, evc: eng.evc })); }
}
if (MODE === 'len') {
  // the played line (spec.opt.collector.segs after the 2-into-1's own three): converter cones and brick, the 603 mm link pipe,
  // the can (a perforated stretch, opt.collector.perfs), the 670 mm tailpipe. One length at a time x 0.8 and x 1.2: the link
  // (the can's perforate moved with it) or the tailpipe (after the can); the primaries x 0.9 / 1.1
  const RPM = (process.env.RPMS || '8500,9000,9250,9500,9750,10000,10250,10500,11000').split(',').map(Number); out.rows = [];
  const V = [['page', () => {}],
    ['link x0.8', s => { const g = s.opt.collector.segs[6], d = -0.2 * g.L; g.L += d; s.opt.collector.perfs.forEach(q => { q.x += d; }); }],
    ['link x1.2', s => { const g = s.opt.collector.segs[6], d = 0.2 * g.L; g.L += d; s.opt.collector.perfs.forEach(q => { q.x += d; }); }],
    ['tail x0.8', s => { s.opt.collector.segs[8].L *= 0.8; }], ['tail x1.2', s => { s.opt.collector.segs[8].L *= 1.2; }],
    ['primaries x0.9', s => { s.exhaust.segs.forEach(g => { g.L *= 0.9; }); }], ['primaries x1.1', s => { s.exhaust.segs.forEach(g => { g.L *= 1.1; }); }]];
  for (const [name, f] of V.filter(v => !process.env.ONLYV || process.env.ONLYV.split(',').includes(v[0]))) { const s = spec(); f(s);
    const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); let st = null; const runs = [];
    for (const rpm of RPM) { const y = wsndSpeedRun(WS, eng, rpm, { dx, load: 'wot' }, st).y; st = y.state; runs.push({ rpm, kW: kW(y.imep, rpm), ve: +y.ve.toFixed(3), pmep: +((y.gimep - y.imep) / 1e5).toFixed(3), ovP_kPa: +(y.history[y.history.length - 1].overlapPort / 1000).toFixed(1) }); console.error(name, rpm, runs[runs.length - 1].kW); }
    out.rows.push({ name, segs: s.opt.collector.segs.map(g => +g.L.toFixed(3)), runs }); }
}
if (MODE === 'blow') {
  // which element the run breaks on: the page's system at RPM with one element at a time taken out, and other cells; the
  // first cycle whose IMEP is not finite, and the run's state
  const RPMB = +(process.env.RPM || 9750); out.rows = [];
  const V = [['page', s => {}], ['dx 10 mm', s => {}, 0.01], ['dx 40 mm', s => {}, 0.04], ['no perforated can (perfs off, the can as its shell)', s => { s.opt.collector.perfs = []; }],
    ['the converter as pipe (brick and its cones at the pipe size)', s => { const g = s.opt.collector.segs; [3, 4, 5].forEach(i => { g[i].d0 = g[i].d1 = 0.0475; }); }],
    ['no line after the 2-into-1 (the r11 "page" row: open megaphone)', null],
    ['the converter\'s channel loss off (sinks off), its cones and brick kept', s => { s.opt.collector.sinks = []; }],
    ['the converter\'s channel loss kept, its cones and brick at the pipe size', s => { const g = s.opt.collector.segs; [3, 4, 5].forEach(i => { g[i].d0 = g[i].d1 = 0.0475; }); }],
    ['the cones three times longer (the brick kept)', s => { const g = s.opt.collector.segs; g[3].L *= 3; g[5].L *= 3; s.opt.collector.perfs.forEach(q => { q.x += 4 * 0.0508; }); s.opt.collector.sinks.forEach(q => { q.x += 2 * 0.0508; }); }]].filter(v => !process.env.ONLYV || process.env.ONLYV.split('|').some(x => v[0].indexOf(x) === 0));
  for (const [name, f, dxv] of V) { const s = f ? spec() : JSON.parse(JSON.stringify(T.spec)); if (f) f(s); const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt);
    const t0 = Date.now(); let r = WS.runSpeed(eng, { rpm: RPMB, cycles: 14, dx: dxv || dx }); const h = r.history.map(hrow), bad = h.findIndex(x => !Number.isFinite(x.imep));
    out.rows.push({ name, dx: dxv || dx, finite: isFinite(r.state.th), firstBadCycle: bad, cycles: h.map(x => [x.imep, x.ve]), s: (Date.now() - t0) / 1000 }); console.error(name, 'finite', isFinite(r.state.th), 'bad at', bad, JSON.stringify(h.slice(0, 6).map(x => x.imep))); }
}
console.log(JSON.stringify(out, null, 1));
