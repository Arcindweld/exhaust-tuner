// Round sixteen (docs/ROUND16_2026-11-27.md): one check group per change.
//   workers 4  the worker pools follow the computer: with navigator.hardwareConcurrency faked to 8, "Hear my exhaust" on the
//              1967-69 Camaro SS 350 starts one worker for each of its four runs (it took two whatever the machine), the target
//              search and the 4-Stroke sweep pools allow seven; faked to 2, two as before; the time guess follows the count
//   detail  5  "Hear my exhaust" has a plain Detail choice in Simple mode (Quick / Detailed / Full detail, 20 / 10 / 5 mm cells in
//              both units, each with its time); on a faked 8-core computer the default is the finest under about 10 min and its
//              played limit is at least 4 kHz; on 2 cores the default stays 20 mm; the played limit is said after a render
//   node tests/r16_ui.js index.html [part ...]   (from web/)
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
  const fresh = async (hash, cores, mem) => { const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript(([cores, mem]) => { if (cores) Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => cores });
      if (mem) Object.defineProperty(navigator, 'deviceMemory', { get: () => mem });
      const W = window.Worker; window.__nW = 0; window.Worker = function (u, o) { window.__nW++; return new W(u, o); }; window.Worker.prototype = W.prototype; }, [cores || 0, mem || 0]);
    const pg = await ctx.newPage(); pg.on('pageerror', e => ok(false, 'page error: ' + e.message));
    await pg.goto('file://' + PAGE + '#' + (hash || 'quick')); await settle(pg); return { ctx, pg }; };
  const chgOf = pg => async (id, v, ev) => { await pg.evaluate(([id, v, ev]) => { const e = document.getElementById(id); if (!e) throw new Error('no #' + id); if (e.tagName === 'SELECT' && ![...e.options].some(o => o.value === v)) { const o = [...e.options].find(o => new RegExp(v).test(o.textContent)); if (!o) throw new Error('no option ' + v + ' in #' + id); v = o.value; } e.value = v; e.dispatchEvent(new Event(ev || 'change', { bubbles: true })); }, [id, String(v), ev || '']); await settle(pg); };
  const camaro = async pg => { const chg = chgOf(pg); await chg('v-mode', 'veh'); await chg('v-class', 'car'); await chg('v-make', 'Chevrolet'); await chg('v-pick', 'Camaro SS 350'); };
  // press "Hear my exhaust", count the workers that start in the first seconds, then cancel the run
  const hearWorkers = async pg => pg.evaluate(async () => { const X = window.__wsnd; window.__nW = 0; X.simInpRefresh(); X.wsndListen();
    await new Promise(r => setTimeout(r, 2500)); const n = window.__nW, live = (X.WSND.workers || []).length;
    const c = document.querySelector('button[data-runcancel="wsnd"]'); if (c) c.click(); else { X.WSND.tok++; (X.WSND.workers || []).forEach(w => w.terminate()); X.WSND.busy = false; }
    return { n, live }; });

  // ---------- 1b: the worker pools follow the computer ----------
  if (want('workers')) {
    for (const [cores, want4] of [[8, 4], [2, 2]]) {
      const { ctx, pg } = await fresh('quick', cores, 8); await camaro(pg); await pg.evaluate(() => { location.hash = 'sound'; }); await settle(pg);
      const R = await hearWorkers(pg);
      ok(R.n === want4, 'workers: on ' + cores + ' cores "Hear my exhaust" starts ' + R.n + ' workers (want ' + want4 + ': ' + (cores > 2 ? 'one for each of its four runs, under the cores less one' : 'two, as before') + ')');
      const P = await pg.evaluate(() => ({ tgt: typeof window.__wkCount === 'function' ? window.__wkCount(40, 0.02) : 2 }));
      if (cores === 8) ok(P.tgt === 7, 'workers: the target search and the other pools allow ' + P.tgt + ' workers on 8 cores (want 7, one core left for the page; it was 2)');
      else ok(P.tgt === 2, 'workers: on 2 cores the pools stay at ' + P.tgt + ' (want 2)');
      if (cores === 8) {
        // the time guess follows the count: the same build's guess on one worker, two and four (the schedule of wsndJob's queue)
        const G = await pg.evaluate(() => { const X = window.__wsnd, q = X.simInp(); X.WSND.hearDx = 0.02;
          const g = typeof X.wsndSchedule === 'function' ? [1, 2, 4].map(n => X.wsndSchedule(n, [{ t: 300 }, { t: 100 }, { t: 100, ready: 50 }, { t: 100 }])) : null; return { g }; });
        ok(G.g && G.g[0] === 600 && G.g[1] === 300 && G.g[2] === 300, 'workers: the time guess schedules the runs on the workers (' + (G.g ? G.g.join(' / ') : 'none') + ' s on 1 / 2 / 4 workers for runs of 300, 100, 100, 100 s: want 600 / 300 / 300)');
      }
      await ctx.close();
    }
  }

  // ---------- 1e: the Detail choice beside "Hear my exhaust" ----------
  if (want('detail')) {
    for (const cores of [8, 2]) {
      const { ctx, pg } = await fresh('quick', cores, 8); await camaro(pg); await pg.evaluate(() => { location.hash = 'sound'; document.body.classList.add('simple'); }); await settle(pg);
      const D = await pg.evaluate(() => { const s = document.getElementById('wsnd-detail'); if (!s) return null; const vis = !!(s.offsetParent);
        return { vis, opts: [...s.options].map(o => o.textContent), val: +s.value }; });
      if (cores === 8) {
        ok(!!D && D.vis && D.opts.length === 3 && /Quick/.test(D.opts[0]) && /Detailed/.test(D.opts[1]) && /Full detail/.test(D.opts[2]) && D.opts.every(t => /mm \(\d\.\d in\) cells/.test(t) && /about \d+ (s|min)/.test(t)),
          'detail: Simple mode shows Detail: ' + (D ? D.opts.join(' | ') : 'none') + ' (want Quick / Detailed / Full detail, the cells in mm and inches, a time on each)');
        ok(!!D && D.val < 0.015, 'detail: on 8 cores the default is a finer choice than 20 mm (' + (D ? D.val * 1000 + ' mm' : 'none') + ')');
        // the default render's played limit on 8 cores: the limit sndLimit gives a settled run of this build at the default cells
        const L = await pg.evaluate(async () => { const X = window.__wsnd, q = X.simInp(), dx = +document.getElementById('wsnd-detail').value;
          const A = X.wsndAutoSys(q), parts = A.W ? { sys: A.W, whole: true } : { line: false, whole: true }, S = X.wsndSpec(q, parts), WS = X.WS, eng = WS.makeEngine(S.spec.e, S.spec.intake, S.spec.exhaust, S.spec.opt);
          const o = X.wsndSpeedRun(WS, eng, 2300, { dx, load: 'wot' }, null), m = { rpm: 2300, ve: o.y.ve, imep: o.y.imep, Vd: eng.Vd, rec: o.y.rec, pIn: o.pIn, mode: 'wot', dx };
          const W = window.wsndEntry ? window.wsndEntry(m, q, S, 'test') : null; if (!W) return { none: true }; const lim = X.sndLimit(W, dx); return { f: lim.f, by: lim.by, dx }; });
        ok(!L.none && L.f >= 4000, 'detail: on 8 cores the default render carries sound to ' + (L.none ? '?' : Math.round(L.f) + ' Hz (' + L.by + ', ' + L.dx * 1000 + ' mm)') + ', at least 4 kHz');
      } else {
        ok(!!D && D.val === 0.02, 'detail: on 2 cores the default stays Quick, 20 mm (' + (D ? D.val * 1000 + ' mm' : 'no choice') + ')');
        // after a render the played limit is said plainly: a stand-in info as the page keeps it after playing
        const T = await pg.evaluate(async () => { const X = window.__wsnd; X.WSND.lastInfo = { fLim: 2301, by: 'the solver’s grid (8 cells a wavelength)' }; window.renderActive && window.renderActive();
          await new Promise(r => setTimeout(r, 300)); const e = document.getElementById('wsnd-limit'); return e ? e.textContent : ''; });
        ok(/This render carries sound up to about 2\.3 kHz; a real exhaust up close has more above that\./.test(T), 'detail: after a render the played limit is said: "' + T.slice(0, 160) + '"');
      }
      await ctx.close();
    }
  }

  await b.close();
  console.log(pass + ' PASS, ' + fails.length + ' FAIL'); process.exit(fails.length ? 1 : 0);
})();
