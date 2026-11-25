// Sound round nine, item 5: the weak-cylinder control (SND_Q.weak, wsndWeak: one cylinder's fixed share of fuel through
// the solver's per-cylinder combustion record e.cyc[k].q0; 1 = not firing, e.dead) adds the half orders a cross-plane V8's
// even firing cancels. The default V8 (open headers, the sound path) at 2,500 RPM full throttle, run in the page; the tip
// source as the Sound tab's monopole (summed d(mdot)/dt of the open ends) over the six recorded cycles:
//   healthy: orders 1.5 / 2.5 / 3.5 under -55 dB re order 4 (cancelled);
//   10 % short: they rise above -45 dB; 30 %: 8 to 14 dB above the 10 % case (the brief's 20 log10(d / (N - d)) gives +9.8);
//   the control reaches the spec (e.cyc q0 0.9 on the chosen cylinder only) and "not firing" is e.dead.
//   node tests/weak9_ui.js   (from web/)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); const fails = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); }; const t0 = Date.now();
  await pg.goto('file://' + process.cwd() + '/index.html#sound'); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(() => { const X = window.__wsnd; if (!X.wsndWeak) return { none: true }; X.simInpRefresh(); const q = X.simInp(), out = {};
    const half = rec => { const t = rec.time, n = t.length; let off = 0; const a = rec.angle.map((v, i) => { if (i && v < rec.angle[i - 1] - 180) off += 720; return v + off; });
      const d = new Float64Array(n); for (let i = 1; i < n; i++) { let s = 0; for (const o of rec.outs) s += (o.mdot[i] - o.mdot[i - 1]) / (t[i] - t[i - 1]); d[i] = s; }
      const L = o => { let re = 0, im = 0; for (let i = 1; i < n; i++) { const th = (a[i] - a[0]) * Math.PI / 180 * o, w = t[i] - t[i - 1]; re += d[i] * Math.cos(th) * w; im -= d[i] * Math.sin(th) * w; } return 10 * Math.log10(re * re + im * im + 1e-30); };
      const o4 = L(4); return [1.5, 2.5, 3.5].map(o => +(L(o) - o4).toFixed(1)); };
    for (const [k, W] of [['h', null], ['w10', { cyl: 2, d: 0.1 }], ['w30', { cyl: 2, d: 0.3 }], ['dead', { cyl: 2, d: 1 }]]) { X.SND_Q.weak = W; const S = X.wsndSpec(q, { line: false, whole: true }); X.wsndWeak(S.spec, q);
      out[k + 'Spec'] = { cyc: S.spec.e.cyc ? S.spec.e.cyc.map(c => c.q0 || 1) : null, dead: S.spec.e.dead || null };
      const eng = X.WS.makeEngine(S.spec.e, S.spec.intake, S.spec.exhaust, S.spec.opt), y = X.wsndSpeedRun(X.WS, eng, 2500, { dx: 0.02, load: 'wot' }, null).y; out[k] = half(y.rec); }
    X.SND_Q.weak = null; return out; });
  if (R.none) { ok(false, 'the weak-cylinder control exists (wsndWeak)'); }
  else { console.log('  ' + JSON.stringify(R));
    ok(R.hSpec.cyc === null && JSON.stringify(R.w10Spec.cyc) === JSON.stringify([1, 1, 0.9, 1, 1, 1, 1, 1]) && JSON.stringify(R.deadSpec.dead) === '[2]', 'the control reaches the spec: q0 0.9 on the third cylinder only; “not firing” is e.dead');
    ok(R.h.every(v => v < -55), 'healthy: the half orders 1.5 / 2.5 / 3.5 cancel (' + R.h.join(' / ') + ' dB re order 4)');
    ok(R.w10.every(v => v > -45), '10 % short of fuel on one cylinder adds them (' + R.w10.join(' / ') + ' dB)');
    const inc = R.w30.map((v, i) => v - R.w10[i]); ok(inc.every(v => v >= 8 && v <= 14), '30 % against 10 %: +' + inc.map(v => v.toFixed(1)).join(' / +') + ' dB (8 to 14; the brief’s law +9.8)'); }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  await b.close(); console.log((fails.length ? fails.length + ' FAILED' : 'all pass') + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(fails.length ? 1 : 0); })();
