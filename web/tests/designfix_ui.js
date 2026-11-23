// Corrections 2026-11-23, item 5 (docs/CORRECTIONS_2026-11-23.md; docs/RESEARCH_EXHAUST_DESIGN_2026-11-23.md items 1-4, 7, 8 and
// follow-up pass 3 item 7): the collector-length warning with the measured evidence; the primary size as a band with the 1-2 %
// dyno evidence; alloy limits and expansion from mill data (aluminized steel included); thermal growth in mm and in with the
// slip-joint prompt when a run is fixed at both ends; the stricter fuel-line clearance with both sources; the NBS bend check.
//   cd web && node tests/designfix_ui.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/../index.html'); await p.waitForTimeout(900);
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const setv = (id, v) => p.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, v]);
  const PN = { 'four-stroke': 'four', headers: 'headers', sound: 'sound' };
  const panel = async k => { await p.evaluate(k => { location.hash = k; }, k); await p.waitForTimeout(700); return p.$eval('#panel-' + PN[k], e => e.textContent); };
  // primary band and collector warning on the 4-Stroke and Headers tabs (the default build's collector straight is short)
  let t = await panel('four-stroke');
  ok(/Band the dyno tests support\s*± one tube size/.test(t) && /527\.6, 531\.6 and 531\.2 hp/.test(t), '4-Stroke: primary size shown as ± one tube size with the 1-2 % dyno evidence');
  ok(/Collector straight shorter than the rule of thumb/.test(t) && /BangShift/.test(t) && /nearly 30 hp and more than 50 lb-ft between 3,600 and 4,300 rpm/.test(t), '4-Stroke: short-collector warning with the measured BangShift numbers');
  t = await panel('headers');
  ok(/Band the dyno tests support/.test(t) && /Collector straight shorter than the rule of thumb/.test(t), 'Headers: the same band and collector warning');
  ok(/18 in \(457 mm\)/.test(t) && /9 in \(229 mm\)/.test(t), 'both units in the evidence');
  // alloy limits and growth on the Sound tab's pipe section
  const A = await p.evaluate(() => window.__designFix);
  ok(A && A.alpha.ss304_538 > 18.3 && A.alpha.ss304_538 < 18.5 && Math.abs(A.alpha.ss409_100 - 11.0) < 1e-9 && Math.abs(A.alpha.in625 - 14.4) < 0.1, 'expansion from the mills: 304 18.4 at 538 °C, 409 11.0 at 100 °C, Inconel 625 14.4 at 600 °C (was 9.9 from the forum table)');
  const g = await p.evaluate(() => [300, 600, 850].map(T => [window.__designFix.g625(T), window.__designFix.mfd625(T)]));
  ok(g.every(([a, m]) => Math.abs(a - m) / m < 0.04), 'Inconel 625 growth per metre matches the turbo manifold tab\'s MFD_MAT within 4 %: ' + g.map(([a, m]) => a.toFixed(2) + ' / ' + m.toFixed(2) + ' mm').join(', '));
  const L2 = await p.evaluate(() => { const L = window.__designFix.lim2(); return [L.ss439.cont, L.ss439.inter, L.ss441.cont, L.ti64.cont]; });
  ok(L2.join() === '870,920,950,350', 'new limits: 439 870/920, 441 about 950 (maker), Ti-6Al-4V 350 °C');
  ok(/V-band clamps are rated to 400 °C \(752 °F\) \(NORMA\)/.test(html), 'build sheet: V-band 400 °C note');
  ok(A.lim.mild === 677 && A.lim.ss409 === 675 && A.lim.ss304 === 925 && A.lim.ti2 === 650, 'continuous limits: aluminized type 1 677, 409 675, 304/321 925, CP Ti 650 °C');
  ok(/aluminized 409 to 843 °C \(1,550 °F\), aluminized 439 to 927 °C \(1,700 °F\)/.test(html) && /677 °C \(1,250 °F\)/.test(html) && !/generally used up to \(Potente/.test(html), 'aluminized rows (Cleveland-Cliffs) in; the Potente "generally used up to" table out');
  ok(Math.abs(A.grow1m304 - 18.4e-6 * 518 * 1000) < 0.05, '1 m of 304 heated to 538 °C grows ' + A.grow1m304.toFixed(1) + ' mm (the brief: about 9.5 mm from 20 °C with the 0-538 coefficient is 9.5)');
  await panel('sound'); await p.waitForTimeout(1500);
  await setv('s-mat', 'ss304'); await setv('s-twall', 1112); await setv('s-flex', 'none'); await setv('s-sup', 'fix'); await p.waitForTimeout(500);   // 1112 °F (600 °C) on the default units
  t = await p.$eval('#sound-details', e => e.textContent);
  ok(/Heat growth, (valve|turbine outlet) to tip\s*[\d.]+ mm \([\d.]+ in\)/.test(t), 'Sound: growth of the run in mm and in');
  ok(/Fixed at both ends with no flex/.test(t) && /slip joint, a U-bend or a flex/.test(t), 'fixed at both ends, no flex: the slip-joint prompt');
  await setv('s-sup', 'pin'); await p.waitForTimeout(400); t = await p.$eval('#sound-details', e => e.textContent);
  ok(!/Fixed at both ends with no flex/.test(t), 'rubber hangers: no slip-joint prompt');
  await setv('s-mat', 'ss409'); await setv('s-twall', 1328); /* 720 °C */ await p.waitForTimeout(400); t = await p.$eval('#sound-details', e => e.textContent);
  ok(/Too hot for 409 stainless/.test(t) && /675 °C \(1,247 °F\) continuous/.test(t), '409 at 720 °C: too hot against Atlas\'s 675 °C continuous');
  await setv('s-twall', 842); /* 450 °C */ await p.waitForTimeout(400); t = await p.$eval('#sound-details', e => e.textContent);
  ok(/embrittles \(371 to 510 °C/.test(t), '409 at 450 °C: the 400-series embrittlement note (SSINA)');
  // fuel line and bends
  ok(/12 in \(305 mm\) from the exhaust, or a metal shield: the stricter figure, from GM’s 2003 medium-duty upfitter guide/.test(html) && /another GM guide gives 5 in \(127 mm\)/.test(html), 'fuel-line clearance: 12 in (305 mm), both GM sources named');
  ok(/Beij, NBS 1938/.test(html) && A.nbs && /K about 0\.36/.test(A.nbs), 'bend loss: the NBS 1938 cross-check (' + A.nbs + ')');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  console.log(fails.length ? 'FAILS ' + fails.length : 'all passed'); await b.close(); process.exitCode = fails.length ? 1 : 0;
})();
