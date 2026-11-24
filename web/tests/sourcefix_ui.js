// Workshop round 2026-11-24, item 6: source-audit fixes (docs/SOURCE_AUDIT_2026-11-23.md, passes 1 and 2) outside the
// Sound tab. The header-length rule on seat timing with the LS3 regression (37.3 in from the 0.050 in EVO against 42.5 in
// from GM's seat EVO at 4,600 rpm), the cam pick-list by class, the Quick defaults from the verified presets (torque
// ratio, mean effective pressure), and the labels.   cd web && node tests/sourcefix_ui.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), fails = [], errs = [];
  const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/../index.html#four-stroke'); await p.waitForTimeout(1500);
  const set = (id, v) => p.evaluate(([id, v]) => { const el = document.getElementById(id); if (el.dataset.kind) { el._b = +v; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } else { el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); } el.dispatchEvent(new Event('change', { bubbles: true })); }, [id, v]);
  const L = evo => (850 * (180 + evo) / 4600 - 3);
  // LS3 regression
  ok(Math.abs(L(38) - 37.28) < 0.01 && Math.abs(L(66) - 42.46) < 0.01, 'the rule: 37.3 in at 38°, 42.5 in at 66° (4,600 rpm)');
  await set('f-camlib', 'ls3'); await p.waitForTimeout(400); await set('f-rpm', 4600); await p.waitForTimeout(500);
  const st = await p.evaluate(() => ({ evo: document.getElementById('f-evo')._b, at: document.getElementById('f-camat').value, seat: window.__evo.evoSeat(document.getElementById('f-evo')._b, 'f' && document.getElementById('f-camat').value, 'ls3'), basis: document.getElementById('f-evobasis').textContent }));
  ok(st.evo === 38 && st.at === '050', 'LS3 from the cam library: 38° at 0.050 in (as published)');
  ok(st.seat.evo === 66 && st.seat.how === 'lib' && /66° seat to seat/.test(st.basis) && /0\.004 in/.test(st.basis), 'the length rule uses GM’s 66° seat figure, and says so on the 4-Stroke tab');
  const lenTxt = await p.evaluate(() => document.getElementById('four-key').innerText);
  ok(/42\.4|42\.5|1,07[78]|107[78]/.test(lenTxt), 'the 4-Stroke primary at 4,600 rpm is about 42.5 in (1,078 mm), not 37.3 in: ' + (lenTxt.match(/[\d.,]+ (in|mm)/) || [''])[0]);
  // a card at 0.050 in with no library seat figure: + 27°, labelled an estimate
  const est = await p.evaluate(() => window.__evo.evoSeat(52, '050', ''));
  ok(est.evo === 79 && est.how === 'est' && /ESTIMATED/.test(est.txt) && /25 to 28°/.test(est.txt), '52° at 0.050 in with no seat figure: 79° seat, labelled an estimate');
  ok((await p.evaluate(() => window.__evo.evoSeat(60, 'seat', ''))).evo === 60, 'a seat figure is used as typed');
  // Headers: the basis select
  await p.goto('file://' + __dirname + '/../index.html#headers'); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => document.getElementById('h-evoat').value === 'seat'), 'Headers: the opening’s basis defaults to seat to seat');
  await set('h-evoat', '050'); await set('h-evo', 38); await p.waitForTimeout(500);
  ok(/65° seat to seat, ESTIMATED/.test(await p.evaluate(() => document.getElementById('h-evobasis').textContent)), 'Headers: 38° at 0.050 in read as 65° seat (estimate), said under the field');
  // class pick-list: stock / street / race on the field's basis
  const cls = async (pf, k) => { await set(pf + '-evocls', k); await p.waitForTimeout(250); return p.evaluate(id => document.getElementById(id)._b, pf + '-evo'); };
  ok(await cls('h', 'stock') === 40 && await cls('h', 'race') === 60, 'Headers at 0.050 in: stock 40°, race 60° (pass2_evo_by_class.csv)');
  await set('h-evoat', 'seat'); await p.waitForTimeout(200);
  ok(await cls('h', 'stock') === 66 && await cls('h', 'street') === 78 && await cls('h', 'typ') === 60, 'Headers seat to seat: stock 66°, street 78°, not sure 60° (this tool’s default, labelled)');
  ok(/not a measured cam/.test(await p.evaluate(() => document.getElementById('h-evocls-hint').textContent)), 'the 60° default is labelled as this tool’s, not a measured cam');
  // Quick defaults from the verified presets
  const q = await p.evaluate(() => { const Q = window.__quick, P = Q.quickParams(); P.tq = NaN; P.band = 'low'; P.rpm = 7000; const r = Q.calcQuick(P); const P2 = Object.assign({}, P, { band: 'mid' }); return { rpm: P.rpm, tune: r.tune, mid: Q.calcQuick(P2).tune, grp: r.e.grp }; });
  ok(q.grp === 'car' && Math.abs(q.tune / q.rpm - 0.77) < 0.005 && Math.abs(q.mid / q.rpm - 0.885) < 0.005, 'Quick without a torque figure: low-end tuned at 0.77 × power RPM, all-round 0.885 (was 0.70 / 0.85)');
  const hp = await p.evaluate(() => { const Q = window.__quick, P = Q.quickParams(); P.hp = NaN; const r = Q.calcQuick(P); const e = window.__presets.ENGLIB[P.eng]; return { hp: r.hp, est: 11.6e5 * P.cc / 1e6 * P.rpm / 60 / 2 / 745.7 }; });
  ok(Math.abs(hp.hp - hp.est) < 0.5, 'estimated power from 11.6 bar for an NA car (' + Math.round(hp.hp) + ' hp)');
  // labels
  await p.goto('file://' + __dirname + '/../index.html#quick'); await p.waitForTimeout(1000);
  const html = await p.evaluate(() => document.documentElement.innerHTML);
  ok(/top of the range David Vizard tested/.test(html) && /not a measured optimum/.test(html), '42 in cap: Vizard via EngineLabs, top of the tested range');
  ok(/so 8° included, as used here/.test(html), 'Jennings: 8° included from his own example’s dimensions');
  ok(!/from memory of the paper/.test(html) && /0\.567 for a plain cut end/.test(html), 'the “from memory” bellmouth sentence is gone');
  ok(/a finite-element study varied/.test(html) && /Ramesh, Fredette and Singh/.test(html), 'hanger stiffness labelled as assumptions; damping against the measured isolators');
  ok(/working ratings of 50 psi/.test(html) && /burst strengths of 80, 60 and 40 psi/.test(html), 'couplers: working ratings with the burst figures');
  ok(/cancelled 26 April 2000/.test(html) && /SAE AS5131/.test(html), 'MS33660 cancelled, AS5131 named');
  ok(/LSA E-Rod control-system sheet \(19299067/.test(html), 'MAF caption cites GM’s own sheet');
  ok(/118,000 rpm on the large GTX4294R to 150,000 rpm on the GTX3071R/.test(html), 'MotoIQ speeds attributed to the two turbos');
  ok(/standardized on a 15 degree merge angle/.test(html) && /from Burns’s video, not its text/.test(html), 'Burns collector: the intro article for 15°, the range marked as from the video');
  ok(/650 °F \(343 °C\) gas: this calculator’s assumption/.test(html), '650 °F drone gas labelled as an assumption');
  ok(/read on seat-to-seat \(advertised\) timing/.test(html), 'Primary length note says which basis the rule takes');
  const dens = await p.evaluate(() => { const h = document.documentElement.innerHTML; return ['paht', 'pa6gf', 'petcf', 'ppacf'].map(id => (h.match(new RegExp("\\{id:'" + id + "'[^\\n]*?dens:([\\d.]+)(,densAss:1)?")) || []).slice(1, 3)); });
  ok(JSON.stringify(dens.map(d => d[0])) === '["1.06","1.14","1.29","1.25"]' && dens.every(d => !d[1]), 'print densities from the sheets: PAHT-CF 1.06, PA6-GF 1.14, PET-CF 1.29, PPA-CF 1.25 g/cm³ (no longer marked assumed)');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(fails.length ? 'FAILED ' + fails.length : 'ALL PASS'); process.exit(fails.length ? 1 : 0);
})();
