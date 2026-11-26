// parity13.js (round thirteen, item 2): the junction's choked-contraction branch in the page's JavaScript and in its Rust /
// WebAssembly twin (the WAVE_WASM_B64 the page embeds) on a case that takes the branch: a single cylinder of the fixtures' first
// job (tests/fixtures/wave_jobs.json); CASE=step: its 44.5 mm (1.75 in) header pipe steps down into a 25 mm (0.98 in) pipe 0.15 m
// long and back up; default: the 660 twin's kind of line, a 44.5 to 66.6 mm (1.75 to 2.62 in) megaphone stepping down into a
// converter's 47.5 mm (1.87 in) inlet cone to 101.6 mm (4.0 in), its brick, its outlet cone and a 0.6 m tail; at 5,000 to 11,000 RPM, wave_wasm.js's way (WS.sweep against wave_step: 8 first cycles,
// 3 after, up to 5 more to settle). A counter in a copy of the JavaScript kernel counts the branch's steps. Every result the
// page uses must be the same double.   node tools/sound/r13/parity13.js > tools/sound/r13/results/parity13.json
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
let src = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
const H = '        return; }\n      s1(p1); s2(p2); }';
if (src.split(H).length !== 2) throw new Error('choke branch not found once');
src = src.replace(H, '        if(globalThis.__CK) globalThis.__CK.n++; return; }\n      s1(p1); s2(p2); }');
const WS = new Function(src + '\nreturn wsFactory();')();
const bytes = Buffer.from(html.match(/const WAVE_WASM_B64='([A-Za-z0-9+/=]+)'/)[1], 'base64');
const X = new WebAssembly.Instance(new WebAssembly.Module(bytes), { m: { pow: Math.pow, sin: Math.sin, cos: Math.cos, exp: Math.exp } }).exports, enc = new TextEncoder();
const err = () => new TextDecoder().decode(new Uint8Array(X.memory.buffer, X.wave_error(), X.wave_error_len()));
const wNew = spec => { const b = enc.encode(JSON.stringify(spec)), p = X.wave_alloc(b.length); new Uint8Array(X.memory.buffer, p, b.length).set(b); const id = X.wave_new(p, b.length); X.wave_free(p, b.length); if (!id) throw new Error(err()); return id; };
const KEYS = ['ve', 'imep', 'pmax', 'resid', 'pEvo', 'tEx', 'overlapPort', 'gimep'];
const wStep = (id, rpm, first, o) => { const n = X.wave_step(id, rpm, first ? 1 : 0, o.dx, o.cycles, o.firstCycles, o.maxExtra, NaN); if (!n) throw new Error(err()); const v = new Float64Array(X.memory.buffer, X.wave_out(), n), r = {}; KEYS.forEach((k, i) => { r[k] = v[i]; }); return r; };
const jobs = JSON.parse(fs.readFileSync(path.join(ROOT, 'web', 'tests', 'fixtures', 'wave_jobs.json'), 'utf8')), e = jobs[0].job.variants[0].spec.e;
const spec = { e, intake: { segs: [{ L: 0.3, d0: 0.05, d1: 0.05 }], Tw: 320 }, exhaust: { segs: process.env.CASE === 'step' ? [{ L: 0.4, d0: 0.0445, d1: 0.0445 }, { L: 0.15, d0: 0.025, d1: 0.025 }, { L: 0.5, d0: 0.0445, d1: 0.0445 }] : [{ L: 0.35, d0: 0.0445, d1: 0.0445 }, { L: 0.22, d0: 0.0445, d1: 0.0666 }, { L: 0.051, d0: 0.0475, d1: 0.1016 }, { L: 0.152, d0: 0.0987, d1: 0.0987 }, { L: 0.051, d0: 0.1016, d1: 0.0475 }, { L: 0.6, d0: 0.0475, d1: 0.0475 }], Tw: 700, chambers: [] }, opt: { phases: [0] } };
const rpms = [5000, 7000, 9000, 11000], o = { dx: 0.01, cycles: 3, firstCycles: 8, maxExtra: 5 };
globalThis.__CK = { n: 0 };
const js = WS.sweep(WS.makeEngine(spec.e, spec.intake, spec.exhaust, spec.opt), rpms, o);
const id = wNew(spec), ws = rpms.map((rpm, i) => wStep(id, rpm, i === 0, o)); X.wave_drop(id);
const rows = rpms.map((rpm, i) => ({ rpm, same: KEYS.every(k => js[i][k] === ws[i][k] || (Number.isNaN(js[i][k]) && Number.isNaN(ws[i][k]))), js: KEYS.map(k => js[i][k]), wasm: KEYS.map(k => ws[i][k]) }));
const out = { keys: KEYS, chokeStepsJS: globalThis.__CK.n, allSame: rows.every(r => r.same), rows };
console.log(JSON.stringify(out, null, 1)); console.error('choke steps', out.chokeStepsJS, 'all the same double', out.allSame);
