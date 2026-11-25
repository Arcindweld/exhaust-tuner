// tgtfirst.js (round eleven, item 2) - the target search's time to its first designs on this computer, and what the bar and its
// label said meanwhile. Usability audit three, section 5, item 4: Quick depth, a named target. CASE v8: the default page (the
// default V8), "Muscle: cross-plane V8 burble"; CASE twin: the 2021-24 660 twin preset, "270° twin staccato". Every second:
// elapsed s, the search's stage, the design now's full runs done, designs with short runs scored (R.short), the bar's percent
// and label. "First designs" = the first design scored on short runs (the first entry under "Best so far").
//   PAGE=<abs page> CASE=v8|twin OUT=<file> [TMAX=s] node tools/sound/r11/tgtfirst.js
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(process.env.PAGE || path.join(__dirname, '..', '..', '..', 'web', 'index.html')) + '#quick'); await pg.waitForTimeout(1500);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(400); };
  const CASE = process.env.CASE || 'v8';
  if (CASE === 'twin') { await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', 'Aprilia');
    await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /2021–24 Aprilia RS 660/.test(o.text)).value)); }
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(1500);
  const named = CASE === 'twin' ? 'twin_270_staccato' : 'muscle_crossplane';
  const st = await pg.evaluate(named => { const T = window.__tgt, X = window.__wsnd; X.simInpRefresh(); const q = X.simInp();
    const t = T.tgtFromNamed(named, T.TGT.opt.mx, q ? q.cyl / 2 : 4); if (!t) return { err: 'no target' }; T.TGT.target = T.tgtConstrain(t); T.TGT.opt.depth = 'quick'; T.tgtSearch(); return { ok: true, cyl: q && q.cyl }; }, named);
  const t0 = Date.now(), log = [], TMAX = +(process.env.TMAX || 900); let first = null;
  for (;;) { await pg.waitForTimeout(1000);
    const r = await pg.evaluate(() => { const T = window.__tgt, R = T.TGT.res, live = document.querySelector('.prog[data-prog="tgt"]'), pc = live ? (live.innerText.match(/(\d+) %/) || [])[1] : null;
      return { busy: T.TGT.busy, stage: R && R.stage, cur: !!(R && R.t && R.t.cur), short: R && R.short ? R.short.length : 0, bar: live ? live.innerText.replace(/\s+/g, ' ').trim().slice(0, 300) : null, pct: pc != null ? +pc : null }; });
    const e = (Date.now() - t0) / 1000; r.t = +e.toFixed(1); log.push(r);
    if (first == null && r.short > 0) { first = e; console.error('first design at', e.toFixed(0), 's'); }
    if ((first != null && e > first + 5) || !r.busy || e > TMAX) break; }
  const runs = await pg.evaluate(() => [...window.__tgt.TGT.cache.values()].map(e => ({ rpm: e.rpm, ms: e._ms, nc: e._nc, short: !!e._short, pMap: e.pMap ? Math.round(e.pMap / 1000) : null })));
  await pg.evaluate(() => { const T = window.__tgt; T.TGT.tok++; (T.TGT.workers || []).forEach(w => { try { w.terminate(); } catch (e) {} }); T.TGT.busy = false; });
  const said = log.map(x => (x.bar || '').match(/first designs in about (\d+) min/)).filter(Boolean).map(m => +m[1]);
  // (the page after round eleven: 'the first designs take N s|about N min on this computer')
  const said11 = log.map(x => { const m = (x.bar || '').match(/first designs take (about )?(\d+) (s|min)/); return m ? { t: x.t, s: m[3] === 'min' ? 60 * +m[2] : +m[2] } : null; }).filter(Boolean);
  const out = { CASE, named, start: st, first_s: first, stated_min_first: said.length ? said[0] : null, stated11: said11, stated_min_all: [...new Set(said)], runs, log };
  fs.writeFileSync(path.join(__dirname, 'results', process.env.OUT || ('tgtfirst_' + CASE + '.json')), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ CASE, first_s: first, stated: out.stated_min_all })); await b.close(); })();
