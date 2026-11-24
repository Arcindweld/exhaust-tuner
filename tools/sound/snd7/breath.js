// breath.js (sound round seven, item 3) - before / after the engine-breathing changes (HEAD_LAW: the two-valve exhaust
// seat cap 0.85 -> 1.10, the burn's duration ~ RPM^0.2): power and order levels at full throttle, through the sound's
// wave model (wsndJob for the V8s, all cylinders: Headers tab unequal lengths; the RS 660 estimate of
// tools/sound/rs660_stock.js, a four-valve twin, so only the burn law moves it). "before" sets HEAD_LAW to the old law.
//   node tools/sound/snd7/breath.js [v8,ls3,rs660] [before,after]
const { chromium } = require('playwright'), path = require('path'), { spec: rsSpec } = require('../rs660_stock.js');
const WANT = (process.argv[2] || 'v8,ls3,rs660').split(','), MODES = (process.argv[3] || 'before,after').split(',');
const LAW = { before: { capEx2v: 0.85, burnN: 0 }, after: { capEx2v: 1.10, burnN: 0.2 }, m10: { capEx2v: 0.99, burnN: 0.2 }, p10: { capEx2v: 1.21, burnN: 0.2 } };   // m10 / p10: the exhaust's effective area -10 / +10 % at full lift (the sensitivity note)
(async () => {
  const b = await chromium.launch(), out = [];
  const open = async h => { const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message)); await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', process.env.PAGE || 'index.html') + '#' + h); await pg.waitForTimeout(1200); return pg; };
  const chg = async (pg, id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(250); };
  const go = async (pg, h) => { await pg.evaluate(h => { location.hash = h; }, h); await pg.waitForTimeout(400); };
  const job = (pg, rpms, law) => pg.evaluate(([rpms, law]) => new Promise(res => { const X = window.__wsnd; Object.assign(X.HEAD_LAW, law); X.WSND.sets = [];
    X.wsndJob([{ key: 'w', label: 'w', parts: { whole: true }, mode: 'wot' }], sets => res(sets[0].runs.map(r => { const L = k => r.spl24[2 * k - 1], sub = [0.5, 1, 1.5, 2, 2.5, 3, 3.5];
      return { rpm: r.rpm, err: r.err || null, kW: +(r.tq * r.rpm * Math.PI / 30 / 1000).toFixed(1), hp: +(r.tq * r.rpm * Math.PI / 30 / 745.7).toFixed(1), ve: +(r.ve || 0).toFixed(3), o4: +L(4).toFixed(1), sub: +Math.max(...sub.map(L)).toFixed(1), D: +(L(4) - Math.max(...sub.map(L))).toFixed(1), o8: +L(8).toFixed(1) }; })), { rpms, load: 'wot' }); }), [rpms, law]);
  for (const k of WANT) for (const m of MODES) { const t0 = Date.now(); let R;
    if (k === 'v8') { const pg = await open('four-stroke'); await pg.click('#u-met'); await go(pg, 'headers'); await pg.selectOption('#h-lenmode', 'unequal'); await pg.waitForTimeout(400); await go(pg, 'sound');
      R = await job(pg, [2500, 4000, 5500], LAW[m]); await pg.close(); }
    else if (k === 'ls3lib') { const pg = await open('four-stroke'); await pg.click('#u-met'); await chg(pg, 'f-camlib', 'ls3'); await pg.waitForTimeout(300); await go(pg, 'headers'); await pg.selectOption('#h-lenmode', 'unequal'); await pg.waitForTimeout(400); await go(pg, 'sound');
      R = await job(pg, [3000, 4500, 6000], LAW[m]); R.cam = await pg.evaluate(() => window.__sim.simSpec(window.__sim.inp()).e.cam); await pg.close(); }
    else if (k === 'ls3') { const pg = await open('quick'); await pg.click('#u-met'); await go(pg, 'quick'); await chg(pg, 'v-mode', 'veh'); await chg(pg, 'v-class', 'car'); await chg(pg, 'v-make', 'Chevrolet');
      const v = await pg.evaluate(() => { const o = [...document.getElementById('v-pick').options].find(o => /Corvette C6 \(LS3\)/.test(o.text)); return o ? o.value : null; });
      await chg(pg, 'v-pick', v); await chg(pg, 'q-sys', '170'); await pg.click('button[data-qapply]'); await pg.waitForTimeout(900); await go(pg, 'headers'); await chg(pg, 'h-grp', 'bank'); await go(pg, 'sound');
      R = await job(pg, [3000, 4500, 6000], LAW[m]); await pg.close(); }
    else { const pg = await open('sound'), s = rsSpec(false); if (LAW[m].burnN > 0) Object.assign(s.e, { burnN: LAW[m].burnN, burnRef: 4000 });
      R = await pg.evaluate(s => { const X = window.__wsnd, q = X.simInp(), eng = X.WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), S = { nIn: 2, whole: true, pack: null, spec: { opt: { phases: [0, 270] } }, flow: [] }; let st = null; const o = [];
        for (const rpm of [4000, 7000, 10000]) { const r = X.wsndSpeedRun(X.WS, eng, rpm, { dx: 0.02, load: 'wot' }, st); st = r.y.state; const E = X.wsndEntry({ rec: r.y.rec, rpm, pIn: r.pIn, imep: r.y.imep, Vd: eng.Vd, ve: r.y.ve, mode: 'wot' }, { cyl: 2 }, S, 'b'), L = k => E.spl24[2 * k - 1], sub = [0.5, 1, 1.5];
          o.push({ rpm, kW: +(E.tq * rpm * Math.PI / 30 / 1000).toFixed(1), hp: +(E.tq * rpm * Math.PI / 30 / 745.7).toFixed(1), ve: +r.y.ve.toFixed(3), o1: +L(1).toFixed(1), o2: +L(2).toFixed(1), o3: +L(3).toFixed(1) }); }
        return o; }, s); await pg.close(); }
    out.push({ engine: k, mode: m, runs: R }); console.error(k, m, ((Date.now() - t0) / 1000).toFixed(0) + ' s', JSON.stringify(R), R.cam ? JSON.stringify(R.cam) : ''); }
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
