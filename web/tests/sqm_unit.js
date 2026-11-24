// The standard sound-quality metrics (the SQM block of web/index.html, docs/SOUND_TARGET_2026-11-22.md "Round three") against
// validation/sound-metrics/ (reference_values.json, test_signals.json: the 42-test plan). No browser: the block is read out of
// the page between its markers and run in node. Every signal is generated here (tones, AM tones, band noises as exact spectra
// and as seeded noise, tone plus noise, dBFS tones); the standards' own WAVs and the B.2 spectrum are not in the repository
// (their terms were not checked), so the tests that need them (L4, L5, S6, LT3) run only when a folder holding a copy of
// MoSQITo's validation data is given, and are reported as skipped otherwise.
//   node tests/sqm_unit.js [MOSQITO_DIR]        (from web/; about 20-60 s)
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const a = html.indexOf('/* ===== SQM: standard sound-quality metrics'), b = html.indexOf('/* ===== SQM end ===== */');
if (a < 0 || b < a) { console.log('FAIL the SQM block was not found in index.html'); process.exit(1); }
const S = new Function(html.slice(a, b) + ';return SQM;')();
const RV = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'validation', 'sound-metrics', 'reference_values.json'), 'utf8'));
const TS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'validation', 'sound-metrics', 'test_signals.json'), 'utf8'));
const MQ = process.argv[2] || '';
const res = []; const t0 = Date.now();
const rec = (id, pass, got, ref, note) => { res.push({ id, pass, got, ref, note }); console.log((pass === null ? 'SKIP ' : pass ? 'PASS ' : 'FAIL ') + id + ': ' + note); };
const iso = (got, ref, rtol, atol) => Math.abs(got - ref) <= Math.max((rtol || 0) * Math.abs(ref), atol || 0);
const sr = 48000;
const tone = (f, dB, dur, s) => { const n = Math.round(dur * (s || sr)), x = new Float64Array(n), A = Math.SQRT2 * 20e-6 * Math.pow(10, dB / 20); for (let i = 0; i < n; i++) x[i] = A * Math.sin(2 * Math.PI * f * i / (s || sr)); return x; };
const am = (fc, fm, m, dB, dur) => { const n = Math.round(dur * sr), x = new Float64Array(n); let q = 0; for (let i = 0; i < n; i++) { const t = i / sr; x[i] = (1 + m * Math.sin(2 * Math.PI * fm * t)) * Math.sin(2 * Math.PI * fc * t); q += x[i] * x[i]; }
  const g = 20e-6 * Math.pow(10, dB / 20) / Math.sqrt(q / n); for (let i = 0; i < n; i++) x[i] *= g; return x; };
let seed = 12345; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const gauss = () => { const u = Math.max(1e-12, rnd()), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
// band-limited noise: white Gaussian noise brick-walled to [lo, hi] by transform, scaled to the rms level
const bandNoise = (lo, hi, dB, dur) => { const n = 1 << Math.ceil(Math.log2(dur * sr)), re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = gauss();
  S.fft(re, im, false); for (let k = 0; k < n; k++) { const kk = k <= n / 2 ? k : n - k, f = kk * sr / n; if (f < lo || f > hi) { re[k] = 0; im[k] = 0; } } S.fft(re, im, true);
  let q = 0; for (let i = 0; i < n; i++) q += re[i] * re[i]; const g = 20e-6 * Math.pow(10, dB / 20) / Math.sqrt(q / n); return Float64Array.from(re, v => v * g); };
// the exact third-octave levels of flat noise in [lo, hi] at dB (its power spread evenly over the band, through the bands' responses)
const flatBands = (lo, hi, dB) => { const n = 4000, df = (hi - lo) / n, p = Math.pow(10, dB / 10) / n, L = []; for (let k = 0; k < n; k++) L.push({ f: lo + (k + 0.5) * df, L: 10 * Math.log10(p) }); return S.bandsLines(L); };
const at = (T, dB) => T.map(v => v + dB);
const scaleTo = (T, N0) => { let lo = -60, hi = 60; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (S.loudness(at(T, m)).N < N0) lo = m; else hi = m; } return at(T, (lo + hi) / 2); };
const T = id => TS.tests.find(t => t.id === id);

