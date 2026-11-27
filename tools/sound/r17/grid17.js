// grid17.js (round seventeen, the source question): tools/sound/r15/grid15.js unchanged but for SRC (SND_L.src set before the runs: 'volume'
// plays and reads the tip's volume flow rho0 u A, Jones and Brown; 'mass' the default) and its output folder (tools/sound/r17/results).
// grid15.js (round fifteen, item 1a): tools/sound/r14/grid14.js unchanged but for these two lines, the output folder (tools/sound/r15/results) and one more
// field, `panel`, and MDX=1: the run's own cells passed to wsndEntry as the page's wsndJob passes them (m.dx = job.dx); without it
// (grid12.js, grid14.js and this script's first 5 mm runs, grid15_5.json) wsndEntry took the Sound tab's 20 mm, so a finer run's panel
// hold stopped at the 20 mm cells' limit (KX in `panel`). `panel`: the panel's own hold split by harmonic (legalLevel's rows: o the half order, f Hz, L dB at the test point with the ground term g; aw the A-weighting), its grid limit KX, and the jet's la.
// grid14.js (round fourteen, item 1): tools/sound/r12/grid12.js unchanged but for these lines and the output folder (tools/sound/r14/results).
// PAGE: the page as it is, or a copy with patches14.js 'taylor' applied (mixpage14.js makes it); the results hold no path.
// grid12.js (round twelve, item 3): round eleven's bikecan.js unchanged but for this header and la_raw (the panel's hold unrounded), used for the grid study (VARS with
// dx 0.01 / 0.005 / 0.0025 per can, and PICK=none with sys for the V8 street cases); la_page is the panel's hold (legalSpl /
// legalLevel: every resolved harmonic and the jet since round eleven). Below, round eleven's header:
// bikecan.js (round eleven, item 1) - which part of the modelled bike silencer takes the level down, one change at a time.
// The 2021-24 660 twin preset, no load at the type-approval test speed (default 5,250 RPM), the street panel's own level
// (legalSpl / legalLevel: 0.5 m (20 in) at 45 deg from one outlet, two-ray ground, A-weighted; half orders 0.5-12 only), and
// beside it the same arithmetic carried over every harmonic the run's fine cycle holds (SND_NF points a cycle), in
// third-octave bands, A-weighted contributions at the test point; the tip's jet (the page's Lighthill term, wamLevels' law,
// its spectrum the page's jetNoise shape) at the test point; the packing filter's extra loss per band at the run's own gas
// temperature and core Mach number (sndPackAt); the solver's grid limit (sndLimit: 8 cells a wavelength).
// Variants (VARS, a JSON list; each {name, loud, dx, k, por, dh, tw, rho, fib, pack:'run'|'off'|'car', open, rpm}):
//   k: the volume rule's multiple of the displacement (the page: 12 / 10 / 8 / 5 / 3.5 for How loud 1-5), the can rebuilt
//      by the page's own rule (wsndAutoSys bikeV: the listed can's height, else 100 mm, across; 250-500 mm long);
//   nocan: the line with the can replaced by pipe of its length; por, dh, tw: the core (0-1, mm, mm); rho: packing density kg/m3 (0 = bare); pack 'car': the round-two filter (the
//      Mufflers tab's design temperature, no flow); open: no line (the open headers).
//   ctype: the Cats tab's converter type (set and left set for the variants after it); cat: SND_Q.cat for the spec ('on' a converter from the Cats tab's substrate where the page allows it).
//   sys: a whole line object merged over the page's (with PICK=none: the default page, no vehicle picked; rpm the speed).
//   PAGE=<abs page> VARS='[...]' OUT=<file> [PICK=none] node tools/sound/r11/bikecan.js
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(process.env.PAGE || path.join(__dirname, '..', '..', '..', 'web', 'index.html')) + '#quick'); await pg.waitForTimeout(1500);
  if (process.env.SRC) await pg.evaluate(v => { window.__wsnd.SND_L.src = v; }, process.env.SRC);   // (round seventeen) SRC=volume: the tip's volume flow as the source (sndSrcOf)
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(300); };
  if (process.env.PICK !== 'none') { await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', 'Aprilia');
  await chg('v-pick', await pg.evaluate(pk => [...document.getElementById('v-pick').options].find(o => new RegExp(pk).test(o.text)).value, process.env.PICK || '2021–24 Aprilia RS 660')); }
  const VARS = JSON.parse(process.env.VARS || '[{"name":"base"}]').map(v => Object.assign(v, process.env.MDX ? { _mdx: true } : {})), out = [];
  let curLoud = null;
  for (const V of VARS) {
    const ld = V.loud || 1; if (process.env.PICK !== 'none' && ld !== curLoud) { await chg('q-loud', ld); curLoud = ld; }
    if (V.ctype) await chg('c-type', V.ctype);   // a converter type on the Cats tab (its own default substrate size: ASSUMED for a bike)
    const t0 = Date.now();
    const R = await pg.evaluate(V => { const X = window.__wsnd, Lg = window.__legal; X.simInpRefresh(); if (V.base === 'wam') { X.SND_Q.cat = 'auto'; X.SND_Q.valve = 'none'; } const cat0 = X.SND_Q.cat; if (V.cat) X.SND_Q.cat = V.cat; const q = X.simInp(), WS = window.__sim.WS, A = X.wsndAutoSys(q), C = Lg.ctx();
      const rpm = V.rpm || 5250, dx = V.dx || 0.02, W0 = JSON.parse(JSON.stringify(V.base === 'wam' ? X.state().WAM_UI.line : A.W));   // base 'wam': the OpenWAM panel's line (legalnoise_ui builds its stock-like system on it)
      if (V.k && A.bikeV) { const cc = q.disp || (A.bikeV.L * 1e6 / A.bikeV.k), V3 = V.k * (A.bikeV.L * 1e6 / A.bikeV.k), d = +W0.d; let Dc = V.D0 || 140;   // the listed can's height on this preset (Moderate plays 140 x 342 mm) Dc = Math.max(Dc, d + 20);
        let Lb = V3 / (Math.PI / 4 * Dc * Dc); if (Lb > 500) { Lb = 500; Dc = Math.sqrt(V3 / (Math.PI / 4 * Lb)); } if (Lb < 250) { Lb = 250; Dc = Math.max(d + 10, Math.sqrt(V3 / (Math.PI / 4 * Lb))); }
        W0.mufDims.D = Dc; W0.mufDims.L = Lb; W0.L = W0.L + (A.bikeV.Lc - Lb); }
      if (V.sys) Object.assign(W0, JSON.parse(JSON.stringify(V.sys)));   // a whole system given (the V8 stock-like case of legalnoise_ui)
      if (V.nocan && W0.mufDims) { W0.L = W0.L + W0.mufDims.L; W0.mufKind = 'volume'; W0.muf = 0; W0.mufDims = null; }   // the same line with the can taken out, its length given to the pipe
      if (W0.mufDims) { if (V.por != null) W0.mufDims.por = V.por; if (V.dh != null) W0.mufDims.dh = V.dh; if (V.tw != null) W0.mufDims.tw = V.tw; }
      const parts = V.open ? { line: false, whole: true } : { sys: W0, whole: true };
      const sp = X.wsndSpec(q, parts), s = sp.spec;
      if (sp.pack) { if (V.rho != null) sp.pack.rho = V.rho; if (V.fib != null) sp.pack.fib = V.fib; if (V.pack === 'car') sp.pack.r3 = false; }
      if (V.pack === 'off' && sp.pack) sp.pack = null;
      X.SND_Q.cat = cat0; const sysWhat = sp.what || null;
      const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), o = X.wsndSpeedRun(WS, eng, rpm, { load: 'none', dx }, null), y = o.y, h = y.history[y.history.length - 1];
      const m = { rpm, rec: y.rec, ve: y.ve, imep: y.imep, Vd: eng.Vd, pIn: o.pIn, mode: null, dx: V._mdx ? dx : undefined }, W = X.wsndEntry(m, q, sp, 'diag');
      const LL = Lg.level(Lg.spl(W), rpm, C.h), la12 = LL.la;
      const panel = { KX: W.exitOrd && W.exitOrd[0] ? W.exitOrd[0].length : null, h: C.h, rows: LL.rows.map(r => [r.o, +r.f.toFixed(3), +r.L.toFixed(4), +r.g.toFixed(4)]), jetLa: LL.jet ? +LL.jet.la.toFixed(3) : null };
      // the full fine cycle (after the packing filter), the exitOrd law for every harmonic
      const yf = W.cycF, NF = yf.length, re = Float64Array.from(yf), im = new Float64Array(NF); let mu = 0; for (let i = 0; i < NF; i++) mu += re[i] / NF; for (let i = 0; i < NF; i++) re[i] -= mu;
      const fft = window.__jet.fftIP; fft(re, im, false);
      const aW = f => { const f2 = f * f; return 20 * Math.log10(12194 ** 2 * f2 * f2 / ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))) + 2.0; };
      const bands = []; for (let n = 17; n <= 40; n++) bands.push(Math.pow(10, n / 10));   // 50 Hz ... 10 kHz (nominal third octaves)
      const bandOf = f => { let bi = -1; bands.forEach((c, i) => { if (f >= c / Math.pow(2, 1 / 6) && f < c * Math.pow(2, 1 / 6)) bi = i; }); return bi; };
      const eb = new Float64Array(bands.length); let s12 = 0, sAll = 0;
      for (let k = 1; k < NF / 2; k++) { const f = k * rpm / 120, pr = k * rpm / (120 * NF) * Math.hypot(re[k], im[k]) / Math.SQRT2, L = 20 * Math.log10(Math.max(1e-12, pr / 20e-6)) - 20 * Math.log10(0.5) + Lg.twoRay(f, C.h);
        const e = Math.pow(10, (L + aW(f)) / 10); sAll += e; if (k <= 24) s12 += e; const bi = bandOf(f); if (bi >= 0) eb[bi] += e; }
      const lim = X.sndLimit(W, dx);
      // the tip's jet at the test point (wamLevels' mean power; the jetNoise spectrum shape; band-averaged two-ray)
      let jet = null; if (W.jet && W.jet.u && W.jet.u.length) { const N = W.jet.u.length, wj = W.jet.u.map((U, i) => window.__jet.jetPower(U, W.jet.T[i], W.jet.d)), Wm = wj.reduce((a, v) => a + v, 0) / N;
        const Ue = Math.pow(W.jet.u.reduce((a, U) => a + Math.pow(Math.abs(U), 8), 0) / N, 1 / 8), fp = 0.2 * Ue / W.jet.d, f0 = fp / Math.cbrt(2);
        const fsx = []; for (let f = 20; f < 24000; f *= 1.02) fsx.push(f); const g = fsx.map(f => { const x = f / f0; return x * x / (1 + x * x * x) / f; }); let gs = 0; fsx.forEach((f, i) => { gs += g[i] * f * 0.02; });
        const p2tot = 1.2 * 343 * Wm / (4 * Math.PI * 0.25); const jb = new Float64Array(bands.length); let jA = 0, jZ = 0;
        fsx.forEach((f, i) => { const p2 = p2tot * g[i] * f * 0.02 / gs, gr = Math.pow(10, Lg.twoRay(f, C.h) / 10), e = p2 * gr / 4e-10; jZ += e; const eA = e * Math.pow(10, aW(f) / 10); jA += eA; const bi = bandOf(f); if (bi >= 0) jb[bi] += eA; });
        jet = { W: Wm, Ue: +Ue.toFixed(1), d: W.jet.d, fp: Math.round(fp), la: +(10 * Math.log10(jA + 1e-30)).toFixed(1), lz: +(10 * Math.log10(jZ + 1e-30)).toFixed(1), bands: Array.from(jb, v => +(10 * Math.log10(v + 1e-30)).toFixed(1)) }; }
      // the packing filter's extra loss per band at the run's conditions
      let pk = null; try { const Av = X.wsndAvg(y.rec, X.SND_NF), P = sp.pack ? X.sndPackAt(sp.pack, Av.outs[0]) : null;
        if (P) { const ab = X.calcAbsorb(P), ab0 = X.calcAbsorb(Object.assign({}, P, { rho: 0 })); pk = { tC: P.tC, M: P.M, Rk: P.Rk, rho: P.rho, dsh: P.dsh, len: P.len, dpipe: P.dpipe, sigma: P.sigma, fCut: ab.fCut, db: bands.map(f => +(ab.tl(Math.min(f, ab.fCut > 0 ? ab.fCut : f)) - ab0.tl(Math.min(f, ab.fCut > 0 ? ab.fCut : f))).toFixed(1)), tlPacked: bands.map(f => +ab.tl(f).toFixed(1)), tlBare: bands.map(f => +ab0.tl(f).toFixed(1)) }; } } catch (e) { pk = { err: e.message }; }
      const tot = 10 * Math.log10(sAll + (jet ? Math.pow(10, jet.la / 10) : 0));
      return { name: V.name, V, rpm, dx, what: A.mufWhat || '', mufDims: W0.mufDims || null, lineL: W0.L, pIn_kPa: +(o.pIn / 1000).toFixed(1), ve: +h.ve.toFixed(3), imep_bar: +(h.imep / 1e5).toFixed(3),
        la_page: +la12.toFixed(1), la_raw: la12, la_12: +(10 * Math.log10(s12)).toFixed(1), la_all: +(10 * Math.log10(sAll)).toFixed(1), la_all_jet: +tot.toFixed(1), gridHz: Math.round(lim.grid), limBy: lim.by, limHz: Math.round(lim.f), Tgas: Math.round(lim.T),
        panel, sysWhat, bands: bands.map(Math.round), bandsA: Array.from(eb, v => +(10 * Math.log10(v + 1e-30)).toFixed(1)), jet, pack: pk, packAt: W.packAt, notes: sp.notes };
    }, V);
    R.secs = +((Date.now() - t0) / 1000).toFixed(0); out.push(R); console.error(JSON.stringify({ name: R.name, la_page: R.la_page, la_all: R.la_all, la_all_jet: R.la_all_jet, jet: R.jet && R.jet.la, secs: R.secs }));
  }
  const f = path.join(__dirname, 'results', process.env.OUT || 'bikecan.json'); fs.writeFileSync(f, JSON.stringify(out, null, 1)); await b.close(); })();
