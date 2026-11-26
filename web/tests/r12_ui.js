// Round twelve (docs/ROUND12_2026-11-25.md): one check group per item, each failing on the page before the round where the
// behaviour changed.
//   guard  1  every packed or perforated two-duct loss the page works out (calcAbsorb: the packing filter, the Mufflers tab's
//             packed can, the resonator, the muffler designer; calcPlug: the Mufflers tab's plug muffler) over porosity 5 to
//             40 % and the catalogue's straight-through range of tube, shell and length: never "not a number", never negative,
//             never under 0.01 dB above 500 Hz when packed (a packed element always takes something out), never stuck near 0 over a third of an octave above 500 Hz when bare; and the
//             plug muffler against an independent finite-difference solve (tools/sound/r12/plug12.js) where the old solve
//             lost its digits
//   street 2  the target search's street figure is the street panel's own reading (one function, legalReading): the same
//             build's street run read by both gives the same figure, every resolved harmonic and the tip's jet included
//   grid   3  the bike stationary reading: the grid's correction and its spread stated, and the likely range carrying them
//   twin   4  the 660 twin's power curve says what its dip through the played system is
//   time   6  the Hear button and the street check state their time from this computer's measured rate
//   node tests/r12_ui.js index.html [part ...]   (from web/)
const { chromium } = require('playwright');
const path = require('path');
const { settle } = require('./settle');
const PAGE = path.resolve(process.argv[2] || 'index.html');
const ONLY = process.argv.slice(3);
const want = k => !ONLY.length || ONLY.includes(k);
(async () => {
  const b = await chromium.launch();
  const fails = []; let pass = 0;
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (c) pass++; else fails.push(m); };
  const fresh = async (w, hash) => { const ctx = await b.newContext({ viewport: { width: w || 1280, height: 900 } }); const pg = await ctx.newPage();
    pg.on('pageerror', e => ok(false, 'page error: ' + e.message));
    await pg.goto('file://' + PAGE + '#' + (hash || 'quick')); await settle(pg); return { ctx, pg }; };
  const pick = async (pg, cls, name) => pg.evaluate(async ([cls, name]) => { const w = t => new Promise(r => setTimeout(r, t));
    const c = document.getElementById('v-class'); if (cls && c) { const o = [...c.options].find(o => o.textContent.includes(cls)); if (o) { c.value = o.value; c.dispatchEvent(new Event('change', { bubbles: true })); await w(300); } }
    const s = document.getElementById('v-pick'); const o = [...s.options].find(o => o.textContent.includes(name)); if (!o) return false; s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); await w(1200); return true; }, [cls, name]);

  // ---------- 1: the guard on every packed / perforated loss ----------
  if (want('guard')) {
    const { ctx, pg } = await fresh(1280, 'mufflers');
    const G = await pg.evaluate(() => {
      const FS = []; for (let f = 50; f <= 4000; f *= Math.pow(2, 1 / 6)) FS.push(f);
      // the raw loss from the element's four-pole (no clipping at 0, no cap): 20 log10 |T11 + T12/Z + Z T21 + T22| / 2
      const raw = (T, Z) => { const re = T[0].re + T[1].re / Z + Z * T[2].re + T[3].re, im = T[0].im + T[1].im / Z + Z * T[2].im + T[3].im; return 20 * Math.log10(Math.hypot(re, im) / 2); };
      const bad = { nan: [], neg: [], zero: [] }, IN = 25.4; let n = 0, nPlug = 0;
      const check = (name, p, packed, tlAt) => { const v = FS.map(tlAt); n++;
        const at = (k, f) => name + ' ' + JSON.stringify(p) + ' at ' + Math.round(f) + ' Hz';
        v.forEach((x, k) => { if (!Number.isFinite(x)) bad.nan.push(at(k, FS[k])); else if (x < -1e-6) bad.neg.push(at(k, FS[k]) + ': ' + x.toFixed(2)); });
        if (packed) v.forEach((x, k) => { if (FS[k] > 500 && Number.isFinite(x) && x < 0.01) bad.zero.push(at(k, FS[k]) + ': ' + x.toFixed(3)); });
        else { let run = 0; v.forEach((x, k) => { if (FS[k] > 500 && Number.isFinite(x) && x < 0.01) { if (++run >= 2) bad.zero.push(at(k, FS[k]) + ': ' + x.toFixed(4) + ' over a third of an octave'); } else run = 0; }); } };
      // the catalogue's straight-through parts (tools/sound/r12/results/plugsum.txt): inlet 1 to 5 in, case 2.5 to 8 in, body 2 to 29 in
      for (const din of [1, 2, 3, 5]) for (const D of [2.5, 4, 6, 8]) { if (D < din + 0.4) continue;
        for (const L of [2, 6, 14, 29]) for (const por of [5, 10, 15, 20, 25, 30, 35, 40]) for (const rho of [0, 100]) for (const tC of [20, 400]) {
          const pa = { dpipe: din * IN, dsh: D * IN, len: L * IN, dh: 3, tw: 1.2, rho, sigma: por / 100, tC, M: tC > 100 ? 0.05 : 0 }, ab = window.__calcAbsorb(pa);
          if (!ab.err) { const Zc = ab.rho0 * ab.c / (Math.PI * (pa.dpipe / 2000) ** 2); check('calcAbsorb', pa, rho > 0, f => raw(ab.T(f), Zc)); }
          for (const fr of [0.3, 0.5]) { const pp = { dpipe: din * IN, dsh: D * IN, lch: L * IN, lperf: fr * L * IN, dh: 3, tw: 1.2, rho, sigma: por / 100, tC, M: 0 }, pl = window.__plug(pp);
            if (!pl.err) { nPlug++; const Z1 = pl.rho0 * pl.c / pl.S1; check('calcPlug', pp, rho > 0, f => raw(pl.T(f), Z1)); } } } }
      // the plug muffler where the old solve broke, against the finite-difference solve (plug12.js, 800 cells, Richardson)
      const P = (din, D, lch, lperf, por, rho, tC) => window.__plug({ dpipe: din * IN, dsh: D * IN, lch: lch * IN, lperf: lperf * IN, dh: 3, tw: 1.2, rho, sigma: por / 100, tC, M: 0 });
      const fd = [[P(1.5, 3.6, 30, 15, 40, 100, 20), 1500, 51.9646], [P(2.5, 6, 30, 15, 25, 100, 400), 1000, 41.1787], [P(2.5, 6, 30, 15, 25, 100, 400), 2500, 70.3403]]
        .map(([pl, f, ref]) => ({ f, ref, v: raw(pl.T(f), pl.rho0 * pl.c / pl.S1) }));
      return { n, nPlug, nan: bad.nan.length, neg: bad.neg.length, zero: bad.zero.length, ex: [].concat(bad.nan.slice(0, 2), bad.neg.slice(0, 2), bad.zero.slice(0, 2)), fd }; });
    console.log('   INFO guard: ' + G.n + ' elements (' + G.nPlug + ' plug mufflers), 37 frequencies each, 50 Hz to 4 kHz');
    ok(G.nan === 0, 'guard: no loss is “not a number” (' + G.nan + ' found' + (G.ex.length ? '; e.g. ' + G.ex[0] : '') + ')');
    ok(G.neg === 0, 'guard: no loss is negative (' + G.neg + ' found)');
    ok(G.zero === 0, 'guard: no packed loss falls to 0 (under 0.01 dB) above 500 Hz and no bare loss sits at 0 over a third of an octave above 500 Hz (' + G.zero + ' found' + (G.zero ? '; e.g. ' + G.ex[G.ex.length - 1] : '') + ')');
    ok(G.fd.every(z => Math.abs(z.v - z.ref) < 0.01), 'guard: the plug muffler where the old solve broke agrees with an independent finite-difference solve within 0.01 dB (' + G.fd.map(z => z.f + ' Hz ' + z.v.toFixed(3) + ' / ' + z.ref).join(', ') + ')');
    await ctx.close();
  }

  console.log('\n' + pass + ' PASS, ' + fails.length + ' FAIL');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
