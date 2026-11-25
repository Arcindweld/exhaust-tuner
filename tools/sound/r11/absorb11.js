// absorb11.js (round eleven, item 1b) - the packed straight-through can's transmission loss (calcAbsorb, the packing filter
// the Sound tab applies after the run) on the page before this round (BEFORE) and after (PAGE):
//   1. Kirby 2001 silencer A (validation/muffler-cases/C07_dissipative_kirby2001.json: 74 mm airway, 152.4 mm shell, 315 mm,
//      26.3 % open 3.5 mm holes in a 1 mm wall, E-glass 30,716 Pa s/m2, room air) against the measured TL, no flow and
//      Mach 0.15;
//   2. the Mufflers tab's default core (10 % open, 3 mm, 1 mm) where the old solve was well conditioned: the two must agree;
//   3. the 660 twin's Stock quiet can (47.5 mm core, 141.9 x 500 mm, 100 kg/m3 roving) at the run's own gas (233 C, core
//      Mach 0.012, resistivity x 1.39; tools/sound/r11/results/bc_set1.json) at 10 / 20 / 25 % open.
//   PAGE=<abs page> BEFORE=<abs page> node tools/sound/r11/absorb11.js > tools/sound/r11/results/absorb11.json
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const C07 = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '..', 'validation', 'muffler-cases', 'C07_dissipative_kirby2001.json'), 'utf8'));
const meas = k => C07.measured[k].map(x => [x.f_Hz, x.value_dB]);
async function run(page) {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage();
  await pg.goto('file://' + page + '#quick'); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(([mA0, mA15]) => { const X = window.__wsnd, out = {};
    const tlAt = (p, fs) => { const ab = X.calcAbsorb(p); return ab.err ? { err: ab.err } : { R: ab.R, fCut: ab.fCut, tl: fs.map(f => { const v = ab.tl(f); return Number.isFinite(v) ? +v.toFixed(2) : null; }) }; };
    // C07 A: resistivity 30,716 Pa s/m2 (packR of the density times Rk)
    const base = { dpipe: 74, dsh: 152.4, len: 315, dh: 3.5, tw: 1, rho: 120, sigma: 0.263, tC: 20 }, R1 = X.calcAbsorb(Object.assign({}, base, { M: 0 })).R, Rk = 30716 / R1;
    out.c07 = { Rk, M0: Object.assign(tlAt(Object.assign({}, base, { M: 0, Rk }), mA0.map(z => z[0])), { meas: mA0 }), M15: Object.assign(tlAt(Object.assign({}, base, { M: 0.15, Rk }), mA15.map(z => z[0])), { meas: mA15 }) };
    // (the hole size: the case file's 3.5 mm against the 5.3 mm another reading of the paper's text layer gives; sensitivity only)
    out.c07h53 = tlAt(Object.assign({}, base, { dh: 5.3, M: 0, Rk }), mA0.map(z => z[0]));
    const F = [63, 100, 160, 250, 400, 630, 1000, 1600, 2500];
    out.dflt = tlAt({ dpipe: 76.2, dsh: 152.4, len: 356, dh: 3, tw: 1, rho: 100, sigma: 0.1, tC: 400, M: 0.05 }, F);
    out.dflt.f = F;
    out.bike = [0.1, 0.2, 0.25].map(sg => Object.assign({ sigma: sg }, tlAt({ dpipe: 47.5, dsh: 141.9, len: 500, dh: 3, tw: sg === 0.1 ? 1 : 1.2, rho: 100, sigma: sg, tC: 233.3, M: 0.0123, Rk: 1.3883, r3: true }, F)));
    out.bikeBare = [0.1, 0.25].map(sg => Object.assign({ sigma: sg }, tlAt({ dpipe: 47.5, dsh: 141.9, len: 500, dh: 3, tw: sg === 0.1 ? 1 : 1.2, rho: 0, sigma: sg, tC: 233.3, M: 0.0123, Rk: 1.3883, r3: true }, F)));
    return out; }, [meas('A_M0'), meas('A_M0.15')]);
  await b.close(); return r; }
(async () => { const S = path.resolve(process.env.BEFORE), P = path.resolve(process.env.PAGE || path.join(__dirname, '..', '..', '..', 'web', 'index.html'));
  const before = await run(S), after = await run(P);
  console.log(JSON.stringify({ before, after }, null, 1)); })();
