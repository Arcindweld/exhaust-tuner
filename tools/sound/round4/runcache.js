// runcache.js (round 4) - runs the page's wave model once for a listening case and keeps the raw runs (the solver's
// recorded cycles, manifold pressure, IMEP) in a JSON file, so the playback stages can be replayed and measured many times
// without rerunning the solver (two cores here: a 10 mm RS 660 or V8 set takes tens of minutes).
//   node tools/sound/round4/runcache.js OUT.json CASE [--dx 0.01]
//   CASE: rs660 (the RS 660 stock estimate, tools/sound/rs660_stock.js: idle and 5,460 no load, full throttle, fuel cut,
//         part throttle) | outback (the Outback's OpenWAM spec as validation/outback-2004/wave_noload.js builds it: no-load
//         idle and 1,980 hold) | mustang (the 2018-20 Mustang GT after Quick's "Fill in every tab", H-pipe dual: the blip
//         set) | v8muf (the same car, its chambered muffler and a glasspack of a real one's size, the Thrush 24214's 4 in x 23 in body: no-load rev runs)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const [out, kase] = argv, dx = +opt('--dx', 0.01), endK = opt('--end', 'ideal'), limK = opt('--lim', null), wlK = opt('--wl', null);   // --end r5: radiating ends + monotonised central + wall loss (the round-5 sound); --wl 1: the wall loss alone   // --lim vanleer|mc: the slope limiter (opt.limiter)   // --end rad: the radiating open ends (2026-11-23, opt.endRad); ideal: as before
const { spec: rsSpec } = require('../rs660_stock.js'), { mustang } = require('../ablate.js');
// the Outback: validation/outback-2004/model/outback04.py's build_spec('noload') written to a JSON file first:
//   cd validation/outback-2004/model && python3 -c "import json,outback04; s=outback04.build_spec('noload'); s.pop('notes'); json.dump(s,open('SPEC.json','w'))"
function outbackSpec(file) {
  const spec = JSON.parse(fs.readFileSync(file, 'utf8')); delete spec.notes;
  const c = spec.opt.collectors[0];
  for (const t of c.tail || []) { if (t.V_litres) { const L = 13 * 0.0254, d = Math.sqrt(4 * t.V_litres / 1000 / L / Math.PI); c.segs.push({ L, d0: d, d1: d }); } else c.segs.push({ L: t.L_mm / 1000, d0: t.d0_mm / 1000, d1: t.d1_mm / 1000 }); }
  delete c.tail; if (spec.intake) delete spec.intake.reservoir; return spec;
}
module.exports = { outbackSpec };
if (require.main === module) (async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error:', e.message));
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(250); };
  await pg.goto('file://' + path.join(ROOT, 'web', 'index.html') + '#four-stroke'); await pg.waitForTimeout(900);
  if (kase === 'mustang' || kase === 'v8muf' || kase === 'v8gp' || kase === 'mustang5') await mustang(pg, chg);
  const t0 = Date.now();
  const R = await pg.evaluate(([kase, dx, rs, ob, endK, limK, wlK]) => {
    const X = window.__wsnd; X.WSND.dx = dx; X.SND_Q.end = 'ideal'; const EX = Object.assign(endK === 'rad' || endK === 'r5' ? { endRad: 'unflanged' } : {}, limK ? { limiter: limK } : endK === 'r5' ? { limiter: 'mc' } : {}, wlK || endK === 'r5' ? { wallLoss: true } : {}), mk0 = X.WS.makeEngine;
    X.WS = Object.assign({}, X.WS, { makeEngine: (e, i, x, o) => mk0(e, i, x, Object.assign({}, o, EX)) });   // every engine of the case with the options
    const plain = o => { if (o == null) return o; if (ArrayBuffer.isView(o)) return Array.from(o, v => +v.toPrecision(7)); if (Array.isArray(o)) return o.map(plain); if (typeof o === 'object') { const r = {}; for (const k in o) r[k] = plain(o[k]); return r; } return typeof o === 'number' ? +o.toPrecision(7) : o; };
    const raw = (o, rpm, mode, eng) => ({ rec: plain(o.y.rec), rpm, pIn: o.pIn, imep: o.y.imep, Vd: eng.Vd, ve: o.y.ve, mode });
    const seq = (eng, list, j) => { let st = null; const r = []; for (const rpm of list) { const o = X.wsndSpeedRun(X.WS, eng, rpm, Object.assign({ dx }, j), st); st = o.y.state; r.push(raw(o, rpm, j.mode, eng)); } return r; };
    if (kase === 'rs660') { const mk = dead => { const s = JSON.parse(JSON.stringify(rs)); if (dead) s.e.dead = [0, 1]; return X.WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); };
      const e = mk(false), idle = seq(e, [1442, 5460], { load: 'none', mode: 'idle' }), ref = { rpm: 1442, p: idle[0].pIn };
      return { kase, dx, end: endK, lim: limK, runs: idle.concat(seq(e, [2800, 4200, 5500], { load: 'wot', mode: 'wot' }), seq(mk(true), [3500, 5500], { load: 'motor', mode: 'motor', pRef: ref }), seq(e, [2800, 4200, 5500], { load: 'fixed', pFix: X.SND_B.pMid * 101325, mode: 'part' })) }; }
    if (kase === 'outback') { const e = X.WS.makeEngine(ob.e, ob.intake, ob.exhaust, ob.opt); return { kase, dx, phases: ob.opt.phases, runs: seq(e, [735, 1980], { load: 'none', mode: 'idle' }) }; }
    const q = X.simInp(), A = X.wsndAutoSys(q), W = A.W, cp = o => Object.assign(JSON.parse(JSON.stringify(W)), o);
    const variant = (parts, list, j) => { const S = X.wsndSpec(q, parts), s = JSON.parse(JSON.stringify(S.spec)); if (j.dead) s.e.dead = j.dead; return seq(X.WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), list, j); };
    if (kase === 'mustang') { const pl = X.wsndBlipPlan(q), parts = { sys: W, whole: true }, nc = X.wsndSpec(q, parts).spec.opt.phases.length, idle = variant(parts, [pl.idle], { load: 'none', mode: 'idle' });
      return { kase, dx, plan: pl, sys: W, runs: idle.concat(variant(parts, pl.wot, { load: 'wot', mode: 'wot' }), variant(parts, pl.motor, { load: 'motor', mode: 'motor', pRef: { rpm: pl.idle, p: idle[0].pIn }, dead: Array.from({ length: nc }, (_, i) => i) }), variant(parts, pl.wot, { load: 'fixed', pFix: X.SND_B.pMid * 101325, mode: 'part' })) }; }
    if (kase === 'v8muf') { const revR = [X.wsndListenRpms(q)[0], 1500, 2500, 4000], M = W.mufDims, GP = cp({ mufKind: 'packed', mufDims: { D: 101.6, L: 584.2, la: 0, lb: 0, rev: false, w: 101.6, h: 101.6, type: 'glasspack', says: 'Thrush 24214: 4 in round body, 23 in long (JEGS listing)' } });
      const v = [['chambered', cp({})], ['glasspack', GP || cp({ mufKind: 'packed', mufDims: Object.assign({}, M, { type: 'straight' }) })]];
      return { kase, dx, sets: v.map(([k, sys]) => ({ key: k, sys, runs: variant({ sys, whole: true }, revR, { load: 'none', mode: 'idle' }) })) }; }
    if (kase === 'mustang5') { const pl = X.wsndBlipPlan(q), parts = { sys: W, whole: true }, idle = variant(parts, [pl.idle], { load: 'none', mode: 'idle' });   // (round 5) idle and 2,500 full throttle only
      return { kase: 'mustang', dx, end: endK, lim: limK, plan: pl, sys: W, runs: idle.concat(variant(parts, [2500], { load: 'wot', mode: 'wot' })) }; }
    if (kase === 'v8gp') { const GP = cp({ mufKind: 'packed', mufDims: { D: 101.6, L: 584.2, la: 0, lb: 0, rev: false, w: 101.6, h: 101.6, type: 'glasspack', says: 'Thrush 24214: 4 in round body, 23 in long (JEGS listing)' } });   // (round 5) the glasspack at full throttle
      return { kase: 'v8muf', dx, end: endK, lim: limK, sets: [{ key: 'glasspack', sys: GP, runs: variant({ sys: GP, whole: true }, [2500, 4000, 5500], { load: 'wot', mode: 'wot' }) }] }; }
    return { err: 'unknown case' }; }, [kase, dx, rsSpec(false), kase === 'outback' ? outbackSpec(opt('--spec', path.join(path.dirname(out), 'outback_spec.json'))) : null, endK, limK, wlK]);
  fs.writeFileSync(out, JSON.stringify(R)); console.log(kase, 'done in', ((Date.now() - t0) / 1000).toFixed(0), 's', (fs.statSync(out).size / 1e6).toFixed(1), 'MB'); await b.close();
})();
