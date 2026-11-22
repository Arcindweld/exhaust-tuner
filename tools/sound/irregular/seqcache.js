// the idle's no-load run and its sequence run, in Node with the page's own solver code, kept for the page-side playback
// and measurement (seqrender.js). Raw arrays as base64 (float64 angle and time, float32 tip arrays).
//   node tools/sound/irregular/seqcache.js OUT.json CASE n [dx] [seed]
//   CASE: rs660 | outback (SPEC: scratch outback_spec.json, see round4/runcache.js) | a spec JSON from dumpspec.js
const fs = require('fs'), path = require('path');
const { WS, wsndSpeedRun, wsndSeqRun, SND_SEQ } = require('./lib.js');
const [out, kase, nS, dxS, seedS] = process.argv.slice(2), n = +(nS || 40), dx = +(dxS || 0.02), seed = +(seedS || 777);
let s, rpm, nIn;
if (kase === 'rs660') { s = require('../rs660_stock.js').spec(false); rpm = 1442; }
else if (kase === 'outback') { s = require('../round4/runcache.js').outbackSpec(path.join(path.dirname(out), 'outback_spec.json')); rpm = 735; }
else { s = JSON.parse(fs.readFileSync(kase, 'utf8')); rpm = s.idle || 750; }
// diagnostics: SEQ_FIX_SPEED=1 holds the speed (an inertia a million times the engine's), SEQ_NOVAR=1 burns every cycle alike
const N = s.opt.phases.length, e = s.e, Vd = Math.PI / 4 * e.bore * e.bore * e.stroke * N, J = 0.255 / 2.5e-3 * Vd * (process.env.SEQ_FIX_SPEED ? 1e6 : 1);   // round three's default inertia (SND_B.Jper)
const M = process.env.SEQ_NOVAR ? Object.assign({}, SND_SEQ, { sd0: 0, siK: 0, c0: 0, fuelSd: 0 }) : SND_SEQ;
const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), t0 = Date.now();
const o = wsndSpeedRun(WS, eng, rpm, { dx, load: 'none' }, null), t1 = Date.now();
const Q = n > 0 ? wsndSeqRun(WS, eng, { state: o.y.state, pIn: o.pIn, rpm, n, seed, dx, J, M }, m => { if (m.c % 10 === 0) process.stderr.write(kase + ' cycle ' + m.c + '/' + m.n + '\n'); }) : null;
const b64 = (A, T) => Buffer.from(new T(A).buffer).toString('base64');
const plainRec = r => ({ angle: b64(r.angle, Float64Array), time: b64(r.time, Float64Array), outs: r.outs.map(q => ({ mdot: b64(q.mdot, Float32Array), u: b64(q.u, Float32Array), T: b64(q.T, Float32Array), rho: b64(q.rho, Float32Array) })) });
const res = { kase, n, dx, seed, J, rpm, phases: s.opt.phases, spec: s, msIdle: t1 - t0, msSeq: Q ? Q.ms : 0,
  idle: { rec: plainRec(o.y.rec), rpm, pIn: o.pIn, imep: o.y.imep, Vd: eng.Vd, ve: o.y.ve, mode: 'idle' },
  seq: Q ? Object.assign({}, Q, { raw: { g: b64(Q.raw.g, Float64Array), t: b64(Q.raw.t, Float64Array), outs: Q.raw.outs.map(q => ({ mdot: b64(q.mdot, Float32Array), u: b64(q.u, Float32Array), T: b64(q.T, Float32Array), rho: b64(q.rho, Float32Array) })) } }) : null };
fs.writeFileSync(out, JSON.stringify(res));
console.log(kase, 'idle', ((t1 - t0) / 1000).toFixed(0), 's, sequence', Q ? (Q.ms / 1000).toFixed(0) : 0, 's,', (fs.statSync(out).size / 1e6).toFixed(1), 'MB');
