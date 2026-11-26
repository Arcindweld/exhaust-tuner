// prof12.js (round twelve, item 6) - where "Hear my exhaust" spends its time, and the same job on one worker (before) and on
// two (after: the no-load and fuel-cut runs on one, the full- and part-throttle runs on the other; wsndJob, WSND_PAR).
//   MODE=page (default): for each CASE, a fresh page, the case set up, "Hear my exhaust" pressed (wsndListen) with
//     window.__wsndPar(false) and then on a second fresh page with (true); the wall time to "Done", each worker message's
//     time, and every run's result: its half-order levels at 1 m (spl24), the A-weighted level (wsndLA), the fine cycle's
//     spectrum in third octaves; the two compared run by run. The job sent to the worker and the worker's own source are
//     kept (SAVE=<dir>) for MODE=node.
//   MODE=node JOB=<dir>/<case>.job.json SRC=<dir>/<case>.src.js: the same job run in Node one run at a time with the solver's
//     calls counted: cycles per run, the solver steps per cycle (the cells' sound speed sets the step), ms per cycle
//   CASES: v8 (the default page), stock (How loud "Stock quiet" with the packed resonator: the Quick tab's stock-like build),
//     twin (2021-24 RS 660), vtwin (2017+ Milwaukee-Eight 107, a 45 degree V-twin: an irregular engine)
//   CASES=v8,twin PAGE=<abs> SAVE=<dir> node tools/sound/r12/prof12.js > tools/sound/r12/results/prof12_page.json
const path = require('path'), fs = require('fs');
const MODE = process.env.MODE || 'page';
if (MODE === 'node') {
  const job = JSON.parse(fs.readFileSync(process.env.JOB, 'utf8')), src = fs.readFileSync(process.env.SRC, 'utf8');
  const posted = [], self = { postMessage: m => posted.push([Date.now(), m]) };
  const api = new Function('self', src + '\n;return {WS, wsndSpeedRun};')(self);
  const calls = []; const rs = api.WS.runSpeed; api.WS.runSpeed = (eng, o) => { const t0 = Date.now(), r = rs(eng, o); calls.push({ rpm: o.rpm, cycles: o.cycles, ms: Date.now() - t0, rec: !!o.record, steps: r.steps || null, dx: o.dx }); return r; };
  const t0 = Date.now(); self.onmessage({ data: job }); const tot = (Date.now() - t0) / 1000;
  // group the solver calls by the speed messages (each 'speed' message closes one run)
  const runs = []; let k = 0; posted.forEach(([t, m]) => { if (m.type !== 'speed' && m.type !== 'seq') return; const mine = calls.slice(k); k = calls.length;
    runs.push({ type: m.type, v: m.v, rpm: m.rpm, mode: m.mode || null, calls: mine.length, cycles: mine.reduce((a, c) => a + c.cycles, 0), ms: mine.reduce((a, c) => a + c.ms, 0) }); });
  const seqCycles = calls.slice(k).reduce((a, c) => a + c.cycles, 0);
  console.log(JSON.stringify({ total_s: tot, dx: job.dx, nVariants: job.variants.length, runs, unassigned: seqCycles }, null, 1));
  return;
}
const { chromium } = require('playwright');
const PAGE = path.resolve(process.env.PAGE || path.join(__dirname, '..', '..', '..', 'web', 'index.html')), SAVE = process.env.SAVE || null;
const CASES = (process.env.CASES || 'v8,stock,twin,vtwin').split(','), PARS = (process.env.PARS || 'false,true').split(',').map(x => x === 'true');
(async () => {
  const b = await chromium.launch(), out = { page: PAGE, cases: [] };
  for (const CASE of CASES) { const row = { case: CASE, runs: {} };
    for (const par of PARS) {
      const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }), pg = await ctx.newPage(); pg.on('pageerror', e => console.error('page error', e.message));
      await pg.addInitScript(() => { window.__wlog = []; window.__jobs = []; const W0 = window.Worker; let n = 0;
        window.Worker = class extends W0 { constructor(u, o) { super(u, o); const id = n++; this.addEventListener('message', e => { const d = e.data || {}; window.__wlog.push([performance.now(), id, d.type, d.v, d.rpm || null, d.mode || null]); }); }
          postMessage(m, t) { if (m && m.variants) window.__jobs.push(JSON.stringify(m)); return super.postMessage(m, t); } };
        const B0 = window.Blob; window.Blob = class extends B0 { constructor(p, o) { super(p, o); if (o && o.type === 'text/javascript' && p && typeof p[0] === 'string' && p[0].indexOf('wsndSpeedRun') >= 0) window.__wsrc = p.join(''); } }; });
      await pg.goto('file://' + PAGE + '#quick'); await pg.waitForTimeout(2500);
      const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(500); };
      const pickV = async (re) => { await chg('v-mode', 'veh'); await chg('v-class', 'bike'); const v = await pg.evaluate(re => { const o = [...document.getElementById('v-pick').options].find(o => new RegExp(re).test(o.text)); return o ? o.value : null; }, re); if (!v) throw new Error('no preset ' + re); await chg('v-pick', v); await pg.waitForTimeout(1200); };
      if (CASE === 'stock') { await chg('q-loud', 1); await pg.evaluate(async () => { const Lg = window.__legal; Lg.QB_RES.on = true; const el = document.getElementById('q-res'); if (el) el.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 600)); }); }
      if (CASE === 'twin') await pickV('2021–24 Aprilia RS 660');
      if (CASE === 'vtwin') await pickV('2017\\+ Harley-Davidson Milwaukee-Eight 107');
      await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(1500);
      const t0 = Date.now();
      const R = await pg.evaluate(par => new Promise(res => { const X = window.__wsnd; window.__wsndPar(par); X.simInpRefresh(); const t0 = performance.now(); X.wsndListen();
        const k = setInterval(() => { if (!X.WSND.busy) { clearInterval(k); const sets = X.WSND.sets; const t1 = performance.now();
          const runs = [].concat(...sets.map(s => s.runs || [])).map(r => { const la = r.err ? null : window.__wsnd.wsndLA(r, 25);
            return { name: r.name, rpm: r.rpm, mode: r.mode || null, err: r.err || null, spl24: r.spl24 ? r.spl24.map(v => +v.toFixed(4)) : null, la: la && la.la != null ? +la.la.toFixed(3) : (typeof la === 'number' ? +la.toFixed(3) : null),
              fine: r.cycF ? (() => { const y = r.cycF, n = y.length; let s = 0; for (let i = 0; i < n; i++) s += y[i] * y[i]; return +(10 * Math.log10(s / n + 1e-30)).toFixed(4); })() : null, seq: !!r.seq }; });
          res({ ms: t1 - t0, msg: (X.WSND.msg || {}).t || '', runs, wlog: window.__wlog, nJobs: window.__jobs.length }); } }, 500); }), par);
      R.wall = (Date.now() - t0) / 1000;
      if (SAVE && !par) { const J = await pg.evaluate(() => window.__jobs[0]), S = await pg.evaluate(() => window.__wsrc || ''); fs.writeFileSync(path.join(SAVE, CASE + '.job.json'), J || ''); fs.writeFileSync(path.join(SAVE, CASE + '.src.js'), S); }
      row.runs[par ? 'two' : 'one'] = R; fs.writeFileSync(path.join(__dirname, 'results', 'prof12_' + CASE + '_' + (par ? 'two' : 'one') + '.json'), JSON.stringify(R)); console.error(CASE, par ? 'two workers' : 'one worker', (R.ms / 1000).toFixed(0) + ' s', R.runs.length + ' runs');
      await ctx.close(); }
    if (row.runs.one && row.runs.two) { const A = row.runs.one.runs, B = row.runs.two.runs; let dmax = 0, dla = 0, dfine = 0;
      A.forEach((r, i) => { const s = B[i]; if (!s || !r.spl24 || !s.spl24) return; r.spl24.forEach((v, k) => { dmax = Math.max(dmax, Math.abs(v - s.spl24[k])); }); if (r.la != null && s.la != null) dla = Math.max(dla, Math.abs(r.la - s.la)); if (r.fine != null && s.fine != null) dfine = Math.max(dfine, Math.abs(r.fine - s.fine)); });
      row.compare = { nRuns: A.length, sameNames: JSON.stringify(A.map(r => r.name)) === JSON.stringify(B.map(r => r.name)), maxSplDiff_dB: dmax, maxLaDiff_dB: dla, maxFineDiff_dB: dfine, s_one: row.runs.one.ms / 1000, s_two: row.runs.two.ms / 1000 }; console.error(CASE, JSON.stringify(row.compare)); }
    out.cases.push(row); }
  console.log(JSON.stringify(out)); await b.close(); })();
