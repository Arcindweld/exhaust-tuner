// the solver's own cycle-to-cycle sequence: per-cycle energy of the tip's d(mdot)/dt and the history's per-cycle values
const { chromium } = require('playwright'); const path = require('path');
const { spec } = require('../rs660_stock.js');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + require('path').resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#sound'); await pg.waitForTimeout(900);
  const which = process.argv[2] || 'rs660', ncyc = +(process.argv[3] || 30), dx = +(process.argv[4] || 0.02);
  const R = await pg.evaluate(([sp, which, ncyc, dx]) => {
    const X = window.__wsnd; let s = sp;
    if (which === 'v8') { const q = X.simInp(); s = X.wsndSpec(q, { line: false, whole: true }).spec; }
    const e = X.WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); const rpm = which === 'v8' ? 750 : 1442;
    const o = X.wsndSpeedRun(X.WS, e, rpm, { dx, load: 'none' }, null);
    const y = X.WS.runSpeed(e, { rpm, cycles: ncyc + 1, dx, state: o.y.state, record: true, recordCycles: ncyc, pIn: o.pIn });
    const a = y.rec.angle, st = [0]; for (let i = 1; i < a.length; i++) if (a[i] < a[i - 1] - 180) st.push(i);
    const md = y.rec.outs.map(q => q.mdot), t = y.rec.time, E = [], F = [];
    for (let k = 0; k + 1 < st.length; k++) { let e2 = 0, f2 = [0, 0]; for (let i = st[k] + 1; i < st[k + 1]; i++) { let d = 0; md.forEach(m => { d += (m[i] - m[i - 1]) / (t[i] - t[i - 1]); }); e2 += d * d * (t[i] - t[i - 1]); f2[a[i] < 360 ? 0 : 1] += d * d * (t[i] - t[i - 1]); } E.push(e2); F.push(f2[0], f2[1]); }
    return { pIn: o.pIn, E, F, hist: y.history.map(h => ({ ve: h.ve, imep: h.imep, res: h.res || h.resid || h.xr || null, keys: Object.keys(h).join(',') })).slice(-ncyc) };
  }, [spec(false), which, ncyc, dx]);
  const acf = (v, L = 4) => { const m = v.reduce((p, q) => p + q, 0) / v.length, d = v.map(x => x - m), s = d.reduce((p, q) => p + q * q, 0); return Array.from({ length: L }, (_, k) => +(d.slice(0, -k - 1).reduce((p, q, i) => p + q * d[i + k + 1], 0) / s).toFixed(3)); };
  const cov = v => { const m = v.reduce((p, q) => p + q, 0) / v.length; return +(100 * Math.sqrt(v.reduce((p, q) => p + (q - m) ** 2, 0) / v.length) / m).toFixed(1); };
  const rms = R.E.map(Math.sqrt);
  console.log(JSON.stringify({ pIn: R.pIn, n: R.E.length, cycleRmsCov: cov(rms), cycleEnergyAcf: acf(R.E), firingAcf: acf(R.F), imep: R.hist.map(h => +(h.imep / 1e5).toFixed(3)), imepAcf: acf(R.hist.map(h => h.imep)), keys: R.hist[0] && R.hist[0].keys }));
  await b.close();
})();
