// twinpow.js (sound round eight, item 4) - the 660 twin preset's full-throttle indicated power on the sound path (open
// headers, every cylinder) at 7,000 / 9,000 / 10,400 RPM with the burn law as round seven left it and with its growth held
// above HEAD_LAW.burnMax. Indicated power: the run's net indicated torque x speed (no friction). Env: CAPS (comma list, 0 = none).
//   node tools/sound/snd8/twinpow.js
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', process.env.PAGE || 'index.html') + '#quick'); await pg.waitForTimeout(1500);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(300); };
  await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', await pg.evaluate(() => [...document.getElementById('v-make').options].find(o => /^Aprilia$/.test(o.value)).value));
  await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /2021–24 Aprilia RS 660/.test(o.text)).value));
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(600);
  const out = [];
  for (const cap of (process.env.CAPS || '0,6500').split(',').map(Number)) { const t0 = Date.now();
    const R = await pg.evaluate(cap => new Promise(res => { const X = window.__wsnd; X.HEAD_LAW.burnMax = cap > 0 ? cap : 0; X.WSND.sets = []; X.simInpRefresh();
      X.wsndJob([{ key: 'p', label: 'p', parts: { line: false, whole: true } }], sets => res(sets[0].runs.map(r => ({ rpm: r.rpm, err: r.err || null, kW: r.err ? null : +(r.tq * r.rpm * Math.PI / 30 / 1000).toFixed(1), ve: r.err ? null : +(r.ve || 0).toFixed(3) }))), { rpms: [7000, 9000, 10400], load: 'wot' }); }), cap);
    out.push({ burnMax: cap, runs: R, secs: (Date.now() - t0) / 1000 }); console.log(JSON.stringify(out[out.length - 1])); }
  require('fs').writeFileSync(path.join(__dirname, 'results', 'twinpow.json'), JSON.stringify(out, null, 1)); await b.close(); })();
