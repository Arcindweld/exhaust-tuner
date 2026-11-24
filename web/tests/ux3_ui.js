// Usability round two (docs/USABILITY_ROUND2_2026-11-24.md, from docs/USABILITY_AUDIT_2_2026-11-24.md).
// One page per part; the street test part runs the wave model once (about 30 to 60 s on a slow 2-core PC).
// Run from web/: node tests/ux3_ui.js index.html   (add a part name to run one part: node tests/ux3_ui.js index.html street)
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
  const part = n => !ONLY || ONLY === n;

  // 1. the street build's dead end: Quick shows the street test for the build it proposes
  if (part('street')) {
    const pg = await open('quick');
    await pick(pg, 'Camaro SS 350');
    let v = await pg.evaluate(() => { const e = document.getElementById('q-legal'); return e && e.dataset.verdict; });
    ok(v === 'unchecked', 'street build: the Quick tab says the street test is not checked yet (' + v + ')');
    ok(/Not checked/.test(await text(pg, '#q-key')), 'a "Street test: Not checked" tile is among the key figures');
    const real = await text(pg, '#q-legal-real');
    ok(/88 dB\(A\)|88, most 78 to 94/.test(real) && /78/.test(real) && /94/.test(real) && /RDW/.test(real) && /measured/.test(real), 'what real V8 cars read (88 dB(A), 78 to 94) with its source and confidence word');
    ok(/model currently reads high for stock-type systems/.test(real), 'the caption says the model reads high for stock-type systems');
    ok(await pg.isVisible('#q-legal-run'), 'one button runs the check');
    await pg.click('#q-legal-run');
    await pg.waitForFunction(() => !window.__legal.LEGAL.busy, null, { timeout: 400000 }); await settle(pg);
    const r = await pg.evaluate(() => { const L = window.__legal, R = L.LEGAL.res, C = L.ctx(); const lv = L.level(L.spl(R.run), R.run.rpm, C.h); return { la: Math.round(lv.la), word: L.verdict(lv.la, 95, L.LEGAL.unc).word, v: document.getElementById('q-legal').dataset.verdict, tile: document.getElementById('q-key').innerText, hash: location.hash }; });
    ok(r.v === r.word && new RegExp(r.la + ' dB\\(A\\)').test(r.tile), 'after the run Quick shows the Sound tab\'s own verdict and level (' + r.v + ', ' + r.la + ' dB(A))');
    ok(r.hash === '#quick', 'the check runs without leaving the Quick tab');
    if (r.v !== 'well under') {
      const fx = await pg.$$eval('#q-legal-fix > li', ls => ls.map(l => l.textContent));
      ok(fx.length >= 4 && /resonator/.test(fx[0]) && /converter/.test(fx[1]), 'a "to bring it down" list, biggest measured effect first (' + fx.length + ' items)');
      ok(await pg.isVisible('button[data-qloud]'), 'the muffler step applies with one tap');
      await pg.click('button[data-optcard="Factory converter"]'); await settle(pg);
      const o = await pg.evaluate(() => ({ hash: location.hash, cards: [...document.querySelectorAll('#o-list .ocard h4')].map(h => h.textContent) }));
      ok(o.hash === '#options' && o.cards.includes('Factory converter') && o.cards.length <= 3, 'a fix opens the Options card that holds its measured figure (' + o.cards.join(', ') + ')');
      await pg.evaluate(() => { location.hash = 'quick'; }); await settle(pg);
      const before = await pg.evaluate(() => document.getElementById('q-loud').value);
      await pg.click('button[data-qloud]'); await settle(pg);
      const after = await pg.evaluate(() => ({ loud: document.getElementById('q-loud').value, v: document.getElementById('q-legal').dataset.verdict, t: document.getElementById('q-legal').innerText }));
      ok(+after.loud === +before - 1 && after.v === 'unchecked' && /earlier version/.test(after.t), 'applying a fix changes the build and the old result is not shown as this build\'s (' + before + ' → ' + after.loud + ')');
    }
    ok(pg.errs.length === 0, 'no page errors' + (pg.errs.length ? ': ' + pg.errs.join(' | ') : ''));
    await pg.close();
  }

  await b.close();
  console.log((fails ? fails + ' FAILED' : 'ALL PASS') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s'); process.exit(fails ? 1 : 0);
})();
