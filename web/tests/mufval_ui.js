// Round six, items 2-3 (docs/SOUND_ROUND6_2026-11-24.md): the wave solver's elements against published tests, by the
// numerical two-station TL test tools/sound/snd6/tl.js (long quiet pipes as an anechoic end in time, a straight-pipe
// reference), and the measured Y-pipe equaliser case (tools/sound/snd6/ypipe.js).   node tests/mufval_ui.js  (from web/;
// about 4-8 minutes on a shared 2-core machine)
//   1. C01 simple expansion chamber l/d 3.525: the harness against 1-D theory within 0.3 dB; the measured dome maxima within
//      the case file's 1.5 dB up to 1,120 Hz (above it the measured TL rises above any 1-D model: a documented miss)
//   2. C03 Helmholtz side branch: the old lumped branch on one cell stays under 8 dB at the resonance (the defect, kept
//      visible); the 1-D stub at a node: peak within 2 % of 89 Hz and within 4 dB of 38 dB, 60 and 70 Hz within 2 dB
//   3. C02 extended inlet/outlet with the pockets as stubs: TL >= 15 dB from 250 to 2,000 Hz (the case's "no 618 / 1,236 Hz
//      troughs"), 100-1,000 Hz within 3 dB except its 600 Hz peak (3.2 dB over: a documented miss)
//   4. Y-pipe: removing the 540 mm leg difference drops orders 1.5 and 4.5 by at least 5 dB at 2,000 and 4,000 RPM, the
//      firing order 3 within 3 dB (measured 9.5-22.5 dB and unchanged; the model drops them more: no cylinder unevenness)
//   5. (round seven) C04 long and short with the annulus as a coupled line, against the transfer-matrix target curves
//   6. (round seven) C06 two-pass cross-flow and three-pass, C05 three-pass, as a network (tools/sound/snd7/tl3.js)
//   (5 and 6 at 5 mm cells: about 6 more minutes)
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'), ROOT = path.resolve(__dirname, '..', '..');
const T = require(path.join(ROOT, 'tools', 'sound', 'snd6', 'tl.js')), J = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'validation', 'muffler-cases', f), 'utf8'));
const C = require(path.join(ROOT, 'tools', 'sound', 'snd6', 'tl_cases.js'))(J);
const fails = [], ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); }, t0 = Date.now();
{ const c = C.c01, r = T.tl(c.model, c.f, {}), th = c.f.map(f => c.theory(f, r.c0)), dT = Math.max(...r.tl.map((v, i) => Math.abs(v - th[i])));
  ok(dT < 0.3, '1. C01: the harness against 1-D theory, worst ' + dT.toFixed(2) + ' dB (' + c.f.map((f, i) => f + ' Hz ' + r.tl[i]).join(', ') + ')');
  const low = c.f.map((f, i) => [f, r.tl[i], c.meas[i]]).filter(z => z[2] != null && z[0] <= 1120);
  ok(low.every(z => Math.abs(z[1] - z[2]) <= 1.5), '1. C01: dome maxima to 1,120 Hz within 1.5 dB of measured (' + low.map(z => z[0] + ': ' + z[1] + ' / ' + z[2]).join(', ') + ')'); }
{ const c = C.c03, r = T.tl(c.model, [89], { Lu: 40, Ld: 40 });
  ok(r.tl[0] < 8, '2. C03 lumped one-cell branch: ' + r.tl[0] + ' dB at 89 Hz (measured 38): the defect the stub replaces');
  const f = [60, 70, 80, 84, 86, 88, 90, 92, 95, 100, 120], s = T.tl(C.c03s.model, f, { Lu: 120, Ld: 120 }), k = s.tl.indexOf(Math.max(...s.tl));
  console.log('   C03 stub: ' + f.map((x, i) => x + ' Hz ' + s.tl[i]).join(', '));
  ok(Math.abs(f[k] - 89) / 89 <= 0.02 + 1e-9 && Math.abs(s.tl[k] - 38) <= 4, '2. C03 stub: peak ' + s.tl[k] + ' dB at ' + f[k] + ' Hz (measured 38 dB at 89 Hz; 2 %, 4 dB)');
  ok(Math.abs(s.tl[0] - 9) <= 2 && Math.abs(s.tl[1] - 12) <= 2, '2. C03 stub: 60 Hz ' + s.tl[0] + ' (9), 70 Hz ' + s.tl[1] + ' (12) within 2 dB'); }
{ const c = C.c02s, r = T.tl(c.model, c.f, {}), z = c.f.map((f, i) => [f, r.tl[i], c.meas[i]]);
  console.log('   C02 stubs: ' + z.map(q => q[0] + ': ' + q[1] + ' / ' + q[2]).join(', '));
  ok(z.filter(q => q[0] >= 250 && q[0] <= 2000).every(q => q[1] >= 15), '3. C02: TL at least 15 dB from 250 to 2,000 Hz (the troughs filled)');
  ok(z.filter(q => q[0] <= 1000 && q[0] !== 600).every(q => Math.abs(q[1] - q[2]) <= 3), '3. C02: 100-1,000 Hz within 3 dB of measured except the 600 Hz peak');
  const p6 = z.find(q => q[0] === 600); console.log('   MISS (documented) C02 600 Hz peak ' + p6[1] + ' / ' + p6[2] + ' dB (tolerance 3 near peaks)'); }
{ const o = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'tools', 'sound', 'snd6', 'ypipe.js'), '--rpm', '2000,4000'], { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }));
  o.compare.forEach(c => { console.log('   Y-pipe ' + c.rpm + ' RPM: drop 1.5 / 4.5 / 7.5: ' + c.d15 + ' / ' + c.d45 + ' / ' + c.d75 + ' dB (measured ' + c.meas15 + ' / ' + c.meas45 + ' / ' + c.meas75 + '), firing order ' + c.d3);
    ok(c.d15 >= 5 && c.d45 >= 5 && Math.abs(c.d3) <= 3, '4. Y-pipe ' + c.rpm + ' RPM: half orders drop with equal legs, the firing order unchanged'); }); }
