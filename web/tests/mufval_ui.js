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
console.log('   ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s'); console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASS'); process.exit(fails.length ? 1 : 0);
