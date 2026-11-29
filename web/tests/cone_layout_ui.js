// Cone Builder round two, the two layout points from round one's review: the Definition table's Slope note was cut
// at the table's right edge, and the inner tab strip scrolled so its first label showed cut off. At 1400 px and
// 400 px, light and dark: no sideways page scroll; every tab label whole inside the strip (which wraps, never
// scrolls), also after the last tab is opened; at 1400 px the section table fits its panel with every note and value
// whole; at 400 px it may scroll inside its frame, but nothing spills out of its own cell, and scrolled to its end the
// Slope note shows whole. Screenshots go to the folder in the first argument when given.
//   node web/tests/cone_layout_ui.js [shots-folder]
const path = require('path');
const { chromium } = require('playwright');
const PAGE = 'file://' + path.join(__dirname, '..', 'cone', 'cone_builder.html');
const SHOTS = process.argv[2] && !/index\.html$/.test(process.argv[2]) ? process.argv[2] : null;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

const measure = () => {
  const R = el => el.getBoundingClientRect();
  const strip = document.querySelector('#cb-tabs'), sr = R(strip);
  const tabs = [...strip.querySelectorAll('.cb-tab')];
  const cutTabs = tabs.filter(t => { const r = R(t); return r.left < sr.left - 0.5 || r.right > sr.right + 0.5 || t.scrollWidth > t.clientWidth + 1; }).map(t => t.textContent);
  const tw = document.querySelector('.cb-gtable').closest('.cb-tw'), wr = R(tw);
  const cells = [...tw.querySelectorAll('td')];
  const spill = cells.filter(td => td.scrollWidth > td.clientWidth + 1).length;
  const notes = [...tw.querySelectorAll('.cb-alt')];
  const noteOut = notes.filter(n => { const r = R(n), c = R(n.closest('td')); return r.right > c.right + 0.5 || r.left < c.left - 0.5; }).length;
  const slope = notes.filter(n => /included/.test(n.textContent));
  const slopeCut = slope.filter(n => R(n).right > wr.right - 1 + 0.5).length;
  const inputs = [...tw.querySelectorAll('input')];
  const valueCut = inputs.filter(i => i.scrollWidth > i.clientWidth + 1).map(i => i.value);
  return { page: [document.documentElement.scrollWidth, innerWidth], tabs: tabs.length, cutTabs, wraps: strip.scrollWidth <= strip.clientWidth + 1,
    lines: new Set(tabs.map(t => Math.round(R(t).top))).size, fits: tw.scrollWidth <= tw.clientWidth + 1, tw: [tw.scrollWidth, tw.clientWidth],
    spill, noteOut, notes: notes.length, slope: slope.length, slopeCut, valueCut };
};

(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[1400, 1000], [400, 860]]) for (const theme of ['light', 'dark']) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(PAGE); await p.waitForTimeout(500);
    await p.selectOption('#cb-theme', theme); await p.waitForTimeout(200);
    const tag = w + ' px ' + theme;
    let m = await p.evaluate(measure);
    ok(errs.length === 0 && m.page[0] <= m.page[1], tag + ': no page errors, no sideways page scroll (' + m.page.join(' of ') + ' px)');
    ok(m.tabs === 12 && m.cutTabs.length === 0 && m.wraps, tag + ': all ' + m.tabs + ' tab labels whole inside the strip, which wraps onto ' + m.lines + ' line' + (m.lines > 1 ? 's' : '') + (m.cutTabs.length ? ' (cut: ' + m.cutTabs.join(', ') + ')' : ''));
    if (w === 1400) {
      ok(m.fits && m.slope === 6 && m.slopeCut === 0 && m.valueCut.length === 0,
        tag + ': the section table fits its panel (' + m.tw.join(' of ') + ' px), all 6 Slope notes whole, every value whole in its box' + (m.valueCut.length ? ' (cut: ' + m.valueCut.join(', ') + ')' : ''));
    } else {
      await p.evaluate(() => { const tw = document.querySelector('.cb-gtable').closest('.cb-tw'); tw.scrollLeft = tw.scrollWidth; });
      await p.waitForTimeout(100);
      const m2 = await p.evaluate(measure);
      ok(m2.slope === 6 && m2.slopeCut === 0, tag + ': the section table scrolls in its frame (' + m.tw.join(' of ') + ' px); scrolled to its end, all 6 Slope notes show whole');
      if (SHOTS) { const el = await p.$('.cb-gtable'); await el.scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(SHOTS, 'layout_' + w + '_' + theme + '_table_end.png') }); }
      await p.evaluate(() => { const tw = document.querySelector('.cb-gtable').closest('.cb-tw'); tw.scrollLeft = 0; });
    }
    ok(m.spill === 0 && m.noteOut === 0, tag + ': nothing spills out of its own cell (' + m.notes + ' unit notes checked)');
    if (SHOTS) {
      await p.evaluate(() => scrollTo(0, 0));
      await p.screenshot({ path: path.join(SHOTS, 'layout_' + w + '_' + theme + '_top.png') });
      const el = await p.$('.cb-gtable'); await el.scrollIntoViewIfNeeded();
      await p.screenshot({ path: path.join(SHOTS, 'layout_' + w + '_' + theme + '_table.png') });
    }
    // the last tab opened: the first label is still whole (it used to scroll out of view, cut)
    await p.click('[data-tab="settings"]'); await p.waitForTimeout(250);
    m = await p.evaluate(measure);
    const first = await p.evaluate(() => { const t = document.querySelector('#cb-tabs .cb-tab'), s = document.querySelector('#cb-tabs'); return t.getBoundingClientRect().left >= s.getBoundingClientRect().left - 0.5 && t.textContent; });
    ok(m.cutTabs.length === 0 && first === '3D view', tag + ': with the last tab (Settings) open, the first label "' + first + '" and every other is still whole');
    if (SHOTS) { const el = await p.$('#cb-tabs'); await el.scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(SHOTS, 'layout_' + w + '_' + theme + '_tabs_settings.png') }); }
    await p.close();
  }
  await b.close();
  console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
