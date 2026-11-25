// r10 probe: the Quick build's ordered muffler against what the Sound tab plays (wsndAutoSys), for a few presets.
// node tools/sound/r10/probe_muf.js web/index.html [preset substring ...]
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const page = path.resolve(process.argv[2] || 'web/index.html'); const picks = process.argv.slice(3);
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  pg.on('pageerror', e => console.log('PAGEERR', e.message));
  await pg.goto('file://' + page + '#quick'); await pg.waitForTimeout(2500);
  const one = async (pick) => pg.evaluate(async (pick) => {
    const w = t => new Promise(r => setTimeout(r, t));
    if (pick) { const s = document.getElementById('v-pick'); const o = [...s.options].find(o => o.textContent.includes(pick)); if (!o) return { pick, err: 'no preset' }; s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); await w(1500); }
    const Q = window.__quick, p = Q.quickParams(), r = Q.calcQuick(p), sh = Q.quickSheet(p, r);
    const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(); const A = q ? X.wsndAutoSys(q) : null;
    const part = r.parts && r.parts[0] ? r.parts[0].q : null;
    return { pick, loud: p.loud, part: part && { brand: part.brand, model: part.model, type: part.type, w: part.w, h: part.h, body: part.body, oal: part.oal, shape: part.shape }, rows: sh.rows.map(o => o.name).slice(0, 30), mufWhat: A && A.mufWhat, src: A && A.src, mufKind: A && A.W && A.W.mufKind, notIn: A && A.notIn };
  }, pick);
  for (const k of (picks.length ? picks : [''])) console.log(JSON.stringify(await one(k), null, 1));
  await b.close();
})();
