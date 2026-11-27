// tsearch15.js (round fifteen, item 5): tools/sound/r14/tsearch14.js unchanged but for this line and the output folder (tools/sound/r15/results).
// tsearch14.js (round fourteen, item 6b): the target search's full ranking on the 660 twin (the 2021-24 RS 660 preset), its
// own default space, options and cells, the race preset as the target (targettwin_ui's), searched whole on the page given:
// PAGE=<a copy of web/index.html at a commit> (the page before round thirteen, where the twin's 9,900 RPM top run failed, and
// the page after it, where it scores). Written: every design's place, id, family and score, the runs that failed, the time.
//   PAGE=<page> OUT=<name> node tools/sound/r14/tsearch14.js   -> tools/sound/r15/results/<name>.json (no path in it)
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(process.env.PAGE) + '#quick'); await pg.waitForTimeout(1500);
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(500); };
  await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', await pg.evaluate(() => [...document.getElementById('v-make').options].find(o => /^Aprilia$/.test(o.value)).value));
  await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /2021–24 Aprilia RS 660/.test(o.text)).value));
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(1500);
  const t0 = Date.now();
  await pg.evaluate(() => { const T = window.__tgt; T.TGT.target = T.tgtFromDesc(Object.assign({}, T.TGT.desc, T.TGT_PRESETS.race, { preset: 'race' })); T.tgtSearch(); });
  await pg.waitForFunction(() => !window.__tgt.TGT.busy, null, { timeout: 0, polling: 2000 });
  const R = await pg.evaluate(() => { const T = window.__tgt, L = T.TGT.res.list, X = T.TGT.res.X || {};
    return { dx: window.__wsnd.WSND.dx, X: { cyl: X.cyl, idle: X.idle, top: X.top, rpms: X.rpms || null }, n: L.length, list: L.map((c, i) => ({ place: i + 1, id: c.id, fam: c.fam, score: c.score && +c.score.total.toFixed(4), failed: !!(c.failed || (c.card && c.card.failed)) })) }; });
  R.secs = (Date.now() - t0) / 1000; fs.writeFileSync(path.join(__dirname, 'results', (process.env.OUT || 'tsearch14') + '.json'), JSON.stringify(R, null, 1));
  console.log('designs', R.n, 's', R.secs, 'top', R.list.slice(0, 5).map(c => c.id + ' ' + c.score).join(' | ')); await b.close(); })();
