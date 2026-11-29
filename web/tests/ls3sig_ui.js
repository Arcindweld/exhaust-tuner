// The firing-order contrast of two V8 exhausts on the same engine, measured in public videos
// (validation/v8-video-2026, docs/SOUND_VIDEO_CHECK_2026-11-23.md), through the sound's wave model (wsndJob, the path
// "Hear my exhaust" runs) at full throttle:
//   1. a 2008-13 Corvette C6 (LS3) on 1-7/8 in long tubes, per-bank 4-into-1, a 3 in X-pipe and chambered mufflers;
//   2. the same engine on a cross-bank 180-degree header (alternate cylinders in the firing order on each collector)
//      merged at a Y into one 4 in pipe, open, the second leg to the Y 0.3 m longer (and equal, for the parameter);
//   3. a C6 Z06 (LS7) on 180-degree headers, each collector to its own pipe, heard from beside the car.
// Firing-order dominance D = level of order 4 - the loudest of orders 0.5..3.5 (dB). Measured: the paired header
// D = 11..19 (order 2 the loudest sub-order, -11..-19); the long tubes + X D = -11..+2 (the sub-orders as loud as the
// firing order; two readings of the clip's orders, see the doc); the LS7 shows no order 1 or 1.5 line. Asserted: the
// contrast (equal legs), the direction of the leg difference (an unknown of the clip's header, so not its size).
// Tolerances are wide on purpose: the clips are phone audio with automatic level and an unknown mic position.
//   node tests/ls3sig_ui.js [index.html]   (from web/)
const { chromium } = require('playwright');
const page = process.argv[2] || 'index.html';
const ORD = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 6, 8];
const rel = r => { const top = Math.max(...r.spl24); const o = {}; ORD.forEach(k => { o[k] = +(r.spl24[2 * k - 1] - top).toFixed(1); }); return o; };
const dom = r => { const L = k => r.spl24[2 * k - 1]; return L(4) - Math.max(...[0.5, 1, 1.5, 2, 2.5, 3, 3.5].map(L)); };
const lead = r => { const L = k => r.spl24[2 * k - 1], s = [0.5, 1, 1.5, 2, 2.5, 3, 3.5]; return s.reduce((a, k) => L(k) > L(a) ? k : a, s[0]); };
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); const fails = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(250); };
  // (round eighteen) CHAMSTD=standin: the chambered mufflers as the representative stand-in (opt-in on the page; r18_ui runs it so)
  const go = async h => { await pg.evaluate(h => { location.hash = h; }, h); await pg.waitForTimeout(400); };
  const vehicle = async re => { await go('quick'); await chg('v-mode', 'veh'); await chg('v-class', 'car'); await chg('v-make', 'Chevrolet');
    const v = await pg.evaluate(r => { const o = [...document.getElementById('v-pick').options].find(o => new RegExp(r).test(o.text)); return o ? o.value : null; }, re);
    ok(!!v, 'the vehicle list has ' + re); await chg('v-pick', v); await chg('q-sys', '170'); await pg.click('button[data-qapply]'); await pg.waitForTimeout(900);
    // the collector straight into a 3 in pipe (area 0.68 of the four 1-7/8 in primaries), no megaphone after it
    await go('four-stroke'); await chg('f-cr', '0.68'); await chg('f-er', '1'); };
  const run = (vars, rpms) => pg.evaluate(([vars, rpms]) => new Promise(res => { const X = window.__wsnd; X.WSND.sets = [];
    X.wsndJob(vars.map(v => ({ key: v.key, label: v.key, parts: { sys: v.W, whole: true }, mode: 'wot' })), sets => res(sets.map(s => ({ key: s.key, what: s.what, runs: s.runs.map(r => ({ rpm: r.rpm, err: r.err || null, exits: r.exits, spl24: r.spl24 })) }))), { rpms, load: 'wot' }); }), [vars, rpms]);
  await pg.goto('file://' + process.cwd() + '/' + page + '#quick'); await pg.waitForTimeout(1200);
  if (process.env.CHAMSTD) await pg.evaluate(v => { window.__wsnd.SND_Q.chamStd = v; }, process.env.CHAMSTD);
  await pg.click('#u-met'); await pg.waitForTimeout(200);
  const RPM = [3000, 5600];
  const line = o => Object.assign({ on: true, muf: 0, mufKind: 'volume', tail: 0, fix: 'none', x: 0, qL: 0, qd: 0, hV: 0, hL: 0, hd: 0, par: 'none', px: 0, xo: 'none' }, o);
  const W_LT = line({ d: 72.9, L: 2600, mufKind: 'chamber', mufDims: { D: 179, L: 330, la: 0, lb: 0, rev: false, type: 'chambered', says: 'two chambers', w: 247.65, h: 101.6 }, tail: 300, xo: 'quick', xoC: { type: 'x', pos: 700, dc: 72.9, tube: 100, name: 'X-pipe' } });
  const W_PAIR = dL => line({ d: 98.3, L: 3300, merge: Object.assign({ pos: 150, from: 'crossover' }, dL ? { dL } : {}) });

  // 1. the LS3 on long tubes and an X-pipe
  await vehicle('Corvette C6 \\(LS3\\)');
  await go('headers'); await chg('h-grp', 'bank'); await go('sound');
  const [LT] = await run([{ key: 'lt', W: W_LT }], RPM);
  ok(/X-pipe/.test(LT.what) && LT.runs.every(r => !r.err && r.exits === 2), 'long tubes + X: both banks run, two exits (' + LT.what.slice(0, 120) + ')');

  // 2. the UI path: Headers tab 180 degrees, Crossover tab Y with the second leg 305 mm longer reaches the sound's spec
  await go('headers'); await chg('h-grp', 'alt');
  await go('crossover'); await chg('x-type', 'y'); await chg('x-ydl', '305'); await go('sound');
  const UI = await pg.evaluate(() => { const X = window.__wsnd, q = X.simInp(), A = X.wsndAutoSys(q), S = X.wsndSpec(q, { sys: A.W, whole: true });
    return { merge: A.W.merge, pos: S.spec.opt.merge && S.spec.opt.merge.pos, cols: S.spec.opt.collectors.map(c => c.cyls.map(i => i + 1)), what: S.what, xo: !!S.spec.opt.crossover }; });
  ok(UI.merge && UI.merge.dL === 305 && UI.pos && Math.abs(UI.pos[1] - UI.pos[0] - 0.305) < 1e-6 && !UI.xo, 'Crossover tab Y-pipe with the second leg longer: the sound merges both collectors at a Y, legs ' + (UI.pos || []).map(p => p.toFixed(3)).join(' / ') + ' m (' + UI.what.slice(0, 110) + ')');
  ok(JSON.stringify(UI.cols) === JSON.stringify([[1, 7, 6, 4], [8, 2, 5, 3]]), '180 degrees on the LS firing order 1-8-7-2-6-5-4-3: collectors ' + UI.cols.map(c => c.join('-')).join(' and '));
  await go('crossover'); await chg('x-ydl', '0'); await chg('x-type', 'h'); await go('sound');
  const P = await run([{ key: 'pair', W: W_PAIR(305) }, { key: 'pair0', W: W_PAIR(0) }], RPM);
  ok(P.every(s => s.runs.every(r => !r.err && r.exits === 1)), 'paired 180-degree header into one pipe: one exit, every run finished');

  for (let i = 0; i < RPM.length; i++) {
    const lt = LT.runs[i], pr = P[0].runs[i], p0 = P[1].runs[i], dLT = dom(lt), dP = dom(pr), d0 = dom(p0);
    console.log('  ' + RPM[i] + ' rpm  long tubes + X ' + JSON.stringify(rel(lt)) + '\n  ' + RPM[i] + ' rpm  paired, legs 0.3 m apart ' + JSON.stringify(rel(pr)) + '\n  ' + RPM[i] + ' rpm  paired, equal legs ' + JSON.stringify(rel(p0)));
    ok(dLT >= -12 && dLT <= 8, RPM[i] + ' rpm, long tubes + X: firing-order dominance ' + dLT.toFixed(1) + ' dB (measured -11 to +2: the sub-orders as loud as the firing order)');
    ok(d0 >= 25 && d0 - dLT >= 10, RPM[i] + ' rpm, paired header, equal legs: dominance ' + d0.toFixed(1) + ' dB, ' + (d0 - dLT).toFixed(1) + ' dB over the long tubes’ (measured 11 to 19 dB, at least 9 over; the model has no engine noise and no unevenness between the collectors, so it is cleaner)');
    ok(lead(pr) === 2 && dP < d0 - 8, RPM[i] + ' rpm, the second leg to the Y 0.3 m longer: order 2 becomes the loudest sub-order (as measured) and the dominance falls to ' + dP.toFixed(1) + ' dB (the leg difference of the clip’s header is not known: its size is not asserted)');
    const half = Math.max(...[0.5, 1.5, 2.5, 3.5].map(k => lt.spl24[2 * k - 1])) - Math.max(...lt.spl24);
    // (round seven, changed expectation: was half < -40 with the X as one constant-pressure point, which gives both tips the
    // same flow) the X now carries each bank's gas straight on (the momentum-carrying junction, the default), and at full
    // throttle each tip keeps some of its own bank's half orders: docs/RESEARCH_JUNCTION_MODELS_2026-11-24.md estimates
    // 24-27 dB under one bank's own level (an estimate; at idle about 50 dB under, as the clip's idle shows). Asserted: present
    // but well under the loudest order, -15 to -40 dB
    ok(half < -15 && half > -40, RPM[i] + ' rpm, long tubes + X at full throttle: half orders ' + half.toFixed(0) + ' dB under the loudest order (-15 to -40; the momentum X lets part of each bank straight through, an estimate)');
  }

  // 3. the LS7 on 180-degree headers, each collector to its own pipe, heard from beside the car
  await vehicle('Corvette Z06 \\(LS7\\)');
  await go('headers'); await chg('h-grp', 'alt'); await go('sound');
  const mic0 = await pg.evaluate(() => { const M = window.__wsnd.state().WAM_MIC, o = Object.assign({}, M); M.layout = 'side'; return o; });
  const [S7] = await run([{ key: 'ls7', W: line({ d: 72.9, L: 1500, mufKind: 'packed', mufDims: { D: 127, L: 356, la: 0, lb: 0, rev: false, type: 'straight' }, tail: 200 }) }], [3000]);
  await pg.evaluate(o => Object.assign(window.__wsnd.state().WAM_MIC, o), mic0);
  const r7 = S7.runs[0], o7 = r7 && !r7.err ? rel(r7) : null;
  console.log('  LS7 180-degree, 3000 rpm, beside the car ' + JSON.stringify(o7));
  ok(o7 && r7.exits === 2 && o7[1] < -25 && o7[1.5] < -25 && o7[0.5] < -25, 'LS7 on 180-degree headers: no order 0.5, 1 or 1.5 line (' + (o7 ? [o7[0.5], o7[1], o7[1.5]].join(', ') : '?') + ' dB re the strongest), as the drive-by clip shows');

  ok(!errs.length, 'no page errors ' + errs.join('; '));
  await b.close(); console.log(fails.length ? 'ls3sig_ui: ' + fails.length + ' FAIL' : 'ls3sig_ui: all pass'); process.exit(fails.length ? 1 : 0);
})();
