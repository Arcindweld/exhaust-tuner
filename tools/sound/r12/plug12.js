// plug12.js (round twelve, item 1) - the plug (cross-flow) muffler's transmission loss (calcPlug, the Mufflers tab's plug
// curve) by the old solve (the matrix exponential exp(A l) with the far end's condition solved from its entries; the page at
// 87ab388) and by the modal solve (ctwModes, round eleven's calcAbsorb solve), and an independent check of both: the same
// two-duct equations solved as a finite-difference boundary-value problem along the perforate (second order, ghost nodes,
// banded elimination with pivoting), on 400 and 800 cells with Richardson extrapolation.
//   1. sweep: porosity 5-40 %, the perforate length, the tube and the shell over the catalogue's straight-through range (read
//      from the page's PARTS), room air and 400 C, bare and packed (100 kg/m3), no flow and Mach 0.05, 50 Hz to 4 kHz;
//      for each case the first frequency where the old solve is not finite, reads 0, reads the 40 dB cap, or differs from the
//      new by more than 0.1 dB
//   2. calcAbsorb over the same sweep on both pages: must be bit-identical (round twelve only moved its mode solve into ctwModes)
//   3. the finite-difference check at chosen points
//   BEFORE=<abs page> PAGE=<abs page> node tools/sound/r12/plug12.js > tools/sound/r12/results/plug12.json
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), zlib = require('zlib');
// the catalogue's packed straight-through parts, read from the page's source (the built-in PARTS / PARTS_MORE and the
// inflated vendor catalogue): the inlet, the case (equal-area round) and the body, inches
function catRange(page) { const src = fs.readFileSync(page, 'utf8'), arr = [];
  for (const nm of ['PARTS', 'PARTS_MORE']) { const a = src.indexOf('const ' + nm + '=['), e = src.indexOf('\n];', a); arr.push(...Function('return ' + src.slice(a + nm.length + 7, e + 2))()); }
  const b64 = src.match(/const CATALOG_B64='([^']+)'/)[1]; arr.push(...JSON.parse(zlib.gunzipSync(Buffer.from(b64, 'base64')).toString('utf8')));
  const st = arr.filter(p => /muffler|resonator/.test(p.kind || '') && /straight|glass|bullet|resonator|moto/i.test(p.type || '') && p.inD > 0);
  const eqD = p => p.w > 0 && p.h > 0 ? Math.sqrt(4 * ((Math.max(p.w, p.h) - Math.min(p.w, p.h)) * Math.min(p.w, p.h) + Math.PI * Math.min(p.w, p.h) ** 2 / 4) / Math.PI) : (p.D > 0 ? p.D : null);
  const rg = a => { a = a.filter(x => x > 0); return a.length ? [Math.min(...a), Math.max(...a)] : null; };
  return { nAll: arr.length, n: st.length, types: [...new Set(st.map(p => p.type))], inD: rg(st.map(p => p.inD)), caseD: rg(st.map(eqD)), body: rg(st.map(p => p.body)) }; }
