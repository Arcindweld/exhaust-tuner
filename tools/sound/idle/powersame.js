// 4-Stroke power runs (WS.sweep at full throttle, as the 4-Stroke tab's JavaScript path) on five specs against the base
// commit's solver: every history value to the last bit.   node tools/sound/idle/powersame.js [base]
const fs = require('fs'), path = require('path'), cp = require('child_process'), ROOT = path.resolve(__dirname, '..', '..', '..'), base = process.argv[2] || 'a786ac9';
const load = h => new Function(h.slice(h.indexOf('function wsFactory(){'), h.indexOf('\nconst WS=wsFactory();')) + '\nreturn wsFactory();')();
const W1 = load(fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8')), W0 = load(cp.execSync('git show ' + base + ':web/index.html', { cwd: ROOT, maxBuffer: 1 << 28 }).toString());
const jobs = JSON.parse(fs.readFileSync(path.join(ROOT, 'web', 'tests', 'fixtures', 'wave_jobs.json'), 'utf8'));
const cases = jobs.slice(0, 4).map(j => ({ name: j.name, s: j.job.variants[0].spec })).concat([{ name: 'rs660 stock', s: require('../rs660_stock.js').spec(false) }, { name: 'page V8 (5.7 L) with its auto system', s: JSON.parse(fs.readFileSync(path.join(ROOT, 'web', 'tests', 'fixtures', 'idle_v8_stock.json'), 'utf8')) }]);
let bad = 0;
for (const c of cases) { const run = W => { const e = W.makeEngine(JSON.parse(JSON.stringify(c.s.e)), c.s.intake, c.s.exhaust, c.s.opt); return JSON.stringify(W.sweep(e, [3000, 5000, 7000], { dx: 0.03, firstCycles: 4, cycles: 2, maxExtra: 2 }).map(r => r.history)); };
  const a = run(W0), b = run(W1), same = a === b; if (!same) bad++; console.log((same ? 'SAME ' : 'DIFF ') + c.name + ' (' + a.length + ' characters)'); }
console.log(bad ? 'FAIL' : 'PASS all ' + cases.length + ' power sweeps bit for bit against ' + base); process.exit(bad ? 1 : 0);