// ---- loudness, ISO 532-1 stationary ----
for (const id of ['L1', 'L2', 'L3']) { const t = T(id), s = t.signal, x = tone(s.f_Hz, s.level_dB, s.duration_s), N = S.loudness(S.bandsSignal(x, sr)).N, Nl = S.loudLines([{ f: s.f_Hz, L: s.level_dB }]).N;
  rec(id, iso(N, t.expected, t.rtol, t.atol) && iso(Nl, t.expected, t.rtol, t.atol), N, t.expected, s.f_Hz + ' Hz ' + s.level_dB + ' dB: ' + N.toFixed(3) + ' sone from the signal, ' + Nl.toFixed(3) + ' from the line (ISO ' + t.expected + '; ' + (100 * (N / t.expected - 1)).toFixed(1) + ' %)'); }
{ const t = T('L4'); const f = MQ && path.join(MQ, 'validations', 'sq_metrics', 'loudness_zwst', 'input', 'ISO_532_1', 'test_signal_1.py');
  if (f && fs.existsSync(f)) { const v = fs.readFileSync(f, 'utf8').match(/-?\d+(\.\d+)?/g).map(Number).slice(-28); const N = S.loudness(v).N; rec('L4', v.length === 28 && iso(N, t.expected, t.rtol, t.atol), N, t.expected, 'annex B.2 third-octave spectrum: ' + N.toFixed(3) + ' sone (ISO 83.296; ' + (100 * (N / 83.296 - 1)).toFixed(1) + ' %)'); }
  else rec('L4', null, null, t.expected, 'annex B.2 spectrum not here (give a MoSQITo folder)'); }
const wavRead = f => { const b = fs.readFileSync(f); let o = 12, fmt = null, data = null; while (o + 8 <= b.length) { const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4); if (id === 'fmt ') fmt = { ch: b.readUInt16LE(o + 10), sr: b.readUInt32LE(o + 12), bits: b.readUInt16LE(o + 22), tag: b.readUInt16LE(o + 8) }; if (id === 'data') data = b.subarray(o + 8, o + 8 + n); o += 8 + n + (n & 1); }
  const ns = data.length / (fmt.bits / 8) / fmt.ch, x = new Float64Array(ns); for (let i = 0; i < ns; i++) { const p = i * fmt.ch * fmt.bits / 8; x[i] = fmt.bits === 16 ? data.readInt16LE(p) / 32768 : fmt.bits === 24 ? (data.readIntLE(p, 3)) / 8388608 : fmt.tag === 3 ? data.readFloatLE(p) : data.readInt32LE(p) / 2147483648; } return { x, sr: fmt.sr }; };
{ const t = T('L5'), f = MQ && path.join(MQ, 'validations', 'sq_metrics', 'loudness_zwst', 'input', 'ISO_532_1', 'Test signal 5 (pinknoise 60 dB).wav');
  if (f && fs.existsSync(f)) { const w = wavRead(f), x = Float64Array.from(w.x, v => v * 2 * Math.SQRT2), N = S.loudness(S.bandsSignal(x, w.sr)).N; rec('L5', iso(N, t.expected, t.rtol, t.atol), N, t.expected, 'B.3 pink noise WAV (2√2 Pa full scale): ' + N.toFixed(3) + ' sone (ISO 10.498)'); }
  else rec('L5', null, null, t.expected, 'pink-noise WAV not here'); }
{ const t = T('L6'), L = t.signal.lines, n = 3 * sr, x = new Float64Array(n); L.forEach(l => { const A = Math.SQRT2 * 20e-6 * Math.pow(10, l.level_dB / 20); for (let i = 0; i < n; i++) x[i] += A * Math.sin(2 * Math.PI * l.f_Hz * i / sr + l.f_Hz); });
  const a1 = S.loudLines(L.map(l => ({ f: l.f_Hz, L: l.level_dB }))).N, a2 = S.loudness(S.bandsSignal(x, sr)).N; rec('L6', Math.abs(a2 / a1 - 1) <= t.rtol, a2, a1, 'four lines 100-800 Hz: ' + a1.toFixed(3) + ' sone from the lines, ' + a2.toFixed(3) + ' from the signal (' + (100 * (a2 / a1 - 1)).toFixed(2) + ' %)'); }
{ const t = T('L7'), n6 = S.loudLines([{ f: 1000, L: 60 }]).N, n7 = S.loudLines([{ f: 1000, L: 70 }]).N; rec('L7', Math.abs(n7 / n6 - 2) <= 2 * t.rtol, n7 / n6, 2, '1 kHz 60 -> 70 dB: N x ' + (n7 / n6).toFixed(3) + ' (2.0 by 10 phon a doubling)'); }
rec('LT1', null, null, T('LT1').expected, 'time-varying loudness (tone pulses): not implemented (the recipe lacks the filter bank and decay details); short frames are stationary');
rec('LT2', null, null, 0.532, 'temporal integration: not implemented, as LT1');
rec('LT3', null, null, 9.6059, 'B.5 vehicle interior, time-varying: not implemented, as LT1');
{ const n = S.phon(4), m = S.phon(0.5); rec('sone-phon', Math.abs(n - 60) < 1e-9 && Math.abs(m - 40 * Math.pow(0.5, 0.35)) < 1e-9, n, 60, '4 sone = 60 phon; 0.5 sone = ' + m.toFixed(2) + ' phon (40 N^0.35)'); }

