// Round fourteen (docs/ROUND14_2026-11-26.md): one check group per change; the ones marked (standing) are regression checks of
// behaviour the round measured and kept, so they pass on the page before the round too.
//   piston   4a  a sealed, unfired cylinder (no valve lift, no wall heat) motored at 3,000 RPM on 20 mm cells: its IMEP is zero
//                to rounding (under 1 Pa; it read 1,756 Pa before the piston's work took the mean of the step's start and end
//                pressures)
//   pipe     4b  (standing) a closed-open pipe's note, 0.5 m (19.7 in) of 50 mm (1.97 in) at 700 K on 20 mm cells, within 1 cent of
//                c / (4 (L + 0.61 a)) (measured 0.03 cents at the cars' Courant number, tools/sound/r14/results/pipe14.json)
//   header   5a  (standing) a single cylinder's header doubled at the same RPM: the firing pitch holds within 0.5 % (a two-cycle record's resolution) and at least
//                one third-octave band moves by more than 2 dB
//   primdl   5b  "Primary lengths as built" applies on a spec whose cylinders share one collector (the 2004 Outback boxer
//                four): each cylinder its own primary, the note names the lengths (before: "left out")
//   gridnote 1   the Sound tab's level table and the target search's results say the cells they are worked on, both units,
//                and what finer cells are worth at load
//   node tests/r14_ui.js index.html [part ...]   (from web/)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { settle } = require('./settle');
const PAGE = path.resolve(process.argv[2] || 'index.html');
const ONLY = process.argv.slice(3);
const want = k => !ONLY.length || ONLY.includes(k);
const JOBS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'wave_jobs.json'), 'utf8'));
(async () => {
  const b = await chromium.launch();
  const fails = []; let pass = 0;
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (c) pass++; else fails.push(m); };
  const fresh = async (hash) => { const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await ctx.newPage();
    pg.on('pageerror', e => ok(false, 'page error: ' + e.message));
    await pg.goto('file://' + PAGE + '#' + (hash || 'quick')); await settle(pg); return { ctx, pg }; };
  const e1 = JOBS[0].job.variants[0].spec.e;

  // ---------- 4a: the piston's work in a sealed cylinder ----------
  if (want('piston')) {
    const { ctx, pg } = await fresh('quick');
    const R = await pg.evaluate(e1 => { const WS = window.__sim.WS, e = JSON.parse(JSON.stringify(e1)); e.liftIn = 0; e.liftEx = 0; e.woschni = false; e.dead = [0];
      const eng = WS.makeEngine(e, { segs: [{ L: 0.3, d0: 0.05, d1: 0.05 }], Tw: 320 }, { segs: [{ L: 0.5, d0: 0.0445, d1: 0.0445 }], Tw: 700, chambers: [] }, { phases: [0] });
      const r = WS.runSpeed(eng, { rpm: 3000, cycles: 3, dx: 0.02 }); return r.history.map(h => h.imep); }, e1);
    const last = R[R.length - 1];
    ok(Math.abs(last) < 1, 'piston: a sealed unfired cylinder at 3,000 RPM gives zero net work to rounding (IMEP ' + last.toExponential(2) + ' Pa; it was 1,756 Pa)');
    await ctx.close();
  }

  // ---------- 4b: a closed-open pipe's note (standing) ----------
  if (want('pipe')) {
    const { ctx, pg } = await fresh('quick');
    const R = await pg.evaluate(() => { const WS = window.__sim.WS, GAM = WS.GAM, RG = WS.RG, G1 = GAM - 1, PA = WS.PATM, T0 = 700, R0 = PA / (RG * T0), C0 = Math.sqrt(GAM * PA / R0), d = 0.05, a = d / 2, L = 0.5, dx = 0.02;
      const A = Math.PI / 4 * d * d, P = WS.makePipe({ L, dx, area: () => A, T0, Tw: T0 }); P.slope = WS.LIMITERS.mc; WS.prim(P);
      for (let i = 0; i < P.n; i++) { const x = (i + 0.5) * P.dx, dp = 100 * Math.exp(-Math.pow(x / 0.05, 2)); P.q1[i] += dp / (C0 * C0) * P.A[i]; P.q3[i] += dp / G1 * P.A[i]; }
      P.left = WS.wallEnd(-1); P.right = WS.openEnd(+1, PA, T0, 1, 'unflanged'); const dt = 0.34 * P.dx / C0, y = [], tt = []; let t = 0;
      while (t < 0.6) { WS.prim(P); WS.stepPipe(P, dt); y.push(P.p[0] - PA); tt.push(t); t += dt; }
      const fa = C0 / (4 * (L + 0.61 * a)), n = y.length, W = i => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1));
      const mag = f => { let re = 0, im = 0; const w = 2 * Math.PI * f; for (let i = 0; i < n; i++) { const v = y[i] * W(i); re += v * Math.cos(w * tt[i]); im += v * Math.sin(w * tt[i]); } return Math.hypot(re, im); };
      let best = 0, fb = fa; const st = fa * 0.0005; for (let f = fa * 0.9; f <= fa * 1.1; f += st) { const m = mag(f); if (m > best) { best = m; fb = f; } }
      const m0 = mag(fb - st), m1 = mag(fb), m2 = mag(fb + st), fm = fb + st * 0.5 * (m0 - m2) / (m0 - 2 * m1 + m2); return { fm, fa, cents: 1200 * Math.log2(fm / fa) }; });
    ok(Math.abs(R.cents) < 1, 'pipe: a 0.5 m (19.7 in) closed-open pipe on 20 mm (0.8 in) cells sounds ' + R.fm.toFixed(2) + ' Hz against ' + R.fa.toFixed(2) + ' Hz (' + R.cents.toFixed(2) + ' cents; bound 1 cent)');
    await ctx.close();
  }

  // ---------- 5a: double the header, same RPM (standing) ----------
  if (want('header')) {
    const { ctx, pg } = await fresh('quick');
    const R = await pg.evaluate(e1 => { const WS = window.__sim.WS, X = window.__wsnd, RHO0 = 101325 / (287.05 * 298.15), rpm = 6000;
      const mk = Lh => ({ e: e1, intake: { segs: [{ L: 0.3, d0: 0.05, d1: 0.05 }], Tw: 320 }, exhaust: { segs: [{ L: Lh, d0: 0.0445, d1: 0.0445, primary: true }, { L: 0.5, d0: 0.0445, d1: 0.0445 }], Tw: 700, chambers: [] }, opt: { phases: [0], endRad: 'unflanged', wallLoss: true, limiter: 'mc' } });
      const read = s => { const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), y = X.wsndSpeedRun(WS, eng, rpm, { load: 'wot', dx: 0.02 }, null).y; if (y.broken) return null;
        const rec = y.rec, o = rec.outs[0]; let sm = 0, su = 0; for (let i = 0; i < o.mdot.length; i++) { sm += o.mdot[i]; su += o.rho[i] * o.u[i]; } const A = sm / su, raw = o.u.map(u => RHO0 * A * u);
        const t = rec.time, T = t[t.length - 1] - t[0], M = 4096, ys = new Float64Array(M); let j = 0; for (let i = 0; i < M; i++) { const ti = t[0] + T * i / (M - 1); while (j < t.length - 2 && t[j + 1] < ti) j++; const w = (ti - t[j]) / ((t[j + 1] - t[j]) || 1); ys[i] = raw[j] + w * (raw[j + 1] - raw[j]); }
        let mu = 0; for (const v of ys) mu += v / M; for (let i = 0; i < M; i++) ys[i] -= mu; const dtS = T / (M - 1), fF = rpm / 120, Wn = i => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (M - 1));
        const mag = f => { let re = 0, im = 0; const w = 2 * Math.PI * f * dtS; for (let i = 0; i < M; i++) { const v = ys[i] * Wn(i); re += v * Math.cos(w * i); im += v * Math.sin(w * i); } return Math.hypot(re, im); };
        let best = -1, fb = fF; const st = fF * 0.001; for (let f = 0.75 * fF; f <= 1.25 * fF; f += st) { const m = mag(f); if (m > best) { best = m; fb = f; } }
        const m0 = mag(fb - st), m1 = mag(fb), m2 = mag(fb + st), pitch = fb + st * 0.5 * (m0 - m2) / (m0 - 2 * m1 + m2);
        const bands = []; for (let n = 17; n <= 34; n++) { const fc = Math.pow(10, n / 10); let e = 0; for (let k = 1; k * fF <= 2900; k++) { const f = k * fF; if (f < fc / Math.pow(2, 1 / 6) || f >= fc * Math.pow(2, 1 / 6)) continue; let re = 0, im = 0; for (let i = 0; i < M; i++) { const ph = 2 * Math.PI * f * dtS * i; re += ys[i] * Math.cos(ph); im += ys[i] * Math.sin(ph); } e += (re * re + im * im) * f * f; } bands.push(e > 0 ? 10 * Math.log10(e) : null); }
        return { pitch, fF, bands }; };
      const A = read(mk(0.5)), B = read(mk(1.0)); if (!A || !B) return null;
      const d = A.bands.map((v, i) => v != null && B.bands[i] != null ? B.bands[i] - v : 0); return { pA: A.pitch, pB: B.pitch, fF: A.fF, maxMove: Math.max(...d.map(Math.abs)), n2: d.filter(v => Math.abs(v) > 2).length }; }, e1);
    ok(R && Math.abs(R.pB / R.pA - 1) < 0.005 && Math.abs(R.pA / R.fF - 1) < 0.005, 'header: doubling a single\'s header (0.5 to 1.0 m, 19.7 to 39.4 in) at 6,000 RPM keeps the firing pitch (' + (R ? R.pA.toFixed(2) + ' and ' + R.pB.toFixed(2) + ' Hz against ' + R.fF.toFixed(2) : 'no run') + ')');
    ok(R && R.n2 >= 1, 'header: and the tone changes: ' + (R ? R.n2 + ' third-octave bands move more than 2 dB (the most ' + R.maxMove.toFixed(1) + ' dB)' : 'no run'));
    await ctx.close();
  }

  // ---------- 5b: primary lengths as built on a one-collector spec ----------
  if (want('primdl')) {
    const { ctx, pg } = await fresh('quick');
    const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, [id, String(v)]); await settle(pg); };
    await chg('v-mode', 'veh'); await chg('v-class', 'car');
    await chg('v-make', await pg.evaluate(() => [...document.getElementById('v-make').options].map(o => o.value).find(v => /Subaru/.test(v))));
    await chg('v-pick', await pg.evaluate(() => [...document.getElementById('v-pick').options].find(o => /Outback 2\.5i/.test(o.text)).value));
    const R = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), d0 = X.SND_Q.primDL; X.SND_Q.primDL = [0, 0, 0.3048, 0.3048];
      try { const sp = X.wsndSpec(q, { sys: A.W, whole: true }), pc = sp.spec.exhaust.per_cyl; return { n: pc ? pc.length : 0, L: pc ? pc.map(s => (s || sp.spec.exhaust.segs).reduce((a, g) => a + g.L, 0)) : [], note: sp.notes.filter(t => /Primary lengths/.test(t)).join(' ') }; } finally { X.SND_Q.primDL = d0; } });
    ok(R.n === 4 && Math.abs(R.L[2] - R.L[0] - 0.3048) < 1e-9 && Math.abs(R.L[3] - R.L[1] - 0.3048) < 1e-9, 'primdl: on the 2004 Outback (one collector) every cylinder gets its own primary, 3 and 4 longer by 12 in (305 mm) (' + R.L.map(v => v.toFixed(3)).join(' / ') + ' m)');
    ok(/#3 \+12\.00 in \(305 mm\)/.test(R.note) && !/left out/.test(R.note), 'primdl: the note names the lengths in both units (' + R.note.slice(0, 140) + ')');
    await ctx.close();
  }

  // ---------- 1: the cells, said beside the played levels and the target search's scores ----------
  if (want('gridnote')) {
    const { ctx, pg } = await fresh('quick');
    await pg.evaluate(() => { const b = document.querySelector('button[data-start="hear"]'); if (b) b.click(); });
    await pg.waitForFunction(() => window.__wsnd.WSND.sets.length && !window.__wsnd.WSND.busy, null, { timeout: 300000 }); await settle(pg);
    await pg.evaluate(() => { location.hash = 'sound'; }); await settle(pg);
    const t = await pg.evaluate(() => (document.getElementById('wsnd-gridnote') || {}).textContent || '');
    const re = /Worked on 20 mm \(0\.8 in\) cells: at full or part throttle finer cells read these levels about 0\.5 to 1 dB higher/;
    ok(re.test(t), 'gridnote: the Sound tab’s level table says its cells and their worth at load (' + t.slice(0, 160) + ')');
    const g = await pg.evaluate(() => { const T = window.__tgt.TGT, X = window.__wsnd, s0 = T.res, t0 = T.target; T.target = T.target || { preset: 'test' };
      T.res = { stage: 'done', list: [], cur: {}, X: {}, screen: [], nCand: 0, nFam: 0, nTried: 0, t: {} };
      try { const div = document.createElement('div'); div.innerHTML = X.tgtResHtml(); const e = div.querySelector('#tgt-gridnote'); return e ? e.textContent : ''; } catch (err) { return 'error: ' + err.message; } finally { T.res = s0; T.target = t0; } });
    ok(re.test(g), 'gridnote: the target search’s results say the same beside the scores (' + g.slice(0, 120) + ')');
    await ctx.close();
  }

  await b.close();
  console.log(fails.length ? 'FAILS ' + fails.length + ' (' + pass + ' passed)' : 'ALL PASS (' + pass + ')');
  process.exit(fails.length ? 1 : 0);
})();
