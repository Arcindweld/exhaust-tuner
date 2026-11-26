// twin13.js (round thirteen, item 2): the 660 twin's full-throttle power through its played line (round eleven's spec,
// tools/sound/r11/results/twin_spec_r11.json 'specSys') and with the open 2-into-1 ('spec'), each speed from cold through the
// page's wsndSpeedRun, then 24 more cycles: finite or not, the indicated kW over the last 10 cycles, their IMEP spread (max - min
// over the mean), and how often the junction's choked-contraction branch ran (PATCH=choke, the change tested on a copy of the
// kernel here; KERNEL=page runs the page's own kernel as it is, for the change once it is in the page).
//   [PATCH=choke] [SPECS=specSys,spec] [RPMS=...] [DX=0.02] node tools/sound/r13/twin13.js > tools/sound/r13/results/twin13_<...>.json
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
let src = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
if (process.env.PATCH) for (const nm of process.env.PATCH.split(',')) for (const [a, b] of require('./patches13.js')[nm]) { if (src.split(a).length !== 2) throw new Error('patch text not found once'); src = src.replace(a, b); }
const WS = new Function(src + '\nreturn wsFactory();')();
const grab = name => { const a = html.indexOf('function ' + name + '('); let d = 0, i = html.indexOf('{', a); for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (!d) break; } } return html.slice(a, i + 1); };
const wsndSpeedRun = new Function('return ' + grab('wsndSpeedRun'))();
const T = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'r11', 'results', 'twin_spec_r11.json'), 'utf8')), Vd = T.q.cc * 1e-6, dx = +(process.env.DX || 0.02);
const RPMS = (process.env.RPMS || '8500,9000,9250,9500,9750,10000,10250,10400').split(',').map(Number), SPECS = (process.env.SPECS || 'specSys,spec').split(',');
const out = { patch: process.env.PATCH || null, dx, rows: [] };
for (const key of SPECS) for (const rpm of RPMS) { const s = JSON.parse(JSON.stringify(T[key])), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); globalThis.__CHOKE = { n: 0, log: [], nb: [] };
  const t0 = Date.now(), o = wsndSpeedRun(WS, eng, rpm, { dx, load: 'wot' }, null), y = o.y, z = y.broken ? null : WS.runSpeed(eng, { rpm, cycles: 24, dx, state: y.state });
  const im = z ? z.history.slice(-10).map(h => h.imep) : [], mu = im.length ? im.reduce((a, v) => a + v, 0) / im.length : NaN;
  const row = { spec: key, rpm, finite: !y.broken, longFinite: z ? Number.isFinite(z.state.th) : false, kW_page: +(y.imep * Vd * rpm / 120 / 1000).toFixed(2), kW_last10: +(mu * Vd * rpm / 120 / 1000).toFixed(2),
    imepSpread_pct: im.length ? +(100 * (Math.max(...im) - Math.min(...im)) / mu).toFixed(3) : null, ve: +y.ve.toFixed(4), chokeSteps: globalThis.__CHOKE.n, s: (Date.now() - t0) / 1000 };
  out.rows.push(row); console.error(JSON.stringify(row)); }
console.log(JSON.stringify(out, null, 1));
