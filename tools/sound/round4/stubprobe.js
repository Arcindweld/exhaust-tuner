// stubprobe.js (round 4, Task B1) - one closed side stub on the line (the Sound tab's reverse-flow chamber: a dead-end pipe
// of the case's bore off the line, nothing else), the wave model's insertion loss against the transfer matrix of that one
// shunt, at ilcheck.js's set-up (the default 4-Stroke engine on one collector at a fixed 35 kPa manifold).
//   node tools/sound/round4/stubprobe.js [--rpms 1800,2500] [--D 152.4] [--L 400] [--dx 0.02]
const { chromium } = require('playwright'); const path = require('path');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#sound'); await pg.waitForTimeout(900);
  const r = await pg.evaluate(async ([rpms, D, L, dx]) => {
    const X = window.__wsnd, q = X.simInp(), A = X.wsndAutoSys(q), W0 = A.W, cp = v => Object.assign(JSON.parse(JSON.stringify(W0)), v); X.WSND.dx = dx;
    const V = { none: cp({ mufKind: 'chamber', mufDims: { D, L, la: 0, lb: 0, rev: false }, fix: 'none' }), rev: cp({ mufKind: 'chamber', mufDims: { D, L, la: 0, lb: 0, rev: true }, fix: 'none' }) };
    const vars = [{ key: 'none', label: 'none', parts: { sys: V.none, muf: false }, load: 'fixed' }, { key: 'rev', label: 'rev', parts: { sys: V.rev }, load: 'fixed' }];
    const sets = await new Promise(res => X.wsndJob(vars, s => res(s), { rpms, load: 'none', pFix: 0.35 * 101325 }));
    const C = (re, im) => ({ re, im: im || 0 }), rows = [];
    for (const rpm of rpms) { const r0 = sets[0].runs.find(z => z.rpm === rpm), r1 = sets[1].runs.find(z => z.rpm === rpm); if (!r0 || !r1 || r0.err || r1.err) continue;
      const Tg = r1.jet.T.reduce((a, b) => a + b, 0) / r1.jet.T.length, W = V.rev, d = +W.d / 1000, S = Math.PI * d * d / 4, Lu = +W.L / 1000 + 0.7, Lt = +W.tail / 1000;
      const gas = T => ({ c: Math.sqrt(1.35 * 287 * T), rho: 101325 / (287 * T) }), g0 = gas(Tg);
      for (const Ts of [Tg, 650]) { const gs = gas(Ts), Se = Math.PI / 4 * (D / 1000) ** 2, Tf = f => { const y = Math.tan(2 * Math.PI * f / gs.c * L / 1000) * Se / (gs.rho * gs.c); return [C(1), C(0), C(0, Number.isFinite(y) ? y : 0), C(1)]; };
        for (let k = 2; k <= 24; k += 2) { const f = k / 2 * rpm / 60; rows.push({ rpm, Ts: Math.round(Ts), order: k / 2, f: Math.round(f), fqw: Math.round(gs.c / (4 * L / 1000)), wave: +(r0.spl24[k - 1] - r1.spl24[k - 1]).toFixed(1), tm: +X.insertionLoss(Tf, f, Lt, Lu, d / 2, g0.c, g0.rho, S, Infinity).toFixed(1) }); } } }
    return { what: sets.map(s => s.what), rows }; }, [opt('--rpms', '1800,2500').split(',').map(Number), +opt('--D', 152.4), +opt('--L', 400), +opt('--dx', 0.02)]);
  console.log(JSON.stringify(r)); await b.close();
})();
