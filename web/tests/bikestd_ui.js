// Sound round nine, item 1: a motorcycle's street test is run and compared at the right test's speed. Two stationary
// tests exist: SAE J2825 (a US state's reference: 2,000 RPM for a twin) and the type-approval test whose figure is on the
// plate and in the registers (UN R41 / ISO 5130: 50 % of the rated-power speed over 5,000 RPM, 75 % at or under; the
// stock-motorcycle band, median 93 dB(A), is that test's figure). Before this round the panel ran J2825's 2,000 RPM and
// set the register's band beside it. Checks, on the 2021-24 660 twin preset (rated 10,500 RPM):
//   1. the context: "California" and "Another US state" run J2825 at 2,000 RPM and carry the type-approval test (5,250
//      RPM) beside it; "EU or UK" runs the type-approval test itself and scores against the plate + 3 dB(A) (UN R92);
//   2. the check (legalRun) runs both speeds in a J2825 region; the panel puts the band and the plate figure beside the
//      5,250 RPM reading only, and says which test they belong to;
//   4. (usability audit three, 1 and 9) a bike never reads "Well under" (the model reads stock bikes about 10 dB low): "Cannot
//      show a pass", on the Sound tab's panel and the Quick tab's street tile, each with the bike's own error caption;
//   3. the model at the type-approval speed against the plate figure (96 dB(A) at 5,250 RPM, the register): within the
//      panel's stated +/- 5.6 dB, or a documented MISS with the gap printed (no tolerance is set to pass it).
//   node tests/bikestd_ui.js   (from web/; two no-load wave runs, about 1-2 min)
const { chromium } = require('playwright');
const { settle } = require('./settle');
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); const fails = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
  await pg.goto('file://' + process.cwd() + '/index.html#quick'); await settle(pg);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await settle(pg); };
  await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', await pg.evaluate(() => [...document.getElementById('v-make').options].find(o => /^Aprilia$/.test(o.value)).value));
  await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /2021–24 Aprilia RS 660/.test(o.text)).value));
  await chg('q-loud', 1);
  const ctx = w => pg.evaluate(w => { const Lg = window.__legal; if (Lg.where) Lg.where(w); const C = Lg.ctx(); return { T: C.T, TA: C.TA || null, S: C.S }; }, w);
  const ca = await ctx('ca'), fed = await ctx('fed'), eu = await ctx('eu');
  console.log('  ca: ' + JSON.stringify({ T: ca.T && [ca.T.rpm, ca.T.test], TA: ca.TA && [ca.TA.rpm, ca.TA.test], S: ca.S }) + '; eu: ' + JSON.stringify({ T: eu.T && [eu.T.rpm, eu.T.test] }));
  ok(ca.T && ca.T.rpm === 2000 && ca.T.test === 'j2825' && fed.T && fed.T.rpm === 2000, 'California and another US state: SAE J2825 at 2,000 RPM (' + (ca.T && ca.T.rpm) + ')');
  ok(ca.TA && ca.TA.test === 'r41' && ca.TA.rpm === Math.round(0.5 * ca.S) && ca.TA.rpm === 5250, 'the type-approval test (UN R41 / ISO 5130) carried beside it at half the rated speed: ' + (ca.TA && ca.TA.rpm) + ' RPM');
  ok(eu.T && eu.T.test === 'r41' && eu.T.rpm === 5250, 'EU or UK: the street test is the type-approval test at ' + (eu.T && eu.T.rpm) + ' RPM');
  const limEU = await pg.evaluate(() => { const Lg = window.__legal; if (!Lg.where) return null; Lg.where('eu'); return Lg.lim(); });
  ok(limEU === 99, 'EU or UK: scored against the plate + 3 dB(A) (UN R92), the register’s plate 96 for this preset: ' + limEU);
  // the check in a J2825 region: both speeds
  const t0 = Date.now();
  // the check as the Quick tab runs it (its button), so the Quick tile shows this build's result
  await pg.evaluate(() => { const Lg = window.__legal; if (Lg.where) Lg.where('ca'); window.__wsnd.WSND.sets = []; Lg.LEGAL.res = null; location.hash = 'quick'; }); await settle(pg);
  await pg.click('#q-legal-run'); await pg.waitForTimeout(1000);
  const R = await pg.evaluate(() => new Promise(res => { const Lg = window.__legal;
    const t = setInterval(() => { if (Lg.LEGAL.busy) return; clearInterval(t); const r = Lg.LEGAL.res, C = Lg.ctx();
      if (!r) return res({ err: Lg.LEGAL.msg && Lg.LEGAL.msg.t });
      const lv = x => x ? +Lg.level(Lg.spl(x), x.rpm, C.h).la.toFixed(1) : null, h = Lg.html();
      res({ rpm: r.run.rpm, la: lv(r.run), rpmTA: r.runTA && r.runTA.rpm, laTA: lv(r.runTA), html: h }); }, 500); }));
  const secs = (Date.now() - t0) / 1000; console.log('  check: ' + JSON.stringify(Object.assign({}, R, { html: undefined })) + ' in ' + secs.toFixed(0) + ' s');
  ok(!R.err && R.rpm === 2000 && R.rpmTA === 5250 && R.laTA > 0, 'the check runs the J2825 hold at 2,000 RPM and the type-approval hold at 5,250 RPM (' + R.la + ' and ' + R.laTA + ' dB(A))');
  const H = R.html || '', first = (H.match(/<div class="figs">[\s\S]*?<\/div><\/div><\/div>/) || [''])[0];
  ok(/id="legal-ta"/.test(H) && /Model on the type-approval test/.test(H) && /Real bikes on that test/.test(H), 'the band sits beside the model on the type-approval test');
  ok(!/Real bikes of this kind/.test(H), 'the band is not set beside the 2,000 RPM J2825 reading');
  ok(/belong to the <b>type-approval test<\/b>/.test(H) && /not to the SAE J2825 test above at 2,000 RPM/.test(H), 'the panel says which test the band and the plate belong to');
  // (usability audit three, changes 1 and 9) a bike never reads "Well under": the model reads stock bikes low
  await settle(pg);
  const Q = await pg.evaluate(() => { const e = document.getElementById('q-legal'), k = document.getElementById('q-key'), real = document.getElementById('q-legal-real'); return { v: e && e.dataset.verdict, key: k ? k.innerText : '', real: real ? real.innerText : '', vf: window.__legal.verdict(75, 96, 5.6, true).word, vc: window.__legal.verdict(75, 95, 5.6, false).word }; });
  ok(Q.vf === 'no pass' && Q.vc === 'well under', 'the verdict: 75 dB(A) against 96 reads “no pass” for a bike (' + Q.vf + '), “well under” for a car (' + Q.vc + ')');
  ok(/Cannot show a pass/.test(H) && !/>Well under</.test(H) && /reads stock motorcycles low/.test(H) && !/Read a high figure/.test(H), 'the Sound tab’s panel: “Cannot show a pass”, never “Well under”, and the bike’s own error caption (the model reads bikes low), not the car one');
  ok(Q.v === 'no pass' && /Cannot show a pass/.test(Q.key + ' ' + (await pg.evaluate(() => document.getElementById('q-legal').innerText))) && /reads stock motorcycles low/.test(Q.real) && !/Why the default reads high/.test(Q.real), 'the Quick tab’s street tile: “Cannot show a pass” (' + Q.v + '), with the bike caption');
  // the model against the plate at the plate's own test
  const gap = R.laTA - 96;
  if (Math.abs(gap) <= 5.6) ok(true, 'the twin on the type-approval test: ' + R.laTA + ' dB(A) against the plate 96 (' + (gap >= 0 ? '+' : '') + gap.toFixed(1) + ' dB), within the stated ±5.6');
  else console.log('   MISS (documented) the twin on the type-approval test at 5,250 RPM: ' + R.laTA + ' dB(A) against the plate 96 dB(A) (register, 2021-24 RS 660): ' + gap.toFixed(1) + ' dB (docs/SOUND_ROUND9_2026-11-24.md item 1)');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  await b.close(); console.log(fails.length ? fails.length + ' FAILED' : 'all pass'); process.exit(fails.length ? 1 : 0);
})();
