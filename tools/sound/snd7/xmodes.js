// xmodes.js (sound round seven, item 1) - the default cross-plane V8 (4-Stroke tab default engine, Headers tab unequal
// lengths: every cylinder, two banks, the 4-Stroke tab's line on each bank to its own tip) with no crossover, the
// Crossover tab's H and its X, each junction law (SND_Q.xmodel point / win / mom), at idle (800 RPM, manifold 30 kPa
// absolute fixed: the target block's idle default), cruise (2,000 RPM, 50.7 kPa fixed: TGT_PCRUISE) and full throttle
// (4,000 RPM). Each tip's own orders (W.exitOrd, 1 m): the loudest half order (0.5-3.5) re the firing order 4, and its level
// re the same tip with no crossover (the "one bank" level).
//   node tools/sound/snd7/xmodes.js [cases] [models]     e.g.  none,h,x  point,win,mom
const { chromium } = require('playwright'), path = require('path');
const CASES = (process.argv[2] || 'none,h,x').split(','), MODELS = (process.argv[3] || 'point,win,mom').split(',');
const LOADS = [{ k: 'idle', rpm: 800, load: 'fixed', pFix: 0.3 * 101325 }, { k: 'cruise', rpm: 2000, load: 'fixed', pFix: 0.5 * 101325 }, { k: 'wot', rpm: 4000, load: 'wot' }];
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#four-stroke'); await pg.waitForTimeout(1200); await pg.click('#u-met');
  await pg.evaluate(() => { location.hash = 'headers'; }); await pg.waitForTimeout(400); await pg.selectOption('#h-lenmode', 'unequal'); await pg.waitForTimeout(400);
  await pg.evaluate(() => { location.hash = 'four-stroke'; }); await pg.waitForTimeout(400);
  await pg.selectOption('select.wamline[data-k="on"]', '1'); await pg.waitForTimeout(200);
  const out = [];
  for (const cs of CASES) {
    if (cs !== 'none') { await pg.evaluate(() => { location.hash = 'headers'; }); await pg.waitForTimeout(300); await pg.click('#tab-cross'); await pg.waitForTimeout(300); await pg.selectOption('#x-type', cs); await pg.waitForTimeout(300); await pg.evaluate(() => { location.hash = 'four-stroke'; }); await pg.waitForTimeout(300); }
    await pg.selectOption('select.wamline[data-k="xo"]', cs === 'none' ? 'none' : 'tab'); await pg.waitForTimeout(200);
    await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(400);
    for (const md of (cs === 'none' ? ['point'] : MODELS)) { if (cs === 'h' && md === 'win') continue; const t0 = Date.now();
      const R = await pg.evaluate(([LOADS, md]) => new Promise(res => { const X = window.__wsnd; X.SND_Q.xmodel = md; X.WSND.sets = [];
        const vs = LOADS.map(L => ({ key: L.k, label: L.k, parts: { whole: true }, rpms: [L.rpm], load: L.load, pFix: L.pFix || null }));
        X.wsndJob(vs, sets => res(sets.map(s => { const r = s.runs[0]; return { k: s.key, rpm: r.rpm, err: r.err || null, what: s.what, exits: r.exits, E: r.exitOrd ? r.exitOrd.map(E => E.map(([a, c]) => 20 * Math.log10(Math.max(1e-12, Math.hypot(a, c) / 20e-6)))) : null }; })), { rpms: [800], load: 'wot' }); }), [LOADS, md]);
      R.forEach(r => { const half = L => Math.max(...[0.5, 1.5, 2.5, 3.5].map(k => L[2 * k - 1]));
        out.push({ case: cs, model: md, load: r.k, rpm: r.rpm, err: r.err, exits: r.exits, what: r.what, tips: r.E ? r.E.map(L => ({ o4: +L[7].toFixed(1), half: +half(L).toFixed(1), half_re4: +(half(L) - L[7]).toFixed(1), o15: +L[2].toFixed(1), o25: +L[4].toFixed(1) })) : null }); });
      console.error(cs, md, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); } }
  // re one bank (the no-crossover tip at the same load)
  out.forEach(o => { const n = out.find(q => q.case === 'none' && q.load === o.load); if (n && n.tips && o.tips) o.tips.forEach((t, i) => { t.half_re_oneBank = +(t.half - n.tips[i].half).toFixed(1); t.o15_re_oneBank = +(t.o15 - n.tips[i].o15).toFixed(1); }); });
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
