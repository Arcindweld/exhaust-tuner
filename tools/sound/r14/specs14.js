// specs14.js (round fourteen, item 5b): the solver specs of a boxer four as the Sound tab plays it, built by the page's own
// wsndSpec: the 2004 Subaru Outback 2.5i (EJ251 SOHC) preset (Quick's vehicle picker; the owner's recorded car, whose measured
// order balance is the target search's boxer_rumble_uel), the Sound tab's own system (wsndAutoSys), every cylinder; once with
// "Primary lengths as built" blank (SND_Q.primDL null) and with two examples of unequal primaries (ASSUMED examples to show
// what the input does, not the factory's lengths): 'uel' cylinders 2 and 4 each 12 in (305 mm) longer (in the run's firing
// order, phases 0 / 180 / 360 / 540 by cylinder number, that alternates short and long: a pattern once a revolution);
// 'uel2' cylinders 3 and 4 each 12 in longer (two short, then two long: a pattern once a cycle, as an EJ's 1-3 / 2-4 pairs fire).
//   node tools/sound/r14/specs14.js   -> tools/sound/r14/results/specs14_boxer.json
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#quick'); await pg.waitForTimeout(1500);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(400); };
  await chg('v-mode', 'veh'); await chg('v-class', 'car');
  const mk = await pg.evaluate(() => [...document.getElementById('v-make').options].map(o => o.value).find(v => /Subaru/.test(v))); await chg('v-make', mk);
  await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /Outback 2\.5i/.test(o.text)).value)); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), out = { cyl: q.cyl, what: null, specs: {} };
    const one = (key, dl) => { const d0 = X.SND_Q.primDL; X.SND_Q.primDL = dl; try { const sp = X.wsndSpec(q, { sys: A.W, whole: true }); out.specs[key] = { spec: sp.spec, notes: sp.notes.filter(n => /Primary lengths/.test(n)) }; out.what = sp.what; } finally { X.SND_Q.primDL = d0; } };
    one('equal', null); one('uel', [0, 12 * 0.0254, 0, 12 * 0.0254]); one('uel2', [0, 0, 12 * 0.0254, 12 * 0.0254]); return out; });
  fs.writeFileSync(path.join(__dirname, 'results', 'specs14_boxer.json'), JSON.stringify(R));
  console.log(R.cyl, R.what, JSON.stringify(R.specs.uel.notes), JSON.stringify(R.specs.equal.spec.opt.phases), R.specs.uel.spec.exhaust.per_cyl.map(s => s.map(g => +g.L.toFixed(3)).join('+')).join(' | '));
  await b.close(); })();
