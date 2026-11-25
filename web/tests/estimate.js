// Workshop round 2026-11-24, item 4b: the hours ESTIMATE and consumables (docs/RESEARCH_JOB_OUTPUTS_2026-11-23.md §1.3-1.5):
// per-joint fit-and-weld minutes against the brief's derived table, the range from the TWI operating factor, the owner's
// multiplier fitted from a job log in the template's columns (the brief's worked illustration: k 1.25, s 0.091), shop
// times as inputs, argon and filler.   cd web && node tests/estimate.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), fails = [], errs = [];
  const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/../index.html#quick'); await p.waitForTimeout(1500);
  // the brief's table: joint total 9.8-31 min at 2.5 in, 12-38 at 3 in, 5.9-19 at 1.5 in
  for (const [od, lo, hi] of [[1.5, 5.9, 19], [2.5, 9.8, 31], [3, 12, 38]]) {
    const t = await p.evaluate(od => window.__job.jointMin(od), od);
    ok(Math.abs(t[0] - lo) < 0.25 && Math.abs(t[1] - hi) < 0.6, od + ' in joint ' + t[0].toFixed(1) + ' to ' + t[1].toFixed(1) + ' min (brief ' + lo + ' to ' + hi + ')');
  }
  // the brief's V8 check: about 46 joints at 1-7/8 in give 5.6 to 18 h
  const v8 = await p.evaluate(() => { const t = window.__job.jointMin(1.875); return [46 * t[0] / 60, 46 * t[1] / 60]; });
  ok(Math.abs(v8[0] - 5.6) < 0.2 && Math.abs(v8[1] - 18) < 0.6, '46 joints at 1-7/8 in: ' + v8[0].toFixed(1) + ' to ' + v8[1].toFixed(1) + ' h (brief 5.6 to 18)');
  // the job log: the template's header, the brief's illustration (12/15, 20/23, 8/11 h)
  const head = fs.readFileSync(path.join(__dirname, '..', '..', 'validation', 'job-outputs', 'job_log_template.csv'), 'utf8').trim();
  const csv = head + '\n' + ['A,2026-01-05,car,header,304,1.875,40,8,0,2,2,bench,12,2,6,5,2,15,,', 'B,2026-02-01,car,catback,304,2.5,20,4,4,2,0,car,20,2,8,9,4,23,,', 'C,2026-03-10,car,downpipe,321,3,10,2,1,2,1,car,8,1,4,4,2,11,,"a note, with a comma"'].join('\n');
  const fit = await p.evaluate(csv => window.__job.fit(window.__job.parse(csv)), csv);
  ok(fit && fit.n === 3 && Math.abs(fit.k - 1.25) < 0.001 && Math.abs(fit.s - 0.091) < 0.003, 'job log: k ' + (fit && fit.k.toFixed(3)) + ', spread ' + (fit && fit.s.toFixed(3)) + ' from 3 jobs (brief: 1.25, 0.091 with its ratios rounded: 11/8 taken as 1.38)');
  // import through the page's file field
  const tmp = path.join(require('os').tmpdir(), 'joblog_test.csv'); fs.writeFileSync(tmp, csv);
  await p.setInputFiles('input.joblog', tmp); await p.waitForTimeout(700);
  let L = await p.evaluate(() => window.__job.last());
  ok(L.E.n === 3 && Math.abs(L.E.k - 1.25) < 0.001, 'imported: the estimate uses the multiplier from 3 jobs');
  ok(Math.abs(L.E.lo - L.E.weldLo * 1.25 * Math.exp(-fit.s)) < 0.01 && Math.abs(L.E.hi - L.E.weldHi * 1.25 * Math.exp(fit.s)) < 0.01, 'range = (fit and weld + shop times) × k × e^(±s)');
  // (round ten, item 7) the traveller's sections fold: open them all (expand all) and read the traveller around its fold
  const t = await p.evaluate(() => { if (window.__expandAll) window.__expandAll(true); const j = document.querySelector('table.jobj'), f = j.closest('details.qfold'); return (f ? f.parentElement : j.closest('section,details,div').parentElement).innerText; });
  ok(/Hours: an estimate/.test(t) && /with your multiplier 1\.25 from 3 logged jobs/.test(t) && /TWI Job Knowledge 96/.test(t) && / to /.test(t), 'shown as a range, with the multiplier, its job count and the TWI source');
  // shop times are inputs: mock-up 10 h adds 10 × k
  await p.evaluate(() => { const i = document.querySelector('input.jobx[data-sub="extra"][data-k="mockup"]'); i.value = '10'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(500);
  const L2 = await p.evaluate(() => window.__job.last());
  ok(Math.abs((L2.E.lo - L.E.lo) - 10 * 1.25 * Math.exp(-fit.s)) < 0.01, 'mock-up 10 h typed: the estimate moves by 10 h × the multiplier');
  // consumables: argon and filler
  const G = L2.G;
  ok(G.hours > 2.8 && G.hours < 2.95 && G.tot[1] > G.tot[0] && G.filler > 50, 'argon: an 80 cu ft bottle lasts ' + G.hours.toFixed(2) + ' h at 20 + 8 cfh; ' + G.tot[0].toFixed(0) + ' to ' + G.tot[1].toFixed(0) + ' cu ft; filler ' + Math.round(G.filler) + ' g');
  ok(/Argon/.test(t) && /cu ft \(\d+ to \d+ L\)/.test(t) && /Filler rod/.test(t) && /g \(\d+\.\d oz\)/.test(t), 'consumables in both units');
  // nothing stored in the page: the defaults have no price or rate
  const def = await p.evaluate(() => { const h = document.documentElement.outerHTML; return /JOB_UI=\{price:\{\},counts:\{\},extra:\{design:'',mockup:''/.test(h); });
  ok(def, 'no price, rate or shop time in the page: all start blank');
  await p.evaluate(() => document.querySelector('button[data-joblogclear]').click()); await p.waitForTimeout(400);
  ok((await p.evaluate(() => window.__job.last())).E.n === 0, 'Forget the log: back to not calibrated');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(fails.length ? 'FAILED ' + fails.length : 'ALL PASS'); process.exit(fails.length ? 1 : 0);
})();
