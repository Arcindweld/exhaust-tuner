// parity15.js (round fifteen, item 2): the collector node's choked branch (junctionNChoke) in the page's JavaScript and in its Rust /
// WebAssembly twin (the WAVE_WASM_B64 the page embeds, junction_n_choke) on a case that takes the branch: the 660 twin's open
// 2-into-1 (round eleven's spec, tools/sound/r11/results/twin_spec_r11.json, the 4-Stroke tab's header and collector) at 8,500 to
// 9,500 RPM on 20 mm cells, and CASE=dx10 on 10 mm, wave_wasm.js's way (WS.sweep against wave_step: 8 first cycles, 3 after, up to
// 5 more to settle). A counter in a copy of the JavaScript kernel counts the branch's node solves. Every result the page uses must
// be the same double. The spec without the Sound tab's endRad / wallLoss / limiter (the 4-Stroke tab's runs, the twin's only users,
// carry none; with them the twin is not the same on the base page either: the Sound tab does not use it, round twelve).
//   [CASE=dx10] [PAGE=<a page>] node tools/sound/r15/parity15.js > tools/sound/r15/results/parity15_<20|10>.json
// Below, parity13.js's header (the script it was made from):
// parity13.js (round thirteen, item 2): the junction's choked-contraction branch in the page's JavaScript and in its Rust /
// WebAssembly twin (the WAVE_WASM_B64 the page embeds) on a case that takes the branch: a single cylinder of the fixtures' first
// job (tests/fixtures/wave_jobs.json); CASE=step: its 44.5 mm (1.75 in) header pipe steps down into a 25 mm (0.98 in) pipe 0.15 m
// long and back up; default: the 660 twin's kind of line, a 44.5 to 66.6 mm (1.75 to 2.62 in) megaphone stepping down into a
// converter's 47.5 mm (1.87 in) inlet cone to 101.6 mm (4.0 in), its brick, its outlet cone and a 0.6 m tail; at 5,000 to 11,000 RPM, wave_wasm.js's way (WS.sweep against wave_step: 8 first cycles,
// 3 after, up to 5 more to settle). A counter in a copy of the JavaScript kernel counts the branch's steps. Every result the
// page uses must be the same double.   node tools/sound/r13/parity13.js > tools/sound/r13/results/parity13.json
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(process.env.PAGE || path.join(ROOT, 'web', 'index.html'), 'utf8');   // PAGE: another page (the base, to show its own parity), the results hold no path
let src = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
const H = 'J.nChoke=(J.nChoke||0)+1;';
if (src.split(H).length === 2) src = src.replace(H, H + ' if(globalThis.__CK) globalThis.__CK.n++;'); else if (!process.env.PAGE) throw new Error('node choke branch not found once');
const WS = new Function(src + '\nreturn wsFactory();')();
const bytes = Buffer.from(html.match(/const WAVE_WASM_B64='([A-Za-z0-9+/=]+)'/)[1], 'base64');
const X = new WebAssembly.Instance(new WebAssembly.Module(bytes), { m: { pow: Math.pow, sin: Math.sin, cos: Math.cos, exp: Math.exp } }).exports, enc = new TextEncoder();
const err = () => new TextDecoder().decode(new Uint8Array(X.memory.buffer, X.wave_error(), X.wave_error_len()));
const wNew = spec => { const b = enc.encode(JSON.stringify(spec)), p = X.wave_alloc(b.length); new Uint8Array(X.memory.buffer, p, b.length).set(b); const id = X.wave_new(p, b.length); X.wave_free(p, b.length); if (!id) throw new Error(err()); return id; };
const KEYS = ['ve', 'imep', 'pmax', 'resid', 'pEvo', 'tEx', 'overlapPort', 'gimep'];
const wStep = (id, rpm, first, o) => { const n = X.wave_step(id, rpm, first ? 1 : 0, o.dx, o.cycles, o.firstCycles, o.maxExtra, NaN); if (!n) throw new Error(err()); const v = new Float64Array(X.memory.buffer, X.wave_out(), n), r = {}; KEYS.forEach((k, i) => { r[k] = v[i]; }); return r; };
const jobs = JSON.parse(fs.readFileSync(path.join(ROOT, 'web', 'tests', 'fixtures', 'wave_jobs.json'), 'utf8')), e = jobs[0].job.variants[0].spec.e;
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'sound', 'r11', 'results', 'twin_spec_r11.json'), 'utf8')).spec; void e; if (!process.env.SOUNDOPT) { delete spec.opt.endRad; delete spec.opt.wallLoss; delete spec.opt.limiter; }   // the 4-Stroke tab's runs (the twin's users) carry none of the Sound tab's three options; SOUNDOPT=1 keeps them
const rpms = [8500, 9000, 9250, 9500], o = { dx: process.env.CASE === 'dx10' ? 0.01 : 0.02, cycles: 3, firstCycles: 8, maxExtra: 5 };
globalThis.__CK = { n: 0 };
const js = WS.sweep(WS.makeEngine(spec.e, spec.intake, spec.exhaust, spec.opt), rpms, o);
const id = wNew(spec), ws = rpms.map((rpm, i) => wStep(id, rpm, i === 0, o)); X.wave_drop(id);
const rows = rpms.map((rpm, i) => ({ rpm, same: KEYS.every(k => js[i][k] === ws[i][k] || (Number.isNaN(js[i][k]) && Number.isNaN(ws[i][k]))), js: KEYS.map(k => js[i][k]), wasm: KEYS.map(k => ws[i][k]) }));
const out = { keys: KEYS, chokeStepsJS: globalThis.__CK.n, allSame: rows.every(r => r.same), rows };
console.log(JSON.stringify(out, null, 1)); console.error('choke steps', out.chokeStepsJS, 'all the same double', out.allSame);
