'use strict';
/* tools/muffler/system.js (muffler round one, item 3): the played exhaust system as a plane-wave chain, its response from
   the exhaust valve to the sound radiated at the tailpipe, and the ring-down of that response by octave band.

   bankChain(sys, mufEl, o): one bank of the page's played system (tools/muffler/dump_system.js output: spec.opt.collectors[0]
   segs and spec.exhaust per_cyl), from the valve of one cylinder: its primary (driven at the valve, a volume-velocity source
   at an otherwise closed end: the valves are shut between firings, ASSUMED for all four), the other three primaries as closed
   side branches at the collector, the collector's segments (cones as 8 steps each), the pipe, the muffler element in place of
   the muffler's segment, the tailpipe. The H-pipe is left out, as the page leaves it out for this preset (its notes).
   response: H(f) = j w rho q_tail / q_valve, the monopole far-field pressure of the tail per unit source (arbitrary scale),
   with the unflanged end's radiation impedance Z0 [(ka)^2 / 4 + j 0.6133 ka] (Levine and Schwinger, low-ka form, ka < 1.5).
   ringdown(H at f_k = k df, df): octave bands 63-4,000 Hz (third-order Butterworth band weights, zero phase), the analytic
   signal by one inverse FFT of the positive-frequency spectrum, its envelope smoothed over 1 ms; "time to fall 20 dB": from
   the band's envelope peak to the last time the envelope is within 20 dB of it. Q of each resonance of |H| in the band:
   centre over half-power width (peaks at least 3 dB above both neighbouring minima). */
const X = require('./model.js');

