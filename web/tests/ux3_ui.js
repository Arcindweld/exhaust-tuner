// Usability round two (docs/USABILITY_ROUND2_2026-11-24.md, from docs/USABILITY_AUDIT_2_2026-11-24.md).
// One page per part; the street test part runs the wave model once (about 30 to 60 s on a slow 2-core PC).
// Run from web/: node tests/ux3_ui.js index.html   (add a part name to run one part: node tests/ux3_ui.js index.html street)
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
  const part = n => !ONLY || ONLY === n;

  // 1. the street build's dead end: Quick shows the street test for the build it proposes
  if (part('street')) {
    const pg = await open('quick');
    await pick(pg, 'Camaro SS 350');
    let v = await pg.evaluate(() => { const e = document.getElementById('q-legal'); return e && e.dataset.verdict; });
    ok(v === 'unchecked', 'street build: the Quick tab says the street test is not checked yet (' + v + ')');
    ok(/Not checked/.test(await text(pg, '#q-key')), 'a "Street test: Not checked" tile is among the key figures');
    const real = await text(pg, '#q-legal-real');
    ok(/88 dB\(A\)|88, most 78 to 94/.test(real) && /78/.test(real) && /94/.test(real) && /RDW/.test(real) && /measured/.test(real), 'what real V8 cars read (88 dB(A), 78 to 94) with its source and confidence word');
    // (sound round nine, item 7) the caption now gives both readings: the default's small can high, a stock-type system near stock cars
    ok(/small generic chambered can \(7 × 13 in, 179 × 330 mm\) is what reads loud/.test(real) && /a fix is being worked on/i.test(real) === false && /101 dB\(A\)/.test(real) && /79\.9 dB\(A\)/.test(real) && /81 to 94/.test(real) && (m => !!m && +m[2] === +m[1] - 88)(real.match(/reads about (\d+) dB\(A\)[\s\S]*?some (\d+) dB above the median/)), 'the caption says why the default reads high and what a stock-type system reads (both readings) (' + real.slice(430, 600) + ')');   // (round fifteen, item 1: changed expectation) the gap over the median is now checked against the figure it quotes (the grid share's +2.5 makes it 16: "not 16" was a guard against an older figure)
    ok(await pg.isVisible('#q-legal-run'), 'one button runs the check');
    await pg.click('#q-legal-run');
    await pg.waitForFunction(() => !window.__legal.LEGAL.busy, null, { timeout: 400000 }); await settle(pg);
    const r = await pg.evaluate(() => { const L = window.__legal, R = L.LEGAL.res, C = L.ctx(); const G = L.reading ? L.reading(R.run, C, 95) : null, lv = G ? G.L : L.level(L.spl(R.run), R.run.rpm, C.h); return { la: Math.round(lv.la), word: G ? G.V.word : L.verdict(lv.la, 95, L.LEGAL.unc).word,   // (round twelve) the panel's reading (legalReading: the grid's +3.6 dB on 20 mm cells, its wider range)
      v: document.getElementById('q-legal').dataset.verdict, tile: document.getElementById('q-key').innerText, hash: location.hash }; });
    ok(r.v === r.word && new RegExp(r.la + ' dB\\(A\\)').test(r.tile), 'after the run Quick shows the Sound tab\'s own verdict and level (' + r.v + ', ' + r.la + ' dB(A))');
    ok(r.hash === '#quick', 'the check runs without leaving the Quick tab');
    if (r.v !== 'well under') {
      const fx = await pg.$$eval('#q-legal-fix > li', ls => ls.map(l => l.textContent));
      ok(fx.length >= 4 && /resonator/.test(fx[0]) && /converter/.test(fx[1]), 'a "to bring it down" list, biggest measured effect first (' + fx.length + ' items)');
      ok(await pg.isVisible('button[data-qloud]'), 'the muffler step applies with one tap');
      await pg.click('button[data-optcard="Factory converter"]'); await settle(pg);
      const o = await pg.evaluate(() => ({ hash: location.hash, cards: [...document.querySelectorAll('#o-list .ocard h4')].map(h => h.textContent) }));
      ok(o.hash === '#options' && o.cards.includes('Factory converter') && o.cards.length <= 3, 'a fix opens the Options card that holds its measured figure (' + o.cards.join(', ') + ')');
      await pg.evaluate(() => { location.hash = 'quick'; }); await settle(pg);
      const before = await pg.evaluate(() => document.getElementById('q-loud').value);
      await pg.click('button[data-qloud]'); await settle(pg);
      const after = await pg.evaluate(() => ({ loud: document.getElementById('q-loud').value, v: document.getElementById('q-legal').dataset.verdict, t: document.getElementById('q-legal').innerText }));
      ok(+after.loud === +before - 1 && after.v === 'unchecked' && /earlier version/.test(after.t), 'applying a fix changes the build and the old result is not shown as this build\'s (' + before + ' → ' + after.loud + ')');
    }
    ok(pg.errs.length === 0, 'no page errors' + (pg.errs.length ? ': ' + pg.errs.join(' | ') : ''));
    await pg.close();
  }

  // 2. one cruise RPM for the project, the drone tone with its inputs, an assumed length said to be one
  if (part('cruise')) {
    const pg = await open('quick');
    const vals = () => pg.evaluate(() => ({ q: document.getElementById('q-cruise').value, s: document.getElementById('s-cruise').value, i: document.getElementById('i-cruise').value, c: document.getElementById('c-cruise').value, t: window.__cruise.tgt(), from: document.getElementById('q-cruise-from').innerText, adv: document.getElementById('q-cruise').closest('label').classList.contains('adv') }));
    let v = await vals();
    ok(!v.adv && /typical value/.test(v.from) && /65 mph/.test(v.from), 'Highway cruise RPM is in Simple mode, says it is a typical value and how to check it (' + v.from + ')');
    ok(v.s === '2200' && v.i === '2200' && v.c === '2200' && v.t === 2200, 'default page: Sound, Intake, Cats and the target search all use 2,200 (' + [v.s, v.i, v.c, v.t].join(', ') + ')');
    await pick(pg, 'Camaro SS 350'); v = await vals();
    ok(v.q === '2800' && v.s === '2800' && v.i === '2800' && v.c === '2800' && v.t === 2800 && /typical value for this vehicle/.test(v.from), 'a preset\'s cruise reaches every tab and is labelled typical (' + [v.q, v.s, v.i, v.c, v.t].join(', ') + ')');
    const din = await text(pg, '#q-drone-in');
    ok(/2,800 RPM/.test(din) && /8 cylinders/.test(din) && /one bank of 4/.test(din) && /1\.5× crank/.test(din) && /= 70 Hz/.test(din), 'the drone tone is stated with its inputs: rpm, cylinders, how each pipe is fed (' + din.slice(0, 90) + '…)');
    await pg.evaluate(() => { location.hash = 'cats'; }); await settle(pg);
    await set(pg, 'c-cruise', '1900'); v = await vals();
    ok(v.q === '1900' && v.s === '1900' && v.i === '1900' && v.t === 1900, 'typing cruise on the Cats tab changes it for the whole project (' + [v.q, v.s, v.i, v.c, v.t].join(', ') + ')');
    ok((await pg.evaluate(() => window.__blink.own())).filter(id => /cruise/.test(id)).length === 0, 'and no cruise field is left marked as a stray value of its own');
    await pg.evaluate(() => { location.hash = 'mufflers'; }); await settle(pg);
    const mf = await text(pg, '#m-for'), ml = await text(pg, '#m-for-len');
    ok(/Designing for 48 Hz/.test(mf) && /1,900 RPM/.test(mf), 'Mufflers says what tone it designs for and why (' + mf.slice(0, 60) + '…)');
    ok(/assumed example/.test(ml) && /102\.0 in \(2591 mm\)/.test(ml), 'the 102 in (2591 mm) pipe length nobody entered is called an assumption');
    ok(await pg.evaluate(() => { const n = document.getElementById('m-for-len'), f = n && n.nextElementSibling; return !!(f && f.classList.contains('fixit') && /Exhaust length/.test(f.textContent)); }), 'with a button to the Quick tab\'s Exhaust length');
    await pg.evaluate(() => { location.hash = 'quick'; }); await settle(pg);
    await set(pg, 'q-sys', '110');
    await pg.evaluate(() => { location.hash = 'mufflers'; }); await settle(pg);
    ok(/entered on the Quick tab/.test(await text(pg, '#m-for-len')), 'once the length is entered on Quick, Mufflers says so');
    // gearing: entered under Cabin drone, it gives the cruise; a typed figure stays until "Use"
    await pg.evaluate(() => { location.hash = 'quick'; }); await settle(pg);
    const dg = async (k, x) => { await pg.evaluate(([k, x]) => { const el = document.querySelector('.dgx[data-k="' + k + '"]'); el.value = x; el.dispatchEvent(new Event('change', { bubbles: true })); }, [k, x]); await settle(pg); };
    await dg('trans', 't56b'); await dg('axle', '3.73'); await dg('tyre', '26');
    v = await vals();
    ok(v.q === '1900' && /The gearing gives 2,127/.test(v.from), 'your typed cruise stays and the gearing\'s figure is offered (' + v.from + ')');
    await pg.click('button[data-qcruise]'); await settle(pg); v = await vals();
    ok(v.q === '2127' && v.s === '2127' && v.c === '2127' && v.t === 2127 && /From the gearing/.test(v.from), 'one tap uses the gearing on every tab');
    ok(pg.errs.length === 0, 'no page errors' + (pg.errs.length ? ': ' + pg.errs.join(' | ') : ''));
    await pg.close();
  }

  // 3. the Headers tab's checks that change the order or the build reach the build sheet, the order list and the traveller
  if (part('durab')) {
    const pg = await open('quick');
    await pick(pg, 'Camaro SS 350');
    const r = await pg.evaluate(() => ({ badge: document.getElementById('tab-headers').dataset.count, tabText: document.getElementById('tab-headers').textContent.trim(),
      dur: [...document.querySelectorAll('#q-dur li[data-dur]')].map(l => ({ k: l.dataset.dur, t: l.textContent })),
      buy: [...document.querySelectorAll('ul.buy li')].map(l => l.textContent), trav: [...document.querySelectorAll('table.jobd tbody tr')].length,
      torque: [...document.querySelectorAll('table.jobt tr')].map(x => x.textContent).filter(x => /^Header bolts/.test(x)) }));
    const ks = r.dur.map(x => x.k);
    ok(ks.includes('V-band clamp at the collector') && ks.includes('Port flange bolts or studs') && ks.includes('collector') && ks.includes('Restraint across a rigid tie') && ks.includes('Leg flexibility'), 'clamp, bolts, collector straight, restraint and leg flexibility reach the build sheet (' + ks.join('; ') + ')');
    ok(r.dur.every(x => /how sure:/.test(x.t) && /Threshold/.test(x.t)), 'each with its threshold, source and how sure');
    ok(r.buy.some(t => /^V-band clamps/.test(t) && /high-temperature band/.test(t)), 'the order list asks for a high-temperature V-band');
    ok(r.buy.some(t => /^Port flange studs or bolts/.test(t) && /rated to at least/.test(t)), 'and adds a fastener line with the grade it needs');
    ok(r.torque.length === 2 && r.torque.every(t => /Not class 8\.8 or 10\.9 at this heat/.test(t)), 'the torque table says the header bolts must not be class 8.8 or 10.9');
    ok(r.trav === r.dur.length, 'the traveller lists the same checks to tick off (' + r.trav + ')');
    ok(+r.badge === r.dur.length && r.tabText === 'Headers', 'the Headers tab carries a count badge (' + r.badge + ') without changing its text');
    await pg.evaluate(() => document.querySelector('button[data-copy="traveller"]').click()); await pg.waitForTimeout(400);
    const txt = await pg.evaluate(async () => { try { return await navigator.clipboard.readText(); } catch (e) { return document.getElementById('quick-copybox').value; } });
    ok(/BEFORE YOU BUILD \(Headers tab checks\)/.test(txt) && /NOT class 8\.8 or 10\.9/.test(txt), 'the copied traveller carries them too');
    ok(pg.errs.length === 0, 'no page errors' + (pg.errs.length ? ': ' + pg.errs.join(' | ') : ''));
    await pg.close();
  }

  // 4. motorcycles: wording from the engine, the rule that applies to a bike first, How loud changes what the user sees
  if (part('moto')) {
    const pg = await open('quick', 400);
    await pick(pg, 'MT-07');
    const q = await pg.evaluate(() => { document.querySelectorAll('#panel-quick details').forEach(d => d.open = true); return document.getElementById('q-details').innerText; });
    ok(!/banks|true dual/i.test(q), 'a parallel twin\'s Quick build says nothing of banks or true duals');
    ok(/2 cylinders firing at uneven gaps give the off-beat note/.test(q), 'its collector line speaks of the twin\'s own firing gaps');
    ok(!(await pg.evaluate(() => !!document.querySelector('#q-details [data-sec="cabin-drone-gearing-and-body"]'))), 'no car-cabin drone section on a bike');
    ok(!/on the car|off the car/.test(await text(pg, 'table.jobj')), 'the traveller says "on the bike"');
    const order = await pg.evaluate(() => { const r = document.getElementById('q-legal-rule'), f = document.getElementById('q-legal'); return r && f ? !!(r.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING) : null; });
    const rule = await text(pg, '#q-legal-rule');
    ok(order === true && /label, not a meter reading/.test(rule) && /27202\.1/.test(rule) && /a reference, not California’s rule/.test(rule), 'California: the label rule comes first, J2825 is named a reference');
    await set(pg, 'q-legal-where', 'eu');
    ok(/R92/.test(await text(pg, '#q-legal-rule')), 'EU or UK: the replacement-silencer approval rule');
    await set(pg, 'q-legal-where', 'ca');
    const l3 = await text(pg, '#q-bikeloud'); await set(pg, 'q-loud', '5'); const l5 = await text(pg, '#q-bikeloud');
    ok(l3 !== l5 && /6 to 10 ×/.test(l3) && /less than 6 ×/.test(l5) && /hear a packed can of the volume above/.test(l5), 'How loud changes the can volume the build asks for, and says the model hears a can of that volume');   // (round eight, sound item 4: was /same can/; the Sound tab now sizes the bike's can by this rule)
    await set(pg, 'q-loud', '1'); ok(/10 × the displacement/.test(await text(pg, '#q-bikeloud')), 'Stock quiet asks for 10 × the displacement');
    ok(pg.errs.length === 0, 'no page errors' + (pg.errs.length ? ': ' + pg.errs.join(' | ') : ''));
    await pg.close();
  }

  // 5. legality in one place: "Is this legal?" from Quick and Options opens the Cats tab's check with the build filled in;
  // the model year decides what is asked (a 1967 car gets no converters or downstream-sensor rules)
  if (part('legal')) {
    const pg = await open('quick');
    await pick(pg, 'Camaro SS 350');
    const buy = await pg.$$eval('ul.buy li', ls => ls.map(l => l.textContent));
    ok(!buy.some(t => /^Catalytic converters/.test(t)) && !buy.some(t => /OBD-II/.test(t)) && buy.some(t => /^Oxygen sensor bung/.test(t) && /wideband/.test(t)), 'a 1967 car: no converters and no OBD-II sensor bungs on the order list, one wideband bung');
    const q = await text(pg, '#q-details');
    ok(/Built without catalytic converters \(model year 1967/.test(q) && /EPA/.test(q) && /VC 27156/.test(q), 'the build sheet says why, with its source, and to keep what the car came with');
    ok(/exempt from the Smog Check/.test(q) && !/Street cars in California need working catalytic converters/.test(q), '"Before you build" follows the model year');
    ok(!/remove (the|its) (converter|catalyst)/i.test(q), 'nothing advises removing equipment');
    await pg.click('#q-details button[data-legal]'); await settle(pg); await pg.waitForTimeout(200);
    const L = await pg.evaluate(() => { const x = document.querySelector('#panel-cat .sec[data-sec="legal-check-for-this-design"]'); return { hash: location.hash, folded: x.classList.contains('fc'), t: x.innerText, year: document.querySelector('.emx[data-k="year"]').value, zone: document.querySelector('.emx[data-k="zone"]').value }; });
    ok(L.hash === '#cats' && !L.folded && L.year === '1967' && L.zone === 'ahead', 'Is this legal? opens the Cats tab\'s legal check, open, with the model year and a full system (ahead of the converters) filled in');
    ok(/Came with catalytic converters/.test(L.t) && !/Converter front face behind the factory one/.test(L.t) && !/Leak-free pipe ahead of the downstream sensor/.test(L.t), 'a pre-1975 car is not asked for converter position or downstream sensor');
    ok(/Information, not legal advice/.test(L.t), 'information, not legal advice');
    await set(pg, 'v-pick', await pg.evaluate(() => String(window.__presets.VEH.findIndex(x => x.name.includes('2018–20 Ford Mustang GT')))));
    await pg.evaluate(() => { location.hash = 'quick'; }); await settle(pg);
    const buy2 = await pg.$$eval('ul.buy li', ls => ls.map(l => l.textContent));
    ok(buy2.some(t => /^Catalytic converters/.test(t)) && buy2.some(t => /OBD-II/.test(t)), 'a 2018 car keeps its converters and sensor bungs');
    ok(/front face within 3 in \(76 mm\) of the factory one/.test(await text(pg, '#q-details')), 'and the converter line says where it may sit, not an invitation to move it');
    await pg.evaluate(() => { location.hash = 'options'; }); await settle(pg);
    ok(await pg.isVisible('#o-legal button[data-legal]'), 'Options has the same entry');
    await pg.click('#o-legal button[data-legal]'); await settle(pg);
    ok(await pg.evaluate(() => location.hash === '#cats' && document.querySelector('.emx[data-k="year"]').value === '2018'), 'from Options too, with the 2018 model year');
    ok(pg.errs.length === 0, 'no page errors' + (pg.errs.length ? ': ' + pg.errs.join(' | ') : ''));
    await pg.close();
  }

  // 6. finding your way: tab order, a plain line per tab, the picker as one line, Options from Start here, Parts at the
  // build's size, 44 px targets and 12 px text at 400 px, deep links
  if (part('nav')) {
    const pg = await open('quick', 400);
    await pick(pg, 'Camaro SS 350');
    const order = await pg.$$eval('.tabs [role=tab]', ts => ts.map(t => t.dataset.tab));
    ok(order.join(',') === 'quick,options,builder,headers,crossover,cats,mufflers,sound,parts,hangers,four-stroke,two-stroke,intake,boom-tubes', 'the strip follows a job (' + order.join(', ') + ')');
    ok(await pg.isVisible('#start-opt'), 'Options is reachable from Start here');
    for (const t of ['headers', 'sound', 'parts', 'cats', 'boom-tubes']) {
      await pg.evaluate(t => { location.hash = t; }, t); await settle(pg);
      const r = await pg.evaluate(() => ({ intro: document.getElementById('tabintro').textContent, sum: document.getElementById('vsum').getBoundingClientRect().height, pick: document.getElementById('v-pick').getClientRects().length, sumT: document.getElementById('vsum-t').textContent, panel: !document.querySelector('section[role=tabpanel]:not([hidden])').id ? '' : document.querySelector('section[role=tabpanel]:not([hidden])').id }));
      ok(r.intro.length > 30 && r.intro.split('.').length <= 3 && r.sum > 0 && r.sum < 120 && r.pick === 0 && /Camaro SS 350/.test(r.sumT), t + ': one plain line, the picker as one line (' + Math.round(r.sum) + ' px) naming the vehicle');
    }
    await pg.click('#vsum-x'); await settle(pg);
    ok(await pg.evaluate(() => document.getElementById('v-pick').getClientRects().length > 0), '"change" opens the picker');
    await pg.evaluate(() => { location.hash = 'parts'; }); await settle(pg);
    const pz = await pg.evaluate(() => ({ v: document.getElementById('p-size').value, note: (document.getElementById('p-fbuild') || {}).textContent || '' }));
    ok(pz.v !== '' && /Shown for your build’s/.test(pz.note), 'Parts opens at the build\'s pipe size (' + pz.v + ' in)');
    await pg.click('#p-all'); await settle(pg);
    ok(await pg.evaluate(() => document.getElementById('p-size').value === ''), '"Show every size" shows them all');
    for (const t of ['quick', 'hangers', 'parts', 'options']) {
      await pg.evaluate(t => { location.hash = t; }, t); await settle(pg);
      const r = await pg.evaluate(() => { const pan = document.querySelector('section[role=tabpanel]:not([hidden])'); let small = 0, low = 0;
        for (const e of pan.querySelectorAll('small,.tag,.fv small')) if (e.offsetParent && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 11.95) small++;
        for (const e of pan.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]),select,button')) { if (!e.offsetParent) continue; const h = (e.matches('input,select') ? (e.closest('.inp') || e) : e).getBoundingClientRect().height; if (h < 43.5) low++; }
        return { small, low }; });
      ok(r.small === 0 && r.low === 0, t + ' at 400 px: no meaningful text under 12 px, no field or button under 44 px (' + r.small + ', ' + r.low + ')');
    }
    await pg.close();
    const dl = await open('sound', 1440);
    ok(await dl.evaluate(() => !document.getElementById('panel-sound').hidden && document.body.dataset.tab === 'sound'), 'deep link #sound still opens the Sound tab');
    await dl.close();
  }

  // 8. the rest of the audit's list in this area: one cut length for the H-pipe, a confidence word on the main tiles,
  // no "outlet ?" on a silencer card, the pie-cut calculator named where the bends are left to the builder
  if (part('misc')) {
    const pg = await open('quick');
    const q = await pg.evaluate(() => ({ h: [...document.querySelectorAll('.sheet li')].map(l => l.textContent).find(t => /^H-pipe/.test(t)) || '', tags: [...document.querySelectorAll('#q-key .fconf')].map(t => t.textContent), buy: [...document.querySelectorAll('ul.buy li')].map(l => l.textContent).join(' ') }));
    const qm = (q.h.match(/([\d.]+ in \(\d+ mm\)) between the pipe walls/) || [])[1];
    await pg.evaluate(() => { location.hash = 'crossover'; }); await settle(pg);
    const xk = await text(pg, '#x-key');
    ok(qm && xk.replace(/\n/g, ' ').includes('Tube length ' + qm.split(' in')[0]), 'the H-pipe tube is the same cut length on Quick and Crossover (' + qm + ')');
    ok(q.tags.length >= 4 && q.tags.includes('rule of thumb'), 'Quick\'s tiles carry a confidence word (' + q.tags.join(', ') + ')');
    ok(/pie-cut calculator on the Headers tab/.test(q.buy), 'the primary tube line points to the pie-cut calculator for bends cut by hand');
    await pg.evaluate(() => { location.hash = 'mufflers'; }); await settle(pg);
    ok((await pg.$$eval('#m-key .fconf', ts => ts.length)) === 3, 'Mufflers\' tiles too');
    await pg.evaluate(() => { location.hash = 'quick'; }); await settle(pg);
    await pick(pg, 'MT-07');
    ok(!/outlet \?/.test(await text(pg, '#q-details')), 'no silencer card reads "outlet ?"');
    ok(pg.errs.length === 0, 'no page errors' + (pg.errs.length ? ': ' + pg.errs.join(' | ') : ''));
    await pg.close();
  }

  await b.close();
  console.log((fails ? fails + ' FAILED' : 'ALL PASS') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s'); process.exit(fails ? 1 : 0);
})();
