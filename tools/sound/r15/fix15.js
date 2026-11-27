// fix15.js (round fifteen, item 2): what the choked collector node moves on the 4-Stroke tab's own sweeps: the page's captured worker
// jobs (web/tests/fixtures/wave_jobs.json: a single with a chamber, four on one collector, an unequal-length Tri-Y), each variant swept as
// the tab sweeps it (WS.sweep: 8 first cycles, 3 after, up to 5 more to settle) by the kernel before the round (OLD, git show
// 69a99df:web/index.html, made by the caller) and now, with a counter of the node's choked solves in the copy of now. Per variant: the
// largest VE and IMEP change over its speeds (%), the speeds that moved, bit-identical or not.
//   OLD=<copy of the old page> node tools/sound/r15/fix15.js > tools/sound/r15/results/fix15.json
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const load = (file, hook) => { const html = fs.readFileSync(file, 'utf8'); let src = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
  if (hook) { const H = 'J.nChoke=(J.nChoke||0)+1;'; if (src.split(H).length !== 2) throw new Error('node choke branch not found once'); src = src.replace(H, H + ' globalThis.__NC++;'); }
  return new Function(src + '\nreturn wsFactory();')(); };
const NEW = load(path.join(ROOT, 'web', 'index.html'), true), OLD = load(process.env.OLD);
const jobs = JSON.parse(fs.readFileSync(path.join(ROOT, 'web', 'tests', 'fixtures', 'wave_jobs.json'), 'utf8')), out = { rows: [] };
for (const J of jobs) for (const v of J.job.variants) { const rp = J.job.rpms, o = { dx: J.job.dx, cycles: 3, firstCycles: 8, maxExtra: 5 }, R = {};
  for (const [nm, WS] of [['old', OLD], ['new', NEW]]) { globalThis.__NC = 0; const s = JSON.parse(JSON.stringify(v.spec)), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); R[nm] = WS.sweep(eng, rp, o); R[nm + 'NC'] = globalThis.__NC; }
  const dVE = R.new.map((r, i) => 100 * (r.ve / R.old[i].ve - 1)), dIM = R.new.map((r, i) => 100 * (r.imep / R.old[i].imep - 1));
  const row = { job: J.name, variant: v.label, chokeSolves: R.newNC, identical: R.new.every((r, i) => r.ve === R.old[i].ve && r.imep === R.old[i].imep), maxAbsdVE_pct: +Math.max(...dVE.map(Math.abs)).toFixed(3), maxAbsdIMEP_pct: +Math.max(...dIM.map(Math.abs)).toFixed(3),
    moved: rp.map((r, i) => [r, +dVE[i].toFixed(3), +dIM[i].toFixed(3)]).filter(x => x[1] || x[2]) };
  out.rows.push(row); console.error(JSON.stringify(row)); }
console.log(JSON.stringify(out, null, 1));
