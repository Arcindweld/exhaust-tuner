// Every tab shows the Quick build's numbers (usability round 1, docs/USABILITY_ROUND1_2026-11-23.md).
// Before, each tab opened on its own example values until "Fill in every tab" was pressed: on the default V8 the primary
// read 39.9 in on Quick and 28.4 in on Headers and 4-Stroke, and the drone tone 55, 147, 144 and 73 Hz on four tabs.
// For the default page and three stock vehicles (a V8, the parallel twin, a four), in both unit systems, with no button
// pressed: the primary length and its tuning RPM agree on Quick, Headers and 4-Stroke; the strongest tone at cruise
// (the drone tone) agrees on Quick, Sound and Mufflers; the Cats tab labels its figure as the firing rate into each
// converter (a different quantity), gives it as cylinders per pipe x cruise / 120, and names the drone tone beside it.
// Then the override rules: a field typed on a tab keeps its value, is marked, and one click puts the build's value back;
// a Quick change moves the other fields and leaves the typed one; a project load keeps its saved values.
// Run from web/: node tests/consistency_ui.js
const { chromium } = require('playwright');
const { reads, settle } = require('./settle');
(async () => {
  const t0 = Date.now();
  const b = await chromium.launch(); let fails = 0; const errs = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
  const pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); reads(pg);
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + process.cwd() + '/index.html'); await settle(pg);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await settle(pg); };
  const pick = async (cls, make, re) => {
    await chg('v-mode', 'veh'); await chg('v-class', cls);
    const mk = await pg.evaluate(m => [...document.getElementById('v-make').options].find(o => new RegExp(m).test(o.value)).value, make); await chg('v-make', mk);
    const v = await pg.evaluate(r => { const o = [...document.getElementById('v-pick').options].find(o => new RegExp(r).test(o.text)); return o ? o.value : null; }, re);
    if (v == null) throw new Error('no preset ' + re); await chg('v-pick', v);
  };
  const tab = async t => { await pg.evaluate(t => { location.hash = t; }, t); await settle(pg); };
  const figs = key => pg.evaluate(k => [...document.querySelectorAll('#' + k + ' .fig')].map(f => ({ l: f.querySelector('.fl').innerText.trim(), v: f.querySelector('.fv').innerText.replace(/\s+/g, ''), a: f.querySelector('.fa').innerText.trim() })), key);
  const text = id => pg.evaluate(id => document.getElementById(id).innerText, id);
  const num = s => s == null ? NaN : +String(s).replace(/,/g, '');

  async function read() {
    const R = {};
    await tab('quick');
    let f = await figs('q-key'), x = f.find(z => /^(Primary length|Header pipe length)$/.test(z.l));
    R.q = { len: x && x.v + ' ' + x.a.replace(/ · .*/, ''), rpm: x && num((x.a.match(/tuned for ([\d,]+) RPM/) || [])[1]) };
    let t = await text('q-details'), m = t.match(/At a ([\d,]+) RPM cruise the strongest exhaust tone is about (\d+) Hz \(([\d.]+)× crank speed\)/);
    R.q.cruise = m && num(m[1]); R.q.hz = m && +m[2]; R.q.ord = m && m[3];
    await tab('headers'); f = await figs('h-key'); x = f.find(z => z.l === 'Runner length');
    R.h = { len: x && x.v + ' ' + x.a.replace(/ · .*/, ''), rpm: x && num((x.a.match(/tuned for ([\d,]+) RPM/) || [])[1]) };
    await tab('four-stroke'); f = await figs('four-key'); x = f.find(z => /^(Primary|Header) (tube )?length$/.test(z.l));
    R.f = { len: x && x.v + ' ' + x.a.replace(/ · .*/, ''), rpm: x && num((x.a.match(/tuned for ([\d,]+) RPM/) || [])[1]) };
    await tab('sound'); f = await figs('sound-key'); x = f.find(z => z.l === 'Strongest tone at cruise');
    R.s = { hz: x && parseFloat(x.v), ord: x && (x.a.match(/^([\d.]+)×/) || [])[1], cruise: x && num((x.a.match(/at ([\d,]+) RPM/) || [])[1]) };
    await tab('mufflers'); t = await text('panel-muf'); m = t.match(/cancel the (\d+) Hz tone/);
    R.m = { hz: m && +m[1], field: num(await pg.inputValue('#m-f')) };
    await tab('cats'); f = await figs('c-key'); x = f.find(z => z.l === 'Quieter at cruise'); t = await text('c-details');
    const d = t.match(/Drone tone, from the Quick build\s+(\d+) Hz at ([\d,]+) RPM/);
    R.c = { label: x && x.a, rate: x && num((x.a.match(/at (\d+) Hz/) || [])[1]), drone: d && +d[1], cyl: num(await pg.inputValue('#c-cyl')), count: +(await pg.inputValue('#c-count')), cruise: num(await pg.inputValue('#c-cruise')) };
    R.own = await pg.evaluate(() => window.__blink.own());
    return R;
  }
  function check(name, R) {
    ok(R.q.len && R.q.len === R.h.len && R.q.len === R.f.len, name + ': primary length the same on Quick, Headers and 4-Stroke (' + [R.q.len, R.h.len, R.f.len].join(' / ') + ')');
    ok(R.q.rpm > 0 && R.q.rpm === R.h.rpm && R.q.rpm === R.f.rpm, name + ': tuned RPM the same on the three length tiles (' + [R.q.rpm, R.h.rpm, R.f.rpm].join(' / ') + ')');
    ok(R.q.hz > 0 && R.q.hz === R.s.hz && R.q.ord === R.s.ord && R.q.cruise === R.s.cruise, name + ': drone tone (strongest tone at cruise) the same on Quick and Sound (' + R.q.hz + ' Hz ' + R.q.ord + '× at ' + R.q.cruise + ' / ' + R.s.hz + ' Hz ' + R.s.ord + '× at ' + R.s.cruise + ')');
    ok(R.q.hz === R.m.hz && R.q.hz === R.m.field, name + ': and on Mufflers, the tone its resonator cancels (' + R.m.hz + ' Hz, field ' + R.m.field + ')');
    const fr = Math.round(R.c.cyl / R.c.count * R.c.cruise / 120);
    ok(/each pipe’s firing rate/.test(R.c.label) && R.c.rate === fr && R.c.cruise === R.q.cruise, name + ': Cats labels its figure as the firing rate into each converter, ' + R.c.cyl + ' cylinders / ' + R.c.count + ' × ' + R.c.cruise + ' RPM / 120 = ' + fr + ' Hz (' + R.c.rate + ')');
    ok(R.c.drone === R.q.hz, name + ': and names the drone tone from the Quick build beside it (' + R.c.drone + ' Hz)');
    ok(R.own.length === 0, name + ': no field reads as the builder\'s own (' + R.own.join(', ') + ')');
  }
  const cases = [['the default page (small-block V8)', null], ['2018-20 Mustang GT (V8)', ['car', '^Ford$', '2018–20 Ford Mustang GT']],
    ['2021-24 Aprilia RS 660 (parallel twin)', ['bike', '^Aprilia$', '2021–24 Aprilia RS 660']], ['1990-93 Miata (inline four)', ['car', '^Mazda$', '1990–93 Mazda MX-5 Miata NA']]];
  const seen = {};
  for (const [name, p] of cases) {
    if (p) { await tab('quick'); await pick(...p); }
    for (const u of ['imp', 'met']) {
      await pg.click(u === 'imp' ? '#u-imp' : '#u-met'); await settle(pg);
      const R = await read(); check(name + ', ' + u, R); seen[name + u] = R;
    }
    const a = seen[name + 'imp'], m = seen[name + 'met'];
    ok(a.q.rpm === m.q.rpm && a.q.hz === m.q.hz && /in .* mm$/.test(a.q.len) && /mm .* in$/.test(m.q.len) && parseFloat(a.q.len) === parseFloat(m.q.len.split(' ').slice(-2)[0]), name + ': the same build in both units, each tile in both (' + a.q.len + ' | ' + m.q.len + ')');
  }
  const hzOf = k => seen[k + 'imp'].q.hz;
  // (workshop round 2026-11-24) 39.9 in (1012 mm) at 4,760 rpm before; the all-round tuning without a torque figure is now
  // (0.77 + 1) ÷ 2 = 0.885 × power RPM (the verified presets' median torque ratio, validation/source-audit/pass2_torque_ratio.csv)
  ok(hzOf('the default page (small-block V8)') === 55 && seen['the default page (small-block V8)imp'].h.len === '38.2in 969 mm', 'default page: 38.2 in (969 mm) and 55 Hz on every tab that shows them (was 28.4 in on Headers, 147 / 144 / 73 Hz)');

  // the override rules, on the Miata
  await pg.click('#u-imp'); await settle(pg);
  await tab('headers'); const bRpm = num(await pg.inputValue('#h-rpm'));
  await pg.fill('#h-rpm', '7500'); await settle(pg);
  let st = await pg.evaluate(() => ({ own: window.__blink.own(), bov: !!document.querySelector('#h-rpm').closest('label.bov'), mark: (document.querySelector('#h-rpm').closest('label').querySelector('.bovx') || {}).innerText || '', bar: document.querySelector('#panel-headers .bovbar').innerText }));
  ok(st.own.length === 1 && st.own[0] === 'h-rpm' && st.bov && /Your value\. The build gives [\d,]+ rpm/.test(st.mark) && /1 field here is your own/.test(st.bar), 'a typed Headers RPM reads as the builder\'s own, is marked and counted (' + st.mark.replace(/\s+/g, ' ') + ' | ' + st.bar.slice(0, 40) + ')');
  let h = await figs('h-key'); ok(/tuned for 7,500 RPM/.test(h[0].a), 'the Headers tile follows the typed RPM and says so (' + h[0].a + ')');
  await tab('quick'); await chg('q-rpm', '7000'); await settle(pg);
  ok(num(await pg.inputValue('#h-rpm')) === 7500 && num(await pg.inputValue('#f-rpm')) !== bRpm, 'a Quick change moves the 4-Stroke tab and leaves the typed Headers RPM (' + await pg.inputValue('#h-rpm') + ', 4-Stroke ' + await pg.inputValue('#f-rpm') + ')');
  await tab('headers'); await pg.click('#panel-headers button[data-bovuse="h-rpm"]'); await settle(pg);
  st = await pg.evaluate(() => ({ own: window.__blink.own(), h: document.getElementById('h-rpm').value, f: document.getElementById('f-rpm').value, bar: document.querySelector('#panel-headers .bovbar').innerText }));
  ok(st.own.length === 0 && st.h === st.f && /Filled in from the Quick build/.test(st.bar), 'one click puts the build\'s RPM back (' + st.h + ' = ' + st.f + ')');
  // a project keeps its saved values
  await chg('h-evocls', 'card'); ok(await pg.isVisible('#h-evo'), 'the cam pick-list shows the exhaust-opening field for a cam card'); await pg.fill('#h-evo', '72'); await settle(pg);
  const snap = await pg.evaluate(() => window.__proj.snapshot('consistency'));
  await tab('quick'); await pick('car', '^Ford$', '2018–20 Ford Mustang GT');
  ok(num(await pg.inputValue('#h-evo')) === 72, 'a vehicle picked after a typed exhaust opening keeps it (' + await pg.inputValue('#h-evo') + ')');
  await pg.evaluate(s => window.__proj.apply(s), snap); await settle(pg);
  st = await pg.evaluate(() => ({ own: window.__blink.own(), evo: document.getElementById('h-evo').value, cls: document.getElementById('h-evocls').value, q: document.getElementById('q-disp')._b }));
  ok(st.evo === '72' && st.own.length === 1 && st.own[0] === 'h-evo' && st.cls === 'card', 'a loaded project keeps its saved values; the one it typed reads as its own, and the cam pick-list says cam card (' + st.evo + ', ' + st.own.join(',') + ', ' + st.cls + ')');
  // "Reset every tab to this build" puts the build's value everywhere
  await tab('quick'); await pg.click('button[data-qapply]'); await settle(pg);
  st = await pg.evaluate(() => ({ own: window.__blink.own(), evo: document.getElementById('h-evo').value, msg: document.getElementById('q-applied').textContent }));
  ok(st.own.length === 0 && st.evo === '60' && /Every tab now uses this build/.test(st.msg), 'Reset every tab puts the build back in the typed fields too (' + st.evo + ')');

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log((fails ? fails + ' FAILED' : 'ALL PASS') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s'); process.exit(fails ? 1 : 0);
})();
