// Cone Builder page, Scans and collision tab, in Chromium: an STL box loaded near the belly of the template chamber is
// listed and drawn; Check collision gives the counts in the status line and the belly comes out closer than the
// clearance; Page Down in the 3D view moves the active scan into the pipe and it turns to touching; two clicks measure
// on the scan's top face; two clicks scale it to a dimension.   node web/tests/cone_refs_ui.js
const path = require('path');
const { chromium } = require('playwright');
const S = require(path.join(__dirname, '..', 'cone', 'cone_scan.js'));
const PAGE = 'file://' + path.join(__dirname, '..', 'cone', 'cone_builder.html');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
(async () => {
  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: 1400, height: 1000 } })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(PAGE); await p.waitForTimeout(700);
  await p.click('[data-tab="refs"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => !!window.ConeBuilderPage.state.view && !!document.getElementById('cb-refs-ctl')), 'the tab shows its controls and the 3D view');
  const box = Buffer.from(S.writeStlBinary(S.boxMesh([700, -100, 60], [900, 100, 160]), 'box'));
  await p.setInputFiles('#cb-stl', { name: 'test box.stl', mimeType: 'model/stl', buffer: box }); await p.waitForTimeout(400);
  ok(await p.evaluate(() => window.ConeBuilderPage.state.project.refModels.length === 1 && window.ConeBuilderPage.state.project.refModels[0].count === 12), 'the STL is loaded: one model of 12 triangles in the list');
  ok(await p.evaluate(() => window.ConeBuilderPage.state.view.state.extras.length === 1), 'and drawn in the view');
  await p.check('input[data-chk="refs.collide"]'); await p.waitForTimeout(300);
  const st1 = await p.evaluate(() => ({ t: document.getElementById('cb-coll').textContent, s: window.ConeBuilderPage.refs.result.states }));
  ok(/Touching: 0/.test(st1.t) && st1.s[7] === 'near' && st1.s.indexOf('touch') < 0, 'collision: the belly is closer than 5 mm to the box, nothing touches (' + st1.t.slice(0, 60) + ')');
  // Page Down in the view moves the active scan 5 mm down: now it is into the belly
  await p.click('[data-v3="front"]'); await p.waitForTimeout(100);
  const cbox = await p.evaluate(() => { const r = window.ConeBuilderPage.state.view.canvas.getBoundingClientRect(); return { x: r.left + 20, y: r.top + 20 }; });
  await p.mouse.click(cbox.x, cbox.y); await p.keyboard.press('PageDown'); await p.waitForTimeout(400);
  const st2 = await p.evaluate(() => ({ t: document.getElementById('cb-coll').textContent, s: window.ConeBuilderPage.refs.result.states, z: window.ConeBuilderPage.state.project.refModels[0].tf.pos[2] }));
  ok(st2.z === -5 && st2.s[7] === 'touch' && /Touching: [1-9]/.test(st2.t), 'Page Down moves the scan 5 mm down: the belly now touches it (' + st2.t.slice(0, 40) + ')');
  // measure on the top face (now at z = 155): seen from the top, two clicks 100 mm apart in X
  await p.click('[data-v3="top"]'); await p.waitForTimeout(150);
  const sp = q => p.evaluate(q => { const v = window.ConeBuilderPage.state.view, r = v.canvas.getBoundingClientRect(), s = v.project(q); return { x: r.left + s.x, y: r.top + s.y }; }, q);
  await p.click('button[data-act="refMeasure"]');
  // (round two) the tab strip now wraps onto two lines, so the view sits lower: bring it whole into the window first
  await p.evaluate(() => window.ConeBuilderPage.state.view.canvas.scrollIntoView({ block: 'center' })); await p.waitForTimeout(100);
  for (const q of [[750, 0, 155], [850, 0, 155]]) { const s = await sp(q); await p.mouse.click(s.x, s.y); await p.waitForTimeout(150); }
  const mm = await p.evaluate(() => window.__cbMeasure);
  const msg = await p.evaluate(() => document.getElementById('cb-refres').textContent);
  ok(mm && Math.abs(mm.dx - 100) < 3 && Math.abs(mm.dy) < 3 && Math.abs(mm.dz) < 1e-6 && /in\)/.test(msg), 'two clicks on the top face measure ' + (mm ? mm.d.toFixed(2) : '?') + ' mm, all in X, shown in both units');
  await p.fill('input[data-len="refs.dim"]', '300'); await p.press('input[data-len="refs.dim"]', 'Enter'); await p.waitForTimeout(100);
  await p.click('button[data-act="refScale"]');
  await p.evaluate(() => window.ConeBuilderPage.state.view.canvas.scrollIntoView({ block: 'center' })); await p.waitForTimeout(100);
  for (const q of [[750, 0, 155], [850, 0, 155]]) { const s = await sp(q); await p.mouse.click(s.x, s.y); await p.waitForTimeout(150); }
  const sc = await p.evaluate(() => window.ConeBuilderPage.state.project.refModels[0].tf.scale);
  ok(Math.abs(sc - 300 / mm.d) < 0.05, 'scale to a dimension: the scan scaled by ' + sc.toFixed(4) + ' so the two points are 300 mm apart');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
  await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL the test stopped: ' + e.message); process.exit(1); });
