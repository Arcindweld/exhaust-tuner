// bike10.js (round ten, item 4a; a copy of round nine's snd9/bike1.js with the page and results paths of round ten) - the 660 twin preset (2021-24, 73.5 kW at 10,500 RPM) with no load, the street
// panel's own level (0.5 m at 45 deg from one outlet, two-ray ground, A-weighted), at the SAE J2825 speed (2,000 RPM for a
// twin) and at the type-approval stationary speed (UN R41 / ISO 5130: 50 % of the rated speed S when S > 5,000), for How
// loud 1 / 3 / 5. Env: RPMS (comma list; default 2000,5250), LOUD (default 1,3,5), OUT (results file name).
//   PAGE=<abs page> OUT=<file> node tools/sound/r10/bike10.js
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(process.env.PAGE || path.join(__dirname, '..', '..', '..', 'web', 'index.html')) + '#quick'); await pg.waitForTimeout(1500);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(300); };
  await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', await pg.evaluate(() => [...document.getElementById('v-make').options].find(o => /^Aprilia$/.test(o.value)).value));
  await chg('v-pick', await pg.evaluate(pk => [...document.getElementById('v-pick').options].find(o => new RegExp(pk).test(o.text)).value, process.env.PICK || '2021–24 Aprilia RS 660'));
  const info = await pg.evaluate(() => ({ qrpm: document.getElementById('q-rpm').value, hrpm: document.getElementById('h-rpm') && document.getElementById('h-rpm').value, ctx: window.__legal.ctx() }));
  console.log(JSON.stringify(info));
  const rpms = (process.env.RPMS || '2000,5250').split(',').map(Number), out = { info, rows: [] };
  for (const ld of (process.env.LOUD || '1,3,5').split(',').map(Number)) {
    await chg('q-loud', ld); const t0 = Date.now();
    const R = await pg.evaluate(rpms => new Promise(res => { const X = window.__wsnd, Lg = window.__legal; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), C = Lg.ctx();
      X.WSND.sets = []; X.wsndJob([{ key: 'b', label: 'b', parts: { sys: A.W, whole: true } }], sets => res(sets[0].runs.map(r => r.err ? { rpm: r.rpm, err: r.err } : { rpm: r.rpm, la: +Lg.level(Lg.spl(r), r.rpm, C.h).la.toFixed(1), lc: +Lg.level(Lg.spl(r), r.rpm, C.h).lc.toFixed(1), map: r.mapKPa || r.map || null, ve: r.ve, imep: r.imep || null, what: A.mufWhat || '' })), { rpms, load: 'none' }); }), rpms);
    const row = { loud: ld, runs: R, secs: (Date.now() - t0) / 1000 }; out.rows.push(row); console.log(JSON.stringify(row)); }
  fs.writeFileSync(path.join(__dirname, 'results', process.env.OUT || 'bike10.json'), JSON.stringify(out, null, 1)); await b.close(); })();
