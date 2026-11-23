// the bundled engine-layer sets' calibration (cal.src: the model's tonal power 30 Hz - 3 kHz of the recorded engine's stock
// exhaust at its no-load idle, engCalSrc) under the round-5 sound against the model before it, from runcache.js caches:
// the shift to add to each set's cal.src so the layer keeps its measured balance against the orders of that exhaust
//   node tools/sound/snd5/calset.js BEFORE_rs660.json AFTER_rs660.json BEFORE_outback.json AFTER_outback.json
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), [rb, ra, ob, oa] = process.argv.slice(2);
(async () => { const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error(e.message));
  await pg.goto('file://' + path.join(ROOT, 'web', 'index.html') + '#sound'); await pg.waitForTimeout(900);
  await pg.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '..', 'round4', 'pagecases.js'), 'utf8') });
  const out = {};
  for (const [k, f, src] of [['rs660.before', rb, 'mass'], ['rs660.after', ra, process.env.AFTER_SRC || 'mass'], ['outback.before', ob, 'mass'], ['outback.after', oa, process.env.AFTER_SRC || 'mass']]) {
    const C = JSON.parse(fs.readFileSync(f, 'utf8'));
    out[k] = await pg.evaluate(([C, src]) => { const X = window.__wsnd; X.SND_L.src = src; const E = window.__r4.entries(C), w = E.find(e => (e.mode || 'idle') === 'idle');
      const R0 = X.sndPrep(w, C.dx, { fine: true }), s = X.engCalSrc(R0); X.SND_L.src = 'volume'; return { rpm: w.rpm, src: +s.toFixed(2) }; }, [C, src]); }
  out.shift = { rs660: +(out['rs660.after'].src - out['rs660.before'].src).toFixed(2), outback: +(out['outback.after'].src - out['outback.before'].src).toFixed(2) };
  console.log(JSON.stringify(out)); await b.close(); })();
