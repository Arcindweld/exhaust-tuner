// item 4: which part makes order 9 (375 Hz) the strongest at the Mustang's tip, 2,500 RPM full throttle (20 mm grid)
const { chromium } = require('playwright'); const { mustang } = require('../ablate.js');
(async () => { const b = await chromium.launch(); const pg = await b.newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(250); };
  await pg.goto('file://' + require('path').resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#four-stroke'); await pg.waitForTimeout(900); await mustang(pg, chg);
  const which = (process.argv[2] || 'base').split(','), DX = +(process.argv[3] || 0.02);
  for (const k of which) {
    const r = await pg.evaluate(async ([k, DX]) => { const X = window.__wsnd, q = X.simInp(), A = X.wsndAutoSys(q), W = A.W, cp = o => Object.assign(JSON.parse(JSON.stringify(W)), o);
      let parts = { sys: W, whole: true }; const mod = [];
      if (k === 'duals') parts = { sys: cp({ xo: 'none' }), whole: true };
      if (k === 'nomuf') parts = { sys: W, whole: true, muf: false };
      if (k === 'open') parts = { line: false, whole: true };
      if (k === 'nofix') parts = { sys: cp({ fix: 'none' }), whole: true };
      if (k === 'tail2') parts = { sys: cp({ tail: 2 * W.tail }), whole: true };
      if (k === 'hpos2') parts = { sys: cp({ xoC: Object.assign({}, W.xoC, { pos: 2 * W.xoC.pos }) }), whole: true };
      if (k === 'hpos05') parts = { sys: cp({ xoC: Object.assign({}, W.xoC, { pos: 0.5 * W.xoC.pos }) }), whole: true };
      const S = X.wsndSpec(q, parts), sp = S.spec;
      if (k === 'prim115' || k === 'prim085') { const f = k === 'prim115' ? 1.15 : 0.85; sp.exhaust.per_cyl = sp.exhaust.per_cyl.map(ps => ps.map(g => Object.assign({}, g, { L: g.L * f }))); sp.exhaust.segs = sp.exhaust.per_cyl[0]; }
      if (k === 'coll2') sp.opt.collectors.forEach(c => { c.segs[0].L *= 2; });
      const e = X.WS.makeEngine(sp.e, sp.intake, sp.exhaust, sp.opt), o = X.wsndSpeedRun(X.WS, e, 2500, { dx: DX, load: 'wot' }, null), y = o.y;
      const ent = X.wsndEntry({ rec: y.rec, rpm: 2500, pIn: 0, imep: y.imep, Vd: e.Vd, mode: 'wot' }, q, Object.assign({}, S, { whole: true }), k);
      // each tip alone and the two summed (centre listener: equal paths)
      const one = j => { const rec = { angle: y.rec.angle, time: y.rec.time, outs: [y.rec.outs[j]] }; return X.wsndEntry({ rec, rpm: 2500, pIn: 0, imep: y.imep, Vd: e.Vd, mode: 'wot' }, q, Object.assign({}, S, { whole: true }), k).spl24; };
      const tips = y.rec.outs.length > 1 ? [one(0), one(1)] : null;
      const per = sp.exhaust.per_cyl.map(ps => ps.reduce((a, g) => a + g.L, 0));
      return { k, what: S.what.slice(0, 160), exits: ent.exits, strongest: ent.strongest, spl: ent.spl24.map(v => +v.toFixed(1)), tips: tips && tips.map(t => t.map(v => +v.toFixed(1))), primL: per[0], Tgas: Math.round(ent.jet.T.reduce((a, b) => a + b, 0) / ent.jet.T.length), dx: DX }; }, [k, DX]);
    console.log(JSON.stringify(r)); }
  await b.close(); })();
