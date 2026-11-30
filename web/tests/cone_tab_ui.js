// The Cone Builder as a tab of the main page (round three, docs/CONE_BUILDER_3_2026-11-29.md), in Chromium:
//   - web/index.html#cone opens the tab with no errors, the Cone Builder started in its panel, the page's units and the
//     bend list there; a template and Undo; a section changed and Make parts; the flat pattern; DXF and PDF exports
//     through the save helper (a download in a browser; the host's saveText and saveBase64 in the Fusion panel, with
//     the folder key); Build in Fusion (the parts JSON to buildCones in Fusion; the file saved in a browser);
//   - Hear this design fills the Sound tab's sections and opens it, and the 3D view lets its WebGL context go;
//   - the unit buttons at the top change the tab, and the tab's Settings choice changes the page;
//   - Open in Cone Builder on the 2-Stroke tab gives the chamber back section for section, as its own pipe; From the
//     2-Stroke tab among the templates;
//   - Rebuild from a scan: a loaded STL tube, points along it, the slices fitted, the stations used; a square box refused;
//   - the keyboard shortcuts act only while the tab is shown; dark theme; 400 px wide with no sideways scroll and 40 px
//     controls.
// Screenshots go to the folder in the first argument when given (look at them).
//   node web/tests/cone_tab_ui.js [shots-folder]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const { settle } = require('./settle');
const FILE = 'file://' + path.join(__dirname, '..', 'index.html');
const SHOTS = process.argv[2] && !/index\.html$/.test(process.argv[2]) ? process.argv[2] : null;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const near = (a, b, t) => Math.abs(a - b) <= t;

