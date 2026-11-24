// Sound round eight, item 4: on a motorcycle "How loud" changes the silencer the Sound tab and the street test hear. The
// parts data's bike cans are one packed can rated "Aggressive" with no width, so before this round the Mufflers tab's
// chamber played whatever was picked; wsndAutoSys now sizes a packed can by the volume rule the Quick tab states
// (bikeLoudTxt: 10 x / 6 to 10 x / under 6 x the displacement). The 660 twin preset, no load at its stationary-test speed
// (SAE J2825: 2,000 RPM for a twin), the street panel's own level: Race must read louder than Moderate, Moderate louder
// than Stock quiet, and the can must follow the rule's volumes.
//   node tests/bikeloud_ui.js   (from web/)
const { chromium } = require('playwright');
const { settle } = require('./settle');
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); const fails = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
  await pg.goto('file://' + process.cwd() + '/index.html#quick'); await settle(pg);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await settle(pg); };
  await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', await pg.evaluate(() => [...document.getElementById('v-make').options].find(o => /^Aprilia$/.test(o.value)).value));
  await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /2021–24 Aprilia RS 660/.test(o.text)).value));
  const R = {};
  for (const [ld, name] of [[1, 'Stock quiet'], [3, 'Moderate'], [5, 'Race']]) {
    await chg('q-loud', ld); const t0 = Date.now();
    R[ld] = await pg.evaluate(() => new Promise(res => { const X = window.__wsnd, Lg = window.__legal; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), C = Lg.ctx();
      X.WSND.sets = []; X.wsndJob([{ key: 'b', label: 'b', parts: { sys: A.W, whole: true } }], sets => { const r = sets[0].runs[0]; if (!r || r.err) return res({ err: r ? r.err : 'no run' });
        res({ la: Lg.level(Lg.spl(r), r.rpm, C.h).la, rpm: r.rpm, what: A.mufWhat || '', V: A.bikeV ? A.bikeV.L : null, k: A.bikeV ? A.bikeV.k : null, cc: q && q.cyl }); }, { rpms: [C.T.rpm], load: 'none' }); }));
    R[ld].secs = (Date.now() - t0) / 1000; console.log('  ' + name + ': ' + JSON.stringify(R[ld]));
  }
  ok(R[1].k === 12 && R[3].k === 8 && R[5].k === 3.5 && R[1].V > R[3].V && R[3].V > R[5].V, 'the can follows the volume rule: ' + [1, 3, 5].map(l => (R[l].V || 0).toFixed(1) + ' L (' + R[l].k + ' ×)').join(', ') + ' for Stock quiet, Moderate, Race');
  ok(/packed silencer sized for/.test(R[3].what), 'the Sound tab says which can it plays: “' + R[3].what.slice(0, 120) + '…”');
  ok(R[5].la > R[3].la && R[3].la > R[1].la, 'Race reads louder than Moderate and Moderate louder than Stock quiet on the street test (' + [1, 3, 5].map(l => (R[l].la || 0).toFixed(1)).join(' < ') + ' dB(A) at ' + R[3].rpm + ' RPM)');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  await b.close(); console.log(fails.length ? fails.length + ' FAILED' : 'all pass'); process.exit(fails.length ? 1 : 0);
})();
