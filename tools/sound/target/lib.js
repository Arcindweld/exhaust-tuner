// Helpers for the sound-target validation runs (docs/SOUND_TARGET_2026-11-22.md). Not a test. Run from web/.
const { chromium } = require('playwright');
async function open(opts) {
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  pg.on('pageerror', e => console.log('PAGE ERROR', e.message));
  await pg.goto('file://' + process.cwd() + '/index.html#quick'); await pg.waitForTimeout(1200);
  return { b, pg };
}
const chg = async (pg, id, v) => { await pg.selectOption('#' + id, v); await pg.waitForTimeout(250); };
// a stock vehicle from the Quick tab's picker, its head-to-tip length, then "Fill in every tab"
async function vehicle(pg, cls, re, sys) {
  await pg.evaluate(() => { location.hash = 'quick'; }); await pg.waitForTimeout(600);
  await chg(pg, 'v-mode', 'veh'); await chg(pg, 'v-class', cls);
  const v = await pg.evaluate(src => { const r = new RegExp(src); const o = [...document.getElementById('v-pick').options].find(o => r.test(o.text)); return o && o.value; }, re.source);
  if (!v) throw new Error('no vehicle ' + re); await chg(pg, 'v-pick', v);
  if (sys) { await pg.fill('#q-sys', String(sys)); await pg.dispatchEvent('#q-sys', 'input'); await pg.dispatchEvent('#q-sys', 'change'); await pg.waitForTimeout(300); }
  await pg.click('button[data-qapply]'); await pg.waitForTimeout(900);
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(800);
}
// run the search with the target already set; returns the ranked designs with their cards and scores
async function search(pg, o) {
  await pg.evaluate(o => { const T = window.__tgt.TGT; T.lim = o.lim || null; T.opt.n = o.n || 6; T.opt.refine = o.refine !== false; if (o.depth) T.opt.depth = o.depth; if (o.cruise) T.opt.cruise = o.cruise; if (o.pri) { T.pri = o.pri; } }, o);
  const t0 = Date.now(); await pg.evaluate(() => window.__tgt.tgtSearch());
  let last = '';
  for (;;) { await pg.waitForTimeout(4000); const s = await pg.evaluate(() => ({ busy: window.__tgt.TGT.busy, msg: window.__tgt.TGT.msg && window.__tgt.TGT.msg.t }));
    if (s.msg !== last) { console.log('  [' + ((Date.now() - t0) / 1000).toFixed(0) + ' s] ' + s.msg); last = s.msg; } if (!s.busy) break; }
  return summary(pg, Date.now() - t0);
}
async function summary(pg, ms) {
  return pg.evaluate(ms => { const R = window.__tgt.TGT.res, T = window.__tgt.TGT; if (!R) return null;
    const one = c => ({ id: c.id, fam: c.fam, words: c.words || window.__tgt.tgtWords(c, R.lays), refine: c.refine || null, total: c.score && c.score.total, parts: c.score && c.score.parts,
      rows: c.score && c.score.rows.map(r => ({ k: r.key, label: r.label, a: r.a, v: r.v, lo: r.b && r.b.lo, hi: r.b && r.b.hi, d: r.d, unit: r.unit })),
      card: c.card && { la: c.card.la, drone: c.card.drone, lvl: c.card.lvl, A: Object.fromEntries(Object.entries(c.card.anchors).map(([a, z]) => [a, { rpm: z.rpm, fF: z.fF, dom: z.dom, burble: z.burble, slope: z.slope, hf: z.hf, cent: z.cent, bal: z.bal }])) },
      scr: c.scrScore && c.scrScore.total });
    return { ms, X: R.X, t: R.t, nCand: R.nCand, nFam: R.nFam, nScreen: R.screen.length, nTried: R.nTried, nShortDone: R.short ? R.short.length : null, conv: R.conv, budget: R.budget, shortTop: R.short ? R.short.slice(0, 10).map(c => ({ words: c.words || window.__tgt.tgtWords(c, R.lays), s: c.sscore && c.sscore.total, dim: c.dim })) : null, cur: one(R.cur), list: R.list.map(one), target: T.target && { name: T.target.name, q: T.target.q } }; }, ms);
}
module.exports = { open, chg, vehicle, search, summary };
