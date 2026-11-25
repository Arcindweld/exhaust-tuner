// valve9.js (sound round nine, item 2) - the valve swing on the default V8 (as tools/sound/snd8/stock8.js: 4-Stroke tab
// default, all cylinders, Headers unequal lengths, each bank to its own tip, 3 in (76.2 mm) line + converter), full throttle
// at 2,500 and 4,500 RPM, for the generic two-chamber can and the three-pass 9 x 7 x 30 in (229 x 178 x 762 mm): no bypass,
// open, closed. The panel's test-point level (0.5 m at 45 deg, two-ray ground) and the Sound tab's 25 ft (7.6 m) level.
// Env: SYS (gen,tp), MODES (comma list of none / open / closed:LEAK:LEFF, e.g. closed:0.10:0 for round seven's form),
// RPMS, LOAD (wot), TAG.
//   node tools/sound/snd9/valve9.js
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const IN = 25.4, ov = (w, h) => Math.sqrt(4 * w * h / Math.PI);
const SYS = { gen: ['3 in + converter + generic two-chamber can', { muf: 1, mufKind: 'chamber', mufDims: { D: 179, L: 330, la: 0, lb: 0, rev: false, type: 'chambered', says: 'two chambers' } }],
  tp: ['3 in + converter + three-pass 9 x 7 x 30 in', { muf: 1, mufKind: 'chamber', mufDims: { D: ov(9 * IN, 7 * IN), L: 30 * IN, la: 0, lb: 0, rev: true, w: 9 * IN, h: 7 * IN, type: 'turbo' } }] };
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', process.env.PAGE || 'index.html') + '#four-stroke'); await pg.waitForTimeout(1200); await pg.click('#u-met');
  await pg.evaluate(() => { location.hash = 'headers'; }); await pg.waitForTimeout(400); await pg.selectOption('#h-lenmode', 'unequal'); await pg.waitForTimeout(400);
  await pg.evaluate(() => { location.hash = 'four-stroke'; }); await pg.waitForTimeout(300); await pg.selectOption('select.wamline[data-k="on"]', '1'); await pg.waitForTimeout(200);
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(400);
  const out = [], rpms = (process.env.RPMS || '2500,4500').split(',').map(Number), load = process.env.LOAD || 'wot';
  for (const sk of (process.env.SYS || 'gen,tp').split(',')) for (const md of (process.env.MODES || 'none,open,closed').split(',')) {
    const [mode, lk, lf] = md.split(':'), t0 = Date.now();
    const R = await pg.evaluate(([LINE, load, rpms, mode, lk, lf]) => new Promise(res => { const X = window.__wsnd, Lg = window.__legal; X.SND_Q.cat = 'auto'; X.SND_Q.valve = mode;
      X.SND_Q.vleak = lk ? +lk : null; X.SND_Q.vleff = lf != null && lf !== '' ? +lf : null; X.WSND.sets = [];
      const parts = { sys: Object.assign({}, X.state().WAM_UI.line, { on: true, muf: 0, mufKind: 'volume', fix: 'none' }, LINE), whole: true };
      X.wsndJob([{ key: 's', label: 's', parts }], sets => { const C = Lg.ctx();
        res(sets[0].runs.map(r => r.err ? { rpm: r.rpm, err: r.err } : { rpm: r.rpm, la: +Lg.level(Lg.spl(r), r.rpm, C.h).la.toFixed(1), la25: X.wsndLA ? +X.wsndLA(r, 25).toFixed(1) : null, o4: +r.spl24[7].toFixed(1), what: sets[0].what })); }, { rpms, load }); }), [SYS[sk][1], load, rpms, mode, lk || null, lf]);
    const row = { sys: SYS[sk][0], mode: md, runs: R, secs: +((Date.now() - t0) / 1000).toFixed(0) }; out.push(row); console.error(JSON.stringify(Object.assign({}, row, { runs: R.map(r => [r.rpm, r.la, r.la25, r.err || '']) }))); }
  fs.writeFileSync(path.join(__dirname, 'results', 'valve9' + (process.env.TAG || '') + '.json'), JSON.stringify(out, null, 1)); await b.close(); })();
