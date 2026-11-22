const { chromium } = require('playwright'); const { mustang, octs } = require('../ablate.js');
(async () => { const b = await chromium.launch(); const pg = await b.newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(250); };
  await pg.goto('file://' + require('path').resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#four-stroke'); await pg.waitForTimeout(900); await mustang(pg, chg);
  const r = await pg.evaluate(async () => { const X = window.__wsnd, q = X.simInp(), A = X.wsndAutoSys(q); X.WSND.dx = 0.01;
    const sets = await new Promise(r => X.wsndJob([{ key: 'w', label: 'w', parts: { sys: A.W, whole: true } }], r, { rpms: [4000], load: 'wot' })), w = sets[0].runs[0];
    const P = Object.assign({}, X.WSND.play, { rpm: 4000, seconds: 4 }), on = X.wsndRender([w], 'hold', P), off = X.wsndRender([w], 'hold', Object.assign({}, P, { listen: Object.assign({}, X.SND_L, { flow: false }) }));
    return { on: Array.from(on.x), off: Array.from(off.x), flow: on.info.flow, src: w.flow, lim: on.info.fLim }; });
  console.log(JSON.stringify({ flow: r.flow, src: r.src.map(s => s.what), lim: r.lim, on: octs(Float32Array.from(r.on), 48000), off: octs(Float32Array.from(r.off), 48000) })); await b.close(); })();
