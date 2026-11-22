// the tip pulse's sensitivity to a slow or partial burn at idle, from the wave model itself
const { chromium } = require('playwright');
const { spec } = require('../rs660_stock.js');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + require('path').resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#sound'); await pg.waitForTimeout(900);
  const which = process.argv[2] || 'rs660';
  const R = await pg.evaluate(([sp, which]) => {
    const X = window.__wsnd; let s = sp, rpm = 1442; const dx = 0.02;
    if (which === 'v8') { const q = X.simInp(); s = X.wsndSpec(q, { line: false, whole: true }).spec; rpm = 750; }
    const e0 = X.WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); const o = X.wsndSpeedRun(X.WS, e0, rpm, { dx, load: 'none' }, null), p = o.pIn;
    const meas = (mod) => { const s2 = JSON.parse(JSON.stringify(s)); mod(s2.e); const e = X.WS.makeEngine(s2.e, s2.intake, s2.exhaust, s2.opt);
      const r = X.wsndSpeedRun(X.WS, e, rpm, { dx, load: 'fixed', pFix: p }, o.y.state).y; const md = r.rec.outs.map(q => q.mdot), t = r.rec.time; let e2 = 0, T = 0;
      for (let i = 1; i < t.length; i++) { let d = 0; md.forEach(m => { d += (m[i] - m[i - 1]) / (t[i] - t[i - 1]); }); e2 += d * d * (t[i] - t[i - 1]); T += t[i] - t[i - 1]; }
      const h = r.history[r.history.length - 1]; return { imep: r.imep, rms: Math.sqrt(e2 / T), pEvo: h.pEvo, resid: h.resid, burn: JSON.stringify(s2.e.burn), ce: s2.e.combEff }; };
    const base = meas(() => {}), slow = meas(e => { e.burn.dur *= 1.3; }), fast = meas(e => { e.burn.dur *= 0.8; }), late = meas(e => { e.burn.start += 10; }), part = meas(e => { e.combEff = (e.combEff || e.eta || 0.9) * 0.85; });
    return { rpm, p, base, slow, fast, late, part };
  }, [spec(false), which]);
  const B = R.base; for (const k of ['slow', 'fast', 'late', 'part']) { const v = R[k]; console.log(which, k, 'dIMEP %', (100 * (v.imep / B.imep - 1)).toFixed(1), 'dPulseRMS %', (100 * (v.rms / B.rms - 1)).toFixed(1), 'sens', ((v.rms / B.rms - 1) / (v.imep / B.imep - 1)).toFixed(2), 'pEvo', v.pEvo && (v.pEvo / B.pEvo).toFixed(3), 'resid', B.resid, v.resid); }
  console.log(JSON.stringify({ p: R.p, base: R.base }));
  await b.close();
})();
