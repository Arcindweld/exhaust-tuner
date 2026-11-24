// Usability round three (docs/USABILITY_ROUND3_2026-11-24.md, from docs/USABILITY_AUDIT_3_2026-11-24.md sections 3 and 5).
// One page per part. No part runs the wave model except "fix" (the street test, about 30 to 60 s on a slow 2-core PC).
// Run from web/: node tests/ux5_ui.js index.html   (add a part name to run one part: node tests/ux5_ui.js index.html conv)
const { chromium } = require('playwright');
const { reads, settle } = require('./settle');
const path = require('path');
const FILE = path.resolve(process.argv[2] || 'index.html'), ONLY = process.argv[3] || '';
(async () => {
  const t0 = Date.now();
  const b = await chromium.launch(); let fails = 0;
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (hash, w) => {
    const pg = await (await b.newContext({ viewport: { width: w || 1280, height: 900 } })).newPage(); reads(pg); pg.errs = [];
    pg.on('pageerror', e => pg.errs.push(e.message));
    await pg.goto('file://' + FILE + (hash ? '#' + hash : '')); await settle(pg); return pg; };
  const pick = (pg, s) => pg.evaluate(s => { const P = window.__presets, i = P.VEH.findIndex(x => x.name.includes(s)); if (i < 0) throw new Error('no preset ' + s);
    const v = P.VEH[i], cls = document.getElementById('v-class'); cls.value = ['bike', 'bikec', 'mx', 'bike2t'].includes(v.g) ? 'bike' : 'car'; cls.dispatchEvent(new Event('change', { bubbles: true }));
    const pk = document.getElementById('v-pick'); pk.value = String(i); pk.dispatchEvent(new Event('change', { bubbles: true })); }, s).then(() => settle(pg));
  const set = (pg, id, v) => pg.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, [id, v]).then(() => settle(pg));
  const text = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : ''; }, sel);
  const go = (pg, h) => pg.evaluate(h => { location.hash = h; }, h).then(() => settle(pg));
  const part = n => !ONLY || ONLY === n;
  const done = async pg => { ok(pg.errs.length === 0, 'no page errors' + (pg.errs.length ? ': ' + pg.errs.join(' | ') : '')); await pg.close(); };

  // 1. (audit change 8) a converter-equipped street car: the sheet never prints a converter position it cannot know, and
  //    the crossover goes after the converters
  if (part('conv')) {
    const pg = await open('quick');
    await pick(pg, 'Camaro SS (LT1)');
    const rows = await pg.$$eval('ol.sheet > li', ls => ls.map(l => ({ name: l.dataset.part, at: l.dataset.at, t: l.innerText })));
    const ci = rows.findIndex(o => /^Catalytic converters/.test(o.name)), xi = rows.findIndex(o => /^(H-pipe|X-pipe)/.test(o.name));
    const c = rows[ci] || { t: '' }, x = rows[xi] || { t: '' };
    ok(ci >= 0 && /at the factory position: measure it before you cut/.test(c.t) && !/starts/.test(c.t) && c.at === '', 'the converters are "at the factory position: measure it before you cut", with no distance (' + c.t.slice(0, 90).replace(/\n/g, ' ') + '…)');
    ok(/within 3 in \(76 mm\) of the factory one/.test(c.t), 'and the same line keeps the 3 in (76 mm) replacement rule');
    ok(xi > ci && /right after the converter outlets/.test(x.t) && !/starts/.test(x.t), 'the crossover is listed after the converters and placed relative to them (' + x.t.slice(0, 120).replace(/\n/g, ' ') + '…)');
    const all = await text(pg, '#q-details');
    ok(!/67 15\/16/.test(all) && !/converters go in this run/.test(all), 'no made-up converter distance anywhere on the build sheet');
    const st = await pg.$$eval('ol.steps > li', ls => ls.map(l => l.textContent));
    const sm = st.findIndex(t => /Measure where the factory converters sit/.test(t)), sx = st.findIndex(t => /right after the converter outlets/.test(t));
    ok(sm >= 0 && sx > sm, 'the build order measures the factory converters first, then sets the crossover after them');
    const copy = await pg.evaluate(() => { const r = window.__quick, p = r.quickParams(); return r.sheetText(r.quickSheet(p, r.calcQuick(p))); });
    ok(/at the factory position/.test(copy) && /right after the converter outlets/.test(copy) && !/67 15\/16/.test(copy), 'the copied build sheet says the same');
    // the pre-1975 car keeps its crossover distance (no converters to measure)
    await pick(pg, 'Camaro SS 350');
    const r2 = await pg.$$eval('ol.sheet > li', ls => ls.map(l => ({ name: l.dataset.part, t: l.innerText })));
    const x2 = r2.find(o => /^(H-pipe|X-pipe)/.test(o.name)) || { t: '' };
    ok(!r2.some(o => /^Catalytic/.test(o.name)) && /starts .* from the head flange/.test(x2.t), 'a 1967 car has no converter row and keeps the crossover distance');
    await done(pg);
  }

  // 2. (audit change 9) "None, test pipe" on a street car that came with converters is caught at the top of the legal check
  if (part('testpipe')) {
    const pg = await open('quick');
    await pick(pg, 'Camaro SS (LT1)');
    await go(pg, 'cats');
    ok(!(await pg.$('[data-emis="testpipe"]')), 'with a converter type picked there is no test-pipe flag');
    await set(pg, 'c-type', 'none');
    const r = await pg.evaluate(() => { const f = document.querySelector('[data-emis="testpipe"]'), l = document.querySelector('[data-emis="line"]');
      const prev = f && f.previousElementSibling, first = !!f && (!prev || /^(SUMMARY|H2|H3|H4)$/.test(prev.tagName));
      return { t: f ? f.innerText : '', first, prev: prev ? prev.tagName + ' ' + prev.className : '', before: !!(f && l && (f.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING)), cls: f ? f.className : '' }; });
    ok(/tampering under federal law/.test(r.t) && /Information, not legal advice/.test(r.t) && /EPA tampering policy 2020/.test(r.t) && /bad/.test(r.cls), 'the legal check flags it plainly, with its source (' + r.t.slice(0, 80) + '…)');
    ok(r.first && r.before, 'and it is the first thing in the legal check, above the zone answer (' + (r.prev || 'first child') + ')');
    ok(/built from new purely for competition/.test(r.t) && !/off-road|race and show builds are outside/i.test(r.t), 'the only exemption named is the one already on the Cats tab');
    const cmp = await text(pg, '#c-details');
    ok(/not as a build choice/.test(cmp) && /No converter \(test pipe\) \(for comparison only/.test(cmp), 'the Cats tab says the setting is for comparison, not a build choice');
    await go(pg, 'quick');
    const trav = await pg.evaluate(() => { const e = document.querySelector('[data-emis="trav-testpipe"]'); return e ? e.innerText : ''; });
    ok(/tampering under federal law/.test(trav), 'the Quick traveller\'s emissions job sheet says it too, so the job sheet never shows it as a normal street build');
    await pick(pg, 'Camaro SS 350');
    await go(pg, 'cats');
    ok(!(await pg.$('[data-emis="testpipe"]')), 'a 1967 car built without converters gets no tampering flag for "None"');
    await done(pg);
  }

  console.log((fails ? 'FAILED ' + fails : 'ALL PASS') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  await b.close(); process.exit(fails ? 1 : 0);
})();
