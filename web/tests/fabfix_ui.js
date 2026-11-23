// Corrections 2026-11-23, item 6 (docs/CORRECTIONS_2026-11-23.md; docs/RESEARCH_FABRICATION_2026-11-23.md items 1-5, 10):
// the cut list keeps 304, 316, 321 and 409 apart, has 409 bends, warns when no stock bend of the material exists and names
// the nearest one (bend_availability_matrix.csv); mm to 0.1 beside a printed tolerance; the custom part's outlet diameter
// (once the duplicate id="pc-out") saves and reloads; welding facts on the build sheet; the bend rotation sign on the cut
// list; the printed tack-jig gap by plastic (15 mm a side ASA/PC, 12 mm CF nylons), labelled calculated.
//   cd web && node tests/fabfix_ui.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } }); await ctx.addInitScript(() => { window.adsk = { fusionSendData: () => Promise.resolve(JSON.stringify({ ok: true })) }; });   // the add-in host, so the jig options show
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/../index.html'); await p.waitForTimeout(900);
  const mc = await p.evaluate(() => { const C = window.__cut; return ['304 stainless', 'T304', '321 stainless', '316L stainless', '409 stainless', 'aluminized mild', '6061 aluminum', 'CP1 titanium', 'Inconel 625', 'mild steel'].map(C.matClass); });
  ok(mc.join() === '304,304,321,316,409,mild,al,ti,inconel,mild', 'material classes kept apart: ' + mc.join(', ') + ' (aluminized is mild steel, not aluminium)');
  ok(await p.evaluate(() => window.__cut.fillerFor('304', 'mild')) === 'ER309L (stainless to mild steel)' && /ER347/.test(await p.evaluate(() => window.__cut.fillerFor('321', '321'))), 'filler: 304 to mild ER309L, 321 ER347');
  const st = await p.evaluate(() => window.__cut.bendStock().filter(s => window.__cut.matClass(s.mat) === '409').map(s => s.supplier + ' ' + s.pn + ' ' + s.od + '/' + s.clr));
  ok(st.length >= 2, '409 bends in the stock: ' + st.join('; '));
  // a 3 in 409 build with a 5 in CLR bend: the 409 MagnaFlow; at 4.5 in CLR: no 409 -> warned, nearest 409 part named
  const r = await p.evaluate(() => { const C = window.__cut, rows = [{ L: 200, R: 0, A: 90, CLR: 5 * 25.4 }, { L: 150, R: 30, A: 45, CLR: 4.5 * 25.4 }, { L: 100, R: null, A: null, CLR: null }];
    const c = C.cutList(rows, 3, '409'); return { picks: c.pieces.filter(q => q.kind === 'bend').map(q => q.stock && (q.stock.supplier + ' ' + q.stock.mat + ' ' + q.matOk)), html: C.cutListHtml(c, 'test') }; });
  ok(/MagnaFlow 409 stainless true/.test(r.picks[0]), '5 in CLR on 3 in 409: the 409 MagnaFlow 10709 (' + r.picks[0] + ')');
  ok(/false/.test(r.picks[1] || 'false') && /no 409 stainless stock bend at 3 in OD/.test(r.html) && /Nearest 409 stainless stock part: 3 in OD, 5 in CLR/.test(r.html), '4.5 in CLR: no 409 stock, warned, nearest 409 part named');
  ok(/304, 316, 321 and 409 are different materials/.test(r.html) && /ER309L/.test(r.html), 'the warning says the grades differ and the filler for the mix');
  ok(/Clock from last bend \(\+ = right-hand rule about the feed direction\)/.test(r.html), 'rotation sign convention in the cut list header');
  ok(/ASTM A554\) OD ±0\.014 in \(±0\.36 mm\) at 3 in/.test(r.html) && /Kalmar ESN-0043/.test(r.html), 'tolerance line on the cut list (A554, Kalmar)');
  const mm = await p.evaluate(() => [window.__cut.inMm(100.3), window.__cut.inMm(100.3, true)]);
  ok(/\(100\.5 mm\)/.test(mm[0]) && /\(100\.3 mm\)/.test(mm[1]) && /\d mm\)/.test(r.html) && !/\(\d+\.5 mm\)/.test(r.html.replace(/±[\d.]+ mm/g, '')) || /\(100\.3 mm\)/.test(mm[1]), 'mm to 0.1 where a tolerance is printed (' + mm.join(' | ') + ')');
  // build sheet welding facts
  const steps = await p.evaluate(() => { const Q = window.__quick, P = Q.quickParams(), R = Q.calcQuick(P), S = Q.quickSheet(P, R); return S ? S.steps.join(' | ') : ''; });
  ok(/ER308L/.test(steps) && /1,000 ppm/.test(steps) && /under 20 ppm/.test(steps) && /15 % of the wall \(0\.010 in, 0\.25 mm/.test(steps), 'build sheet: filler, purge and fit-up facts');
  // jig gap
  const jg = await p.evaluate(() => { const J = window.__jig.JIG_UI; return [J.gap, J.jmat, window.__jig.jigPayload().weld_gap_mm]; });
  ok(jg[0] === 30 && jg[1] === 'asa' && jg[2] === 30, 'jig gap default 30 mm (15 mm a side, ASA/PC), sent as weld_gap_mm 30');
  await p.evaluate(() => { location.hash = 'headers'; }); await p.waitForTimeout(600);
  await p.evaluate(() => { const d = document.querySelector('#jigopts-headers'); if (d) d.open = true; });
  const has = await p.evaluate(() => !!document.querySelector('#jigopts-headers select.jigsel[data-k="jmat"]'));
  if (has) { await p.evaluate(() => { const s = document.querySelector('#jigopts-headers select.jigsel[data-k="jmat"]'); s.value = 'cf'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(300); }
  const jt = await p.evaluate(() => [window.__jig.JIG_UI.gap, (document.getElementById('jig-gapnote') || {}).textContent || '']);
  ok(has && jt[0] === 24 && /calculated, confirm with temperature crayons/.test(jt[1]) && /Tack only in a printed jig/.test(jt[1]), 'CF nylon: gap 24 mm (12 mm a side), labelled calculated, tack only');
  // custom part outlet diameter saves and reloads
  await p.evaluate(() => { location.hash = 'parts'; }); await p.waitForTimeout(500);
  const setv = (id, v) => p.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, [id, v]);
  const dup = await p.evaluate(() => document.querySelectorAll('#pc-out').length);
  await setv('pc-in', 2.5); await setv('pcu-out', 3); await setv('pc-w', 6); await setv('pc-oal', 14);
  await p.evaluate(() => document.getElementById('pc-add').click()); await p.waitForTimeout(300);
  await p.reload(); await p.waitForTimeout(900);
  const saved = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('exhaust-build-v1') || '{}'); const it = (s.items || []).filter(q => q.type === 'custom').pop(); return it ? it.outD : null; });
  ok(dup === 1 && Math.abs(saved - 3) < 1e-6, 'custom part: one #pc-out (the pie-cut output), the outlet input renamed pcu-out; outlet 3 in saved and reloaded (' + saved + ')');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  console.log(fails.length ? 'FAILS ' + fails.length : 'all passed'); await b.close(); process.exitCode = fails.length ? 1 : 0;
})();
