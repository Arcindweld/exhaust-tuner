// bikeop.js (round ten, item 4c) - the no-load operating point of the 2021-24 660 twin preset at the type-approval test speed,
// the way round eight's snd8/noload.js checked the V8: manifold pressure, trapped mass (VE), net and gross IMEP against the
// solver's friction (FMEP 0.5 + 0.012 rpm/60 bar), cylinder pressure at exhaust valve opening, the tip's mass-flow pulse and the
// stationary-test level (legalSpl / legalLevel), with no load and at full throttle, on the system the page plays for the bike
// (How loud LOUD, default 1: Stock quiet) and on the open headers (no line).
//   PAGE=<abs page> RPM=5250 LOUD=1 node tools/sound/r10/bikeop.js > tools/sound/r10/results/bikeop.json
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(process.env.PAGE || path.join(__dirname, '..', '..', '..', 'web', 'index.html')) + '#quick'); await pg.waitForTimeout(1500);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(300); };
  await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', 'Aprilia');
  await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /2021–24 Aprilia RS 660/.test(o.text)).value));
  await chg('q-loud', process.env.LOUD || '1');
  const rpm = +(process.env.RPM || 5250), out = [];
  for (const sys of ['played', 'open']) for (const load of ['none', 'wot']) { const t0 = Date.now();
    const R = await pg.evaluate(([rpm, load, sys]) => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(), WS = window.__sim.WS, A = X.wsndAutoSys(q);
      const parts = sys === 'played' && A.W ? { sys: A.W, whole: true } : { line: false, whole: true };
      const sp = X.wsndSpec(q, parts), s = sp.spec, eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt);
      const o = X.wsndSpeedRun(WS, eng, rpm, { load, dx: 0.02 }, null), y = o.y, h = y.history[y.history.length - 1];
      const m = { rpm, rec: y.rec, ve: y.ve, imep: y.imep, Vd: eng.Vd, pIn: o.pIn, mode: load === 'wot' ? 'wot' : null }, W = X.wsndEntry(m, q, sp, 'diag');
      const C = window.__legal.ctx(), la = window.__legal.level(window.__legal.spl(W), rpm, C.h).la;
      const Av = X.wsndAvg(y.rec, X.SND_NF), md = Av.outs[0].mdot; let mu = 0; md.forEach(v => { mu += v / md.length; }); let r2 = 0, mx = -1e9, mn = 1e9; md.forEach(v => { r2 += (v - mu) ** 2; mx = Math.max(mx, v); mn = Math.min(mn, v); });
      return { sys: sys === 'played' ? (A.mufWhat || 'played line') : 'open headers', load, pIn_kPa: +(o.pIn / 1000).toFixed(1), ve: +h.ve.toFixed(3), imep_bar: +(h.imep / 1e5).toFixed(3), gimep_bar: +(h.gimep / 1e5).toFixed(3), fmep_bar: +(0.5 + 0.012 * rpm / 60).toFixed(3),
        pEvo_kPa: +(h.pEvo / 1000).toFixed(0), resid: +h.resid.toFixed(3), mdotMean: +mu.toFixed(4), mdotPP: +(mx - mn).toFixed(4), mdotRms: +Math.sqrt(r2 / md.length).toFixed(4), la_test: +la.toFixed(1), cam: s.e.cam, intakeL: s.intake.segs.map(g => g.L) }; }, [rpm, load, sys]);
    R.secs = ((Date.now() - t0) / 1000).toFixed(0); out.push(R); console.error(JSON.stringify(R)); }
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
