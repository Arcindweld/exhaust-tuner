// legaltime.js (round twelve, item 6 and usability audit four E) - the street check's whole time on this computer, as the
// panel runs it (legalRun: the hold, and for a bike the release after it), with every job on one worker (WSND_PAR false: the
// page before this round) and on two (the release job's no-load and fuel-cut runs on one worker, full and part throttle on
// the other); the readings compared (the hold level and what the release adds).
//   CASES: car (the default V8), bike1 (the 2021-24 RS 660, EU: the type-approval test only), bike2 (the MT-07 in California:
//   SAE J2825 and the type-approval test)
//   CASES=car,bike1,bike2 PARS=false,true PAGE=<abs> node tools/sound/r12/legaltime.js > tools/sound/r12/results/legaltime.json
const { chromium } = require('playwright'), path = require('path');
const PAGE = path.resolve(process.env.PAGE || path.join(__dirname, '..', '..', '..', 'web', 'index.html'));
const CASES = (process.env.CASES || 'car,bike1,bike2').split(','), PARS = (process.env.PARS || 'false,true').split(',').map(x => x === 'true');
(async () => {
  const b = await chromium.launch(), out = { page: PAGE, rows: [] };
  for (const CASE of CASES) for (const par of PARS) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }), pg = await ctx.newPage(); pg.on('pageerror', e => console.error('page error', e.message));
    await pg.goto('file://' + PAGE + '#quick'); await pg.waitForTimeout(2500);
    const pickV = async (re) => pg.evaluate(async re => { const w = t => new Promise(r => setTimeout(r, t)), c = document.getElementById('v-class'); const o0 = [...c.options].find(o => /Motorcycles/.test(o.textContent)); c.value = o0.value; c.dispatchEvent(new Event('change', { bubbles: true })); await w(400);
      const s = document.getElementById('v-pick'), o = [...s.options].find(o => new RegExp(re).test(o.textContent)); s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); await w(1500); }, re);
    if (CASE === 'bike1') await pickV('2021–24 Aprilia RS 660'); if (CASE === 'bike2') await pickV('MT-07');
    const R = await pg.evaluate(([CASE, par]) => new Promise(res => { const Lg = window.__legal; if (window.__wsndPar) window.__wsndPar(par); if (CASE === 'bike1') Lg.where('eu'); Lg.LEGAL.res = null; location.hash = 'sound';
      setTimeout(() => { const C = Lg.ctx(), t0 = performance.now(), said = (document.getElementById('legal-run') || {}).innerText || ''; Lg.run();
        const k = setInterval(() => { const L = Lg.LEGAL; if (L.busy) return; if (L.res && (L.res.ev || !C.bike) || (L.msg && L.msg.bad)) { clearInterval(k); const r = L.res && L.res.run, C2 = Lg.ctx();
          res({ s: (performance.now() - t0) / 1000, said, kind: C.bike ? (C.TA && Math.abs(C.TA.rpm - C.T.rpm) > 0.03 * C.T.rpm ? 'bike2' : 'bike1') : 'car', hold: r ? Lg.level(Lg.spl(r), r.rpm, C2.h).la : null, evd: L.res && L.res.ev ? L.res.ev.d : null, err: L.msg && L.msg.bad ? L.msg.t : null }); } }, 500); }, 800); }), [CASE, par]);
    R.case = CASE; R.workers = par ? 2 : 1; out.rows.push(R); console.error(JSON.stringify(R)); await ctx.close(); }
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
