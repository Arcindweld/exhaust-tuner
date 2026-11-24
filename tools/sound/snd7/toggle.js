// toggle.js (sound round seven, items 4 and 6) - one Sound tab setting switched on the default V8 (4-Stroke tab default,
// all cylinders: Headers tab unequal lengths, its line and generic muffler), the orders' total and A-weighted level at the
// page's listener sum (spl24, 1 m reference) for each value, at a no-load hold and full throttle.
//   node tools/sound/snd7/toggle.js KEY v1,v2[,...] [rpm,rpm] [wot|none]      e.g. cat off,auto 3750,4000 none,wot ; valve closed,open 2500,4500 wot
const { chromium } = require('playwright'), path = require('path');
const LINE = process.env.LINE ? JSON.parse(process.env.LINE) : null;   // LINE (env): a line object over WAM_UI.line's (e.g. a muffler: {"mufKind":"chamber","mufDims":{...}})
const KEY = process.argv[2], VALS = process.argv[3].split(','), RPMS = (process.argv[4] || '2500,4500').split(',').map(Number), LOADS = (process.argv[5] || 'wot').split(',');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#four-stroke'); await pg.waitForTimeout(1200); await pg.click('#u-met');
  await pg.evaluate(() => { location.hash = 'headers'; }); await pg.waitForTimeout(400); await pg.selectOption('#h-lenmode', 'unequal'); await pg.waitForTimeout(400);
  await pg.evaluate(() => { location.hash = 'four-stroke'; }); await pg.waitForTimeout(300); await pg.selectOption('select.wamline[data-k="on"]', '1'); await pg.waitForTimeout(200);
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(400);
  const out = [];
  for (const load of LOADS) for (const v of VALS) { const t0 = Date.now();
    const R = await pg.evaluate(([K, v, rpms, load, LINE]) => new Promise(res => { const X = window.__wsnd; X.SND_Q[K] = v; X.WSND.sets = []; const sys = LINE ? Object.assign({}, X.state().WAM_UI.line, { on: true }, LINE) : null;
      const aw = f => { const f2 = f * f, n = 12194 ** 2 * f2 * f2, d = (f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2); return 20 * Math.log10(n / d) + 2; };
      X.wsndJob([{ key: 'c', label: 'c', parts: sys ? { sys, whole: true } : { whole: true } }], sets => res(sets[0].runs.map(r => ({ rpm: r.rpm, err: r.err || null, what: sets[0].what,
        L: +(10 * Math.log10(r.spl24.reduce((a, L) => a + Math.pow(10, L / 10), 0))).toFixed(1), LA: +(10 * Math.log10(r.spl24.reduce((a, L, i) => a + Math.pow(10, (L + aw((i + 1) / 2 * r.rpm / 60)) / 10), 0))).toFixed(1), kW: r.tq ? +(r.tq * r.rpm * Math.PI / 30 / 1000).toFixed(1) : null }))), { rpms, load }); }), [KEY, v, RPMS, load, LINE]);
    out.push({ load, [KEY]: v, runs: R }); console.error(load, v, ((Date.now() - t0) / 1000).toFixed(0) + ' s', JSON.stringify(R.map(r => [r.rpm, r.L, r.LA, r.kW, r.err]))); }
  console.error('what: ' + (out[out.length - 1].runs[0] || {}).what);
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
