// Start here, step 4 "Hear it" (usability round 1, docs/USABILITY_ROUND1_2026-11-23.md, item 4).
// On a fresh page the Start here box has a fourth step; its button opens the Sound tab and runs one steady full-throttle
// run of the Quick build at the RPM its headers are tuned for (the existing wave model, no idle sequence), plays it as a
// hold, says plainly what the preview leaves out and points to "Hear my exhaust" for the full run. The step is then ticked.
// Run from web/: node tests/hearstep_ui.js
const { chromium } = require('playwright');
const { reads, settle } = require('./settle');
(async () => {
  const t0 = Date.now();
  const b = await chromium.launch(); let fails = 0; const errs = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
  const pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); reads(pg);
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + process.cwd() + '/index.html'); await settle(pg);
  const steps = await pg.$$eval('#start .st-steps > li', ls => ls.map(l => l.dataset.step));
  ok(steps.join(',') === 'pick,build,sheet,hear', 'Start here has four steps, the fourth "hear" (' + steps.join(',') + ')');
  ok(await pg.isVisible('#start button[data-start="hear"]'), 'its button is shown');
  const tune = await pg.evaluate(() => Math.round(window.__blink.state.nb['f-rpm'] / 100) * 100);
  const s0 = Date.now();
  await pg.click('#start button[data-start="hear"]');
  await pg.waitForFunction(() => { const m = document.getElementById('wsnd-msg'); return m && /Quick preview|did not finish/.test(m.textContent); }, null, { timeout: 300000 });
  const secs = (Date.now() - s0) / 1000;
  const r = await pg.evaluate(() => ({ hash: location.hash, msg: document.getElementById('wsnd-msg').textContent, playing: (document.getElementById('wsnd-playing') || {}).textContent || '',
    runs: (window.__wsndLast || []).filter(x => !x.err).map(x => x.rpm), listen: !!document.querySelector('button[data-wsnd="listen"]'), done: document.querySelector('#start li[data-step="hear"]').classList.contains('done') }));
  console.log('preview took', secs.toFixed(1), 's');
  ok(r.hash === '#sound', 'it opens the Sound tab');
  ok(r.runs.length === 1 && r.runs[0] === tune, 'one run, at the RPM the headers are tuned for (' + r.runs.join(',') + ' against ' + tune + ')');
  ok(/full throttle at [\d,]+ RPM/.test(r.msg) && /leaves out idle, the rev and the fuel cut, the uneven firing a real idle has/.test(r.msg) && /press “Hear my exhaust”/.test(r.msg), 'the message says what the preview is, what it leaves out and where the full run is');
  ok(/quick preview, full throttle at [\d,]+ RPM only/.test(r.playing) && r.listen, '"Playing" names it a quick preview, and "Hear my exhaust" is on the page');
  ok(r.done, 'the step is ticked');
  // (round eight) the preview at the project's cruise: one steady part-throttle run at the cruise every tab uses, the
  // message first saying what is left out of it
  await pg.evaluate(() => { location.hash = ''; }); await settle(pg);
  const cr = await pg.evaluate(() => { const el = document.getElementById('q-cruise'); return el && el.value; });
  await pg.click('#start button[data-start="hear-cruise"]');
  await pg.waitForFunction(() => { const m = document.getElementById('wsnd-msg'); return m && /project’s cruise|did not finish/.test(m.textContent); }, null, { timeout: 300000 });
  const rc = await pg.evaluate(() => ({ msg: document.getElementById('wsnd-msg').textContent, runs: (window.__wsndLast || []).filter(x => !x.err).map(x => x.rpm + ':' + (x.mode || '')) }));
  // (sound round nine; usability audit three, change 2) with the length blank the message opens with the example length played
  ok(rc.runs.length === 1 && /part/.test(rc.runs[0]) && /^(Pipe length not entered: this plays an example [^.]*?\(\d[\d,]* mm\)[^.]*\. )?(The (muffler|silencer) played is .*?\. )?(Left out of this preview|Nothing of the exhaust is left out)/.test(rc.msg) && /held at the project’s cruise, [\d,]+ RPM, at part throttle/.test(rc.msg), 'the cruise preview: one part-throttle run (' + rc.runs.join(',') + '; the Quick cruise field ' + (cr || 'empty') + '), what is left out said first: “' + rc.msg.slice(0, 140) + '…”');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log((fails ? fails + ' FAILED' : 'ALL PASS') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s'); process.exit(fails ? 1 : 0);
})();
