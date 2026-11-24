// heads4.js (sound round nine, item 4) - power and level before and after for the presets item 4 touches: each preset
// picked on the Quick tab, one full-throttle run at its rated-power speed on the sound path with open headers (all
// cylinders), with round eight's head law (HEAD_LAW.presetFlow false, capEx2vIron 0) and with this round's (the stored curve
// read, the early-iron cap). Power: the run's net indicated torque x speed (no friction); level: the Sound tab's 25 ft
// (7.6 m) A-weighted level (wsndLA). Env: PICKS (|-separated preset name starts), OUT.
//   node tools/sound/snd9/heads4.js
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', process.env.PAGE || 'index.html') + '#quick'); await pg.waitForTimeout(1500);
  const out = [];
  for (const nm of (process.env.PICKS || '').split('|').filter(Boolean)) {
    const got = await pg.evaluate(nm => { const s = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
      for (const mode of ['veh', 'eng']) { s('v-mode', mode); const c = document.getElementById('v-class'); if (c && mode === 'veh') s('v-class', 'car');
        const mk = document.getElementById('v-make'); if (mk) s('v-make', '');
        const o = [...document.getElementById('v-pick').options].find(o => o.text.startsWith(nm)); if (o) { s('v-pick', o.value); return { name: o.text, mode }; } } return null; }, nm);
    if (!got) { console.error('not found', nm); out.push({ name: nm, err: 'not found' }); continue; }
    await pg.waitForTimeout(600);
    const row = { name: got.name };
    for (const tag of ['before', 'after']) { const t0 = Date.now();
      row[tag] = await pg.evaluate(tag => new Promise(res => { const X = window.__wsnd, F = window.__flowfix; X.HEAD_LAW.presetFlow = tag === 'after'; X.HEAD_LAW.capEx2vIron = tag === 'after' ? 0.70 : 0;
        X.simInpRefresh(); const q = X.simInp(); if (!q) return res({ err: 'no 4-Stroke inputs' }); const rpm = Math.round(q.tune || 5000), fl = F.simFlowOf(), iron = F.simIron2v();
        X.WSND.sets = []; X.wsndJob([{ key: 'p', label: 'p', parts: { line: false, whole: true } }], sets => { const r = sets[0].runs[0]; if (!r || r.err) return res({ err: r ? r.err : 'no run' });
          res({ rpm: r.rpm, kW: +(r.tq * r.rpm * Math.PI / 30 / 1000).toFixed(1), ve: +(r.ve || 0).toFixed(3), la25: +X.wsndLA(r, 25).toFixed(1), flow: fl ? fl.k || fl.id : null, iron }); }, { rpms: [rpm], load: 'wot' }); }), tag);
      row[tag].secs = (Date.now() - t0) / 1000; }
    out.push(row); console.error(JSON.stringify(row)); }
  await pg.evaluate(() => { const X = window.__wsnd; X.HEAD_LAW.presetFlow = true; X.HEAD_LAW.capEx2vIron = 0.70; });
  fs.writeFileSync(path.join(__dirname, 'results', process.env.OUT || 'heads4.json'), JSON.stringify(out, null, 1)); await b.close(); })();