function fft(re, im, inv) {   // in place, radix 2
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
      re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

function segEls(segs, o) {   // [{L, d0, d1}] (m) -> duct elements, a cone as 8 steps of equal length
  const els = []; let dPrev = null;
  segs.forEach(s => { const n = Math.abs(s.d1 - s.d0) > 1e-5 ? 8 : 1;
    for (let i = 0; i < n; i++) { const dm = s.d0 + (s.d1 - s.d0) * (i + 0.5) / n; if (dPrev != null && Math.abs(dm - dPrev) > 1e-6) els.push(X.step(dPrev, dm, {})); els.push(X.duct(s.L / n, dm, { loss: o.loss !== false })); dPrev = dm; } });
  return { els, dEnd: dPrev, dStart: segs.length ? segs[0].d0 : null };
}
/* sys: the dump; mufEl: the muffler's 2 x 2 element (null: keep the dump's plain muffler segment, the empty box as played);
   o.mufIndex: which collector segment is the muffler (default: the widest) */
function bankChain(sys, mufEl, o = {}) {
  const S = sys.spec, prim = S.exhaust.per_cyl[0], col = S.opt.collectors[0].segs, iM = o.mufIndex != null ? o.mufIndex : col.reduce((k, s, i) => s.d0 > col[k].d0 ? i : k, 0);
  const pr = segEls(prim, o), others = prim.reduce((a, s) => a + s.L, 0), dPr = prim[0].d0, nOther = (S.opt.collectors[0].cyls || [0, 1, 2, 3]).length - 1;
  const before = segEls(col.slice(0, iM), o), after = segEls(col.slice(iM + 1), o), dm = col[iM].d0;
  const els = [...pr.els];
  // the collector's mouth: the other primaries as closed tubes (their valves shut) at the junction
  els.push(X.shunt((f, g) => X.sc(X.closedTubeY(X.area(dPr), others, { dw: dPr })(f, g), nOther)));
  els.push(X.step(dPr, before.dStart, {}), ...before.els);
  const dIn = before.dEnd, dOut = after.dStart;
  if (mufEl) { if (Math.abs(dIn - o.dPipe) > 1e-6) els.push(X.step(dIn, o.dPipe, {})); els.push(mufEl); if (Math.abs(o.dPipe - dOut) > 1e-6) els.push(X.step(o.dPipe, dOut, {})); }
  else els.push(X.step(dIn, dm, {}), X.duct(col[iM].L, dm, {}), X.step(dm, dOut, {}));
  els.push(...after.els);
  return { T: X.chain(els), dTail: after.dEnd, dSrc: dPr, mufL: col[iM].L, mufD: dm };
}
// o.src: 'rigid' (default: a volume-velocity source at a shut valve) or 'anechoic' (a source of the primary's own impedance:
// nothing comes back from the engine end; a bound, not a model of an open valve)
function response(B, g, f, o = {}) {
  const T = B.T(f, g), a = B.dTail / 2, k = 2 * Math.PI * f / g.c, Z0 = g.rho * g.c / X.area(B.dTail), Zr = X.cx(Z0 * (k * a) ** 2 / 4, Z0 * 0.6133 * k * a);
  let den = X.add(X.mul(T[2], Zr), T[3]);
  if (o.src === 'anechoic') den = X.add(den, X.sc(X.add(X.mul(T[0], Zr), T[1]), X.area(B.dSrc) / (g.rho * g.c)));
  const qe = X.div(X.ONE, den);   // q_tail per q_valve
  return X.mul(X.cx(0, 2 * Math.PI * f * g.rho), qe);
}
// the muffler alone between anechoic pipes: transmitted over incident wave
function mufAlone(el, g, d, f) { const T = el(f, g), Z = g.rho * g.c / X.area(d); return X.div(X.cx(2), X.add(X.add(T[0], X.sc(T[1], 1 / Z)), X.add(X.sc(T[2], Z), T[3]))); }

const BANDS = [63, 125, 250, 500, 1000, 2000, 4000];
function ringdown(H, df, o = {}) {
  const n = 2 * (H.length - 1), dt = 1 / (n * df), out = [];
  BANDS.forEach(fc => {
    const re = new Float64Array(n), im = new Float64Array(n), B = Math.SQRT2 - Math.SQRT1_2;
    for (let k = 1; k < H.length - 1; k++) { const f = k * df, x = (f / fc - fc / f) / B, w = 1 / Math.sqrt(1 + x ** 6); re[k] = 2 * H[k].re * w; im[k] = 2 * H[k].im * w; }
    fft(re, im, true);
    const env = new Float64Array(n); for (let i = 0; i < n; i++) env[i] = re[i] * re[i] + im[i] * im[i];
    const m = Math.max(1, Math.round(0.001 / dt)), sm = new Float64Array(n); let acc = 0; for (let i = 0; i < n; i++) { acc += env[i]; if (i >= m) acc -= env[i - m]; sm[i] = acc / Math.min(i + 1, m); }
    const half = n / 2; let ip = 0; for (let i = 0; i < half; i++) if (sm[i] > sm[ip]) ip = i;
    const thr = sm[ip] * 0.01; let il = ip; for (let i = ip; i < half; i++) if (sm[i] >= thr) il = i;
    // Q of resonances in the band
    const lo = fc / Math.SQRT2, hi = fc * Math.SQRT2, mag = H.map(h => X.abs(h)), Qs = [];
    for (let k = Math.max(2, Math.ceil(lo / df)); k < Math.min(H.length - 2, Math.floor(hi / df)); k++) {
      if (!(mag[k] > mag[k - 1] && mag[k] >= mag[k + 1])) continue;
      let a = k; while (a > 1 && mag[a - 1] <= mag[a]) a--; let b = k; while (b < H.length - 2 && mag[b + 1] <= mag[b]) b++;
      if (20 * Math.log10(mag[k] / Math.max(mag[a], mag[b])) < 3) continue;
      const hp = mag[k] / Math.SQRT2; let l = k, r = k; while (l > a && mag[l] > hp) l--; while (r < b && mag[r] > hp) r++;
      if (mag[l] > hp || mag[r] > hp) continue;
      const fl = (l + (hp - mag[l]) / (mag[l + 1] - mag[l])) * df, fr = (r - 1 + (mag[r - 1] - hp) / (mag[r - 1] - mag[r])) * df;
      Qs.push({ f: k * df, Q: (k * df) / (fr - fl), dB: 20 * Math.log10(mag[k]) }); }
    out.push({ fc, t20_ms: (il - ip) * dt * 1000, peak_ms: ip * dt * 1000, Q: Qs });
  });
  return out;
}
module.exports = { fft, segEls, bankChain, response, mufAlone, ringdown, BANDS };
