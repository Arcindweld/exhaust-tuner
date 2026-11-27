// e17.js (round seventeen, item E): one of the owner's two reference engines built in the page and played along a speed trace.
// A preset is chosen as the base (its cam, pipes and silencer ASSUMED: the preset's own, said so in the output), the bore and stroke
// set on the 4-Stroke tab in mm, optional Headers merge (triy: a 4-2-1); the Sound tab's runs made by its own job (wsndJob: no-load
// runs at the trace's speeds, full throttle and fuel cut), then sndTraceRender along TRACE (JSON [[t s, rpm], ...], a stretch T0-T1 s)
// with the listener D m from the tip (1 m: the other simulator's microphone), 20 mm cells unless DX. SYS=open: the headers' own pipes
// only (no line, no silencer: drag pipes), for a system the full-band path can carry (it carries no perforated or packed can). Writes OUT.wav (mono 16-bit,
// the page's own scale, peak at 0.89) and OUT.json (numbers, the build, the runs, no machine path).
//   node tools/sound/r17/e17.js OUT.wav "class|make|preset" BORE_mm STROKE_mm TRACE.json T0 T1 [merge]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), PAGE = path.join(ROOT, 'web', 'index.html');
const [out, pre, bore, stroke, traceF, T0, T1, merge] = process.argv.slice(2), [cls, make, pick] = pre.split('|'), DX = +(process.env.DX || 0.02), D = +(process.env.D || 1.0);
const TR = JSON.parse(fs.readFileSync(traceF, 'utf8')).filter(z => z[0] >= +T0 && z[0] <= +T1);
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error:', e.message));
  await pg.goto('file://' + PAGE + '#quick'); await pg.waitForTimeout(2500);
  const chg = async (id, v, ev) => pg.evaluate(async ([id, v, ev]) => { const e = document.getElementById(id); if (!e) throw new Error('no #' + id); if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.value === v || new RegExp(v).test(o.textContent)); if (!o) throw new Error('no option ' + v); e.value = o.value; } else e.value = v; e.dispatchEvent(new Event(ev || (e.tagName === 'SELECT' ? 'change' : 'input'), { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 700)); }, [id, v, ev || '']);
  await chg('v-mode', 'veh'); await chg('v-class', cls); await chg('v-make', make); await chg('v-pick', pick); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { location.hash = 'four-stroke'; }); await pg.waitForTimeout(800); await pg.click('#u-met').catch(() => {}); await pg.waitForTimeout(500);
  const cyl = await pg.evaluate(() => +document.getElementById('f-cyl').value); const cc = Math.PI / 4 * (+bore / 10) ** 2 * (+stroke / 10) * cyl;
  await chg('f-disp', cc.toFixed(0)); await chg('f-bore', bore); await chg('f-stroke', stroke);
  if (merge) { await pg.evaluate(() => { location.hash = 'headers'; }); await pg.waitForTimeout(800); await chg('h-merge', merge); }
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(1500);
  const rpms = TR.map(z => z[1]), rmin = Math.min(...rpms), rmax = Math.max(...rpms);
  const R = await pg.evaluate(([dx, rmin, rmax, OPEN]) => new Promise((res, rej) => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(); X.WSND.dx = dx;
    const A = X.wsndAutoSys(q), parts = A.W && !OPEN ? { sys: A.W, whole: true, auto: true } : { line: false, whole: true, auto: true }, pl = X.wsndBlipPlan(q), nc = q.cyl;
    const sp = (a, b, k) => Array.from({ length: k }, (_, i) => Math.round((a + (b - a) * i / (k - 1)) / 50) * 50);
    const idle = pl.idle, top = Math.max(rmax, idle + 500), noLoad = [...new Set([idle].concat(sp(Math.max(idle + 400, rmin), top, 4)))].sort((a, b) => a - b);
    const S = X.wsndSpec(q, parts).spec;
    X.wsndJob([{ key: 'idle', label: 'no load', parts, rpms: noLoad, load: 'none', mode: 'idle' }, { key: 'wot', label: 'full throttle', parts, rpms: sp(Math.max(idle + 600, rmin), top, 4), load: 'wot', mode: 'wot' },
      { key: 'motor', label: 'fuel cut', parts, rpms: sp(Math.max(idle + 600, rmin), top, 3), load: 'motor', mode: 'motor', dead: Array.from({ length: nc }, (_, i) => i) }], sets => {
      const runs = [].concat(...sets.map(s => s.runs)); res({ n: runs.length, ok: runs.filter(r => !r.err).length, errs: runs.filter(r => r.err).map(r => r.err).slice(0, 3), cyl: nc, bore: q.bore, stroke: q.stroke, cc: q.cc, idle, rpms: runs.map(r => [r.rpm, r.mode]),
        exh: { prim: S.exhaust && S.exhaust.segs ? S.exhaust.segs.map(s => [+(s.L * 1000).toFixed(0), +(s.d0 * 1000).toFixed(1)]) : null, nets: S.opt && S.opt.collectors ? S.opt.collectors.length : 0, merge: S.opt && S.opt.collectors && S.opt.collectors[0] ? S.opt.collectors[0].cyls : null }, phases: S.opt && S.opt.phases });
      window.__eruns = runs; }, { dx }); setTimeout(() => { if (!X.WSND.busy && !window.__eruns) rej(new Error('the job did not start: ' + ((X.WSND.msg || {}).t || '?'))); }, 5000); }), [DX, rmin, rmax, process.env.SYS === 'open']);
  console.log(JSON.stringify(R));
  const tr = []; const t0 = TR[0][0]; for (let t = t0; t <= TR[TR.length - 1][0]; t += 0.01) { let i = 0; while (i < TR.length - 2 && TR[i + 1][0] < t) i++; const u = Math.max(0, Math.min(1, (t - TR[i][0]) / (TR[i + 1][0] - TR[i][0]))); tr.push(TR[i][1] * (1 - u) + TR[i + 1][1] * u); }
  const W = await pg.evaluate(([tr, d]) => { const X = window.__wsnd, o = X.sndTraceRender(window.__eruns, tr, { tipFt: 1.0, earFt: 1.0 }, d, 0.01); if (!o) return null; const M = X.sndOrderMap(o.x, o.sr, o.info.trk, 0.01);
    return { sr: o.sr, x: Array.from(o.x), info: { fLim: o.info.fLim, full: o.info.full, valves: o.info.valves }, omap: M }; }, [tr, D]);
  if (!W) { console.log('no render'); await b.close(); return; }
  let pk = 0; for (const v of W.x) pk = Math.max(pk, Math.abs(v)); const g = pk > 0 ? 0.89 / pk : 1, n = W.x.length, buf = Buffer.alloc(44 + 2 * n);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + 2 * n, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(W.sr, 24); buf.writeUInt32LE(W.sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(2 * n, 40);
  for (let k = 0; k < n; k++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, W.x[k] * g)) * 32767), 44 + 2 * k);
  fs.writeFileSync(out, buf); fs.writeFileSync(out.replace(/\.wav$/, '.json'), JSON.stringify({ page: 'web/index.html', preset_base: pick, assumed: process.env.SYS === 'open' ? 'cam and header pipes: the base preset\'s own; no line or silencer (open pipes)' : 'cam, pipes and silencer: the base preset\'s own', bore_mm: +bore, stroke_mm: +stroke, merge: merge || null, dx: DX, listener_m: D, trace: { t0: +T0, t1: +T1, points: TR.length }, build: R, info: W.info, gain_dB: 20 * Math.log10(g), omap: W.omap }, null, 1));
  console.log('wrote', path.basename(out), (n / W.sr).toFixed(1) + ' s', JSON.stringify(W.info));
  await b.close(); })();