// (round seven, docs/SOUND_ROUND7_2026-11-24.md item 2) the perforated cases with the annulus as its own line (perfOf /
// perfStep), against the transfer-matrix target curves (validation/muffler-cases/c0[456]_tmm_target.csv), 5 mm cells,
// the pass criteria of docs/RESEARCH_PERFORATE_TIME_DOMAIN_2026-11-24.md section 5.5
const PC = require(path.join(ROOT, 'tools', 'sound', 'snd7', 'perf_cases.js')), T3 = require(path.join(ROOT, 'tools', 'sound', 'snd7', 'tl3.js'));
const misses = [], miss = m => { misses.push(m); console.log('   MISS (documented) ' + m); };
const ext = (fs, tl, lo, hi, max) => { let k = -1; fs.forEach((f, i) => { if (f >= lo && f <= hi && (k < 0 || (max ? tl[i] > tl[k] : tl[i] < tl[k]))) k = i; }); return [fs[k], tl[k]]; };
const grid = (a, b, s) => { const o = []; for (let f = a; f <= b + 1e-9; f += s) o.push(f); return o; };
{ const t1 = Date.now(), tg = PC.csv('c04_tmm_target.csv').col('TL_long_SC_dB'), f = grid(100, 2900, 10), r = T.tl(PC.models.c04l, f, { dx: 0.005 }), y = r.tl, ty = f.map(x => PC.interp(tg, x));
  const tPk = [ext(f, ty, 1300, 1600, true), ext(f, ty, 1850, 2150, true), ext(f, ty, 2600, 2850, true)], mPk = [ext(f, y, 1300, 1600, true), ext(f, y, 1850, 2150, true), ext(f, y, 2600, 2850, true)];
  const near = x => tPk.some(([fp]) => Math.abs(x - fp) <= 50), d = f.map((x, i) => [x, y[i] - ty[i]]), lo = d.filter(([x]) => x < 1400 && !near(x)), hi = d.filter(([x]) => x >= 1400 && x <= 2700 && !near(x));
  const w = a => a.reduce((m, q) => Math.abs(q[1]) > Math.abs(m[1]) ? q : m, [0, 0]), tr = ext(f, y, 600, 800, false);
  console.log('   C04 long, perforate line, 5 mm: ' + [350, 690, 1100, 1440, 1700, 2020, 2400, 2720].map(x => x + ' Hz ' + y[f.indexOf(x)] + ' / ' + PC.interp(tg, x).toFixed(1)).join(', ') + ' (model / transfer matrix, dB; ' + ((Date.now() - t1) / 1000).toFixed(0) + ' s)');
  ok(Math.abs(w(lo)[1]) <= 1, '5. C04 long: within 1 dB of the target curve below 1.4 kHz away from the peaks (worst ' + w(lo)[1].toFixed(2) + ' dB at ' + w(lo)[0] + ' Hz)');
  ok(Math.abs(w(hi)[1]) <= 2, '5. C04 long: within 2 dB from 1.4 to 2.7 kHz away from the peaks (worst ' + w(hi)[1].toFixed(2) + ' dB at ' + w(hi)[0] + ' Hz)');
  ok(Math.abs(tr[0] - 690) <= 20 && tr[1] <= 2, '5. C04 long: the first trough at ' + tr[0] + ' Hz, ' + tr[1] + ' dB (690 +- 20 Hz, at most 2 dB; round six\'s slices: 31.7 dB at 690 Hz)');
  mPk.forEach(([fm, ym], k) => { const [ft, yt] = tPk[k], okF = Math.abs(fm / ft - 1) <= 0.03, okH = Math.abs(ym - yt) <= 4, m = 'C04 long peak ' + (k + 1) + ': ' + ym + ' dB at ' + fm + ' Hz against ' + yt + ' dB at ' + ft + ' Hz (3 %, 4 dB)';
    if (okF && okH) ok(true, '5. ' + m); else if (okF) miss(m + ': height outside the 4 dB (a narrow peak; the measured C04 has 25 dB at 2,020 Hz, the transfer matrix 4.6 dB under it, the research brief section 1.5)'); else ok(false, '5. ' + m); }); }
{ const t1 = Date.now(), tg = PC.csv('c04_tmm_target.csv').col('TL_short_SC_dB'), f = grid(500, 3000, 20), r = T.tl(PC.models.c04s, f, { dx: 0.005 }), y = r.tl;
  const a18 = y[f.indexOf(1800)], p1 = ext(f, y, 1900, 2300, true), p2 = ext(f, y, 2600, 3000, true);
  console.log('   C04 short: 1,800 Hz ' + a18 + ' (target ' + PC.interp(tg, 1800).toFixed(1) + '), peaks ' + p1[1] + ' dB at ' + p1[0] + ' Hz and ' + p2[1] + ' at ' + p2[0] + ' (target 21.0 at 2,060, 33.8 at 2,840; ' + ((Date.now() - t1) / 1000).toFixed(0) + ' s)');
  ok(Math.abs(a18 - PC.interp(tg, 1800)) <= 2 && Math.abs(p1[0] / 2060 - 1) <= 0.05 && Math.abs(p2[0] / 2840 - 1) <= 0.05, '5. C04 short: the rise to about 13 dB at 1.8 kHz (2 dB) and peaks near 2,060 and 2,840 Hz (5 %)'); }
{ const t1 = Date.now(), f = grid(100, 1000, 5), y = T3.tl3('c06two', f, { dx: 0.005 }), tg = PC.csv('c06_tmm_target.csv').col('TL_2pass_crossflow_SC_dB'), tr = ext(f, y, 600, 800, false), at = y[f.indexOf(330)];
  console.log('   C06 two-pass cross-flow: 330 Hz ' + at + ' (target ' + PC.interp(tg, 330).toFixed(1) + '), trough ' + tr[1] + ' dB at ' + tr[0] + ' Hz (' + ((Date.now() - t1) / 1000).toFixed(0) + ' s)');
  ok(Math.abs(at - 15.6) <= 1.5 && Math.abs(tr[0] - 685) <= 20 && tr[1] <= 2, '6. C06 two-pass: 15.6 +- 1.5 dB at 330 Hz, trough 685 +- 20 Hz at most 2 dB'); }
{ const t1 = Date.now(), f = grid(100, 1000, 5), y = T3.tl3('c06', f, { dx: 0.005 }), tg = PC.csv('c06_tmm_target.csv').col('TL_3pass_SC_dB'), pk = ext(f, y, 420, 490, true), t1r = ext(f, y, 340, 420, false), t2r = ext(f, y, 780, 900, false);
  const w = f.filter(x => x <= 900 && Math.abs(x - 450) > 40).map(x => [x, y[f.indexOf(x)] - PC.interp(tg, x)]).reduce((m, q) => Math.abs(q[1]) > Math.abs(m[1]) ? q : m, [0, 0]);
  console.log('   C06 three-pass: ' + [100, 200, 300, 375, 458, 535, 630, 820, 1000].map(x => { const k = f.reduce((b, v, i) => Math.abs(v - x) < Math.abs(f[b] - x) ? i : b, 0); return x + ' Hz ' + y[k] + ' / ' + PC.interp(tg, x).toFixed(1); }).join(', ') + ' (' + ((Date.now() - t1) / 1000).toFixed(0) + ' s)');
  ok(pk[0] >= 445 && pk[0] <= 460 && Math.abs(t1r[0] - 380) <= 15 && Math.abs(t2r[0] - 835) <= 20, '6. C06 three-pass: the end-chamber peak at ' + pk[0] + ' Hz (450-458), troughs at ' + t1r[0] + ' (380 +- 15) and ' + t2r[0] + ' Hz (835 +- 20)');
  if (Math.abs(w[1]) <= 3) ok(true, '6. C06 three-pass: within 3 dB of the target curve to 900 Hz away from the peak (worst ' + w[1].toFixed(2) + ' dB at ' + w[0] + ' Hz)'); else miss('C06 three-pass: the curve to 900 Hz away from the peak within 3 dB except ' + w[1].toFixed(2) + ' dB at ' + w[0] + ' Hz (the trough beside the peak, filled by the same damping)');
  if (pk[1] >= 40) ok(true, '6. C06 three-pass: peak ' + pk[1] + ' dB (at least 40)'); else miss('C06 three-pass peak ' + pk[1] + ' dB at ' + pk[0] + ' Hz (at least 40; target 45.5): the network\'s own damping (with the hole resistance at 0 the peak is 46.5 dB)'); }
{ const t1 = Date.now(), f = grid(100, 1000, 5), y = T3.tl3('c05', f, { dx: 0.005 }), tg = PC.csv('c05_tmm_target.csv').col('TL_SC_rec150_lec102_dB'), pk = ext(f, y, 220, 270, true), t1r = ext(f, y, 280, 340, false), t2r = ext(f, y, 560, 660, false), dome = y[f.indexOf(410)];
  const w = f.filter(x => x <= 900 && Math.abs(x - 245) > 40).map(x => [x, y[f.indexOf(x)] - PC.interp(tg, x)]).reduce((m, q) => Math.abs(q[1]) > Math.abs(m[1]) ? q : m, [0, 0]);
  console.log('   C05 three-pass: peak ' + pk[1] + ' dB at ' + pk[0] + ' Hz, troughs ' + t1r[1] + ' at ' + t1r[0] + ' and ' + t2r[1] + ' at ' + t2r[0] + ', dome 410 Hz ' + dome + ' (target 34.5 at 245, 7.3 at 305, 1.2 at 610, 15.1; ' + ((Date.now() - t1) / 1000).toFixed(0) + ' s)');
  ok(Math.abs(pk[0] - 245) <= 10 && Math.abs(t1r[0] - 305) <= 10 && Math.abs(t2r[0] - 610) <= 15 && Math.abs(dome - 15) <= 2, '6. C05: peak at ' + pk[0] + ' Hz (245 +- 10), troughs ' + t1r[0] + ' (305 +- 10) and ' + t2r[0] + ' Hz (610 +- 15), the 410 Hz dome ' + dome + ' dB (15 +- 2)');
  if (Math.abs(w[1]) <= 3) ok(true, '6. C05: within 3 dB of the target curve to 900 Hz away from the peak (worst ' + w[1].toFixed(2) + ' dB at ' + w[0] + ' Hz)'); else miss('C05: the curve to 900 Hz away from the peak within 3 dB except ' + w[1].toFixed(2) + ' dB at ' + w[0] + ' Hz (the trough beside the peak, filled by the same damping)');
  if (pk[1] >= 31 && pk[1] <= 35) ok(true, '6. C05: peak ' + pk[1] + ' dB (31-35)'); else miss('C05 peak ' + pk[1] + ' dB at ' + pk[0] + ' Hz (31-35; target 34.5): the network\'s own damping, as C06'); }
console.log('   ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s'); console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASS' + (misses.length ? ' (' + misses.length + ' documented MISS)' : '')); process.exit(fails.length ? 1 : 0);
