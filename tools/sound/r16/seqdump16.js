// seqdump16.js (round sixteen, item 1-0): the solver's own tip signal at idle, as "Hear my exhaust" gets it. Runs only the idle part
// of "Hear my exhaust" (the settled no-load idle and its cycle-by-cycle run) for one preset through the page's own wsndJob, then
// writes: the cycle-by-cycle run's tip source on its angle grid (SND_SEQ.NF points a cycle, every simulated cycle after the
// cross-fade's, before the loop is made), each cycle's speed, and the settled idle run's own recorded cycles (the tip's mass flow on
// the solver's steps, with their crank angles). For seqan16.py.
//   ET_SEQ: JSON merged into SND_SEQ (the cycle sequence's settings) before the run.
//   PAGE=web/index.html ET_DX=0.02 node tools/sound/r16/seqdump16.js OUT.json "<make regex>" "<preset regex>" [car|bike]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const PAGE_REL = process.env.PAGE || path.join('web', 'index.html'), PAGE = path.isAbsolute(PAGE_REL) ? PAGE_REL : path.join(ROOT, PAGE_REL);
const [out, makeRe, pickRe, cls] = process.argv.slice(2); const DX = +(process.env.ET_DX || 0.02);
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error:', e.message));
  await pg.goto('file://' + PAGE + '#quick'); await pg.waitForTimeout(2500);
  const chg = async (id, v) => pg.evaluate(async ([id, v]) => { const e = document.getElementById(id); if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.value === v || new RegExp(v).test(o.textContent)); e.value = o.value; } else e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); await new Promise(r => setTimeout(r, 700)); }, [id, v]);
  await chg('v-mode', 'veh'); if (cls) await chg('v-class', cls); await chg('v-make', makeRe); await chg('v-pick', pickRe); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(1500);
  const t0 = Date.now();
  const R = await pg.evaluate(([dx, SEQOV]) => new Promise(res => { const X = window.__wsnd; X.WSND.dx = dx; Object.assign(X.SND_SEQ, SEQOV); X.simInpRefresh(); const q = X.simInp();
    const A = X.wsndAutoSys(q), parts = A.W ? { sys: A.W, whole: true, auto: true } : { line: false, whole: true, auto: true }, pl = X.wsndBlipPlan(q);
    // the page's own raw sequence, kept before sndSeqBuild loops it
    const B0 = X.sndSeqBuild; let raw = null;
    X.wsndJob([{ key: 'idle', label: 'Your exhaust', parts, rpms: [pl.idle], load: 'none', mode: 'idle', seq: X.wsndSeqWant(q, parts, pl.idle) }], sets => {
      const w = sets[0].runs.find(r => r.seq), S = w && w.seq;
      res({ rpm: pl.idle, NF: S ? S.NF : null, n: S ? S.n : null, xf: S ? S.xf : null, y: S ? Array.from(S.y) : null, seqRpm: S ? Array.from(S.rpm) : null,
        plain: (() => { try { const WS = X.WS, Sp = X.wsndSpec(q, parts).spec, eng = WS.makeEngine(Sp.e, Sp.intake, Sp.exhaust, Sp.opt), pIn = S && S.stats && S.stats.pIn > 0 ? S.stats.pIn : w.pMap;
          // the same idle with every cycle the same (no cycle-to-cycle burn variation): the solver's own repeatability
          const o = X.wsndSpeedRun(WS, eng, pl.idle, { dx, load: 'fixed', pFix: pIn }, null); const y = WS.runSpeed(eng, { rpm: pl.idle, cycles: 13, dx, state: o.y.state, record: true, recordCycles: 12, pIn });
          return { pIn, angle: Array.from(y.rec.angle), time: Array.from(y.rec.time), mdot: y.rec.outs.map(o => Array.from(o.mdot)) }; } catch (e) { return { err: e.message }; } })(),
        cyc: w ? Array.from(w.cyc || []) : null, cycF: w && w.cycF ? Array.from(w.cycF) : null, keys: w ? Object.keys(w) : [], stats: S ? S.stats : null }); }, { rpms: [pl.idle], load: 'none' }); }), [DX, JSON.parse(process.env.ET_SEQ || '{}')]);
  R.secs = (Date.now() - t0) / 1000; R.dx = DX; R.page = PAGE_REL.split(path.sep).join('/');
  fs.writeFileSync(out, JSON.stringify(R)); console.log('wrote', path.basename(out), 'secs', R.secs.toFixed(0), 'NF', R.NF, 'n', R.n, 'keys', R.keys.join(','));
  await b.close(); })();
