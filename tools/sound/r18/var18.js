// var18.js (round eighteen, the owner's "futuristic" item): one "Hear my exhaust" run of a preset on a page, then the same runs played
// again with listening switches changed (no new solver run), each play saved as a WAV (mono 16-bit, every file at the same gain as the
// first, so their levels compare; the gain in PREFIX.json), measured afterwards with flat18.py.
//   PAGE=web/index.html [DX=0.02] [POS=tip1m] [PRE='{"D":{SND_D},"SEQ":{SND_SEQ},"L":{SND_L}}' set before the run] node tools/sound/r18/var18.js OUT_DIR PREFIX "<make regex>" "<preset regex>" [car|bike] VARIANTS.json
// VARIANTS.json: [{"name": "...", "L": {SND_L fields}, "N": {SND_NET fields}, "Q": {SND_Q fields}, "P": {WSND.play fields, e.g. jet}}, ...]; the first is the reference.
// The result JSON (OUT_DIR/PREFIX.json) holds numbers only and no machine path.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), PG = process.env.PAGE || 'web/index.html', PAGE = path.isAbsolute(PG) ? PG : path.join(ROOT, PG);
const [dir, prefix, makeRe, pickRe, cls, varF] = process.argv.slice(2), V = JSON.parse(fs.readFileSync(varF, 'utf8'));
const wav = (f, x, sr, g) => { const n = x.length, b = Buffer.alloc(44 + 2 * n); b.write('RIFF', 0); b.writeUInt32LE(36 + 2 * n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(2 * n, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i] * g)) * 32767), 44 + 2 * i); fs.writeFileSync(f, b); };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error:', e.message));
  await pg.addInitScript(() => { window.__bufs = []; const S = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function () { try { const B = this.buffer; if (B && B.duration > 2) window.__bufs.push({ sr: B.sampleRate, x: Array.from(B.getChannelData(0)) }); } catch (e) { } return S.apply(this, arguments); }; });
  await pg.goto('file://' + PAGE + '#quick'); await pg.waitForTimeout(2500);
  const chg = async (id, v) => pg.evaluate(async ([id, v]) => { const e = document.getElementById(id); const o = [...e.options].find(o => o.value === v || new RegExp(v).test(o.textContent)); e.value = o.value; e.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 700)); }, [id, v]);
  await chg('v-mode', 'veh'); if (cls) await chg('v-class', cls); await chg('v-make', makeRe); await chg('v-pick', pickRe); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(1500);
  const t0 = Date.now();
  await pg.evaluate(([dx, pos, pre]) => new Promise(res => { const X = window.__wsnd; if (dx) X.WSND.hearDx = dx; if (pos) X.SND_L.pos = pos; if (pre) { if (pre.D) Object.assign(X.SND_D, pre.D); if (pre.SEQ) Object.assign(X.SND_SEQ, pre.SEQ); if (pre.L) Object.assign(X.SND_L, pre.L); } X.simInpRefresh(); X.wsndListen(); const k = setInterval(() => { if (!X.WSND.busy) { clearInterval(k); setTimeout(res, 4000); } }, 1000); }), [+(process.env.DX || 0.02), process.env.POS || 'tip1m', process.env.PRE ? JSON.parse(process.env.PRE) : null]);
  const dv = await pg.evaluate(() => [].concat(...window.__wsnd.WSND.sets.map(z => z.runs)).map(r => ({ rpm: r.rpm, mode: r.mode || null, dvar: r.dvar ? { nC: r.dvar.nC, cov: +r.dvar.cov.toFixed(4), covLaw: +r.dvar.covLaw.toFixed(4), sd: +r.dvar.sd.toFixed(4), ms: r.dvar.ms } : null, seqCov: r.seq && r.seq.stats ? +r.seq.stats.cov.toFixed(4) : null })));
  const secs = (Date.now() - t0) / 1000, out = { pre: process.env.PRE ? JSON.parse(process.env.PRE) : null, page: PG.replace(/^.*[\\/]/, ''), preset: pickRe, dx: +(process.env.DX || 0.02), pos: process.env.POS || 'tip1m', runSecs: secs, runs: dv, plays: [] }; let G = null;
  for (const v of V) {
    const r = await pg.evaluate(v => new Promise(res => { const X = window.__wsnd, L0 = Object.assign({}, X.SND_L), N0 = Object.assign({}, X.sndNetConf), Q0 = Object.assign({}, X.SND_Q), P0 = Object.assign({}, X.WSND.play);
      Object.assign(X.SND_L, v.L || {}); Object.assign(X.sndNetConf, v.N || {}); Object.assign(X.SND_Q, v.Q || {}); Object.assign(X.WSND.play, v.P || {}); window.__bufs.length = 0; X.WSND.sets.forEach(z => z.runs.forEach(r => { if (r.seq) r.seq._prep = null; }));   // the loop's preparation is cached: made again under the switches X.WSND.play.how = 'blip'; X.ENG.via = true;
      try { X.wsndPlay('playA'); } catch (e) { res({ err: e.message }); return; }
      setTimeout(() => { const back = (o, o0) => { Object.keys(o).forEach(k => { if (!(k in o0)) delete o[k]; }); Object.assign(o, o0); }; back(X.SND_L, L0); back(X.sndNetConf, N0); back(X.SND_Q, Q0); back(X.WSND.play, P0); const B = window.__bufs[window.__bufs.length - 1]; res(B ? { sr: B.sr, x: B.x, info: X.WSND.lastInfo } : { err: 'nothing played' }); }, 1500); }), v);
    if (r.err) { out.plays.push({ name: v.name, err: r.err }); console.log(v.name, r.err); continue; }
    const x = r.x, sr = r.sr; if (!G) { let pk = 0; for (const s of x) pk = Math.max(pk, Math.abs(s)); G = 0.89 / pk; }
    wav(path.join(dir, prefix + '_' + v.name + '.wav'), x, sr, G);
    out.plays.push({ name: v.name, L: v.L || null, N: v.N || null, Q: v.Q || null, valves: r.info && r.info.valves, flow: r.info && r.info.flow, full: r.info && r.info.full ? { runs: r.info.full.runs, of: r.info.full.of } : null });
    console.log('played', v.name); }
  out.gain_dB = +(20 * Math.log10(G)).toFixed(2);
  fs.writeFileSync(path.join(dir, prefix + '.json'), JSON.stringify(out, null, 1)); await b.close(); })();
