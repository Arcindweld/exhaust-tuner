// Cone Builder page, Paths and pipes tab, in Chromium: a second pipe copied with an offset and shown as the comparison
// (side view, chart, 3D view); the path saved and loaded back and drawn; all cones aligned to their own path move by
// less than 0.01 mm; the other pipe laid on the first one's path from a picked cone, with the report on screen; work
// switched between the pipes.   node web/tests/cone_paths_ui.js
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const PAGE = 'file://' + path.join(__dirname, '..', 'cone', 'cone_builder.html');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
(async () => {
  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: 1400, height: 1000 }, acceptDownloads: true })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(PAGE); await p.waitForTimeout(700);
  const pr = () => p.evaluate(() => JSON.parse(JSON.stringify(window.ConeBuilderPage.state.project)));
  await p.click('[data-tab="paths"]'); await p.waitForTimeout(150);
  await p.click('button[data-act="pipeCopy"]'); await p.waitForTimeout(150);
  let P = await pr();
  ok(P.designs.length === 2 && P.designs[1].offset[1] === 100, 'Copy this pipe: a second pipe, 100 mm over in Y');
  await p.fill('input[data-doff="1"][data-k="1"]', '160'); await p.press('input[data-doff="1"][data-k="1"]', 'Enter'); await p.waitForTimeout(150);
  await p.check('input[data-dcmp="1"]'); await p.waitForTimeout(150);
  P = await pr();
  ok(P.designs[1].offset[1] === 160 && P.compare === 1, 'its offset set to 160 mm and picked for comparison');
  await p.click('[data-tab="side"]'); await p.selectOption('select[data-sel="side.plane"]', 'top'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => /Dashed blue/.test(document.getElementById('cb-sidesvg').textContent)), 'the side view (from above) draws the comparison pipe');
  await p.click('[data-tab="chart"]'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => /Comparison:/.test(document.querySelector('#cb-tabbody svg').textContent)), 'the chart has the comparison series');
  await p.click('[data-tab="view3d"]'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => (window.ConeBuilderPage.state.view.state.cmp || []).length === 12), 'the 3D view draws the comparison pipe');
  // save the path, load it back
  await p.click('[data-tab="paths"]'); await p.waitForTimeout(100);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('button[data-act="pathSave"]')]);
  const txt = fs.readFileSync(await dl.path(), 'utf8'), pj = JSON.parse(txt);
  ok(pj.format === 'cone-builder-path' && pj.points.length === 13, 'Save path: ' + dl.suggestedFilename() + ', 13 points');
  await p.setInputFiles('#cb-pathfile', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(txt) }); await p.waitForTimeout(250);
  ok(await p.evaluate(() => !!window.ConeBuilderPage.paths.loaded), 'the path file loads');
  const before = await p.evaluate(() => window.ConeCore.place(window.ConeBuilderPage.design()).map(f => f.e));
  await p.click('button[data-act="pathAlign"]'); await p.waitForTimeout(200);
  const after = await p.evaluate(() => window.ConeCore.place(window.ConeBuilderPage.design()).map(f => f.e));
  const mv = Math.max(...after.map((e, i) => Math.hypot(e[0] - before[i][0], e[1] - before[i][1], e[2] - before[i][2])));
  const msg = await p.evaluate(() => (document.getElementById('cb-pathmsg') || {}).textContent || '');
  ok(mv < 0.01 && /12 cones aligned to the path\. Largest deviation 0\.00 mm/.test(msg), 'Align to its own path: joints move ' + mv.toExponential(1) + ' mm; "' + msg.slice(0, 60) + '"');
  // work on pipe 2: bend it, then lay it on pipe 1's path from its 5th cone
  await p.click('button[data-dswitch="1"]'); await p.waitForTimeout(150);
  ok((await pr()).current === 1, 'Work on it: pipe 2 is now the one edited');
  await p.click('td[data-pick="4"]');
  await p.selectOption('select[data-sel="pth.src"]', 'd0'); await p.waitForTimeout(100);
  await p.click('button[data-act="pathLay"]'); await p.waitForTimeout(200);
  const rep = await p.evaluate(() => window.__cbPathReport);
  const msg2 = await p.evaluate(() => (document.getElementById('cb-pathmsg') || {}).textContent || '');
  ok(rep && rep.count === 8 && /laid on the path of "Two-stage chamber \(Blair\)"/.test(msg2) && /160\.00 mm/.test(msg2), '8 cones of pipe 2 laid from the picked cone on pipe 1\'s path, the 160 mm offset reported: "' + msg2.slice(0, 90) + '"');
  await p.click('#cb-undo'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => window.ConeBuilderPage.design().parts.every(q => q.rot === 0 && q.a1 === 0)), 'Undo gives pipe 2 its straight parts back');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
  await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL the test stopped: ' + e.message); process.exit(1); });
