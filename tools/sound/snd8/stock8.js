// stock8.js (sound round eight, item 2) - the stationary-test level (the Sound tab's legalSpl / legalLevel: 0.5 m, 45 deg at
// one outlet, two-ray ground) of the default V8 (4-Stroke tab default, all cylinders, Headers unequal lengths) at 3,750 RPM
// no load for a ladder of systems, each bank to its own tip, from round seven's ladder to a stock-like dual system: per side
// a close-coupled and an under-floor converter (the Cats tab's substrate), a packed straight-through resonator and a large
// three-pass muffler (a stock-replacement case 9 x 7 x 30 in, 229 x 178 x 762 mm, inside as sndMuf3). Pipe 2.5 in (63.5 mm)
// per side for the stock-like rows (the brief's case). Env: CASES (comma list of row numbers), RPM, LOAD, PAGE.
//   node tools/sound/snd8/stock8.js
const { chromium } = require('playwright'), path = require('path');
const IN = 25.4, ov = (w, h) => Math.sqrt(4 * w * h / Math.PI);
const GEN2 = { muf: 1, mufKind: 'chamber', mufDims: { D: 179, L: 330, la: 0, lb: 0, rev: false, type: 'chambered', says: 'two chambers' } };
const TP = (w, h, l) => ({ muf: 1, mufKind: 'chamber', mufDims: { D: ov(w * IN, h * IN), L: l * IN, la: 0, lb: 0, rev: true, w: w * IN, h: h * IN, type: 'turbo' } });
const RES = { res: { D: 4 * IN, L: 14 * IN, por: 0.2, dh: 3, tw: 1.2, rho: 100 } };   // a 4 x 14 in (102 x 356 mm) packed round resonator, 20 % open 3 mm holes, 100 kg/m3 (ASSUMED, a bullet-type resonator)
const P25 = { d: 63.5 };
const CASES = [
  ['open collectors, no load', null, 'auto'],
  ['3 in line + converter + generic two-chamber can (round seven)', GEN2, 'auto'],
  ['3 in line + converter + three-pass 9.75 x 4.25 x 14 in', TP(9.75, 4.25, 14), 'auto'],
  ['3 in line + converter + three-pass 9 x 7 x 30 in', TP(9, 7, 30), 'auto'],
  ['2.5 in + converter + three-pass 9 x 7 x 30 in', Object.assign({}, P25, TP(9, 7, 30)), 'auto'],
  ['2.5 in + two converters + three-pass 9 x 7 x 30 in', Object.assign({}, P25, TP(9, 7, 30), { cat2: true }), 'auto'],
  ['stock-like: 2.5 in + two converters + packed resonator + three-pass 9 x 7 x 30 in', Object.assign({}, P25, TP(9, 7, 30), { cat2: true }, RES), 'auto'],
  ['stock-like, no converters', Object.assign({}, P25, TP(9, 7, 30), RES), 'off']];
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', process.env.PAGE || 'index.html') + '#four-stroke'); await pg.waitForTimeout(1200); await pg.click('#u-met');
  await pg.evaluate(() => { location.hash = 'headers'; }); await pg.waitForTimeout(400); await pg.selectOption('#h-lenmode', 'unequal'); await pg.waitForTimeout(400);
  await pg.evaluate(() => { location.hash = 'four-stroke'; }); await pg.waitForTimeout(300); await pg.selectOption('select.wamline[data-k="on"]', '1'); await pg.waitForTimeout(200);
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(400);
  const out = [], pick = process.env.CASES ? process.env.CASES.split(',').map(Number) : CASES.map((_, i) => i), rpm = +(process.env.RPM || 3750), load = process.env.LOAD || 'none', valve = process.env.VALVE || 'none';
  for (const i of pick) { const [name, LINE, cat] = CASES[i], t0 = Date.now();
    const R = await pg.evaluate(([LINE, load, cat, rpm, valve]) => new Promise(res => { const X = window.__wsnd, Lg = window.__legal; X.SND_Q.cat = cat; X.SND_Q.valve = valve; X.WSND.sets = [];
      const parts = LINE ? { sys: Object.assign({}, X.state().WAM_UI.line, { on: true, muf: 0, mufKind: 'volume', fix: 'none' }, LINE), whole: true } : { line: false, whole: true };
      X.wsndJob([{ key: 's', label: 's', parts }], sets => { const r = sets[0].runs[0]; if (!r || r.err) return res({ err: r ? r.err : 'no run' }); const C = Lg.ctx(), sp = Lg.spl(r), a = Lg.level(sp, r.rpm, C.h);
        res({ rpm: r.rpm, la: +a.la.toFixed(1), lc: +a.lc.toFixed(1), what: sets[0].what, o4: +r.spl24[7].toFixed(1), pMap: r.pMap, la25: X.wsndLA ? +X.wsndLA(r, 25).toFixed(1) : null, valve, notes: (sets[0].notes || []).slice(0, 6) }); }, { rpms: [rpm], load }); }), [LINE, load, cat, rpm, valve]);
    R.secs = +((Date.now() - t0) / 1000).toFixed(0); out.push(Object.assign({ name }, R)); console.error(name, R.secs + ' s', R.la, R.o4, R.err || ''); }
  require('fs').writeFileSync(path.join(__dirname, 'results', 'stock8' + (process.env.TAG || '') + '.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
