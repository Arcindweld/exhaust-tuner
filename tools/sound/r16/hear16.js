// hear16.js (round sixteen, item 1a): press "Hear my exhaust" on the page for one preset and save exactly what the page plays
// (the longest AudioBuffer it starts), as a mono 16-bit WAV normalised to 0.89 peak, beside a JSON of the run's info.
//   node tools/sound/r16/hear16.js OUT.wav "<make regex>" "<preset regex>" [car|bike]
// Environment: PAGE (default web/index.html), ET_DX (cells, m: 0.02, 0.01, 0.005, 0.0025; set as WSND.dx before the press, as the
// Sound tab's own control does for 20 / 10 mm), ET_L (JSON merged into SND_L, the listening settings), ET_CORES (navigator.
// hardwareConcurrency faked to this), ET_HASH (the Sound tab's view, default sound), ET_POS (listener position value, optional).
// The JSON written beside the WAV holds no machine path (the page is named by its relative path only).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const PAGE_REL = process.env.PAGE || path.join('web', 'index.html'), PAGE = path.isAbsolute(PAGE_REL) ? PAGE_REL : path.join(ROOT, PAGE_REL);
const [out, makeRe, pickRe, cls] = process.argv.slice(2); const DX = +(process.env.ET_DX || 0), OV = JSON.parse(process.env.ET_L || '{}'), CORES = +(process.env.ET_CORES || 0);
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error:', e.message));
  await pg.addInitScript(([cores]) => { if (cores) Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => cores });
    window.__bufs = []; const S = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function () { try { const B = this.buffer; if (B && B.duration > 2) window.__bufs.push({ sr: B.sampleRate, dur: B.duration, ch: Array.from({ length: B.numberOfChannels }, (_, i) => Array.from(B.getChannelData(i))) }); } catch (e) { } return S.apply(this, arguments); };
    const W = window.Worker; window.__nWorkers = 0; window.Worker = function (u, o) { window.__nWorkers++; return new W(u, o); }; window.Worker.prototype = W.prototype; }, [CORES]);
  await pg.goto('file://' + PAGE + '#quick'); await pg.waitForTimeout(2500);
  const chg = async (id, v) => pg.evaluate(async ([id, v]) => { const e = document.getElementById(id); if (!e) throw new Error('no #' + id); if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.value === v || new RegExp(v).test(o.textContent)); if (!o) throw new Error('no option ' + v + ' in #' + id); e.value = o.value; } else e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); await new Promise(r => setTimeout(r, 700)); }, [id, v]);
  await chg('v-mode', 'veh'); if (cls) await chg('v-class', cls); await chg('v-make', makeRe); await chg('v-pick', pickRe); await pg.waitForTimeout(1500);
  await pg.evaluate(h => { location.hash = h; }, process.env.ET_HASH || 'sound'); await pg.waitForTimeout(1500);
  const t0 = Date.now();
  const R = await pg.evaluate(([dx, ov]) => new Promise(res => { const X = window.__wsnd; if (dx) X.WSND.dx = dx; Object.assign(X.SND_L, ov); window.__bufs.length = 0; window.__nWorkers = 0; X.simInpRefresh(); X.wsndListen();
    let peakW = 0; const k = setInterval(() => { peakW = Math.max(peakW, (X.WSND.workers || []).length); if (!X.WSND.busy) { clearInterval(k); setTimeout(() => res({ msg: (X.WSND.msg || {}).t || '', playing: (document.getElementById('wsnd-playing') || {}).innerText || '', info: X.WSND.lastInfo || null, workers: window.__nWorkers, peakW }), 4000); } }, 1000); }), [DX, OV]);
  const secs = (Date.now() - t0) / 1000;
  // the page's own play first; then each listening variant ET_VAR [[label, SND_L overrides, {nocross: true}], ...] replayed from the
  // same simulated runs (WSND.sets) through the page's own wsndPlay, as its Play button does: no run is repeated
  const VAR = [['', {}, {}]].concat(JSON.parse(process.env.ET_VAR || '[]'));
  for (let vi = 0; vi < VAR.length; vi++) {
    const [lab, ov, ex] = VAR[vi];
    let info = R.info;
    if (vi > 0) info = await pg.evaluate(async ([ov, ex]) => { const X = window.__wsnd; window.__bufs.length = 0;
      if (!window.__lim0) window.__lim0 = window.sndLimit;
      window.sndLimit = ex && ex.nocross ? function (W, dx, K) { const r = window.__lim0(W, dx, K); const f = Math.min(r.grid, r.cyc); return Object.assign({}, r, { f, cross: Infinity, by: f === r.grid ? 'the solver’s grid (8 cells a wavelength)' : 'the cycle' }); } : window.__lim0;
      if (!window.__path0) window.__path0 = window.sndPath;
      // noground: the direct path alone (free field, 1 / (4 pi r1), no reflection; air absorption left out: under 0.1 dB at 2 m below 10 kHz)
      window.sndPath = ex && ex.noground ? function (x, sr, d, hs, hr, on, ground) { if (!on) return window.__path0(x, sr, d, hs, hr, on, ground); const r1 = Math.hypot(d, hr - hs), y = new Float32Array(x.length), k = 1 / (4 * Math.PI * r1); for (let i = 0; i < x.length; i++) y[i] = x[i] * k; return { y, r1, r2: r1, tau: 0 }; } : window.__path0;
      (X.WSND.sets || []).forEach(s => (s.runs || []).forEach(r => { if (r.seq) r.seq._prep = null; }));
      if (!window.__L0) window.__L0 = JSON.parse(JSON.stringify(X.SND_L)); Object.keys(window.__L0).forEach(k => { X.SND_L[k] = window.__L0[k]; }); Object.assign(X.SND_L, ov);
      if (!window.__P0) window.__P0 = { seq: X.SND_Q.on, eng: X.ENG.on, jet: X.WSND.play.jet };
      X.SND_Q.on = ex && ex.seq ? ex.seq : window.__P0.seq; X.ENG.on = ex && ex.eng ? ex.eng : window.__P0.eng; X.WSND.play.jet = ex && ex.jet != null ? ex.jet : window.__P0.jet;
      if (!window.__PL0) window.__PL0 = { how: X.WSND.play.how, rpm: X.WSND.play.rpm, seconds: X.WSND.play.seconds };
      // hold: the idle held for ex.hold seconds (the play's own "Held at that speed" at the idle run's speed), else the page's own play
      if (ex && ex.hold) { const idle = Math.min(...[].concat(...X.WSND.sets.map(s => s.runs.filter(r => !r.err && (r.mode || 'idle') === 'idle').map(r => r.rpm)))); Object.assign(X.WSND.play, { how: 'hold', rpm: idle, seconds: ex.hold }); }
      else Object.assign(X.WSND.play, window.__PL0);
      X.ENG.via = true; X.wsndPlay('playA'); await new Promise(r => setTimeout(r, 3000)); return X.WSND.lastInfo || null; }, [ov, ex || {}]);
    const bufs = await pg.evaluate(() => window.__bufs.map(b => ({ sr: b.sr, dur: b.dur, n: b.ch.length })));
    if (!bufs.length) { console.log('NO AUDIO CAPTURED', lab); continue; }
    const i = bufs.map((b, i) => [b.dur, i]).sort((a, c) => c[0] - a[0])[0][1];
    const B = await pg.evaluate(i => window.__bufs[i], i); const n = B.ch[0].length, nc = B.ch.length; let pk = 0; for (const c of B.ch) for (const v of c) pk = Math.max(pk, Math.abs(v));
    const g = pk > 0 ? 0.89 / pk : 1, buf = Buffer.alloc(44 + 2 * n);
    buf.write('RIFF', 0); buf.writeUInt32LE(36 + 2 * n, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(B.sr, 24); buf.writeUInt32LE(B.sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(2 * n, 40);
    for (let k = 0; k < n; k++) { let s = 0; for (let c = 0; c < nc; c++) s += B.ch[c][k]; buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s / nc * g)) * 32767), 44 + 2 * k); }
    const o2 = lab ? out.replace(/\.wav$/, '_' + lab + '.wav') : out; fs.writeFileSync(o2, buf);
    const J = { page: PAGE_REL.split(path.sep).join('/'), dx: DX || 0.02, L: Object.assign({}, OV, ov), variant: lab || 'page', extra: ex || {}, cores: CORES || null, secs, gain_dB: 20 * Math.log10(g), sr: B.sr, seconds: n / B.sr, workers: R.workers, peakWorkers: R.peakW, msg: R.msg, playing: R.playing, info };
    fs.writeFileSync(o2.replace(/\.wav$/, '.json'), JSON.stringify(J, null, 1));
    console.log('wrote', path.basename(o2), (n / B.sr).toFixed(1) + ' s', 'secs ' + secs.toFixed(0), 'fLim ' + (info && info.fLim), 'workers ' + R.workers);
  }
  await b.close(); })();
