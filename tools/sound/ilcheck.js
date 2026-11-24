// ilcheck.js - the wave model's insertion loss of a muffler layout (sndMufLayout) against the page's own transfer-matrix
// insertion loss of the same chain (insertionLoss, Munjal 1987 2.15-2.16), at a low level: the default page's 4-Stroke
// engine (one collector) firing at a fixed 35 kPa manifold (so the source is the same with and without the muffler) at low speeds, the Mufflers tab's pipe and tailpipe, the case 6 x 14 in.
// (round 3) more layouts and the side volumes' gas: o.keys from
//   baffle  two baffled chambers (segs in the line: the line's wall temperature)
//   pass3   the generic three-pass (two closed stubs off the line, pipes at the line's wall temperature)
//   ext     one chamber with extended inlet and outlet tubes (Munjal 3.7 pockets: side volumes, Tw)
//   perf    the bare perforated straight-through can (the packed muffler's slices with no packing: side volumes, Tw)
//   helm    the Mufflers tab's 45 Hz Helmholtz can on the line (Tw = m-tres)
// o.tw false: round two's set-up (every side volume at the solver's 316 K). The matrices: the line's elements in the
// run's tip gas (as round two); a side volume or a closed stub in the tip gas (tmVel, tmAn: round two's matrices) and
// in its shell temperature (tmVelTw, tmAnTw: the line's 650 K, the Helmholtz can's m-tres), what the solver's side
// volumes hold from round three.
//   node tools/sound/ilcheck.js [--rpms 800,1200] [--keys baffle,pass3,ext,perf,helm] [--tw 0|1]   prints JSON
const { chromium } = require('playwright'); const path = require('path');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
async function ilcheck(pg, rpms, o) {
  o = Object.assign({ keys: ['baffle', 'pass3'], tw: true }, o || {});
  return pg.evaluate(async ([rpms, o]) => {
    const X = window.__wsnd, q = X.simInp(), A = X.wsndAutoSys(q), W0 = A.W, cp = v => Object.assign(JSON.parse(JSON.stringify(W0)), v);
    // (round eight) pass3 checks round two's stub layout against its own transfer matrix chain (lay.tm); the perforated
    // three-pass that plays by default (sndMuf3) is checked by tools/sound/snd8/tl3w.js against the published C05 target
    const m30 = X.SND_Q.m3; X.SND_Q.m3 = 'stubs';
    const case_ = { D: 152.4, L: 355.6, la: 0, lb: 0, rev: false };
    const V = { none: cp({ mufKind: 'chamber', mufDims: case_, fix: 'none' }), baffle: cp({ mufKind: 'chamber', mufDims: Object.assign({}, case_, { type: 'chambered', says: '' }), fix: 'none' }), pass3: cp({ mufKind: 'chamber', mufDims: Object.assign({}, case_, { type: 'turbo' }), fix: 'none' }),
      ext: cp({ mufKind: 'chamber', mufDims: Object.assign({}, case_, { la: 177.8, lb: 88.9 }), fix: 'none' }), perf: cp({ mufKind: 'packed', mufDims: Object.assign({}, case_, { type: 'straight' }), fix: 'none' }),
      helm: cp({ mufKind: 'chamber', mufDims: case_, fix: 'helm', x: 300, hV: 29.3, hL: 76.2, hd: 50.8, tres: 43.333 }) };
    const vars = [{ key: 'none', label: 'none', parts: { sys: V.none, muf: false, tw: o.tw }, load: 'fixed' }]
      .concat(o.keys.map(k => ({ key: k, label: k, parts: { sys: V[k], tw: o.tw }, load: 'fixed' })));
    // helm is measured against the line with the plain case on it (the can is the element); the others against no muffler
    if (o.keys.indexOf('helm') >= 0) vars.push({ key: 'case', label: 'case', parts: { sys: V.none, tw: o.tw }, load: 'fixed' });
    X.WSND.sets = []; await new Promise(r => X.wsndJob(vars, sets => { X.WSND.sets = sets; r(); }, { rpms, load: 'none', pFix: 0.35 * 101325 }));
    const sets = X.WSND.sets, out = { what: sets.map(s => s.what), rows: [], keys: o.keys };
    const C = (re, im) => ({ re, im: im || 0 }), mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
    const mm = (P, Q) => [0, 1, 2, 3].map(i => { const r = i >> 1, c = i & 1; const a = mul(P[2 * r], Q[c]), b = mul(P[2 * r + 1], Q[2 + c]); return C(a.re + b.re, a.im + b.im); });
    const seg = (k, Z, L) => [C(Math.cos(k * L)), C(0, Z * Math.sin(k * L)), C(0, Math.sin(k * L) / Z), C(Math.cos(k * L))];
    const shuntY = y => [C(1), C(0), y, C(1)];
    const gas = T => ({ c: Math.sqrt(1.35 * 287 * T), rho: 101325 / (287 * T) });
    for (const key of o.keys) {
      const W = V[key], si = sets.findIndex(s => s.key === key), ref = key === 'helm' ? sets.findIndex(s => s.key === 'case') : 0;
      const Tline = 650, Tres = 43.333 + 273.15;
      for (const rpm of rpms) {
        const r0 = sets[ref].runs.find(r => r.rpm === rpm), r1 = sets[si].runs.find(r => r.rpm === rpm); if (!r0 || !r1 || r0.err || r1.err) continue;
        const Tg = r1.jet.T.reduce((a, b) => a + b, 0) / r1.jet.T.length, g0 = gas(Tg), c = g0.c, rho = g0.rho, d = +W.d / 1000, S = Math.PI * d * d / 4;
        const fCut = 1.8412 * c / (Math.PI * W.mufDims.D / 1000), Lu = +W.L / 1000 + 0.7, Lt = +W.tail / 1000;
        const mk = Tside => { const gs = gas(Tside); let Tf;
        if (key === 'baffle' || key === 'pass3') { const lay = X.sndMufLayout(W, W.mufDims, +W.d);
          Tf = f => { let T = [C(1), C(0), C(0), C(1)]; lay.tm.forEach(e => { const Se = Math.PI / 4 * e.d * e.d;
            if (e.stub) { const kk = 2 * Math.PI * f / gs.c, y = Math.tan(kk * e.stub) * Se / (gs.rho * gs.c); T = mm(T, shuntY(C(0, Number.isFinite(y) ? y : 0))); }
            else T = mm(T, seg(2 * Math.PI * f / c, rho * c / Se, e.L)); }); return T; }; }
        else if (key === 'ext') { const D = W.mufDims.D / 1000, L = W.mufDims.L / 1000, la = W.mufDims.la / 1000, lb = W.mufDims.lb / 1000, S2 = Math.PI / 4 * D * D, San = Math.PI / 4 * (D * D - Math.pow(d + 2 * 0.0016, 2));
          Tf = f => { const k = 2 * Math.PI * f / c, ks = 2 * Math.PI * f / gs.c, sh = l => C(0, Math.tan(ks * l) * San / (gs.rho * gs.c)); let T = mm(shuntY(sh(la)), seg(k, rho * c / S2, L - la - lb)); return mm(T, shuntY(sh(lb))); }; }
        else if (key === 'perf') { // the perforate as the slices take it (the Mufflers tab's hole, wall and porosity), its packing taken out
          const pk = { dpipe: d * 1000, dsh: W.mufDims.D, len: W.mufDims.L, dh: Math.max(0.5, X.val('m-ph') || 3.5), tw: Math.max(0.3, X.val('m-pw') || 1.2), rho: 0, sigma: Math.min(0.9, Math.max(0.01, (X.val('m-por') || 10) / 100)), tC: Tside - 273.15, M: 0 };
          const pv = X.wsndExt({ sys: W, tw: o.tw }).branches; out.perf = { n: pv.length, CdA: pv[0] && pv[0].CdA, Le: pv[0] && pv[0].Le };
          const ab = X.calcAbsorb(pk);
          Tf = f => ab.T(f).map(z => C(z.re, z.im)); }
        else if (key === 'helm') { const hd = W.hd / 1000, An = Math.PI * hd * hd / 4, Le = W.hL / 1000 + 0.6133 * hd, Vc = W.hV / 1000;
          Tf = f => { const w = 2 * Math.PI * f, Z = C(0, w * gs.rho * Le / An - gs.rho * gs.c * gs.c / (w * Vc)), m2 = Z.re * Z.re + Z.im * Z.im; return shuntY(C(Z.re / m2, -Z.im / m2)); }; }
        return Tf; };
        const TswAfter = key === 'helm' ? Tres : Tline, Tf = mk(Tg), Tf2 = mk(TswAfter);
        for (let k = 1; k <= 24; k++) { const f = k / 2 * rpm / 60; if (f > Math.min(fCut, 0.8 * X.sndLimit(r1, X.WSND.dx).f)) break;
          const il = r0.spl24[k - 1] - r1.spl24[k - 1];
          out.rows.push({ key, rpm, order: k / 2, f: +f.toFixed(1), lvl: +r0.spl24[k - 1].toFixed(1), wave: +il.toFixed(1), tmVel: +X.insertionLoss(Tf, f, Lt, Lu, d / 2, c, rho, S, Infinity).toFixed(1), tmAn: +X.insertionLoss(Tf, f, Lt, Lu, d / 2, c, rho, S, 1).toFixed(1), tmVelTw: +X.insertionLoss(Tf2, f, Lt, Lu, d / 2, c, rho, S, Infinity).toFixed(1), tmAnTw: +X.insertionLoss(Tf2, f, Lt, Lu, d / 2, c, rho, S, 1).toFixed(1), Tg: Math.round(Tg), Tside: Math.round(TswAfter) }); } } }
    X.SND_Q.m3 = m30; return out; }, [rpms, o]);
}
module.exports = { ilcheck };
if (require.main === module) (async () => {
  const b = await chromium.launch(); const pg = await b.newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', 'web', 'index.html') + '#four-stroke'); await pg.waitForTimeout(900);
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(500);
  const r = await ilcheck(pg, opt('--rpms', '800,1200').split(',').map(Number), { keys: opt('--keys', 'baffle,pass3').split(','), tw: opt('--tw', '1') === '1' });
  console.log(JSON.stringify(r, null, 0)); await b.close();
})();
