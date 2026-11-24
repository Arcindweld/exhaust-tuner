// xlen.js (round six, item 3) - the LS3 long tubes + X case of web/tests/ls3sig_ui.js (the C6 Corvette preset, 1-7/8 in
// long tubes per bank, a 3 in X 700 mm from the collectors, chambered mufflers), full throttle, the X as the ideal point
// (SND_Q.xlen 0) against a crossing 0.12 m long (and 0.3 m): each tip's own half orders (W.exitOrd, 1 m, no microphone sum)
// re the firing order 4, and the dead-centre sum against a listener 0.15 m off centre.
//   node tools/sound/snd6/xlen.js [rpm,rpm] [xlen,xlen]      (from the repository root)
const { chromium } = require('playwright'), path = require('path');
const RPM = (process.argv[2] || '3000,5600').split(',').map(Number), XL = (process.argv[3] || '0,0.12,0.3').split(',').map(Number);
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(250); };
  const go = async h => { await pg.evaluate(h => { location.hash = h; }, h); await pg.waitForTimeout(400); };
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#quick'); await pg.waitForTimeout(1200); await pg.click('#u-met');
  await go('quick'); await chg('v-mode', 'veh'); await chg('v-class', 'car'); await chg('v-make', 'Chevrolet');
  const v = await pg.evaluate(() => { const o = [...document.getElementById('v-pick').options].find(o => /Corvette C6 \(LS3\)/.test(o.text)); return o ? o.value : null; });
  await chg('v-pick', v); await chg('q-sys', '170'); await pg.click('button[data-qapply]'); await pg.waitForTimeout(900);
  await go('four-stroke'); await chg('f-cr', '0.68'); await chg('f-er', '1'); await go('headers'); await chg('h-grp', 'bank'); await go('sound');
  const line = o => Object.assign({ on: true, muf: 0, mufKind: 'volume', tail: 0, fix: 'none', x: 0, qL: 0, qd: 0, hV: 0, hL: 0, hd: 0, par: 'none', px: 0, xo: 'none' }, o);
  const W = line({ d: 72.9, L: 2600, mufKind: 'chamber', mufDims: { D: 179, L: 330, la: 0, lb: 0, rev: false, type: 'chambered', says: 'two chambers', w: 247.65, h: 101.6 }, tail: 300, xo: 'quick', xoC: { type: 'x', pos: 700, dc: 72.9, tube: 100, name: 'X-pipe' } });
  const out = [];
  for (const xl of XL) { const t0 = Date.now();
    const R = await pg.evaluate(([W, RPM, xl]) => new Promise(res => { const X = window.__wsnd; X.SND_Q.xlen = xl; X.WSND.sets = [];
      X.wsndJob([{ key: 'x', label: 'x', parts: { sys: W, whole: true }, mode: 'wot' }], sets => res(sets[0].runs.map(r => ({ rpm: r.rpm, err: r.err || null, exits: r.exits, spl24: r.spl24, E: r.exitOrd ? r.exitOrd.map(E => E.map(([a, c]) => 20 * Math.log10(Math.max(1e-12, Math.hypot(a, c) / 20e-6)))) : null, what: sets[0].what }))), { rpms: RPM, load: 'wot' }); }), [W, RPM, xl]);
    R.forEach(r => { const half = L => Math.max(...[0.5, 1.5, 2.5, 3.5].map(k => L[2 * k - 1])) - L[7], sub = L => Math.max(...[0.5, 1, 1.5, 2, 2.5, 3, 3.5].map(k => L[2 * k - 1])) - L[7];
      out.push({ xlen: xl, rpm: r.rpm, err: r.err, tips: r.E ? r.E.map(L => ({ half_re4: +half(L).toFixed(1), sub_re4: +sub(L).toFixed(1) })) : null, centreSum: { half_re4: +half(r.spl24).toFixed(1), sub_re4: +sub(r.spl24).toFixed(1) } }); });
    console.error('xlen', xl, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); }
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