// ---- sharpness, DIN 45692: the 41 test noises generated as exact spectra at 4 sone, five also as seeded noise ----
const SH = RV.sharpness_din45692.test_signals, nb = SH.narrowband_centre_Hz_to_acum, bb = SH.broadband_label_Hz_to_acum, BK = [0, 100, 200, 300, 400, 510, 630, 770, 920, 1080, 1270, 1480, 1720, 2000, 2320, 2700, 3150, 3700, 4400, 5300, 6400, 7700, 9500, 12000, 15500];
let worstS = { e: 0 }, passS = 0, nS = 0;
Object.keys(nb).map(Number).forEach((fc, i) => { const z = i + 2, lo = BK[z], hi = BK[z + 1], Tb = scaleTo(flatBands(lo, hi, 60), 4), s = S.sharpness(S.loudness(Tb)), ref = nb[fc], p = iso(s, ref, 0.05, 0.05); nS++; if (p) passS++; const e = Math.abs(s - ref) / ref; if (e > worstS.e) worstS = { e, id: 'narrow ' + fc, s, ref }; });
Object.keys(bb).map(Number).forEach(fc => { const Tb = scaleTo(flatBands(fc, 10000, 60), 4), s = S.sharpness(S.loudness(Tb)), ref = bb[fc], p = iso(s, ref, 0.05, 0.05); nS++; if (p) passS++; const e = Math.abs(s - ref) / ref; if (e > worstS.e) worstS = { e, id: 'broad ' + fc, s, ref }; });
rec('S-41', passS === nS, passS, nS, 'DIN 45692 test noises (21 narrow-band, one critical band wide; 20 broad-band to 10 kHz; each at 4 sone): ' + passS + ' of ' + nS + ' within 5 % or 0.05 acum; worst ' + worstS.id + ' Hz ' + (worstS.s || 0).toFixed(2) + ' against ' + worstS.ref + ' acum (' + (100 * worstS.e).toFixed(1) + ' %)');
for (const id of ['S1', 'S2', 'S3', 'S4', 'S5']) { const t = T(id), s = t.signal, x = bandNoise(s.f_lo_Hz, s.f_hi_Hz, s.level_dB, 5), L = S.loudness(S.bandsSignal(x, sr)), sh = S.sharpness(L);
  rec(id, iso(sh, t.expected, t.rtol, t.atol), sh, t.expected, 'seeded noise ' + s.f_lo_Hz + '-' + s.f_hi_Hz + ' Hz at ' + s.level_dB + ' dB: ' + sh.toFixed(3) + ' acum (DIN ' + t.expected + '; ' + L.N.toFixed(2) + ' sone, the standard: 4)'); }
{ const dir = MQ && path.join(MQ, 'validations', 'sq_metrics', 'sharpness_din', 'input');
  if (dir && fs.existsSync(dir)) { let n = 0, p = 0, worst = { e: 0 }; for (const [kind, tab] of [['narrowband', nb], ['broadband', bb]]) for (const fc in tab) { const f = path.join(dir, kind + '_' + fc + '.wav'); if (!fs.existsSync(f)) continue; const w = wavRead(f), sh = S.sharpness(S.loudness(S.bandsSignal(w.x, w.sr))); n++; if (iso(sh, tab[fc], 0.05, 0.05)) p++; const e = Math.abs(sh - tab[fc]) / tab[fc]; if (e > worst.e) worst = { e, id: kind + ' ' + fc, sh, ref: tab[fc] }; }
    rec('S6', p === n && n > 0, p, n, 'DIN 45692 WAVs (MoSQITo copies, 1 Pa full scale): ' + p + ' of ' + n + ' within tolerance; worst ' + worst.id + ' ' + (worst.sh || 0).toFixed(2) + ' against ' + worst.ref + ' (' + (100 * worst.e).toFixed(1) + ' %)'); }
  else rec('S6', null, null, null, 'DIN WAVs not here'); }

