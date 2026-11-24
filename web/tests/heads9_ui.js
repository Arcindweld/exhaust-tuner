// Sound round nine, item 4 (the flow-fix round's hand-offs 2 and 3): the wave model reads the stored bench curve of the
// picked preset, and an early Ford Windsor iron head with no curve runs on the early-iron exhaust cap. No wave runs.
//   1. 2011-23 Charger R/T (5.7 Hemi): simFlowOf gives the Eagle curve and the spec carries it (e.flowIn / e.flowEx);
//   2. 1985 Mustang GT 5.0 HO: the E7TE curve, named as the closest sourced head (a close match);
//   3. 1983-86 Camaro Z28 5.0 HO L69: a Chevrolet, so the Ford E7TE curve is NOT used although its name matches "5.0 HO";
//   4. 1969 Camaro COPO 427 (L72): the 858 curve;
//   5. 1965-67 Mustang 289 Hi-Po: no curve, pre-1990 Windsor iron: exhaust seat cap 0.70 (docs/RESEARCH_PORT_FLOW: early iron
//      seat coefficient 0.46-0.51); 1969-70 Boss 302 (not a Windsor head) keeps 1.10;
//   6. a changed displacement or valve size drops the preset's curve (the 4-Stroke tab no longer holds the preset's engine).
//   node tests/heads9_ui.js   (from web/)
const { chromium } = require('playwright');
const { settle } = require('./settle');
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); const fails = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
  await pg.goto('file://' + process.cwd() + '/index.html#quick'); await settle(pg);
  const pick = async txt => { const r = await pg.evaluate(txt => { const s = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
    s('v-mode', 'veh'); if (document.getElementById('v-class')) s('v-class', 'car'); if (document.getElementById('v-make')) s('v-make', '');
    const o = [...document.getElementById('v-pick').options].find(o => o.text.startsWith(txt)); if (!o) return null; s('v-pick', o.value); return o.text; }, txt); await settle(pg); return r; };
  const read = () => pg.evaluate(() => { const F = window.__flowfix, X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(), f = F.simFlowOf ? F.simFlowOf() : null, sp = q ? window.__sim.simSpec(q) : null;
    return { flow: f ? (f.k || f.id) : null, closest: f ? f.closest || null : null, iron: F.simIron2v ? F.simIron2v() : null, capEx: sp && sp.e ? sp.e.capEx : null, tab: !!(sp && sp.e && sp.e.flowEx) }; });
  let r;
  ok(!!await pick('2011–23 Dodge Charger R/T (5.7 Hemi)'), 'picked the 5.7 Hemi Charger'); r = await read();
  ok(r.flow === 'hemi57-eagle' && r.tab, '1. the 5.7 Hemi preset runs on its stored Eagle curve (' + JSON.stringify(r) + ')');
  ok(!!await pick('1985 Ford Mustang GT 5.0 HO'), 'picked the 1985 5.0 HO'); r = await read();
  ok(r.flow === 'ford-e7te-stock' && r.tab && /E7TE/.test(r.closest || ''), '2. the 5.0 HO runs on the E7TE curve, named the closest sourced head (' + JSON.stringify(r) + ')');
  ok(!!await pick('1983–86 Chevrolet Camaro Z28 (5.0 HO L69)'), 'picked the L69 Camaro'); r = await read();
  ok(r.flow === null && !r.tab, '3. the Chevrolet L69 (its name says “5.0 HO”) does not get the Ford E7TE curve (' + JSON.stringify(r) + ')');
  ok(!!await pick('1969 Chevrolet Camaro COPO 427'), 'picked the COPO 427'); r = await read();
  ok(r.flow === 'bbc-858-l72' && r.tab, '4. the COPO 427 runs on the L72 858 curve (' + JSON.stringify(r) + ')');
  ok(!!await pick('1965–67 Ford Mustang 289 Hi-Po'), 'picked the 289 Hi-Po'); r = await read();
  ok(r.flow === null && r.iron === true && Math.abs(r.capEx - 0.70) < 1e-9, '5. the 289 Hi-Po (pre-1990 Windsor iron, no curve) runs on the early-iron exhaust cap 0.70 (' + JSON.stringify(r) + ')');
  ok(!!await pick('1969–70 Ford Mustang Boss 302'), 'picked the Boss 302'); r = await read();
  ok(r.iron === false && Math.abs(r.capEx - 1.10) < 1e-9, '5. the Boss 302 (not a Windsor head) keeps the two-valve cap 1.10 (' + JSON.stringify(r) + ')');
  await pick('2011–23 Dodge Charger R/T (5.7 Hemi)');
  await pg.evaluate(() => { const e = document.getElementById('f-vdi'); e.value = '2.25'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await settle(pg); r = await read();
  ok(r.flow === null, '6. a valve size typed away from the flowed one drops the preset’s curve (' + JSON.stringify(r) + ')');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  await b.close(); console.log(fails.length ? fails.length + ' FAILED' : 'all pass'); process.exit(fails.length ? 1 : 0);
})();
