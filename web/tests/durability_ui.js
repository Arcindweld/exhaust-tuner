// Workshop round 2026-11-24, item 3: durability checks on the Headers tab (docs/RESEARCH_DURABILITY_2026-11-23.md, checks
// D2-D16) and the hanger load on the Hangers tab (D18). The arithmetic is checked against the brief's own derived table
// (validation/durability/restraint_flex_derived.csv) and its worked examples.   cd web && node tests/durability_ui.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), fails = [], errs = [];
  const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/../index.html#headers'); await p.waitForTimeout(1500);
  const D = (f, ...a) => p.evaluate(([f, a]) => { const d = window.__dur; return d[f](...a); }, [f, a]);
  // the brief's derived figures
  const pr321 = await D('props', '321', 649); const dT = await p.evaluate(pr => window.__dur.dTy(pr), pr321);
  ok(Math.abs(dT - 46) < 1.5, '321 at 649 °C: yields across a rigid tie at ' + dT.toFixed(1) + ' °C (brief: 46 °C)');
  const f300 = await p.evaluate(pr => window.__dur.flex(pr, 300, 44.45, false), pr321), f600 = await p.evaluate(pr => window.__dur.flex(pr, 600, 44.45, false), pr321);
  ok(Math.abs(f300 - 1.2) < 0.05 && Math.abs(f600 - 4.81) < 0.1, '1¾ in 321 leg at 649 °C: ' + f300.toFixed(2) + ' mm at 300 mm, ' + f600.toFixed(2) + ' mm at 600 mm (brief: 1.2 and 4.81)');
  const g600 = await p.evaluate(pr => window.__dur.flex(pr, 600, 44.45, true), pr321);
  ok(Math.abs(g600 - 2.4) < 0.05, 'guided 600 mm leg ' + g600.toFixed(2) + ' mm (brief: 2.40)');
  const d441 = await p.evaluate(() => window.__dur.dTy(window.__dur.props('441', 538))), d718 = await p.evaluate(() => window.__dur.dTy(window.__dur.props('718', 649)));
  ok(Math.abs(d441 - 114) < 2 && Math.abs(d718 - 390) < 5, '441 at 538 °C ' + d441.toFixed(0) + ' °C, aged 718 ' + d718.toFixed(0) + ' °C (brief: 114, 390)');
  // the section on the Headers tab, with the steel temperatures from the skin model
  const txt = () => p.evaluate(() => { const t = document.querySelector('table.durtab'); return t ? t.closest('section,details,div').innerText : ''; });
  let t = await txt();
  ok(/Restraint across a rigid tie/.test(t) && /Leg flexibility/.test(t) && /Growth mismatch between primaries/.test(t) && /Port flange bolts/.test(t) && /V-band clamp at the collector/.test(t), 'Headers: restraint, leg, mismatch, bolts, V-band rows');
  ok(/Calculated from mill data/.test(t) && /How sure/.test(t) && /Threshold/.test(t), 'each check shows its threshold, source (calculated from mill data) and confidence');
  ok(/°C \(\d+ °F\)/.test(t) && /mm \(|in \(/.test(t), 'both units in the results');
  const H = await p.evaluate(() => window.__dur.heat());
  ok(H && H.port > H.coll && H.port > 300, 'the checks read the skin model: port ' + (H && H.port.toFixed(0)) + ' °C, collector ' + (H && H.coll.toFixed(0)) + ' °C');
  const set = async (k, v) => { await p.evaluate(([k, v]) => { const el = document.querySelector('.durx[data-k="' + k + '"]'); el.value = v; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); if (el.tagName !== 'SELECT') el.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]); await p.waitForTimeout(400); };
  const state = name => p.evaluate(n => { const L = window.__dur.last(); const r = L && L.rows.find(x => x.check === n); return r ? r.state : null; }, name);
  await p.evaluate(() => { document.getElementById('u-met') && document.getElementById('u-met').click(); }); await p.waitForTimeout(400);
  await set('mat', '321'); await set('tie', '200');
  ok(await state('Restraint across a rigid tie') === 'bad' && /slip joint, a bend or a pivot/.test(await txt()), '200 °C across a rigid tie on 321: yields every cycle, suggests a slip joint');
  await set('tie', '20'); ok(await state('Restraint across a rigid tie') === 'ok', '20 °C across the tie: under the threshold');
  await set('mat', '441'); await set('tie', '100'); ok(await state('Restraint across a rigid tie') === 'ok', '441 takes 100 °C (threshold 95-124 °C by temperature)');
  await set('mat', '321'); await set('leg', '200'); await set('push', '5');
  ok(await state('Leg flexibility') === 'bad', 'a 200 mm leg cannot take 5 mm of sideways growth');
  await set('leg', '900'); ok(await state('Leg flexibility') !== 'bad', 'a 900 mm leg can');
  await set('turbo', 'yes'); t = await txt();
  ok(/Turbo weight on the runners/.test(t) && /600 °C/.test(t) && /Euro Inox/.test(t), 'turbo on the manifold: the creep check with its 600 °C threshold and Euro Inox');
  await set('bolt', 'cs'); const bs = await state('Port flange bolts or studs'); await set('bolt', '80a');
  ok(bs === 'bad' && await state('Port flange bolts or studs') === 'ok', 'carbon-steel bolts at the port flange too hot (370 °C), Nimonic 80A fine');
  ok(/Road salt on austenitic stainless/.test(await txt()), '321 on a salted car: the chloride cracking note');
  await set('salt', 'no'); ok(!/Road salt on austenitic stainless/.test(await txt()), 'dry climate: no salt note');
  await set('mat', '304'); ok(/Embrittlement window/.test(await txt()) && /Sensitisation/.test(await txt()), '304 at 513-578 °C: the sensitisation window (425-850 °C) shown');
  await set('mat', '441'); ok(!/Embrittlement window/.test(await txt()), '441 at these temperatures: outside its 400-500 °C window, no note');
  // wrap: the alloy limit at the under-wrap steel temperature
  await p.evaluate(() => { const s = document.querySelector('select.heatx[data-k="fin"]'); s.value = 'wrap2'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(500);
  t = await txt(); const Hw = await p.evaluate(() => window.__dur.heat());
  ok(/Wrap/.test(t) && /Kooks/.test(t) && Hw.wrap && Hw.max > H.max, 'wrapped: the wrap row, warranties, and the steel runs hotter under the wrap (' + Hw.max.toFixed(0) + ' vs ' + H.max.toFixed(0) + ' °C)');
  // Hangers: tube weight per length into the hanger load
  await p.goto('file://' + __dirname + '/../index.html#hangers'); await p.waitForTimeout(1200);
  const kgm = await p.evaluate(() => window.__hgload.kgm(8000, 63.5, 1.651)), kgm3 = await p.evaluate(() => window.__hgload.kgm(8000, 76.2, 1.651));
  ok(Math.abs(kgm - 2.57) < 0.02 && Math.abs(kgm3 - 3.09) < 0.02, '304 tube: ' + kgm.toFixed(2) + ' kg/m at 2½ in × 16 ga, ' + kgm3.toFixed(2) + ' at 3 in (brief: 2.57, 3.09)');
  const ht = await p.evaluate(() => document.getElementById('hg-details').innerText);
  ok(/Load on this hanger/.test(ht) && /kg\/m \(\d+\.\d+ lb\/ft\)/.test(ht) && /N \(\d+\.\d lbf\)/.test(ht), 'Hangers: the load on this hanger in N and lbf, tube weight in kg/m and lb/ft');
  await p.evaluate(() => document.querySelector('button[data-hgload]').click()); await p.waitForTimeout(400);
  const w = await p.evaluate(() => window.__ui ? null : document.getElementById('hg-w').value);
  ok(w !== null && +w > 0, 'Use as the weight on this hanger fills the weight field (' + w + ')');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(fails.length ? 'FAILED ' + fails.length : 'ALL PASS'); process.exit(fails.length ? 1 : 0);
})();
