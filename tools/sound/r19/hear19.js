// hear19.js (round nineteen; round eighteen's hear18.js with QLOUD: the Quick tab's loudness choice, 1 Stock quiet .. 5 Race): press "Hear my exhaust" on a page for one preset
// and save exactly what the page plays (mono 16-bit, peak at 0.89, the gain in OUT.txt).
//   PAGE=web/index.html [DX=0.02] [POS=behind|close0|close30] [SET='{"src":"volume"}' (SND_L fields)] [NETSET='{"idleFull":true}'] [QLOUD=1] node tools/sound/r19/hear19.js OUT.wav "<make regex>" "<preset regex>" [car|bike]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), PG = process.env.PAGE || 'web/index.html', PAGE = path.isAbsolute(PG) ? PG : path.join(ROOT, PG);
const [out, makeRe, pickRe, cls] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error:', e.message));
  await pg.addInitScript(() => { window.__bufs = []; const S = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function () { try { const B = this.buffer; if (B && B.duration > 2) window.__bufs.push({ sr: B.sampleRate, dur: B.duration, ch: Array.from({ length: B.numberOfChannels }, (_, i) => Array.from(B.getChannelData(i))) }); } catch (e) { } return S.apply(this, arguments); }; });
  await pg.goto('file://' + PAGE + '#quick'); await pg.waitForTimeout(2500);
  const chg = async (id, v) => pg.evaluate(async ([id, v]) => { const e = document.getElementById(id); if (!e) throw new Error('no #' + id); if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.value === v || new RegExp(v).test(o.textContent)); if (!o) throw new Error('no option ' + v + ' in #' + id + ': ' + [...e.options].slice(0, 8).map(o => o.textContent).join(' | ')); e.value = o.value; } else e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); await new Promise(r => setTimeout(r, 700)); }, [id, v]);
  await chg('v-mode', 'veh'); if (cls) await chg('v-class', cls); await chg('v-make', makeRe); await chg('v-pick', pickRe); await pg.waitForTimeout(1500); if (process.env.QLOUD) { await chg('q-loud', process.env.QLOUD); await pg.waitForTimeout(1500); }
  const quick = await pg.evaluate(() => (document.querySelector('[role=tabpanel]:not([hidden])') || document.body).innerText.slice(0, 1500));
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(1500);
  const t0 = Date.now();
  const R = await pg.evaluate(([dx, set, nset]) => new Promise(res => { const X = window.__wsnd; if (dx) X.WSND.hearDx = dx; if (set) Object.assign(X.SND_L, set); if (nset) Object.assign(X.sndNetConf, nset); X.simInpRefresh(); X.wsndListen();
    const k = setInterval(() => { if (!X.WSND.busy) { clearInterval(k); setTimeout(() => res({ msg: (X.WSND.msg || {}).t || '', playing: (document.getElementById('wsnd-playing') || {}).innerText || '', info: X.WSND.lastInfo || null, trust: (document.getElementById('wsnd-trust') || {}).innerText || '' }), 4000); } }, 1000); }), [+(process.env.DX || 0), process.env.SET ? JSON.parse(process.env.SET) : null, process.env.NETSET ? JSON.parse(process.env.NETSET) : null]);
  const bufs = await pg.evaluate(() => window.__bufs.map(b => ({ sr: b.sr, dur: b.dur, n: b.ch.length })));
  console.log(JSON.stringify({ secs: (Date.now() - t0) / 1000, msg: R.msg, trust: R.trust, playing: R.playing, info: R.info, bufs }, null, 1));
  if (!bufs.length) { console.log('NO AUDIO CAPTURED'); await b.close(); process.exit(2); }
  const i = bufs.map((b, i) => [b.dur, i]).sort((a, c) => c[0] - a[0])[0][1];
  const B = await pg.evaluate(i => window.__bufs[i], i); const n = B.ch[0].length, nc = B.ch.length; let pk = 0; for (const c of B.ch) for (const v of c) pk = Math.max(pk, Math.abs(v));
  const g = pk > 0 ? 0.89 / pk : 1, buf = Buffer.alloc(44 + 2 * n * nc);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + 2 * n * nc, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(nc, 22); buf.writeUInt32LE(B.sr, 24); buf.writeUInt32LE(B.sr * 2 * nc, 28); buf.writeUInt16LE(2 * nc, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(2 * n * nc, 40);
  for (let k = 0; k < n; k++) for (let c = 0; c < nc; c++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, B.ch[c][k] * g)) * 32767), 44 + 2 * (k * nc + c));
  fs.writeFileSync(out, buf); fs.writeFileSync(out.replace(/\.wav$/, '.json'), JSON.stringify({ gain_dB: 20 * Math.log10(g), sr: B.sr, channels: nc, seconds: n / B.sr, msg: R.msg, trust: R.trust, playing: R.playing, info: R.info, quick }, null, 1));
  console.log('wrote', path.basename(out), (n / B.sr).toFixed(1) + ' s', nc + ' ch', 'gain ' + (20 * Math.log10(g)).toFixed(1) + ' dB');
  await b.close(); })();