// Round sixteen (docs/ROUND16_2026-11-27.md): one check group per change.
//   workers 4  the worker pools follow the computer: with navigator.hardwareConcurrency faked to 8, "Hear my exhaust" on the
//              1967-69 Camaro SS 350 starts one worker for each of its four runs (it took two whatever the machine), the target
//              search and the 4-Stroke sweep pools allow seven; faked to 2, two as before; the time guess follows the count
//   detail  5  "Hear my exhaust" has a plain Detail choice in Simple mode (Quick / Detailed / Full detail, 20 / 10 / 5 mm cells in
//              both units, each with its time); on a faked 8-core computer the default is the finest under about 10 min and its
//              played limit is at least 4 kHz; on 2 cores the default stays 20 mm; the played limit is said after a render
//   valve   1  (item 1-0) the valve's flow is solved on the pipe's arriving wave: on the 1967-69 Camaro SS 350's idle (800 RPM, a held
//              manifold of 26 kPa, 20 mm cells, every cycle the same; the valve's flow used to reverse sign every step, about 2,000
//              times a cycle) the cycles repeat through 2 kHz (lag-1 correlation of the tip's harmonics above 0.95 at 533-1067 and
//              1067-2267 Hz; it was 0.64 and 0.42)
//   idle    5  (item 1-0) "Hear my exhaust" on the Camaro, 20 mm: the cycle sequence delivers its law's COV (within 1.5 points; it
//              gave 15.5 % against 9.7 %), and the played idle's band above 300 Hz pulses with the firings at least as the
//              solver's own settled cycle does, less 2 dB (round eighteen: the idle engine's own mean cycle, not the no-load run's
//              power-engine cycle; docs/ROUND18) (95th over 5th percentile of the 4 ms envelope at 300-1000 and
//              1000-2300 Hz; before: 16.1 dB played against 19.1 settled at 1000-2300 Hz); and no click anywhere in the played
//              sound (the synthesis' 20 ms blocks no longer step); and the playback high-pass at 20 Hz (below 10 Hz at least 20 dB
//              down against the same play unfiltered, 40 Hz within 1 dB, the level figure unchanged)
//   close   3  (item 2a) two close listening positions on the Sound tab: 1 m (3.3 ft) from the tip on its axis, and 1 m at 30 degrees
//              off it toward the intake; the microphone at the tip's height, the intake's mouth at its own distance from the car's
//              geometry (the Camaro: 4.6 m and 4.5 m), both units in the caption
//   legal   2  (usability audit five, finding 2) a motorcycle in the EU or UK: the replacement silencer is UN R92's (not R59, the car
//              rule), and no California Smog Check or CARB lines under it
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
        // (round seventeen, the owner's decision) the default on four or more cores is Detailed, 10 mm, however long its time guess
        // (round sixteen's rule was the finest under about 10 min, which kept 20 mm on this machine); Full detail only when chosen,
        // also on a computer five times faster (as the page learns from its last run)
        const F = await pg.evaluate(() => { const X = window.__wsnd, q = X.simInp(), est = d => X.wsndListenEst(q, d).t, now = X.wsndHearDx(q), t10 = est(0.01);
          X.WSND.listenMs = 1000; X.WSND.listenGuess = 5; X.WSND.listenKey = 'another build'; X.rerender && X.rerender();
          const fast = X.wsndHearDx(q), sel = document.getElementById('wsnd-detail'); return { now, fast, sel: sel ? +sel.value : null, t10 }; });
        ok(F.now === 0.01 && F.fast === 0.01 && F.sel === 0.01, 'detail: on 8 cores the default is Detailed, 10 mm (' + F.now * 1000 + ' mm with its time guess ' + Math.round(F.t10) + ' s; ' + F.fast * 1000 + ' mm on a computer five times faster), and the choice shows it');
        // the default render's played limit on 8 cores: the limit sndLimit gives a settled run of this build at the default cells
        const L = await pg.evaluate(async () => { const X = window.__wsnd, q = X.simInp(), dx = X.wsndHearDx(q);
          const A = X.wsndAutoSys(q), parts = A.W ? { sys: A.W, whole: true } : { line: false, whole: true }, S = X.wsndSpec(q, parts), WS = X.WS, eng = WS.makeEngine(S.spec.e, S.spec.intake, S.spec.exhaust, S.spec.opt);
          const o = X.wsndSpeedRun(WS, eng, 2300, { dx, load: 'wot' }, null), m = { rpm: 2300, ve: o.y.ve, imep: o.y.imep, Vd: eng.Vd, rec: o.y.rec, pIn: o.pIn, mode: 'wot', dx };
          const W = X.wsndEntry ? X.wsndEntry(m, q, S, 'test') : null; if (!W) return { none: true }; const lim = X.sndLimit(W, dx); return { f: lim.f, by: lim.by, dx }; });
        ok(!L.none && L.f >= 4000, 'detail: on 8 cores the default render carries sound to ' + (L.none ? '?' : Math.round(L.f) + ' Hz (' + L.by + ', ' + L.dx * 1000 + ' mm)') + ', at least 4 kHz');
      } else {
        ok(!!D && D.val === 0.02, 'detail: on 2 cores the default stays Quick, 20 mm (' + (D ? D.val * 1000 + ' mm' : 'no choice') + ')');
        // after a render the played limit is said plainly: a stand-in info as the page keeps it after playing
        const T = await pg.evaluate(async () => { const X = window.__wsnd; X.WSND.lastInfo = { fLim: 2301, by: 'the solver’s grid (8 cells a wavelength)' }; X.rerender && X.rerender();
          await new Promise(r => setTimeout(r, 300)); const e = document.getElementById('wsnd-limit'); return e ? e.textContent : ''; });
        ok(/This render carries sound up to about 2\.3 kHz; a real exhaust up close has more above that\./.test(T), 'detail: after a render the played limit is said: "' + T.slice(0, 160) + '"');
      }
      await ctx.close();
    }
  }

  // ---------- 1-0: the valve on the pipe's arriving wave ----------
  if (want('valve')) {
    const { ctx, pg } = await fresh('quick'); await camaro(pg);
    const R = await pg.evaluate(() => { const X = window.__wsnd, WS = X.WS; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), parts = A.W ? { sys: A.W, whole: true } : { line: false, whole: true }, S = X.wsndSpec(q, parts).spec;
      const eng = WS.makeEngine(S.e, S.intake, S.exhaust, S.opt), pIn = 26000, rpm = 800, NF = 2048;
      let r = WS.runSpeed(eng, { rpm, cycles: 24, dx: 0.02, pIn }); const y = WS.runSpeed(eng, { rpm, cycles: 4, dx: 0.02, state: r.state, record: true, recordCycles: 3, pIn });
      const ang = y.rec.angle, md = ang.map((_, i) => y.rec.outs.reduce((a, o) => a + o.mdot[i], 0)); let off = 0; const au = ang.map((a, i) => { if (i && a < ang[i - 1] - 300) off += 720; return a + off; });
      const nc = Math.floor(au[au.length - 1] / 720), g = new Float64Array(nc * NF); { let j = 0; for (let i = 0; i < nc * NF; i++) { const a = i * 720 / NF; while (j < au.length - 2 && au[j + 1] <= a) j++; const d = au[j + 1] - au[j]; g[i] = d > 0 ? md[j] + (a - au[j]) / d * (md[j + 1] - md[j]) : md[j]; } }
      const H = []; for (let c = 0; c < nc; c++) { const row = []; let m = 0; for (let i = 0; i < NF; i++) m += g[c * NF + i] / NF; for (let k = 80; k < 340; k++) { let re = 0, im = 0; for (let i = 0; i < NF; i++) { const v = g[c * NF + i] - m, a = 2 * Math.PI * k * i / NF; re += v * Math.cos(a); im -= v * Math.sin(a); } row.push([re, im]); } H.push(row); }
      const corr = (lo, hi) => { let n = 0, a1 = 0, a2 = 0; for (let c = 0; c + 1 < H.length; c++) for (let k = lo; k < hi; k++) { const [a, b] = H[c][k - 80], [p, qq] = H[c + 1][k - 80], w = k * k; n += w * (a * p + b * qq); a1 += w * (a * a + b * b); a2 += w * (p * p + qq * qq); } return n / Math.sqrt(a1 * a2); };
      return { c1: corr(80, 160), c2: corr(160, 340), cycles: nc }; });
    ok(R.c1 > 0.95 && R.c2 > 0.95, 'valve: the Camaro\'s idle at 26 kPa repeats through 2 kHz with every cycle the same (lag-1 correlation ' + R.c1.toFixed(3) + ' at 533-1067 Hz and ' + R.c2.toFixed(3) + ' at 1067-2267 Hz, over ' + R.cycles + ' cycles; want above 0.95, it was 0.64 and 0.42)');
    await ctx.close();
  }

  // ---------- 1-0: the played idle pulses, and the sequence gives its law's COV ----------
  if (want('idle')) {
    const { ctx, pg } = await fresh('quick', 2); await camaro(pg);
    // (round eighteen) this check keeps the system it was written for, round seventeen's muffler (the empty case): the chambered
    // stand-in's own figure is r18_ui's `idlegap`
    await pg.evaluate(() => { if (window.__wsnd.SND_Q) window.__wsnd.SND_Q.chamStd = 'baffle'; }); await pg.evaluate(() => { location.hash = 'sound'; }); await settle(pg);
    await pg.evaluate(() => { window.__bufs = []; const S = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function () { try { const B = this.buffer; if (B && B.duration > 2) window.__bufs.push({ sr: B.sampleRate, x: Array.from(B.getChannelData(0)) }); } catch (e) { } return S.apply(this, arguments); }; });
    const R = await pg.evaluate(() => new Promise(res => { const X = window.__wsnd; X.WSND.hearDx = 0.02; X.simInpRefresh(); X.wsndListen();
      const k = setInterval(() => { if (X.WSND.busy) return; clearInterval(k); setTimeout(() => {
        const w = [].concat(...X.WSND.sets.map(s => s.runs)).find(r => r.seq), st = w && w.seq && w.seq.stats, idle = w ? w.rpm : 800;
        const play = (ov, seq) => { window.__bufs.length = 0; const L0 = Object.assign({}, X.SND_L), q0 = X.SND_Q.on, e0 = X.ENG.on, j0 = X.WSND.play.jet, p0 = Object.assign({}, X.WSND.play);
          Object.assign(X.SND_L, ov); X.SND_Q.on = seq; X.ENG.on = 'off'; X.WSND.play.jet = false; Object.assign(X.WSND.play, { how: 'hold', rpm: idle, seconds: 4 }); X.ENG.via = true; X.wsndPlay('playA');
          Object.assign(X.SND_L, L0); X.SND_Q.on = q0; X.ENG.on = e0; X.WSND.play.jet = j0; Object.assign(X.WSND.play, p0); const b = window.__bufs[window.__bufs.length - 1]; return b ? b : null; };
        const H = window.__bufs.length ? window.__bufs[window.__bufs.length - 1] : null;
        setTimeout(() => { const L0 = X.wsndLA(w, 25); const A = play({ flow: false }, 'auto'); const B0 = play({ flow: false, vary: false }, 'off');
          // (round eighteen, changed expectation) the reference is a separate solver run of the idle's own engine (wsndSeqRun's idle
          // engine settled, then 6 recorded cycles with every cycle the same: no variation, not from this render's sequence), held with
          // no variation: the no-load averaged run (B0, kept for the message) runs the power engine's mixture and burn (wsndSpeedRun),
          // not the engine the loop varies; the 2 dB limit is unchanged
          let B = B0, refErr = null;
          try { const q = X.simInp(), Au = X.wsndAutoSys(q), S = X.wsndSpec(q, Au.W ? { sys: Au.W, whole: true, auto: true } : { line: false, whole: true, auto: true }), s = S.spec, dx = 0.02;
            const WS = X.WS, eng0 = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), o = X.wsndSpeedRun(WS, eng0, idle, { dx, load: 'none' }, null), SND_SEQ = X.SND_SEQ;
            const Q = X.wsndSeqRun(WS, eng0, { state: o.y.state, pIn: o.pIn, ve: o.y.ve, resid: o.y.resid, rpm: idle, n: 0, seed: 777, dx, J: 0.255 / 2.5e-3 * eng0.Vd, M: Object.assign({}, SND_SEQ, { xf: 0 }), idle: { man: 'auto' }, keep: true });
            const eng = Q.eng, U = Array.from({ length: 12 }, () => [0.5, 0.5, 1, 0.5]); eng.e.cyc = eng.phases.map(() => ({ u: U })); eng.e.cycM = { nov: true, th: Q.idle.th, xlim: SND_SEQ.xlim };
            const z = WS.runSpeed(eng, { rpm: idle, cycles: 7, dx, state: Q.state, record: true, recordCycles: 6, pIn: o.pIn, imK: Q.ctl.K, cycAt: 0 }); delete eng.e.cyc; delete eng.e.cycM;
            const E = X.wsndEntry({ rec: z.rec, rpm: idle, ve: z.ve, imep: z.imep, Vd: eng.Vd, pIn: Q.p0, mode: null }, q, S, 'idle engine');
            if (X.sndLinOf && X.sndValveAvg && X.sndPortY && z.rec.net && z.rec.valves) { E.vavg = X.sndValveAvg(z.rec, 4096); E.lin = X.sndLinOf(z.rec.net, X.sndPortY(z.rec), { pack: S.pack && S.pack.rho > 0 ? S.pack : null }); E.net = z.rec.net; }
            const set = X.WSND.sets.find(zz => zz.runs.includes(w)), ix = set.runs.indexOf(w), keepW = set.runs[ix]; set.runs[ix] = Object.assign({}, w, E, { seq: null, rpm: w.rpm, dx: w.dx, name: w.name, mode: null }); B = play({ flow: false, vary: false }, 'off'); set.runs[ix] = keepW;
          } catch (e) { refErr = e.message; B = null; }
          window.__refErr = refErr;
          const fc0 = X.SND_HPF.fc; X.SND_HPF.fc = 0.01; const U = play({ flow: false }, 'auto'); X.SND_HPF.fc = fc0; res({ refErr: window.__refErr, cov: st ? st.cov : null, covPred: st ? st.covPred : null, A, B, B0, H, U, idle, L0, L1: X.wsndLA(w, 25) }); }, 500); }, 3000); }, 1000); }));
    // the envelope figures, as tools/sound/r16/env16.py (an FFT band-pass and its analytic signal)
    const fft = (re, im, inv) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
      for (let len = 2; len <= n; len <<= 1) { const a = 2 * Math.PI / len * (inv ? 1 : -1), wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const ur = re[i + j], ui = im[i + j], vr = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci, vi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr; re[i + j] = ur + vr; im[i + j] = ui + vi; re[i + j + len / 2] = ur - vr; im[i + j + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
      if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; } };
    const env = (b, lo, hi) => { const sr = b.sr, x = b.x.slice(Math.round(0.3 * sr)); let n = 1; while (n < x.length) n <<= 1; const re = new Float64Array(n), im = new Float64Array(n); x.forEach((v, i) => { re[i] = v; }); fft(re, im, false);
      for (let i = 0; i < n; i++) { const f = i * sr / n; const keep = i > 0 && i < n / 2 && f >= lo && f <= hi; const g = keep ? 2 : 0; re[i] *= g; im[i] *= g; } fft(re, im, true);
      const e = Array.from({ length: x.length }, (_, i) => Math.hypot(re[i], im[i])), k = Math.round(0.004 * sr), m = []; let s = 0; for (let i = 0; i < e.length; i++) { s += e[i]; if (i >= k) s -= e[i - k]; if (i >= k) m.push(s / k); }
      const v = m.slice(Math.round(0.05 * sr), m.length - Math.round(0.05 * sr)).sort((a, c) => a - c), p = q => v[Math.floor(q * (v.length - 1))]; return 20 * Math.log10(p(0.95) / p(0.05)); };
    ok(R.cov != null && Math.abs(R.cov - R.covPred) < 0.015, 'idle: the cycle sequence delivers its law\'s COV of IMEP (' + (R.cov != null ? (100 * R.cov).toFixed(1) + ' % against ' + (100 * R.covPred).toFixed(1) + ' %' : 'no sequence') + ', within 1.5 points; it gave 15.5 against 9.7)');
    ok(R.B, 'idle: the idle engine\'s separate settled run was made and played' + (R.refErr ? ' (' + R.refErr + ')' : ''));
    if (R.A && R.B) for (const [lo, hi] of [[300, 1000], [1000, 2300]]) { const a = env(R.A, lo, hi), bb = env(R.B, lo, hi), b0 = R.B0 ? env(R.B0, lo, hi) : NaN;
      ok(a >= bb - 2, 'idle: the played idle pulses at ' + lo + '-' + hi + ' Hz: envelope swing ' + a.toFixed(1) + ' dB against the idle engine\'s own settled cycle (a separate run) ' + bb.toFixed(1) + ' dB (at least that less 2 dB; the no-load run\'s cycle, the reference before round eighteen: ' + b0.toFixed(1) + ' dB, ' + (a >= b0 - 2 ? 'passing' : 'failing') + ')'); }
    else ok(false, 'idle: no idle played');
    // (the owner's choice) the playback high-pass: below 10 Hz at least 20 dB down against the same play unfiltered, 38-42 Hz within
    // 1 dB, and the level figure the same
    if (R.A && R.U) { const band = (bf, lo, hi) => { const x = bf.x, sr = bf.sr; let n = 1; while (n < x.length) n <<= 1; const re = new Float64Array(n), im = new Float64Array(n); x.forEach((v, i) => { re[i] = v * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (x.length - 1))); }); fft(re, im, false); let e = 0; for (let i = 1; i < n / 2; i++) { const f = i * sr / n; if (f >= lo && f < hi) e += re[i] * re[i] + im[i] * im[i]; } return 10 * Math.log10(e + 1e-300); };
      const d10 = band(R.U, 0.5, 10) - band(R.A, 0.5, 10), d40 = band(R.U, 38, 42) - band(R.A, 38, 42);
      ok(d10 >= 20 && Math.abs(d40) <= 1 && Math.abs(R.L0 - R.L1) < 1e-9, 'idle: playback high-pass: below 10 Hz ' + d10.toFixed(1) + ' dB down (at least 20), 38-42 Hz ' + d40.toFixed(2) + ' dB (within 1), the level figure ' + R.L0.toFixed(2) + ' -> ' + R.L1.toFixed(2) + ' dB(A)'); }
    else ok(false, 'idle: no unfiltered play to compare');
    // (the coordinator's finding) no one-sample step anywhere in the played "Hear my exhaust" (idle, blip, fuel cut and their joins):
    // the second difference against a 201-sample running mean of |first difference| stays under 12 wherever the step passes 0.01 of
    // the played peak (the synthesis stepped its 20 ms blocks: up to 0.11 of full scale, 17 to 29 a render)
    if (R.H) { const x = R.H.x; let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); const d1 = new Float64Array(x.length - 1); for (let i = 0; i + 1 < x.length; i++) d1[i] = (x[i + 1] - x[i]) / pk;
      let s = 0, n = 0, worst = 0, at = 0; const m = new Float64Array(d1.length); for (let i = 0; i < d1.length; i++) { s += Math.abs(d1[i]); if (i >= 201) s -= Math.abs(d1[i - 201]); m[Math.max(0, i - 100)] = s / Math.min(i + 1, 201); }
      for (let i = 1; i < d1.length; i++) { const sc = Math.abs(d1[i] - d1[i - 1]) / Math.max(m[i], 1e-9); if (Math.abs(d1[i]) > 0.01 && sc > 12) { n++; if (sc > worst) { worst = sc; at = i; } } }
      ok(n === 0, 'idle: no click in the played Hear my exhaust (' + n + ' one-sample steps over 12 times the local step' + (n ? ', the worst at ' + (at / R.H.sr).toFixed(3) + ' s' : '') + ')'); }
    else ok(false, 'idle: the played Hear my exhaust was not captured');
    await ctx.close();
  }

  // ---------- 2a: close listening positions ----------
  if (want('close')) {
    const { ctx, pg } = await fresh('quick'); await camaro(pg);
    // the listening settings show once something has been played: the quick preview first
    await pg.evaluate(async () => { const X = window.__wsnd, bt = document.querySelector('button[data-start="hear"]'); if (bt) bt.click(); await new Promise(r => setTimeout(r, 1500)); for (let i = 0; i < 300 && X.WSND.busy; i++) await new Promise(r => setTimeout(r, 1000)); }); await settle(pg);
    const R = await pg.evaluate(async () => { const X = window.__wsnd, sel = document.getElementById('wsnd-path'), opts = sel ? [...sel.options].map(o => o.value + '=' + o.textContent) : [];
      const out = { opts };
      for (const pos of ['tip1m', 'tip30']) { const el = document.getElementById('wsnd-path'); el.value = pos; el.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 600));
        const G = X.sndInGeo(X.WSND.play, X.SND_L), cap = (document.getElementById('wsnd-stages') || {}).textContent || '';
        out[pos] = { ft: X.sndListenFt(X.WSND.play, X.SND_L), d: G ? G.d : null, cap: cap.slice(cap.indexOf('listening-path') - 5, cap.indexOf('listening-path') + 260) }; }
      return out; });
    ok(R.opts.some(t => /^tip1m=Close: 1 m \(3\.3 ft\) from the tip, on its axis/.test(t)) && R.opts.some(t => /^tip30=Close: 1 m \(3\.3 ft\) from the tip, 30° off its axis toward the intake/.test(t)), 'close: the two close positions are offered (' + R.opts.filter(t => /^tip/.test(t)).join(' | ') + ')');
    ok(Math.abs(R.tip1m.ft - 3.28) < 0.01 && Math.abs(R.tip1m.d - 4.6) < 0.05 && Math.abs(R.tip30.d - Math.hypot(0.866 + 3.6, 0.5)) < 0.05, 'close: 1 m (' + R.tip1m.ft + ' ft) from the tip; the intake mouth ' + (R.tip1m.d || 0).toFixed(2) + ' m on the axis and ' + (R.tip30.d || 0).toFixed(2) + ' m at 30 degrees (want 4.6 and 4.49)');
    ok(/1 m \(3\.3 ft\) from the tip/.test(R.tip30.cap) && /30° off its axis toward the intake/.test(R.tip30.cap) && /m, [\d.]+ ft, away/.test(R.tip30.cap) && /tip’s height/.test(R.tip30.cap), 'close: the caption says where, in both units: "' + R.tip30.cap.replace(/\s+/g, ' ').slice(0, 220) + '"');
    await ctx.close();
  }

  // ---------- audit five, finding 2: a motorcycle's legal check in the EU ----------
  if (want('legal')) {
    const { ctx, pg } = await fresh('quick'); const chg = chgOf(pg);
    await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', 'Yamaha'); await chg('v-pick', 'MT-07');
    const R = await pg.evaluate(() => { const A = window.__adv, u = Object.assign({}, A.EMIS_UI, { where: 'eu', zone: 'after', stock: 'yes' }), c = A.emisCard(u);
      const all = [c.line].concat(c.checks.map(x => x.t), c.notes).join(' '); return { line: c.line, all, ca: Object.assign({}, A.EMIS_UI).where }; });
    ok(/UN R92/.test(R.line) && !/R59/.test(R.all), 'legal: a motorcycle in the EU or UK names UN R92 for a replacement silencer: "' + R.line.slice(0, 160) + '"');
    const W = await pg.evaluate(() => { const A = window.__adv, c = A.emisCard(Object.assign({}, A.EMIS_UI, { where: 'eu', zone: 'after', stock: 'yes' })), t = [c.line].concat(c.checks.map(x => x.t), c.notes).join(' ');
      return { smog: /Smog Check|CARB|California/.test(t), opt: (() => { const o = [...document.querySelectorAll('select.emx[data-k="where"] option')].map(o => o.textContent); return o.length ? o : null; })() }; });
    ok(!W.smog, 'legal: no Smog Check, CARB or California line under the EU answer' + (W.smog ? ' (one is there)' : ''));
    await ctx.close();
  }

  await b.close();
  console.log(pass + ' PASS, ' + fails.length + ' FAIL'); process.exit(fails.length ? 1 : 0);
})();
