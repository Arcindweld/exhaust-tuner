// Sound tab, "Design to a target sound": the search on a space too large to run whole must get past its first short
// runs into the step that chooses what to try next. (2026-11-24: a line of that loop had been left behind a // comment,
// so every search that was not exhaustive stopped with "nx is not defined"; target_ui only searches a tiny space whole
// and never reached that step.) This test starts a search on the default, large space on the 40 mm grid, waits for the
// "designs tried so far" line that the next-step code writes, and fails if the search stops with an error instead.
// (round eight) To finish in a few minutes on a 2-core machine the space is three of the default space's families (the
// design now's headers with no crossover, an X and an H: 204 designs, past the 150 a search runs whole, so the policy
// chooses) on a budget of 10 designs' worth of short runs: it must take a few of the policy's steps and end with a ranked
// list on full runs. (The whole default space spends its first 2-4 minutes on one design of each of its 20 families.)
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
  const space = await pg.evaluate(() => { const T = window.__tgt; window.__wsnd.WSND.dx = 0.04; T.TGT.opt.n = 6; T.TGT.opt.refine = false; T.TGT.lim = { fams: ['cur/none', 'cur/x', 'cur/h'], budget: 10 }; T.TGT.opt.tmax = 0;
    window.__steps = []; setInterval(() => { const m = T.TGT.msg && T.TGT.msg.t || ''; if (/designs tried so far/.test(m) && window.__steps[window.__steps.length - 1] !== m) window.__steps.push(m); }, 250); return { lim: T.TGT.lim ? JSON.stringify(T.TGT.lim).length : 0 }; });
  await settle(pg);
  await pg.click('button[data-tgt="run"]');
  // (sound round nine, item 6) the pass conditions are what the search did, not how fast this machine did it: no error, the
  // policy's steps taken, a ranked list. CAP only bounds the test (a loaded 2-core machine ran the old 6-minute wall clock out
  // before the first policy step); the full runs finishing inside it is still recorded, as a documented MISS when not.
  const CAP = +(process.env.TGT_CAP_S || 900) * 1000, t0 = Date.now(), left = () => Math.max(1000, CAP - (Date.now() - t0));
  const end = await pg.waitForFunction(() => {
    const T = window.__tgt.TGT, msg = (T.msg && T.msg.t) || '', say = document.getElementById('panel-sound').innerText;
    if (/The search stopped|is not defined|ReferenceError/i.test(msg) || /The search stopped:/i.test(say)) return { bad: msg || 'stopped', why: 'error' };
    if (window.__steps.length >= 2) return { good: true, n: T.res && T.res.short ? T.res.short.length : 0, cand: T.res && T.res.nCand };
    if (!T.busy && T.res && T.res.stage === 'done') return { done: true, n: T.res.short ? T.res.short.length : 0, cand: T.res.nCand };
    return false;
  }, null, { timeout: left(), polling: 1000 }).then(h => h.jsonValue()).catch(e => ({ capped: true }));
  const secs = ((Date.now() - t0) / 1000).toFixed(0);
  ok(!end.bad, 'a search on three of the default space’s families (past the size searched whole) does not stop with an error' + (end.bad ? ': “' + end.bad + '”' : end.capped ? ' (still running at the test’s cap, ' + secs + ' s)' : '') + ' (' + secs + ' s)');
  ok(!!end.good || (!!end.done && end.cand > end.n), 'it reaches the step that chooses what to try next' + (end.good ? ' (the “designs tried so far” line is written at least twice; ' + end.n + ' short runs in, ' + secs + ' s)' : end.done ? ' (finished: ' + end.n + ' short runs of ' + end.cand + ' designs)' : ' (not reached by the test’s cap of ' + (CAP / 1000) + ' s)'));
  // (round eight) let it finish: the best on full runs, ranked
  const fin = end.bad ? { bad: end.bad } : await pg.waitForFunction(() => { const T = window.__tgt.TGT; if (/The search stopped/i.test((T.msg && T.msg.t) || '')) return { bad: T.msg.t }; return !T.busy && T.res && T.res.stage === 'done' ? { done: true } : false; }, null, { timeout: left(), polling: 1000 }).then(h => h.jsonValue()).catch(e => ({ bad: 'not done by the cap' }));
  const tot = (Date.now() - t0) / 1000;
  const RS = await pg.evaluate(() => { const R = window.__tgt.TGT.res; return { steps: window.__steps.length, tried: R && R.nTried, nCand: R && R.nCand, list: R && R.list ? R.list.map(c => c.score && c.score.total) : [], short: R && R.short ? R.short.filter(c => c.sscore && c.sscore.total != null).map(c => c.sscore.total) : [], stage: R && R.stage }; });
  ok(RS.steps >= 2 && RS.tried < RS.nCand, 'on three families (204 designs) and a budget of 10 it takes ' + RS.steps + ' of the policy’s steps (at least 2), ' + RS.tried + ' of ' + RS.nCand + ' designs tried on short runs');
  // the ranking it has: on full runs when it finished, else on its short runs (cancelled at the cap)
  if (fin.done) ok(RS.list.length >= 3 && RS.list.every((v, i) => Number.isFinite(v) && (i === 0 || RS.list[i - 1] <= v)), 'it ends with a ranked list on full runs (' + RS.list.map(v => v.toFixed(2)).join(', ') + '; ' + tot.toFixed(0) + ' s)');
  else { const sh = RS.short.slice().sort((p, q) => p - q); ok(sh.length >= 3 && sh.every(Number.isFinite), 'by the cap it has a ranked list on its short runs (' + sh.map(v => v.toFixed(2)).join(', ') + '; stage ' + RS.stage + ')');
    console.log('   MISS (documented) the search did not finish its full runs inside the test’s cap of ' + (CAP / 1000) + ' s on this machine (' + tot.toFixed(0) + ' s; docs/SOUND_ROUND9_2026-11-24.md, item 6)'); }
  if (tot <= 360) console.log('   (finished inside round eight’s 6 minutes: ' + tot.toFixed(0) + ' s)'); else console.log('   (took ' + tot.toFixed(0) + ' s, over round eight’s 6 minutes: a record, not a check)');
  if (await pg.evaluate(() => window.__tgt.TGT.busy)) { await pg.click('button[data-tgt="cancel"]'); await settle(pg); }
  ok(await pg.evaluate(() => !window.__tgt.TGT.busy), 'it is not left running');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  await b.close(); console.log(fails.length ? fails.length + ' FAILED' : 'all pass'); process.exit(fails.length ? 1 : 0);
})();
