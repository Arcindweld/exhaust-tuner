// twin11.js (round eleven, item 5) - the 660 twin's top end, one change at a time on the page's own spec (spec11.js:
// results/twin_spec_r11.json), in Node through the Sound tab's run (wsndSpeedRun, full throttle, dx 0.02 m as rounds nine and
// ten). Indicated power = net IMEP x displacement x RPM / 120 (no friction). Every variant but 'r11' is a SENSITIVITY, not an
// input the page uses:
//   r11        the page as it builds the twin (open 2-into-1 headers and collector, 200 mm intake, fallback cam)
//   sys        the same engine through the whole system the Sound tab plays for Stock quiet (line and volume-rule can)
//   in300      the intake runner of round nine, 300 mm (11.8 in): the 6,000-7,000 RPM loss against tuning
//   lift30     valve lift 0.30 x the valve (the port-flow brief's 4-valve car heads reach 95 % of peak flow at L/D 0.30, C data)
//   cd81       the curtain discharge coefficient 0.81 (the brief's 4-valve car intake median at low lift, C data; page 0.70)
//   prim10400  the primaries tuned to 10,400 RPM (length x 9,500 / 10,400) in place of the page's 9,500
//   VARS=<comma list> node tools/sound/r11/twin11.js [rpms] > tools/sound/r11/results/twin11.json
const L = require('../irregular/lib.js'), WS = L.WS, fs = require('fs'), path = require('path');
const T = JSON.parse(fs.readFileSync(path.join(__dirname, 'results', 'twin_spec_r11.json'), 'utf8'));
const V = {
  r11: s => s, sys: null,
  in300: s => { s.intake.segs[0].L = 0.3; },
  lift30: s => { s.e.liftIn = 0.30 * s.e.dIn; s.e.liftEx = 0.30 * s.e.dEx; },
  cd81: s => { s.e.cd = 0.81; },
  prim10400: s => { const k = 9500 / 10400; s.exhaust.segs.forEach(g => { g.L *= k; }); if (s.exhaust.per_cyl) s.exhaust.per_cyl.forEach(a => a.forEach(g => { g.L *= k; })); },
};
const want = (process.env.VARS || Object.keys(V).join(',')).split(',');
const RPM = (process.argv[2] || '6000,7000,8000,9000,9500,10000,10400,11000').split(',').map(Number), dx = 0.02, out = { rpms: RPM, rows: [] }, Vd = T.q.cc * 1e-6;
const kW = (imep, rpm) => +(imep * Vd * rpm / 120 / 1000).toFixed(1);
for (const name of want) { const s = JSON.parse(JSON.stringify(name === 'sys' ? T.specSys : T.spec)); if (V[name]) V[name](s);
  const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); let st = null; const runs = [], t0 = Date.now();
  for (const rpm of RPM) { const y = L.wsndSpeedRun(WS, eng, rpm, { dx, load: 'wot' }, st).y; st = y.state; runs.push({ rpm, ve: +y.ve.toFixed(3), kW: kW(y.imep, rpm) }); console.error(name, rpm, runs[runs.length - 1].ve, runs[runs.length - 1].kW, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); }
  out.rows.push({ name, runs, s: (Date.now() - t0) / 1000 }); }
// the solver's friction (FMEP 0.5 + 0.012 RPM/60 bar, wsndSpeedRun's no-load target) at the maker's rated points: what the crank
// figure needs indicated if friction were the solver's
out.friction = [[10400, 77.2], [10500, 73.5]].map(([rpm, crank]) => { const f = (0.5 + 0.012 * rpm / 60) * 1e5, fk = f * Vd * rpm / 120 / 1000; return { rpm, crank_kW: crank, fmep_bar: +(f / 1e5).toFixed(2), friction_kW: +fk.toFixed(1), indicated_needed_kW: +(crank + fk).toFixed(1) }; });
console.log(JSON.stringify(out, null, 1));
