// Cone Builder 3D view (web/cone/cone_view3d.js, own WebGL) in Chromium: it draws; a click picks the part under the
// mouse; A then the wheel changes the picked part's angles and the parts table follows; Ctrl+Z restores them; R and the
// wheel turn it; Esc and the wheel zoom; the standard views, wireframe and opacity; a picture kept for the production
// document; the start position from three clicked points (undone after). Screenshots at desktop and 400 px width in
// both themes go to the folder in the second argument when given.   node web/tests/cone_view3d.js [shots-folder]
const path = require('path');
const { chromium } = require('playwright');
const PAGE = 'file://' + path.join(__dirname, '..', 'cone', 'cone_builder.html');
const SHOTS = process.argv[2] && !/index\.html$/.test(process.argv[2]) ? process.argv[2] : null;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(PAGE); await p.waitForTimeout(800);
  const view = () => p.evaluate(() => !!window.ConeBuilderPage.state.view);
  ok(await view(), 'the 3D view is mounted on its tab');
  // something is drawn: count canvas pixels that differ from the background
  const drawn = () => p.evaluate(() => { const v = window.ConeBuilderPage.state.view; v.render(); const c = v.canvas, g = document.createElement('canvas'); g.width = c.width; g.height = c.height; const x = g.getContext('2d'); x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, g.width, g.height).data, b0 = [d[0], d[1], d[2]]; let n = 0; for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - b0[0]) + Math.abs(d[i + 1] - b0[1]) + Math.abs(d[i + 2] - b0[2]) > 30) n++; return n / (d.length / 16); });
  const f0 = await drawn();
  ok(f0 > 0.02, 'the canvas shows the design (' + (f0 * 100).toFixed(1) + ' % of the pixels drawn)');
  const scr = async i => p.evaluate(i => { const v = window.ConeBuilderPage.state.view, r = v.canvas.getBoundingClientRect(), q = v.partScreen(i); return { x: r.left + q.x, y: r.top + q.y }; }, i);
  const design = () => p.evaluate(() => JSON.parse(JSON.stringify(window.ConeBuilderPage.design())));
  const sel = () => p.evaluate(() => window.ConeBuilderPage.state.sel.join(','));
  // pick part 5 (index 4) with a click on it
  await p.click('[data-v3="front"]'); await p.waitForTimeout(150);
  const s4 = await scr(4);
  await p.mouse.click(s4.x, s4.y); await p.waitForTimeout(150);
  ok(await sel() === '4', 'a click on part 5 in the view picks it (picked: ' + await sel() + ')');
  ok(await p.evaluate(() => !!document.querySelector('#cb-ptable tr.cb-selr td[data-pick="4"]')), 'the parts table shows it picked');
  // A, then the wheel: both cut angles up 0.25 deg per notch
  const d0 = await design();
  await p.keyboard.press('a');
  await p.mouse.move(s4.x, s4.y); await p.mouse.wheel(0, -100); await p.waitForTimeout(150); await p.mouse.wheel(0, -100); await p.waitForTimeout(150);
  const d1 = await design();
  ok(Math.abs(d1.parts[4].a1 - d0.parts[4].a1 - 0.5) < 1e-9 && Math.abs(d1.parts[4].a2 - d0.parts[4].a2 - 0.5) < 1e-9, 'A + two wheel notches: both cut angles of part 5 up 0.5 deg');
  const cell = await p.inputValue('input[data-p="4"][data-pk="a1"]');
  ok(Math.abs(+cell - d1.parts[4].a1) < 1e-9, 'the parts table shows the new angle 1 (' + cell + ' deg)');
  await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.waitForTimeout(150);
  const d2 = await design();
  ok(d2.parts[4].a1 === d0.parts[4].a1 && d2.parts[4].a2 === d0.parts[4].a2 && +(await p.inputValue('input[data-p="4"][data-pk="a1"]')) === d0.parts[4].a1, 'Ctrl+Z twice: the angles and the table are back');
  // R: rotation 5 deg a notch; Shift: a fifth
  await p.mouse.click(s4.x, s4.y); await p.keyboard.press('r');
  await p.mouse.wheel(0, -100); await p.waitForTimeout(150);
  ok(Math.abs((await design()).parts[4].rot - d0.parts[4].rot - 5) < 1e-9, 'R + a wheel notch: rotation up 5 deg');
  await p.keyboard.down('Shift'); await p.mouse.wheel(0, 100); await p.keyboard.up('Shift'); await p.waitForTimeout(150);
  ok(Math.abs((await design()).parts[4].rot - d0.parts[4].rot - 4) < 1e-9, 'Shift + a notch back: 1 deg finer step');
  // Esc: the wheel zooms again
  await p.keyboard.press('Escape');
  const dist0 = await p.evaluate(() => window.ConeBuilderPage.state.view.state.dist);
  await p.mouse.wheel(0, -100); await p.waitForTimeout(120);
  const dist1 = await p.evaluate(() => window.ConeBuilderPage.state.view.state.dist);
  ok(dist1 < dist0 && Math.abs((await design()).parts[4].rot - d0.parts[4].rot - 4) < 1e-9, 'Esc, then the wheel zooms in and leaves the part alone');
  // the free mode: length + F leaves the end of the pipe where it was
  const pl = await p.evaluate(() => { const C = window.ConeCore, d = window.ConeBuilderPage.design(); return C.place(d).map(f => f.e); });
  await p.mouse.click(s4.x, s4.y); await p.keyboard.press('l'); await p.keyboard.press('f'); await p.mouse.wheel(0, -100); await p.waitForTimeout(150);
  const pl2 = await p.evaluate(() => { const C = window.ConeCore, d = window.ConeBuilderPage.design(); return C.place(d).map(f => f.e); });
  const dEnd = Math.hypot(...[0, 1, 2].map(k => pl2[pl2.length - 1][k] - pl[pl.length - 1][k])), dMid = Math.hypot(...[0, 1, 2].map(k => pl2[4][k] - pl[4][k]));
  ok(dMid > 0.5 && dEnd < 1e-6, 'L + F + a notch: part 5 1 mm longer, the next part takes it up, the pipe\'s end stays (' + dEnd.toExponential(1) + ' mm)');
  await p.keyboard.press('f'); await p.keyboard.press('Escape');
  // views, wireframe, opacity, perspective
  for (const v of ['top', 'right', 'iso', 'wire', 'persp', 'fit']) { await p.click('[data-v3="' + v + '"]'); await p.waitForTimeout(80); }
  await p.selectOption('select[data-v3s="opacity"]', '0.5'); await p.waitForTimeout(80);
  ok((await drawn()) > 0.005 && await p.evaluate(() => { const s = window.ConeBuilderPage.state.view.state; return s.wire && !s.persp && s.opacity === 0.5; }), 'top, right, iso, wireframe, orthographic and 50 % opacity all draw');
  await p.click('[data-v3="wire"]'); await p.click('[data-v3="persp"]'); await p.selectOption('select[data-v3s="opacity"]', '1');
  ok(/Grid XY: \d/.test(await p.evaluate(() => document.querySelector('.cb-scale').textContent)) && /in\)/.test(await p.evaluate(() => document.querySelector('.cb-scale').textContent)), 'the scale bar gives the grid in both units');
  ok(await p.evaluate(() => document.querySelectorAll('#cb-3dhost .cb-lbl').length) === 12, 'part numbers over the view');
  // a picture for the production document
  await p.click('[data-v3="shot"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => window.ConeBuilderPage.state.project.images.length === 1 && /^\/9j\//.test(window.ConeBuilderPage.state.project.images[0].jpeg)), 'Picture keeps a JPEG with the project');
  // start position from three points clicked on the first part
  await p.click('[data-v3="front"]'); await p.waitForTimeout(100);
  const st0 = (await design()).start;
  await p.click('[data-v3="start3"]');
  const s0 = await scr(0), s1 = await scr(1);
  for (const q of [{ x: s0.x - 4, y: s0.y - 3 }, { x: s0.x + 6, y: s0.y }, { x: s1.x, y: s1.y + 2 }]) { await p.mouse.click(q.x, q.y); await p.waitForTimeout(150); }
  const st1 = (await design()).start;
  ok(JSON.stringify(st0) !== JSON.stringify(st1) && Math.abs(Math.hypot(...st1.n) - 1) < 1e-9, 'three clicks on surfaces set a new start point and normal');
  await p.keyboard.press('d'); await p.mouse.wheel(0, -100); await p.waitForTimeout(120);
  const st2 = (await design()).start;
  const mv = Math.hypot(...[0, 1, 2].map(k => st2.o[k] - st1.o[k]));
  ok(Math.abs(mv - 1) < 1e-9, 'then D and the wheel move the start 1 mm along its normal');
  await p.keyboard.press('Escape');
  await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.waitForTimeout(150);
  ok(JSON.stringify((await design()).start) === JSON.stringify(st0), 'Ctrl+Z twice: the old start back');
  if (SHOTS) {
    await p.click('[data-v3="iso"]'); await p.click('[data-v3="fit"]'); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(SHOTS, 'view3d_desktop_light.png') });
    await p.selectOption('#cb-theme', 'dark'); await p.waitForTimeout(250); await p.screenshot({ path: path.join(SHOTS, 'view3d_desktop_dark.png') });
    await p.setViewportSize({ width: 400, height: 860 }); await p.waitForTimeout(250);
    await p.click('[data-v3="fit"]'); await p.evaluate(() => document.getElementById('cb-3dhost').scrollIntoView()); await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(SHOTS, 'view3d_phone_dark.png') });
    await p.selectOption('#cb-theme', 'light'); await p.waitForTimeout(250); await p.evaluate(() => document.getElementById('cb-3dhost').scrollIntoView()); await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(SHOTS, 'view3d_phone_light.png') });
    const sw = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    ok(sw[0] <= sw[1], '400 px wide with the 3D view: no sideways scroll');
  }
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
  await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL the test stopped: ' + e.message); process.exit(1); });
