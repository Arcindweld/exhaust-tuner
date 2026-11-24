// Workshop round 2026-11-24, item 5: motorcycle gaps (docs/RESEARCH_MOTORCYCLE_EXHAUST_2026-11-23.md §9): the six-cylinder
// collector grouping from the firing order, the J2825 limit pointed to (the table itself stays on the Sound tab), the
// silencer-volume rule labelled as an industry rule with the maker examples, and the lean-angle check with no default.
//   cd web && node tests/motocheck.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), fails = [], errs = [];
  const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/../index.html#headers'); await p.waitForTimeout(1200);
  const iv = (cyls) => p.evaluate(c => window.__moto.grpIntervals(window.__presets.ENGLIB.m6, c), cyls);
  ok(JSON.stringify(await iv([1, 2, 3])) === '[240,240,240]' && JSON.stringify(await iv([4, 5, 6])) === '[240,240,240]', 'CBX order 1-5-3-6-2-4: 1-2-3 and 4-5-6 each get even 240° pulses');
  ok(JSON.stringify((await iv([1, 3, 5])).slice().sort((a, b) => a - b)) === '[120,120,480]', '1-3-5 gets 120-120-480');
  // the Headers tab with the CBX six and an alternate-cylinder grouping
  const set = (id, v) => p.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, [id, v]);
  await set('h-eng', 'm6'); await p.waitForTimeout(400);
  await set('h-grp', 'custom'); await p.waitForTimeout(200); await set('h-groups', '1,3,5|2,4,6'); await p.waitForTimeout(600);
  let t = await p.evaluate(() => document.getElementById('h-details').innerText);
  ok(/Uneven pulses in a collector/.test(t) && /group 1-2-3 and 4-5-6/.test(t), '1-3-5 / 2-4-6 on the CBX: warned, with the 1-2-3 / 4-5-6 advice');
  await set('h-groups', '1,2,3|4,5,6'); await p.waitForTimeout(600); t = await p.evaluate(() => document.getElementById('h-details').innerText);
  ok(!/Uneven pulses/.test(t) && /Every collector gets even pulses/.test(t), '1-2-3 / 4-5-6: even, no warning');
  ok(/SAE J2825 stationary test: 96 dB\(A\)/.test(t) && /Street-legal loudness panel/.test(t), 'six-cylinder bike: J2825 96 dB(A), pointing to the Sound tab’s panel (not a second table)');
  ok(!/Motorcycle stationary limits \(SAE J2825\)/.test(t), 'the J2825 table is not duplicated on the Headers tab');
  ok(/Silencer volume/.test(t) && /industry rule of thumb/.test(t) && /Akrapovič/.test(t) && /RS 660/.test(t), 'silencer volume: labelled an industry rule, with the maker examples');
  const cc = await p.evaluate(() => document.getElementById('h-disp')._b);
  ok(new RegExp((cc * 10 / 1000).toFixed(1) + ' L').test(t), 'silencer volume 10 × ' + cc + ' cc');
  // lean angle: no default; with inputs the touch-down angle
  ok(await p.evaluate(() => document.querySelector('input.motox[data-k="lean"]').value === ''), 'lean angle has no default');
  ok(/No sport-bike maker gives a lean-angle table/.test(t) && /27 to 34°/.test(t), 'says why there is no default, gives the Harley figures as reference');
  const a = await p.evaluate(() => window.__moto.leanClear(200, 200, 0));
  ok(Math.abs(a - 45) < 0.1, 'a point 200 mm out and 200 mm up touches at 45° with a line tyre (' + a.toFixed(2) + ')');
  const aw = await p.evaluate(() => window.__moto.leanClear(200, 200, 180));
  ok(aw > a && Math.abs(aw - 52.0) < 0.5, 'a 180 mm tyre rolling on its crown: the bike turns about the crown centre, so it leans further first (' + aw.toFixed(1) + '°)');
  await p.evaluate(() => { document.getElementById('u-met') && document.getElementById('u-met').click(); }); await p.waitForTimeout(300);
  const typ = async (k, v) => { await p.evaluate(([k, v]) => { const el = document.querySelector('input.motox[data-k="' + k + '"]'); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]); await p.waitForTimeout(300); };
  await typ('y', '250'); await typ('z', '150'); await typ('tyre', '180'); await typ('lean', '45');
  t = await p.evaluate(() => document.getElementById('h-details').innerText);
  ok(/touches down at/.test(t) && /Grounds before the bike’s 45° lean/.test(t), '250 mm out, 150 mm up, 45° lean: grounds');
  await typ('lean', '25'); t = await p.evaluate(() => document.getElementById('h-details').innerText);
  ok(/Clears the 25° lean/.test(t), '25° lean: clears');
  // a car V8 shows none of the bike checks
  await set('h-eng', 'sbc'); await p.waitForTimeout(600); t = await p.evaluate(() => document.getElementById('h-details').innerText);
  ok(!/Lean-angle clearance/.test(t) && !/Silencer volume/.test(t), 'a car V8: no bike checks');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(fails.length ? 'FAILED ' + fails.length : 'ALL PASS'); process.exit(fails.length ? 1 : 0);
})();
