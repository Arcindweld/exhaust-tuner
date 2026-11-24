// cat.js (sound round seven, item 4) - the catalytic converter in the sound path: the default V8 (4-Stroke tab default,
// all cylinders: Headers tab unequal lengths; its line), the Cats tab's default converter in each line against none
// (SND_Q.cat 'auto' / 'off'), at a no-load hold (the stationary test's 3,750 RPM), and full throttle 2,500 and 4,000 RPM:
// the orders' total and A-weighted level at 1 m (spl24, the page's listener sum) and the stationary panel's level.
//   node tools/sound/snd7/cat.js [ctype]      (ctype: a Cats tab type, default the tab's own)
const { chromium } = require('playwright'), path = require('path');
const CT = process.argv[2] || null;
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#four-stroke'); await pg.waitForTimeout(1200); await pg.click('#u-met');
  await pg.evaluate(() => { location.hash = 'headers'; }); await pg.waitForTimeout(400); await pg.selectOption('#h-lenmode', 'unequal'); await pg.waitForTimeout(400);
  if (CT) await pg.evaluate(ct => { const e = document.getElementById('c-type'); e.value = ct; e.dispatchEvent(new Event('change', { bubbles: true })); }, CT);
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(400);
  const out = {};
  for (const m of ['off', 'auto']) for (const [k, rpms, load] of [['noload', [3750], 'none'], ['wot', [2500, 4000], 'wot']]) {
    const R = await pg.evaluate(([m, rpms, load]) => new Promise(res => { const X = window.__wsnd; X.SND_Q.cat = m; X.WSND.sets = [];
      const aw = f => { const f2 = f * f, n = 12194 ** 2 * f2 * f2, d = (f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2); return 20 * Math.log10(n / d) + 2; };
      X.wsndJob([{ key: 'c', label: 'c', parts: { whole: true } }], sets => res(sets[0].runs.map(r => ({ rpm: r.rpm, err: r.err || null, what: sets[0].what,
        L: +(10 * Math.log10(r.spl24.reduce((a, L) => a + Math.pow(10, L / 10), 0))).toFixed(1), LA: +(10 * Math.log10(r.spl24.reduce((a, L, i) => a + Math.pow(10, (L + aw((i + 1) / 2 * r.rpm / 60)) / 10), 0))).toFixed(1),
        legal: (() => { try { const v = X.legalSpl ? X.legalSpl(r) : null; return v; } catch (e) { return null; } })() }))), { rpms, load }); }), [m, rpms, load]);
    out[m + '_' + k] = R; console.error(m, k, JSON.stringify(R.map(r => [r.rpm, r.L, r.LA, r.err]))); }
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
