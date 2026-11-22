const { chromium } = require('playwright'); const { octs } = require('../ablate.js');
(async () => { const b = await chromium.launch(); const pg = await b.newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + require('path').resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#four-stroke'); await pg.waitForTimeout(900); await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(500);
  const r = await pg.evaluate(async () => { const X = window.__wsnd, q = X.simInp(), A = X.wsndAutoSys(q), W0 = A.W, cp = o => Object.assign(JSON.parse(JSON.stringify(W0)), o);
    const cs = { D: 179, L: 330, la: 0, lb: 0, rev: false };
    const V = { none: { sys: cp({ mufKind: 'chamber', mufDims: cs, fix: 'none' }), muf: false }, chamb: { sys: cp({ mufKind: 'chamber', mufDims: Object.assign({}, cs, { type: 'chambered', says: '' }), fix: 'none' }) },
      empty: { sys: cp({ mufKind: 'chamber', mufDims: cs, fix: 'none' }) }, perf: { sys: cp({ mufKind: 'packed', mufDims: Object.assign({}, cs, { type: 'straight' }), fix: 'none' }) } };
    const el = document.getElementById('m-pack'); const pk0 = X.val('m-pack');
    const sets = await new Promise(r => X.wsndJob(Object.keys(V).map(k => ({ key: k, label: k, parts: V[k] })), r, { rpms: [2500, 4500], load: 'none' }));
    const out = {}; sets.forEach(s => { s.runs.forEach(w => { const P = Object.assign({}, X.WSND.play, { rpm: w.rpm, seconds: 4 }); out[s.key + w.rpm] = { x: Array.from(X.wsndRender([w], 'hold', Object.assign(P, { listen: Object.assign({}, X.SND_L, { flow: false, path: false }) })).x), pk: w.packAt, spl: w.spl24 }; }); });
    // the same perforated runs with the packing's correction taken out (the bare can as the solver plays it): rebuild with rho 0
    return { out, pk0 }; });
  for (const k in r.out) { const o = octs(Float32Array.from(r.out[k].x), 48000); console.log(k.padEnd(10), o.join(' '), JSON.stringify(r.out[k].pk)); }
  await b.close(); })();
