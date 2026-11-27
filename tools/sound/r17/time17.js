// time17.js (round seventeen, item A2): "Hear my exhaust" timed on this computer for presets at given cells, beside the page's first
// guess of its time (wsndListenEst on a fresh page, before anything has run), one preset at a time, nothing else running.
//   node tools/sound/r17/time17.js OUT.json "car|Chevrolet|Camaro SS 350|0.02" "bike|Aprilia|2021–24 Aprilia RS 660|0.02" ...
// Environment: PAGE (default web/index.html), ET_CORES (navigator.hardwareConcurrency faked to this for the guess's worker count only).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), PAGE_REL = process.env.PAGE || path.join('web', 'index.html'), PAGE = path.isAbsolute(PAGE_REL) ? PAGE_REL : path.join(ROOT, PAGE_REL);
const [out, ...cases] = process.argv.slice(2), res = [];
(async () => {
  for (const c of cases) {
    const [cls, make, pick, dx] = c.split('|'); const b = await chromium.launch(); const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error:', e.message));
    await pg.goto('file://' + PAGE + '#quick'); await pg.waitForTimeout(2500);
    const chg = async (id, v) => pg.evaluate(async ([id, v]) => { const e = document.getElementById(id); if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.value === v || new RegExp(v.replace(/[()+]/g, '.')).test(o.textContent)); if (!o) throw new Error('no option ' + v); e.value = o.value; } else e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 700)); }, [id, v]);
    await chg('v-mode', 'veh'); await chg('v-class', cls); await chg('v-make', make); await chg('v-pick', pick); await pg.waitForTimeout(1500);
    await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(1500);
    const t0 = Date.now();
    const R = await pg.evaluate(dx => new Promise(res => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(); X.WSND.hearDx = +dx; const E = X.wsndListenEst(q, +dx), cyl = q.cyl;
      const t0 = Date.now(); X.wsndListen(); const k = setInterval(() => { if (!X.WSND.busy) { clearInterval(k); res({ guess: E.t, how: E.how, cyl, secs: (Date.now() - t0) / 1000, msg: (X.WSND.msg || {}).t || '' }); } }, 500); }), dx);
    res.push({ preset: pick, cells_mm: +dx * 1000, cylinders: R.cyl, guess_s: Math.round(R.guess), measured_s: Math.round(R.secs), ratio: +(R.secs / R.guess).toFixed(2), how: R.how, msg: R.msg.slice(0, 160) });
    console.log(JSON.stringify(res[res.length - 1])); fs.writeFileSync(out, JSON.stringify({ page: 'web/index.html', cores: require('os').cpus().length, runs: res }, null, 1)); await b.close();
  }
})();
