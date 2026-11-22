// englearn.js (round 4) - the engine layer's bundled sets, made with the page's own analysis (engStretch, engBuildSet)
// from the owner's recordings, read in place (no audio is copied or kept: the sets hold statistics only).
//   node tools/sound/round4/englearn.js OUT.json CACHE_DIR [--holds]
// --holds: only print the comb tracker's steady holds in each recording.
// Per recording: the stretches below (steady speeds, seconds into the file), the calibration against the model's own
// tonal power of the recorded (stock) exhaust at the recording's idle, from runcache.js's runs in CACHE_DIR.
// Two sets per engine: "all" (the bundled set: the whole idle and the higher holds) and "loo" (learned without the test
// stretches, for the leave-one-stretch-out validation: RS 660 learned on 0.5-6 s and the 5,460 hold, tested on 6.5-11.5 s and
// 27.5-31 s; Outback learned on 14.2-20 s and the holds, tested on 20-26.3 s).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), REC = '/home/claude/exhaust-tuner/validation';
const argv = process.argv.slice(2), [out, cache] = argv, holdsOnly = argv.includes('--holds');
const CASES = [
  { id: 'rs660', file: REC + '/rs660-2026/recordings/idle_to_5500.wav', cache: 'rs660.json', ctx: { cyc: '4', cyl: 2, kf: 1, idle: 1400, red: 11500, fire: [0, 270] },
    stretches: [[0.5, 6.0], [24.2, 26.4], [6.5, 11.5], [27.5, 31.0], [0.5, 11.5]], learn: [0, 1], bundle: [4, 1], family: 'ptwin', name: 'RS 660 (2026, stock exhaust)',
    from: 'measured on a 2026 Aprilia RS 660, stock exhaust, microphone on the ground about 3 ft (0.9 m) behind and to the side of the outlets', mic: { ft: 3, axis: 'off' }, ahead: 0.8,
    calWhat: 'the model of the RS 660’s stock system (an estimate: tools/sound/rs660_stock.js) at its 1,442 RPM no-load idle' },
  { id: 'outback', file: REC + '/outback-2004/recordings/full_idle_revs.wav', cache: 'outback.json', ctx: { cyc: '4', cyl: 4, kf: 2, idle: 700, red: 6500, fire: [0, 180, 360, 540] },
    stretches: [[14.2, 20.0], [29.8, 33.4], [49.5, 51.3], [53.3, 54.9], [20.0, 26.3], [14.2, 26.3]], learn: [0, 1, 2, 3], bundle: [5, 1, 2, 3], family: 'boxer4', name: 'Outback 2.5i (2004, flat-four)',
    from: 'measured on a 2004 Subaru Outback 2.5i (EJ251 flat-four) with a Spintech muffler, microphone on the ground about 3 ft (0.9 m) behind and to the side of the tip', mic: { ft: 3, axis: 'off' }, ahead: 3.5,
    calWhat: 'the model of the Outback’s system (validation/outback-2004: the cat as plain pipe, the Spintech case as a 7.2 L volume) at its 735 RPM no-load idle' },
];
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error:', e.message));
  await pg.goto('file://' + path.join(ROOT, 'web', 'index.html') + '#sound'); await pg.waitForTimeout(900);
  await pg.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'pagecases.js'), 'utf8') });
  const res = {};
  for (const C of CASES) {
    const b64 = fs.readFileSync(C.file).toString('base64');
    const cal = holdsOnly ? null : JSON.parse(fs.readFileSync(path.join(cache, C.cache), 'utf8'));
    const r = await pg.evaluate(async ([C, b64, cal, holdsOnly]) => {
      const X = window.__wsnd, d = X.recWav(window.__r4.b64(b64)), F = await X.recFrames(d.x, d.sr), tr = X.recTrack(F, C.ctx), holds = X.recHolds(tr);
      if (holdsOnly) return { holds: holds.map(h => [+h.t0.toFixed(2), +h.t1.toFixed(2), Math.round(h.rpm)]) };
      const rpmAt = t => { let i = 0; while (i + 1 < tr.length && tr[i + 1].t < t) i++; const a = tr[i], c = tr[Math.min(tr.length - 1, i + 1)], u = c.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (c.t - a.t))) : 0; return a.rpmS + u * (c.rpmS - a.rpmS); };
      const st = C.stretches.map(([t0, t1]) => X.engStretch(d.x, d.sr, t0, t1, rpmAt, C.ctx));
      const E = window.__r4.entries(cal), idle = E.filter(e => !e.err && (e.mode || 'idle') === 'idle').sort((p, q) => p.rpm - q.rpm)[0], src = X.engCalSrc(X.sndPrep(idle, cal.dx, { fine: true }));
      const meta = k => ({ id: C.id + (k ? '-' + k : ''), name: C.name, family: C.family, cyl: C.ctx.cyl, fire: C.ctx.fire, from: C.from, mic: C.mic, ahead: C.ahead, calSrc: src, calWhat: C.calWhat, calIdx: 0 });
      const all = X.engBuildSet(C.bundle.map(i => st[i]), meta('')), loo = X.engBuildSet(C.learn.map(i => st[i]), meta('loo'));
      return { holds: holds.map(h => [+h.t0.toFixed(2), +h.t1.toFixed(2), Math.round(h.rpm)]), raw: st.map(s => s && { t0: s.t0, t1: s.t1, rpm: s.rpm, ncyc: s.ncyc, c: s.c, P: s.P, ordDb: +s.ordDb.toFixed(1), resDb: +s.resDb.toFixed(1), o3k: s.o3k, cyc: s.cyc, fir: s.fir, hunt: s.hunt }), calSrc: src, calRpm: idle.rpm, all, loo, okAll: X.engSetOk(all), okLoo: X.engSetOk(loo), size: JSON.stringify(all).length };
    }, [C, b64, cal, holdsOnly]);
    res[C.id] = r; console.log(C.id, JSON.stringify(r.holds), r.size ? 'set ' + r.size + ' bytes, ok ' + r.okAll : '');
  }
  fs.writeFileSync(out, JSON.stringify(res, null, 1)); await b.close();
})();
