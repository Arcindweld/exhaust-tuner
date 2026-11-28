// street17.js (round seventeen, the source question): tools/sound/r16/street16.js unchanged but for SRC (SND_L.src set on each page before
// the panel runs: 'volume' reads the tip's volume flow rho0 u A, Jones and Brown; 'mass' the default).
// street16.js (round sixteen, wrap-up): the figures the valve fix moves, on one page (PAGE, default web/index.html): the street check
// (the Sound tab's legal panel, legalRun) for the page's default V8 and the 1967-69 Camaro SS 350, and for the 2021-24 Aprilia RS 660
// at How loud "Stock quiet", "Moderate" and "Race" (its type-approval figure against its plate); the panel's headline figures as
// shown (the first dB(A) figures of #legal-sound). Run before and after: node tools/sound/r16/street16.js OUT.json
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const PAGE_REL = process.env.PAGE || path.join('web', 'index.html'), PAGE = path.isAbsolute(PAGE_REL) ? PAGE_REL : path.join(ROOT, PAGE_REL);
(async () => {
  const b = await chromium.launch(); const out = { page: process.env.PAGE ? 'the page before the round' : 'web/index.html', cases: [] };
  const one = async (label, setup) => { const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error:', e.message));
    await pg.goto('file://' + PAGE + '#quick'); await pg.waitForTimeout(2500);
    if (process.env.SRC) await pg.evaluate(v => { window.__wsnd.SND_L.src = v; }, process.env.SRC);   // (round seventeen) the tip's source: 'volume' or 'mass'
    const chg = async (id, v) => pg.evaluate(async ([id, v]) => { const e = document.getElementById(id); if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.value === v || new RegExp(v).test(o.textContent)); e.value = o.value; } else e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); await new Promise(r => setTimeout(r, 700)); }, [id, v]);
    await setup(chg); await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(1200);
    const t0 = Date.now(); await pg.evaluate(() => window.__legal.run()); await pg.waitForFunction(() => !window.__legal.LEGAL.busy, null, { timeout: 1800000 }); await pg.waitForTimeout(800);
    const t = await pg.evaluate(() => (document.getElementById('legal-sound') || {}).innerText || '');
    const figs = (t.match(/\d+(\.\d)? dB\(A\)/g) || []).slice(0, 6);
    out.cases.push({ label, secs: Math.round((Date.now() - t0) / 1000), figures: figs, text: t.replace(/\s+/g, ' ').slice(0, 700) }); console.log(label, figs.join(' | '));
    await pg.context().close(); };
  await one('default V8 (the page as opened)', async () => {});
  await one('1967-69 Camaro SS 350', async chg => { await chg('v-mode', 'veh'); await chg('v-class', 'car'); await chg('v-make', 'Chevrolet'); await chg('v-pick', 'Camaro SS 350'); });
  for (const [v, nm] of [['1', 'Stock quiet'], ['3', 'Moderate'], ['5', 'Race']])
    await one('2021-24 Aprilia RS 660, ' + nm, async chg => { await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', 'Aprilia'); await chg('v-pick', '2021–24 Aprilia RS 660'); await chg('q-loud', v); });
  fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1)); await b.close(); })();
