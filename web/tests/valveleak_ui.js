// Sound round nine, item 2 (docs/SOUND_ROUND9_2026-11-24.md): the closed bypass valve's leak. Round seven's closed valve
// was a jet loss only (K 1/2 rho u|u|), which is zero for a small wave with no gas through it, whatever the leak: a nearly
// sealed flap passed sound like an open pipe. The leak's mass (valveOf leff, the gap's slug on the leak's area, in
// junctionV with the step's dt) gives it the impedance it needs. Node only (the page's solver), about 1-2 min.
//   1. in line, no flow, a 50 Pa pulse: with the mass, a leak of 0.01 % passes under 5 % of the pulse's energy and a 10 %
//      leak more than 0.01 %; without the mass (leff 0, round seven's form) a 10 % leak passes the pulse as a plain joint;
//   2. steady flow through a closed valve: the same pressure drop with and without the mass (it adds nothing in steady flow);
//   3. the bypass round a chamber (tools/sound/snd9/vleak.js's case, the solver's two-station test): as the leak goes to
//      zero the closed bypass approaches the perfect seal, the bypass as two closed dead legs (mean difference over 50 to
//      1,000 Hz under 1 dB at 0.01 %), and at 10 % without the mass it is the open bypass to 0.1 dB (round seven's form).
//   node tests/valveleak_ui.js   (from web/)
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || path.join(__dirname, '..', 'index.html'), html = fs.readFileSync(PAGE, 'utf8');   // PAGE: another page (the before check); part 3 always reads this tree's page (tl.js)
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
const W = new Function(html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();')) + '\nreturn wsFactory();')();
const G = W.GAM, R = W.RG, PATM = W.PATM, t0 = Date.now();
{ const T0 = 300, d = 0.05, A = Math.PI * d * d / 4, rho0 = PATM / (R * T0), c0 = Math.sqrt(G * PATM / rho0), dx = 0.01;
  const go = v => { const a = W.makePipe({ L: 3, dx, area: () => A, T0, Tw: T0 }), b = W.makePipe({ L: 3, dx, area: () => A, T0, Tw: T0 }); if (v) b.valve = W.valveOf(v);
    a.left = W.wallEnd(-1); a.right = () => {}; b.left = () => {}; b.right = W.wallEnd(+1);
    for (let i = 0; i < a.n; i++) { const X = (i + 0.5) * dx, pp = 50 * Math.exp(-0.5 * ((X - 1) / (3 * dx)) ** 2), p = PATM + pp, r = rho0 * Math.pow(p / PATM, 1 / G), u = pp / (rho0 * c0); a.q1[i] = r * A; a.q2[i] = r * u * A; a.q3[i] = (p / (G - 1) + 0.5 * r * u * u) * A; a.q4[i] = r * A; }
    const dt = 0.8 * dx / c0; if (W.setJdt) W.setJdt(dt); let s = 0;
    for (let k = 0; k < Math.round(3.4 / c0 / dt); k++) { W.prim(a); W.prim(b); s += (b.p[100] - PATM) ** 2; W.junction(a, b); W.stepPipe(a, dt); W.stepPipe(b, dt); }
    if (W.setJdt) W.setJdt(0); return s; };
  const e0 = go(null), e4 = go({ closed: true, leak: 0.0001 }) / e0, e1 = go({ closed: true, leak: 0.10 }) / e0, e1n = go({ closed: true, leak: 0.10, leff: 0 }) / e0;
  ok(e4 < 0.05, '1. a closed valve with a 0.01 % leak passes ' + (100 * e4).toFixed(2) + ' % of a 50 Pa pulse’s energy (under 5 %: it seals)');
  ok(e1 > e4 && e1 > 1e-4, '1. a 10 % leak passes more (' + (100 * e1).toFixed(2) + ' %)');
  ok(Math.abs(e1n - 1) < 0.05 && e1 < e1n, '1. without the leak’s mass (leff 0, round seven’s form) the 10 % leak passes the pulse within 5 % of a plain joint (' + e1n.toFixed(4) + '); with it, ' + e1.toFixed(4)); }
{ // steady flow: the loss K 1/2 rho u^2 on the upstream speed, with and without the mass (dt set)
  const T0 = 300, d = 0.05, A = Math.PI * d * d / 4, dx = 0.01, rho = PATM / (R * T0), c0 = Math.sqrt(G * PATM / rho), u = 2;
  const go = v => { const a = W.makePipe({ L: 2, dx, area: () => A, T0, Tw: T0 }), b = W.makePipe({ L: 2, dx, area: () => A, T0, Tw: T0 }); b.valve = W.valveOf(v);
    for (const P of [a, b]) for (let i = 0; i < P.n; i++) { P.q1[i] = rho * A; P.q2[i] = rho * u * A; P.q3[i] = (PATM / (G - 1) + 0.5 * rho * u * u) * A; P.q4[i] = rho * A; }
    a.left = () => {}; a.right = () => {}; b.left = () => {}; b.right = () => {};
    const dt = 0.8 * dx / c0; if (W.setJdt) W.setJdt(dt); W.prim(a); W.prim(b); for (let k = 0; k < 50; k++) W.junction(a, b); if (W.setJdt) W.setJdt(0);
    return { dpt: (a.jp - a.jq) / (b.valve.K * 0.5 * rho * u * u) }; };
  const r1 = go({ closed: true, leak: 0.10 }), r2 = go({ closed: true, leak: 0.10, leff: 0 });
  ok(Math.abs(r1.dpt / r2.dpt - 1) < 1e-6, '2. steady flow through the closed valve: the leak’s mass adds nothing (pressure drop with the mass / without = ' + (r1.dpt / r2.dpt).toFixed(7) + ')'); }
{ const T = require(path.join(__dirname, '..', '..', 'tools', 'sound', 'snd6', 'tl.js')), dx = 0.02;
  const d = 0.0635, D = 0.18, Lc = 0.6, Lu = 20, x0 = 0.045, x1 = 0.655, Lb = (x1 - x0) + 0.3, T0 = 700;
  const segs = [{ L: 0.05, d0: d, d1: d }, { L: Lc, d0: D, d1: D }, { L: 0.05, d0: d, d1: d }];
  const by = v => [{ x: x0, bypass: { x1: x1 + Lu, segs: [{ L: Lb / 2, d0: d, d1: d }, Object.assign({ L: Lb / 2, d0: d, d1: d }, { valve: v })] } }];
  const legs = [{ x: x0, stub: [{ L: Lb / 2, d0: d, d1: d }] }, { x: x1, stub: [{ L: Lb / 2, d0: d, d1: d }] }];
  const F = []; for (let f = 50; f <= 1000; f += 25) F.push(f);
  const tl = pieces => T.tl({ d, T0, segs, pieces }, F, { dx, Lu, Ld: Lu }).tl;
  const seal = tl(legs), c4 = tl(by({ closed: true, leak: 0.0001 })), open = tl(by({ theta: 0 })), c10n = tl(by({ closed: true, leak: 0.10, leff: 0 }));
  const md = (x, y) => x.reduce((a, v, i) => a + Math.abs(v - y[i]), 0) / x.length, mx = (x, y) => Math.max(...x.map((v, i) => Math.abs(v - y[i])));
  ok(md(c4, seal) < 1, '3. closed with a 0.01 % leak against the perfect seal (two dead legs): mean ' + md(c4, seal).toFixed(2) + ' dB, largest ' + mx(c4, seal).toFixed(1) + ' dB over 50-1,000 Hz');
  ok(mx(c10n, open) < 0.1, '3. round seven’s closed 10 % (no mass) is the open bypass at small amplitude: largest difference ' + mx(c10n, open).toFixed(2) + ' dB');
  const c4n = tl(by({ closed: true, leak: 0.0001, leff: 0 })); console.log('   (round seven’s form at 0.01 %, no mass, against the seal: mean ' + md(c4n, seal).toFixed(2) + ' dB: the jet loss alone already seals a near-shut plate; the mass matters between)');
  console.log('   (the perfect seal is not "no bypass": the two dead legs, ' + (Lb / 2 * 1000).toFixed(0) + ' mm each, notch near c / 4L; see the write-up)'); }
(async () => { const { chromium } = require('playwright'), b = await chromium.launch(), pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + PAGE + '#sound'); await pg.waitForTimeout(1500);
  const h = await pg.evaluate(() => { const e = document.getElementById('wsnd-valve-hint'); return e ? e.textContent : (document.getElementById('wsnd-valve') ? 'no hint id' : 'no valve select'); });
  // (usability audit three, change 22) the hint says what closed means here and how it compares with no valve
  ok(/not the same as no valve/.test(h) && /tenth of the pipe/.test(h) && /dead end/.test(h) && /no bypass/.test(h), '4. the valve’s hint says what “closed” is in the model and how it compares with no valve (' + h.slice(0, 90) + '…)');
  ok(!errs.length, 'no page errors ' + errs.join('; ')); await b.close();
  console.log((fails.length ? fails.length + ' FAIL' : 'all PASS') + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(fails.length ? 1 : 0); })();
