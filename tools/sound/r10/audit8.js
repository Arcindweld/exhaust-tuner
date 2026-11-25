// audit8.js (round ten, item 8) - read-only: usability audit three's ten "looked broken" items (docs/USABILITY_AUDIT_3_2026-11-24.md
// section 5), each by the audit's own steps, on a given page; prints what is seen for each. Items 2-4 run the target search
// with the "Quick" depth and stop it after the audit's times (about 110 s and 106 s).
//   PAGE=<abs page> ITEMS=1,5,6,7,8,9,10,2,4 node tools/sound/r10/audit8.js > tools/sound/r10/results/audit8.json
const { chromium } = require('playwright'), path = require('path');
const PAGE = path.resolve(process.env.PAGE || path.join(__dirname, '..', '..', '..', 'web', 'index.html'));
const ITEMS = (process.env.ITEMS || '1,5,6,7,8,9,10,2,4').split(',');
(async () => {
  const b = await chromium.launch(), out = {};
  const fresh = async w => { const ctx = await b.newContext({ viewport: { width: w, height: 900 } }), pg = await ctx.newPage(); pg.on('pageerror', e => console.error('page error', e.message));
    await pg.goto('file://' + PAGE + '#quick'); await pg.waitForTimeout(1500); return { ctx, pg }; };
  const chg = (pg, id, v) => pg.evaluate(async ([id, v]) => { const e = document.getElementById(id); if (!e) return false; if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.value === v || o.textContent.trim() === v || o.textContent.includes(v)); if (!o) return false; e.value = o.value; } else e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); await new Promise(r => setTimeout(r, 600)); return true; }, [id, v]);
  const pick = async (pg, cls, make, name) => { await chg(pg, 'v-mode', 'veh'); if (cls) await chg(pg, 'v-class', cls); if (make) await chg(pg, 'v-make', make); return chg(pg, 'v-pick', name); };
  const txt = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : null; }, sel);
  const go = async (pg, t) => { await pg.evaluate(t => { location.hash = t; }, t); await pg.waitForTimeout(900); };
  const waitIdle = pg => pg.waitForFunction(() => !window.__wsnd.WSND.busy, null, { timeout: 400000 });
  for (const it of ITEMS) { const t0 = Date.now(); let r = {};
    try {
      if (it === '1') { const { ctx, pg } = await fresh(400); await pick(pg, 'car', 'Chevrolet', '1967–69 Chevrolet Camaro SS 350 (L48)'); await go(pg, 'quick');
        const bt = await pg.$('button[data-start="hear"]') || null; const hb = await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /Hear a quick preview/.test(x.textContent)); if (b) { b.click(); return true; } return false; });
        await pg.waitForTimeout(1500); await waitIdle(pg); await pg.waitForTimeout(800);
        r = { clicked: hb, msg: await txt(pg, '#wsnd-msg'), notin: await txt(pg, '#wsnd-notin'), playing: await txt(pg, '#wsnd-playing') }; await ctx.close(); }
      if (it === '5') { const { ctx, pg } = await fresh(400); await go(pg, 'quick'); await pg.evaluate(() => window.scrollTo(0, 6000)); await pg.waitForTimeout(400);
        const tab = await pg.$('#tab-cross'); if (tab) await tab.click(); else await go(pg, 'crossover'); await pg.waitForTimeout(1200);
        r = await pg.evaluate(() => { const p = document.querySelector('section[role=tabpanel]:not([hidden])'); const intro = p && p.querySelector('p,.cap'); return { hash: location.hash, scrollY: Math.round(scrollY), panelTop: p ? Math.round(p.getBoundingClientRect().top + scrollY) : null, introY: intro ? Math.round(intro.getBoundingClientRect().top) : null, introText: intro ? intro.textContent.slice(0, 100) : null }; }); await ctx.close(); }
      if (it === '6') { const res = {}; for (const [cls, make, nm] of [['car', 'Chevrolet', '1967–69 Chevrolet Camaro SS 350 (L48)'], ['bike', 'Yamaha', '2014+ Yamaha MT-07']]) { const { ctx, pg } = await fresh(400); await pick(pg, cls, make, nm); await go(pg, 'sound');
          res[nm] = await pg.evaluate(() => { const p = document.getElementById('panel-sound').innerText; const g = re => (p.match(re) || [null])[0]; return { tile: g(/Drone near cruise[^\n]*\n?[^\n]*/), noDrone: g(/No drone expected[^\n]*/), noTone: g(/No tone crosses[^\n]*/), possible: g(/Drone is possible[^\n]*/), minor: g(/Minor risk[^\n]*/), notChecked: (p.match(/Not checked/g) || []).length }; }); await ctx.close(); } r = res; }
      if (it === '7') { const { ctx, pg } = await fresh(400); await pick(pg, 'car', 'Chevrolet', '1967–69 Chevrolet Camaro SS 350 (L48)'); await go(pg, 'quick');
        const sheet = await pg.evaluate(() => { const t = document.getElementById('panel-quick').innerText; return (t.match(/Built without catalytic converters[^\n]*/) || [null])[0]; });
        await go(pg, 'cats'); const cats = await pg.evaluate(() => { const t = document.getElementById('panel-cat').innerText; return (t.match(/Converters on this car[^\n]*/) || [null])[0]; });
        await go(pg, 'mufflers'); const bud = await txt(pg, '#m-bud-tab tr[data-k="cat"]');
        await go(pg, 'quick'); await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /Hear a quick preview/.test(x.textContent)); if (b) b.click(); }); await pg.waitForTimeout(1500); await waitIdle(pg); await pg.waitForTimeout(800);
        const m = (await txt(pg, '#wsnd-msg')) || '', ni = (await txt(pg, '#wsnd-notin')) || ''; r = { sheet, cats, bud, tooShort: /too short for the converter/.test(m + ni), msg: m.slice(0, 300) }; await ctx.close(); }
      if (it === '8') { const { ctx, pg } = await fresh(1280); await go(pg, 'cats'); const cats = await pg.evaluate(() => { const t = document.getElementById('panel-cat').innerText; return (t.match(/[0-9.]+ psi \([0-9.]+ kPa\)[^\n]{0,40}RPM/) || [null])[0]; });
        await go(pg, 'mufflers'); r = { cats, bud: await txt(pg, '#m-bud-tab tr[data-k="cat"]') }; await ctx.close(); }
      if (it === '9') { const { ctx, pg } = await fresh(400); await pick(pg, 'bike', 'Yamaha', '2014+ Yamaha MT-07'); await go(pg, 'quick');
        await pg.evaluate(() => { const b = document.getElementById('q-legal-run'); if (b) b.click(); }); await pg.waitForTimeout(1500);
        await pg.waitForFunction(() => !window.__legal.LEGAL.busy, null, { timeout: 600000 }); await pg.waitForTimeout(800);
        r = { tile: await txt(pg, '#q-legal'), real: await txt(pg, '#q-legal-real') }; await ctx.close(); }
      if (it === '10') { const { ctx, pg } = await fresh(1280); await chg(pg, 'v-mode', 'eng');
        r = await pg.evaluate(() => { const L = [...document.querySelectorAll('select')].map(s => [...s.options].map(o => o.textContent)).flat(); return { buick: L.filter(t => /Buick 455|GSX 455/.test(t)).slice(0, 3), sbcNamed: L.filter(t => /small-block Chevy/.test(t) && /455|396|427|440|454|426|400/.test(t)).slice(0, 5) }; }); await ctx.close(); }
      if (it === '2' || it === '4') { const { ctx, pg } = await fresh(1280); const bike = it === '2';
        if (bike) await pick(pg, 'bike', 'Yamaha', '2014+ Yamaha MT-07'); else await pick(pg, 'car', 'Chevrolet', '1967–69 Chevrolet Camaro SS 350 (L48)');
        await go(pg, 'sound'); const named = await chg(pg, 'tgt-named', bike ? '270° twin staccato' : 'Muscle: cross-plane V8 burble'); await pg.waitForTimeout(400);
        await pg.evaluate(() => { const b = document.querySelector('button[data-tgt="named"]'); if (b) b.click(); }); await pg.waitForTimeout(800); const dep = await chg(pg, 'tgt-depth', 'Quick');
        await pg.evaluate(() => { const b = document.querySelector('button[data-tgt="run"]'); if (b) b.click(); }); const samp = [];
        const until = bike ? 110 : 106; for (let s = 0; s < until; s += 5) { await pg.waitForTimeout(5000); const m = await pg.evaluate(() => { const g = id => { const e = document.getElementById(id); return e ? e.innerText : ''; }; const bar = document.querySelector('.prog[data-prog="tgt"]'); return { msg: g('tgt-msg').slice(0, 200), bar: bar ? bar.innerText.slice(0, 160) : '', best: (document.getElementById('panel-sound').innerText.match(/Best so far[^\n]*/) || [''])[0].slice(0, 200) }; }); if (s % 25 === 20 || s + 5 >= until) samp.push(Object.assign({ t: s + 5 }, m)); }
        await pg.evaluate(() => { const b = document.querySelector('button[data-tgt="cancel"]'); if (b) b.click(); }); await pg.waitForTimeout(2500);
        const now = await pg.evaluate(() => { const t = document.getElementById('panel-sound').innerText, i = t.indexOf('Your design now'); return i >= 0 ? t.slice(i, i + 600) : null; });
        r = { named, dep, samples: samp, designNow: now, bad: /-238|Infinity|NaN/.test(now || '') }; await ctx.close(); }
    } catch (e) { r = { err: e.message }; }
    r.secs = Math.round((Date.now() - t0) / 1000); out[it] = r; console.error(it, JSON.stringify(r).slice(0, 400)); }
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
