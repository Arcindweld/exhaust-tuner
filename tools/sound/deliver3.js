// deliver3.js - the round-three listening files (docs/SOUND_REALISM_ROUND3_2026-11-21.md, section 9): a 2018-20 Mustang GT
// after Quick's "Fill in every tab" (180 in head to tip), the page's own wave model and sound path, 48 kHz 16-bit mono,
// peak-normalised to 0.9 of full scale, reverb off, standing 6 ft behind the car. Every round-three stage at its default.
//   node tools/sound/deliver3.js OUT_DIR STEP [--dx 0.01]
//   STEP: mustang_single | mustang_dual | v8_xo | v8_muf | v8_res
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const { wav16 } = require('./render_page.js'), { mustang } = require('./ablate.js');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const [out, step] = argv, dx = +opt('--dx', 0.01);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error:', e.message));
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(250); };
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', 'web', 'index.html') + '#four-stroke'); await pg.waitForTimeout(900);
  // the single-exit Mustang: Quick with "Pipes: One" (its single layout: both banks into one pipe at a Y)
  if (step === 'mustang_single') { const orig = chg; await mustang(pg, async (id, v) => { if (id === 'q-sys') { await orig(id, v); await orig('q-pipes', '1'); } else await orig(id, v); }); }
  else await mustang(pg, chg);
  const t0 = Date.now();
  const res = await pg.evaluate(async ([step, dx]) => {
    const X = window.__wsnd, q = X.simInp(), A = X.wsndAutoSys(q), W = A.W, cp = o => Object.assign(JSON.parse(JSON.stringify(W)), o); X.WSND.dx = dx;
    const job = (vars, o) => new Promise(r => X.wsndJob(vars, sets => r(sets), o));
    const files = [];
    const nc = X.wsndSpec(q, { sys: W, whole: true }).spec.opt.phases.length, all = Array.from({ length: nc }, (_, i) => i);
    const blipVars = (sys, lab) => { const pl = X.wsndBlipPlan(q); return [{ key: 'idle', label: lab, parts: { sys, whole: true }, rpms: [pl.idle], load: 'none', mode: 'idle' }, { key: 'wot', label: lab, parts: { sys, whole: true }, rpms: pl.wot, load: 'wot', mode: 'wot' }, { key: 'motor', label: lab, parts: { sys, whole: true }, rpms: pl.motor, load: 'motor', mode: 'motor', dead: all }, { key: 'part', label: lab, parts: { sys, whole: true }, rpms: pl.wot, load: 'fixed', pFix: X.SND_B.pMid * 101325, mode: 'part' }]; };
    const revR = [X.wsndListenRpms(q)[0], 1500, 2500, 4000];
    const render = (runs, how, L, P) => X.wsndRender(runs, how, Object.assign({}, X.WSND.play, { rpm: runs[0].rpm, ft: 25 }, P || {}, { listen: Object.assign({}, X.SND_L, L || {}) }));
    const keep = (name, R, s, extra) => files.push(Object.assign({ name, x: Array.from(R.x), info: R.info, what: s.what, notIn: A.notIn }, extra || {}));
    if (step === 'mustang_single' || step === 'mustang_dual') { const s = await job(blipVars(W, 'round three'), { rpms: [X.wsndBlipPlan(q).idle], load: 'none' }), runs = [].concat(...s.map(z => z.runs));
      keep(step === 'mustang_single' ? 'mustang_gt_round3_single.wav' : 'mustang_gt_round3_hpipe.wav', render(runs, 'blip', {}), s[0], { plan: X.wsndBlipPlan(q), runs: runs.map(r => ({ rpm: r.rpm, mode: r.mode, pMap: r.pMap, tq: r.tq, exits: r.exits, strongest: r.strongest })) });
      if (step === 'mustang_dual') keep('v8_idle_r3.wav', render(runs.filter(r => r.mode === 'idle'), 'hold', {}, { seconds: 8 }), s[0]); }
    if (step === 'v8_xo') { const xo = W.xoC, pos = xo.pos, v = [['v8_true_duals_r3.wav', cp({ xo: 'none' })], ['v8_h_pipe_r3.wav', cp({ xo: 'cmp', xoC: { type: 'h', pos, dc: xo.dc, tube: xo.tube, name: 'H-pipe' } })], ['v8_x_pipe_r3.wav', cp({ xo: 'cmp', xoC: { type: 'x', pos, dc: xo.dc, tube: xo.tube, name: 'X-pipe' } })]];
      const s = await job(v.map(([k, sys]) => ({ key: k, label: k, parts: { sys, whole: true } })), { rpms: revR, load: 'none' });
      s.forEach((z, i) => keep(v[i][0], render(z.runs, 'rev', {}), z, { spl: z.runs.map(r => ({ rpm: r.rpm, strongest: r.strongest, spl24: r.spl24 && r.spl24.map(x => +x.toFixed(1)) })) })); }
    if (step === 'v8_muf') { const M = W.mufDims, v = [['v8_chambered_r3.wav', cp({})], ['v8_straight_through_r3.wav', cp({ mufKind: 'packed', mufDims: Object.assign({}, M, { type: 'straight' }) })]];
      const s = await job(v.map(([k, sys]) => ({ key: k, label: k, parts: { sys, whole: true } })), { rpms: revR, load: 'none' });
      s.forEach((z, i) => keep(v[i][0], render(z.runs, 'rev', {}), z, { packAt: z.runs.map(r => r.packAt), spl: z.runs.map(r => ({ rpm: r.rpm, spl24: r.spl24 && r.spl24.map(x => +x.toFixed(1)) })) })); }
    if (step === 'v8_res') { const fx = W.fix !== 'none' ? W : { fix: 'helm', hV: 2, hL: 80, hd: 38, tres: 43.333 }, base = { fix: 'helm', hV: fx.hV, hL: fx.hL, hd: fx.hd, tres: fx.tres };
      const v = [['v8_resonator_3ft.wav', cp(Object.assign({}, base, { x: 914 }))], ['v8_resonator_6ft.wav', cp(Object.assign({}, base, { x: Math.min(1829, +W.L - 40) }))]];
      const s = await job(v.map(([k, sys]) => ({ key: k, label: k, parts: { sys, whole: true } })), { rpms: revR, load: 'none' });
      s.forEach((z, i) => keep(v[i][0], render(z.runs, 'rev', {}), z, { res: { x: v[i][1].x, V: base.hV, neck: [base.hd, base.hL], tres: base.tres }, spl: z.runs.map(r => ({ rpm: r.rpm, spl24: r.spl24 && r.spl24.map(x => +x.toFixed(1)) })) })); }
    return { files }; }, [step, dx]);
  for (const f of res.files) { fs.writeFileSync(path.join(out, f.name), wav16(f.x, 48000)); delete f.x; if (f.info && f.info.blip && f.info.blip.track) f.info.blip.track = f.info.blip.track.filter((_, i) => i % 2 === 0); }
  fs.writeFileSync(path.join(out, step + '.json'), JSON.stringify(res, null, 1)); console.log(step, 'done in', ((Date.now() - t0) / 1000).toFixed(0), 's'); await b.close();
})();
