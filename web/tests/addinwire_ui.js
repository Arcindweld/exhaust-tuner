// The page wired to the add-in's job path (add-in 4.25.0; docs/WORKSHOP_ROUND_2026-11-24.md item 1), against a fake
// Fusion bridge written here (no Fusion, no Python): with hostInfo.jobs the long actions go through hostCall with
// progress events into the progress bar and a Stop that sends hostCancel with the run's id; without it (an older
// add-in) the same buttons make the old direct call. Also: Export print files and its release report (passed and
// refused), the bend-table header and the LRA / YBC / XYZ save buttons, savedState shown when the panel opens, and the
// jig's plastic sent as jig.material.   node tests/addinwire_ui.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), fails = [], errs = [];
  const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const routeAns = { ok: true, msg: 'Routed 2 tubes.', route_ok: true,
    items: [{ kind: 'path', name: 'Primary 1', length: 71.2, bends: [7.62], lra: [{ L: 10, R: null, A: 90, CLR: 7.62 }, { L: 12, R: 35, A: 45, CLR: 7.62 }, { L: 8 }],
      lra_header: ['Rotation sign: +R is counter-clockwise viewed from the bender front (right-hand rule)', 'L: straight before the bend'] }],
    files: [{ name: 'Primary 1 LRA.txt', text: 'LRA', what: 'bend table (LRA), mm and inches' }, { name: 'Primary 1 YBC mm.txt', text: 'Y', what: 'YBC bend file, millimetres' },
      { name: 'Primary 1 YBC in.txt', text: 'Y', what: 'YBC bend file, inches' }, { name: 'Primary 1 XYZ mm.txt', text: 'X', what: 'XYZ, mm' }, { name: 'Primary 1 XYZ in.txt', text: 'X', what: 'XYZ, in' },
      { name: 'Merge plate 3mm.dxf', text: '0\nEOF', what: 'merge plate' }] };
  const relPass = { ok: true, msg: 'Tube passed the release check and was written: C:/p/Tube.stl.', release: { ok: true, files: ['C:/p/Tube.stl'],
    report: 'RELEASE CHECK Tube: PASSED, file written\n1 One closed shell: one lump, one closed shell, no void shell\n2 Seams: 2 joint walks on the exact B-rep and 2 on the mesh, sliced every 0.10 mm (0.0039 in) for 3 mm (0.118 in) either side: no gap, groove, step or missing contour\n3 Joint fit and keying: one piece\nMesh: 3200 triangles, every edge in exactly two\nRound: 112 facets round the 50.8 mm (2.000 in) outside\n4 Seam pictures: C:/p/Tube seam 1.png' } };
  const relFail = { ok: false, msg: 'Tube was REFUSED by the release check: no file was written.', release: { ok: false, files: [],
    report: 'RELEASE CHECK Tube: REFUSED, no file written\n1 One closed shell: one lump, one closed shell, no void shell\n2 Seams: FAILED: joint 1 (B-rep): 0 loops between -0.05 and +0.15 mm, a gap of 0.20 mm (0.0079 in)\nMesh: FAILED: 12 edges in only one triangle (a hole: not watertight)' } };
  for (const mode of ['jobs', 'old']) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript(([mode, routeAns, relPass, relFail]) => {
      window.__sent = []; window.__res = {}; let refuse = false;
      window.__setRefuse = v => { refuse = v; };
      const answer = a => a === 'route' ? routeAns : a === 'exportPrint' ? (refuse ? relFail : relPass) : a === 'jig' ? { ok: true, msg: 'Built a jig', jig: { parts: [] } } :
        a === 'clearance' ? { ok: true, msg: 'Checked', rows: [] } : { ok: true, msg: a + ' done' };
      window.adsk = { fusionSendData: (a, d) => { const q = JSON.parse(d || '{}'); window.__sent.push([a, q]);
        if (a === 'hostInfo') return Promise.resolve(JSON.stringify(mode === 'jobs' ? { ok: true, where: 'fusion', engines: { openwam: false, openfoam: false }, cancelsById: true,
          jobs: ['chargeRoute', 'chargeRouteBuild', 'clearance', 'exportPrint', 'jig', 'printSplit', 'route'] } : { ok: true, where: 'fusion', engines: { openwam: false, openfoam: false } }));
        if (a === 'savedState') return Promise.resolve(JSON.stringify(mode === 'jobs' ? { ok: true, msg: '2 keep-outs', keepouts: [{ name: 'Scan', hot: false }, { name: 'Turbo', hot: true }],
          route_inputs: { mode: 'header' }, stale: ['Primary 2 was changed after it was built.'] } : { ok: false, msg: 'Unknown action savedState' }));
        if (a === 'hostCall' && window.__hcOver) { const o = window.__hcOver; window.__hcOver = null; return Promise.resolve(JSON.stringify(o)); }
        if (window.__dirOver && a === window.__dirOver.a) { const o = window.__dirOver.r; window.__dirOver = null; return Promise.resolve(JSON.stringify(o)); }
        if (a === 'hostCall') { window.__res[q.id] = JSON.stringify(answer(q.action)); window.__lastJob = q; return Promise.resolve(JSON.stringify({ ok: true, started: q.id })); }
        if (a === 'hostChunk') return Promise.resolve(JSON.stringify({ ok: true, text: window.__res[q.id], last: true }));
        if (a === 'hostCancel') return Promise.resolve(JSON.stringify({ ok: true }));
        return Promise.resolve(JSON.stringify(answer(a))); } };
      // the add-in's side of a job: a progress line, then the end (hostDone), as hostrun.py posts them
      window.__step = (id, step) => window.fusionJavaScriptHandler.handle('hostEvent', JSON.stringify({ id, ev: { event: 'step', step } }));
      window.__done = id => window.fusionJavaScriptHandler.handle('hostDone', JSON.stringify({ id, ok: true, msg: '' }));
    }, [mode, routeAns, relPass, relFail]);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(mode + ': ' + e.message));
    await p.goto('file://' + process.cwd() + '/index.html#headers'); await p.waitForTimeout(1500);
    const sent = a => p.evaluate(a => window.__sent.filter(x => x[0] === a).map(x => x[1]), a);
    const outText = () => p.evaluate(() => (document.getElementById('fx-out-headers') || {}).innerText || '');
    const click = sel => p.evaluate(s => document.querySelector(s).click(), sel);
    if (mode === 'jobs') {
      ok(await p.evaluate(() => window.__fxjob.ok('route') && window.__fxjob.ok('exportPrint') && !window.__fxjob.ok('measure')), 'jobs: the job path is on for the listed actions only');
      ok((await sent('savedState')).length === 1, 'jobs: savedState asked once when the panel opens');
      const sv = await p.evaluate(() => (document.querySelector('#fx-headers .fx-saved') || {}).innerText || '');
      ok(/2 keep-outs \(1 marked hot\)/.test(sv) && /Out of date \(1\)/.test(sv) && /Primary 2 was changed/.test(sv), 'jobs: kept keep-outs, hot marks and the out-of-date list shown on the tab');
      // route: hostCall, a progress line into the bar, Stop sends hostCancel with the id
      await click('#fx-headers button[data-fx="routeHeader"]'); await p.waitForTimeout(300);
      const job = await p.evaluate(() => window.__lastJob);
      ok(job && job.action === 'route' && job.data && job.data.mode === 'header', 'jobs: Auto-route goes through hostCall {action: route}');
      ok((await sent('route')).length === 0, 'jobs: no direct route call');
      ok(await p.evaluate(() => !!document.querySelector('#fx-out-headers button[data-fxstop]')), 'jobs: a Stop button beside the status line');
      await p.evaluate(id => window.__step(id, 'Routing primary 1 of 4'), job.id); await p.waitForTimeout(250);
      const bar = await p.evaluate(() => { const d = document.querySelector('.prog[data-prog="fxjob"]'); return d ? d.innerText : ''; });
      ok(/Fusion job/.test(bar) && /Routing primary 1 of 4/.test(bar), 'jobs: the add-in’s progress line shows in the progress bar');
      await click('#fx-out-headers button[data-fxstop]'); await p.waitForTimeout(150);
      const can = await sent('hostCancel');
      ok(can.length === 1 && can[0].id === job.id, 'jobs: Stop sends hostCancel with this run’s id');
      // the add-in answers a stopped job with stopped: true
      await p.evaluate(id => { window.__res[id] = JSON.stringify({ ok: false, stopped: true, msg: 'Stopped.' }); window.__done(id); }, job.id); await p.waitForTimeout(400);
      ok(/Stopped\. The add-in removed what it had half built/.test(await outText()), 'jobs: a stopped run says nothing partial is left');
      ok(await p.evaluate(() => { const d = document.querySelector('.prog[data-prog="fxjob"]'); return !!d && /cancelled/.test(d.innerText); }), 'jobs: the bar says cancelled');
      // a finished route: bend-table header and the bend files (LRA, YBC and XYZ in both units) apart from the DXF
      await click('#fx-headers button[data-fx="routeHeader"]'); await p.waitForTimeout(200);
      const j2 = await p.evaluate(() => window.__lastJob); await p.evaluate(id => window.__done(id), j2.id); await p.waitForTimeout(500);
      let t = await outText();
      ok(/How to read this table/.test(t) && /\+R is counter-clockwise viewed from the bender front/.test(t), 'jobs: the add-in’s bend-table header shown above the LRA table');
      const btns = await p.evaluate(() => [...document.querySelectorAll('#fx-out-headers button[data-fxfile]')].map(x => x.textContent));
      ok(['LRA.txt', 'YBC mm.txt', 'YBC in.txt', 'XYZ mm.txt', 'XYZ in.txt', '.dxf'].every(s => btns.some(x => x.endsWith(s))), 'jobs: save buttons for LRA, YBC mm/in, XYZ mm/in and the DXF');
      ok(/Bend files/.test(t) && /Cut files/.test(t), 'jobs: bend files and cut files in their own sections');
      ok(await p.evaluate(() => !document.querySelector('.prog[data-prog="fxjob"]')), 'jobs: the bar goes once the job is done');
      // Export print files: passed and refused
      await p.evaluate(() => { const s = document.querySelector('select.pssel[data-k="fmt"]'); s.value = 'both'; s.dispatchEvent(new Event('change', { bubbles: true })); });
      await click('#fx-headers button[data-fx="exportPrint"]'); await p.waitForTimeout(200);
      const j3 = await p.evaluate(() => window.__lastJob);
      ok(j3.action === 'exportPrint' && j3.data.format === 'both', 'jobs: Export print files sends exportPrint with the format chosen');
      await p.evaluate(id => window.__done(id), j3.id); await p.waitForTimeout(400); t = await outText();
      ok(/Passed: the file was written/.test(t) && /Is the piece one closed solid/.test(t) && /0\.0039 in/.test(t) && /look at them/.test(t), 'jobs: release report, every check in plain words, mm and inches, pictures to look at');
      await p.evaluate(() => window.__setRefuse(true));
      await click('#fx-headers button[data-fx="exportPrint"]'); await p.waitForTimeout(200);
      const j4 = await p.evaluate(() => window.__lastJob); await p.evaluate(id => window.__done(id), j4.id); await p.waitForTimeout(400); t = await outText();
      const bad = await p.evaluate(() => [...document.querySelectorAll('#fx-out-headers table.relrep td.st-bad')].length);
      ok(/Refused: no print file was written/.test(t) && /Do not print from an older copy/.test(t) && bad === 2, 'jobs: a refusal says so plainly and marks the two failed checks');
      // jig: plastic sent as jig.material through the job path
      await p.evaluate(() => { const s = document.querySelector('#jigopts-headers select.jigsel[data-k="jmat"]'); s.value = 'pa6cf'; s.dispatchEvent(new Event('change', { bubbles: true })); });
      await click('#fx-headers button[data-fx="jig"]'); await p.waitForTimeout(200);
      const j5 = await p.evaluate(() => window.__lastJob);
      ok(j5.action === 'jig' && j5.data.jig.material === 'PA6-CF' && j5.data.jig.weld_gap_mm === 24, 'jobs: jig plastic PA6-CF sent as jig.material with the 24 mm gap');
      await p.evaluate(id => window.__done(id), j5.id); await p.waitForTimeout(200);
      // (usability round two) the add-in's round-two answers, worded by the page
      await p.evaluate(() => { window.__hcOver = { ok: false, busy: true, running: 'jig', running_id: '7', msg: 'Exhaust Tuner is still working on the jig.' }; });
      await click('#fx-headers button[data-fx="routeHeader"]'); await p.waitForTimeout(400); t = await outText();
      ok(/Not started: Fusion is still busy with another job, building the fabrication jig/.test(t) && !/nothing partial/.test(t), 'round two: busy says another job is running and which');
      await p.evaluate(() => { window.__hcOver = { ok: false, design_intent: 'assembly', msg: 'This design is an Assembly design.' }; });
      await click('#fx-headers button[data-fx="routeHeader"]'); await p.waitForTimeout(400); t = await outText();
      ok(/Nothing was built: this is an Assembly design/.test(t) && /Switch to a Hybrid design/.test(t), 'round two: an Assembly design says what to switch to');
      await click('#fx-headers button[data-fx="routeHeader"]'); await p.waitForTimeout(200);
      const j6 = await p.evaluate(() => window.__lastJob);
      await p.evaluate(id => { window.__res[id] = JSON.stringify({ ok: false, ended_by: 'document', msg: 'The design the job was building in was closed.' }); window.__done(id); }, j6.id); await p.waitForTimeout(400); t = await outText();
      ok(/The job ended before it finished: its design was closed/.test(t) && /may still be in that design/.test(t) && !/nothing partial is left/.test(t), 'round two: ended_by document says the job ended and parts may remain, not the Stop text');
      await click('#fx-headers button[data-fx="routeHeader"]'); await p.waitForTimeout(200);
      const j7 = await p.evaluate(() => window.__lastJob);
      await p.evaluate(id => { window.__res[id] = JSON.stringify({ ok: false, ended_by: 'stopped', msg: 'The add-in was stopped.' }); window.__done(id); }, j7.id); await p.waitForTimeout(400); t = await outText();
      ok(/the add-in was stopped/.test(t) && /may still be in that design/.test(t) && !/nothing partial is left/.test(t), 'round two: ended_by stopped likewise');
    } else {
      ok(await p.evaluate(() => !window.__fxjob.ok('route')), 'old add-in: no jobs list, no job path');
      ok(await p.evaluate(() => (document.querySelector('#fx-headers .fx-saved') || {}).hidden === true), 'old add-in: savedState not known, nothing shown');
      await click('#fx-headers button[data-fx="routeHeader"]'); await p.waitForTimeout(500);
      ok((await sent('route')).length === 1 && (await sent('hostCall')).length === 0, 'old add-in: Auto-route makes the old direct route call');
      ok(await p.evaluate(() => !document.querySelector('#fx-out-headers button[data-fxstop]')), 'old add-in: no Stop button (it cannot stop)');
      ok(/Routed 2 tubes/.test(await outText()), 'old add-in: the answer is shown as before');
      await click('#fx-headers button[data-fx="jig"]'); await p.waitForTimeout(300);
      const jg = (await sent('jig')).pop();
      ok(jg && jg.jig.material === 'ASA' && jg.jig.weld_gap_mm === 30, 'old add-in: jig sent directly with material ASA and 30 mm');
      await p.evaluate(() => { window.__dirOver = { a: 'route', r: { ok: false, design_intent: 'assembly', msg: 'This design is an Assembly design.' } }; });
      await click('#fx-headers button[data-fx="routeHeader"]'); await p.waitForTimeout(400);
      ok(/Nothing was built: this is an Assembly design/.test(await outText()), 'round two, direct call: an Assembly design worded the same');
    }
    await ctx.close();
  }
  // outside Fusion: one line on each tab says why the add-in's tools are not there and what they do
  { const p = await (await b.newContext()).newPage(); p.on('pageerror', e => errs.push('browser: ' + e.message));
    await p.goto('file://' + process.cwd() + '/index.html#headers'); await p.waitForTimeout(1200);
    const o = await p.evaluate(() => ({ h: (document.querySelector('#fx-headers .fx-off') || {}).textContent || '', n: document.querySelectorAll('.fx-off').length, i: !!document.getElementById('cr-standalone') }));
    ok(/not running inside Fusion/.test(o.h) && /build runner along selected path/.test(o.h) && o.n >= 9 && o.i, 'browser: each tab says in one line why the Fusion tools are unavailable and what they do (' + o.n + ' tabs), the charge-piping note kept');
    await p.evaluate(() => { location.hash = 'hangers'; }); await p.waitForTimeout(600);
    ok(await p.evaluate(() => /build the hanger in place/.test(document.getElementById('panel-hang').textContent)), 'browser: the Hangers tab too'); }
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log((fails.length ? 'FAILED ' + fails.length : 'ALL PASS') + ' (' + (fails.length ? fails.join('; ') : 'addinwire_ui') + ')');
  process.exit(fails.length ? 1 : 0);
})();
