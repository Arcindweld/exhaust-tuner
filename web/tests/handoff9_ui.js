// Sound round nine: the usability round three hand-offs in the Sound area (docs/USABILITY_ROUND3_2026-11-24.md). No wave runs.
//   J  the packed resonator as a one-tap street fix: QB_RES.on (default off) makes wsndAutoSys put the round-eight
//      stock-like resonator (4 x 14 in, 102 x 356 mm) in the line (W.res), changes qLegalKey (a street result is withdrawn),
//      and the street panel's fix list has its button;
//   K  a car built before 1975 has no converter in the sound (wsndCatOf null), even with a substrate set on the Cats tab;
//   L  on a car with a converter, the played crossover sits after the converter's outlet, and the notes say the converter's
//      place is the factory one, assumed for the sound;
//   M  no repository paths in the Sound tab's text (they are under Method and sources).
//   node tests/handoff9_ui.js   (from web/)
const { chromium } = require('playwright');
const { settle } = require('./settle');
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); const fails = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
  await pg.goto('file://' + process.cwd() + '/index.html#sound'); await settle(pg);
  // M
  const M = await pg.evaluate(() => { const p = document.getElementById('panel-sound'), hits = []; const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/\b(docs|validation|tools)\/[A-Za-z_]/.test(n.nodeValue)) hits.push(n.nodeValue.slice(0, 80)); return hits; });
  ok(!M.length, 'M: no repository paths in the Sound tab’s text' + (M.length ? ': ' + M.join(' | ') : ''));
  // J
  const J = await pg.evaluate(() => { const X = window.__wsnd, Lg = window.__legal; if (!Lg.QB_RES) return { none: true }; X.simInpRefresh(); const q = X.simInp();
    const off = X.wsndAutoSys(q), k0 = Lg.key(), fx = Lg.fixHtml('likely over'); Lg.QB_RES.on = true; const on = X.wsndAutoSys(q), k1 = Lg.key(); Lg.QB_RES.on = false;
    return { def: off.W ? off.W.res || null : 'noW', on: on.W ? on.W.res || null : 'noW', keyChanged: k0 !== k1, fx: /data-qres="1"/.test(fx), want: Lg.qResDims ? Lg.qResDims() : { D: 101.6, L: 355.6 } }; });   // (round eleven, item 4) the size this build's pipe gets
  ok(!J.none && J.def === null && J.on && Math.abs(J.on.D - J.want.D) < 1e-9 && Math.abs(J.on.L - J.want.L) < 1e-9, 'J: QB_RES.on (default off) puts the packed resonator sized for the build’s pipe in the played line (' + JSON.stringify(J) + ')');
  ok(J.keyChanged, 'J: the flag is in the street test’s build key (a stale result is withdrawn)');
  ok(J.fx, 'J: the street panel’s fix list has the button that adds it');
  // (conductor) on Quick the flag stays visible while the street result is withdrawn, and "Take it out" clears it
  const JQ = await pg.evaluate(async () => { const Lg = window.__legal, w = ms => new Promise(r => setTimeout(r, ms)); location.hash = 'quick'; await w(400);
    const before = !!document.getElementById('q-res-on'); Lg.QB_RES.on = true; window.dispatchEvent(new Event('hashchange')); location.hash = 'sound'; await w(300); location.hash = 'quick'; await w(500);
    const n = document.getElementById('q-res-on'), shown = !!n, both = shown && /\d+(\.\d+)? × \d+(\.\d+)? in \(\d+ × \d+ mm\)/.test(n.textContent), btn = n && n.querySelector('button[data-qres="0"]'); if (btn) btn.click(); await w(500);
    const after = !!document.getElementById('q-res-on'), off = Lg.QB_RES.on === false; Lg.QB_RES.on = false; location.hash = 'sound'; await w(300); return { before, shown, both, after, off }; });
  await settle(pg);
  ok(!JQ.before && JQ.shown && JQ.both && !JQ.after && JQ.off, 'J: Quick says the resonator is in the sound (both units) while the flag is on, and “Take it out” clears it (' + JSON.stringify(JQ) + ')');
  // L: the default V8 (two collectors) with a converter and an H-pipe 305 mm (12 in) after the collectors
  await pg.evaluate(() => { const e = document.getElementById('c-type'); e.value = 'oem600'; e.dispatchEvent(new Event('change', { bubbles: true })); }); await settle(pg);
  const L = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q); if (!A.W) return { noW: true };
    const W = Object.assign({}, A.W, { L: 2000, xo: 'quick', xoC: { type: 'h', pos: 305, dc: 50, tube: 100, name: 'H-pipe' } }), S = X.wsndSpec(q, { sys: W, whole: true });
    return { what: S.what, xo: S.spec.opt && S.spec.opt.crossover ? S.spec.opt.crossover.pos : null, notes: S.notes.filter(t => /converter|crossover|H-pipe/i.test(t)) }; });
  console.log('  L: ' + JSON.stringify({ xo: L.xo, notes: L.notes }).slice(0, 500));
  const catIn = /catalytic converter/.test(L.what || '');
  ok(catIn && L.xo && L.notes.some(t => /assumed factory place/.test(t) && /after it/.test(t)), 'L: with a converter in the line the H-pipe is played after it, and the notes say the converter’s place is assumed');
  // K: a 1967-69 Camaro preset, a substrate set on the Cats tab
  await pg.evaluate(() => { location.hash = 'quick'; const s = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }; s('v-mode', 'veh'); s('v-class', 'car'); s('v-make', ''); s('v-pick', [...document.getElementById('v-pick').options].find(o => o.text.startsWith('1967–69 Chevrolet Camaro SS 350')).value); }); await settle(pg);
  await pg.evaluate(() => { const e = document.getElementById('c-type'); e.value = 'oem600'; e.dispatchEvent(new Event('change', { bubbles: true })); location.hash = 'sound'; }); await settle(pg);
  const K = await pg.evaluate(() => { const X = window.__wsnd, Lg = window.__legal; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), S = A.W ? X.wsndSpec(q, { sys: A.W, whole: true }) : null;
    return { byYear: Lg.catByYear ? Lg.catByYear() : null, what: S ? S.what : '', notes: S ? S.notes.filter(t => /converter/i.test(t)) : [] }; });
  console.log('  K: ' + JSON.stringify(K).slice(0, 300));
  ok(K.byYear === true && !/catalytic converter/.test(K.what) && !K.notes.some(t => /too short for the converter/.test(t)), 'K: a 1967-69 Camaro plays no converter (built before 1975), and no “too short for the converter” note');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  await b.close(); console.log(fails.length ? fails.length + ' FAILED' : 'all pass'); process.exit(fails.length ? 1 : 0);
})();