const FS = []; for (let f = 50; f <= 4000; f *= Math.pow(2, 1 / 12)) FS.push(+f.toFixed(1));
async function run(page, fd) {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage();
  await pg.goto('file://' + page + '#mufflers'); await pg.waitForFunction(() => window.__plug && window.__calcAbsorb, null, { timeout: 120000 });
  const r = await pg.evaluate(([FS, fd]) => {
    const out = {};
    const Z1of = (pl) => pl.rho0 * pl.c / pl.S1;
    const raw = (pl, f) => { const a = pl.at(f), T = a.T, Z = Z1of(pl), re = T[0].re + T[1].re / Z + Z * T[2].re + T[3].re, im = T[0].im + T[1].im / Z + Z * T[2].im + T[3].im; return { raw: 20 * Math.log10(Math.hypot(re, im) / 2), shown: pl.tl(f) }; };
    const cases = [];
    for (const din of [1.5, 2.5, 4]) for (const ratio of [1.6, 2.4]) for (const lch of [8, 16, 30]) for (const fl of [0.3, 0.5]) for (const por of [5, 10, 15, 20, 25, 30, 35, 40]) for (const rho of [0, 100]) for (const tC of [20, 400]) for (const M of [0, 0.05])
      cases.push({ dpipe: din * 25.4, dsh: din * ratio * 25.4, lch: lch * 25.4, lperf: fl * lch * 25.4, dh: 3, tw: 1.2, rho, sigma: por / 100, tC, M });
    out.cases = cases.map(p => { const pl = window.__plug(p); if (pl.err) return { p, err: pl.err };
      const v = FS.map(f => raw(pl, f)); return { p, raw: v.map(z => Number.isFinite(z.raw) ? +z.raw.toFixed(4) : String(z.raw)), shown: v.map(z => Number.isFinite(z.shown) ? +z.shown.toFixed(4) : String(z.shown)) }; });
    // calcAbsorb on the same shells (the shell length as the can)
    out.absorb = cases.filter(p => p.M === 0 || p.M === 0.05).filter((_, i) => i % 3 === 0).map(p => { const q = { dpipe: p.dpipe, dsh: p.dsh, len: p.lch, dh: p.dh, tw: p.tw, rho: p.rho, sigma: p.sigma, tC: p.tC, M: p.M }, ab = window.__calcAbsorb(q);
      return { p: q, tl: FS.filter((_, k) => k % 4 === 0).map(f => { const v = ab.tl(f); return Number.isFinite(v) ? v : String(v); }) }; });
    // what the finite-difference reference (in node, below) needs from the page: the perforate's impedance, the gas, the packing
    if (fd) out.fdIn = fd.map(([p, f]) => { const pl = window.__plug(p), a = pl.at(f), R = p.rho > 0 ? window.__calcAbsorb({ dpipe: p.dpipe, dsh: p.dsh, len: p.lch, dh: p.dh, tw: p.tw, rho: p.rho, sigma: p.sigma, tC: p.tC, M: 0 }).R : 0;
      return { p, f, zp: a.zp, c: pl.c, rho0: pl.rho0, S1: pl.S1, S2: pl.S2, R, page: raw(pl, f).raw }; });
    return out; }, [FS, fd]);
  await b.close(); return r; }