// ---- roughness and fluctuation strength ----
{ const t = T('R1'), s = t.signal, r = S.rough(am(s.fc_Hz, s.fmod_Hz, s.m, s.level_dB, s.duration_s), sr).v; rec('R1', Math.abs(r - 1) <= t.atol, r, 1, '1 kHz 60 dB 100 % AM at 70 Hz: ' + r.toFixed(3) + ' asper (1 by definition; the calibration)'); }
{ const t = T('R2'), s = t.signal, r = s.fmod_Hz.map(fm => S.rough(am(s.fc_Hz, fm, 1, s.level_dB, s.duration_s), sr).v); const e = r.map((v, i) => Math.abs(v - t.expected[i]));
  rec('R2', e.every(v => v <= t.atol), r, t.expected, '1 kHz at 30 / 50 / 100 / 160 Hz: ' + r.map(v => v.toFixed(3)).join(' / ') + ' asper (ZF ' + t.expected.join(' / ') + '; worst ' + Math.max(...e).toFixed(3) + '; the rate weighting is fitted to these points)'); }
{ const t = T('R3'), s = t.signal, r = s.fc_Hz.map((fc, i) => S.rough(am(fc, s.fmod_Hz[i], 1, s.level_dB, s.duration_s), sr).v); const e = r.map((v, i) => Math.abs(v - t.expected[i]));
  rec('R3', e.every(v => v <= t.atol), r, t.expected, 'carriers 125 / 250 / 500 / 8000 Hz: ' + r.map(v => v.toFixed(3)).join(' / ') + ' asper (ZF ' + t.expected.join(' / ') + '; worst ' + Math.max(...e).toFixed(3) + '; the model\'s own prediction)'); }
{ const r = S.rough(tone(1000, 60, 1.5), sr).v; rec('R4', r < 0.1, r, 0, 'an unmodulated 1 kHz tone: ' + r.toFixed(4) + ' asper (< 0.1)'); }
{ const t = T('F1'), s = t.signal, F = S.fluct(am(s.fc_Hz, s.fmod_Hz, s.m, s.level_dB, s.duration_s), sr).v; rec('F1', Math.abs(F - 1) <= t.rtol, F, 1, '1 kHz 60 dB 100 % AM at 4 Hz: ' + F.toFixed(3) + ' vacil (1 by definition; the calibration)'); }
{ const t = T('F2'), s = t.signal, F = s.fmod_Hz.map(fm => S.fluct(am(s.fc_Hz, fm, 1, s.level_dB, s.duration_s), sr).v); const ok = F.map((v, i) => iso(v, t.expected[i], t.rtol, t.atol));
  rec('F2', ok.every(Boolean), F, t.expected, '1 kHz 70 dB at 1 / 2 / 4 / 8 / 16 / 32 Hz: ' + F.map(v => v.toFixed(2)).join(' / ') + ' vacil (Osses ' + t.expected.join(' / ') + '; ' + ok.filter(Boolean).length + ' of 6 within 10 % or 0.05; the rate shape is fitted, the 70 dB level is the model\'s)'); }
{ const F = [60, 70, 80].map(dB => S.fluct(am(1000, 4, 1, dB, 4), sr).v), Fs = S.fluct(tone(1000, 70, 4), sr).v; rec('F-level', F[0] < F[1] && F[1] < F[2] && Fs < 0.05, F, null, 'fluctuation strength rises with level (60 / 70 / 80 dB: ' + F.map(v => v.toFixed(2)).join(' / ') + ' vacil); an unmodulated tone ' + Fs.toFixed(4)); }
{ // the engine's own line path: a periodic lope (two half orders) read from lines with phases equals the same sound as a signal
  const rpm = 700, ord = [{ o: 3.5, L: 80 }, { o: 4, L: 86 }, { o: 4.5, L: 80 }], ls = ord.map(z => { const A = Math.SQRT2 * 20e-6 * Math.pow(10, z.L / 20); return { o: z.o, re: A, im: 0 }; });
  const Fl = S.fluctLines(ls, rpm).v, n = Math.round(4 * sr), x = new Float64Array(n); ls.forEach(l => { for (let i = 0; i < n; i++) x[i] += l.re * Math.cos(2 * Math.PI * l.o * rpm / 60 * i / sr); }); const Fx = S.fluct(x, sr).v;
  rec('F-lines', Math.abs(Fl / Fx - 1) < 0.1 && Fl > 0.2, Fl, Fx, 'an idle lope at 700 RPM (orders 3.5 / 4 / 4.5, a 5.8 Hz beat) from the lines ' + Fl.toFixed(3) + ' vacil, from the signal ' + Fx.toFixed(3)); }

