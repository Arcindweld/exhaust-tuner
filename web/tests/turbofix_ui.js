// Corrections 2026-11-23, item 3 (docs/CORRECTIONS_2026-11-23.md; docs/RESEARCH_GASPATH_PARTS_2026-11-23.md 1.1, 1.2, 3.1):
// the turbine-inlet pressure default 1.5 x boost (gauge) with the measured 1.3-1.8 spread and the gauge wording; the
// catalytic converter pressure-drop regression against Quadri (2008, validation/gaspath/cat_dp_quadri2008.json, within
// +/- 15 %); the ceramic open frontal area from Corning's table (substrate_geometry.csv) or the formula x 0.975.
// Item 3b: a boosted build's runners from the port, the valves or the rated-power RPM (not the torque peak), copied to the
// tabs again, with the gas-speed warning; one wave run on the 2017+ RS 3 build (about 30 s to 2 min).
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
  // item 3b: a boosted build's runners, sized to the port / valves / rated-power RPM, copied to the tabs, and a wave run
  const set = (id, v) => p.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }, [id, v]);
  await p.evaluate(() => { location.hash = 'quick'; }); await p.waitForTimeout(300);
  await set('v-class', 'car'); await set('v-mode', 'veh'); await set('v-make', '');
  const rs3 = await p.$$eval('#v-pick option', os => { const x = os.find(o => /2017\+ Audi RS 3/.test(o.textContent)); return x && x.value; });
  await set('v-pick', rs3); await p.waitForTimeout(800);
  const q = await p.evaluate(() => { const Q = window.__quick, P = Q.quickParams(), r = Q.calcQuick(P); return { dp: r.header && r.header.dp, bz: r.header && r.header.bz, notes: (r.notes || []).map(n => n.t).join(' | '), f: document.getElementById('f-dp')._b, h: document.getElementById('h-dp')._b }; });
  ok(q.bz && q.bz.basis === 'rated' && Math.abs(q.bz.id - 40.6) < 1, 'RS 3 (no port size): runner bore ' + (q.bz && q.bz.id.toFixed(1)) + ' mm from the bore rule at the rated-power 5,850 RPM (was 22 mm from the 1,700 torque peak)');
  ok(q.dp > 35 && Math.abs(q.f - q.dp) < 0.01 && Math.abs(q.h - q.dp) < 0.01, 'the build\'s ' + (q.dp || 0).toFixed(1) + ' mm primary is copied to the 4-Stroke and Headers tabs');
  ok(/port match ± one tube size/.test(q.notes) && /no measured error band/.test(q.notes) && /in \(\d+\.\d mm\)/.test(q.notes), 'Quick note: port match ± one tube size, no measured error band, both units');
  const mach = await p.evaluate(() => { const Q = window.__quick, P = Object.assign(Q.quickParams(), { portEx: 22 }), r = Q.calcQuick(P); return { b: r.header.bz, n: r.notes.map(x => x.t).join(' | ') }; });
  ok(mach.b.basis === 'port' && mach.b.mach > 0.6 && /this tool’s own threshold, not from a source/.test(mach.n), 'a 22 mm port gives the gas-speed warning (Mach ' + mach.b.mach.toFixed(2) + '), its threshold labelled unsourced');
  const big = await p.evaluate(() => { const Q = window.__quick, r = Q.calcQuick(Object.assign(Q.quickParams(), { portEx: 43 })); return [r.header.bz.mach, r.notes.some(x => /Mach/.test(x.t) && /choke/.test(x.t))]; });
  ok(big[0] < 0.6 && !big[1], 'a 43 mm runner: Mach ' + big[0].toFixed(2) + ', no warning');
  const vb = await p.evaluate(() => { const Q = window.__quick, r = Q.calcQuick(Object.assign(Q.quickParams(), { portEx: NaN, vEx: 31, lEx: NaN, valves: 4 })); return r.header.bz; });
  ok(vb.basis === 'valve' && Math.abs(vb.id - 31 * Math.SQRT2) < 0.1, 'valve basis: two 31 mm exhaust valves at a quarter-diameter lift give ' + vb.id.toFixed(1) + ' mm');
  // the wave run on the RS 3 build's 4-Stroke tab returns a result (it returned none on the 22 mm tube)
  const t0 = Date.now();
  const wr = await p.evaluate(() => window.__legal.job([5800], 'wot'));
  ok(!wr.err && wr.spl && wr.rpm === 5800, 'RS 3: the wave model returns a result at 5,800 RPM full throttle with the new primary (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s) ' + JSON.stringify(wr));
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  console.log(fails.length ? 'FAILS ' + fails.length : 'all passed'); await b.close(); process.exitCode = fails.length ? 1 : 0;
})();
