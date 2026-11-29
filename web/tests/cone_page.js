// Cone Builder standalone page (web/cone/cone_builder.html) in Chromium: it opens with no errors, the parts table and
// its operations (pick, split, undo by button and Ctrl+Z, an edited angle), the definition (a section changed, Make
// parts), units (inches first, mm beside), the flat pattern, side view, chart and calculation tabs, templates, exports
// (DXF, a zip of PDFs), the production document, project save and open, dark theme, and 400 px phone width with no
// sideways scroll. Screenshots go to the folder in the second argument when given.
//   node web/tests/cone_page.js [shots-folder]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const PAGE = 'file://' + path.join(__dirname, '..', 'cone', 'cone_builder.html');
const SHOTS = process.argv[2] && !/index\.html$/.test(process.argv[2]) ? process.argv[2] : null;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, acceptDownloads: true });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(PAGE); await p.waitForTimeout(600);
  const rows = () => p.evaluate(() => document.querySelectorAll('#cb-ptable tbody tr[data-row]').length);
  const design = () => p.evaluate(() => JSON.parse(JSON.stringify(window.ConeBuilderPage.design())));
  const download = async (fn) => { const [dl] = await Promise.all([p.waitForEvent('download'), fn()]); const f = await dl.path(); return { name: dl.suggestedFilename(), data: fs.readFileSync(f) }; };

  ok(errs.length === 0, 'opens with no page errors');
  ok(await rows() === 12, 'starts with the two-stage template: 12 parts in the table (' + await rows() + ')');
  const t0 = await p.evaluate(() => document.querySelector('#cb-ptable tbody').innerText);
  ok(/in/.test(t0) && /CB-01/.test(t0), 'parts table shows codes and the other unit beside every size');

  // pick, split, undo by button and by Ctrl+Z, redo
  await p.click('td[data-pick="3"]');
  ok(await p.evaluate(() => window.ConeBuilderPage.state.sel.join(',')) === '3', 'clicking a number picks the part');
  await p.click('button[data-op="split"]'); await p.waitForTimeout(100);
  ok(await rows() === 13, 'Split makes two parts of one');
  await p.click('#cb-undo'); await p.waitForTimeout(100);
  ok(await rows() === 12, 'Undo gives the part back');
  await p.click('#cb-redo'); await p.waitForTimeout(100);
  ok(await rows() === 13, 'Redo splits it again');
  await p.click('body', { position: { x: 5, y: 900 } }); await p.keyboard.press('Control+z'); await p.waitForTimeout(100);
  ok(await rows() === 12, 'Ctrl+Z undoes too');
  // shift-pick a run and equalize: total length kept
  await p.click('td[data-pick="1"]'); await p.click('td[data-pick="3"]', { modifiers: ['Shift'] });
  const before = await design();
  await p.click('button[data-op="equalize"]'); await p.waitForTimeout(100);
  const after = await design();
  const sum = d => [1, 2, 3].reduce((a, i) => a + d.parts[i].len, 0);
  ok(Math.abs(sum(after) - sum(before)) < 1e-9 && Math.abs(after.parts[1].len - after.parts[3].len) < 1e-9, 'Shift-pick three parts and Equalize: equal lengths, the same total');
  // edit an angle in the table, then undo
  await p.fill('input[data-p="5"][data-pk="a2"]', '7.5'); await p.press('input[data-p="5"][data-pk="a2"]', 'Enter'); await p.waitForTimeout(150);
  ok((await design()).parts[5].a2 === 7.5, 'typing an angle into the table changes the part');
  await p.click('#cb-undo'); await p.waitForTimeout(100);
  ok((await design()).parts[5].a2 === 0, 'and Undo puts it back');
  // the definition: a longer belly, made again
  await p.fill('input[data-g="3"][data-gk="len"]', '200'); await p.press('input[data-g="3"][data-gk="len"]', 'Enter'); await p.waitForTimeout(100);
  await p.click('button[data-gop="make"]'); await p.waitForTimeout(150);
  const msg = await p.evaluate(() => document.getElementById('cb-status').textContent);
  ok(/Not remade/.test(msg), 'Make parts refuses sections with hand-changed parts, and says which');
  await p.click('#cb-undo'); await p.click('#cb-undo'); await p.waitForTimeout(100);
  await p.fill('input[data-g="3"][data-gk="len"]', '200'); await p.press('input[data-g="3"][data-gk="len"]', 'Enter');
  await p.click('button[data-gop="make"]'); await p.waitForTimeout(150);
  const dd = await design();
  ok(Math.abs(dd.parts.filter(q => q.group === dd.groups[3].id).reduce((a, q) => a + q.len, 0) - 200) < 1e-9, 'a section made longer and Make parts: its parts add up to the new 200 mm');
  // inches first
  await p.selectOption('#cb-units', 'in'); await p.waitForTimeout(150);
  const v = await p.inputValue('input[data-g="3"][data-gk="len"]');
  const alt = await p.evaluate(() => document.querySelector('input[data-g="3"][data-gk="len"]').parentElement.querySelector('.cb-alt').textContent);
  ok(Math.abs(+v - 200 / 25.4) < 1e-3 && /200\.0 mm/.test(alt), 'inches first: the input reads ' + v + ' in with ' + alt + ' beside it');
  const info = await p.evaluate(() => document.getElementById('cb-info').textContent);
  ok(/in \(\d/.test(info) && /mm\)/.test(info), 'the info line gives lengths in both units');
  await p.selectOption('#cb-units', 'mm'); await p.waitForTimeout(100);
  // tabs
  await p.click('td[data-pick="2"]');
  await p.click('[data-tab="flat"]'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => !!document.querySelector('#cb-flatview svg path') && document.querySelectorAll('.cb-fig').length >= 6), 'Flat pattern tab: the picked part unrolled with its sizes');
  await p.click('[data-tab="side"]'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => document.querySelectorAll('#cb-sidesvg path').length > 12), 'Side view tab: outlines and the centreline drawn');
  const dx = await download(() => p.click('button[data-act="sideDxf"]'));
  ok(/\.dxf$/.test(dx.name) && /SECTION/.test(dx.data.toString()) && /CENTRE/.test(dx.data.toString()), 'Side view: saved as DXF (' + dx.name + ')');
  await p.click('[data-tab="chart"]'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => /Diameter/.test(document.querySelector('#cb-tabbody svg').textContent)), 'Chart tab: diameter against length');
  await p.click('[data-tab="calc"]'); await p.waitForTimeout(150);
  const calc = await p.evaluate(() => document.querySelector('#cb-tabbody .cb-figs').innerText);
  ok(/rpm/.test(calc) && /cm³/.test(calc) && /in³/.test(calc), 'Calculation tab: tuned length, rpm and volumes in both units');
  // exports
  await p.click('[data-tab="export"]'); await p.waitForTimeout(150);
  await p.click('td[data-pick="2"]');
  const one = await download(() => p.click('button[data-exp="dxf"][data-per="all"]'));
  ok(/\.dxf$/.test(one.name) && one.data.toString().startsWith('0\r\nSECTION'), 'Export: DXF of all parts on one sheet (' + one.name + ')');
  await p.click('button[data-op="all"]');
  const z = await download(() => p.click('button[data-exp="pdf"][data-per="part"]'));
  ok(/\.zip$/.test(z.name) && z.data[0] === 0x50 && z.data[1] === 0x4b && (z.data.toString('latin1').match(/%PDF-1\.4/g) || []).length === 12, 'Export: a PDF per part, twelve, in one .zip');
  // production document
  await p.click('[data-tab="doc"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.querySelectorAll('#cb-tabbody section.cb-doc').length >= 3), 'Production document tab: the lists and the bending table');
  const pdf = await download(() => p.click('button[data-act="docPdf"]'));
  ok(pdf.data.toString('latin1').startsWith('%PDF-1.4') && /production document/.test(pdf.name), 'Production document: PDF saved');
  const xl = await download(() => p.click('button[data-act="docXlsx"]'));
  ok(xl.data[0] === 0x50 && /\.xlsx$/.test(xl.name), 'Production document: spreadsheet saved');
  // templates
  await p.click('[data-tab="tpl"]'); await p.waitForTimeout(100);
  await p.selectOption('select[data-sel="tpl"]', 'pie'); await p.waitForTimeout(100);
  await p.click('button[data-act="tplApply"]'); await p.waitForTimeout(150);
  ok(await rows() === 8, 'Templates: the pie-cut bend applied (8 parts)');
  await p.click('#cb-undo'); await p.waitForTimeout(100);
  ok(await rows() === 12, 'Templates: Undo brings the chamber back');
  // save and open the project
  const sv = await download(() => p.click('#cb-save'));
  const proj = JSON.parse(sv.data.toString());
  ok(proj.format === 'cone-builder-project' && proj.designs[0].parts.length === 12, 'Save: the project as JSON (' + sv.name + ')');
  await p.click('#cb-new'); await p.waitForTimeout(100);
  ok(await rows() === 0, 'New: an empty project');
  await p.setInputFiles('#cb-file', { name: 'back.json', mimeType: 'application/json', buffer: sv.data }); await p.waitForTimeout(300);
  ok(await rows() === 12 && JSON.stringify((await design()).parts) === JSON.stringify(proj.designs[0].parts), 'Open: the saved project comes back the same');
  // theme
  const bgL = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await p.selectOption('#cb-theme', 'dark'); await p.waitForTimeout(100);
  const bgD = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  ok(bgL !== bgD && /16, 22, 27/.test(bgD), 'Dark theme from the tokens (' + bgD + ')');
  if (SHOTS) { await p.click('[data-tab="flat"]'); await p.screenshot({ path: path.join(SHOTS, 'page_desktop_dark.png') }); await p.selectOption('#cb-theme', 'light'); await p.screenshot({ path: path.join(SHOTS, 'page_desktop_light.png') }); }
  await p.selectOption('#cb-theme', 'auto');
  // phone width
  await p.setViewportSize({ width: 400, height: 860 }); await p.waitForTimeout(200);
  for (const t of ['flat', 'side', 'doc', 'export', 'calc']) {
    await p.click('[data-tab="' + t + '"]'); await p.waitForTimeout(120);
    const sw = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    ok(sw[0] <= sw[1], '400 px wide, ' + t + ' tab: no sideways scroll of the page (' + sw[0] + ' <= ' + sw[1] + ')');
  }
  if (SHOTS) {
    await p.click('[data-tab="flat"]'); await p.screenshot({ path: path.join(SHOTS, 'page_phone_light.png'), fullPage: false });
    await p.selectOption('#cb-theme', 'dark'); await p.screenshot({ path: path.join(SHOTS, 'page_phone_dark.png'), fullPage: false });
  }
  ok(errs.length === 0, 'no page errors through the whole run' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL the test stopped: ' + e.message); process.exit(1); });
