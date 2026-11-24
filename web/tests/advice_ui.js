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
  // ---- end
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASS'); process.exit(fails.length ? 1 : 0);
})();
