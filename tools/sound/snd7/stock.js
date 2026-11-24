// stock.js (sound round seven, item 4 with the coordinator's absolute-level check) - the stationary-test level (the
// panel's legalSpl / legalLevel: 0.5 m, 45 deg at one outlet, two-ray ground) of the default V8 (4-Stroke tab default,
// all cylinders: Headers tab unequal lengths) at 3,750 RPM no load for a ladder of systems, each bank to its own tip:
// open collectors (also at full throttle), the default line, + the converter, + a generic chambered muffler, + a
// Helmholtz resonator (a stock-like system). validation/absolute-levels: stock-like 81-94 dB(A), median 86 (estimate).
//   node tools/sound/snd7/stock.js
const { chromium } = require('playwright'), path = require('path');
const MUF = { muf: 1, mufKind: 'chamber', mufDims: { D: 179, L: 330, la: 0, lb: 0, rev: false, type: 'chambered', says: 'two chambers' } };
const CASES = [['open headers, no load', null, 'none', 'auto'], ['open headers, full throttle', null, 'wot', 'auto'],
  ['3 in line, no converter', {}, 'none', 'off'], ['3 in line + converter', {}, 'none', 'auto'], ['+ chambered muffler, no converter', MUF, 'none', 'off'],
  ['+ converter + chambered muffler', MUF, 'none', 'auto'], ['+ converter + muffler + Helmholtz resonator (2 L)', Object.assign({}, MUF, { fix: 'helm', x: 900, hV: 2, hL: 100, hd: 40 }), 'none', 'auto']];
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', process.env.PAGE || 'index.html') + '#four-stroke'); await pg.waitForTimeout(1200); await pg.click('#u-met');
  await pg.evaluate(() => { location.hash = 'headers'; }); await pg.waitForTimeout(400); await pg.selectOption('#h-lenmode', 'unequal'); await pg.waitForTimeout(400);
  await pg.evaluate(() => { location.hash = 'four-stroke'; }); await pg.waitForTimeout(300); await pg.selectOption('select.wamline[data-k="on"]', '1'); await pg.waitForTimeout(200);
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(400);
  const out = [];
  for (const [name, LINE, load, cat] of CASES) { const t0 = Date.now();
    const R = await pg.evaluate(([LINE, load, cat]) => new Promise(res => { const X = window.__wsnd, Lg = window.__legal; X.SND_Q.cat = cat; X.WSND.sets = [];
      const parts = LINE ? { sys: Object.assign({}, X.state().WAM_UI.line, { on: true, muf: 0, mufKind: 'volume', fix: 'none' }, LINE), whole: true } : { line: false, whole: true };
      X.wsndJob([{ key: 's', label: 's', parts }], sets => { const r = sets[0].runs[0]; if (!r || r.err) return res({ err: r ? r.err : 'no run' }); const C = Lg.ctx(), sp = Lg.spl(r), a = Lg.level(sp, r.rpm, C.h);
        res({ rpm: r.rpm, la: +a.la.toFixed(1), what: sets[0].what, o4: +r.spl24[7].toFixed(1) }); }, { rpms: [3750], load }); }), [LINE, load, cat]);
    out.push(Object.assign({ name }, R)); console.error(name, ((Date.now() - t0) / 1000).toFixed(0) + ' s', R.la, R.o4, R.err || ''); }
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
