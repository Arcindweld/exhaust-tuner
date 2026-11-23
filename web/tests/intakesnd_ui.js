// The intake mouth as a second playback source (2026-11-24, docs/SOUND_ROUND6_2026-11-24.md item 1).   node tests/intakesnd_ui.js   (from web/)
// About 1-3 minutes on a shared 2-core machine (two 20 mm runs of the default build, one with a part-open throttle).
//   1. the solver records every runner's mouth (rec.mouths), read only (the history and tip recording were checked
//      bit-identical against the base commit by hand, and irregular_ui check 1 does it on every run); on a converged full-throttle
//      run the tips' mean outflow is the mouths' mean inflow plus the fuel: out / in 1.00-1.12 (fuel-air 0 to 1 / 8.5)
//   2. the throttle law: open (no throttle) passes 1; part open and not choked: transparent (Harrison 2004, measured above
//      about 5 degrees); choked (manifold under 0.528 atm) passes 0
//   3. full throttle: the intake is heard and separable: "exhaust only" is the exhaust render exactly, "intake only" is not
//      silent, "both" is their sum sample by sample; +6 dB on the intake level is +6.0 dB on the intake alone
//   4. a choked no-load run: the intake twin is silent and says why
//   5. the geometry: behind the car the mouth is ahead + behind away, facing forward gives the rear directivity -11.5 dB,
//      the roadside listener a side value; shielding adds; the airbox anchor (-12 dB above, 0 below) and the Intake tab's
//      airbox Helmholtz form against the validation table (validation/intake-sound/intake_sound_cases.json box_helmholtz_table, 1 Hz)
//   6. the Sound tab shows the controls and a caption that says what is modelled and what is assumed; no page error
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext()).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); const fails = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
  await pg.goto('file://' + process.cwd() + '/index.html#four-stroke'); await pg.waitForTimeout(900);
  const cases = JSON.parse(fs.readFileSync(path.join(process.cwd(), '..', 'validation', 'intake-sound', 'intake_sound_cases.json'), 'utf8')).cases;
  const box = cases.find(c => c.id === 'box_helmholtz_table');
  const R = await pg.evaluate((box) => {
    const X = window.__wsnd; X.WSND.dx = 0.02; X.SND_IN.pos = 'bay'; X.SND_IN.play = 'both'; X.SND_IN.lvIn = 0; X.SND_IN.lvEx = 0; X.SND_IN.shield = 0;
    const q = X.simInp(), S = X.wsndSpec(q, { line: false }), mk = () => X.WS.makeEngine(S.spec.e, S.spec.intake, S.spec.exhaust, S.spec.opt), o = {};
    // 1
    const e1 = mk(), a1 = X.WS.runSpeed(e1, { rpm: 3000, cycles: 5, dx: 0.02 }), e2 = mk(), a2 = X.WS.runSpeed(e2, { rpm: 3000, cycles: 5, dx: 0.02, record: true, recordCycles: 2 });
    o.same = JSON.stringify(a2.history) === JSON.stringify(X.WS.runSpeed(mk(), { rpm: 3000, cycles: 5, dx: 0.02, record: true, recordCycles: 2 }).history); o.nMouth = a2.rec.mouths.length; o.nCyl = S.spec.opt && S.spec.opt.phases ? S.spec.opt.phases.length : 1;
    const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
    
    // 2
    const w0 = { pMap: null, vd: 2.5e-3 }, t0 = X.sndInThrottle(w0, 0.05).f(200), tc = X.sndInThrottle({ pMap: 0.4 * 101325, vd: 2.5e-3 }, 0.05);
    const t8 = X.sndInThrottle({ pMap: 0.8 * 101325, vd: 2.5e-3 }, 0.05), t5 = X.sndInThrottle({ pMap: 0.52 * 101325, vd: 2.5e-3 }, 0.05);
    o.thr = { open: t0, choked: tc.f(200), chokedWhy: tc.what, part: t8.f(500), partWhy: t8.what, edge: t5.f(500) };
    // 3 full throttle
    const rms = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length), db = a => 20 * Math.log10(rms(a));
    const run = (load, rpm) => { const e = mk(), y = X.wsndSpeedRun(X.WS, e, rpm, { dx: 0.02, load }, null); if (load === 'wot') { const t = y.y.rec.time, tw = v => { let s = 0, T = 0; for (let i = 1; i < t.length; i++) { const d = t[i] - t[i - 1]; if (d > 0) { s += v[i] * d; T += d; } } return s / T; };   // (the solver's steps are not even in time)
      o.mIn = -y.y.rec.mouths.reduce((s, m) => s + tw(m.mdot), 0); o.mOut = y.y.rec.outs.reduce((s, m) => s + tw(m.mdot), 0); } return X.wsndEntry({ rec: y.y.rec, rpm, pIn: y.pIn, imep: y.y.imep, Vd: e.Vd, ve: y.y.ve, mode: load === 'wot' ? 'wot' : null }, q, S, 't'); };
    const W = run('wot', 3500); window.__tW = W; const P = Object.assign({}, X.WSND.play, { rpm: 3500, seconds: 1.5 });
    const ex1 = X.wsndRender1([W], 'hold', P).x; X.SND_IN.play = 'ex'; const ex = X.wsndRender([W], 'hold', P).x;
    X.SND_IN.play = 'in'; const RI = X.wsndRender([W], 'hold', P), inn = RI.x; X.SND_IN.play = 'both'; const RB = X.wsndRender([W], 'hold', P), both = RB.x;
    X.SND_IN.play = 'in'; X.SND_IN.lvIn = 6; const in6 = X.wsndRender([W], 'hold', P).x; X.SND_IN.lvIn = 0; X.SND_IN.play = 'both';
    let dEx = 0, dSum = 0; for (let i = 0; i < ex.length; i++) { dEx = Math.max(dEx, Math.abs(ex[i] - ex1[i])); dSum = Math.max(dSum, Math.abs(both[i] - ex[i] - inn[i])); }
    o.wot = { dEx, dSum, pk: Math.max(...ex.map(Math.abs)), dbEx: db(ex), dbIn: db(inn), dbIn6: db(in6), info: RB.info.intake, inSpl: W.intake.spl1, exSpl: W.spl1, thr: W.intake.throttle };
    // 4 no load (closed throttle at speed)
    const N = run('none', 3000); X.SND_IN.play = 'in'; const RN = X.wsndRender([N], 'hold', Object.assign({}, P, { rpm: 3000 })); X.SND_IN.play = 'both';
    o.noload = { pIn: N.pMap, thr: N.intake.throttle, choked: N.intake.choked, pk: Math.max(...RN.x.map(Math.abs)) };
    // 5 geometry
    const L = Object.assign({}, X.SND_L, { path: true, pos: 'behind', behindFt: 6 }), g1 = X.sndInGeo({ ft: 25 }, L);
    X.SND_IN.shield = 5; const g2 = X.sndInGeo({ ft: 25 }, L); X.SND_IN.shield = 0;
    const g3 = X.sndInGeo({ ft: 25 }, Object.assign({}, L, { pos: 'road' })); X.SND_IN.pos = 'fender'; const g4 = X.sndInGeo({ ft: 25 }, Object.assign({}, L, { pos: 'road' })); X.SND_IN.pos = 'seat'; const g5 = X.sndInGeo({ ft: 25 }, L); X.SND_IN.pos = 'bay';
    o.geo = { g1, g2, g3, g4, g5, boxBelow: X.sndInBoxG(80, 100), boxAbove: 20 * Math.log10(X.sndInBoxG(200, 100)), boxNear: 20 * Math.log10(X.sndInBoxG(105, 100)) };
    const END = 0.6133;   // the page's END_CORR (Levine and Schwinger), the box form of calcIntake and sndInBoxF
    o.box = box.rows.map(r => { const As = Math.PI * (r.snorkel_d_mm / 2000) ** 2, Le = r.snorkel_L_mm / 1000 + END * r.snorkel_d_mm / 2000 + 0.85 * r.snorkel_d_mm / 2000; return { want: r.f_Hz, got: 343 / (2 * Math.PI) * Math.sqrt(As / (r.V_L / 1000 * Le)) }; });
    return o; }, box);
  ok(R.same, '1. a recorded run repeats bit for bit');
  ok(R.nMouth === R.nCyl, '1. every runner\'s mouth recorded (' + R.nMouth + ' of ' + R.nCyl + ')');
  ok(R.mOut / R.mIn >= 1 && R.mOut / R.mIn <= 1.12, '1. full throttle 3,500: mean flow in at the mouths ' + R.mIn.toFixed(4) + ' kg/s, out at the tips ' + R.mOut.toFixed(4) + ' (out / in ' + (R.mOut / R.mIn).toFixed(3) + ', 1.00-1.12)');
  ok(R.thr.open[0] === 1 && R.thr.open[1] === 0, '2. no throttle: passes 1');
  ok(R.thr.choked[0] === 0 && /choked/.test(R.thr.chokedWhy), '2. choked at 0.4 atm: passes 0 (' + R.thr.chokedWhy + ')');
  ok(R.thr.part[0] === 1 && R.thr.part[1] === 0 && /transparent/.test(R.thr.partWhy), '2. part open at 0.8 atm: transparent (' + R.thr.partWhy + ')');
  ok(R.thr.edge[0] === 0, '2. at 0.52 atm (just under the critical 0.528): choked, passes 0');
  const w = R.wot; console.log('   full throttle 3,500: intake orders at 1 m ' + w.inSpl.map(v => v.toFixed(0)).join(' ') + ' dB; tip ' + w.exSpl.map(v => v.toFixed(0)).join(' ') + ' dB');
  ok(w.dEx === 0, '3. "exhaust only" is the exhaust render exactly (largest difference ' + w.dEx + ')');
  ok(w.info.heard && Number.isFinite(w.dbIn) && w.dbIn > w.dbEx - 60, '3. "intake only" plays the intake (' + (w.dbIn - w.dbEx).toFixed(1) + ' dB against the exhaust, ' + w.info.where + ', ' + w.info.dM + ' m)');
  ok(w.dSum < 1e-6 * Math.max(1e-9, w.pk), '3. "both" is exhaust + intake sample by sample (largest difference ' + w.dSum.toExponential(2) + ')');
  ok(Math.abs(w.dbIn6 - w.dbIn - 6) < 0.01, '3. +6 dB intake level: +' + (w.dbIn6 - w.dbIn).toFixed(3) + ' dB on the intake alone');
  ok(/open/.test(w.thr), '3. full throttle: the plate is transparent (' + w.thr + ')');
  ok(R.noload.choked && R.noload.pk < 1e-9, '4. no load at ' + (R.noload.pIn / 1000).toFixed(1) + ' kPa: the intake is silent (' + R.noload.thr + ')');
  const G = R.geo; ok(Math.abs(G.g1.d - (6 * 0.3048 + 3.6)) < 1e-9 && G.g1.face === 'rear' && G.g1.dB === -11.5, '5. engine bay, behind the car: ' + G.g1.d.toFixed(2) + ' m, rear, ' + G.g1.dB + ' dB');
  ok(G.g2.dB === -16.5, '5. 5 dB shielding adds (' + G.g2.dB + ' dB)');
  ok(G.g3.face === 'side' && G.g3.dB === -8 && G.g4.face === 'front' && G.g4.dB === 0, '5. at the roadside: a forward mouth from the side ' + G.g3.dB + ' dB; a fender mouth facing you ' + G.g4.dB + ' dB');
  ok(Math.abs(G.g5.d - (6 * 0.3048 + 0.9)) < 1e-9, '5. a bike\'s airbox: ' + G.g5.d.toFixed(2) + ' m');
  ok(G.boxBelow === 1 && Math.abs(G.boxAbove + 12) < 1e-9 && Math.abs(G.boxNear) < 1e-9, '5. airbox anchor: 0 dB below and near f_H, -12 dB above (' + G.boxAbove + ')');
  ok(R.box.every(r => Math.abs(r.got - r.want) < 1), '5. airbox Helmholtz form against the validation table within 1 Hz (' + R.box.map(r => r.got.toFixed(1) + '/' + r.want).join(', ') + ')');
  await pg.evaluate(() => { const X = window.__wsnd; X.SND_IN.pos = 'auto'; X.WSND.sets = [{ key: 't', label: 'Test', what: '', runs: [window.__tW], notes: [] }]; X.WSND.A = 0; location.hash = 'sound'; }); await pg.waitForTimeout(900);
  const ui = await pg.evaluate(() => ({ sel: !!document.getElementById('wsnd-inpos'), play: !!document.getElementById('wsnd-inplay'), cap: (document.getElementById('wsnd-in-cap') || {}).textContent || '' }));
  ok(ui.sel && ui.play && /modelled/.test(ui.cap) && /assumed/.test(ui.cap) && /ft \(/.test(ui.cap) && / m\)/.test(ui.cap), '6. the Sound tab has the intake controls and a caption with what is modelled and what is assumed, both units');
  await pg.selectOption('#wsnd-inpos', 'seat'); await pg.waitForTimeout(400);
  const cap2 = await pg.evaluate(() => (document.getElementById('wsnd-in-cap') || {}).textContent || '');
  ok(/0\.90 m/.test(cap2), '6. choosing the bike airbox changes the stated geometry');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join('; ') : ''));
  console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(fails.length ? 1 : 0);
})();
