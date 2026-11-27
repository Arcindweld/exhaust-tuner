// dump_system.js (muffler round one, item 3): load the page once (read-only, no sound run), pick a vehicle preset as the
// Quick tab does, and save the exhaust system "Hear my exhaust" would play: the automatic system (wsndAutoSys), its
// wave-model spec (wsndSpec) and the muffler's layout as the solver builds it (sndMufLayout), as JSON.
//   node tools/muffler/dump_system.js OUT.json "<make regex>" "<preset regex>" [car|bike]
// Needs playwright (as the round-sixteen harnesses). The JSON names no machine path.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const PAGE = path.resolve(__dirname, '..', '..', 'web', 'index.html');
const [out, makeRe, pickRe, cls] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error:', e.message));
  await pg.goto('file://' + PAGE + '#quick'); await pg.waitForTimeout(2500);
  const chg = async (id, v) => pg.evaluate(([id, v]) => { const e = document.getElementById(id); if (!e) throw new Error('no #' + id);
    if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.value === v || new RegExp(v).test(o.textContent)); if (!o) throw new Error('no option ' + v + ' in #' + id); e.value = o.value; } else e.value = v;
    e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, v]);
  await chg('v-mode', 'veh'); if (cls) await chg('v-class', cls); await chg('v-make', makeRe); await chg('v-pick', pickRe); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q);
    const val = id => { const e = document.getElementById(id); return e ? e.value : null; };
    let S = null, lay = null; try { S = X.wsndSpec(q, A.W ? { sys: A.W, whole: true } : { line: false, whole: true }); } catch (e) { S = { err: String(e) }; }
    try { const W = A.W; if (W && W.mufDims && typeof sndMufLayout === 'function') lay = sndMufLayout(W, W.mufDims, W.d); } catch (e) { lay = { err: String(e) }; }
    return { auto: { W: A.W, src: A.src, mufWhat: A.mufWhat, mufSay: A.mufSay, notIn: A.notIn }, spec: S && S.spec ? S.spec : S, notes: S && S.notes, layout: lay,
      tab: { 'm-dch': val('m-dch'), 'm-lch': val('m-lch'), 'm-tmain': val('m-tmain'), 'm-dp': val('m-dp'), 'm-len': val('m-len'), 'm-tail': val('m-tail'), 'm-nbaf': val('m-nbaf'), 'm-chlay': val('m-chlay') },
      cyl: q.cyl, cc: q.cc, idle: X.wsndListenRpms ? X.wsndListenRpms(q)[0] : null }; });
  fs.writeFileSync(out, JSON.stringify(R, null, 1)); console.log('wrote', path.basename(out), R.auto && R.auto.mufWhat); await b.close(); })();
