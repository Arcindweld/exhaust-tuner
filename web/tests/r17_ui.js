// Round seventeen (docs/ROUND17_*.md): one check group per change.
//   trust   the trust checks before a render is played (item A): the click detector finds a one-sample step and passes a clean tone;
//           a run whose valve reverses its flow 2,000 times a cycle stops the play with a plain reason and a "Play anyway" button;
//           "Hear my exhaust" on the 1967-69 Camaro SS 350 (20 mm cells) shows the four checks passed (valves, time step, clicks,
//           mass) and plays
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
      res({ trust: (document.getElementById('wsnd-trust') || {}).innerText || '', msg: (document.getElementById('wsnd-play-msg') || {}).innerText || '', info: X.WSND.lastInfo || null, played: !!L, sr: L ? L.sr : 0, n: L ? L.n : 0 }); }, 4000); } }, 1000); }), dx || 0);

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
    const H = await hear(F.pg, 0.02);
    ok(/Checks before playing/.test(H.trust) && /✓ Valves steady/.test(H.trust) && /✓ Time step/.test(H.trust) && /✓ Clicks: none/.test(H.trust) && /✓ Mass balance/.test(H.trust), 'trust: "Hear my exhaust" on the Camaro shows the four checks passed: ' + H.trust.replace(/\s+/g, ' ').slice(0, 400));
    ok(H.played && H.n > H.sr, 'trust: and it played (' + (H.n / (H.sr || 1)).toFixed(1) + ' s)');
    await F.ctx.close();
  }
  await b.close();
  console.log(pass + ' PASS, ' + fails.length + ' FAIL'); if (fails.length) { console.log('failures:\n  ' + fails.join('\n  ')); process.exit(1); }
})();
