// Round fifteen (docs/ROUND15_2026-11-26.md): one check group per change.
//   node  2  the collector node chokes: the 660 twin's open 2-into-1 at full throttle 9,250 RPM on 20 mm cells settles (IMEP spread
//            under 1 % over 10 cycles; it was 15 to 19 %), the node's choked branch runs, and every node face leaves at or under
//            its own sound speed
//   plen  3  the plenum ports' inner end correction: every runner and the inlet lengthened by 0.8217 x the radius where they meet
//            the plenum, and the kernel's plenum rings at the analytic Helmholtz note with both end corrections (within 0.1 %;
//            it read 3 to 7 % high)
//   uel   6  "Unequal-length headers" on the Quick tab in Simple mode: on the 2004 Outback the lengths go into the sound (the
//            Sound tab's primary lengths), both units in its hint, and the quick preview says it is in it
//   hdruel 6 (usability audit five, finding 1) the Headers tab's "Unequal" primary lengths reach the sound on the 2004 Outback (the
//            header from the 4-Stroke tab, one collector): cylinders 3 and 4 12 in (305 mm) longer there give the played spec those
//            primaries, the note names them, and the preview's "Playing:" line lists each cylinder's primary in both units
//   settle 4 the target search's short runs settle the volumetric efficiency to 0.25 % with up to four more pairs of cycles (was 1 %,
//            two pairs): a stub solver whose VE still moves 0.5 % a pair gets the four pairs (before: none)
//   grid  1  the street reading's grid share: the centres kept (+3.6 car, +1.5 bike), the ranges widened to the evidence, asymmetric:
//            a car's share +0.1 (full mixing) to +4.9 (none), a bike's -3.5 to +3.8; the panel says what each end assumes
//   node tests/r15_ui.js index.html [part ...]   (from web/)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { settle } = require('./settle');
const PAGE = path.resolve(process.argv[2] || 'index.html');
const ONLY = process.argv.slice(3);
const want = k => !ONLY.length || ONLY.includes(k);
const TWIN = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'twin_open_r11.json'), 'utf8')).spec;
(async () => {
  const b = await chromium.launch();
  const fails = []; let pass = 0;
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (c) pass++; else fails.push(m); };
  const fresh = async (hash) => { const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await ctx.newPage();
    pg.on('pageerror', e => ok(false, 'page error: ' + e.message));
    await pg.goto('file://' + PAGE + '#' + (hash || 'quick')); await settle(pg); return { ctx, pg }; };
  const chgOf = pg => async (id, v, ev) => { await pg.evaluate(([id, v, ev]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(ev || 'change', { bubbles: true })); }, [id, String(v), ev || '']); await settle(pg); };

  // ---------- 2: the collector node chokes ----------
  if (want('node')) {
    const { ctx, pg } = await fresh('quick');
    const R = await pg.evaluate(spec => { const WS = window.__sim.WS, s = JSON.parse(JSON.stringify(spec)), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt);
      if (typeof WS.junctionNChoke !== 'function') return { none: true };
      let n = 0, sup = 0;
      let r = WS.runSpeed(eng, { rpm: 9250, cycles: 8, dx: 0.02 });
      r = WS.runSpeed(eng, { rpm: 9250, cycles: 14, dx: 0.02, state: r.state });
      const im = r.history.map(h => h.imep).slice(-10), mu = im.reduce((a, v) => a + v, 0) / im.length;
      // every node object in the run's state (it keeps its ends and its pressure): the choked solves it counted, its faces now
      const all = []; (function walk(o, d) { if (!o || typeof o !== 'object' || d > 4) return; if (Array.isArray(o.ends) && 'p' in o) { all.push(o); return; } for (const k in o) if (k !== 'P') walk(o[k], d + 1); })(r.state, 0);
      for (const j of all) { n += j.nChoke || 0; for (const E of j.ends) if (E.cs > 0 && Math.abs(E.us) > E.cs * (1 + 1e-9)) sup++; }
      // (round sixteen, changed expectation) with the valve on the pipe's arriving wave this run settles to a two-cycle pattern (IMEP
      // alternating 1.53 / 1.55 MPa, the same over 40 more cycles): settled means each of the interleaved sequences within 1 %
      const sp = a => { const m = a.reduce((x, v) => x + v, 0) / a.length; return 100 * (Math.max(...a) - Math.min(...a)) / m; };
      return { spread: Math.min(sp(im), Math.max(sp(im.filter((_, i) => i % 2 === 0)), sp(im.filter((_, i) => i % 2 === 1)))), whole: sp(im), broken: !!r.broken, nChoke: n, nodes: all.length, sup }; }, TWIN);
    ok(!R.none && !R.broken && R.spread < 1, 'node: the 660 twin\'s open 2-into-1 at full throttle 9,250 RPM settles on 20 mm cells (IMEP spread over 10 cycles ' + (R.none ? 'no choked node on this page' : R.spread.toFixed(2) + ' %, the one- or two-cycle pattern; ' + R.whole.toFixed(2) + ' % in all') + ', under 1 %; it was 15 to 19 %)');
    ok(!R.none && R.nChoke > 0 && R.sup === 0, 'node: the choked node ran (' + (R.none ? 0 : R.nChoke) + ' solves over ' + (R.nodes || 0) + ' node(s)) and no node face is left faster than its sound speed (' + (R.sup || 0) + ')');
    await ctx.close();
  }

  // ---------- 3: the plenum ports' end correction ----------
  if (want('plen')) {
    const { ctx, pg } = await fresh('quick');
    const R = await pg.evaluate(() => { const WS = window.__sim.WS, K = WS.PLEN_PORT;
      if (!(K > 0)) return { none: true };
      // a runner of 300 x 50 mm on a 5 L plenum fed by a 0.4 m x 60 mm inlet with a 55 mm throttle (cd 0.8): the pipes as built
      const intake = { segs: [{ L: 0.3, d0: 0.05, d1: 0.05 }], Tw: 320, plenum: { V_m3: 0.005, inlet: [{ L: 0.4, d0: 0.06, d1: 0.06 }], throttle: { d: 0.055, cd: 0.8 } } };
      const E1 = { bore: 0.0864, stroke: 0.0864, rod: 0.15, cr: 10, cd: 0.7, nIn: 2, dIn: 0.035, liftIn: 0.01, nEx: 2, dEx: 0.03, liftEx: 0.009, cam: { ivo: 20, ivc: 60, evo: 60, evc: 20 }, burn: { start: 20, dur: 50 }, afr: 13, eta: 0.7 };
      const eng = WS.makeEngine(E1, intake, { segs: [{ L: 0.6, d0: 0.04, d1: 0.04 }], Tw: 700, chambers: [] }, { phases: [0] }), st = WS.freshState(eng, 0.01);
      const runL = st.ins[0].reduce((a, P) => a + P.n * P.dx, 0), inL = st.plen.inlet.reduce((a, P) => a + P.n * P.dx, 0), de = 0.055 * Math.sqrt(0.8);
      // the Helmholtz ring of round fourteen's rig with the correction as plenPortOf applies it: 5 L on a 300 x 50 mm neck, 20 mm cells
      const GAM = WS.GAM, RG = WS.RG, CV = WS.CV, PA = WS.PATM, T0 = 298.15, C0 = Math.sqrt(GAM * RG * T0), V = 0.005, L = 0.3, d = 0.05, A = Math.PI / 4 * d * d, a = d / 2;
      const P = WS.makePipe({ L: L + K * a, dx: 0.02, area: () => A, T0, Tw: T0 }); P.slope = WS.LIMITERS.mc; WS.prim(P);
      const PL = { V, T: T0, x: 1, R: RG, m: (PA + 300) * V / (RG * T0) }; PL.p = PL.m * RG * PL.T / PL.V; P.left = WS.openEnd(-1, PA, T0, 1, 'unflanged'); P.right = WS.plenEnd(+1, PL);
      const dt = 0.8 * P.dx / C0, y = [], tt = []; let t = 0;
      while (t < 0.25) { WS.prim(P); PL.p = PL.m * RG * PL.T / PL.V; WS.stepPipe(P, dt); const j = P.n, U = PL.m * CV * PL.T + dt * P.f3[j], m2 = PL.m + dt * P.f1[j]; PL.m = m2; PL.T = U / (m2 * CV); y.push(PL.p - PA); tt.push(t); t += dt; }
      const zc = []; for (let i = 1; i < y.length; i++) if (tt[i] > 0.01 && y[i - 1] < 0 && y[i] >= 0) zc.push(tt[i - 1] + (tt[i] - tt[i - 1]) * (-y[i - 1]) / (y[i] - y[i - 1]));
      const f = (zc.length - 1) / (zc[zc.length - 1] - zc[0]), Le = L + 0.6133 * a + K * a;
      let lo = 1e-6, hi = Math.PI / 2 / Le - 1e-9; for (let it = 0; it < 200; it++) { const k = 0.5 * (lo + hi); if (Math.tan(k * Le) - A / (k * V) > 0) hi = k; else lo = k; }
      return { K, runL, inL, de, f, fA: 0.5 * (lo + hi) * C0 / (2 * Math.PI) }; });
    ok(!R.none && Math.abs(R.runL - (0.3 + 0.8217 * 0.025)) < 1e-9 && Math.abs(R.inL - (0.4 + 0.05 + 0.8217 * R.de / 2)) < 1e-9, 'plen: the runner and the plenum inlet are lengthened by 0.8217 x their radius where they meet the plenum (runner ' + (R.none ? '-' : (R.runL * 1000).toFixed(2) + ' mm, ' + (R.runL / 0.0254).toFixed(3) + ' in') + ')');
    ok(!R.none && Math.abs(R.f / R.fA - 1) < 0.001, 'plen: the 5 L (305 cu in) plenum on a 300 x 50 mm (11.8 x 1.97 in) neck rings at the analytic Helmholtz note with both end corrections (' + (R.none ? '-' : R.f.toFixed(2) + ' against ' + R.fA.toFixed(2) + ' Hz') + '; it read 59.1 against 57.2)');
    await ctx.close();
  }

  // ---------- 6: unequal-length headers from the Quick tab ----------
  if (want('uel')) {
    const { ctx, pg } = await fresh('quick'); const chg = chgOf(pg);
    await pg.evaluate(() => document.getElementById('m-simple').click()); await settle(pg);
    await chg('v-mode', 'veh'); await chg('v-class', 'car');
    await chg('v-make', await pg.evaluate(() => [...document.getElementById('v-make').options].map(o => o.value).find(v => /Subaru/.test(v))));
    await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /Outback 2\.5i/.test(o.text)).value));
    const vis = await pg.evaluate(() => { const s = document.getElementById('q-uel'); if (!s) return null; const r = s.getBoundingClientRect(), lab = s.closest('label'); return { shown: r.width > 0 && r.height > 0, lab: lab ? lab.textContent : '' }; });
    ok(!!vis && vis.shown && /Unequal-length headers/.test(vis.lab) && /boxer rumble/.test(vis.lab), 'uel: the Quick tab shows "Unequal-length headers" in Simple mode with a plain hint (' + (vis ? vis.lab.slice(0, 90) : 'none') + ')');
    if (vis) {
      await chg('q-uel', '1'); await pg.evaluate(() => { const u = document.getElementById('q-uellen'); u.focus(); u.value = document.getElementById('q-uellen-u').textContent === 'in' ? '0, 0, 12, 12' : '0, 0, 304.8, 304.8'; u.dispatchEvent(new Event('input', { bubbles: true })); u.blur(); }); await settle(pg);
      const R = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), sp = X.wsndSpec(q, { sys: A.W, whole: true });
        return { dl: X.SND_Q.primDL, hint: document.getElementById('q-uellen-hint').textContent, note: sp.notes.filter(t => /Primary lengths/.test(t)).join(' '), pc: sp.spec.exhaust.per_cyl ? sp.spec.exhaust.per_cyl.length : 0 }; });
      ok(R.dl && R.dl.length === 4 && Math.abs(R.dl[2] - 0.3048) < 0.001 && R.pc === 4 && /#3 \+12\.00 in/.test(R.note), 'uel: the lengths go into the sound: each cylinder its own primary, 3 and 4 12 in (305 mm) longer (' + R.note.slice(0, 120) + ')');
      ok(/#3 \+12\.00 in \(\+30[45] mm\)/.test(R.hint) && /In the sound/.test(R.hint), 'uel: the hint gives each length in both units and says it is in the sound (' + R.hint.slice(0, 120) + ')');
      const pm = await pg.evaluate(async () => { const b = [...document.querySelectorAll('button')].find(x => /Hear a quick preview/.test(x.textContent)); if (!b) return 'no button'; b.click();
        const t0 = Date.now(); while (Date.now() - t0 < 300000) { const m = document.getElementById('wsnd-msg'); if (m && /Quick preview: your build/.test(m.textContent)) return m.textContent; await new Promise(r => setTimeout(r, 500)); } return (document.getElementById('wsnd-msg') || {}).textContent || 'timeout'; });
      const msg = pm || '';
      ok(/Unequal-length headers are in it: #1 \+0\.00 in \(0 mm\), #2 \+0\.00 in \(0 mm\), #3 \+12\.00 in \(305 mm\)/.test(msg), 'uel: the quick preview says the unequal-length headers are in it (' + (msg.match(/Unequal-length[^.]*\./) || ['none'])[0].slice(0, 120) + ')');
      await pg.evaluate(() => { location.hash = 'quick'; }); await settle(pg); await chg('q-uel', '0');
      ok(await pg.evaluate(() => window.__wsnd.SND_Q.primDL === null && document.getElementById('q-uel-wrap').hidden), 'uel: "No" takes them out of the sound and hides the lengths');
    }
    await ctx.close();
  }

  // ---------- 1: the street reading's grid share, from all the evidence ----------
  if (want('grid')) {
    const { ctx, pg } = await fresh('quick');
    const R = await pg.evaluate(async () => { const Lg = window.__legal, C = Lg.ctx(), sp = Array.from({ length: 24 }, (_, i) => i === 7 ? 95 : 70);
      const car = Lg.reading({ rpm: C.T.rpm, spl24: sp, dx: 0.02 }, C, 95), raw = Lg.level(sp, C.T.rpm, C.h).la;
      const bike = Lg.reading({ rpm: 5250, spl24: sp, dx: 0.005 }, Object.assign({}, C, { bike: true, T: { rpm: 5250, test: 'j2825' } }), 96), braw = Lg.level(sp, 5250, C.h).la;
      Lg.LEGAL.res = { run: { rpm: C.T.rpm, spl24: sp, dx: 0.02 }, rpm: C.T.rpm, what: 'test' }; location.hash = 'sound'; await new Promise(r => setTimeout(r, 1500));
      const lr = [...document.querySelectorAll('#panel-sound .fig')].find(x => /Likely range/.test(x.innerText)), g = document.getElementById('legal-grid'); Lg.LEGAL.res = null;
      return { add: car.L.la - raw, dn: car.L.la - car.V.lo, up: car.V.hi - car.L.la, badd: bike.L.la - braw, bdn: bike.L.la - bike.V.lo, bup: bike.V.hi - bike.L.la, fig: lr ? lr.innerText.replace(/\s+/g, ' ') : '', cap: g ? g.innerText : '' }; });
    ok(Math.abs(R.add - 3.6) < 1e-9 && Math.abs(R.dn - Math.hypot(5.6, 3.5)) < 1e-9 && Math.abs(R.up - Math.hypot(5.6, 1.3)) < 1e-9, 'grid: a car’s 20 mm street hold keeps +3.6 dB and its range reaches the measured +0.1 to +4.9 (−' + R.dn.toFixed(2) + ' / +' + R.up.toFixed(2) + ' dB; it was ± 5.69)');
    ok(/fully mixed/.test(R.cap) && /not mixed at all/.test(R.cap) && /0\.1 to 4\.9 dB/.test(R.cap) && /−3\.5 \/ \+1\.3/.test(R.fig), 'grid: the panel says the low end assumes full mixing and the high end none, and the range figure carries it (' + R.cap.slice(0, 160) + ' | ' + R.fig.slice(0, 80) + ')');
    ok(Math.abs(R.badd - 1.5) < 1e-9 && Math.abs(R.bdn - Math.hypot(5.6, 5.0)) < 1e-9 && Math.abs(R.bup - Math.hypot(5.6, 2.3)) < 1e-9, 'grid: a bike’s 5 mm hold keeps +1.5 dB and its range reaches −3.5 (mixed) to +3.8 (unmixed) (−' + R.bdn.toFixed(2) + ' / +' + R.bup.toFixed(2) + '; it was ± 6.05, short of the mixed Moderate can)');
    await ctx.close();
  }

  // ---------- 4: the short runs' settle test ----------
  if (want('settle')) {
    const { ctx, pg } = await fresh('quick');
    const R = await pg.evaluate(() => { const T = window.__tgt; let ve = 1, pairs = 0;
      const WS = { runSpeed: (e, o) => { if (o.cycles === 2 && !o.record) { pairs++; ve *= 1.005; } else if (!o.record) ve = 1;
        return { state: { th: 1 }, imep: 1e5, ve, history: [{ ve: ve / 1.005 }, { ve }], rec: o.record ? { angle: [0, 1] } : null }; } };
      T.tgtShortRun(WS, {}, 2000, { load: 'fixed', pFix: 50000, dx: 0.02 }, null); return { pairs }; });
    ok(R.pairs === 4, 'settle: a short run whose volumetric efficiency still moves 0.5 % a pair runs four more pairs to settle (' + R.pairs + '; before the round none: its test was 1 %)');
    await ctx.close();
  }

  // ---------- 6 (audit five, finding 1): the Headers tab's unequal lengths in the sound ----------
  if (want('hdruel')) {
    const { ctx, pg } = await fresh('quick'); const chg = chgOf(pg);
    await chg('v-mode', 'veh'); await chg('v-class', 'car');
    await chg('v-make', await pg.evaluate(() => [...document.getElementById('v-make').options].map(o => o.value).find(v => /Subaru/.test(v))));
    await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /Outback 2\.5i/.test(o.text)).value));
    await pg.evaluate(() => { location.hash = 'headers'; }); await settle(pg);
    await chg('h-lenmode', 'unequal');
    const base = await pg.evaluate(() => { const e = document.getElementById('h-len-c3'); return e ? { v: +e.value, u: (e.parentElement.querySelector('em') || {}).textContent } : null; });
    if (base) for (const c of [3, 4]) await pg.evaluate(([c, v]) => { const e = document.getElementById('h-len-c' + c); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [c, String(base.v + (base.u === 'in' ? 12 : 304.8))]);
    await settle(pg); await pg.evaluate(() => { location.hash = 'quick'; }); await settle(pg);
    const R = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), sp = X.wsndSpec(q, { sys: A.W, whole: true }), pc = sp.spec.exhaust.per_cyl;
      return { src: X.state().WAM_UI ? X.state().WAM_UI.src : null, dl: X.SND_Q.primDL, n: pc ? pc.length : 0, L: pc ? pc.map(g => (g || sp.spec.exhaust.segs).reduce((a, x) => a + x.L, 0)) : [], note: sp.notes.filter(t => /Primary lengths|Unequal-length headers/.test(t)).join(' ') }; });
    ok(!!base && R.dl === null && R.n === 4 && Math.abs(R.L[2] - R.L[0] - 0.3048) < 1e-6 && Math.abs(R.L[3] - R.L[1] - 0.3048) < 1e-6 && /Headers tab/.test(R.note), 'hdruel: the Headers tab\'s unequal lengths are in the played spec, 3 and 4 12 in (305 mm) longer, and the note says where they come from (' + R.note.slice(0, 140) + '; ' + JSON.stringify([R.src, R.n, R.L.map(v => +v.toFixed(3))]) + ')');
    const pm = await pg.evaluate(async () => { const b = [...document.querySelectorAll('button')].find(x => /Hear a quick preview/.test(x.textContent)); if (!b) return 'no button'; b.click();
      const t0 = Date.now(); while (Date.now() - t0 < 300000) { const m = document.getElementById('wsnd-msg'), p = document.getElementById('wsnd-playing'); if (m && /Quick preview: your build/.test(m.textContent) && p) return p.textContent; await new Promise(r => setTimeout(r, 500)); } return 'timeout'; });
    const mm = [...(pm.match(/each cylinder’s primary \(the Headers tab’s unequal lengths\): ([^;]*)/) || ['', ''])[1].matchAll(/#\d [\d.]+ in \((\d+) mm\)/g)].map(m => +m[1]);
    ok(mm.length === 4 && Math.abs(mm[2] - mm[0] - 305) <= 1 && Math.abs(mm[3] - mm[1] - 305) <= 1, 'hdruel: the "Playing:" line lists each cylinder\'s primary in both units (' + ((pm.match(/each cylinder[^;]*/) || [pm.slice(0, 160)])[0]).slice(0, 200) + ')');
    await ctx.close();
  }

  await b.close();
  console.log(pass + ' PASS, ' + fails.length + ' FAIL'); if (fails.length) { fails.forEach(f => console.log('  - ' + f)); process.exit(1); }
})();
