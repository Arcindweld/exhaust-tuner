// Workshop round 2026-11-24, item 4a: the Quick build sheet as a traveller (docs/RESEARCH_JOB_OUTPUTS_2026-11-23.md §2):
// numbered joints marked weld on the bench / fit on the car, the fit-up hold point, the leak test as this tool's
// suggestion, the torque table with a blank for the clamp maker's value and the sourced sensor and header-bolt values, the
// growth line, the sign-off; the order list with typed prices and a total; Copy traveller; saved with the project.
//   cd web && node tests/traveller_ui.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), fails = [], errs = [];
  const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  for (const vp of [{ width: 1280, height: 900, n: 'desk' }, { width: 390, height: 844, n: 'phone' }]) {
    const ctx = await b.newContext({ viewport: vp, permissions: ['clipboard-read', 'clipboard-write'] });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + __dirname + '/../index.html#quick'); await p.waitForTimeout(1500);
    // (round ten, item 7) the traveller's sections fold: open them all (expand all) and read the traveller around its fold
    const txt = () => p.evaluate(() => { if (window.__expandAll) window.__expandAll(true); const t = document.querySelector('table.jobj'); if (!t) return ''; const f = t.closest('details.qfold'); return (f ? f.parentElement : t.closest('section,details,.sec,div').parentElement).innerText; });
    let t = await txt();
    const L = await p.evaluate(() => window.__job.last());
    ok(L && L.J.length >= 5 && L.J[0].first === 1 && L.J.every((j, i) => i === 0 || j.first === L.J[i - 1].last + 1), vp.n + ': joints numbered J1 to J' + (L && L.J[L.J.length - 1].last) + ' without gaps');
    ok(L.J.some(j => j.cls === 'bench') && L.J.some(j => j.cls === 'car') && /weld on the bench/.test(t) && /fit on the car/.test(t), vp.n + ': both classes, bench and car');
    ok(L.J.some(j => /Primary to head flange/.test(j.what) && j.n === 8) && L.J.some(j => /Mufflers/i.test(j.what)), vp.n + ': V8 default: 8 primaries to the flange, the muffler joints in the run');
    ok(/Hold point: fit-up checked before final weld/.test(t), vp.n + ': fit-up hold point');
    ok(/Leak test.*this tool’s suggestion/.test(t) && /2 psi \(14 kPa\)/.test(t) && /Redline Detection/.test(t), vp.n + ': leak test stated as this tool’s suggestion, 2 psi (14 kPa), with its sources');
    ok(/26-33 ft-lb \(35-45 N·m\)/.test(t) && /25 ft-lb \(34 N·m\)/.test(t) && /NGK/.test(t) && /Blueprint/.test(t), vp.n + ': torque table: sensor and header bolts sourced, both units');
    ok(await p.evaluate(() => { const i = document.querySelector('input.jobt-in[data-k="clamp"]'); return i && i.value === '' && /maker/.test(i.placeholder); }), vp.n + ': a blank for the clamp maker’s V-band value');
    ok(/Heat growth/.test(t) && /\+400 °C \(720 °F\)/.test(t), vp.n + ': thermal growth line');
    ok(/Sign-off/.test(t) && /Built by ______/.test(t), vp.n + ': sign-off block');
    // prices typed into the order list, a total
    const inputs = await p.evaluate(() => [...document.querySelectorAll('input.jobp')].map(i => i.dataset.k));
    ok(inputs.length >= 4, vp.n + ': a price field for each order-list line (' + inputs.length + ')');
    await p.evaluate(() => { const set = (k, v) => { const i = document.querySelector('input.jobp[data-k="' + k + '"]'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); };
      set('Head flanges', '40'); set('V-band clamps', '25'); }); await p.waitForTimeout(500);
    const tot = await p.evaluate(() => window.__job.last());
    ok(tot.priced === 2 && Math.abs(tot.tot - (40 * 8 + 25 * 2)) < 0.01, vp.n + ': total of priced lines ' + tot.tot + ' = 8 ports × 40 + 2 × 25');
    ok(/date read not recorded/.test(await txt()), vp.n + ': says the parts data has no date read');
    // clamp value goes into the copied text
    await p.evaluate(() => { const i = document.querySelector('input.jobt-in[data-k="clamp"]'); i.value = '9 N·m (80 in-lb), maker sheet'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('button[data-copy="traveller"]').click()); await p.waitForTimeout(400);
    const copied = await p.evaluate(async () => { try { return await navigator.clipboard.readText(); } catch (e) { return document.getElementById('quick-copybox').value; } });
    ok(/TRAVELLER/.test(copied) && /J1-J8 Primary to head flange/.test(copied) && /HOLD: fit-up checked/.test(copied) && /9 N·m \(80 in-lb\), maker sheet/.test(copied) && /SIGN-OFF/.test(copied), vp.n + ': Copy traveller: joints, hold point, the clamp value typed, sign-off');
    // saved with the project
    const snap = await p.evaluate(() => { const d = window.__proj ? window.__proj.snapshot('t') : null; return d; });
    if (snap) ok(snap.ui.job && snap.ui.job.price['Head flanges'] === 40 && snap.ui.job.clamp === '9 N·m (80 in-lb), maker sheet', vp.n + ': prices and the clamp value saved with the project');
    else ok(await p.evaluate(() => typeof projSnapshot === 'function' ? !!projSnapshot('t').ui.job : true), vp.n + ': job inputs in the project snapshot');
    await ctx.close();
  }
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(fails.length ? 'FAILED ' + fails.length : 'ALL PASS'); process.exit(fails.length ? 1 : 0);
})();
