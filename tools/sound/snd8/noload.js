// noload.js (sound round eight, item 2a) - the no-load operating point against full throttle at one speed: manifold
// pressure, trapped mass (VE), net and gross IMEP, cylinder pressure at exhaust valve opening, the tip's pulse amplitude
// and order 4, and the stationary-test level (legalSpl / legalLevel). 4-Stroke default V8, Headers unequal lengths, the
// open collectors (no line) unless LINE=1 (the 4-Stroke tab's line). Env: RPM (3750), PAGE.
//   node tools/sound/snd8/noload.js
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', process.env.PAGE || 'index.html') + '#four-stroke'); await pg.waitForTimeout(1200); await pg.click('#u-met');
  await pg.evaluate(() => { location.hash = 'headers'; }); await pg.waitForTimeout(400); await pg.selectOption('#h-lenmode', 'unequal'); await pg.waitForTimeout(400);
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(400);
  const rpm = +(process.env.RPM || 3750), out = [];
  for (const load of (process.env.LOADS || 'none,wot').split(',')) { const t0 = Date.now();
    const R = await pg.evaluate(([rpm, load, line, fmK, ovl]) => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(), WS = window.__sim.WS;
      if (fmK) window.__fmK = +fmK;
      const parts = line ? { sys: Object.assign({}, window.__wsnd.state().WAM_UI.line, { on: true }), whole: true } : { line: false, whole: true };
      const sp = X.wsndSpec(q, parts), s = sp.spec; if (ovl !== '') { const c = s.e.cam, o = +ovl; const cur = c.ivo + c.evc; c.ivo -= (cur - o) / 2; c.evc -= (cur - o) / 2; } const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt);
      const o = X.wsndSpeedRun(WS, eng, rpm, { load, dx: 0.02 }, null), y = o.y, h = y.history[y.history.length - 1];
      const m = { rpm, rec: y.rec, ve: y.ve, imep: y.imep, Vd: eng.Vd, pIn: o.pIn, mode: load === 'wot' ? 'wot' : null }, W = X.wsndEntry(m, q, sp, 'diag');
      const C = window.__legal.ctx(), la = window.__legal.level(window.__legal.spl(W), rpm, C.h).la;
      // the tip's mass-flow pulse: peak-to-peak and rms of the first exit's averaged cycle
      const A = X.wsndAvg(y.rec, X.SND_NF), md = A.outs[0].mdot; let mu = 0; md.forEach(v => { mu += v / md.length; }); let r2 = 0, mx = -1e9, mn = 1e9; md.forEach(v => { r2 += (v - mu) ** 2; mx = Math.max(mx, v); mn = Math.min(mn, v); });
      return { load, pIn_kPa: +(o.pIn / 1000).toFixed(1), ve: +h.ve.toFixed(3), imep_bar: +(h.imep / 1e5).toFixed(3), gimep_bar: +(h.gimep / 1e5).toFixed(3), pEvo_kPa: +(h.pEvo / 1000).toFixed(0), resid: +h.resid.toFixed(3), tEx: +(h.tEx || 0).toFixed(0),
        mdotMean: +mu.toFixed(4), mdotRms: +Math.sqrt(r2 / md.length).toFixed(4), mdotPP: +(mx - mn).toFixed(4), o4_1m: +W.spl24[7].toFixed(1), la_test: +la.toFixed(1), fm_bar: +((0.5 + 0.012 * rpm / 60)).toFixed(3), cam: s.e.cam && { ivo: +(+s.e.cam.ivo).toFixed(1), evc: +(+s.e.cam.evc).toFixed(1) } }; }, [rpm, load, process.env.LINE === '1', process.env.FMK || '', process.env.OVL || '']);
    R.secs = ((Date.now() - t0) / 1000).toFixed(0); out.push(R); console.log(JSON.stringify(R)); }
  require('fs').writeFileSync(path.join(__dirname, 'results', 'noload' + (process.env.TAG || '') + '.json'), JSON.stringify(out, null, 1));
  await b.close(); })();
