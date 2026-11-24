// The exhaust opening the wave model receives (round seven; reported by the advice round): a cam card at 0.050 in goes to
// the solver as typed with its check lift, and camSeat converts it to seat once; on the seat basis the seat figure goes as
// typed with no check lift. Before the fix the page sent the length rule's seat figure WITH the 0.050 in check lift, so the
// LS3's 38 deg reached the solver as 66 deg and camSeat converted it again (to about 101 deg seat).
//   node tests/camevo7_ui.js   (from web/, about 10 s)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage(); const fails = [], errs = []; pg.on('pageerror', e => errs.push(e.message));
  const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const setv = (id, v) => pg.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, v]);
  await pg.goto('file://' + process.cwd() + '/index.html#four-stroke'); await pg.waitForTimeout(600);
  await setv('f-camlib', 'ls3'); await pg.waitForTimeout(300);
  const get = () => pg.evaluate(() => { const sp = window.__sim.simSpec(window.__sim.inp()), c = sp.e.cam, WS = window.__wsnd.WS, s = WS.camSeat(c, sp.e.liftIn * 1000, sp.e.liftEx * 1000); return { cam: c, seat: s, at: document.getElementById('f-camat').value, typed: +document.getElementById('f-evo').value }; });
  const a = await get();
  ok(a.at === '050' && a.cam.evo === 38 && a.cam.checkLift_mm === 1.27, 'LS3 card at 0.050 in: the solver gets EVO ' + a.cam.evo + ' deg with the 1.27 mm check lift (typed ' + a.typed + '; before the fix 66)');
  const twice = await pg.evaluate(c => { const WS = window.__wsnd.WS, sp = window.__sim.simSpec(window.__sim.inp()); return WS.camSeat(Object.assign({}, c, { evo: 66 }), sp.e.liftIn * 1000, sp.e.liftEx * 1000).evo; }, a.cam);
  ok(a.seat.evo > 38 && a.seat.evo < 70 && twice - a.seat.evo > 25, 'converted once to seat by camSeat at the page\'s lifts: ' + a.seat.evo + ' deg (the double conversion gave ' + twice + ')');
  // the same cam on the seat basis: the seat figure typed goes as typed, no check lift
  await setv('f-camat', 'seat'); await setv('f-evo', '72.9'); await pg.waitForTimeout(300);
  const s = await get();
  ok(s.cam.evo === 72.9 && !(s.cam.checkLift_mm > 0) && s.seat.evo === 72.9, 'seat basis, 72.9 typed: the solver gets 72.9 deg, no check lift, no conversion (' + JSON.stringify(s.cam) + ')');
  ok(!errs.length, 'no page errors ' + errs.join('; '));
  await b.close(); console.log(fails.length ? fails.length + ' FAIL' : 'all PASS'); process.exit(fails.length ? 1 : 0); })();
