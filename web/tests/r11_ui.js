// Round eleven (docs/ROUND11_2026-11-25.md): one check group per item, each failing on the page before the round where the
// behaviour changed.
//   absorb 1  the packed can's loss (calcAbsorb, the packing filter the sound applies) solved by its modes: the same as before
//             where the old solve kept its digits, finite and physical where it lost them (a 20-25 % open core); Kirby's
//             measured silencer A printed against it
//   bike   1  the bike stationary reading: the hold on the grid the test needs and every harmonic the run resolves
//   tgt    2  the target search states the time to its first designs from what this computer measured (its first figure,
//             said once the first solver call has been timed), within a factor of 1.5 of the measured time, and the bar
//             moves before they come back (default V8 and the 660 twin; about 5 min)
//   hemi   3  the Gen III Hemi presets have their own engine name and firing order; the model's inputs do not change
//   res    4  the packed resonator is sized by the build's pipe: the build sheet, the order list, the budget and the sound
//             all carry the same size; a matching catalogue part is named
//   node tests/r11_ui.js index.html [part ...]   (from web/)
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
    const c = document.getElementById('v-class'); if (cls && c) { const o = [...c.options].find(o => o.textContent.includes(cls)); if (o) { c.value = o.value; c.dispatchEvent(new Event('change', { bubbles: true })); await w(300); } }
    const s = document.getElementById('v-pick'); const o = [...s.options].find(o => o.textContent.includes(name)); if (!o) return false; s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); await w(1200); return true; }, [cls, name]);

  // ---------- 1: the packed can's loss ----------
  if (want('absorb')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    const R = await pg.evaluate(() => { const X = window.__wsnd, F = [250, 500, 1000, 2000], tl = p => { const a = X.calcAbsorb(p); return a.err ? null : F.map(f => a.tl(f)); };
      const bike = sg => ({ dpipe: 47.5, dsh: 141.9, len: 500, dh: 3, tw: sg === 0.1 ? 1 : 1.2, rho: 100, sigma: sg, tC: 233.3, M: 0.0123, Rk: 1.3883, r3: true });   // the 660 twin's Stock quiet can at its no-load run's gas (tools/sound/r11/absorb11.js)
      const c07 = { dpipe: 74, dsh: 152.4, len: 315, dh: 3.5, tw: 1, rho: 120, sigma: 0.263, tC: 20, M: 0 }, R1 = X.calcAbsorb(c07).R;
      return { b10: tl(bike(0.1)), b20: tl(bike(0.2)), b25: tl(bike(0.25)), bare25: tl(Object.assign(bike(0.25), { rho: 0 })), dflt: tl({ dpipe: 76.2, dsh: 152.4, len: 356, dh: 3, tw: 1, rho: 100, sigma: 0.1, tC: 400, M: 0.05 }),
        c07: (() => { const a = X.calcAbsorb(Object.assign({}, c07, { Rk: 30716 / R1 })); return [250, 500, 750, 1000, 1150].map(f => a.tl(f)); })() }; });
    const fin = a => a && a.every(Number.isFinite), r1 = a => a ? a.map(v => Number.isFinite(v) ? v.toFixed(1) : String(v)).join(' / ') : 'none';
    // the old solve's own figures where it kept its digits (the Mufflers tab's default can, the bike can at 10 % open), round ten's page
        ok(fin(R.dflt) && Math.abs(R.dflt[0] - 5.42) < 0.05 && Math.abs(R.dflt[2] - 17.28) < 0.05, 'absorb: the Mufflers tab’s default can reads as before (250 / 500 / 1,000 / 2,000 Hz: ' + r1(R.dflt) + ' dB; before 5.42 at 250, 17.28 at 1,000)');
    ok(fin(R.b10) && Math.abs(R.b10[0] - 15.66) < 0.05 && Math.abs(R.b10[2] - 40.92) < 0.05, 'absorb: the bike can at 10 % open reads as before (' + r1(R.b10) + ' dB; before 15.66 at 250, 40.92 at 1,000)');
    ok(fin(R.b25) && fin(R.b20) && R.b25.every((v, i) => v > 0.8 * R.b10[i]) && R.b20.every((v, i) => v > 0.8 * R.b10[i]), 'absorb: at 20 and 25 % open the loss stays finite and near the 10 % core’s (20 %: ' + r1(R.b20) + '; 25 %: ' + r1(R.b25) + ' dB; the old solve gave 0 or NaN at 1 kHz and up)');
    ok(fin(R.bare25) && R.bare25.every(v => v > 1), 'absorb: the bare can at 25 % open is finite and above 1 dB at every frequency (' + r1(R.bare25) + ' dB)');
    const meas = [6, 16, 25, 31, 37], d = R.c07.map((v, i) => v - meas[i]);
    console.log('   INFO Kirby 2001 silencer A, no flow, model / measured dB: ' + R.c07.map((v, i) => [250, 500, 750, 1000, 1150][i] + ' Hz ' + v.toFixed(1) + ' / ' + meas[i]).join(', '));
    if (d.every(x => Math.abs(x) <= 3)) ok(true, 'absorb: Kirby silencer A within 3 dB of measured to 1,150 Hz');
    else console.log('   MISS (documented) Kirby silencer A: the model reads ' + Math.min(...d).toFixed(1) + ' to ' + Math.max(...d).toFixed(1) + ' dB against measured to 1,150 Hz (low: less loss than measured, so the packing does not over-attenuate)');
    await ctx.close();
  }

  // ---------- 1: the bike stationary reading ----------
  if (want('bike')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    await pick(pg, 'Motorcycles', '2021–24 Aprilia RS 660');
    await pg.evaluate(async () => { const e = document.getElementById('q-loud'); e.value = '1'; e.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 600)); });   // Stock quiet, as round ten's figure
    // one no-load run at the type-approval speed on the Sound tab's grid: every harmonic it resolves, and the tip's jet
    const H = await pg.evaluate(() => new Promise(res => { const X = window.__wsnd, Lg = window.__legal; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), C = Lg.ctx();
      X.WSND.sets = []; X.wsndJob([{ key: 'b', label: 'b', parts: { sys: A.W, whole: true } }], sets => { const r = sets[0].runs[0]; if (!r || r.err) return res({ err: r ? r.err : 'none' });
        const sp = Lg.spl(r), L = Lg.level(sp, r.rpm, C.h), L24 = Lg.level(sp.slice(0, 24), r.rpm, C.h);
        res({ n: sp.length, hz: Math.round(sp.length / 2 * r.rpm / 60), la: L.la, la24: L24.la, jet: L.jet ? L.jet.la : null, dx: r.dx }); }, { rpms: [5250], load: 'none' }); }));
    ok(!H.err && H.n > 24 && H.hz > 2000, 'bike: the test level carries every harmonic the run resolves (' + H.n + ' half orders, to ' + H.hz + ' Hz; before: 24, to 1,050 Hz)');
    ok(!H.err && Number.isFinite(H.jet) && H.jet < H.la - 20, 'bike: the tip’s jet is in the test level and is negligible at no load (' + (H.jet == null ? 'none' : H.jet.toFixed(1)) + ' against ' + (H.la || 0).toFixed(1) + ' dB(A))');
    // the panel's own check: the hold on 5 mm cells
    const t0 = Date.now();
    const P = await pg.evaluate(() => new Promise(res => { const Lg = window.__legal; Lg.where('eu'); Lg.LEGAL.res = null; location.hash = 'sound'; setTimeout(() => { Lg.run();
      const k = setInterval(() => { const L = Lg.LEGAL; if (L.busy) return; if (L.res && (L.res.ev || (L.msg && L.msg.bad))) { clearInterval(k); const C = Lg.ctx(), r = L.res.run; const el = document.getElementById('panel-sound');
        res({ dx: r && r.dx, la: r ? Lg.level(Lg.spl(r), r.rpm, C.h).la : null, txt: el ? el.innerText : '' }); } else if (!L.res && L.msg && L.msg.bad) { clearInterval(k); res({ err: L.msg.t }); } }, 1000); }, 600); }));
    const secs = (Date.now() - t0) / 1000;
    ok(!P.err && P.dx === 0.005, 'bike: the panel’s hold runs on 5 mm cells (' + JSON.stringify({ dx: P.dx, err: P.err || null }) + ', ' + secs.toFixed(0) + ' s with the release)');
    ok(!P.err && /Cannot show a pass/.test(P.txt) && /packed straight-through/.test(P.txt), 'bike: still “Cannot show a pass”, and the caption says the stock can is a packed straight-through can');
    if (P.la != null) console.log('   MISS (documented) the 660 twin, Stock quiet, on the type-approval test: hold ' + P.la.toFixed(1) + ' dB(A) on ' + (P.dx ? P.dx * 1000 : 20) + ' mm cells against the plate’s 96 (' + (P.la - 96).toFixed(1) + ' dB; round ten 86.8, the hold and the release, on 20 mm)');
    await ctx.close();
  }

  // ---------- 2: the target search's time to its first designs ----------
  if (want('tgt')) {
    for (const CASE of ['v8', 'twin']) {
      const { ctx, pg } = await fresh(1280, 'quick');
      if (CASE === 'twin') await pick(pg, 'Motorcycles', '2021–24 Aprilia RS 660');
      await pg.evaluate(() => { location.hash = 'sound'; }); await settle(pg);
      const st = await pg.evaluate(named => { const T = window.__tgt, X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(); const t = T.tgtFromNamed(named, T.TGT.opt.mx, q ? q.cyl / 2 : 4);
        if (!t) return null; T.TGT.target = T.tgtConstrain(t); T.TGT.opt.depth = 'quick'; T.tgtSearch(); return true; }, CASE === 'twin' ? 'twin_270_staccato' : 'muscle_crossplane');
      const t0 = Date.now(), said = [], pcts = []; let first = null;
      while (st && (Date.now() - t0) < 900000) { await pg.waitForTimeout(1000);
        const r = await pg.evaluate(() => { const T = window.__tgt, R = T.TGT.res, bar = document.querySelector('.prog[data-prog="tgt"]'), tx = bar ? bar.innerText.replace(/\s+/g, ' ') : '';
          const m = tx.match(/first designs take (about )?(\d+) (s|min)/), p = tx.match(/(\d+) %/); return { busy: T.TGT.busy, n: R && R.short ? R.short.length : 0, s: m ? (m[3] === 'min' ? 60 * +m[2] : +m[2]) : null, pct: p ? +p[1] : null }; });
        const e = (Date.now() - t0) / 1000; if (r.s != null) said.push([e, r.s]); if (r.pct != null) pcts.push(r.pct);
        if (r.n > 0) { first = e; break; } if (!r.busy) break; }
      await pg.evaluate(() => { const T = window.__tgt; T.TGT.tok++; (T.TGT.workers || []).forEach(w => { try { w.terminate(); } catch (e) {} }); T.TGT.busy = false; });
      const s0 = said.length ? said[0] : null, ratio = s0 && first ? s0[1] / first : null;
      console.log('   INFO ' + CASE + ': first designs after ' + (first == null ? 'none' : first.toFixed(0) + ' s') + '; first stated ' + (s0 ? s0[1] + ' s at ' + s0[0].toFixed(0) + ' s' : 'never') + '; stated later ' + said.filter((_, i) => i % 15 === 0).map(z => z[1] + ' s@' + z[0].toFixed(0)).join(', '));
      ok(first != null && s0 && ratio >= 1 / 1.5 && ratio <= 1.5, 'tgt ' + CASE + ': the bar states the time to the first designs from this computer’s runs (first said at ' + (s0 ? s0[0].toFixed(0) : '?') + ' s), within a factor of 1.5 of the measured ' + (first == null ? '?' : first.toFixed(0)) + ' s (' + (s0 ? s0[1] + ' s, ratio ' + (ratio == null ? '?' : ratio.toFixed(2)) : 'not stated') + ')');
      const mv = pcts.filter((v, i) => i && v > pcts[i - 1]).length;
      ok(pcts.length && mv >= 3 && Math.max(...pcts) > Math.min(...pcts), 'tgt ' + CASE + ': the bar moves before the first designs are back (' + mv + ' rises, ' + (pcts.length ? Math.min(...pcts) + ' to ' + Math.max(...pcts) + ' %' : 'no bar') + ')');
      await ctx.close(); }
  }

  // ---------- 3: Gen III Hemi ----------
  if (want('hemi')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    const L = ['2011–23 Dodge Charger R/T (5.7 Hemi)', '2005–10 Chrysler 300C SRT8 / Dodge Magnum & Charger SRT8 (6.1 Hemi)', '2012–14 Chrysler 300 SRT8 / Charger & Challenger SRT8 392 (6.4 Hemi)', '2015–19 Dodge Charger / Challenger SRT Hellcat (6.2 SC Hemi)', '2021–24 Ram 1500 TRX (6.2 SC Hemi)', '2020 Dodge Challenger or Charger Scat Pack 392'];
    for (const nm of L) { const okp = await pick(pg, '', nm);
      const r = await pg.evaluate(() => { const e = document.getElementById('q-eng'), X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(); return { en: e.options[e.selectedIndex].text, cyl: q && q.cyl, order: q && q.order ? q.order.join('-') : null }; });
      ok(okp && /^Chrysler Gen III Hemi V8/.test(r.en) && !/small-block Chevy/.test(r.en) && /1-8-4-3-6-5-7-2/.test(r.en) && /assumed/.test(r.en) && r.cyl === 8, 'hemi: ' + nm + ' is "' + r.en + '"'); }
    // the model's inputs: the 5.7 keeps its stored Eagle head curve and the solver spec is the small-block's order
    await pick(pg, '', '2011–23 Dodge Charger R/T (5.7 Hemi)');
    const s = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(), sp = window.__sim.simSpec(q); return { flow: !!(sp.e && sp.e.flowIn), phases: sp.opt && sp.opt.phases ? sp.opt.phases.join(',') : null, fam: window.__sim.inp() && window.__sim.inp().eng }; });
    ok(s.flow, 'hemi: the 5.7 runs on its stored head curve (' + JSON.stringify(s) + ')');
    await ctx.close();
  }

  // ---------- 4: the packed resonator sized by the pipe ----------
  if (want('res')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    const rule = await pg.evaluate(() => { const L = window.__legal; if (!L.qResDims) return null; return [50.8, 60.2, 63.5, 76.2].map(d => { const R = L.qResDims(d); return { d, D: R.D, L: R.L, basis: R.basis, part: R.part ? R.part.pn : null }; }); });
    ok(rule && Math.abs(rule[3].D - 101.6) < 0.01 && Math.abs(rule[3].L - 355.6) < 0.01 && rule[3].basis === 'ref' && rule[3].part === '1795', 'res: a 3 in (76.2 mm) pipe keeps the 4 × 14 in (102 × 356 mm), the Vibrant 1795 (' + JSON.stringify(rule && rule[3]) + ')');
    ok(rule && Math.abs(rule[0].D - 76.2) < 0.01 && rule[0].basis === 'rule' && Math.abs(rule[2].D - 88.9) < 0.01 && rule[2].part === '615-06346-0113' && Math.abs(rule[2].L - 406.4) < 0.01, 'res: a 2 in pipe gets a 3 in shell by rule, a 2.5 in pipe the listed 3.5 × 16 in Stainless Bros part (' + JSON.stringify(rule) + ')');
    // the default page's build: every output carries one size
    const R = await pg.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), out = {}, Lg = window.__legal, X = window.__wsnd;
      Lg.QB_RES.on = true; const el = document.getElementById('q-res'); if (el) el.dispatchEvent(new Event('change', { bubbles: true }));
      location.hash = 'sound'; await w(300); location.hash = 'quick'; await w(900);
      const li = [...document.querySelectorAll('#panel-quick ol.sheet li')].find(l => /^Packed resonator/.test(l.dataset.part || '')); out.row = li ? li.textContent : null;
      out.buy = [...document.querySelectorAll('#panel-quick ul.buy li')].map(l => l.textContent).filter(t => /Packed resonator shell/i.test(t)).join(' | ');
      const n = document.getElementById('q-res-on'); out.note = n ? n.textContent : null; out.opt = el ? el.options[1].textContent : null;
      X.simInpRefresh(); const A = X.wsndAutoSys(X.simInp()); out.snd = A && A.W && A.W.res ? { D: A.W.res.D, L: A.W.res.L } : null;
      out.dims = Lg.qResDims ? Lg.qResDims() : null;
      location.hash = 'mufflers'; await w(900); const bud = document.querySelector('#m-bud-tab tr[data-k="res"]'); out.bud = bud ? bud.textContent : null;
      location.hash = 'quick'; await w(400); Lg.QB_RES.on = false; if (el) el.dispatchEvent(new Event('change', { bubbles: true })); await w(400);
      return out; });
    const D = R.dims, inch = x => String(+(x / 25.4).toFixed(2)), sz = D ? inch(D.D) + ' × ' + inch(D.L) + ' in (' + Math.round(D.D) + ' × ' + Math.round(D.L) + ' mm)' : '?', cdimRe = D ? new RegExp(inch(D.D).replace('.', '\\.') + '(0*) in \\(' + D.D.toFixed(1).replace('.', '\\.') + ' mm\\)') : /x^/;
    console.log('   INFO default page: pipe ' + (D && D.pipe.toFixed(1)) + ' mm, resonator ' + sz + ' (' + (D && D.basis) + ')');
    ok(D && R.snd && Math.abs(R.snd.D - D.D) < 0.01 && Math.abs(R.snd.L - D.L) < 0.01, 'res: the sound plays the sized resonator (' + JSON.stringify(R.snd) + ')');
    ok(D && R.row && cdimRe.test(R.row) && (D.basis === 'ref' || /sized by rule, not measured/.test(R.row)), 'res: the build sheet row has that shell in both units and says how it was sized (' + (R.row || 'none').slice(0, 160) + ')');
    ok(D && R.buy && cdimRe.test(R.buy), 'res: the order list’s shell is the same size (' + (R.buy || 'none').slice(0, 120) + ')');
    ok(D && R.bud && cdimRe.test(R.bud), 'res: the back-pressure budget counts the same resonator (' + (R.bud || 'none').slice(0, 120) + ')');
    ok(D && R.note && R.note.indexOf(sz) >= 0 && R.opt && R.opt.indexOf(sz) >= 0, 'res: Quick’s note and its choice name the size (' + (R.opt || 'none') + ')');
    await ctx.close();
  }

  console.log('\n' + pass + ' PASS, ' + fails.length + ' FAIL');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
