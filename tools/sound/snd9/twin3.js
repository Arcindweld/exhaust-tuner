// twin3.js (sound round nine, item 3) - where the 660 twin's top-end power goes. The page's own spec for the 2021-24 preset
// (spec9.js: open headers, the sound path) in Node. Indicated power = net IMEP x displacement x RPM / 120 (no friction).
//   A: steadiness - 40 cycles from cold at 9,000 / 9,500 / 10,000 / 10,400 RPM, VE and IMEP each cycle, against what
//      wsndSpeedRun (the Sound tab's run: converge on VE within 0.3 %, then 7 cycles) reports at the same speed;
//   B: what moves it - wsndSpeedRun at 7,000 / 9,000 / 10,400 RPM for the spec as the page builds it and one change at a
//      time: the cam (the page's fallback 260 deg seat events against a 300 deg sport-bike-like set, ASSUMED for the
//      sensitivity only), the valve lift (0.26 / 0.28 x the valve against 0.30), the burn law held above 6,500 RPM, the
//      intake runner 300 mm (the page's) against 150 mm, the exhaust seat cap 1.10 on the four-valve head.
//   node tools/sound/snd9/twin3.js [A|B] > tools/sound/snd9/results/twin3_<part>.json
const L = require('../irregular/lib.js'), WS = L.WS, fs = require('fs'), path = require('path');
const T = JSON.parse(fs.readFileSync(path.join(__dirname, 'results', 'twin_spec.json'), 'utf8')), part = process.argv[2] || 'A', dx = 0.02;
const Vd = 2 * Math.PI / 4 * 0.081 * 0.081 * 0.06393, kW = (imep, rpm) => +(imep * Vd * rpm / 120 / 1000).toFixed(1);
const mk = f => { const s = JSON.parse(JSON.stringify(T.spec)); if (f) f(s); return WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); };
const out = { part, rows: [] };
if (part === 'A') for (const rpm of [9000, 9500, 10000, 10400]) { const t0 = Date.now(), eng = mk();
  const r = WS.runSpeed(eng, { rpm, cycles: 40, dx, state: null }), h = r.history.map(x => ({ ve: +x.ve.toFixed(3), kW: kW(x.imep, rpm) }));
  const last = h.slice(-10), m = last.reduce((a, x) => a + x.kW, 0) / last.length, sd = Math.sqrt(last.reduce((a, x) => a + (x.kW - m) ** 2, 0) / last.length);
  const w = L.wsndSpeedRun(WS, mk(), rpm, { dx, load: 'wot' }, null).y;
  const row = { rpm, cycles: h, last10: { kW: +m.toFixed(1), sd: +sd.toFixed(1) }, wsnd: { ve: +w.ve.toFixed(3), kW: kW(w.imep, rpm), hist: w.history.map(x => kW(x.imep, rpm)) }, s: (Date.now() - t0) / 1000 };
  out.rows.push(row); console.error(rpm, JSON.stringify(row.last10), JSON.stringify(row.wsnd), row.s + ' s'); }
if (part === 'B') { const V = [['as built', null], ['cam 300 deg (40/70/70/40 seat)', s => { Object.assign(s.e.cam, { ivo: 40, ivc: 70, evo: 70, evc: 40 }); }],
    ['lift 0.30 x valve', s => { s.e.liftIn = 0.30 * s.e.dIn; s.e.liftEx = 0.30 * s.e.dEx; }], ['burn law held above 6,500 RPM', s => { s.e.burn.dur = s.e.burn.dur * Math.pow(6500 / (s.e.burnRef || 4000), s.e.burnN || 0); s.e.burnN = 0; }],
    ['intake runner 150 mm', s => { s.intake.segs[0].L = 0.15; }], ['exhaust seat cap 1.10', s => { s.e.capEx = 1.10; }],
    ['runner 150 mm + cam 300 deg + lift 0.30 (all three assumptions together)', s => { s.intake.segs[0].L = 0.15; Object.assign(s.e.cam, { ivo: 40, ivc: 70, evo: 70, evc: 40 }); s.e.liftIn = 0.30 * s.e.dIn; s.e.liftEx = 0.30 * s.e.dEx; }]];
  for (const [name, f] of V) { const t0 = Date.now(), eng = mk(f); let st = null; const runs = [];
    for (const rpm of [7000, 9000, 10400]) { const y = L.wsndSpeedRun(WS, eng, rpm, { dx, load: 'wot' }, st).y; st = y.state; runs.push({ rpm, ve: +y.ve.toFixed(3), kW: kW(y.imep, rpm), hist: y.history.map(x => kW(x.imep, rpm)) }); }
    out.rows.push({ name, runs, s: (Date.now() - t0) / 1000 }); console.error(name, JSON.stringify(runs.map(r => [r.rpm, r.ve, r.kW])), ((Date.now() - t0) / 1000).toFixed(0) + ' s'); } }
console.log(JSON.stringify(out, null, 1));
