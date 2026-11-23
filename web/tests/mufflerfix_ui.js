// Corrections 2026-11-23, item 7 (docs/CORRECTIONS_2026-11-23.md; docs/RESEARCH_MUFFLERS_2026-11-23.md items 3 and 4, follow-up
// M2 and M4), labels and inputs only: the core's open area and pattern (round holes / louvred, louvred about 3 %), the flag when
// the perforate model is used outside 3-10 % open area (and its hole and wall range), and the packing fibre with its sourced
// flow resistivity (validation/muffler-cases/absorbent_materials.csv) passed to the packed can.
//   cd web && node tests/mufflerfix_ui.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/../index.html#mufflers'); await p.waitForTimeout(1000);
  const setv = (id, v) => p.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, v]);
  const T = () => p.$eval('#m-details', e => e.textContent);
  const csv = fs.readFileSync(path.join(__dirname, '..', '..', 'validation', 'muffler-cases', 'absorbent_materials.csv'), 'utf8');
  const F = await p.evaluate(() => window.__mufFix.PACK_FIBRE);
  const roving100 = 1.316074 * Math.pow(100, 1.782163), fit120 = 1.316074 * Math.pow(120, 1.782163);
  ok(Math.abs(roving100 - 4896) / 4896 < 0.02 && /4896/.test(csv), 'roving fit at 100 kg/m³ ' + roving100.toFixed(0) + ' = Selamet 2003\'s measured 4,896 within 2 %');
  ok(Math.abs(F.eglass.k * fit120 - 30716) / 30716 < 0.01 && Math.abs(F.aglass.k * fit120 - 5976) / 5976 < 0.01 && /30716/.test(csv) && /5976/.test(csv), 'E-glass ×' + F.eglass.k + ' and A-glass ×' + F.aglass.k + ' reproduce Kirby\'s 30,716 and 5,976 at 120 kg/m³');
  ok(F.wool.k > 9 && F.wool.k < 15 && /never use insulation wool/.test(F.wool.src), 'building glass wool ×' + F.wool.k + ' (Komatsu: 9 to 15 × roving), with the warning');
  let t = await T(); const r0 = (t.match(/flow resistivity ([\d,]+) Pa·s\/m²/) || [])[1];
  await setv('m-fibre', 'eglass'); await p.waitForTimeout(400); t = await T(); const r1 = (t.match(/flow resistivity ([\d,]+) Pa·s\/m²/) || [])[1];
  ok(r0 && r1 && Math.abs(+r1.replace(/,/g, '') / +r0.replace(/,/g, '') - 4.6) < 0.05 && /Kirby 2001/.test(t), 'Mufflers tab: E-glass multiplies the can\'s resistivity by 4.6 (' + r0 + ' → ' + r1 + ')');
  await setv('m-fibre', 'basalt'); await p.waitForTimeout(400); t = await T();
  ok(/basalt or unknown fibre/.test(t) && /\(about [\d,]+ to [\d,]+\)/.test(t), 'unknown fibre: the roving figure with its band');
  // core pattern and the valid-range flag
  ok(!/outside its fitted range/.test(t), 'default round-hole core 10 % open, 3 mm holes, 1 mm wall: inside the fitted range, no flag');
  await setv('m-core', 'louvre'); await p.waitForTimeout(500); t = await T();
  const v = await p.evaluate(() => [document.getElementById('m-por')._b, document.getElementById('m-ph')._b, document.getElementById('m-pw')._b]);
  ok(v[0] === 3 && v[1] === 2.97 && v[2] === 1, 'louvred preset: 3 % open, 2.97 mm effective louvre, 1.0 mm wall (Dickey, Selamet and Ciray 2001)');
  ok(/louvred, 3(\.0)?% open/.test(t) && /2\.18 and 3\.83 % open/.test(t), 'Core row says louvred, with the measured production louvres');
  await setv('m-por', 25); await p.waitForTimeout(400); t = await T();
  ok(/outside its fitted range/.test(t) && /open area 25 % \(fitted 3 to 10 %\)/.test(t), '25 % open: flagged outside the 3 to 10 % range');
  ok(await p.evaluate(() => /holes 1\.20 mm/.test(window.__mufFix.perfRangeNote(5, 1.2, 1))), 'hole size outside 1.75 to 7 mm flagged too');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  console.log(fails.length ? 'FAILS ' + fails.length : 'all passed'); await b.close(); process.exitCode = fails.length ? 1 : 0;
})();
