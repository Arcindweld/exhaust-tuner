// r10 probe: which muffler part each How loud orders on the default build, and what the Sound tab plays
const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const pg = await (await b.newContext()).newPage();
  await pg.goto('file://' + path.resolve(process.argv[2] || 'web/index.html') + '#quick'); await pg.waitForTimeout(2500);
  for (const L of ['1', '2', '3', '4', '5']) console.log(L, JSON.stringify(await pg.evaluate(async L => { const el = document.getElementById('q-loud'); el.value = L; el.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 900));
    const Q = window.__quick, p = Q.quickParams(), r = Q.calcQuick(p), pt = r.parts[0] && r.parts[0].q; const X = window.__wsnd; X.simInpRefresh(); const A = X.wsndAutoSys(X.simInp());
    return { part: pt && [pt.brand, pt.model, pt.type, pt.w, pt.h, pt.body].join(' / '), kind: A.W.mufKind, say: (A.mufSay || '').slice(0, 90) }; }, L)));
  await b.close(); })();
