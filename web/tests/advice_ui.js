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
  // ---- end
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASS'); process.exit(fails.length ? 1 : 0);
})();
