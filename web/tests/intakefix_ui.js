// Corrections 2026-11-23, item 4 (docs/CORRECTIONS_2026-11-23.md; docs/RESEARCH_INTAKE_2026-11-23.md and its follow-up pass 3):
// the bellmouth discharge coefficients (0.567 / 0.719 / 0.743); the cone rule by direction (narrowing: Crane K, a rule of
// thumb; widening: <= 3.5 deg good, warn > 5, too steep > 7, with the recovery figures); the vacuum-collapse check with the
// modulus field and its sources; the Engelman +/- 15 % band; the filter labels (Garrett media area; K&N 1.5 in H2O / 374 Pa);
// the printed sealing-face check; the new material rows; the hose-bead range; the CFD error line.
//   cd web && node tests/intakefix_ui.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/../index.html#intake'); await p.waitForTimeout(900);
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const setv = (id, v) => p.evaluate(([id, v]) => { const el = document.getElementById(id); if (el.dataset.kind) { el._b = +v; el.value = v; } else el.value = v; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, v]);
  const T = () => p.$eval('#i-details', e => e.textContent);
  // bellmouth caption
  ok(/0\.567 plain cut, 0\.719 with a 6 mm \(0\.24 in\) radius, 0\.743/.test(html) && !/0\.78 plain cut, 0\.90 simple radius/.test(html) && !/to be verified against Blair 2006/.test(html), 'bellmouth Cd caption: 0.567 / 0.719 / 0.743 (Blair and Cahoon), the "from memory" figures gone');
  ok(/30\.0, 34\.8 and 36\.2 g\/s/.test(html), 'the paper\'s mass flows kept');
  // cone by direction
  const cj = await p.evaluate(() => { const J = window.__intakeFix.coneJudge; return [J(76, 60, 7), J(60, 76, 3.5), J(60, 76, 5.5), J(60, 76, 8)]; });
  const beta = 60 / 76, K7 = 0.8 * Math.sin(7 * Math.PI / 180) * (1 - beta * beta);
  ok(cj[0].dir === 'narrow' && Math.abs(cj[0].K - K7) < 1e-9 && cj[0].st === 'ok' && Math.abs(cj[0].K / (1 - beta * beta) - 0.0975) < 0.001, 'narrowing 7 deg per side: Crane K 0.8 sin(7°)(1 − β²) = ' + cj[0].K.toFixed(3) + ' (0.097 (1 − β²)), not a fail');
  ok(cj[1].st === 'ok' && cj[2].st === 'warn' && cj[3].st === 'bad', 'widening: 3.5 deg ok, 5.5 deg warn, 8 deg too steep');
  ok(Math.abs(cj[1].rec - (1 - 0.0415 * 3.5)) < 1e-9, 'widening recovery 1 − 0.0415 × 3.5 = ' + (100 * cj[1].rec).toFixed(1) + ' % (Ishikawa and Nakamura)');
  await setv('i-dt', 76.2); await setv('i-tb', 60); await p.waitForTimeout(300);
  let t = await T();
  ok(/Cone narrowing from the .* throttle at 7° per side \(rule of thumb\)/.test(t) && /K 0\.\d{3}/.test(t), 'Intake tab: a tube narrowing to the throttle shows the 7° rule of thumb and its K');
  await setv('i-tb', 90); await p.waitForTimeout(300); t = await T();
  ok(/Cone widening .* at 3\.5° per side \(good\)/.test(t) && /5° per side \(the warning limit\)/.test(t) && /3\.5° 85 %, 5° 79 %, 7° 71 %/.test(t), 'a tube widening to a bigger throttle: 3.5° good, 5° warning, recovery 85 / 79 / 71 %');
  ok(/NASA CR-2299/.test(t) && /Crane TP-410/.test(t), 'the cone caption names NASA CR-2299 and Crane TP-410');
  // Engelman band and filter labels
  ok(/Uncertainty about ±15 % uncalibrated/.test(html) && /Mariucci 2006/.test(html), 'Engelman peak: ±15 % uncalibrated, ±5 % once calibrated (Mariucci 2006)');
  ok(/Filter media area by Garrett’s rule/.test(html) && /pleat height × pleat depth × number of pleats × 2/.test(html) && !/a stricter rule than K&N’s/.test(html), 'Garrett\'s rule labelled as pleated media area, not "stricter than K&N"');
  ok(/rated at 1\.5 in of water depression \(374 Pa; K&N’s test method\)/.test(html) && !/rated at 2 in of water/.test(html), 'K&N rating 1.5 in H2O (374 Pa)');
  // printing: vacuum collapse, modulus field, seal faces, new materials
  await setv('i-fab', 'fdm'); await p.waitForTimeout(300); await setv('i-pmat', 'paht'); await setv('i-ploc', 'tube'); await p.waitForTimeout(300); t = await T();
  const v = await p.evaluate(() => { const P = window.__printTest, m = P.PRINT_MATS.find(x => x.id === 'paht'), w = P.printWall(m, { p: 0.09, D: 80, b: 0, T: 60, sf: 3, vac: true }); return { E: m.Ez, src: m.eSrc, tVac: w.tVac, tRound: w.tRound, tf: w.tf, pcr: w.vac.pcr(w.tRound) }; });
  const Ed = 2180 * 0.75 * v.tf, tExp = 80 * Math.cbrt(3 * 0.09 * (1 - 0.35 ** 2) / (2 * Ed));
  ok(v.E === 2180 && /Bambu PAHT-CF TDS/.test(v.src) && Math.abs(v.tVac - tExp) < 1e-9, 'PAHT-CF: E_z 2,180 MPa from its sheet; t ≥ D·[3p(1−ν²)/2E]^(1/3) = ' + v.tVac.toFixed(2) + ' mm on an 80 mm tube');
  ok(Math.abs(v.pcr / 0.09 - 3) < 0.01 || v.pcr / 0.09 > 3, 'the wall chosen keeps a safety factor of at least 3 on 2E/(1−ν²)(t/D)³ (' + (v.pcr / 0.09).toFixed(2) + ')');
  ok(/Vacuum collapse \(long tube\)/.test(t) && /Valid for tubes over about 10 diameters long/.test(t), 'Printing it: the vacuum-collapse row, with its long-tube validity');
  const mods = await p.evaluate(() => window.__printTest.PRINT_MATS.filter(m => m.Ez > 0).map(m => m.id + ':' + m.Ez));
  ok(mods.length >= 6, 'modulus field on ' + mods.length + ' materials with sourced values: ' + mods.join(', '));
  ok(/Printed sealing faces need machining or a coat/.test(t) && /Ra 0\.4 to 0\.8 µm/.test(t), 'printed sealing-face check (Marco Rubber, Djurović 2025)');
  const nm = await p.evaluate(() => ['petg', 'n12cf', 'pei9085', 'peek'].map(id => window.__printTest.PRINT_MATS.find(m => m.id === id)).map(m => m && m.sz > 0 && m.hdt18 > 0 && m.tmax > 0 && m.wet > 0 && m.locs && /^https?:/.test(m.src)));
  ok(nm.every(Boolean), 'new rows (PETG, nylon 12 + CF, PEI 9085, PEEK) with the solver\'s numbers and their sheets');
  await setv('i-pmat', 'n12cf'); await setv('i-ploc', 'plenum'); await p.waitForTimeout(300); t = await T();
  ok(/glass transition is 37\.5 °C/.test(t) && !/\bNaN\b|undefined/.test(t), 'nylon 12 + CF: Tg-below-service flag, renders cleanly');
  await setv('i-pmat', 'petg'); await setv('i-ploc', 'tube'); await p.waitForTimeout(300); t = await T();
  ok(/No across-layer modulus/.test(t) && !/\bNaN\b|undefined/.test(t), 'PETG (no modulus on its sheet): says the vacuum check cannot run');
  ok(/1\.5 to 2\.0 mm \(0\.060 to 0\.080 in\) on 1 to 3 in \(25 to 76 mm\)/.test(html) && /Kitplanes/.test(html), 'hose bead 1.5 to 2.0 mm (MS33660 / AS5131 via Kitplanes)');
  ok(/differences under about 3 % between cases are not proven/.test(html) && /Soriano/.test(html), 'CFD results: the error line');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  console.log(fails.length ? 'FAILS ' + fails.length : 'all passed'); await b.close(); process.exitCode = fails.length ? 1 : 0;
})();