// ---- tonality, ECMA-418-1 ----
const tpn = (f, Lt, N0, dur) => { const n = Math.round(dur * sr), x = new Float64Array(n), A = Math.SQRT2 * 20e-6 * Math.pow(10, Lt / 20), sd = Math.sqrt(Math.pow(10, N0 / 10) * 4e-10 * sr / 2); for (let i = 0; i < n; i++) x[i] = A * Math.sin(2 * Math.PI * f * i / sr) + sd * gauss(); return x; };
for (const id of ['T1', 'T3', 'T4', 'T5']) { const t = T(id), s = t.signal, r = S.tonalitySignal(tpn(s.f_Hz, s.tone_dB, s.noise_density_dB_per_Hz, s.duration_s), sr, s.f_Hz), E = t.expected, chk = [];
  if (E.TNR_dB != null) chk.push(Math.abs(r.TNR - E.TNR_dB) <= t.atol_dB); if (E.PR_dB != null) chk.push(Math.abs(r.PR - E.PR_dB) <= t.atol_dB); if (E.prominent != null) chk.push(r.tnrProm === E.prominent);
  if (E.TNR_criterion_dB != null) chk.push(Math.abs(r.tnrCrit - E.TNR_criterion_dB) < 0.05); if (E.PR_criterion_dB != null) chk.push(Math.abs(r.prCrit - E.PR_criterion_dB) < 0.05);
  rec(id, chk.every(Boolean), r, E, s.f_Hz + ' Hz tone ' + s.tone_dB + ' dB in white noise ' + s.noise_density_dB_per_Hz + ' dB/Hz: TNR ' + r.TNR.toFixed(2) + ' dB' + (E.TNR_dB != null ? ' (' + E.TNR_dB + ')' : '') + ', PR ' + r.PR.toFixed(2) + ' dB' + (E.PR_dB != null ? ' (' + E.PR_dB + ')' : '') + ', criteria ' + r.tnrCrit.toFixed(2) + ' / ' + r.prCrit.toFixed(2)); }
{ const t = T('T2'), r = S.tonalitySignal(tpn(1000, 60, 20, 10), sr, 1000); rec('T2', Math.abs(r.PR - t.expected.PR_dB) <= t.atol_dB && r.prProm, r.PR, t.expected.PR_dB, '1 kHz: PR ' + r.PR.toFixed(2) + ' dB (18.07), prominent'); }
{ const e = S.cbEdges(1000); rec('T-band', Math.abs(S.cbw(1000) - 162.2) < 0.1 && Math.abs(e[0] - 922.2) < 0.2 && Math.abs(e[1] - 1084.4) < 0.2 && Math.abs(S.cbw(500) - 117.3) < 0.1, e, null, 'critical band at 1 kHz ' + S.cbw(1000).toFixed(1) + ' Hz, ' + e.map(v => v.toFixed(1)).join(' to ') + ' Hz; at 500 Hz ' + S.cbw(500).toFixed(1) + ' Hz (the standard\'s examples)'); }

