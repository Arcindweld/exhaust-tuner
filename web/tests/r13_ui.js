// Round thirteen (docs/ROUND13_2026-11-26.md): one check group per change, each failing on the page before the round.
//   mega      3a  the played system's megaphone (the 4-Stroke tab's header) named, with its size in both units: the "Playing:"
//                 line and the preview's message after a quick preview of the default V8, and once on Quick's street panel
//   esttime   3c  "Hear my exhaust"'s first-guess time on a two-cylinder engine as measured (the 660 twin: 79 s measured;
//                 the button said about 2 min before)
//   bikewords 3d  no car wording on a bike: the oxygen-sensor line of the order list, the Sound tab's drone tile with the
//                 example length; the fix list's "measured on cars" line, from the page's own hook without a run
//   parts     3e  "Hear each part" marked out of date once the build changes (the 660 twin, How loud)
//   bikegrid  3f  the bike's grid share set from all three cans (+1.5 dB, ±2.3; it was +0.6, ±1.2 from one can)
//   choke     2   the 660 twin through its played line at 9,750 RPM runs finite (it broke down in its first cycle)
//   node tests/r13_ui.js index.html [part ...]   (from web/)
const { chromium } = require('playwright');
const path = require('path');
const { settle } = require('./settle');
const PAGE = path.resolve(process.argv[2] || 'index.html');
const ONLY = process.argv.slice(3);
const want = k => !ONLY.length || ONLY.includes(k);
(async () => {
  const b = await chromium.launch();
  const fails = []; let pass = 0;
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (c) pass++; else fails.push(m); };
  const fresh = async (w, hash) => { const ctx = await b.newContext({ viewport: { width: w || 1280, height: 900 } }); const pg = await ctx.newPage();
    pg.on('pageerror', e => ok(false, 'page error: ' + e.message));
    await pg.goto('file://' + PAGE + '#' + (hash || 'quick')); await settle(pg); return { ctx, pg }; };
  const pick = async (pg, cls, name) => pg.evaluate(async ([cls, name]) => { const w = t => new Promise(r => setTimeout(r, t));
    const m = document.getElementById('v-mode'); if (m && m.value !== 'veh') { m.value = 'veh'; m.dispatchEvent(new Event('change', { bubbles: true })); await w(300); }
    const c = document.getElementById('v-class'); if (cls && c) { const o = [...c.options].find(o => o.textContent.includes(cls) || o.value === cls); if (o) { c.value = o.value; c.dispatchEvent(new Event('change', { bubbles: true })); await w(300); } }
    const s = document.getElementById('v-pick'); const o = [...s.options].find(o => o.textContent.includes(name)); if (!o) return false; s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); await w(1200); return true; }, [cls, name]);
  const both = /\d+(\.\d+)? in \(\d+(\.\d+)? mm\) to \d+(\.\d+)? in \(\d+(\.\d+)? mm\) over \d+(\.\d+)? in \(\d+ mm\)/;

  // ---------- 3a: the megaphone in the played system named ----------
  if (want('mega')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    const q = await pg.evaluate(() => { const e = document.getElementById('q-mega'); return e ? e.innerText : null; });
    ok(q && /megaphone/.test(q) && both.test(q) && /4-Stroke tab/.test(q), 'mega: Quick’s street panel says the sound uses the 4-Stroke tab’s header with its megaphone (' + (q || 'none').slice(0, 200) + ')');
    await pg.evaluate(() => { const b = document.querySelector('button[data-start="hear"]'); if (b) b.click(); });
    await pg.waitForFunction(() => window.__wsnd.WSND.sets.length && !window.__wsnd.WSND.busy, null, { timeout: 300000 }); await settle(pg);
    const A = await pg.evaluate(() => ({ playing: (document.getElementById('wsnd-playing') || {}).innerText || '', msg: (document.getElementById('wsnd-msg') || {}).innerText || '' }));
    ok(/megaphone/.test(A.playing) && both.test(A.playing) && /step back down to \d+(\.\d+)? in \(\d+(\.\d+)? mm\)/.test(A.playing), 'mega: the “Playing:” line names the header’s megaphone and the step back down, both units (' + (A.playing.match(/The 4-Stroke.*?(starts|mm\))\./) || ['none'])[0] + ')');
    ok(/megaphone/.test(A.msg) && both.test(A.msg), 'mega: the preview’s message names it too (' + (A.msg.match(/The 4-Stroke.*?(starts|mm\))\./) || ['none'])[0].slice(0, 200) + ')');
    await ctx.close();
  }

  // ---------- 3c: the first-guess time on a twin ----------
  if (want('esttime')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    ok(await pick(pg, 'bike', '2021–24 Aprilia RS 660'), 'esttime: the 660 twin picked');
    await pg.evaluate(async () => { location.hash = 'sound'; await new Promise(r => setTimeout(r, 1200)); }); await settle(pg);
    const t = await pg.evaluate(() => { const b = document.querySelector('button[data-wsnd="listen"]'); return b ? b.textContent : ''; });
    const m = /about (\d+) (s|min)/.exec(t), secs = m ? (+m[1]) * (m[2] === 'min' ? 60 : 1) : null;
    ok(secs != null && secs >= 60 && secs <= 100, 'esttime: the twin’s button gives about ' + (secs || '?') + ' s against the 79 s measured (' + t + ')');
    await ctx.close();
  }

  // ---------- 3d: bike wording ----------
  if (want('bikewords')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    ok(await pick(pg, 'bike', '2021–24 Aprilia RS 660'), 'bikewords: the 660 twin picked');
    await settle(pg);
    const R = await pg.evaluate(async () => { const all = document.body.innerText; location.hash = 'sound'; await new Promise(r => setTimeout(r, 1200));
      const snd = document.body.innerText, fx = window.__legal.fixHtml('likely over');
      return { obd: /on OBD-II cars/.test(all), sensor: (all.match(/one ahead of each converter[^\n]*/) || [null])[0], car: /not your car’s/.test(snd), bikeLen: /not your bike’s/.test(snd), fix: /These effects were measured on cars; none was measured on a motorcycle/.test(fx) }; });
    ok(!R.obd && R.sensor && /check yours/.test(R.sensor), 'bikewords: the oxygen-sensor line has no “OBD-II cars” on a bike (' + (R.sensor || 'no sensor line').slice(0, 140) + ')');
    ok(!R.car && R.bikeLen, 'bikewords: the Sound tab says “not your bike’s” for the example length, never “your car’s”');
    ok(R.fix, 'bikewords: the fix list on a bike says the effects were measured on cars (from the page’s own hook, no run)');
    await ctx.close();
  }

  // ---------- 3e: "Hear each part" marked out of date ----------
  if (want('parts')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    ok(await pick(pg, 'bike', '2021–24 Aprilia RS 660'), 'parts: the 660 twin picked');
    await pg.evaluate(async () => { location.hash = 'sound'; await new Promise(r => setTimeout(r, 1200)); const b = document.querySelector('button[data-wsnd="parts"]'); if (b) b.click(); });
    await pg.waitForFunction(() => window.__wsnd.WSND.sets.length > 1 && !window.__wsnd.WSND.busy, null, { timeout: 900000 }); await settle(pg);
    const A = await pg.evaluate(() => !!document.getElementById('wsnd-stale'));
    await pg.evaluate(async () => { location.hash = 'quick'; await new Promise(r => setTimeout(r, 600)); const e = document.getElementById('q-loud'); e.value = e.value === '2' ? '3' : '2'; e.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 800)); location.hash = 'sound'; await new Promise(r => setTimeout(r, 1200)); });
    await settle(pg);
    const B = await pg.evaluate(() => { const s = document.getElementById('wsnd-stale'); return s ? s.innerText : null; });
    ok(!A, 'parts: right after “Hear each part” nothing is marked');
    ok(B && /Not for this build/.test(B), 'parts: after How loud changes, “Hear each part” is marked for an earlier build (' + (B || 'none').slice(0, 120) + ')');
    await ctx.close();
  }

  // ---------- 3f: the bike's grid share from all three cans ----------
  if (want('bikegrid')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    const R = await pg.evaluate(() => { const Lg = window.__legal, C = Lg.ctx(), sp = Array.from({ length: 24 }, (_, i) => i === 7 ? 95 : 70);
      const bike = Lg.reading({ rpm: 5250, spl24: sp, dx: 0.005 }, Object.assign({}, C, { bike: true, T: { rpm: 5250, test: 'j2825' } }), 96);
      return { add: bike.L.la - Lg.level(sp, 5250, C.h).la, dn: bike.L.la - bike.V.lo, up: bike.V.hi - bike.L.la }; });
    // (round fifteen, item 1: changed expectation) the bike's centre kept, its range widened to its mixed and unmixed cans: +1.5 dB, -3.5 to +3.8 (was ± 2.3)
    ok(Math.abs(R.add - 1.5) < 1e-9 && Math.abs(R.dn - Math.hypot(5.6, 5.0)) < 1e-9 && Math.abs(R.up - Math.hypot(5.6, 2.3)) < 1e-9, 'bikegrid: a bike’s 5 mm hold gets +1.5 dB and −' + R.dn.toFixed(2) + ' / +' + R.up.toFixed(2) + ' (the three cans, mixed and unmixed: -3.5 to +3.8)');
    await ctx.close();
  }

  // ---------- 2: the twin's line at 9,750 RPM ----------
  if (want('choke')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    ok(await pick(pg, 'bike', '2021–24 Aprilia RS 660'), 'choke: the 660 twin picked');
    const R = await pg.evaluate(() => { const X = window.__wsnd, WS = window.__sim.WS; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), sp = X.wsndSpec(q, { sys: A.W, whole: true }), s = sp.spec;
      const out = {}; for (const rpm of [9000, 9750, 9900, 10400]) { const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), o = X.wsndSpeedRun(WS, eng, rpm, { load: 'wot', dx: 0.02 }, null);
        out[rpm] = { broken: !!o.y.broken, imep_bar: +(o.y.imep / 1e5).toFixed(2) }; } return out; });
    ok(!R[9000].broken && !R[9750].broken && !R[9900].broken && !R[10400].broken, 'choke: the twin through its played line runs finite at 9,000, 9,750, 9,900 (the target search’s top speed) and 10,400 RPM (' + JSON.stringify(R) + ')');
    await ctx.close();
  }

  console.log('\n' + pass + ' PASS, ' + fails.length + ' FAIL');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
