// Sound tab, "Design to a target sound": the search on a space too large to run whole must get past its first short
// runs into the step that chooses what to try next. (2026-11-24: a line of that loop had been left behind a // comment,
// so every search that was not exhaustive stopped with "nx is not defined"; target_ui only searches a tiny space whole
// and never reached that step.) This test starts a search on the default, large space on the 40 mm grid, waits for the
// "designs tried so far" line that the next-step code writes, and fails if the search stops with an error instead.
//   node tests/targetpolicy_ui.js   (from web/)
const { chromium } = require('playwright');
const { settle } = require('./settle');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); const fails = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
  await pg.goto('file://' + process.cwd() + '/index.html#sound'); await pg.waitForTimeout(1200);
  await pg.selectOption('#tgt-preset', 'race'); await settle(pg);
  await pg.click('button[data-tgt="desc"]'); await settle(pg);
  // the default search space (not narrowed), the coarse grid to keep the short runs short, and no time limit in the way
  const space = await pg.evaluate(() => { const T = window.__tgt; window.__wsnd.WSND.dx = 0.04; T.TGT.opt.n = 6; T.TGT.opt.refine = false; return { lim: T.TGT.lim ? JSON.stringify(T.TGT.lim).length : 0 }; });
  await settle(pg);
  await pg.click('button[data-tgt="run"]');
  const t0 = Date.now();
  const end = await pg.waitForFunction(() => {
    const T = window.__tgt.TGT, msg = (T.msg && T.msg.t) || '', say = document.getElementById('panel-sound').innerText;
    if (/The search stopped|is not defined|ReferenceError/i.test(msg) || /The search stopped:/i.test(say)) return { bad: msg || 'stopped', why: 'error' };
    if (/designs tried so far/.test(say)) return { good: true, n: T.res && T.res.short ? T.res.short.length : 0, cand: T.res && T.res.nCand };
    if (!T.busy && T.res && T.res.stage === 'done') return { done: true, n: T.res.short ? T.res.short.length : 0, cand: T.res.nCand };
    return false;
  }, null, { timeout: 420000, polling: 1000 }).then(h => h.jsonValue()).catch(e => ({ bad: 'timed out after 7 minutes: ' + String(e).slice(0, 80) }));
  const secs = ((Date.now() - t0) / 1000).toFixed(0);
  ok(!end.bad, 'a search on the default (large) space does not stop with an error' + (end.bad ? ': “' + end.bad + '”' : '') + ' (' + secs + ' s)');
  ok(!!end.good || (!!end.done && end.cand > end.n), 'it reaches the step that chooses what to try next' + (end.good ? ' (the “designs tried so far” line is written; ' + end.n + ' short runs in)' : end.done ? ' (finished: ' + end.n + ' short runs of ' + end.cand + ' designs)' : ''));
  if (await pg.evaluate(() => window.__tgt.TGT.busy)) { await pg.click('button[data-tgt="cancel"]'); await settle(pg); }
  ok(await pg.evaluate(() => !window.__tgt.TGT.busy), 'Cancel stops it');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  await b.close(); console.log(fails.length ? fails.length + ' FAILED' : 'all pass'); process.exit(fails.length ? 1 : 0);
})();