(async () => {
  const t0 = Date.now();
  const b = await chromium.launch();
  const shot = async (p, name, full) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: !!full }); } };
  const open = async (ctx, hash) => {
    const p = await ctx.newPage(); p.errs = [];
    p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') p.errs.push(m.text()); });
    await p.goto(FILE + (hash ? '#' + hash : '')); await settle(p); await p.waitForTimeout(300); return p;
  };
  const go = async (p, h) => { await p.evaluate(h => { location.hash = h; }, h); await settle(p); await p.waitForTimeout(150); };
  const rows = p => p.evaluate(() => document.querySelectorAll('#cb-ptable tbody tr[data-row]').length);
  const tab = async (p, t) => { await p.click('#cb-tabs button[data-tab="' + t + '"]'); await p.waitForTimeout(150); };
  const design = p => p.evaluate(() => JSON.parse(JSON.stringify(window.ConeBuilderPage.design())));
  const download = async (p, fn) => { const [dl] = await Promise.all([p.waitForEvent('download'), fn()]); return { name: dl.suggestedFilename(), data: fs.readFileSync(await dl.path()) }; };
  const scroll = p => p.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth }));

  /* ================= a plain browser ================= */
  const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, acceptDownloads: true });
  const p = await open(ctx, 'cone');
  const st = await p.evaluate(() => ({ shown: !document.getElementById('panel-cone').hidden, sel: document.getElementById('tab-cone').getAttribute('aria-selected'), started: window.ConeBuilderPage.host.started,
    intro: document.getElementById('tabintro').textContent, units: window.ConeBuilderPage.state.set.units, U: window.ConeHostBridge.U, bends: (window.CONE_BENDS || {}).count, canvas: !!document.querySelector('#cb-3dhost canvas'),
    inPanel: document.getElementById('panel-cone').contains(document.getElementById('cb-ptable')), title: !!document.querySelector('#panel-cone .cb-bar h1'), ownUnits: !!document.getElementById('cb-units') }));
  ok(p.errs.length === 0, 'web/index.html#cone opens with no page errors' + (p.errs.length ? ': ' + p.errs.join(' | ') : ''));
  ok(st.shown && st.sel === 'true' && st.started && st.inPanel, 'the Cone Builder tab is shown and selected, and the Cone Builder started in its panel');
  ok(/flat patterns/.test(st.intro), 'the line under the tab strip says what the tab is for');
  ok(!st.title && !st.ownUnits, 'no title, units or theme select of its own: the page has them');
  ok(await rows(p) === 12 && st.canvas, 'starts with the two-stage template (12 parts) and the 3D view drawn');
  ok(st.U === 'imp' && st.units === 'in', 'the page\'s inch setting is the tab\'s (inches first)');
  const first = await p.evaluate(() => { const r = document.querySelector('#cb-ptable tbody tr[data-row="0"]'); const i = r.querySelector('input[data-pk="d1"]'); return { v: +i.value, alt: i.parentElement.querySelector('.cb-alt').textContent }; });
  ok(near(first.v * 25.4, 41.275, 0.01) && /mm$/.test(first.alt), 'every size in both units: part 1 is ' + first.v + ' in with ' + first.alt + ' under it');
  ok(st.bends === 1065, 'the bend list is there (' + st.bends + ' bends)');
  await tab(p, 'bends');
  ok(/of 1065 bends/.test(await p.evaluate(() => document.getElementById('cb-bendcount').textContent)), 'the Bend library tab lists them');
  await tab(p, 'view3d');
  await shot(p, 'tab_1400_top');

  // a template, and Undo
  await tab(p, 'tpl');
  await p.selectOption('#cb-tabbody select[data-sel="tpl"]', 'pie'); await p.waitForTimeout(150);
  await p.click('#cb-tabbody button[data-act="tplApply"]'); await p.waitForTimeout(200);
  ok(await rows(p) === 8, 'the pie-cut template makes its 8 parts (' + await rows(p) + ')');
  await p.click('#cb-undo'); await p.waitForTimeout(150);
  ok(await rows(p) === 12, 'Undo brings the two-stage chamber back');

  // a section changed, Make parts
  await p.fill('input[data-g="0"][data-gk="n"]', '2'); await p.press('input[data-g="0"][data-gk="n"]', 'Tab'); await p.waitForTimeout(150);
  await p.click('button[data-gop="make"]'); await p.waitForTimeout(200);
  ok(await rows(p) === 13, 'the header split into two and Make parts makes 13 parts');

  // the flat pattern
  await p.click('td[data-pick="3"]'); await tab(p, 'flat');
  const fl = await p.evaluate(() => ({ svg: !!document.querySelector('#cb-flatview svg path'), figs: [...document.querySelectorAll('#cb-tabbody .cb-fig')].map(f => f.textContent) }));
  ok(fl.svg && fl.figs.some(t => /blank width/.test(t) && /in/.test(t) && /mm/.test(t)), 'the flat pattern of the picked part is drawn, its blank in both units (' + (fl.figs[0] || '') + ')');
  await shot(p, 'tab_1400_flat');

  // exports through the save helper: in a browser, a download
  await tab(p, 'export');
  const dxf = await download(p, () => p.click('button[data-exp="dxf"][data-per="all"]'));
  ok(/\.dxf$/.test(dxf.name) && /SECTION/.test(dxf.data.toString('latin1').slice(0, 200)) && /ENTITIES/.test(dxf.data.toString('latin1')), 'DXF, all on one sheet: downloaded as ' + dxf.name + ' (' + dxf.data.length + ' bytes)');
  const pdf = await download(p, () => p.click('button[data-exp="pdf"][data-per="all"]'));
  ok(/\.pdf$/.test(pdf.name) && pdf.data.slice(0, 5).toString() === '%PDF-', 'PDF at full size: downloaded as ' + pdf.name + ' (' + pdf.data.length + ' bytes)');
  ok(await p.evaluate(() => window.__cbLastSave && window.__cbLastSave.how === 'download'), 'both through cone_save.js, its browser download');
  const fxb = await download(p, () => p.click('#cb-fusion'));
  const pj = JSON.parse(fxb.data.toString());
  const fxMsg = await p.evaluate(() => document.getElementById('cb-fx-msg').textContent);
  ok(/\.cbparts\.json$/.test(fxb.name) && pj.format === 'cone-builder-parts' && pj.parts.length === 13 && pj.parts[0].code, 'Build in Fusion in a browser saves the parts file ' + fxb.name + ' (13 parts with their codes)');
  ok(/Build cone chain/.test(fxMsg) && /Solid > Create/.test(fxMsg), 'with a line saying how to load it in Fusion');

  // Hear this design: the Sound tab's sections, and the Sound tab
  const segs = await p.evaluate(() => { const d = window.ConeBuilderPage.design(); const h = window.ConeSound.segments(d, { byGroup: true }); return { len: h.length, rows: window.ConeSound.soundRows(h.segs, { max: 10 }).rows }; });
  await p.click('#cb-hear'); await settle(p); await p.waitForTimeout(300);
  const snd = await p.evaluate(() => { const g = id => document.getElementById(id); const n = +g('s-nsec').value, L = [], W = []; for (let i = 1; i <= n; i++) { L.push(g('s-L' + i)._b); W.push(g('s-W' + i)._b); }
    return { hash: location.hash, shown: !g('panel-sound').hidden, lay: g('s-lay').value, n, L, W, wrap: !g('s-secs-wrap').hidden, rowShown: !g('s-row' + n).hidden, nextHidden: n < 10 ? g('s-row' + (n + 1)).hidden : true, view: window.ConeBuilderPage.state.view, fx: window.ConeHostBridge.FX.two };
  });
  ok(snd.hash === '#sound' && snd.shown, 'Hear this design opens the Sound tab');
  ok(snd.lay === 'secs' && snd.n === segs.rows.length && snd.wrap && snd.rowShown && snd.nextHidden, 'its layout is "Sections that change size" with ' + snd.n + ' sections shown');
  ok(snd.L.every((v, i) => near(v, segs.rows[i].L_mm, 1e-6)) && snd.W.every((v, i) => near(v, segs.rows[i].d_mm, 1e-6)), 'each section the length and the same-volume diameter of its cone rows (first: ' + snd.L[0].toFixed(1) + ' mm at ' + snd.W[0].toFixed(2) + ' mm)');
  ok(near(snd.L.reduce((a, x) => a + x, 0), segs.len, 1e-6), 'the sections add up to the design\'s centreline, ' + segs.len.toFixed(1) + ' mm');
  ok(snd.fx && snd.fx.segs && snd.fx.segs.length === 6, 'FX.two holds the design\'s six definition rows, as INTEGRATION.md has it');
  ok(snd.view === null, 'leaving the tab let the 3D view (its WebGL context) go');
  await shot(p, 'sound_after_hear');
  await go(p, 'cone');
  await tab(p, 'view3d');
  const back = await p.evaluate(() => ({ msg: document.getElementById('cb-hear-msg').textContent, canvas: !!document.querySelector('#cb-3dhost canvas'), tab: window.ConeBuilderPage.state.tab }));
  ok(/Sent to the Sound tab/.test(back.msg) && back.canvas, 'back on the tab: the note under Hear this design, and the 3D view drawn again' + (back.canvas && /Sent/.test(back.msg) ? '' : ' ' + JSON.stringify(back)));

  // units: the page's buttons, and the tab's Settings
  await p.click('#u-met'); await settle(p); await p.waitForTimeout(150);
  const um = await p.evaluate(() => { const i = document.querySelector('#cb-ptable tbody tr[data-row="0"] input[data-pk="d1"]'); return { u: window.ConeBuilderPage.state.set.units, v: +i.value, alt: i.parentElement.querySelector('.cb-alt').textContent }; });
  ok(um.u === 'mm' && near(um.v, 41.275, 0.001) && /in$/.test(um.alt), 'the page\'s mm button: the tab shows mm first (' + um.v + ' mm, ' + um.alt + ')');
  await tab(p, 'settings');
  await p.selectOption('#cb-tabbody select[data-sel="set.units"]', 'in'); await settle(p); await p.waitForTimeout(150);
  const ui = await p.evaluate(() => ({ U: window.ConeHostBridge.U, pressed: document.getElementById('u-imp').getAttribute('aria-pressed'), u: window.ConeBuilderPage.state.set.units, theme: !!document.querySelector('#cb-tabbody select[data-sel="set.theme"]') }));
  ok(ui.U === 'imp' && ui.pressed === 'true' && ui.u === 'in', 'the tab\'s Settings choice of inches sets the page\'s units');
  ok(!ui.theme, 'and its Settings has no theme of its own (the page\'s is used)');

  // the 2-Stroke tab: Open in Cone Builder
  const nBefore = await p.evaluate(() => window.ConeBuilderPage.state.project.designs.length);
  await go(p, 'two-stroke');
  ok(await p.isVisible('#two-cone-open'), 'the 2-Stroke tab has an Open in Cone Builder button');
  await p.click('#two-cone-open'); await settle(p); await p.waitForTimeout(300);
  const tw = await p.evaluate(() => { const P = window.ConeBuilderPage, d = P.design(), fx = window.ConeHostBridge.FX.two;
    return { hash: location.hash, n: P.state.project.designs.length, name: d.name, from: d.from, parts: d.parts.length, groups: d.groups.length, back: window.ConeSound.fx(d), fx, ed: d.calc && d.calc.ed, ted: window.ConeHostBridge.val('t-ed'), sizes: d.sizes, t: d.t }; });
  const same = tw.fx && tw.back.segs.length === tw.fx.segs.length && tw.back.segs.every((s, i) => s[0] === tw.fx.segs[i][0] && [1, 2, 3].every(k => near(s[k], tw.fx.segs[i][k], 1e-9)));
  ok(tw.hash === '#cone' && tw.n === nBefore + 1 && tw.from === 'two-stroke' && /2-Stroke tab/.test(tw.name), 'Open in Cone Builder opens the tab on the chamber as a pipe of its own (' + tw.name + ', ' + tw.parts + ' parts in ' + tw.groups + ' sections)');
  ok(same, 'the chamber comes back section for section: the design\'s rows equal the 2-Stroke tab\'s to 1e-9 mm (' + (tw.fx ? tw.fx.segs.map(s => s[0]).join(', ') : 'none') + ')');
  ok(tw.sizes === 'inside' && near(tw.t, tw.fx.wall_mm, 1e-12) && tw.ed === tw.ted, 'inside sizes, the 2-Stroke tab\'s wall, and its port timing on the Calculation tab (' + tw.ed + ' deg)');
  await go(p, 'two-stroke'); await p.click('#two-cone-open'); await settle(p); await p.waitForTimeout(200);
  ok(await p.evaluate(() => window.ConeBuilderPage.state.project.designs.length) === nBefore + 1, 'opening it again replaces that pipe (no second copy)');
  await tab(p, 'tpl');
  await p.evaluate(() => { const P = window.ConeBuilderPage; P.api().switchTo(0); }); await p.waitForTimeout(150);
  await tab(p, 'tpl');
  await p.click('#cb-tabbody button[data-act="tplTwo"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => window.ConeBuilderPage.state.project.current === 0 && window.ConeBuilderPage.design().groups.length === window.ConeHostBridge.FX.two.segs.length), 'From the 2-Stroke tab, among the templates, makes the current design the chamber');
  await p.click('#cb-undo'); await p.waitForTimeout(150);
  ok(await rows(p) === 13, 'and Undo brings the design before back');

  // rebuild from a scan
  await tab(p, 'refs');
  const tube = await p.evaluate(() => { const S = window.ConeScan, w = S.writeStlBinary(S.tubeMesh(25.4, 300, 96, 'x'), 'tube'), u = new Uint8Array(w.buffer || w); let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); });
  await p.setInputFiles('#cb-stl', { name: 'tube.stl', mimeType: 'model/stl', buffer: Buffer.from(tube, 'base64') }); await p.waitForTimeout(500);
  ok(await p.evaluate(() => (window.ConeBuilderPage.state.project.refModels || []).length) === 1, 'an STL tube (50.8 mm, 300 mm long) loaded on the Scans tab');
  ok(await p.isVisible('button[data-act="rbPick"]') && await p.isDisabled('button[data-act="rbFit"]'), 'Rebuild from this scan: Pick points along the pipe, and Fit waits for two points');
  await p.click('button[data-act="rbPick"]'); await p.waitForTimeout(100);
  await p.evaluate(() => { const st = window.ConeBuilderPage.state.view.state; [[10, 0, 25.4], [100, 0, 25.4], [200, 0, 25.4], [290, 0, 25.4]].forEach(q => st.extClick({ point: q, kind: 'extra', ref: 0 })); }); await p.waitForTimeout(150);
  ok(/4 points picked/.test(await p.evaluate(() => document.getElementById('cb-rbpts').textContent)), 'four clicks on the scan\'s surface along the pipe are taken as the line (through the view\'s click hook)');
  await p.click('button[data-act="rbFit"]'); await p.waitForTimeout(300);
  const rb = await p.evaluate(() => { const r = window.__cbRebuild; return { n: r.stations.length, kept: r.rows.length, len: r.length, d: r.rows.map(q => q[1]), trs: document.querySelectorAll('#cb-rbtable tbody tr').length, sum: document.getElementById('cb-rbsum').textContent, cell: document.querySelector('#cb-rbtable tbody tr td:nth-child(3)').textContent }; });
  ok(rb.kept === rb.n && rb.n >= 25 && rb.trs === rb.n, 'every slice of the round tube is kept: ' + rb.kept + ' of ' + rb.n + ', one table row each');
  ok(rb.d.every(d => near(d, 50.8, 0.05)) && near(rb.len, 280, 2), 'diameters within 0.05 mm of 50.8 (the 96-sided mesh reads ' + rb.d[0].toFixed(3) + '), ' + rb.len.toFixed(1) + ' mm from the first slice to the last');
  ok(/in/.test(rb.cell) && /mm/.test(rb.cell), 'the table gives each diameter in both units (' + rb.cell + ')');
  await shot(p, 'tab_1400_rebuild', true);
  await p.click('button[data-act="rbUse"]'); await p.waitForTimeout(250);
  const rd = await design(p);
  ok(/Rebuilt from tube/.test(rd.name) && rd.groups.length === rb.kept - 1 && rd.sizes === 'outside' && near(rd.groups.reduce((a, g) => a + g.len, 0), rb.len, 1e-6), 'Use makes the design from the stations (' + rd.groups.length + ' sections, outside sizes, ' + rb.len.toFixed(1) + ' mm)');
  // a square box is not round: every slice refused, each with its reason
  const box = await p.evaluate(() => { const S = window.ConeScan, w = S.writeStlBinary(S.boxMesh([0, -25, -25], [300, 25, 25]), 'box'), u = new Uint8Array(w.buffer || w); let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); });
  await p.evaluate(() => { const ms = window.ConeBuilderPage.state.project.refModels; ms[0].visible = false; });
  await p.setInputFiles('#cb-stl', { name: 'box.stl', mimeType: 'model/stl', buffer: Buffer.from(box, 'base64') }); await p.waitForTimeout(400);
  await p.click('button[data-act="rbPick"]'); await p.waitForTimeout(100);
  await p.evaluate(() => { const st = window.ConeBuilderPage.state.view.state; [[20, 0, 0], [280, 0, 0]].forEach(q => st.extClick({ point: q, kind: 'extra', ref: 1 })); });
  await p.click('button[data-act="rbFit"]'); await p.waitForTimeout(300);
  const bx = await p.evaluate(() => ({ kept: window.__cbRebuild.rows.length, n: window.__cbRebuild.stations.length, why: [...document.querySelectorAll('#cb-rbtable tbody tr.cb-refused td:last-child')].map(td => td.textContent), use: !!document.querySelector('button[data-act="rbUse"]') }));
  ok(bx.kept === 0 && bx.why.length === bx.n && bx.why.every(t => /refused: not round/.test(t)) && !bx.use, 'a square box: all ' + bx.n + ' slices refused, each saying why (' + (bx.why[13] || '').slice(0, 80) + '...), and no Use button (the middle slice of this twelve-triangle box was kept before this round: roundness is now judged on the crossing points too)');

  // the keyboard shortcuts only on the tab
  await tab(p, 'view3d');
  const nm = (await design(p)).name;
  await go(p, 'quick'); await p.click('body', { position: { x: 5, y: 600 } }); await p.keyboard.press('Control+z'); await p.waitForTimeout(150); await go(p, 'cone');
  ok((await design(p)).name === nm, 'Ctrl+Z on another tab leaves the Cone Builder alone');
  await p.click('#cb-info'); await p.keyboard.press('Control+z'); await p.waitForTimeout(200);
  ok((await design(p)).name !== nm && await rows(p) === 13, 'Ctrl+Z on the tab undoes the rebuild');
  ok(p.errs.length === 0, 'no page errors so far' + (p.errs.length ? ': ' + p.errs.join(' | ') : ''));

  // dark theme
  for (let i = 0; i < 3 && await p.evaluate(() => document.documentElement.getAttribute('data-theme')) !== 'dark'; i++) { await p.click('#theme-btn'); await p.waitForTimeout(150); }
  const dk = await p.evaluate(() => { const lum = c => { const m = c.match(/[\d.]+/g).map(Number); return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; }; const pn = getComputedStyle(document.querySelector('#panel-cone .cb-panel')), inp = getComputedStyle(document.querySelector('#cb-ptable input'));
    return { theme: document.documentElement.getAttribute('data-theme'), bg: lum(pn.backgroundColor), ink: lum(pn.color), field: lum(inp.backgroundColor), fieldInk: lum(inp.color), sel: getComputedStyle(document.documentElement).getPropertyValue('--sel').trim() }; });
  ok(dk.theme === 'dark' && dk.bg < 0.15 && dk.ink > 0.7 && dk.field < 0.15 && dk.fieldInk > 0.7 && dk.sel === '#F4C266', 'the page\'s dark theme reaches the tab: dark panels and fields, light text, the dark --sel token');
  await shot(p, 'tab_1400_dark');
  await tab(p, 'flat'); await shot(p, 'tab_1400_dark_flat'); await tab(p, 'view3d');
  for (let i = 0; i < 3 && await p.evaluate(() => document.documentElement.getAttribute('data-theme')) !== 'light'; i++) { await p.click('#theme-btn'); await p.waitForTimeout(150); }
  ok(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--cmp').trim()) === '#3F5DC8', 'and back to light (the light --cmp token)');
  await ctx.close();

  /* ================= in the Fusion panel: the host's saves and the build ================= */
  const fctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  await fctx.addInitScript(() => {
    window.__sent = [];
    window.adsk = { fusionSendData: (a, d) => { let q = {}; try { q = JSON.parse(d || '{}'); } catch (e) { q = d; } window.__sent.push([a, q]);
      const ans = a === 'saveText' || a === 'saveBase64' ? { ok: true, msg: 'Saved ' + q.filename + '.', path: 'C:/exports/' + q.filename, folder: 'C:/exports' } :
        a === 'buildCones' ? { ok: true, msg: 'Built ' + (q.parts || []).length + ' bodies in a new component.' } : a === 'hostInfo' ? { ok: true, where: 'fusion', engines: {} } : { ok: true, msg: a + ' done' };
      return Promise.resolve(JSON.stringify(ans)); } };
  });
  const f = await open(fctx, 'cone');
  const sent = a => f.evaluate(a => window.__sent.filter(x => x[0] === a).map(x => x[1]), a);
  ok(await f.evaluate(() => window.ConeHostBridge.FUSION && typeof window.cbHostCall === 'function'), 'in the Fusion panel the tab saves through the page\'s saveCall');
  await tab(f, 'export');
  await f.click('button[data-exp="dxf"][data-per="all"]'); await f.waitForTimeout(400);
  const st1 = (await sent('saveText')).pop();
  ok(st1 && /\.dxf$/.test(st1.filename) && /SECTION/.test(st1.text) && st1.remember === 'cone-builder' && st1.open_folder === false, 'DXF: the add-in\'s saveText gets the file, the folder key cone-builder and open_folder');
  await f.click('button[data-exp="pdf"][data-per="all"]'); await f.waitForTimeout(500);
  const sb = (await sent('saveBase64')).pop();
  ok(sb && /\.pdf$/.test(sb.filename) && Buffer.from(sb.b64, 'base64').slice(0, 5).toString() === '%PDF-' && sb.remember === 'cone-builder', 'PDF: the add-in\'s binary save (saveBase64) gets the bytes, ' + (sb ? Buffer.from(sb.b64, 'base64').length : 0) + ' of them');
  ok(/Saved .*\.pdf/.test(await f.evaluate(() => document.getElementById('cb-status').textContent)), 'and the add-in\'s answer is shown');
  ok(await f.evaluate(() => document.getElementById('cb-fusion').textContent) === 'Build in Fusion', 'the button reads Build in Fusion');
  await f.click('#cb-fusion'); await f.waitForTimeout(500);
  const bc = (await sent('buildCones')).pop();
  const fm = await f.evaluate(() => document.getElementById('cb-fx-msg').textContent);
  ok(bc && bc.format === 'cone-builder-parts' && bc.parts.length === 12 && bc.parts.every(q => q.code && q.start && q.end), 'Build in Fusion sends the parts JSON (12 parts, each with its code and faces) to the add-in\'s buildCones');
  ok(/Built 12 bodies/.test(fm), 'and shows the add-in\'s answer (' + fm + ')');
  ok(f.errs.length === 0, 'no page errors in the Fusion panel' + (f.errs.length ? ': ' + f.errs.join(' | ') : ''));
  await fctx.close();

  /* ================= 400 px ================= */
  for (const theme of ['light', 'dark']) {
    const nctx = await b.newContext({ viewport: { width: 400, height: 860 }, hasTouch: true, colorScheme: theme });
    const n = await open(nctx, 'cone');
    const bad = [];
    for (const t of ['view3d', 'flat', 'side', 'chart', 'calc', 'tpl', 'export', 'doc', 'refs', 'paths', 'bends', 'settings']) {
      await n.evaluate(t => document.querySelector('#cb-tabs button[data-tab="' + t + '"]').click(), t); await n.waitForTimeout(120);
      const s = await scroll(n); if (s.sw > s.w) bad.push(t + ' ' + s.sw);
    }
    ok(bad.length === 0, '400 px, ' + theme + ': no sideways scroll of the page on any of the 12 inner tabs' + (bad.length ? ' (' + bad.join(', ') + ')' : ''));
    await n.evaluate(() => document.querySelector('#cb-tabs button[data-tab="view3d"]').click()); await n.waitForTimeout(150);
    const small = await n.evaluate(() => [...document.querySelectorAll('#panel-cone .cb-btn, #panel-cone .cb-tab, #panel-cone select, #panel-cone input:not([type=checkbox]):not([type=radio]):not([type=file])')]
      .filter(e => e.getClientRects().length && !e.closest('[hidden]')).filter(e => e.getBoundingClientRect().height < 39.5).map(e => (e.id || e.dataset.tab || e.textContent || e.tagName).slice(0, 20)));
    ok(small.length === 0, '400 px, ' + theme + ': every button, field and inner tab of the Cone Builder is at least 40 px tall' + (small.length ? ' (' + small.slice(0, 8).join(', ') + ')' : ''));
    await shot(n, 'tab_400_' + theme);
    await n.evaluate(() => document.querySelector('#cb-tabs button[data-tab="flat"]').click()); await n.waitForTimeout(150);
    await shot(n, 'tab_400_' + theme + '_flat', true);
    ok(n.errs.length === 0, '400 px, ' + theme + ': no page errors' + (n.errs.length ? ': ' + n.errs.join(' | ') : ''));
    await nctx.close();
  }

  await b.close();
  console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL ' + (e && e.stack || e)); process.exit(1); });
