// "Hear my exhaust" end to end on the page's default design with the uneven-combustion run (20 cycles, 30 mm grid):
// the idle's sequence spliced round the blip, the caption (node tools/sound/irregular/e2e.js)
const { chromium } = require('playwright'), path = require('path');
(async () => { const b = await chromium.launch(), pg = await b.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#sound'); await pg.waitForTimeout(900);
  await pg.evaluate(() => { const X = window.__wsnd; X.WSND.dx = 0.03; X.SND_Q.n = 20; window.__played = null; const orig = X.wsndPlayList; });
  const t0 = Date.now(); await pg.click('button[data-wsnd="listen"]');
  await pg.waitForFunction(() => !window.__wsnd.WSND.busy && window.__wsnd.WSND.sets.length && window.__wsnd.WSND.lastInfo, null, { timeout: 1500000 });
  const r = await pg.evaluate(() => { const X = window.__wsnd, I = X.WSND.lastInfo, cap = document.getElementById('wsnd-seq-cap'); return { how: I.how, seq: I.seq, blip: I.blip && { tOpen: I.blip.tOpen, tEnd: I.blip.tEnd }, cap: cap && cap.textContent, msg: X.WSND.msg && X.WSND.msg.t }; });
  console.log(JSON.stringify(r, null, 1)); console.log('wall', ((Date.now() - t0) / 1000).toFixed(0), 's; page errors', errs.length ? errs : 'none'); await b.close(); })();
