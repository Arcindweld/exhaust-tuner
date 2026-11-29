// Round seventeen (docs/ROUND17_*.md): one check group per change.
//   trust   the trust checks before a render is played (item A): the click detector finds a one-sample step and passes a clean tone;
//           a run whose valve reverses its flow 2,000 times a cycle stops the play with a plain reason and a "Play anyway" button;
//           "Hear my exhaust" on the 1967-69 Camaro SS 350 (20 mm cells) shows the four checks passed (valves, time step, clicks,
//           mass) and plays
//           and (items B, C, G) the same render carries the linear path above the solver's limit (to 10 kHz or more), the valves'
//           noise (a power above zero), sound above 6 kHz within 45 dB of the whole (none before), and an order map beside it
//   guess   (A2) on a fresh page the first time guess of "Hear my exhaust" is within 25 % of the time measured alone on a 2-core machine
//           for the four test presets at 20 mm (results/time17.json; it was 2.5 times too long on the V8)
//   node tests/r17_ui.js index.html [part ...]   (from web/)
const { chromium } = require('playwright');
const path = require('path');
const { settle } = require('./settle');
const PAGE = path.resolve(process.argv[2] || 'index.html');
const ONLY = process.argv.slice(3);
const want = k => !ONLY.length || ONLY.includes(k);
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const fails = []; let pass = 0;
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (c) pass++; else fails.push(m); };
  const fresh = async hash => { const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript(() => { window.__bufs = []; const S = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function () { try { const B = this.buffer; if (B && B.duration > 1) window.__bufs.push({ sr: B.sampleRate, n: B.length, x: B.getChannelData(0).slice(0) }); } catch (e) { } return S.apply(this, arguments); }; });
    const pg = await ctx.newPage(); pg.on('pageerror', e => ok(false, 'page error: ' + e.message));
    await pg.goto('file://' + PAGE + '#' + (hash || 'quick')); await settle(pg); return { ctx, pg }; };
  const chgOf = pg => async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); if (!e) throw new Error('no #' + id); if (e.tagName === 'SELECT' && ![...e.options].some(o => o.value === v)) { const o = [...e.options].find(o => new RegExp(v).test(o.textContent)); if (!o) throw new Error('no option ' + v + ' in #' + id); v = o.value; } e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, [id, String(v)]); await settle(pg); };
  const camaro = async pg => { const chg = chgOf(pg); await chg('v-mode', 'veh'); await chg('v-class', 'car'); await chg('v-make', 'Chevrolet'); await chg('v-pick', 'Camaro SS 350'); };
  // "Hear my exhaust" on the Sound tab, waited out; returns the trust box, the message and the longest buffer played
  const hear = async (pg, dx) => pg.evaluate(dx => new Promise(res => { const X = window.__wsnd; if (dx) X.WSND.hearDx = dx; window.__bufs.length = 0; X.simInpRefresh(); X.wsndListen();
    const k = setInterval(() => { if (!X.WSND.busy) { clearInterval(k); setTimeout(() => { const L = window.__bufs.sort((a, c) => c.n - a.n)[0];
      let hi = 0, all = 0; if (L) { const n = 1 << Math.floor(Math.log2(Math.min(L.n, 1 << 17))), re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = L.x[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)); window.__jet.fftIP(re, im, false);
        for (let k = 1; k < n / 2; k++) { const p = re[k] * re[k] + im[k] * im[k]; all += p; if (k * L.sr / n > 6000) hi += p; } }
      let seqFull = null; try { const runs = [].concat(...X.WSND.sets.map(z => z.runs)), w = runs.find(r => r.seq); if (w) { const B = w.seq; B._prep = null; const Z = X.sndSeqPrep(B, w.dx || 0.02, X.SND_L); seqFull = !!(Z.R && Z.R.full && Z.R.full.Lr) === !!X.sndNetConf.idleFull; } } catch (e) { seqFull = 'error ' + e.message; }
      res({ seqFull, hi6k: all > 0 ? 10 * Math.log10(hi / all + 1e-30) : null, omap: !!document.getElementById('wsnd-omap'), trust: (document.getElementById('wsnd-trust') || {}).innerText || '', msg: (document.getElementById('wsnd-play-msg') || {}).innerText || '', info: X.WSND.lastInfo || null, played: !!L, sr: L ? L.sr : 0, n: L ? L.n : 0 }); }, 4000); } }, 1000); }), dx || 0);

  // ---------- A: trust checks ----------
  if (want('trust')) {
    const { ctx, pg } = await fresh('sound');
    const C = await pg.evaluate(() => { const X = window.__wsnd; if (!X.sndClickCount) return null; const sr = 48000, a = new Float32Array(sr), b = new Float32Array(sr);
      for (let i = 0; i < sr; i++) { a[i] = 0.2 * Math.sin(2 * Math.PI * 100 * i / sr); b[i] = a[i] + (i >= 24000 ? 0.1 : 0); }
      return { clean: X.sndClickCount(a).n, step: X.sndClickCount(b).n }; });
    ok(C && C.clean === 0 && C.step === 1, 'trust: the click detector passes a clean 100 Hz tone (' + (C && C.clean) + ' clicks) and finds a one-sample step (' + (C && C.step) + ')');
    const G = await pg.evaluate(() => { const X = window.__wsnd; if (!X.sndTrustGate) return null; X.WSND.sets = [{ runs: [{ trust: { chatMax: 2050, conv: null, mass: 0, chat: [2050] } }] }]; X.WSND.kept = [];
      const sr = 48000, x = new Float32Array(sr); for (let i = 0; i < sr; i++) x[i] = 0.3 * Math.sin(2 * Math.PI * 100 * i / sr); const g = X.sndTrustGate(x, sr); return { ok: g.ok, why: g.why, html: g.html }; });
    ok(G && !G.ok && /valve/i.test(G.why) && /Play anyway/.test(G.html), 'trust: a run whose exhaust valve reverses 2,050 times a cycle fails with a plain reason (' + (G && G.why) + ') and a Play anyway button');
    await ctx.close();
    const F = await fresh('quick'); await camaro(F.pg); await F.pg.evaluate(() => { location.hash = 'sound'; }); await settle(F.pg);
    // (round eighteen, changed expectation) these checks keep the system they were written for, round seventeen's muffler (the empty
    // case): the chambered stand-in's partitions block the path above about 2 kHz (its sound above 6 kHz -50 dB of the whole); r18_ui
    // checks the stand-in's render
    await F.pg.evaluate(() => { if (window.__wsnd.SND_Q) window.__wsnd.SND_Q.chamStd = 'baffle'; });
    const H = await hear(F.pg, 0.02);
    ok(/Checks before playing/.test(H.trust) && /✓ Valves steady/.test(H.trust) && /✓ Time step/.test(H.trust) && /✓ Clicks: none/.test(H.trust) && /✓ Mass balance/.test(H.trust), 'trust: "Hear my exhaust" on the Camaro shows the four checks passed: ' + H.trust.replace(/\s+/g, ' ').slice(0, 400));
    ok(H.played && H.n > H.sr, 'trust: and it played (' + (H.n / (H.sr || 1)).toFixed(1) + ' s)');
    const I = H.info || {};
    ok(I.full && I.full.top >= 10000 && I.full.solver > 1500 && I.full.xo < I.full.solver, 'full: the render carries the solver to ' + (I.full ? I.full.solver + ' Hz, the linear path from ' + I.full.xo + ' Hz to ' + I.full.top + ' Hz' : 'no linear path'));
    ok(I.valves && I.valves.W > 0, 'valves: the valve events\' noise is in it (mean in-port power ' + (I.valves ? I.valves.W : 'none') + ' W)');
    ok(H.hi6k != null && H.hi6k > -45, 'full: sound above 6 kHz is ' + (H.hi6k == null ? '?' : H.hi6k.toFixed(1)) + ' dB of the whole (want above -45)');
    ok(H.omap, 'omap: an order map is shown beside the render');
    ok(H.seqFull === true, 'full: the idle\'s cycle-by-cycle loop carries the linear path exactly when SND_NET.idleFull says so (off this round: the idle\'s band above about 1 kHz from the pipe model alone) (' + H.seqFull + ')');
    ok(/at idle comes from the pipe model alone/.test(await F.pg.evaluate(() => (document.getElementById('wsnd-stages') || {}).textContent || '')), 'full: the Sound tab says the idle\'s band above about 1 kHz comes from the pipe model alone');
    await F.ctx.close();
  }
  // ---------- A2: the time guess ----------
  if (want('guess')) {
    const M = JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', '..', 'tools', 'sound', 'r17', 'results', 'time17.json'), 'utf8')).runs.filter(r => r.cells_mm === 20);
    const P = { 'Camaro SS 350': ['car', 'Chevrolet', 'Camaro SS 350'], '2004 Subaru Outback 2.5i': ['car', 'Subaru', 'Outback 2.5i'], '2021–24 Aprilia RS 660 / Tuono 660': ['bike', 'Aprilia', '2021–24 Aprilia RS 660'], 'Milwaukee-Eight 107': ['bike', 'Harley-Davidson', 'Milwaukee-Eight 107'] };
    for (const r of M) { const { ctx, pg } = await fresh('quick'), chg = chgOf(pg), [cls, mk, pk] = P[r.preset]; await chg('v-mode', 'veh'); await chg('v-class', cls); await chg('v-make', mk); await chg('v-pick', pk);
      const g = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(); X.WSND.hearDx = 0.02; return X.wsndListenEst(q, 0.02).t; });
      ok(Math.abs(g / r.measured_s - 1) <= 0.25, 'guess: ' + r.preset + ' at 20 mm guessed ' + Math.round(g) + ' s against ' + r.measured_s + ' s measured (within 25 %)'); await ctx.close(); }
  }
  await b.close();
  console.log(pass + ' PASS, ' + fails.length + ' FAIL'); if (fails.length) { console.log('failures:\n  ' + fails.join('\n  ')); process.exit(1); }
})();
