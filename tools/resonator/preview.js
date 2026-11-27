/* LINEAR PREVIEW of a resonator design on a recording: the recording is filtered by the magnitude of the design's plane-wave
   transfer function H(f) = a_out / a_in (the element between anechoic pipes, at one gas temperature, no time variation).
     node tools/resonator/preview.js <candidates.json> <candidateKey> <in.wav> <outPrefix>
   writes <outPrefix>_before.wav and <outPrefix>_after_LINEAR_PREVIEW.wav: both 20 Hz high-passed (4th-order
   Butterworth magnitude, zero phase), the after scaled to the before's RMS (matched loudness), then one common gain so
   the louder peak is -3 dBFS; 16-bit mono.  Above the design's plane-wave limit H is faded to 1 over half an octave
   (the model says nothing there).  What it leaves out: the rest of the exhaust's standing waves (insertion, not
   transmission, is what the ear gets), the RPM- and load-dependent gas temperature, flow noise.  It is a listening aid,
   not a prediction of the car. */
'use strict';
const fs = require('fs');
function readWav(p) {
  const b = fs.readFileSync(p); let o = 12, fmt = null, data = null;
  while (o + 8 <= b.length) { const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4);
    if (id === 'fmt ') fmt = { ch: b.readUInt16LE(o + 10), fs: b.readUInt32LE(o + 12), bits: b.readUInt16LE(o + 22) };
    if (id === 'data') data = b.subarray(o + 8, o + 8 + n); o += 8 + n + (n & 1); }
  const bps = fmt.bits / 8, N = Math.floor(data.length / bps / fmt.ch), x = new Float64Array(N);
  for (let i = 0; i < N; i++) { const p0 = i * bps * fmt.ch; let v;
    if (fmt.bits === 16) v = data.readInt16LE(p0) / 32768; else if (fmt.bits === 24) v = data.readIntLE(p0, 3) / 8388608; else if (fmt.bits === 32) v = data.readInt32LE(p0) / 2147483648; else throw new Error('bits ' + fmt.bits);
    x[i] = v; }
  return { x, fs: fmt.fs };
}
function writeWav(p, x, fs_) {
  const N = x.length, b = Buffer.alloc(44 + 2 * N);
  b.write('RIFF', 0); b.writeUInt32LE(36 + 2 * N, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(fs_, 24); b.writeUInt32LE(2 * fs_, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(2 * N, 40);
  for (let i = 0; i < N; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), 44 + 2 * i);
  fs.writeFileSync(p, b);
}
function fft(re, im, inv) {   // in place, radix 2
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = 2 * Math.PI / len * (inv ? 1 : -1), wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) { const a = i + k, b2 = a + len / 2, tr = re[b2] * cr - im[b2] * ci, ti = re[b2] * ci + im[b2] * cr;
        re[b2] = re[a] - tr; im[b2] = im[a] - ti; re[a] += tr; im[a] += ti; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
function filterBoth(x, fs_, Hof) {   // returns [before, after], both high-passed
  let n = 1; while (n < x.length) n <<= 1;
  const re = new Float64Array(n), im = new Float64Array(n); re.set(x); fft(re, im, false);
  const ra = new Float64Array(n), ia = new Float64Array(n);
  for (let k = 0; k <= n / 2; k++) {
    const f = k * fs_ / n, hp = f > 0 ? 1 / Math.sqrt(1 + Math.pow(20 / f, 8)) : 0, H = Hof(f);
    const r0 = re[k] * hp, i0 = im[k] * hp;
    re[k] = r0; im[k] = i0; ra[k] = r0 * H[0] - i0 * H[1]; ia[k] = r0 * H[1] + i0 * H[0];
    if (k > 0 && k < n / 2) { re[n - k] = r0; im[n - k] = -i0; ra[n - k] = ra[k]; ia[n - k] = -ia[k]; }
  }
  fft(re, im, true); fft(ra, ia, true);
  return [re.subarray(0, x.length), ra.subarray(0, x.length)];
}
function rms(x) { let s = 0; for (const v of x) s += v * v; return Math.sqrt(s / x.length); }
function peak(x) { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); return m; }
function makeH(cand) {
  const G = cand.Hgrid, fc = cand.fCut;
  return f => {
    if (f < 1) return [1, 0];
    let h;
    if (f >= G.length) h = [1, 0]; else { const i = Math.floor(f) - 1, t = f - Math.floor(f), a = G[Math.max(0, i)], b = G[Math.min(G.length - 1, i + 1)]; h = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    // magnitude only (zero phase): the element's phase is mostly its bulk delay, which is inaudible, and dropping it keeps
    // before and after lined up sample for sample
    const w = Math.min(1, Math.max(0, Math.log2(f / fc) / 0.5));   // 0 below the limit, 1 half an octave above
    const mag = Math.hypot(h[0], h[1]), m2 = mag * (1 - w) + w;
    return [m2, 0];
  };
}
if (require.main === module) {
  const [cj, key, inWav, outPrefix] = process.argv.slice(2);
  const cand = JSON.parse(fs.readFileSync(cj, 'utf8')).find(c => c.key === key);
  const { x, fs: fs_ } = readWav(inWav);
  const [b, a] = filterBoth(x, fs_, makeH(cand));
  const ga = rms(b) / rms(a), g = Math.pow(10, -3 / 20) / Math.max(peak(b), peak(a) * ga);
  writeWav(outPrefix + '_before.wav', b.map(v => v * g), fs_);
  writeWav(outPrefix + '_after_LINEAR_PREVIEW.wav', a.map(v => v * g * ga), fs_);
  console.log(key + ': ' + inWav.split('/').pop() + ' -> ' + outPrefix + '_{before,after_LINEAR_PREVIEW}.wav; loudness matched (after x ' + ga.toFixed(3) + '), common gain ' + (20 * Math.log10(g)).toFixed(1) + ' dB');
}
module.exports = { readWav, writeWav, fft, filterBoth, makeH };
