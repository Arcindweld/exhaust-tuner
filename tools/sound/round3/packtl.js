const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage(); await pg.goto('file://' + require('path').resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#mufflers'); await pg.waitForTimeout(900);
  const r = await pg.evaluate(() => { const X = window.__wsnd, v = id => X.val(id), out = { fields: { pack: v('m-pack'), por: v('m-por'), ph: v('m-ph'), pw: v('m-pw'), tmain: v('m-tmain') } };
    const base = { dpipe: 60.2, dsh: 179.2, len: 330.2, dh: Math.max(0.5, v('m-ph') || 3.5), tw: Math.max(0.3, v('m-pw') || 1.2), rho: 100, sigma: (v('m-por') || 10) / 100, tC: 400, M: 0 };
    const F = [125, 250, 500, 1000, 2000, 4000];
    for (const [k, o] of [['design 400C M0', {}], ['hot 550C', { tC: 550 }], ['400C M0.15', { M: 0.15 }], ['550C M0.15', { tC: 550, M: 0.15 }], ['250C', { tC: 250 }], ['550C M0.15 Rk', { tC: 550, M: 0.15, Rk: 1.72 }], ['350C M0.1 Rk', { tC: 350, M: 0.1, Rk: 1.45 }]]) {
      const p = Object.assign({}, base, o), a = X.calcAbsorb(p), a0 = X.calcAbsorb(Object.assign({}, p, { rho: 0 }));
      out[k] = F.map(f => [f, +a.tl(f).toFixed(1), +a0.tl(f).toFixed(1), +(a.tl(f) - a0.tl(f)).toFixed(1)]); out[k + ' R'] = a.R; }
    return out; }); console.log(JSON.stringify(r, null, 0)); await b.close(); })();
