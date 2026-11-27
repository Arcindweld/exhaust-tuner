// Round twelve (docs/ROUND12_2026-11-25.md): one check group per item, each failing on the page before the round where the
// behaviour changed.
//   guard  1  every packed or perforated two-duct loss the page works out (calcAbsorb: the packing filter, the Mufflers tab's
//             packed can, the resonator, the muffler designer; calcPlug: the Mufflers tab's plug muffler) over porosity 5 to
//             40 % and the catalogue's straight-through range of tube, shell and length: never "not a number", never negative,
//             never under 0.01 dB above 500 Hz when packed (a packed element always takes something out), never stuck near 0 over a third of an octave above 500 Hz when bare; and the
//             plug muffler against an independent finite-difference solve (tools/sound/r12/plug12.js) where the old solve
//             lost its digits
//   street 2  the target search's street figure is the street panel's own reading (one function, legalReading): the same
//             build's street run read by both gives the same figure, every resolved harmonic and the tip's jet included
//   grid   3  the bike stationary reading: the grid's correction and its spread stated, and the likely range carrying them
//   twin   4  the 660 twin's power curve says what its dip through the played system is
//   time   6  the Hear button and the street check state their time from this computer's measured rate
//   node tests/r12_ui.js index.html [part ...]   (from web/)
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

  // ---------- 1: the guard on every packed / perforated loss ----------
  if (want('guard')) {
    const { ctx, pg } = await fresh(1280, 'mufflers');
    const G = await pg.evaluate(() => {
      const FS = []; for (let f = 50; f <= 4000; f *= Math.pow(2, 1 / 6)) FS.push(f);
      // the raw loss from the element's four-pole (no clipping at 0, no cap): 20 log10 |T11 + T12/Z + Z T21 + T22| / 2
      const raw = (T, Z) => { const re = T[0].re + T[1].re / Z + Z * T[2].re + T[3].re, im = T[0].im + T[1].im / Z + Z * T[2].im + T[3].im; return 20 * Math.log10(Math.hypot(re, im) / 2); };
      const bad = { nan: [], neg: [], zero: [] }, IN = 25.4; let n = 0, nPlug = 0;
      const check = (name, p, packed, tlAt) => { const v = FS.map(tlAt); n++;
        const at = (k, f) => name + ' ' + JSON.stringify(p) + ' at ' + Math.round(f) + ' Hz';
        v.forEach((x, k) => { if (!Number.isFinite(x)) bad.nan.push(at(k, FS[k])); else if (x < -1e-6) bad.neg.push(at(k, FS[k]) + ': ' + x.toFixed(2)); });
        if (packed) v.forEach((x, k) => { if (FS[k] > 500 && Number.isFinite(x) && x < 0.01) bad.zero.push(at(k, FS[k]) + ': ' + x.toFixed(3)); });
        else { let run = 0; v.forEach((x, k) => { if (FS[k] > 500 && Number.isFinite(x) && x < 0.01) { if (++run >= 2) bad.zero.push(at(k, FS[k]) + ': ' + x.toFixed(4) + ' over a third of an octave'); } else run = 0; }); } };
      // the catalogue's straight-through parts (tools/sound/r12/results/plugsum.txt): inlet 1 to 5 in, case 2.5 to 8 in, body 2 to 29 in
      for (const din of [1, 2, 3, 5]) for (const D of [2.5, 4, 6, 8]) { if (D < din + 0.4) continue;
        for (const L of [2, 6, 14, 29]) for (const por of [5, 10, 15, 20, 25, 30, 35, 40]) for (const rho of [0, 100]) for (const tC of [20, 400]) {
          const pa = { dpipe: din * IN, dsh: D * IN, len: L * IN, dh: 3, tw: 1.2, rho, sigma: por / 100, tC, M: tC > 100 ? 0.05 : 0 }, ab = window.__calcAbsorb(pa);
          if (!ab.err) { const Zc = ab.rho0 * ab.c / (Math.PI * (pa.dpipe / 2000) ** 2); check('calcAbsorb', pa, rho > 0, f => raw(ab.T(f), Zc)); }
          for (const fr of [0.3, 0.5]) { const pp = { dpipe: din * IN, dsh: D * IN, lch: L * IN, lperf: fr * L * IN, dh: 3, tw: 1.2, rho, sigma: por / 100, tC, M: 0 }, pl = window.__plug(pp);
            if (!pl.err) { nPlug++; const Z1 = pl.rho0 * pl.c / pl.S1; check('calcPlug', pp, rho > 0, f => raw(pl.T(f), Z1)); } } } }
      // the plug muffler where the old solve broke, against the finite-difference solve (plug12.js, 800 cells, Richardson)
      const P = (din, D, lch, lperf, por, rho, tC) => window.__plug({ dpipe: din * IN, dsh: D * IN, lch: lch * IN, lperf: lperf * IN, dh: 3, tw: 1.2, rho, sigma: por / 100, tC, M: 0 });
      const fd = [[P(1.5, 3.6, 30, 15, 40, 100, 20), 1500, 51.9646], [P(2.5, 6, 30, 15, 25, 100, 400), 1000, 41.1787], [P(2.5, 6, 30, 15, 25, 100, 400), 2500, 70.3403]]
        .map(([pl, f, ref]) => ({ f, ref, v: raw(pl.T(f), pl.rho0 * pl.c / pl.S1) }));
      return { n, nPlug, nan: bad.nan.length, neg: bad.neg.length, zero: bad.zero.length, ex: [].concat(bad.nan.slice(0, 2), bad.neg.slice(0, 2), bad.zero.slice(0, 2)), fd }; });
    console.log('   INFO guard: ' + G.n + ' elements (' + G.nPlug + ' plug mufflers), 37 frequencies each, 50 Hz to 4 kHz');
    ok(G.nan === 0, 'guard: no loss is “not a number” (' + G.nan + ' found' + (G.ex.length ? '; e.g. ' + G.ex[0] : '') + ')');
    ok(G.neg === 0, 'guard: no loss is negative (' + G.neg + ' found)');
    ok(G.zero === 0, 'guard: no packed loss falls to 0 (under 0.01 dB) above 500 Hz and no bare loss sits at 0 over a third of an octave above 500 Hz (' + G.zero + ' found' + (G.zero ? '; e.g. ' + G.ex[G.ex.length - 1] : '') + ')');
    ok(G.fd.every(z => Math.abs(z.v - z.ref) < 0.01), 'guard: the plug muffler where the old solve broke agrees with an independent finite-difference solve within 0.01 dB (' + G.fd.map(z => z.f + ' Hz ' + z.v.toFixed(3) + ' / ' + z.ref).join(', ') + ')');
    await ctx.close();
  }

  // ---------- 2: the target search's street figure is the panel's ----------
  if (want('street')) {
    const { ctx, pg } = await fresh(1280, 'sound');
    // the same build on the same grid (40 mm here, to keep the test short): the panel's own check, then the search's design now
    // on its own street run through the search's workers
    const P = await pg.evaluate(() => new Promise(res => { const Lg = window.__legal, X = window.__wsnd; X.WSND.dx = 0.04; Lg.LEGAL.res = null; Lg.run();
      const k = setInterval(() => { const L = Lg.LEGAL; if (L.busy) return; clearInterval(k); const r = L.res && L.res.run; if (!r) return res({ err: L.msg && L.msg.t });
        const C = Lg.ctx(), la = Lg.reading ? Lg.reading(r, C, 95).L.la : Lg.level(Lg.spl(r), r.rpm, C.h).la; res({ la, la24: Lg.level(r.spl24, r.rpm, C.h).la, n: Lg.spl(r).length, rpm: r.rpm, tile: (document.getElementById('panel-sound').innerText.match(/Model at the test point\s*(\d+)/) || [])[1] }); }, 500); }));
    const S = await pg.evaluate(() => new Promise(res => { const T = window.__tgt, X = T.tgtCtx(); if (X.err) return res({ err: X.err }); T.TGT.dx = window.__wsnd.WSND.dx;
      T.TGT.opt.street = true; T.TGT.target = T.tgtConstrain(T.tgtFromNamed('muscle_crossplane', T.TGT.opt.mx, X.q.cyl / 2));
      const C = T.tgtCandidates(X), cur = C.cur; cur.S = T.tgtSpec(cur, C.lays); const j = T.tgtStreetJob(cur, X); if (!j) return res({ err: 'no street job' });
      T.TGT.res = { X: { idle: X.idle, cruise: X.cruise, top: X.top, kf: X.kf, cyl: X.q.cyl, ft: X.ft }, cur, list: [] };
      T.tgtRunG([j], X, (jj, e) => { cur.runs = cur.runs || {}; cur.runs.street = e; }, () => { const st = T.tgtStreetOf(cur), r = cur.runs && cur.runs.street; res(st ? { la: st.la, word: st.word, rpm: st.rpm, unc: st.unc, err: r && r.err } : { err: 'no street figure' + (r && r.err ? ': ' + r.err : '') }); }, T.TGT.tok); }));
    console.log('   INFO default V8 on 40 mm cells: the panel ' + (P.la != null ? P.la.toFixed(2) : P.err) + ' dB(A) (its first 24 half orders alone ' + (P.la24 != null ? P.la24.toFixed(2) : '?') + ', ' + P.n + ' half orders); the search ' + (S.la != null ? S.la.toFixed(2) : S.err));
    ok(P.la != null && S.la != null && Math.abs(P.la - S.la) < 0.05, 'street: the search’s street figure for the design now is the panel’s for the same build (' + (S.la != null ? S.la.toFixed(2) : S.err) + ' against ' + (P.la != null ? P.la.toFixed(2) : P.err) + ' dB(A) at ' + P.rpm + ' RPM; before round twelve the search read the first 24 half orders only)');
    ok(P.la != null && P.n > 24 && Math.abs(P.la - P.la24) > 0.05, 'street: the panel’s figure (each tip’s own phasors, every resolved harmonic, the jet) differs from the old formula (the run’s first 24 half orders at the Sound tab’s centre microphone) by ' + (P.la - P.la24).toFixed(2) + ' dB, so the check above tells the two apart');
    await ctx.close();
  }

  // ---------- audit four A: the legal check's closing line follows its worst line ----------
  if (want('legal')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    await pick(pg, '', '2016+ Chevrolet Camaro SS (LT1)');
    const R = await pg.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), A = window.__adv; A.EMIS_UI.zone = 'after'; A.EMIS_UI.where = 'ca'; A.EMIS_UI.zoneOwn = true;
      location.hash = 'cats'; await w(700); const t = document.getElementById('c-type'); t.value = 'none'; t.dispatchEvent(new Event('change', { bubbles: true })); await w(900);
      const sec = document.querySelector('#panel-cat .sec[data-sec="legal-check-for-this-design"]'); if (sec && sec.classList.contains('fc')) { const b = sec.querySelector(':scope>h3>.fbtn'); if (b) b.click(); await w(400); }
      const tp = document.querySelector('[data-emis="testpipe"]'), ln = document.querySelector('[data-emis="line"]'), all = sec ? sec.innerText : '';
      return { tp: !!tp, line: ln ? ln.innerText : null, cls: ln ? ln.className : '', ticks: (all.match(/✓/g) || []).length }; });
    ok(R.tp && R.line && !/fine for emissions\./i.test(R.line.replace(/not fine for emissions/i, '')) && /not fine/i.test(R.line) && /bad/.test(R.cls), 'legal: with “None, test pipe” on a 2016 Camaro SS cat-back the closing line follows the tampering line (“' + (R.line || 'none').slice(0, 140) + '”)');
    ok(R.tp && R.ticks === 0, 'legal: no ✓ on the panel beside the tampering line (' + R.ticks + ' found)');
    await pg.evaluate(() => { const t = document.getElementById('c-type'); t.value = t.options[0].value; t.dispatchEvent(new Event('change', { bubbles: true })); });
    await ctx.close();
  }

  // ---------- audit four B: the target search starts from the build the Sound tab plays ----------
  if (want('tgtbuild')) {
    for (const [cls, name] of [['', 'Camaro SS 350'], ['Motorcycles', 'MT-07']]) {
      const { ctx, pg } = await fresh(1280, 'quick');
      const okp = await pick(pg, cls, name);
      const R = await pg.evaluate(() => { location.hash = 'sound'; const T = window.__tgt, X = T.tgtCtx(); if (X.err) return { err: X.err }; const C = T.tgtCandidates(X), b = X.W.cone;
        const cones = C.list.filter(c => c.W.cone).map(c => +c.W.cone.d0), words = C.list.filter(c => c.W.cone).slice(0, 2).map(c => T.tgtWords(c, C.lays).find(t => /reducer|megaphone/.test(t)));
        return { base: b ? +b.d0 : null, n: C.list.length, cones: [...new Set(cones)], words, cur: T.tgtWords(C.cur, C.lays).find(t => /reducer|megaphone/.test(t)) || null, held: T.tgtHeldTxt ? T.tgtHeldTxt(X) : null }; });
      ok(okp && !R.err && R.base > 0 && R.cones.length >= 1 && R.cones.every(d => Math.abs(d - R.base) < 0.005), 'tgtbuild ' + name + ': every searched design with a reducer starts it where the build’s does (' + (R.base && R.base.toFixed(1)) + ' mm; designs: ' + (R.cones || []).map(d => d.toFixed(1)).join(', ') + ' mm; e.g. “' + (R.words && R.words[0]) + '”, the design now “' + R.cur + '”)');
      ok(okp && R.held && /Held from your build/.test(R.held) && /Searched:/.test(R.held) && /\d+(\.\d+)? in \(\d/.test(R.held), 'tgtbuild ' + name + ': the design now’s card says what is held from the build (' + (R.held || 'none').slice(0, 160) + ')');
      await ctx.close(); }
  }

  // ---------- audit four C: a preview made for an earlier build is marked, its message withdrawn ----------
  if (want('stale')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    await pg.evaluate(() => { const b = document.querySelector('button[data-start="hear"]'); if (b) b.click(); });
    await pg.waitForFunction(() => window.__wsnd.WSND.sets.length && !window.__wsnd.WSND.busy, null, { timeout: 300000 }); await settle(pg);
    const A = await pg.evaluate(() => ({ stale: !!document.getElementById('wsnd-stale'), msg: (document.getElementById('wsnd-msg') || {}).innerText || '' }));
    await pg.evaluate(async () => { location.hash = 'quick'; await new Promise(r => setTimeout(r, 600)); const e = document.getElementById('q-loud'); e.value = '2'; e.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 800)); location.hash = 'sound'; await new Promise(r => setTimeout(r, 1200)); });
    await settle(pg);
    const B = await pg.evaluate(() => { const m = document.getElementById('wsnd-msg'), p = document.getElementById('wsnd-playing'), st = document.getElementById('wsnd-stale');
      return { stale: st ? st.innerText : null, msgShown: !!(m && !m.hidden && m.innerText.trim()), playing: p ? p.innerText.slice(0, 80) : null }; });
    ok(!A.stale && A.msg.length > 0, 'stale: right after the preview its message shows and nothing is marked (' + A.msg.slice(0, 80) + '…)');
    ok(B.stale && /earlier version/.test(B.stale) && /quick preview/i.test(B.stale) && !B.msgShown && /earlier version/.test(B.playing || ''), 'stale: after How loud → Mild the preview is marked for an earlier build, its message withdrawn and a button to hear this build (' + JSON.stringify(B).slice(0, 220) + ')');
    await ctx.close();
  }

  // ---------- audit four D: the preview's message names its parts apart and does not contradict itself ----------
  if (want('preview')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    await pick(pg, '', 'Camaro SS 350');
    await pg.evaluate(async () => { const Lg = window.__legal; Lg.QB_RES.on = true; const el = document.getElementById('q-res'); if (el) el.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 600));
      const b = document.querySelector('button[data-start="hear"]'); if (b) b.click(); });
    await pg.waitForFunction(() => window.__wsnd.WSND.sets.length && !window.__wsnd.WSND.busy, null, { timeout: 300000 }); await settle(pg);
    const R = await pg.evaluate(() => ({ msg: (document.getElementById('wsnd-msg') || {}).innerText || '', play: (document.getElementById('wsnd-playing') || {}).innerText || '', notin: (document.getElementById('wsnd-notin') || {}).innerText || '' }));
    const all = R.msg + ' ' + R.play + ' ' + R.notin, hOut = /H-pipe is not in it/.test(R.msg), chg = (R.play.match(/Change:([^.]*)/) || [])[1] || '';
    console.log('   INFO preview: ' + R.msg.slice(0, 200) + ' | ' + R.play.slice(0, 200));
    ok(/packed resonator/.test(R.play) && !/sheet’s resonator(?! *\()/.test(all) && !/(Left out|left out)[^.]*\bthe resonator\b/.test(all), 'preview: the left-out side branch and the played packed resonator are named apart (' + ((all.match(/[^.;]*Helmholtz[^.;]*/) || [''])[0]).slice(0, 120) + ')');
    ok(!(hOut && /H-pipe/.test(chg)), 'preview: no “Change: … H-pipe” under “The H-pipe is not in it” (' + (hOut ? 'left out' : 'in') + '; Change:' + chg + ')');
    ok(!/longer than typed/.test(all), 'preview: no “longer than typed” when no length was typed');
    await pg.evaluate(async () => { const Lg = window.__legal; Lg.QB_RES.on = false; const el = document.getElementById('q-res'); if (el) el.dispatchEvent(new Event('change', { bubbles: true })); });
    await ctx.close();
  }

  // ---------- audit four E: one stated time for the bike street check everywhere ----------
  if (want('esttime')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    await pick(pg, 'Motorcycles', 'MT-07');
    const R = await pg.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), tm = t => { const m = (t || '').match(/about (\d+) (s|min)/); return m ? (m[2] === 'min' ? 60 * m[1] : +m[1]) : null; };
      const q = document.getElementById('q-legal-run'), qt = q ? q.innerText : ''; location.hash = 'sound'; await w(1200);
      const b = document.getElementById('legal-run'), cap = b ? b.closest('.actions').nextElementSibling : null;
      const all = (document.getElementById('panel-sound').innerText.match(/[^.\n]*street[^.\n]*about \d+ (s|min)[^.\n]*/gi) || []);
      return { quick: tm(qt), qt, sound: b ? tm(b.innerText) : null, st: b ? b.innerText : '', cap: cap ? cap.innerText : '', capT: cap ? tm(cap.innerText) : null }; });
    ok(R.quick != null && R.quick === R.sound && (R.capT == null || R.capT === R.sound) && !/30 s/.test(R.cap), 'esttime: Quick’s button, the Sound tab’s button and its caption state one time for the bike’s street check (' + R.qt + ' | ' + R.st + ' | ' + R.cap.slice(0, 160) + ')');
    await ctx.close();
  }

  // ---------- audit four F: the street caption speaks of this build first ----------
  if (want('caption')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    await pick(pg, '', '1967–69 Chevrolet Camaro SS 350');
    const R = await pg.evaluate(() => { const e = document.getElementById('q-legal-real'); return e ? e.innerText : ''; });
    const i1 = R.indexOf('This build'), i2 = R.indexOf('default V8');
    ok(i1 >= 0 && i2 > i1 && /For comparison/.test(R), 'caption: the 1967 car’s street caption opens with this build, the default V8 kept as a comparison (' + R.slice(Math.max(0, i1), Math.max(0, i1) + 200) + ')');
    await ctx.close();
  }

  // ---------- audit four G: car wording on a bike's pages ----------
  if (want('bikewords')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    await pick(pg, 'Motorcycles', 'MT-07');
    const R = await pg.evaluate(async () => { const A = window.__adv, Q = window.__quick, T = window.__tgt; A.EMIS_UI.zone = 'ahead'; A.EMIS_UI.where = 'ca';
      const c = A.emisCard(A.EMIS_UI), p = Q.quickParams(), r = Q.calcQuick(p), sh = Q.quickSheet(p, r);
      const buy = (sh.buy || []).map(b => b.join(' | ')).join('\n'), rows = (sh.rows || []).map(o => o.name + ': ' + (o.where || o.place || o.note || '')).join('\n'), txt = Q.sheetText(sh);
      let words = []; try { const X = T.tgtCtx(), C = T.tgtCandidates(X); words = C.list.slice(0, 3).map(k => T.tgtWords(k, C.lays).join('; ')); } catch (e) { words = ['err ' + e.message]; }
      location.hash = 'sound'; await new Promise(r => setTimeout(r, 900)); const lab = (document.getElementById('tgt-street') || { closest: () => null }).closest('label');
      return { line: c.line, buy, txt, words, lim: T.TGT ? null : null, lab: lab ? lab.innerText : null }; });
    ok(!/Smog Check visual/.test(R.line) && /does not Smog Check motorcycles/.test(R.line), 'bikewords: the bike’s emissions line in California does not speak of the Smog Check visual (' + R.line.slice(0, 160) + ')');
    ok(!/up to the resonator/.test(R.txt) && !/Behind the resonator/.test(R.txt), 'bikewords: the order list and sheet name no resonator the build does not have (' + ((R.txt.match(/[^\n]*Main pipe tube[^\n]*/) || [''])[0]).slice(0, 160) + ')');
    ok(R.words.length && R.words.every(w => !/two separate pipes/.test(w)), 'bikewords: the target designs on a 2-into-1 name no crossover clause (' + (R.words[0] || '').slice(0, 140) + ')');
    ok(R.lab && !/: 95 dB/.test(R.lab) && /\d+ dB\(A\)/.test(R.lab), 'bikewords: the target search’s street box states the bike’s own limit (' + (R.lab || 'none').slice(0, 90) + ')');
    await ctx.close();
  }

  // ---------- audit four H: Quick's visible "Expand all" opens the inner folds ----------
  if (want('expand')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    const R = await pg.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), all = () => [...document.querySelectorAll('#panel-quick details.qfold')];
      const n = all().length, b1 = document.querySelector('#panel-quick .foldbar button[data-fold="1"]'); if (b1) b1.click(); await w(400); window.dispatchEvent(new Event('resize')); await w(800);
      const open = all().filter(d => d.open).length, b0 = document.querySelector('#panel-quick .foldbar button[data-fold="0"]'); if (b0) b0.click(); await w(600);
      return { n, open, after: all().filter(d => d.open).length }; });
    ok(R.n >= 10 && R.open === R.n && R.after === 0, 'expand: Quick’s Expand all opens all ' + R.n + ' inner folds (' + R.open + ' open, and after Collapse all ' + R.after + ')');
    await ctx.close();
  }

  // ---------- audit four I: the two first-resonance figures say which length each uses ----------
  if (want('reson')) {
    const { ctx, pg } = await fresh(1280, 'sound');
    const R = await pg.evaluate(async () => { await new Promise(r => setTimeout(r, 800)); const f = [...document.querySelectorAll('#panel-sound .fig')].find(x => /lowest note/.test(x.innerText)); return f ? f.innerText : null; });
    ok(R && /head to tip/.test(R) && /after the collector/.test(R), 'reson: the Sound tab’s first resonance names its length and why Quick’s is higher (' + (R || 'none').replace(/\s+/g, ' ').slice(0, 200) + ')');
    await ctx.close();
  }

  // ---------- audit four J: the target list's count agrees with "No design has finished" ----------
  if (want('tgtcount')) {
    const { ctx, pg } = await fresh(1280, 'sound');
    const H = await pg.evaluate(() => { const T = window.__tgt, sv = T.TGT.res; T.TGT.res = { short: [{ id: 1 }, { id: 2 }], nTried: 20, pruned: [], nShort: 0, budget: 20, expanded: 0, list: [], stage: 'run', N: 6, lays: [] };
      const d = document.createElement('div'); d.innerHTML = T.tgtLiveHtml(); T.TGT.res = sv; return d.innerText; });
    ok(/No design has finished/.test(H) && !/\d+ designs tried/.test(H) && /20 designs started, 0 of them finished/.test(H), 'tgtcount: while none has finished, the list says 20 started and 0 finished, not “20 designs tried” (' + H.replace(/\s+/g, ' ').slice(0, 160) + ')');
    await ctx.close();
  }

  // ---------- audit four K: a bike in Simple mode sees that its intake and cam are estimates ----------
  if (want('bikeest')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    await pick(pg, 'Motorcycles', 'MT-07');
    const R = await pg.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)); document.getElementById('m-simple').click(); await w(400); location.hash = 'four-stroke'; await w(1200);
      const e = document.getElementById('f-bike-est'); const vis = e && !e.hidden && e.offsetParent !== null; return { vis, t: e ? e.innerText : null, simple: document.body.classList.contains('simple') }; });
    ok(R.simple && R.vis && /not measured/.test(R.t) && /\d+(\.\d)? in \(\d+ mm\)/.test(R.t) && /Measure yours/.test(R.t), 'bikeest: in Simple mode the MT-07’s 4-Stroke tab says its intake and cam are estimates, in both units, with a way to change them (' + (R.t || 'none').slice(0, 200) + ')');
    await ctx.close();
  }

  // ---------- audit four M: the copied summary carries the packed resonator ----------
  if (want('summary')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    const R = await pg.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), Lg = window.__legal; Lg.QB_RES.on = true; const el = document.getElementById('q-res'); if (el) el.dispatchEvent(new Event('change', { bubbles: true })); await w(900);
      let got = null; const orig = navigator.clipboard && navigator.clipboard.writeText; try { navigator.clipboard.writeText = t => { got = t; return Promise.resolve(); }; } catch (e) {}
      const b = document.querySelector('#panel-quick button[data-copy="summary"]'); if (b) b.click(); await w(400);
      Lg.QB_RES.on = false; if (el) el.dispatchEvent(new Event('change', { bubbles: true })); return { got, size: Lg.qResSize(Lg.qResDims()) }; });
    ok(R.got && R.got.indexOf(R.size) >= 0 && /Packed resonator/.test(R.got), 'summary: with the packed resonator on, the copied summary names it (' + R.size + '; ' + ((R.got || '').match(/[^\n]*resonator[^\n]*/i) || ['none'])[0] + ')');
    await ctx.close();
  }

  // ---------- audit four L: no development history or repository paths in Simple mode ----------
  if (want('devref')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    const R = await pg.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), out = {}, re = /\b(sound |usability |advice )?round (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b|\b(docs|validation|tools)\/[A-Za-z0-9_]/gi;
      document.getElementById('m-simple').click(); await w(300);
      for (const t of ['quick', 'sound', 'mufflers', 'four-stroke']) { location.hash = t; await w(1200); const p = document.querySelector('section.panel:not([hidden])'); const b = p.querySelector('.foldbar button[data-fold="1"]'); if (b) { b.click(); await w(500); }
        p.querySelectorAll('details').forEach(d => { d.open = true; }); await w(200); out[t] = (p.innerText.match(re) || []).length; }
      document.getElementById('m-expert').click(); await w(300); location.hash = 'mufflers'; await w(1200); const pe = document.querySelector('section.panel:not([hidden])'); pe.querySelectorAll('details').forEach(d => { d.open = true; }); out.expert = (pe.innerText.match(re) || []).length;
      document.getElementById('m-simple').click(); return out; });
    ok(R.quick === 0 && R.sound === 0 && R.mufflers === 0 && R['four-stroke'] === 0, 'devref: Simple mode shows no “round N” history or repository paths on Quick, Sound, Mufflers and 4-Stroke, folds open (' + JSON.stringify(R) + ')');
    ok(R.expert > 0, 'devref: Expert mode still shows the sources’ paths (' + R.expert + ' on Mufflers)');
    await ctx.close();
  }

  // ---------- 4: the 660 twin's full-throttle runs through its played system above 9,500 RPM broke down; flagged, not reported ----------
  if (want('twin')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    await pick(pg, 'Motorcycles', '2021–24 Aprilia RS 660');
    const R = await pg.evaluate(() => { const X = window.__wsnd, WS = window.__sim.WS; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), sp = X.wsndSpec(q, { sys: A.W, whole: true }), s = sp.spec;
      const one = rpm => { const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), o = X.wsndSpeedRun(WS, eng, rpm, { dx: 0.02, load: 'wot' }, null), y = o.y; let err = null;
        try { X.wsndEntry(Object.assign({ rpm, ve: y.ve, imep: y.imep, Vd: eng.Vd, rec: y.rec, pIn: o.pIn, mode: null }, { broken: y.broken }), q, sp, 't'); } catch (e) { err = e.message; }
        return { rpm, finite: isFinite(y.state.th), broken: y.broken, kW: y.imep * eng.Vd * 2 * rpm / 120 / 1000, err }; };
      return [one(9000), one(9750)]; });
    console.log('   INFO the 660 twin through its played system, full throttle: ' + R.map(r => r.rpm + ' RPM ' + (r.finite ? r.kW.toFixed(1) + ' kW' : 'broke down (' + r.kW.toFixed(1) + ' kW frozen)')).join('; '));
    ok(R[0].finite && !R[0].err, 'twin: at 9,000 RPM the run is finite and gives a result (' + R[0].kW.toFixed(1) + ' kW)');
    // (round thirteen, item 2: changed expectation) the breakdown was the step junction's fallback overfeeding the converter's
    // inlet cone; with the choked contraction the 9,750 RPM run is finite and gives a result (docs/ROUND13_2026-11-26.md item 2)
    ok(R[1].finite && !R[1].broken && !R[1].err, 'twin: at 9,750 RPM the run is finite and gives a result since round thirteen (' + R[1].kW.toFixed(1) + ' kW' + (R[1].err ? ', ' + R[1].err : '') + ')');
    await ctx.close();
  }

  // ---------- 3: the street reading carries the grid's measured share and its spread ----------
  if (want('grid')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    const R = await pg.evaluate(async () => { const Lg = window.__legal, C = Lg.ctx(), sp = Array.from({ length: 24 }, (_, i) => i === 7 ? 95 : 70);
      if (!Lg.reading) return { none: true };
      const car = Lg.reading({ rpm: C.T.rpm, spl24: sp, dx: 0.02 }, C, 95), raw = Lg.level(sp, C.T.rpm, C.h).la, car10 = Lg.reading({ rpm: C.T.rpm, spl24: sp, dx: 0.01 }, C, 95);
      const bike = Lg.reading({ rpm: 5250, spl24: sp, dx: 0.005 }, Object.assign({}, C, { bike: true, T: { rpm: 5250, test: 'j2825' } }), 96);
      // the panel with that run as its check
      Lg.LEGAL.res = { run: { rpm: C.T.rpm, spl24: sp, dx: 0.02 }, rpm: C.T.rpm, what: 'test' }; location.hash = 'sound'; await new Promise(r => setTimeout(r, 1500));
      const lr = [...document.querySelectorAll('#panel-sound .fig')].find(x => /Likely range/.test(x.innerText)), g = document.getElementById('legal-grid');
      Lg.LEGAL.res = null;
      return { add: car.L.la - raw, half: (car.V.hi - car.V.lo) / 2, dn: car.L.la - car.V.lo, up: car.V.hi - car.L.la, bdn: bike.L.la - bike.V.lo, bup: bike.V.hi - bike.L.la, add10: car10.L.la - raw, half10: (car10.V.hi - car10.V.lo) / 2, badd: bike.L.la - Lg.level(sp, 5250, C.h).la, bhalf: (bike.V.hi - bike.V.lo) / 2, fig: lr ? lr.innerText.replace(/\s+/g, ' ') : null, cap: g ? g.innerText : null }; });
    // (round fifteen, item 1: changed expectation) the centres kept (+3.6 car, +1.5 bike), the ranges widened to the evidence: a car's
    // share +0.1 to +4.9 (3.5 below, 1.3 above; was ± 1.0), a bike's -3.5 to +3.8 (5.0 below, 2.3 above; was ± 2.3)
    ok(!R.none && Math.abs(R.add - 3.6) < 1e-9 && Math.abs(R.dn - Math.hypot(5.6, 3.5)) < 1e-9 && Math.abs(R.up - Math.hypot(5.6, 1.3)) < 1e-9 && Math.abs(R.add10) < 1e-9 && Math.abs(R.half10 - 5.6) < 1e-9, 'grid: a car’s 20 mm hold gets +3.6 dB for the grid and its range −' + (R.dn || 0).toFixed(2) + ' / +' + (R.up || 0).toFixed(2) + ' (5.6 with the grid’s 3.5 below and 1.3 above); a hold on other cells gets neither (' + JSON.stringify(R).slice(0, 160) + ')');
    // (round thirteen, item 3f: changed expectation) the bike's share set from all three cans at 1.25 mm: +1.5 dB, ±2.3
    ok(!R.none && Math.abs(R.badd - 1.5) < 1e-9 && Math.abs(R.bdn - Math.hypot(5.6, 5.0)) < 1e-9 && Math.abs(R.bup - Math.hypot(5.6, 2.3)) < 1e-9, 'grid: a bike’s 5 mm hold gets +1.5 dB and −' + (R.bdn || 0).toFixed(2) + ' / +' + (R.bup || 0).toFixed(2));
    ok(R.fig && /grid’s −3\.5 \/ \+1\.3/.test(R.fig) && R.cap && /\+3\.6 dB added back/.test(R.cap), 'grid: the panel says it, and its likely range carries it (' + (R.fig || 'none') + ' | ' + (R.cap || 'none').slice(0, 120) + ')');
    await ctx.close();
  }

  console.log('\n' + pass + ' PASS, ' + fails.length + ' FAIL');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
