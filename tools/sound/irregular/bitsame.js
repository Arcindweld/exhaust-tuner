// The solver with e.cyc against the base commit's, on specs without it: every history value and every recorded sample the
// same to the last bit (node tools/sound/irregular/bitsame.js [base commit])
const fs = require('fs'), path = require('path'), cp = require('child_process');
const base = process.argv[2] || 'a023a74', ROOT = path.resolve(__dirname, '..', '..', '..');
const load = html => { const a = html.indexOf('function wsFactory(){'), z = html.indexOf('\nconst WS=wsFactory();'); return new Function(html.slice(a, z) + '\nreturn wsFactory();')(); };
const W1 = load(fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8')), W0 = load(cp.execSync('git show ' + base + ':web/index.html', { cwd: ROOT, maxBuffer: 1 << 28 }).toString());
const jobs = JSON.parse(fs.readFileSync(path.join(ROOT, 'web', 'tests', 'fixtures', 'wave_jobs.json'), 'utf8'));
const { spec: rs } = require('../rs660_stock.js');
const cases = jobs.slice(0, 3).map(j => ({ name: j.name, s: j.job.variants[0].spec, dx: j.job.dx })).concat([{ name: 'rs660 stock', s: rs(false), dx: 0.02 }, { name: 'rs660 dead', s: Object.assign({}, rs(false), { e: Object.assign({}, rs(false).e, { dead: [1] }) }), dx: 0.02 }]);
let bad = 0, n = 0;
for (const c of cases) {
  const run = W => { const e = W.makeEngine(JSON.parse(JSON.stringify(c.s.e)), c.s.intake, c.s.exhaust, c.s.opt); let r = W.runSpeed(e, { rpm: 1500, cycles: 3, dx: c.dx }); r = W.runSpeed(e, { rpm: 1500, cycles: 2, dx: c.dx, state: r.state, record: true, pIn: 0.4 * 101325 }); return r; };
  const a = run(W0), b = run(W1), A = JSON.stringify({ h: a.history, r: a.rec }), B = JSON.stringify({ h: b.history, r: b.rec });
  // JSON keeps every double to the last bit (shortest round-trip form)
  n++; const same = A === B; if (!same) bad++;
  console.log((same ? 'SAME ' : 'DIFF ') + c.name + ': ' + A.length + ' characters of history and recording');
}
console.log(bad ? 'FAIL ' + bad + ' of ' + n : 'PASS all ' + n + ' specs bit for bit against ' + base);
process.exit(bad ? 1 : 0);
