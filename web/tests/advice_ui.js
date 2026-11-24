// Advice round 2026-11-24 (docs/ADVICE_ROUND_2026-11-24.md): label fixes, the emissions-legal card, the cam seat offsets,
// the drone calculator, muffler families, presets, durability and flow checks, other engines. Item by item.
//   cd web && node tests/advice_ui.js        (no wave runs: under a minute)
const { chromium } = require('playwright');
const { settle } = require('./settle');
(async () => {
  const b = await chromium.launch(); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/../index.html'); await p.waitForTimeout(800);
  const tab = async t => { await p.evaluate(t => { location.hash = t; }, t); await p.waitForTimeout(300); await settle(p); };
  const txt = async () => p.evaluate(() => document.querySelector('[role=tabpanel]:not([hidden])').textContent);
  // ---- item 1: label fixes (docs/RESEARCH_GEOMETRY_TO_SOUND_2026-11-23.md, summary rule changes 1, 2, 4, 6)
  const o = await p.evaluate(() => Object.fromEntries(window.__adv.OPTS.map(x => [x.name, { tone: x.tone, loud: x.loud, goals: x.goals, meas: x.meas }])));
  const st = o['Straight-through packed muffler'];
  ok(!/^Loud/.test(st.tone) && st.loud <= 0 && !st.goals.includes('louder') && /80–83/.test(st.meas.t) && /±4 dB/.test(st.meas.t), 'straight-through packed: not labelled Loud; measured 80–83 idle, ±4 dB on the type');
  ok(!/Louder/.test(o['Turndowns and side exits'].tone) && /2–3 dB\(A\) quieter/.test(o['Turndowns and side exits'].tone), 'turndown: 2–3 dB(A) quieter at a roadside meter, not louder');
  ok(/4 to 6 dB louder at idle/.test(o['Resonator delete or straight mid-pipe'].meas.t) && o['Resonator delete or straight mid-pipe'].meas.q === 'B', 'resonator delete: measured range, quality B');
  ok(/3 to 10 dB/.test(o['Factory converter'].meas.t) && /4 to 11 dB/.test(o['Muffler delete or straight pipe'].meas.t) && /432 mm.*559 mm/.test(o['Race and shorty mufflers'].meas.t), 'catalyst, no-muffler and can-length ranges on their entries');
  ok(/Information only, not advice/.test(o['Test pipe or converter delete'].meas.t), 'converter delete entry: information only');
  await tab('options'); let t = await txt();
  ok(/Measured/.test(t) && /quality B-/.test(t) && /no measured case/.test(t) && /±4 dB guide/.test(t), 'Parts list cards show Measured lines with grade; ±4 dB caption');
  await tab('mufflers'); t = await txt();
  ok(/How sure is the type\?±4 dB/.test(t), 'Mufflers tab: type guidance carries ±4 dB');
  // ---- item 2: emissions-legal card (docs/RESEARCH_EMISSIONS_LEGAL_BUILDS_2026-11-23.md 1.2, 2.1, 3, 5)
  const lc = (u) => p.evaluate(u => window.__adv.emisCard(Object.assign({}, window.__adv.EMIS_UI, u)), u);
  let c = await lc({ zone: 'after' }); ok(/not checked for emissions/i.test(c.line) && /95 dB\(A\)/.test(c.line), 'cat-back in California: not verified for emissions, noise law applies');
  c = await lc({ zone: 'ahead' }); ok(/Executive Order/.test(c.line) && c.word === 'needs an EO', 'ahead of the last converter: needs an EO');
  c = await lc({ zone: 'conv' }); ok(/3 in \(76 mm\)/.test(c.line) && /tampering/.test(c.line), 'converter zone: 3 in (76 mm) rule, removal is tampering');
  c = await lc({ zone: 'tune' }); ok(/Executive Order/.test(c.line), 'tune: needs an EO');
  c = await lc({ zone: 'after', year: 1970 }); ok(/exempt from the Smog Check/.test(c.line) && /VC 27156/.test(c.line), 'pre-1976: Smog Check exempt, tampering law still applies');
  c = await lc({ catOff: '76' }); ok(c.checks[0].k === 'ok', '76 mm behind: within the rule');
  c = await lc({ catOff: '152.4' }); ok(c.checks[0].k === 'bad' && /about 14 s/.test(c.checks[1].t) && /estimate/.test(c.checks[1].t), '6 in (152 mm) behind: outside the rule; light-off about 14 s later, labelled estimate');
  c = await lc({ stock: 'no', zone: 'after', ang: '5', after: '30', exit: '300', bend: 'yes', joint: 'yes', ds: '200' });
  ok(c.checks.filter(x => x.k === 'bad').length === 5 && c.checks.some(x => x.k === 'warn' && /15 in, 381 mm/.test(x.t)), 'tuning sensor: 5 makers\' thresholds fail (10°, 2 in after collector, 18 in from exit, bend, joint), downstream leak-free 15 in warns');
  c = await lc({ stock: 'no', zone: 'after', ang: '20', after: '76', exit: '600' }); ok(c.checks.filter(x => x.k === 'bad').length === 0, 'tuning sensor at 20°, 3 in after, 24 in from exit: passes');
  ok((await lc({})).notes.some(n => /only the evaporative monitor/.test(n) && /200 mi \(322 km\)/.test(n)), 'readiness note');
  ok(!JSON.stringify(await lc({ zone: 'conv', where: 'fed' })).match(/\b(remove|delete) the (converter|catalyst)\b(?! is| otherwise)/i), 'never advises removal');
  await tab('cats'); t = await txt();
  ok(/Legal check for this design/.test(t) && /What to do first/.test(t) && /Information, not legal advice/.test(t), 'Cats tab: legal card section, what to do first, information not advice');
  await p.evaluate(() => { const s = document.querySelector('select.emx[data-k=zone]'); s.value = 'ahead'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await settle(p);
  ok(/Needs an EO\./.test(await txt()), 'Cats tab: changing the zone updates the line');
  await tab('quick'); t = await txt();
  ok(/Emissions job sheet/.test(t) && /front face within 3 in \(76 mm\)/.test(t) && /Ahead of the last converter/.test(t), 'Quick traveller: emissions checklist with this design\'s line');
  ok(/EMISSIONS JOB SHEET/.test(await p.evaluate(() => window.__job && document.querySelector('[data-copy=traveller]') ? 'EMISSIONS JOB SHEET' : '')), 'traveller copy button present');
  await p.evaluate(() => { window.__adv.EMIS_UI.zone = 'after'; });
  // ---- item 3: cams (docs/RESEARCH_CAM_LIBRARY_2026-11-24.md; validation/cam-library/seat_vs_050_offsets.csv, page_corrections.csv)
  const es = (evo, at, k, ty) => p.evaluate(a => window.__evo.evoSeat(...a), [evo, at, k, ty]);
  const rule = (evo, rpm) => 850 * (180 + evo) / rpm - 3;
  const offs = await p.evaluate(() => Object.fromEntries(Object.entries(window.__evo.EVO_OFFS).map(([k, o]) => [k, o.d])));
  ok(offs.hr006 === 24 && offs.hr004 === 28 && offs.hf006 === 25 && offs.sflat === 18 && offs.sroll === 17 && offs.ohc === 20 && offs.hondak === 26.5 && offs.harley === 27 && offs.unsure === 27, 'per-type offsets 24/28/25/18/17/20/26.5, Harley 27');
  let e3 = await es(60, '050', '', 'sroll'); const dl = rule(60 + 27, 6500) - rule(e3.evo, 6500);
  ok(e3.evo === 77 && /solid roller/.test(e3.txt) && /15 to 25° over 168 cams/.test(e3.txt) && Math.abs(dl - 1.31) < 0.02, 'solid roller 60° at 0.050 in: 77° seat (range 15–25, 168 cams); primary ' + dl.toFixed(2) + ' in (' + (dl * 25.4).toFixed(0) + ' mm) shorter at 6,500 rpm than with +27');
  e3 = await es(48, '1mm', '', 'unsure'); ok(e3.evo === 68 && e3.type === 'ohc' && /1 mm/.test(e3.txt), 'overhead-cam card at 1 mm valve lift, type not given: +20 (68°)');
  e3 = await es(48, '1mm', '', 'hondak'); ok(e3.evo === 74.5, 'Honda K card: +26.5');
  e3 = await es(40, '053', '', ''); ok(e3.evo === 67 && /no seat data found/.test(e3.txt), 'Harley 0.053 in card: +27 labelled no seat data');
  e3 = await es(52, '050', '', ''); ok(e3.evo === 79 && /25 to 28°/.test(e3.txt) && /17° \(solid roller\)/.test(e3.txt), 'not sure: +27 as before, says the type range');
  const lib = await p.evaluate(() => { const L = window.__adv && document.getElementById('f-camlib'); return [...L.querySelectorAll('optgroup')].map(g => g.children.length); });
  ok(lib.length === 2 && lib[1] >= 38, 'cam pick-list: stock engines and ' + lib[1] + ' aftermarket cams in two groups');
  await tab('four-stroke');
  const setv = (id, v) => p.evaluate(([id, v]) => { const el = document.getElementById(id); if (el.dataset.kind) { el._b = +v; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } else { el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); } }, [id, v]);
  await setv('f-camlib', 'ls3'); await settle(p); await setv('f-rpm', 4600); await settle(p);
  const k3 = await p.evaluate(() => ({ key: document.getElementById('four-key').innerText, hint: document.getElementById('f-camlib-hint').textContent, ty: document.getElementById('f-camtype').value }));
  ok(/42\.5\s*in/.test(k3.key) && /107[89] mm|1,07[89] mm|1,080/.test(k3.key) && /0\.004 in \(0\.1016 mm\)/.test(k3.hint) && k3.ty === 'hr004', 'LS3 regression: 42.5 in (1,080 mm) at 4,600 rpm from GM\'s seat figure; its check lift 0.004 in shown');
  await setv('f-camlib', 'comp-lsr-235'); await settle(p);
  const c3 = await p.evaluate(() => ({ evo: document.getElementById('f-evo')._b, at: document.getElementById('f-camat').value, hint: document.getElementById('f-camlib-hint').textContent, basis: document.getElementById('f-evobasis').textContent, bore: document.getElementById('f-bore')._b }));
  ok(Math.abs(c3.evo - 58.5) <= 0.5 && c3.at === '050' && /82° seat at 0\.006 in/.test(c3.hint) && /82° seat to seat/.test(c3.basis) && /Fills the cam only/.test(c3.hint), 'aftermarket cam: COMP LSR 235 fills 58.5° at 0.050 in, uses its card seat 82° at 0.006 in');
  await setv('f-camlib', 'kel-1-tx272'); await settle(p);
  ok(await p.evaluate(() => document.getElementById('f-camat').value === '1mm' && document.getElementById('f-camtype').value === 'ohc' && /\+20° for its type/.test(document.getElementById('f-camlib-hint').textContent)), 'OHC card cam: 1 mm valve basis, +20 estimate');
  await setv('f-camlib', 'lt1'); await settle(p);
  ok(/one phaser position, range not published/.test(await p.evaluate(() => document.getElementById('f-camlib-hint').textContent)), 'phaser engine labelled one position, range not published');
  await setv('f-camlib', ''); await settle(p);
  // ---- item 4: drone (docs/RESEARCH_LOUDNESS_AND_DRONE_2026-11-23.md, Follow-up 2026-11-24 pass 2: P0, P1, P4, P5)
  const A = 'window.__adv';
  const rp4 = await p.evaluate(() => window.__adv.drRpm(70, 3.42, 0.70, 28 * 25.4));
  ok(Math.abs(rp4 - 2010) < 5, '700R4/4L60E 0.70, 3.42, 28 in (711 mm) tyre, 70 mph: ' + Math.round(rp4) + ' RPM (brief: 2,010)');
  ok(Math.abs(await p.evaluate(() => window.__adv.drRpm(65, 3.42, 0.67, 31 * 25.4)) - 1615) < 5, '6L80 3.42 31 in 65 mph: 1,615 RPM');
  const csvF = require('fs').readFileSync(__dirname + '/../../validation/loudness/cruise_firing_frequency.csv', 'utf8').trim().split('\n').slice(1, 60).map(l => l.match(/("[^"]*"|[^,]*)(,|$)/g).map(x => x.replace(/,$/, '').replace(/"/g, '')));
  const cm = await p.evaluate(rows => rows.map(r => window.__adv.drRpm(+r[6], +r[3], +r[1], +r[5])), csvF);
  ok(csvF.every((r, i) => Math.abs(cm[i] - +r[8]) <= 0.6 + 0.0006 * +r[8]), 'cruise RPM matches cruise_firing_frequency.csv for ' + csvF.length + ' rows (worst ' + Math.max(...csvF.map((r, i) => Math.abs(cm[i] - +r[8]))).toFixed(1) + ')');
  const bnd = await p.evaluate(() => ['coupe', 'sedan', 'suv3', 'regcab'].map(k => window.__adv.drBand(k, 0)));
  ok(Math.abs(bnd[0].bands[0].lo - 57.0) < 0.3 && Math.abs(bnd[0].bands[0].hi - 93.4) < 0.3 && !bnd[0].meas, 'coupe band from 0.90·c/2L ±15 % over its length range; formula only (no measured coupe)');
  const b21 = await p.evaluate(() => window.__adv.drBand('coupe', 2.1)); ok(Math.abs(b21.f1 - 0.9 * 343 / 4.2) < 0.01 && b21.typed, 'typed length 2.1 m (83 in): f1 = 0.90 × 343 ÷ 4.2 = 73.5 Hz');
  ok(bnd[1].bands.some(b => b.k === 'trunk') && bnd[2].bands.some(b => b.k === 'pump' && b.lo === 25 && b.hi === 50) && /38\.6/.test(bnd[2].meas), 'sedan trunk mode; SUV/minivan 25–50 Hz pumping band; measured check named');
  const nw = await p.evaluate(() => [1, 0.75, 0.5].map(x => window.__adv.drNotch(76.2 * x, 76.2, 10)));
  ok(Math.abs(nw[0] - 0.105) < 0.001 && Math.abs(nw[1] - 0.060) < 0.002 && Math.abs(nw[2] - 0.027) < 0.001, 'notch ≥ 10 dB: ±10.5 % same size, ±6.0 % 2¼ on 3 in, ±2.7 % 1½ on 3 in');
  const tn = await p.evaluate(() => window.__adv.drTones(8, 1200, 'v4')); ok(tn.some(t => t.deac && Math.abs(t.f - 40) < 0.01), 'V8 in V4 mode at 1,200 RPM: 40 Hz (RPM ÷ 30)');
  await tab('quick');
  const sv = (k, v) => p.evaluate(([k, v]) => { const el = document.querySelector('.dgx[data-k=' + k + ']'); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]);
  t = await txt(); ok(/Cabin drone: gearing and body/.test(t) && /2,200 RPM/.test(t) && /not how loud it is inside/.test(t), 'Quick: cabin drone card, the 2,200 guess named, where-not-how-loud said');
  const cr0 = await p.evaluate(() => window.__quick.quickParams().cruise);
  await sv('trans', '700r4'); await settle(p); await sv('axle', '3.42'); await settle(p); await sv('tyre', '28'); await settle(p); await sv('body', 'coupe'); await settle(p);
  t = await txt(); const cr1 = await p.evaluate(() => window.__quick.quickParams().cruise);
  ok(!(cr0 > 0) && Math.abs(cr1 - 2010) <= 5 && /2,01\d RPM at 70 mph \(113 km\/h\)/.test(t), 'gearing set: the Quick cruise becomes about 2,010 RPM (was the 2,200 fallback)');
  ok(/at 20 °C \(68 °F\).*at 43 °C \(110 °F\).*at 95 °C \(203 °F\)/.test(t) && /Cut long, trim back/.test(t) && /How wide the notch is/.test(t) && /raise/.test(t), 'J-pipe at three temperatures, cut long trim back, notch widths, raise-outside note');
  ok(/in the first cabin mode|in the second cabin mode/.test(t) && /Formula only/.test(t), 'tones in the coupe band flagged; formula-only label');
  await sv('trans', ''); await sv('body', ''); await settle(p);
  // ---- item 5: muffler families (docs/RESEARCH_MUFFLERS_2026-11-23.md pass 3 internals; muffler_internals.json, packing_materials.csv, perforate_patterns.csv)
  await tab('mufflers');
  const mf = (k, v) => p.evaluate(([k, v]) => { const el = document.querySelector('.mfx[data-k=' + k + ']'); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]);
  t = await txt(); ok(/Muffler family \(fills this tab\)/.test(t) && /What to do first/.test(t) && /Nothing here is a brand’s own internals/.test(t), 'Mufflers: family pick-list with what-to-do-first');
  await mf('fam', 'glasspack'); await settle(p); await mf('w', '4'); await mf('h', '4'); await mf('l', '23'); await settle(p);
  await p.evaluate(() => document.querySelector('button[data-mffill]').click()); await settle(p);
  let g5 = await p.evaluate(() => ({ por: document.getElementById('m-por')._b, ph: document.getElementById('m-ph')._b, core: document.getElementById('m-core').value, lch: document.getElementById('m-lch')._b, dch: document.getElementById('m-dch')._b, lay: document.getElementById('m-chlay').value }));
  ok(g5.por === 3 && Math.abs(g5.ph - 2.97) < 1e-9 && g5.core === 'louvre' && Math.abs(g5.lch - 584.2) < 0.01 && Math.abs(g5.dch - (101.6 - 2.4)) < 0.01 && g5.lay === 'through', 'glasspack in a 4 in round × 23 in case: louvre 3 % (measured), 2.97 mm, shell 99.2 mm, 584 mm long');
  t = await txt(); ok(/measured/.test(t) && /assumed/.test(t) && /maker/.test(t), 'numbers badged measured / assumed / maker');
  await mf('fam', 'chambered'); await settle(p); t = await txt(); ok(/patent/.test(t) && /39\.7 mm/.test(t) && /one plain chamber/.test(t), 'chambered: patent layout named, modelled as one plain chamber (assumed)');
  await mf('fam', 'straight'); await mf('pk', 'eglass'); await settle(p);
  await p.evaluate(() => { const el = document.getElementById('m-tmain'); el._b = 500; el.value = 932; el.dispatchEvent(new Event('input', { bubbles: true })); }); await settle(p);
  t = await txt(); ok(/427 °C/.test(t) && /above the e-glass mat limit/.test(t), 'E-glass mat at 500 °C gas: warns over its 427 °C (800 °F) limit');
  ok(/A void under 10 %/.test(t) && /about 9 dB\(A\) louder/.test(t) && /no measurement found/.test(t), 'packing wear: two sourced end points only');
  ok(await p.evaluate(() => Math.abs(window.__adv.mfPitch(3, 25.5) - 5.66) < 0.02 && Math.abs(window.__adv.mfPitch(2.38, 32.6) - 3.97) < 0.02), 'pitch rule: 3 mm at 25.5 % → 5.66 mm; 3/32 in at 32.6 % → 5/32 in (3.97 mm)');
  await mf('perf', 'p18_316'); await settle(p);
  ok(await p.evaluate(() => document.getElementById('m-por')._b === 40.3 && document.getElementById('m-ph')._b === 3.18), 'perforate pattern 1/8 on 3/16 fills 40.3 % and 3.18 mm');
  await p.evaluate(() => { const el = document.getElementById('m-tmain'); el._b = 343.333; el.dispatchEvent(new Event('input', { bubbles: true })); });
  // ---- item 6: presets (docs/RESEARCH_MOTORCYCLE_EXHAUST_2026-11-23.md P2.6; validation/other-engines/preset_candidates.csv; rotary_port_timing.csv)
  const pv = await p.evaluate(() => { const V = window.__presets.VEH, f = n => V.find(v => v.name === n) || {};
    return { cbx: f('1979–80 Honda CBX (inline six)'), cbx81: f('1981–82 Honda CBX Pro-Link (inline six, crossover)'), kz: f('1979–81 Kawasaki KZ1300 / Z1300 (inline six)'), k16: f('BMW K1600GT / GTL (inline-six, current maker rating)'),
      hor: f('2023+ Honda CB750 Hornet (270° parallel twin)'), lo: f('Briggs LO206 kart (fixed-exhaust class, locked)'), l5p: f('2024+ Duramax L5P 6.6 (V8 diesel)'), dmax: window.__presets.ENGLIB.dmax,
      n: V.filter(v => v.g === 'diesel').length + ' diesel, ' + V.filter(v => v.g === 'power').length + ' powersports' }; });
  ok(pv.cbx.tq === 53 && pv.cbx.tqRpm === 6500 && pv.cbx.red === 9500, 'CBX 1979–80: torque 53 lb-ft at 6,500 (was 63 at 8,000), redline 9,500 (was none)');
  ok(/crossover/.test(pv.cbx81.stockTxt) && pv.cbx81.hp === 100, '1981–82 CBX: its own preset with the crossover');
  ok(pv.kz.cc === 1286 && pv.kz.hp === 120 && pv.kz.tq === 85.3 && pv.kz.eng === 'm6', 'KZ1300: 1,286 cc, 120 hp at 8,000, 85.3 lb-ft at 6,500');
  ok(pv.k16.hpRpm === 6750 && pv.k16.tq === 132.8, 'K1600 current rating: 160 hp at 6,750, 132.8 lb-ft');
  ok(pv.hor.eng === 'p2_270' && pv.hor.cc === 755, 'CB750 Hornet 270° twin');
  ok(pv.lo.locked && pv.lo.locked.hdr === 444.5 && pv.lo.red === 6150, 'LO206: locked class, 17.50 in (444.5 mm) header, 6,150 rpm');
  ok(pv.l5p.eng === 'dmax' && pv.dmax.order.join('-') === '1-2-7-8-4-5-6-3', 'L5P: Duramax firing order 1-2-7-8-4-5-6-3 (' + pv.n + ')');
  const rp6 = await p.evaluate(() => window.__b5Test.ROT_PORTS.filter(q => q.k === '13brew').map(q => window.__b5Test.rotaryEvents(q))[0]);
  ok(rp6 && rp6.epo === 75 && rp6.epc === 48 && rp6.exDur === 393 && rp6.ovl === 3, '13B-REW port events from Mazda: EO 75° BBDC, EC 48° ATDC, 393 shaft°, overlap 3°');
  await p.evaluate(() => { const f = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }; f('v-class', 'car'); f('v-mode', 'veh');
    const o = [...document.getElementById('v-pick').options].find(o => /LO206/.test(o.text)); if (o) f('v-pick', o.value); }); await settle(p);
  await tab('quick'); t = await txt(); ok(/Locked class\./.test(t) && /444\.5 mm/.test(t), 'Quick: the locked class note shows for the kart preset');
  // ---- item 7: durability and flow (docs/RESEARCH_DURABILITY_2026-11-23.md pass 2, proposed_checks_pass2.csv; docs/RESEARCH_GASPATH_PARTS_2026-11-23.md flow losses)
  const a7 = await p.evaluate(() => { const A = window.__adv; return { bp: A.bpPowerBand(10342, 11.6), ceil: A.flowCeiling(60.2, 1.5 * 3386.39), kb: A.flowKbench(373, 60.2, 1.5 * 3386.39), or: [0.2, 0.5].map(A.orificeK), pk: A.pieK(90, 1.5, 7, 0.018) }; });
  ok(Math.abs(a7.bp.lo - 0.89) < 0.02 && Math.abs(a7.bp.hi - 5.35) < 0.05, 'back pressure → power: 1.5 psi (10.3 kPa) at 11.6 bar: ' + a7.bp.lo.toFixed(2) + ' to ' + a7.bp.hi.toFixed(2) + ' % (k 1–6; Davis measured 5 %)');
  ok(Math.abs(a7.ceil - 554) < 3 && Math.abs(a7.kb - 2.2) < 0.1, 'flow ceiling 2.5 in (60.2 mm ID) at 1.5 inHg: ' + Math.round(a7.ceil) + ' cfm (brief 554); 373 cfm → K_bench ' + a7.kb.toFixed(2) + ' (brief 2.2)');
  ok(Math.abs(a7.pk.mandrel - 0.25) < 0.03 && a7.pk.lo / a7.pk.mandrel > 1.1 && a7.pk.lo / a7.pk.mandrel < 1.25 && a7.pk.hi / a7.pk.mandrel < 1.4, '8-piece 90° pie cut at 1.5 D: ' + a7.pk.lo.toFixed(2) + ' to ' + a7.pk.hi.toFixed(2) + ' against mandrel ' + a7.pk.mandrel.toFixed(2));
  ok(Math.abs(a7.or[1] - 4.0) < 0.6, 'thin-plate orifice K at n 0.5: ' + a7.or[1].toFixed(2));
  await p.goto('file://' + __dirname + '/../index.html'); await p.waitForTimeout(800);   // a fresh page: the kart preset above has one cylinder
  await tab('headers'); t = await txt();
  const dr = await p.evaluate(() => window.__dur.last());
  ok(dr && dr.rows.some(r => /Heat cycles before a crack/.test(r.check) && /optimistic/.test(r.text)), 'restraint check: heat-cycle life, labelled optimistic');
  ok(dr.rows.some(r => /Gas temperature down the system/.test(r.check)) && dr.rows.some(r => /Wire insulation/.test(r.check)), 'D21 gas by station and D25 wire class rows');
  ok(/rule only/.test(t) && /8 in \(203 mm\)/.test(t), 'D24: Ford undercoat 8 in (203 mm) rule in the clearance table');
  ok(/ferritic exhaust-pipe tests/.test(t), 'ferritic test range named');
  ok(await p.evaluate(() => window.__designFix.lim.mild === 677), 'mild TMAX 677 °C kept (sourced: aluminized type 1), labelled in the code');
  await tab('cats'); t = await txt(); ok(/Power lost to this back pressure, wide band/.test(t) && /k from 1/.test(t), 'Cats tab: back pressure → power as a wide band');
  await tab('mufflers'); t = await txt(); ok(/Muffler flow rating check/.test(t) && /Ceiling for this inlet/.test(t), 'Mufflers tab: flow-rating ceiling check');
  // ---- item 8: other engines (docs/RESEARCH_TURBO_ROTARY_TWOSTROKE_2026-11-23.md item 5; docs/RESEARCH_DIESEL_POWERSPORTS_SMALL_ENGINES_2026-11-23.md items 1-4)
  const d8 = await p.evaluate(() => [window.__adv.dslPipe(500, 4, 4000), window.__adv.dslPipe(500, 5, 4000), window.__adv.dslPipe(306, 4, 4000)]);
  ok(d8[0].M > 0.24 && d8[0].M < 0.28 && d8[0].dp > 3000 && d8[0].dp < 4200 && d8[1].M > 0.14 && d8[1].M < 0.18 && d8[1].dp < 1400, 'diesel 500 hp: 4 in Mach ' + d8[0].M.toFixed(2) + ', ' + (d8[0].dp / 1000).toFixed(1) + ' kPa over 4 m; 5 in Mach ' + d8[1].M.toFixed(2) + ', ' + (d8[1].dp / 1000).toFixed(1) + ' kPa (brief: 0.24–0.27, 3–4 kPa; 0.15–0.17, about 1 kPa)');
  ok(Math.abs(d8[2].m - 0.297) < 0.01, '306 bhp: ' + d8[2].m.toFixed(3) + ' kg/s (genset sheet 0.305)');
  const pickV = name => p.evaluate(n => { const f = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }; f('v-class', 'car'); f('v-mode', 'veh');
    const o = [...document.getElementById('v-pick').options].find(o => o.text.indexOf(n) >= 0); if (o) f('v-pick', o.value); return !!o; }, name);
  ok(await pickV('Duramax L5P'), 'L5P preset in the picker'); await settle(p); await tab('quick'); t = await txt();
  ok(/Diesel: pipe size on mass flow/.test(t) && /after-treatment/.test(t) && /Too little/.test(t) && /Too much restriction/.test(t) && /29 to 35 kPa/.test(t), 'Quick on a diesel: mass-flow sizing, after-treatment kept, too little and too much both warned');
  ok(!/remove the (DPF|particulate filter|converter|catalyst)|delete/i.test(t.replace(/deletes monitors/g, '')), 'diesel card never advises removal');
  ok(await pickV('Honda GX390'), 'GX390 preset'); await settle(p); await tab('quick'); t = await txt();
  ok(/Off-road: sound limit and spark arrester/.test(t) && /96 dB\(A\)/.test(t) && /1,800 RPM, half of the 3,600/.test(t) && /0\.023 in \(0\.58 mm\)/.test(t), 'Quick on a small engine: 96 dB(A) J1287 at half max rpm (1,800), screen 0.023 in');
  await p.goto('file://' + __dirname + '/../index.html'); await p.waitForTimeout(800);
  await tab('two-stroke'); t = await txt();
  ok(/Which port event this length times/.test(t) && /35\.75 in \(908 mm\)/.test(t) && /41\.8 in \(1,063 mm\)/.test(t), '2-Stroke: says which port event, with the 1964 check case');
  await p.evaluate(() => { const el = document.querySelector('input.twx'); el.value = '130'; el.dispatchEvent(new Event('change', { bubbles: true })); }); await settle(p);
  ok(/Other convention: exhaust opens to transfers close/.test(await txt()), '2-Stroke: the other convention worked out with a transfer duration');
  // ---- end
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASS'); process.exit(fails.length ? 1 : 0);
})();
