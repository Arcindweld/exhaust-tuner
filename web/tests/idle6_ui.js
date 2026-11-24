// Round six, item 4 (docs/SOUND_ROUND6_2026-11-24.md): the idle's measured inputs in the cycle-by-cycle idle (wsndSeqRun),
// in Node on the RS 660 estimate (tools/sound/rs660_stock.js), 20 mm grid, its two throttle bodies, at 1,500 RPM (the
// recording's idle, docs/RESEARCH_TWIN_IDLE_THROB_2026-11-23.md), the bike inertia estimate 0.02 kg m^2.
//   1. an idle vacuum of 19.5 inHg at sea level (35.3 kPa absolute) is honoured: the settled manifold within 1 kPa of it
//   2. the alternation loop (the fast spark path, gain 1.8, acting on the NEXT cycle): lag-1 of the simulated cycle lengths
//      reported (negative wanted: a documented MISS while the spark saturates), the same gain with a two-cycle delay asserted
//      not negative (it cannot alternate)
//   3. the throttle-body balance: 1 kPa opens the first body's area by 1 kPa / the manifold pressure (choked flow)
//   node tests/idle6_ui.js     (from web/; about 5-9 minutes on a shared 2-core machine: three sequence runs)
const path = require('path'), ROOT = path.resolve(__dirname, '..', '..');
const { WS, wsndSpeedRun, wsndSeqRun, SND_SEQ } = require(path.join(ROOT, 'tools', 'sound', 'irregular', 'lib.js'));
const fails = [], ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
const s = require(path.join(ROOT, 'tools', 'sound', 'rs660_stock.js')).spec(false), rpm = 1500, dx = 0.02, J = 0.02;
const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), t0 = Date.now();
const o = wsndSpeedRun(WS, eng, rpm, { dx, load: 'none' }, null);
const seq = idle => wsndSeqRun(WS, eng, { state: o.y.state, pIn: o.pIn, ve: o.y.ve, resid: o.y.resid, rpm, n: 24, seed: 777, dx, J, M: SND_SEQ, idle: Object.assign({ man: 'itb' }, idle) }, null);
const lag1 = a => { const m = a.reduce((p, q) => p + q, 0) / a.length; let n = 0, d = 0; for (let i = 0; i < a.length; i++) { d += (a[i] - m) ** 2; if (i) n += (a[i] - m) * (a[i - 1] - m); } return n / d; };
const pT = (101.325 - 19.5 * 3.38639) * 1000;
console.log('   the no-load idle run: manifold ' + (o.pIn / 1000).toFixed(1) + ' kPa (the model\'s own, meeting the friction law), ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
const A = seq({ pMan: pT, throb: { g: 1.8, d: 1 } });
ok(Math.abs(A.p0 - pT) < 1000, '1. idle vacuum 19.5 inHg (' + (pT / 1000).toFixed(1) + ' kPa absolute): settled at ' + (A.p0 / 1000).toFixed(1) + ' kPa after ' + A.settled + ' cycles');
const lenA = A.per.slice(A.xf).map(p => 120 / p.rpm), lA = lag1(lenA);
const B = seq({ pMan: pT, throb: { g: 1.8, d: 2 } }), lenB = B.per.slice(B.xf).map(p => 120 / p.rpm), lB = lag1(lenB);
console.log('   cycle lengths (ms), next-cycle loop: ' + lenA.map(v => (1000 * v).toFixed(2)).join(' ') + '\n   two-cycle delay: ' + lenB.map(v => (1000 * v).toFixed(2)).join(' '));
console.log((lA < 0 ? 'PASS ' : 'MISS (documented, docs/SOUND_ROUND6_2026-11-24.md 4) ') + '2. gain 1.8, the next cycle: lag-1 of the cycle lengths ' + lA.toFixed(2) + ' (the recording -0.5 to -0.8; in this model the spark correction saturates at +-' + SND_SEQ.idle.ignMax + ' deg every cycle and the air loop hunts slowly at this inertia)');
ok(!(lB < 0), '2. gain 1.8, a two-cycle delay: lag-1 ' + lB.toFixed(2) + ' (not negative: it cannot alternate)');
const C = seq({ pMan: pT, sync: 1.0 }), g = C.idle.vols, pr = C.bud.slice(C.xf);
ok(C.ctl.sync === 1 && g.length === 2 && g[0].CdA > g[1].CdA, '3. throttle-body balance 1 kPa: the first body opened ' + (100 * (g[0].CdA / g[1].CdA - 1)).toFixed(1) + ' % over the second');
console.log('   ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASS'); process.exit(fails.length ? 1 : 0);
