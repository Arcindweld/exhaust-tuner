// spec18.js (round eighteen; spec16.js with the packing and the notes): write the played system's solver spec for a preset, as "Hear my exhaust" builds it (wsndSpec on the
// Sound tab's own system), and its blip plan's speeds, for the Node experiments (idle16.js). Numbers only in the output.
//   PAGE=web/index.html node tools/sound/r18/spec18.js OUT.json "<make regex>" "<preset regex>" [car|bike]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const PAGE_REL = process.env.PAGE || path.join('web', 'index.html'), PAGE = path.isAbsolute(PAGE_REL) ? PAGE_REL : path.join(ROOT, PAGE_REL);
const [out, makeRe, pickRe, cls] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error:', e.message));
  await pg.goto('file://' + PAGE + '#quick'); await pg.waitForTimeout(2500);
  const chg = async (id, v) => pg.evaluate(async ([id, v]) => { const e = document.getElementById(id); if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.value === v || new RegExp(v).test(o.textContent)); e.value = o.value; } else e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); await new Promise(r => setTimeout(r, 700)); }, [id, v]);
  await chg('v-mode', 'veh'); if (cls) await chg('v-class', cls); await chg('v-make', makeRe); await chg('v-pick', pickRe); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), parts = A.W ? { sys: A.W, whole: true, auto: true } : { line: false, whole: true, auto: true };
    const S = X.wsndSpec(q, parts); return { spec: S.spec, pack: S.pack || null, what: S.what || null, notes: S.notes || null, plan: X.wsndBlipPlan(q), cyl: q.cyl }; });
  fs.writeFileSync(out, JSON.stringify(R, null, 1)); console.log('wrote', path.basename(out)); await b.close(); })();
