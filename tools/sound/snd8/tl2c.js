// tl2c.js (sound round eight, item 2b) - the generic two-chamber can (web/index.html sndMufLayout 'baffle': two chambers of
// the case in series joined by one baffle hole, the hole a pipe of t + 0.785 d) on the page's solver (tools/sound/snd6/tl.js,
// the two-station pulse test) against the plane-wave transfer matrix of the same geometry, for the hole the generic layout
// uses (the pipe's bore) and smaller holes; and the three-pass layout (sndMuf3) of the same case for comparison.
// Case: the Quick build's default can (two chambers 179 mm (7.0 in) across, 330 mm (13.0 in) long in all, a 76.2 mm
// (3.0 in) pipe). Cold air, c = 343 m/s. Env: DX (m, default 0.01), HOLES (mm list), F (Hz list).
//   node tools/sound/snd8/tl2c.js
const L = require('../irregular/lib.js'), T = require('../snd6/tl.js');
const D = 0.179, Ltot = 0.330, d = 0.0762, t = 0.0015, c = 343.2, rho = 1.204, DX = +(process.env.DX || 0.01);
const F = (process.env.F || '62.5,125,187.5,250,375,500,750,1000').split(',').map(Number);
const holes = (process.env.HOLES || '76.2,60,38,25').split(',').map(v => +v / 1000);
// plane-wave transfer matrix of a chain of straight pieces [{L, d}], equal inlet and outlet pipes: TL = 20 log10 |A + B/Z + Z C + D| / 2
function tmTL(chain, f) { const k = 2 * Math.PI * f / c; let M = [[1, 0], [0, 1]].map(r => r.map(v => ({ re: v, im: 0 })));
  const mul = (A, B) => [[0, 1].map(j => add(cm(A[0][0], B[0][j]), cm(A[0][1], B[1][j]))), [0, 1].map(j => add(cm(A[1][0], B[0][j]), cm(A[1][1], B[1][j])))];
  const cm = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }), add = (a, b) => ({ re: a.re + b.re, im: a.im + b.im });
  for (const e of chain) { const S = Math.PI / 4 * e.d * e.d, Z = rho * c / S, cs = Math.cos(k * e.L), sn = Math.sin(k * e.L); M = mul(M, [[{ re: cs, im: 0 }, { re: 0, im: Z * sn }], [{ re: 0, im: sn / Z }, { re: cs, im: 0 }]]); }
  const Z0 = rho * c / (Math.PI / 4 * d * d), s = add(add(M[0][0], { re: M[0][1].re / Z0, im: M[0][1].im / Z0 }), add({ re: M[1][0].re * Z0, im: M[1][0].im * Z0 }, M[1][1]));
  return 20 * Math.log10(Math.hypot(s.re, s.im) / 2); }
const out = [], T0 = c * c / (L.WS.GAM * L.WS.RG);
for (const dh of holes) { const le = t + 0.785 * dh, lc = (Ltot - le) / 2, segs = [{ L: lc, d0: D, d1: D }, { L: le, d0: dh, d1: dh }, { L: lc, d0: D, d1: D }];
  const t0 = Date.now(), r = T.tl({ d, T0, segs }, F, { dx: DX });
  const tm = F.map(f => +tmTL([{ L: lc, d: D }, { L: le, d: dh }, { L: lc, d: D }], f).toFixed(2));
  const row = { hole_mm: +(dh * 1000).toFixed(1), hole_in: +(dh / 0.0254).toFixed(2), f: F, solver: r.tl, tmm: tm, worst: +Math.max(...r.tl.map((v, i) => Math.abs(v - tm[i]))).toFixed(2), s: (Date.now() - t0) / 1000 };
  out.push(row); console.error(JSON.stringify(row)); }
// the three-pass layout in the same case
{ const src = L.grab('sndMuf3'), f2 = x => x.toFixed(0), M3 = new Function('cdim', 'clen', 'return ' + src)(f2, f2)(D, Ltot, d);
  if (M3) { const t0 = Date.now(), r = T.tl({ d, T0, segs: M3.segs, pieces: M3.stubs.map(q => ({ x: q.at, stub: q.stub })), perfs: M3.perfs }, F, { dx: Math.min(DX, 0.005) });
    out.push({ layout: 'three-pass (sndMuf3) in the same case', f: F, solver: r.tl, s: (Date.now() - t0) / 1000 }); console.error(JSON.stringify(out[out.length - 1])); } }
require('fs').writeFileSync(require('path').join(__dirname, 'results', 'tl2c.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out));
