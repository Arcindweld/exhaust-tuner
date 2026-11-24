// Usability round three (docs/USABILITY_ROUND3_2026-11-24.md, from docs/USABILITY_AUDIT_3_2026-11-24.md sections 3 and 5).
// One page per part. No part runs the wave model except "fix" (the street test, about 30 to 60 s on a slow 2-core PC).
// Run from web/: node tests/ux5_ui.js index.html   (add a part name to run one part: node tests/ux5_ui.js index.html conv)
const { chromium } = require('playwright');
const { reads, settle } = require('./settle');
const path = require('path');
const FILE = path.resolve(process.argv[2] || 'index.html'), ONLY = process.argv[3] || '';
(async () => {
  const t0 = Date.now();
  const b = await chromium.launch(); let fails = 0;
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (hash, w) => {
    const pg = await (await b.newContext({ viewport: { width: w || 1280, height: 900 } })).newPage(); reads(pg); pg.errs = [];
    pg.on('pageerror', e => pg.errs.push(e.message));
    await pg.goto('file://' + FILE + (hash ? '#' + hash : '')); await settle(pg); return pg; };
  const pick = (pg, s) => pg.evaluate(s => { const P = window.__presets, i = P.VEH.findIndex(x => x.name.includes(s)); if (i < 0) throw new Error('no preset ' + s);
    const v = P.VEH[i], cls = document.getElementById('v-class'); cls.value = ['bike', 'bikec', 'mx', 'bike2t'].includes(v.g) ? 'bike' : 'car'; cls.dispatchEvent(new Event('change', { bubbles: true }));
    const pk = document.getElementById('v-pick'); pk.value = String(i); pk.dispatchEvent(new Event('change', { bubbles: true })); }, s).then(() => settle(pg));
  const set = (pg, id, v) => pg.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, [id, v]).then(() => settle(pg));
  const text = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : ''; }, sel);
  const go = (pg, h) => pg.evaluate(h => { location.hash = h; }, h).then(() => settle(pg));
  const part = n => !ONLY || ONLY === n;
  const done = async pg => { ok(pg.errs.length === 0, 'no page errors' + (pg.errs.length ? ': ' + pg.errs.join(' | ') : '')); await pg.close(); };

  // 1. (audit change 8) a converter-equipped street car: the sheet never prints a converter position it cannot know, and
  //    the crossover goes after the converters
  if (part('conv')) {
    const pg = await open('quick');
    await pick(pg, 'Camaro SS (LT1)');
    const rows = await pg.$$eval('ol.sheet > li', ls => ls.map(l => ({ name: l.dataset.part, at: l.dataset.at, t: l.innerText })));
    const ci = rows.findIndex(o => /^Catalytic converters/.test(o.name)), xi = rows.findIndex(o => /^(H-pipe|X-pipe)/.test(o.name));
    const c = rows[ci] || { t: '' }, x = rows[xi] || { t: '' };
    ok(ci >= 0 && /at the factory position: measure it before you cut/.test(c.t) && !/starts/.test(c.t) && c.at === '', 'the converters are "at the factory position: measure it before you cut", with no distance (' + c.t.slice(0, 90).replace(/\n/g, ' ') + '…)');
    ok(/within 3 in \(76 mm\) of the factory one/.test(c.t), 'and the same line keeps the 3 in (76 mm) replacement rule');
    ok(xi > ci && /right after the converter outlets/.test(x.t) && !/starts/.test(x.t), 'the crossover is listed after the converters and placed relative to them (' + x.t.slice(0, 120).replace(/\n/g, ' ') + '…)');
    const all = await text(pg, '#q-details');
    ok(!/67 15\/16/.test(all) && !/converters go in this run/.test(all), 'no made-up converter distance anywhere on the build sheet');
    const st = await pg.$$eval('ol.steps > li', ls => ls.map(l => l.textContent));
    const sm = st.findIndex(t => /Measure where the factory converters sit/.test(t)), sx = st.findIndex(t => /right after the converter outlets/.test(t));
    ok(sm >= 0 && sx > sm, 'the build order measures the factory converters first, then sets the crossover after them');
    const copy = await pg.evaluate(() => { const r = window.__quick, p = r.quickParams(); return r.sheetText(r.quickSheet(p, r.calcQuick(p))); });
    ok(/at the factory position/.test(copy) && /right after the converter outlets/.test(copy) && !/67 15\/16/.test(copy), 'the copied build sheet says the same');
    // the pre-1975 car keeps its crossover distance (no converters to measure)
    await pick(pg, 'Camaro SS 350');
    const r2 = await pg.$$eval('ol.sheet > li', ls => ls.map(l => ({ name: l.dataset.part, t: l.innerText })));
    const x2 = r2.find(o => /^(H-pipe|X-pipe)/.test(o.name)) || { t: '' };
    ok(!r2.some(o => /^Catalytic/.test(o.name)) && /starts .* from the head flange/.test(x2.t), 'a 1967 car has no converter row and keeps the crossover distance');
    await done(pg);
  }

  // 2. (audit change 9) "None, test pipe" on a street car that came with converters is caught at the top of the legal check
  if (part('testpipe')) {
    const pg = await open('quick');
    await pick(pg, 'Camaro SS (LT1)');
    await go(pg, 'cats');
    ok(!(await pg.$('[data-emis="testpipe"]')), 'with a converter type picked there is no test-pipe flag');
    await set(pg, 'c-type', 'none');
    const r = await pg.evaluate(() => { const f = document.querySelector('[data-emis="testpipe"]'), l = document.querySelector('[data-emis="line"]');
      const prev = f && f.previousElementSibling, first = !!f && (!prev || /^(SUMMARY|H2|H3|H4)$/.test(prev.tagName));
      return { t: f ? f.innerText : '', first, prev: prev ? prev.tagName + ' ' + prev.className : '', before: !!(f && l && (f.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING)), cls: f ? f.className : '' }; });
    ok(/tampering under federal law/.test(r.t) && /Information, not legal advice/.test(r.t) && /EPA tampering policy 2020/.test(r.t) && /bad/.test(r.cls), 'the legal check flags it plainly, with its source (' + r.t.slice(0, 80) + '…)');
    ok(r.first && r.before, 'and it is the first thing in the legal check, above the zone answer (' + (r.prev || 'first child') + ')');
    ok(/built from new purely for competition/.test(r.t) && !/off-road|race and show builds are outside/i.test(r.t), 'the only exemption named is the one already on the Cats tab');
    const cmp = await text(pg, '#c-details');
    ok(/not as a build choice/.test(cmp) && /No converter \(test pipe\) \(for comparison only/.test(cmp), 'the Cats tab says the setting is for comparison, not a build choice');
    await go(pg, 'quick');
    const trav = await pg.evaluate(() => { const e = document.querySelector('[data-emis="trav-testpipe"]'); return e ? e.innerText : ''; });
    ok(/tampering under federal law/.test(trav), 'the Quick traveller\'s emissions job sheet says it too, so the job sheet never shows it as a normal street build');
    await pick(pg, 'Camaro SS 350');
    await go(pg, 'cats');
    ok(!(await pg.$('[data-emis="testpipe"]')), 'a 1967 car built without converters gets no tampering flag for "None"');
    await done(pg);
  }

  // 3. (audit change 7) a pre-1975 car: the Cats tab and the Mufflers budget count no converters, the calculator stays
  if (part('pre75')) {
    const pg = await open('quick');
    await pick(pg, 'Camaro SS 350');
    await go(pg, 'cats');
    const k = await text(pg, '#c-key');
    ok(/Converters on this car: 0/.test(k) && /built without/.test(k) && /1967/.test(k), 'the Cats tab says 0 converters, built without them (' + k.slice(0, 80).replace(/\n/g, ' ') + '…)');
    ok(!/0\.89 psi|6\.1 kPa/.test(k) && /Back pressure added\s*0/.test(k), 'and its back pressure tile reads 0, not 0.89 psi (6.1 kPa)');
    const det = await text(pg, '#c-details');
    ok(/If you add converters/.test(det) && /Flow and back pressure at peak power/.test(det), 'the calculator is still there, for converters the user chooses to add');
    await go(pg, 'mufflers');
    let cat = await pg.evaluate(() => { const r = document.querySelector('#m-bud-tab tr[data-k="cat"]'); return r ? r.innerText : ''; });
    ok(/none \(built without them\)/.test(cat) && /0\.00 psi/.test(cat), 'the Mufflers budget counts none (' + cat.replace(/\s+/g, ' ') + ')');
    await go(pg, 'cats');
    await pg.click('button[data-catadd="1"]'); await settle(pg);
    const k2 = await text(pg, '#c-key');
    ok(/Converters you add/.test(k2) && /psi/.test(k2), 'one tap works out converters the user adds');
    await go(pg, 'mufflers');
    cat = await pg.evaluate(() => { const r = document.querySelector('#m-bud-tab tr[data-k="cat"]'); return r ? r.innerText : ''; });
    ok(/the Cats tab’s figure/.test(cat) && !/0\.00 psi/.test(cat), 'and the budget then counts them');
    await done(pg);
  }

  // 4. (audit changes 20, 21) the budget: one converter figure on both tabs, the build's muffler, one plain line first
  if (part('budget')) {
    const pg = await open('quick');
    await pick(pg, 'Camaro SS (LT1)');
    await go(pg, 'cats');
    const tile = await pg.evaluate(() => { const f = [...document.querySelectorAll('#c-key .fig')].find(e => /Back pressure added/.test(e.innerText)); return f ? f.innerText.replace(/\s+/g, ' ') : ''; });
    const m = tile.match(/([\d.]+) ?psi/), kpa = tile.match(/([\d.]+) kPa/);
    await go(pg, 'mufflers');
    const b = await pg.evaluate(() => { const s = [...document.querySelectorAll('#m-details .sec')].find(e => /Back-pressure budget/.test(e.innerText)); const d = document.getElementById('m-bud-method');
      const vis = s ? s.innerText : ''; const cat = document.querySelector('#m-bud-tab tr[data-k="cat"]'), muf = document.querySelector('#m-bud-tab tr[data-k="muf"]');
      return { vis, open: d ? d.open : null, inner: d ? d.textContent : '', cat: cat ? cat.innerText : '', muf: muf ? muf.innerText : '', lead: (document.getElementById('m-bud-lead') || {}).innerText || '', first: s ? (s.querySelector('h3 + *') || {}).id : '' }; });
    const bc = b.cat.match(/([\d.]+) psi \(([\d.]+) kPa\)/);
    ok(m && kpa && bc && +bc[1] === +m[1] && Math.abs(+bc[2] - +kpa[1]) < 0.06, 'the budget quotes the Cats tab\'s converter figure (' + (m ? m[1] : '?') + ' psi; budget: ' + b.cat.replace(/\s+/g, ' ') + ')');
    ok(/Flowmaster 40 Series/.test(b.muf) && !/straight-through chamber, 6\.00 in/.test(b.muf), 'the muffler counted is the Quick build\'s (' + b.muf.replace(/\s+/g, ' ').slice(0, 90) + ')');
    ok(/^About [\d.]+ psi \([\d.]+ kPa\) at full power: (within|over)/.test(b.lead) && b.first === 'm-bud-lead', 'the budget opens with one plain line (' + b.lead + ')');
    ok(b.open === false && /Mach/.test(b.inner) && /Haaland/.test(b.inner) && /BMEP/.test(b.inner) && /Until 2026-11-24/.test(b.inner), 'Mach, Haaland, BMEP and the dated history are in a closed "Method and sources"');
    ok(!/Mach|Haaland|BMEP|dynamic head|Until 2026-11-24/.test(b.vis), 'and none of them is in the visible text');
    await done(pg);
  }

  // 5. (audit change 5) Mild and Stock quiet order the same can on the classic V8: the fix list says so instead of a button
  //    that changes nothing. (The packed resonator as a one-tap build change is a hand-off to the sound round: see the doc.)
  if (part('fix')) {
    const pg = await open('quick');
    await pick(pg, 'Camaro SS 350');
    const step = l => pg.evaluate(l => { const Q = window.__quick, p = Object.assign(Q.quickParams(), { loud: l }), r = Q.calcQuick(p); return window.__ux5.loudStep(r, p, { bike: false }); }, l);
    const s2 = await step(2), s3 = await step(3);
    ok(/data-qsame/.test(s2) && /Stock quiet/.test(s2) && /same muffler/.test(s2) && /Cherry Bomb/.test(s2) && !/data-qloud/.test(s2), 'at Mild the list says Stock quiet orders the same muffler, with no button (' + s2.replace(/<[^>]+>/g, '').slice(0, 110) + '…)');
    ok(/data-qloud="2"/.test(s3) && !/data-qsame/.test(s3), 'at Moderate the one-tap step to Mild stays (it changes the muffler)');
    await done(pg);
  }

  // 6. (audit change 10) a tab opens at its intro line, whatever the last tab's scroll; a jump to a section still lands there
  if (part('scroll')) {
    const pg = await open('quick', 400);
    await pg.evaluate(() => window.scrollTo(0, 6000)); await settle(pg);
    const y0 = await pg.evaluate(() => scrollY);
    for (const [tab, name] of [['#tab-cross', 'Crossover'], ['#tab-sound', 'Sound']]) {
      await pg.click(tab); await settle(pg); await pg.waitForTimeout(150);
      const r = await pg.evaluate(() => { const t = document.getElementById('tabintro'), b = t.getBoundingClientRect(); return { top: Math.round(b.top), bot: Math.round(b.bottom), y: Math.round(scrollY), txt: t.textContent.slice(0, 40), h: innerHeight }; });
      ok(r.top >= 0 && r.bot <= r.h && r.txt.length > 0, name + ' opens with its intro line in view (from ' + y0 + ' px down Quick: intro at ' + r.top + ' px, page at ' + r.y + ' px)');
      await pg.evaluate(() => window.scrollTo(0, 3000)); await settle(pg);
    }
    // a link that jumps to a section on purpose: "Is this legal?" opens the Cats tab at the legal check
    await pg.evaluate(() => { location.hash = 'quick'; }); await settle(pg);
    await pg.evaluate(() => window.scrollTo(0, 0)); await settle(pg);
    const lb = await pg.$('#panel-quick button[data-legal="1"]');
    if (lb) { await lb.scrollIntoViewIfNeeded(); await lb.click(); await settle(pg); await pg.waitForTimeout(400);
      const j = await pg.evaluate(() => { const x = document.querySelector('#panel-cat .sec[data-sec="legal-check-for-this-design"]'); return { hash: location.hash, top: x ? Math.round(x.getBoundingClientRect().top) : null, h: innerHeight }; });
      ok(j.hash === '#cats' && j.top != null && j.top >= 0 && j.top < j.h / 2, '"Is this legal?" still jumps to the legal check on the Cats tab (' + JSON.stringify(j) + ')');
    } else ok(false, 'no "Is this legal?" button on Quick');
    await done(pg);
  }

  // 7. (audit change 15) Quick's drone check answers for the head-to-tip length typed, in both units
  if (part('drone')) {
    const pg = await open('quick');
    await pick(pg, 'Camaro SS 350');
    ok(!(await pg.$('#q-drone-len')), 'with no length typed there is no "Your length" line');
    await set(pg, 'q-sys', '150');
    let t = await text(pg, '#q-drone-len'), v = await pg.evaluate(() => (document.getElementById('q-drone-len') || {}).dataset || {});
    const run = await pg.evaluate(() => { const Q = window.__quick, p = Q.quickParams(), r = Q.calcQuick(p); return p.sys - r.header.segs.reduce((a, g) => a + g.len, 0); });
    ok(/150\.0 in \(3810 mm\) head to tip/.test(t) && new RegExp((run / 25.4).toFixed(1) + ' in \\(' + Math.round(run) + ' mm\\) from the collector').test(t), 'it says what the typed 150 in (3,810 mm) leaves after the collector, in both units (' + t.slice(0, 120) + '…)');
    ok(/resonance is at about \d+ Hz/.test(t) && /RPM/.test(t) && v.drone === 'clear' && /clear/.test(t), 'which resonance falls where, and the verdict: clear (hand check in the audit: about 100 in (2,540 mm), clear of both)');
    // a length that lands on a drone length: the collector run on the first drone length
    const hitSys = await pg.evaluate(() => { const Q = window.__quick, p = Q.quickParams(), r = Q.calcQuick(p); return (r.drone.lengths[0] + r.header.segs.reduce((a, g) => a + g.len, 0)) / 25.4; });
    await set(pg, 'q-sys', hitSys.toFixed(1));
    t = await text(pg, '#q-drone-len'); v = await pg.evaluate(() => (document.getElementById('q-drone-len') || {}).dataset || {});
    ok(v.drone === 'drone' && /expect drone/.test(t), 'a length on a drone length says it will drone (' + t.slice(0, 100) + '…)');
    await done(pg);
  }

  // 8. (audit changes 16, 17, 18, 25, the parts outside the Sound tab) small leftovers
  if (part('small')) {
    const pg = await open('quick');
    const fx = await pg.evaluate(() => ({ n: document.querySelectorAll('.fx-off').length, path: [...document.querySelectorAll('.fx-off')].filter(e => /fusion-addin|README|\.txt/.test(e.textContent)).length, meth: /fusion-addin\/README\.txt/.test((document.querySelector('details.method') || {}).textContent || '') }));
    ok(fx.n >= 9 && fx.path === 0 && fx.meth, 'the Fusion notes on ' + fx.n + ' tabs name no repository file; the path is in Method and sources');
    const st = await pg.evaluate(() => { const b = document.querySelector('#start [data-start="target"]'); return { has: !!b, txt: b ? b.textContent : '', shown: !document.getElementById('start').hidden }; });
    ok(st.has && /Make it sound like/.test(st.txt), 'Start here step 4 has a "Make it sound like …" link (' + st.txt + ')');
    if (st.shown) { await pg.click('#start [data-start="target"]'); await settle(pg); await pg.waitForTimeout(300);
      const j = await pg.evaluate(() => { const x = document.querySelector('#panel-sound .sec[data-sec="design-to-a-target-sound"]'); return { hash: location.hash, top: x ? Math.round(x.getBoundingClientRect().top) : null, h: innerHeight }; });
      ok(j.hash === '#sound' && j.top != null && j.top >= 0 && j.top < j.h, 'the link opens the Sound tab at "Design to a target sound" (' + JSON.stringify(j) + ')'); }
    else ok(false, 'Start here is not shown on a first visit: link not clicked');
    await go(pg, 'quick');
    const dr = await pg.evaluate(() => { const o = document.querySelector('select.dgx[data-k="trans"] option[value=""]'); return o ? o.textContent : ''; });
    ok(dr === 'Not set (the cruise above is used)', 'the cabin-drone gearing list says the cruise above is used (' + dr + ')');
    await pick(pg, 'Camaro SS 350');
    const pie = await pg.$('#panel-quick a[data-field="pc-od"]');
    ok(!!pie, 'the pie-cut calculator named in the order list is a link');
    if (pie) { await pie.click(); await settle(pg); await pg.waitForTimeout(300); const f = await pg.evaluate(() => [location.hash, document.activeElement && document.activeElement.id]); ok(f[0] === '#headers' && f[1] === 'pc-od', 'and it opens the Headers tab at the pie-cut calculator (' + f.join(' ') + ')'); }
    const car = await pg.evaluate(() => { const e = document.querySelector('[data-emis="trav"]'); const box = e && e.parentElement; return box ? box.innerText : ''; });
    ok(/Drive cycle done/.test(car) && /California Smog Check/.test(car), 'a car\'s traveller keeps the Smog Check items');
    await go(pg, 'options');
    const cards = await pg.evaluate(() => [...document.querySelectorAll('#o-list .ocard')].filter(c => /Firing-order cam swap|Flat-plane crank V8|Big-bang, crossplane/.test(c.querySelector('h4').textContent)).map(c => c.innerText));
    ok(cards.length === 3 && cards.every(t => /Street in CA: an engine change/.test(t) && !/Street: usually fine/.test(t)), 'Options no longer marks the cam swap, flat-plane and big-bang cranks "Street: usually fine" (' + cards.length + ' cards)');
    await pick(pg, 'Buick GSX 455');
    const en = await pg.evaluate(() => { const e = document.getElementById('q-eng'); return e.options[e.selectedIndex].text; });
    ok(/^Buick 455 V8/.test(en) && /assumed/.test(en) && !/^Classic GM and Chrysler V8 \(small-block Chevy\)/.test(en), 'the 1970 Buick GSX 455 is not called a small-block Chevy, and the assumption is said (' + en + ')');
    await done(pg);
    // a motorcycle's traveller: no Smog Check items
    const pb = await open('quick');
    await pick(pb, 'MT-07');
    const bike = await pb.evaluate(() => { const e = document.querySelector('[data-emis="trav"]'); const box = e && e.parentElement; return box ? box.innerText : ''; });
    ok(bike.length > 0 && !/Drive cycle done/.test(bike) && !/at a California Smog Check/.test(bike) && /does not Smog Check motorcycles/.test(bike), 'a bike\'s traveller has no drive-cycle or Smog Check item');
    await done(pb);
    // the phone: step 4's one-line hint shows
    const pp = await open('quick', 400);
    const ph = await pp.evaluate(() => [...document.querySelectorAll('#start li[data-step]')].map(l => { const w = l.querySelector('.st-why'); return [l.dataset.step, !!(w && w.getClientRects().length)]; }));
    ok(ph.find(x => x[0] === 'hear')[1] && ph.filter(x => x[0] !== 'hear').every(x => !x[1]), 'on a phone the one-line hint shows for step 4 only (' + JSON.stringify(ph) + ')');
    await done(pp);
  }

  // 9. (audit change 24) Quick folds the long explanations: the five checks to one line each, the cabin-drone and notch tables;
  //    what a fabricator cuts to stays in view, and printing opens every fold
  if (part('fold')) {
    const pg = await open('quick', 400);
    await pick(pg, 'Camaro SS 350');
    const d = await pg.evaluate(() => [...document.querySelectorAll('#q-dur li[data-dur]')].map(l => { const w = l.querySelector('details.qwhy'); const c = l.cloneNode(true); c.querySelectorAll('details').forEach(x => x.remove());
      return { k: l.dataset.dur, line: c.textContent.trim(), why: !!w, open: w ? w.open : null, whyTxt: w ? w.textContent : '' }; }));
    ok(d.length === 5 && d.every(x => x.why && x.open === false && /Threshold/.test(x.whyTxt) && /how sure/.test(x.whyTxt) && !/Threshold/.test(x.line)), 'the build sheet\'s 5 checks are one line each, the finding, threshold, source and how sure behind "Why" (' + d.map(x => x.line.length).join(', ') + ' characters)');
    ok(d.find(x => x.k === 'collector') && /21\.0 in \(533 mm\)/.test(d.find(x => x.k === 'collector').line), 'a size the builder needs stays on the line (the collector extension, 21.0 in (533 mm))');
    const nt = await pg.evaluate(() => { const x = document.querySelector('details.qfold[data-qf="notch"]'); const j = [...document.querySelectorAll('#panel-quick .r')].find(r => /^J-pipe for/.test(r.textContent));
      return { has: !!x, open: x ? x.open : null, sum: x ? x.querySelector('summary').textContent : '', jpipe: !!(j && j.getClientRects().length && !j.closest('details')) }; });
    ok(nt.has && nt.open === false && /How wide the notch is/.test(nt.sum), 'the J-pipe notch-width table is folded (' + nt.sum + ')');
    ok(nt.jpipe, 'the J-pipe cut lengths stay in view, outside any fold');
    const sv = (k, v) => pg.evaluate(([k, v]) => { const el = document.querySelector('.dgx[data-k=' + k + ']'); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]).then(() => settle(pg));
    await sv('trans', '700r4'); await sv('axle', '3.42'); await sv('tyre', '28'); await sv('body', 'coupe');
    const dt = await pg.evaluate(() => { const x = document.querySelector('details.qfold[data-qf="drt"]'); return { has: !!x, open: x ? x.open : null, sum: x ? x.querySelector('summary').textContent : '', tbl: !!(x && x.querySelector('table.drt')) }; });
    ok(dt.has && dt.open === false && dt.tbl && /mph \(\d+ km\/h\)|No tone lands/.test(dt.sum), 'the cabin-drone speed table is folded behind a one-line answer (' + dt.sum + ')');
    // a fold opened by the user stays open after a re-render
    await pg.evaluate(() => { document.querySelector('details.qfold[data-qf="notch"] summary').click(); }); await settle(pg);
    await set(pg, 'q-loud', '2');
    ok(await pg.evaluate(() => document.querySelector('details.qfold[data-qf="notch"]').open), 'a fold the user opened stays open when the tab draws itself again');
    // printing opens every fold, and closes them again after
    await pg.emulateMedia({ media: 'print' }); await pg.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const pr = await pg.evaluate(() => { const all = [...document.querySelectorAll('#panel-quick details.qfold')]; return { n: all.length, open: all.filter(x => x.open).length, tbl: !!document.querySelector('table.drt').getClientRects().length, why: [...document.querySelectorAll('#q-dur details.qwhy small')].every(x => x.getClientRects().length) }; });
    ok(pr.n >= 7 && pr.open === pr.n && pr.tbl && pr.why, 'printing opens every fold: the tables and each check\'s reasons print (' + pr.open + ' of ' + pr.n + ')');
    await pg.evaluate(() => window.dispatchEvent(new Event('afterprint'))); await pg.emulateMedia({ media: 'screen' });
    const after = await pg.evaluate(() => [...document.querySelectorAll('#panel-quick details.qfold')].filter(x => x.open).map(x => x.dataset.qf));
    ok(after.length === 1 && after[0] === 'notch', 'after printing only the fold the user opened is open (' + after.join(', ') + ')');
    await sv('trans', ''); await sv('body', '');
    await done(pg);
  }

  console.log((fails ? 'FAILED ' + fails : 'ALL PASS') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  await b.close(); process.exit(fails ? 1 : 0);
})();
