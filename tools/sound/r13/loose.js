// loose.js (round thirteen, item 1, the loose end): round twelve's grid study (tools/sound/r12/grid12.js, base 'wam') read the
// stock-like V8 system 82.34 dB(A) on 20 mm cells; legalnoise_ui reads the same specification 79.9 through wsndJob. Both routes
// on one page: the spec each builds (compared key by key), then each run, the raw hold level (legalSpl / legalLevel).
//   [HASH=#quick] [LEGALFIRST=1] [D=201.3 (the case's shell, mm; default the test's sqrt(4 w h / pi) = 201.27)] node tools/sound/r13/loose.js > tools/sound/r13/results/loose.json
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html') + (process.env.HASH || '')); await pg.waitForTimeout(1500);
  const out = { legalFirst: !!process.env.LEGALFIRST };
  if (process.env.LEGALFIRST) { await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(800);
    await pg.evaluate(() => window.__legal.run()); await pg.waitForFunction(() => !window.__legal.LEGAL.busy, null, { timeout: 600000 }); await pg.waitForTimeout(500); }
  const IN = 25.4, w = 9 * IN, h = 7 * IN, SYS = { on: true, d: 63.5, muf: 1, mufKind: 'chamber', mufDims: { D: process.env.D ? +process.env.D : Math.sqrt(4 * w * h / Math.PI), L: 30 * IN, la: 0, lb: 0, rev: true, w, h, type: 'turbo' }, cat2: true, res: { D: 4 * IN, L: 14 * IN, por: 0.2, dh: 3, tw: 1.2, rho: 100 }, fix: 'none' };
  // the two specs
  out.specs = await pg.evaluate(SYS => { const X = window.__wsnd; X.simInpRefresh(); X.SND_Q.cat = 'auto'; X.SND_Q.valve = 'none';
    const q1 = X.simInp(), W0 = Object.assign(JSON.parse(JSON.stringify(X.state().WAM_UI.line)), JSON.parse(JSON.stringify(SYS))), g = X.wsndSpec(q1, { sys: W0, whole: true });
    const sysT = Object.assign({}, X.state().WAM_UI.line, SYS), q2 = X.state().SIM ? X.state().SIM.inp : null, t = X.wsndSpec(q2 || q1, { sys: sysT, whole: true });
    const flat = (o, p, acc) => { if (o && typeof o === 'object') { for (const k of Object.keys(o)) flat(o[k], p + '.' + k, acc); } else acc[p] = o; return acc; };
    const A = flat(g.spec, '', {}), B = flat(t.spec, '', {}), diff = []; new Set(Object.keys(A).concat(Object.keys(B))).forEach(k => { if (A[k] !== B[k]) diff.push([k, A[k], B[k]]); });
    return { sameQ: JSON.stringify(q1) === JSON.stringify(q2), q2null: !q2, nDiff: diff.length, diff: diff.slice(0, 60), whatG: g.what, whatT: t.what }; }, SYS);
  console.error(JSON.stringify(out.specs).slice(0, 3000));
  // route 1: grid12's way (wsndSpec + wsndSpeedRun + wsndEntry in the page)
  out.grid = await pg.evaluate(SYS => { const X = window.__wsnd, Lg = window.__legal, WS = window.__sim.WS; X.simInpRefresh(); X.SND_Q.cat = 'auto'; X.SND_Q.valve = 'none'; const q = X.simInp(), C = Lg.ctx();
    const W0 = Object.assign(JSON.parse(JSON.stringify(X.state().WAM_UI.line)), JSON.parse(JSON.stringify(SYS))), sp = X.wsndSpec(q, { sys: W0, whole: true }), s = sp.spec;
    const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), o = X.wsndSpeedRun(WS, eng, C.T.rpm, { load: 'none', dx: 0.02 }, null), y = o.y;
    const W = X.wsndEntry({ rpm: C.T.rpm, rec: y.rec, ve: y.ve, imep: y.imep, Vd: eng.Vd, pIn: o.pIn, mode: null }, q, sp, 'diag');
    return { rpm: C.T.rpm, h: C.h, la: Lg.level(Lg.spl(W), C.T.rpm, C.h).la, pIn: o.pIn, imep: y.imep, ve: y.ve, packAt: W.packAt || null, pack: sp.pack || null }; }, SYS);
  console.error('grid route', JSON.stringify(out.grid));
  // route 2: the test's way (wsndJob)
  out.test = await pg.evaluate(SYS => new Promise(res => { const X = window.__wsnd, Lg = window.__legal; X.simInpRefresh(); const sys = Object.assign({}, X.state().WAM_UI.line, SYS);
    const C = Lg.ctx(); X.WSND.sets = []; X.SND_Q.cat = 'auto'; X.SND_Q.valve = 'none';
    X.wsndJob([{ key: 's', label: 's', parts: { sys, whole: true } }], sets => { const r = sets[0].runs[0]; res(r && !r.err ? { la: Lg.level(Lg.spl(r), r.rpm, C.h).la, rpm: r.rpm, h: C.h, dx: r.dx, pMap: r.pMap, packAt: r.packAt || null } : { err: r ? r.err : 'no run' }); }, { rpms: [C.T.rpm], load: 'none' }); }), SYS);
  console.error('test route', JSON.stringify(out.test));
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
