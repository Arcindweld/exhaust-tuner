// r41ev.js (round ten, item 4b) - the motorcycle stationary test as UN R41 Annex 3 2.4.2 writes it: the engine held at the
// test speed for at least 1 s, then the throttle released quickly; the HIGHEST A-weighted fast-response reading over the hold
// AND the whole deceleration back to idle counts. The model's own transient (the Sound tab's "Hear my exhaust" blip with the
// manifold, throttle, inertia and fuel-cut delay: sndBlipTrack3 / sndBlip3, with its no-load hold at the top, o.hold, the
// shape it was given for the RS 660 recording), run on the page's played system for the 2021-24 660 twin preset:
//   runs: no-load at idle and at the test speed (the hold), part throttle (SND_B.pMid) and full throttle at three speeds up
//   to the test speed (the rise into the hold, not part of the reading), the fuel cut (all cylinders dead) at two speeds;
//   the signal: sndBlip3 at 0.5 m (20 in) (the listener distance; the Sound tab's air path and ground), A-weighted per 10 ms
//   hop (4,096-point Hann FFT, the IEC 61672 A curve on each bin), then the fast time weighting (tau 0.125 s) on the energy;
//   hold level: the fast level's mean from 0.5 s into the hold to the release; maximum: from 0.5 s into the hold to the end.
// Reported: hold, maximum, their difference, where the maximum falls; the steady-run test-point level (legalLevel) beside it.
//   PAGE=<abs page> LOUD=1 HOLD=2 node tools/sound/r10/r41ev.js > tools/sound/r10/results/r41ev_<tag>.json
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(process.env.PAGE || path.join(__dirname, '..', '..', '..', 'web', 'index.html')) + '#quick'); await pg.waitForTimeout(1500);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(300); };
  await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', 'Aprilia');
  await chg('v-pick', await pg.evaluate(pk => [...document.getElementById('v-pick').options].find(o => new RegExp(pk).test(o.text)).value, process.env.PICK || '2021–24 Aprilia RS 660'));
  await chg('q-loud', process.env.LOUD || '1');
  const t0 = Date.now();
  const R = await pg.evaluate(([hold, wantTop, dfco]) => new Promise(res => {
    const X = window.__wsnd, Lg = window.__legal; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), C = Lg.ctx(), top = wantTop > 0 ? wantTop : C.TA.rpm;
    const parts = A.W ? { sys: A.W, whole: true } : { line: false, whole: true }, idle = X.wsndListenRpms(q)[0];
    const sp = f => Math.round((idle + (top - idle) * f) / 100) * 100, wot = [...new Set([0.35, 0.7, 1].map(sp))], motor = [...new Set([0.5, 1].map(sp))];
    const nc = (() => { try { const S = X.wsndSpec(q, parts); return S.spec.opt && S.spec.opt.phases ? S.spec.opt.phases.length : 1; } catch (e) { return 1; } })();
    X.WSND.sets = [];
    X.wsndJob([{ key: 'idle', label: 'idle', parts, rpms: [idle], load: 'none', mode: 'idle' }, { key: 'hold', label: 'hold', parts, rpms: [top], load: 'none', mode: 'idle' },
      { key: 'wot', label: 'wot', parts, rpms: wot, load: 'wot', mode: 'wot' }, { key: 'part', label: 'part', parts, rpms: wot, load: 'fixed', pFix: X.SND_B.pMid * 101325, mode: 'part' },
      { key: 'motor', label: 'motor', parts, rpms: motor, load: 'motor', mode: 'motor', dead: Array.from({ length: nc }, (_, i) => i) }], sets => {
      const ok = [].concat(...sets.map(s => s.runs)).filter(w => !w.err && w.cyc);
      const L = Object.assign({}, X.SND_L, { vary: false }), d = 0.5, R0 = ok.map(w => X.sndPrep(w, X.WSND.dx, { fine: L.fine, shell: L.shell, flow: L.flow }));
      const dfco0 = X.SND_B.dfco; if (dfco === '0') X.SND_B.dfco = 0; const S = X.sndBlip3(ok, R0, {}, L, d, { hold, top }); X.SND_B.dfco = dfco0; const x = S.x, sr = S.sr, bl = S.info.blip;
      // A-weighted energy per 10 ms hop, then the fast time weighting
      const N = 4096, hop = Math.round(0.01 * sr), win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)), wsum = win.reduce((a, v) => a + v * v, 0);
      const aW = f => { const f2 = f * f, r = 12194 ** 2 * f2 * f2 / ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2)); return 20 * Math.log10(r) + 2.0; };
      const gA = Float64Array.from({ length: N / 2 + 1 }, (_, k) => k ? Math.pow(10, aW(k * sr / N) / 10) : 0);
      const fft = (re, im) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
        for (let len = 2; len <= n; len <<= 1) { const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const a = i + k, b2 = a + len / 2, tr = re[b2] * cr - im[b2] * ci, ti = re[b2] * ci + im[b2] * cr; re[b2] = re[a] - tr; im[b2] = im[a] - ti; re[a] += tr; im[a] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } } } };
      const E = [], T = []; for (let s0 = 0; s0 + N <= x.length; s0 += hop) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = x[s0 + i] * win[i]; fft(re, im);
        let e = 0; for (let k = 1; k <= N / 2; k++) e += gA[k] * (re[k] * re[k] + im[k] * im[k]) * (k === N / 2 ? 1 : 2); E.push(e / (N * wsum)); T.push((s0 + N / 2) / sr); }
      const a = Math.exp(-0.01 / 0.125), F = []; let f = E[0]; E.forEach(e => { f = a * f + (1 - a) * e; F.push(f); });
      const dB = v => 10 * Math.log10(v / 4e-10 + 1e-30), tH = (bl.tTop || 0) + 1.0, tS = bl.tShut;
      let hs = 0, hn = 0, mx = -1, tm = null; F.forEach((v, i) => { if (T[i] >= tH && T[i] <= tS) { hs += v; hn++; } if (T[i] >= tH && v > mx) { mx = v; tm = T[i]; } });
      const holdRun = ok.find(w => (w.mode || 'idle') === 'idle' && Math.abs(w.rpm - top) < 1), Lt = holdRun ? Lg.level(Lg.spl(holdRun), holdRun.rpm, C.h).la : null;
      const ph = tm == null ? null : tm < tS ? 'hold' : bl.tEnd != null && tm > bl.tEnd ? 'idle after' : 'release and fall';
      const track = []; for (let i = 0; i < F.length; i += 10) track.push([+T[i].toFixed(2), +dB(F[i]).toFixed(1)]);
      res({ dfco: dfco === '0' ? 'at once' : 'page rule (sndDfcoDelay)', top, idle, wot, motor, mufWhat: A.mufWhat || '', blip: bl, holdLa_signal: +dB(hs / hn).toFixed(1), maxLa_signal: +dB(mx).toFixed(1), deltaMaxHold: +(dB(mx) - dB(hs / hn)).toFixed(2), tMax: tm && +tm.toFixed(2), maxIn: ph,
        testPoint_hold: Lt && +Lt.toFixed(1), testPoint_event: Lt && +(Lt + Math.max(0, dB(mx) - dB(hs / hn))).toFixed(1), runs: ok.map(w => ({ mode: w.mode || 'idle', rpm: w.rpm, pMap_kPa: w.pMap ? +(w.pMap / 1000).toFixed(1) : null, la: +Lg.level(Lg.spl(w), w.rpm, C.h).la.toFixed(1) })), track }); }, { rpms: [top], load: 'none' }); }), [+(process.env.HOLD || 2), +(process.env.TOP || 0), process.env.DFCO || '']);
  R.secs = (Date.now() - t0) / 1000; console.log(JSON.stringify(R, null, 1)); await b.close(); })();