// complex numbers and the finite-difference boundary-value solve (independent of the page's solves; the coefficients are
// calcPlug's, its fibre law fibreProps copied: Zm = 1 + 0.09534 X^-0.754 - j 0.08504 X^-0.732, km = 1 + 0.16 X^-0.577 -
// j 0.18897 X^-0.595, X = f rho0 / R)
const C = (re, im) => ({ re, im: im || 0 }), add = (a, b) => C(a.re + b.re, a.im + b.im), sub = (a, b) => C(a.re - b.re, a.im - b.im), mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const sc = (a, x) => C(a.re * x, a.im * x), abs = a => Math.hypot(a.re, a.im), div = (a, b) => { const d = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
const J = C(0, 1), ONE = C(1, 0), ZERO = C(0, 0), ccos = z => C(Math.cos(z.re) * Math.cosh(z.im), -Math.sin(z.re) * Math.sinh(z.im)), csin = z => C(Math.sin(z.re) * Math.cosh(z.im), Math.cos(z.re) * Math.sinh(z.im));
function fdTL(q, N) {
  const p = q.p, f = q.f, c = q.c, rho0 = q.rho0, r1 = p.dpipe / 2000, r2 = p.dsh / 2000, l = p.lperf / 1000, gap = p.lch / 1000 - 2 * l, S2 = q.S2, Z1 = rho0 * c / q.S1, Z2 = rho0 * c / S2, k0 = 2 * Math.PI * f / c;
  let Zm = ONE, km0 = ONE; if (q.R > 0) { const X = f * rho0 / q.R; Zm = C(1 + 0.09534 * Math.pow(X, -0.754), -0.08504 * Math.pow(X, -0.732)); km0 = C(1 + 0.16 * Math.pow(X, -0.577), -0.18897 * Math.pow(X, -0.595)); }
  const zp = C(q.zp.re, q.zp.im), km = sc(km0, k0), kmZm = mul(km, Zm), alpha = div(C(0, 2 * k0 / r1), zp), beta = div(sc(mul(J, kmZm), 2 * r1 / (r2 * r2 - r1 * r1)), zp), km2 = mul(km, km);
  const B = [[sub(alpha, C(k0 * k0)), sc(alpha, -1)], [sc(beta, -1), sub(beta, km2)]];
  const h = l / N, n = 2 * (N + 3), ix = (i, j) => 2 * (i + 1) + j;
  const bvp = bcs => { const rows = []; const mk = () => ({ m: new Map(), b: ZERO }), put = (r, k, z) => r.m.set(k, add(r.m.get(k) || ZERO, z));
    for (let i = 0; i <= N; i++) for (let j = 0; j < 2; j++) { const r = mk(); put(r, ix(i - 1, j), C(1 / (h * h))); put(r, ix(i + 1, j), C(1 / (h * h))); put(r, ix(i, j), C(-2 / (h * h))); put(r, ix(i, 0), sc(B[j][0], -1)); put(r, ix(i, 1), sc(B[j][1], -1)); rows.push(r); }
    bcs.forEach(bc => { const r = mk(); bc.coef.forEach(([k, z]) => put(r, k, z)); r.b = bc.rhs; rows.push(r); });
    rows.forEach(r => { r.k = Math.min(...r.m.keys()); }); rows.sort((x, y) => x.k - y.k);
    for (let col = 0; col < n; col++) { let pv = -1, best = 0; for (let rr = col; rr < Math.min(n, col + 16); rr++) { const z = rows[rr].m.get(col); if (z && abs(z) > best) { best = abs(z); pv = rr; } }
      if (pv < 0) throw new Error('singular at ' + col); const t = rows[col]; rows[col] = rows[pv]; rows[pv] = t; const P = rows[col], pc = P.m.get(col);
      for (let rr = col + 1; rr < Math.min(n, col + 16); rr++) { const z = rows[rr].m.get(col); if (!z) continue; const fct = div(z, pc);
        P.m.forEach((w, k) => { if (k > col) rows[rr].m.set(k, sub(rows[rr].m.get(k) || ZERO, mul(fct, w))); }); rows[rr].m.delete(col); rows[rr].b = sub(rows[rr].b, mul(fct, P.b)); } }
    const x = new Array(n); for (let rr = n - 1; rr >= 0; rr--) { let s = rows[rr].b; rows[rr].m.forEach((w, k) => { if (k > rr) s = sub(s, mul(w, x[k])); }); x[rr] = div(s, rows[rr].m.get(rr)); } return x; };
  const D = (i, j) => [[ix(i + 1, j), C(1 / (2 * h))], [ix(i - 1, j), C(-1 / (2 * h))]], V = (i, j) => [[ix(i, j), ONE]], val = (x, cf) => cf.reduce((s, [k, z]) => add(s, mul(z, x[k])), ZERO);
  const jk0 = C(0, -k0), inv2 = T => { const d = sub(mul(T[0], T[3]), mul(T[1], T[2])); return [div(T[3], d), div(sc(T[1], -1), d), div(sc(T[2], -1), d), div(T[0], d)]; };
  const tmMul = (A, Bm) => [add(mul(A[0], Bm[0]), mul(A[1], Bm[2])), add(mul(A[0], Bm[1]), mul(A[1], Bm[3])), add(mul(A[2], Bm[0]), mul(A[3], Bm[2])), add(mul(A[2], Bm[1]), mul(A[3], Bm[3]))];
  const tmSeg = (k, Z, L) => { const kl = sc(k, L), cs = ccos(kl), sn = csin(kl); return [cs, mul(mul(J, Z), sn), div(mul(J, sn), Z), cs]; };
  const cfeCol = j => { const x = bvp([{ coef: V(0, 0), rhs: j === 0 ? ONE : ZERO }, { coef: D(0, 0), rhs: j === 1 ? sc(jk0, Z1) : ZERO }, { coef: D(0, 1), rhs: ZERO }, { coef: D(N, 0), rhs: ZERO }]);
    return [val(x, V(N, 1)), sc(div(val(x, D(N, 1)), mul(J, kmZm)), -1 / Z2)]; };
  const cfcCol = j => { const x = bvp([{ coef: V(0, 1), rhs: j === 0 ? ONE : ZERO }, { coef: D(0, 1), rhs: j === 1 ? sc(mul(J, kmZm), -Z2) : ZERO }, { coef: D(0, 0), rhs: ZERO }, { coef: D(N, 1), rhs: ZERO }]);
    return [val(x, V(N, 0)), sc(div(val(x, D(N, 0)), jk0), 1 / Z1)]; };
  const a = cfeCol(0), b = cfeCol(1), e = cfcCol(0), g = cfcCol(1); let T = inv2([a[0], b[0], a[1], b[1]]);
  if (gap > 1e-6) T = tmMul(T, tmSeg(km, sc(Zm, Z2), gap)); T = tmMul(T, inv2([e[0], g[0], e[1], g[1]]));
  return 20 * Math.log10(abs(add(add(T[0], div(T[1], C(Z1))), add(mul(C(Z1), T[2]), T[3]))) / 2); }
(async () => {
  const S = path.resolve(process.env.BEFORE), P = path.resolve(process.env.PAGE || path.join(__dirname, '..', '..', '..', 'web', 'index.html'));
  const pick = (din, ratio, lch, fl, por, rho, tC) => ({ dpipe: din * 25.4, dsh: din * ratio * 25.4, lch: lch * 25.4, lperf: fl * lch * 25.4, dh: 3, tw: 1.2, rho, sigma: por / 100, tC, M: 0 });
  const FD = [[pick(2.5, 1.6, 16, 0.3, 10, 0, 20), 500], [pick(2.5, 1.6, 16, 0.3, 10, 100, 400), 1000], [pick(2.5, 2.4, 30, 0.5, 25, 100, 400), 1000], [pick(2.5, 2.4, 30, 0.5, 25, 100, 400), 2500],
    [pick(1.5, 2.4, 30, 0.5, 40, 100, 20), 1500], [pick(4, 1.6, 16, 0.5, 20, 0, 400), 800], [pick(4, 1.6, 30, 0.5, 35, 100, 20), 3000], [pick(2.5, 1.6, 8, 0.3, 5, 100, 20), 600]];
  const before = await run(S, FD), after = await run(P, FD), cat = catRange(P);
  const fdRes = after.fdIn.map((q, i) => { const a = fdTL(q, 400), b = fdTL(q, 800); return { p: q.p, f: q.f, fd400: +a.toFixed(4), fd800: +b.toFixed(4), richardson: +(b + (b - a) / 3).toFixed(4), modal: q.page, old: before.fdIn[i].page }; });
  // where the old solve breaks: first frequency per case, against the new
  const brk = before.cases.map((c, i) => { const a = after.cases[i]; if (c.err || a.err) return null; let k = -1, why = '';
    for (let j = 0; j < FS.length; j++) { const o = c.raw[j], n = a.raw[j]; if (typeof o !== 'number') { k = j; why = 'not finite'; break; } if (Math.abs(o - n) > 0.1) { k = j; why = 'off by ' + (o - n).toFixed(2) + ' dB'; break; } }
    return k < 0 ? null : { p: c.p, f: FS[k], why, old: c.raw[k], neu: a.raw[k], shownOld: c.shown[k] }; }).filter(Boolean);
  const absorbSame = before.absorb.every((c, i) => JSON.stringify(c.tl) === JSON.stringify(after.absorb[i].tl));
  const newBad = after.cases.filter(c => !c.err && c.raw.some(v => typeof v !== 'number' || v < 0)).length;
  console.log(JSON.stringify({ FS, cat, nCases: after.cases.length, nBroken: brk.length, broken: brk, absorbBitIdentical: absorbSame, nAbsorb: after.absorb.length, newNotFiniteOrNegative: newBad, fd: fdRes, before: before.cases, after: after.cases }));
})();