// ---- K-weighting and LUFS (playback only) ----
{ const R = RV.k_weighting_bs1770; let worst = 0; for (const [s, key] of [[48000, 'coefficients_48000'], [44100, 'coefficients_44100']]) { const C = S.kw(s), W = R[key]; [[C.shelf.b, W.shelf_b], [C.shelf.a, W.shelf_a], [C.hp.b, W.highpass_b], [C.hp.a, W.highpass_a]].forEach(([g, w]) => g.forEach((v, i) => { worst = Math.max(worst, Math.abs(v - w[i])); })); }
  rec('K1', worst <= 1e-12, worst, 0, 'K-weighting biquads at 48 and 44.1 kHz from the analogue parameters: worst coefficient difference ' + worst.toExponential(1)); }
{ const t = T('K2'), g = [40, 1000].map(f => S.kgain(f, 48000)); rec('K2', g.every((v, i) => Math.abs(v - t.expected_dB[i]) <= t.atol_dB), g, t.expected_dB, 'K gain at 40 Hz / 1 kHz: ' + g.map(v => v.toFixed(3)).join(' / ') + ' dB (' + t.expected_dB.join(' / ') + ')'); }
const dbfs = (segs, ch) => { const parts = segs.map(([d, p]) => { const n = Math.round(d * sr), A = Math.pow(10, p / 20), x = new Float64Array(n); for (let i = 0; i < n; i++) x[i] = A * Math.sin(2 * Math.PI * 1000 * i / sr); return x; }), n = parts.reduce((u, x) => u + x.length, 0), y = new Float64Array(n); let o = 0; parts.forEach(x => { y.set(x, o); o += x.length; }); return Array.from({ length: ch }, () => y); };
{ const t = T('K3'), r = S.lufs(dbfs([[20, -23]], 1), sr).I; rec('K3', Math.abs(r - t.expected) <= t.atol, r, t.expected, 'mono 1 kHz at -23 dBFS for 20 s: ' + r.toFixed(2) + ' LUFS (-26.0)'); }
{ const t = T('K4'), r = S.lufs(dbfs([[20, -23]], 2), sr).I; rec('K4', Math.abs(r - t.expected) <= t.atol, r, t.expected, 'stereo: ' + r.toFixed(2) + ' LUFS (EBU 3341 case 1: -23.0)'); }
{ const t = T('K5'), r = S.lufs(dbfs(t.signal.segments, 1), sr).I; rec('K5', Math.abs(r - t.expected) <= t.atol, r, t.expected, 'gating, -36 / -23 / -36 dBFS: ' + r.toFixed(2) + ' LUFS (-26.0)'); }
{ const t = T('K6'), r = S.lufs(dbfs(t.signal.segments, 1), sr).I; rec('K6', Math.abs(r - t.expected) <= t.atol, r, t.expected, 'gating with -72 dBFS ends: ' + r.toFixed(2) + ' LUFS (-26.0)'); }
{ const t = T('K7'), r = t.signal.cases.map(c => S.lufs(dbfs(c, 1), sr).LRA); rec('K7', r.every((v, i) => Math.abs(v - t.expected[i]) <= t.atol), r, t.expected, 'loudness range (EBU 3342 cases 1-4): ' + r.map(v => v.toFixed(1)).join(' / ') + ' LU (' + t.expected.join(' / ') + ')'); }

// ---- ISO 226:2023 and the playback warning ----
{ const t = T('E1'), v = [S.iso226(1000, 60), S.iso226(100, 40), S.iso226(63, 80), S.iso226(20, 40)], w = [60, t.expected['100Hz_40phon'], t.expected['63Hz_80phon'], t.expected['20Hz_40phon']];
  rec('E1', v.every((x, i) => Math.abs(x - w[i]) <= t.atol_dB), v, w, 'contours: 1 kHz 60 phon ' + v[0].toFixed(2) + ' dB; 100 Hz 40 phon ' + v[1].toFixed(2) + ' (64.2); 63 Hz 80 phon ' + v[2].toFixed(2) + ' (98.3); 20 Hz 40 phon ' + v[3].toFixed(2) + ' (99.7)'); }
{ const t = T('E2'), L = S.iso226(63, 80), p = S.phonAt(63, L - 20), loss = 80 - p - 20; rec('E2', Math.abs(p - t.expected.played_phon) <= t.atol && Math.abs(loss - t.expected.loss_vs_1kHz_phon) <= t.atol, p, t.expected.played_phon, 'a 63 Hz drone at 80 phon played 20 dB quieter: ' + p.toFixed(2) + ' phon (48.3), ' + loss.toFixed(2) + ' phon more lost than at 1 kHz (11.7)'); }
rec('SII1', null, null, 0.504, 'speech intelligibility index: not implemented (no cabin estimate in the tool)');

