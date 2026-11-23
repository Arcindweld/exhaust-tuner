// Corrections 2026-11-23, item 3 (docs/CORRECTIONS_2026-11-23.md; docs/RESEARCH_GASPATH_PARTS_2026-11-23.md 1.1, 1.2, 3.1):
// the turbine-inlet pressure default 1.5 x boost (gauge) with the measured 1.3-1.8 spread and the gauge wording; the
// catalytic converter pressure-drop regression against Quadri (2008, validation/gaspath/cat_dp_quadri2008.json, within
// +/- 15 %); the ceramic open frontal area from Corning's table (substrate_geometry.csv) or the formula x 0.975.
//   cd web && node tests/turbofix_ui.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/../index.html'); await p.waitForTimeout(800);
  const V = path.join(__dirname, '..', '..', 'validation', 'gaspath');
  // turbine inlet pressure
  const tip = await p.evaluate(() => { const el = document.getElementById('i-tipk'); return { base: el.dataset.base, lab: el.closest('label').textContent, def: window.__turbo.TIPK_DEF, meas: window.__turbo.TIPK_MEAS }; });
  ok(+tip.base === 1.5 && tip.def === 1.5, 'turbine inlet pressure default 1.5 x boost (was 2)');
  ok(/gauge/.test(tip.lab) && /1\.3 to 1\.8/.test(tip.lab) && !/Bell: about 2 to 2\.5\)$/.test(tip.lab), 'label says gauge and shows the measured 1.3 to 1.8');
  const csv = fs.readFileSync(path.join(V, 'turbine_inlet_pressure.csv'), 'utf8').trim().split('\n').slice(1).filter(l => /Subaru FA24F/.test(l)).map(l => +l.split(',')[6]);
  ok(csv.length === 7 && csv.every(r => r >= tip.meas[0] && r <= tip.meas[1]) && Math.min(...csv) <= 1.5 && Math.max(...csv) >= 1.5, 'measured WRX ratios ' + csv.join(', ') + ' lie in the shown 1.3-1.8 and bracket 1.5');
  // cat dp regression (bare 400 cpsi ceramic, OFA 0.77, w 1.12 mm, 20 C air, no cones)
  const Q = JSON.parse(fs.readFileSync(path.join(V, 'cat_dp_quadri2008.json'), 'utf8'));
  const res = await p.evaluate(rows => { const P = window.__physAudit, A = 0.01; return rows.map(r => { const g = { w: 0.00112, ofa: 0.77, Asub: A, Apipe: A, len: r.L_mm / 1000, cone: 0, tC: 20 };
    const d = P.catDp(r.U_ms * A, g); return d.dpFric + d.dpFace; }); }, Q.rows);
  const errsP = Q.rows.map((r, i) => (res[i] - r.fit_Pa) / r.fit_Pa * 100);
  const worst = Math.max(...errsP.map(Math.abs));
  ok(Q.rows.length >= 25 && worst <= 15, 'catDp against Quadri 2008 fits: ' + Q.rows.length + ' rows, worst ' + worst.toFixed(1) + ' % (limit 15 %), range ' + Math.min(...errsP).toFixed(1) + ' to ' + Math.max(...errsP).toFixed(1) + ' %');
  ok(Q.rows.every((r, i) => Math.abs(res[i] - r.tool_Pa) / r.tool_Pa < 0.02), 'and the page reproduces the brief\'s own tool column within 2 %');
  // ceramic OFA from the maker table
  const sub = fs.readFileSync(path.join(V, 'substrate_geometry.csv'), 'utf8').trim().split('\n').slice(1).map(l => l.split(',')).filter(r => r[8]);
  const og = await p.evaluate(rows => rows.map(r => window.__physAudit.catGeom(+r[0], +r[1], false).ofa), sub);
  ok(sub.length === 8 && sub.every((r, i) => Math.abs(og[i] - +r[8]) < 1e-6), 'ceramic: Corning\'s published OFA for all ' + sub.length + ' rows');
  const g6 = await p.evaluate(() => { const P = window.__physAudit; return [P.catGeom(400, 6, false).ofa, P.catGeom(400, 6).ofa, P.catGeom(200, 2, true).ofa, P.catGeom(200, 2, true).ofaSrc]; });
  ok(Math.abs(g6[0] - 0.975 * g6[1]) < 1e-9, 'ceramic without a maker row: formula x 0.975 (' + g6[0].toFixed(4) + ')');
  ok(Math.abs(g6[2] - 0.9442) < 1e-3 && /approximation/.test(g6[3]), 'metal: square-cell figure, labelled an approximation');
  await p.evaluate(() => { location.hash = 'cats'; }); await p.waitForTimeout(500);
  await p.evaluate(() => { const s = document.getElementById('c-type'); s.value = 'oem600'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(400);
  ok(/Open frontal area 80\.0 %: Corning/.test(await p.$eval('#c-key', e => e.textContent)), 'Cats tab: the factory 600/4 shows Corning\'s 80.0 % open area and says so');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  console.log(fails.length ? 'FAILS ' + fails.length : 'all passed'); await b.close(); process.exitCode = fails.length ? 1 : 0;
})();
