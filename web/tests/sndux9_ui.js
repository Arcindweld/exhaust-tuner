// Sound round nine: the Sound-area items of usability audit three (docs/USABILITY_AUDIT_3_2026-11-24.md, changes in
// brackets). One quick-preview wave run; the rest reads the page.
//   E [6]  on the example pipe length the Drone check and the summary give no verdict either (the tile says "Not checked");
//   B [2]  the preview's first line says what the run built: the example length first, and a crossover "in it" only when the
//          run's own spec has one;
//   F [12] a cancelled design's card reads "not run (stopped)", not -238.9 dB(A), -Infinity or 3.0 phon; [13] the step
//          message carries no design count of its own (the one count is under "Best so far"); [11] the bar says when the
//          first designs are due (checked in the code's message, by a short search started and cancelled);
//   G [14] the A/B caption names the listener as the play message does and says the converters are in the sound;
//   H [16, 17, 19] solver choices are Expert-only; the target's reading notes are Expert-only; a bike's Sound tab does not
//          say "true duals"; the street panel's first paragraph on a bike has no car limit; the hearing units are folded.
//   node tests/sndux9_ui.js   (from web/)
const { chromium } = require('playwright');
const { settle } = require('./settle');
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); const fails = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
  const T0 = Date.now();
  await pg.goto('file://' + process.cwd() + '/index.html#sound'); await settle(pg);
  // E
  const E = await pg.evaluate(() => { const t = document.getElementById('panel-sound').innerText; return { tile: !!document.getElementById('s-len-assumed'), un: !!document.getElementById('s-drone-unchecked'), t }; });
  ok(E.tile && E.un, 'E: on the example length the Drone check says “Not checked” as the tile does');
  ok(!/No drone expected|Drone is (likely|possible)|No tone crosses a resonance|Likely drone\.|Minor risk\. Only weak/.test(E.t), 'E: no drone verdict anywhere on the tab while the length is the example');
  // G
  const G = await pg.evaluate(() => { const T = window.__tgt; try { T.TGT.res = null; } catch (e) {} return document.getElementById('panel-sound').innerHTML; });
  ok(!/Catalytic converters are not in the played sound/.test(G), 'G: the target scope no longer says the converters are not in the played sound');
  // H: solver choices Expert-only, hearing units folded
  const H = await pg.evaluate(() => { const lab = t => [...document.querySelectorAll('#panel-sound label')].find(l => l.textContent.indexOf(t) === 0 || (l.querySelector('.lab') && l.querySelector('.lab').textContent.indexOf(t) === 0));
    const adv = t => { const l = lab(t); return l ? l.classList.contains('adv') : null; };
    return { perf: adv('Perforated cores'), xm: adv('How an X or H joins'), fl: adv('Muffler-opening flow-noise law'), r7: /\((before )?round seven\)/.test(document.getElementById('panel-sound').innerText) }; });
  ok(H.perf === true && H.xm === true && H.fl === true, 'H: the solver choices (perforated cores, X model, flow-noise law) are Expert-only (' + JSON.stringify(H) + ')');
  ok(!H.r7, 'H: no “(round seven)” or “(before round seven)” in the Sound tab’s text');
  const hear = await pg.evaluate(() => { const T = window.__tgt; if (!T.tgtHearHtml) return ''; const c = { card: { la: { idle: 80, cruise: 85, top: 95 }, anchors: { idle: { m: { LN: 80, N: 16, S: 1.2, F: 0.3 } }, cruise: { m: { LN: 85, N: 22, S: 1.3 } }, top: { m: { LN: 95, N: 45, S: 1.5, aud: 3 } } } } }; return T.tgtHearHtml(c, { idle: 800, cruise: 2500, top: 5500 }); });
  ok(/^<p class="cap tgt-hear">How it sounds/.test(hear) && /<details[^>]*><summary>The hearing measures, with their units<\/summary>[\s\S]*phon/.test(hear), 'H: a target card leads with plain words, the units (phon, sone, acum, vacil) in a fold');
  // F [12]
  const F = await pg.evaluate(() => { const T = window.__tgt; if (!T.tgtLevelsTxt) return { none: true }; const c = { card: { la: { idle: 80.4, cruise: -238.9, top: -Infinity }, anchors: { cruise: { m: { LN: 3, N: 0 } }, top: { m: { LN: 3, N: 0 } } } } }, X = { idle: 800, cruise: 2500, top: 5500 };
    const was = T.TGT.res; T.TGT.res = { stage: 'run' }; const lv = T.tgtLevelsTxt(c, X), hh = T.tgtHearHtml(c, X); T.TGT.res = was; return { lv, hh }; });
  ok(!F.none && /800 RPM 80\.4 dB\(A\)/.test(F.lv) && /2,500 RPM not run \(stopped\)/.test(F.lv) && /5,500 RPM not run \(stopped\)/.test(F.lv) && !/-238|Infinity/.test(F.lv + F.hh) && !/3\.0 phon/.test(F.hh), 'F: a speed whose run did not finish reads “not run (stopped)” (' + (F.lv || '') + ')');
  // F [13], [11] and G's caption, from a search started and cancelled
  await pg.selectOption('#tgt-preset', 'race'); await settle(pg); await pg.click('button[data-tgt="desc"]'); await settle(pg);
  await pg.evaluate(() => { const T = window.__tgt; window.__wsnd.WSND.dx = 0.04; T.TGT.opt.n = 6; T.TGT.opt.refine = false; T.TGT.lim = { fams: ['cur/none', 'cur/x', 'cur/h'], budget: 10 }; T.TGT.opt.tmax = 0; }); await settle(pg);
  await pg.click('button[data-tgt="run"]'); await pg.waitForTimeout(5000);
  const P = await pg.evaluate(() => { const b = document.getElementById('prog-tgt') || [...document.querySelectorAll('[id^="prog"]')].find(e => /target/i.test(e.textContent)); const re = /(first designs (in about|take)|timing this computer’s first runs)[^)]*\)/; return { bar: b ? b.textContent : document.body.innerText.match(re) ? document.body.innerText.match(re)[0] : '' }; });   // (round eleven, item 2) the time to the first designs from the measured rate, or that it is being timed
  ok(/first designs in about \d+ min|first designs take (about )?\d+ (s|min) on this computer|timing this computer’s first runs/.test(P.bar), 'F: before the first design is back the progress says when the first designs are due (' + P.bar.slice(0, 120) + ')');
  await pg.click('button[data-tgt="cancel"]'); await settle(pg);
  const src = await pg.evaluate(() => window.__tgt.tgtSearch.toString());
  ok(!/R\.nTried\+' designs tried so far/.test(src) && /the count under “Best so far” below/.test(src), 'F: the step message has no count of its own; the designs are counted once, under “Best so far”');
  // the A/B caption is written with results; read it from the function's text
  const html = require('fs').readFileSync(process.cwd() + '/index.html', 'utf8');
  ok(html.indexOf('heard 6 ft (1.83 m) behind the tips and 3 ft (0.9 m) to one side, in free field (no ground or walls reflecting)') > 0 && html.indexOf('the exhaust and the intake mouth') > 0 && !/standing behind the car as set under Hear the model/.test(html), 'G: the A/B caption names the listener as the play message does (6 ft, 1.83 m behind; free field in plain words; the intake mouth)');
  // B: the preview
  await pg.evaluate(() => { location.hash = 'quick'; }); await settle(pg);
  await pg.click('#start button[data-start="hear"]'); await pg.waitForTimeout(1500);
  await pg.waitForFunction(() => !window.__wsnd.WSND.busy, null, { timeout: 400000 }); await settle(pg);
  const B = await pg.evaluate(() => { const X = window.__wsnd, q = X.simInp(), A = X.wsndAutoSys(q), parts = A.W ? { sys: A.W, whole: true } : { line: false, whole: true }, S = X.wsndSpec(q, parts);
    return { t: X.WSND.msg && X.WSND.msg.t || '', xo: !!(A.W && A.W.xo && A.W.xo !== 'none'), xoName: A.W && A.W.xoC ? A.W.xoC.name : null, built: !!(S.spec.opt && S.spec.opt.crossover) }; });
  console.log('  preview: ' + JSON.stringify(Object.assign({}, B, { t: B.t.slice(0, 260) })));
  ok(/^Pipe length not entered: this plays an example 102 in/.test(B.t), 'B: with the length blank the preview opens with the example length it plays');
  ok(!B.xo || (B.built ? new RegExp('The ' + B.xoName + ' is in it').test(B.t) : !/ is in it\./.test(B.t) && /is not in it/.test(B.t)), 'B: the crossover is said to be in the preview only when the run built it (' + (B.xo ? B.xoName + (B.built ? ' built' : ' not built') : 'no crossover in the build') + ')');
  // H [17]: a bike
  await pg.evaluate(() => { const s = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }; s('v-mode', 'veh'); s('v-class', 'bike'); s('v-make', [...document.getElementById('v-make').options].find(o => /^Yamaha$/.test(o.value)).value); s('v-pick', [...document.getElementById('v-pick').options].find(o => /MT-07/.test(o.text)).value); location.hash = 'sound'; }); await settle(pg);
  const K = await pg.evaluate(() => ({ t: document.getElementById('panel-sound').innerText, leg: window.__legal.html() })); { const i = K.t.toLowerCase().indexOf('true duals'); console.log('  bike text “true duals” at: ' + (i >= 0 ? JSON.stringify(K.t.slice(Math.max(0, i - 120), i + 60)) : 'none')); }
  ok(!/true duals/i.test(K.t), 'H: a bike’s Sound tab does not say “true duals”');
  ok(!/California’s limit is 95 dBA for cars/.test(K.leg), 'H: the street panel’s first paragraph on a bike has no car limit');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  await b.close(); console.log((fails.length ? fails.length + ' FAILED' : 'all pass') + ' (' + ((Date.now() - T0) / 1000).toFixed(0) + ' s)'); process.exit(fails.length ? 1 : 0);
})();