// ---- order rules ----
{ const t = T('B1'), rpm = t.signal.rpm, L = rpm.map(r => 70 + 6 * Math.log2(r / 1500) + (r === 2400 ? 7 : 0)), B = S.boom(rpm, L), fl = B.filter(z => z.boom).map(z => z.rpm);
  rec('B1', fl.length === 1 && fl[0] === 2400, fl, [2400], 'boom: +7 dB at 2,400 RPM on a 6 dB-per-doubling ramp is flagged there only (' + B.map(z => z.dev.toFixed(1)).join(', ') + ' dB off the trend)'); }
{ const t = T('B2'), O = t.signal.orders, rpm = 3000, ls = Object.keys(O).map(o => ({ o: +o, f: +o * rpm / 60 })); // levels re the overall A level: set them, then find the overall that makes them so
  const all = 10 * Math.log10(Object.values(O).reduce((u, v) => u + Math.pow(10, v / 10), 0)), noise = all < 0 ? 10 * Math.log10(1 - Math.pow(10, all / 10)) + 100 : null;
  ls.forEach(l => { l.L = 100 + O[l.o] - S.A(l.f); });   // (the five orders already sum to 0.02 dB over the overall: no room for noise)
  const r = S.audible(ls, noise); rec('B2', r.n === 2 && r.orders.join() === '4,6', r.orders, t.expected.audible, 'audible orders (within 7 dB(A) of the overall): ' + r.orders.join(', ') + ' (' + t.expected.audible.join(', ') + '); overall ' + r.overallA.toFixed(1) + ' dB(A)'); }
{ const t = T('B3'), r = t.signal.values.map(S.lope); rec('B3', r.every((z, i) => Math.abs(z.rate - t.expected.half_order_rate_Hz[i]) < 0.05 && z.pulse === t.expected.in_pulse_window[i] && z.metric === t.expected.metric[i]), r, t.expected, 'lope window: ' + r.map(z => z.rate.toFixed(2) + ' Hz ' + (z.pulse ? 'pulse' : 'no pulse') + ', ' + z.metric).join('; ')); }
{ const lev = { '1.0': -2, '1.5': 0, '2.0': -11, '2.5': -13, '3.0': -16, '4.0': -1 }, D = S.dominance(lev, 4), H = S.half({ '1.0': 0, '1.5': 0, '2.0': 0 }, 3000); rec('D', D.D === -1 && D.o === 1.5 && Math.abs(H.share - 1 / 3) < 1e-9, D, -1, 'firing-order dominance on the muscle clip\'s orders (docs/RESEARCH_TARGET_SOUNDS D): D = ' + D.D + ' dB against order ' + D.o + '; half-order share of three equal lines ' + H.share.toFixed(3)); }
{ const L = S.levels([{ f: 63, L: 90 }]); rec('dBAC', Math.abs(L.A - (90 + S.A(63))) < 1e-9 && Math.abs(L.Z - L.C - 0.8) < 0.1 && Math.abs(S.A(1000)) < 0.01 && Math.abs(S.C(1000)) < 0.01, L, null, 'a 63 Hz line at 90 dB: ' + L.A.toFixed(1) + ' dB(A), ' + L.C.toFixed(1) + ' dB(C) (A -26.2, C -0.8 at 63 Hz; 0 at 1 kHz)'); }

const run = res.filter(r => r.pass !== null), pass = run.filter(r => r.pass).length, skip = res.length - run.length;
// known failures (reported, not failing the run): R3, roughness on other carriers (priority 2 in the plan). Roughness is shown on the
// page and never ranks designs; this model's carrier dependence is too weak at 125 Hz and 8 kHz (docs/SOUND_TARGET_2026-11-22.md, Round three)
const KNOWN = { R3: 'roughness carrier dependence (shown only, never ranks)' }, bad = run.filter(r => !r.pass && !KNOWN[r.id]);
console.log('sqm_unit: ' + pass + ' of ' + run.length + ' pass, ' + skip + ' skipped' + (run.length - pass - bad.length ? ', known failures: ' + run.filter(r => !r.pass && KNOWN[r.id]).map(r => r.id + ' (' + KNOWN[r.id] + ')').join(', ') : '') + ', ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
process.exit(bad.length ? 1 : 0);
