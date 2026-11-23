// the sequence run with the idle engine (this round's wsndSeqRun) in Node, its statistics and budget; also caches its raw
// recording for seqrender.js (the same JSON form as irregular/seqcache.js)
//   node tools/sound/idle/seq.js OUT.json CASE n [man auto|plenum|itb] [extra idle options as JSON]
//   CASE: rs660 | outback | a spec JSON (dumpspec.js / mkspec.js); SEQ_OPT='{...}' adds opt fields (round 5)
const fs = require('fs'), path = require('path');
const { WS, wsndSpeedRun, wsndSeqRun, SND_SEQ } = require('../irregular/lib.js');
const [out, kase, nS, manS, extraS] = process.argv.slice(2), n = +(nS || 40), dx = 0.02, seed = 777;
let s, rpm;
if (kase === 'rs660') { s = require('../rs660_stock.js').spec(false); rpm = 1442; }
else if (kase === 'outback') { s = require('../round4/runcache.js').outbackSpec('/tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/irr/outback_spec.json'); rpm = 735; }
else { s = JSON.parse(fs.readFileSync(kase, 'utf8')); rpm = s.idle || 750; }
if (process.env.SEQ_OPT) s.opt = Object.assign({}, s.opt, JSON.parse(process.env.SEQ_OPT));   // (round 5) e.g. {"endRad":"unflanged","wallLoss":true,"limiter":"mc"}
const N = s.opt.phases.length, e = s.e, Vd = Math.PI / 4 * e.bore * e.bore * e.stroke * N, J = 0.255 / 2.5e-3 * Vd * (process.env.SEQ_FIX_SPEED ? 1e6 : 1);
const idle = Object.assign({ man: manS || 'auto' }, extraS ? JSON.parse(extraS) : {});
const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), t0 = Date.now();
const o = wsndSpeedRun(WS, eng, rpm, { dx, load: 'none' }, null), t1 = Date.now();
const Q = wsndSeqRun(WS, eng, { state: o.y.state, pIn: o.pIn, ve: o.y.ve, resid: o.y.resid, rpm, n, seed, dx, J, M: SND_SEQ, idle }, m => { if (m.settle) process.stderr.write(kase + ' settle ' + m.settle + '\n'); else if (m.c % 10 === 0) process.stderr.write(kase + ' cycle ' + m.c + '/' + m.n + '\n'); });
const b64 = (A, T) => Buffer.from(new T(A).buffer).toString('base64');
const plainRec = r => ({ angle: b64(r.angle, Float64Array), time: b64(r.time, Float64Array), outs: r.outs.map(q => ({ mdot: b64(q.mdot, Float32Array), u: b64(q.u, Float32Array), T: b64(q.T, Float32Array), rho: b64(q.rho, Float32Array) })) });
const res = { kase, n, dx, seed, J, rpm, phases: s.opt.phases, spec: s, msIdle: t1 - t0, msSeq: Q.ms, idleOpt: idle,
  idle: { rec: plainRec(o.y.rec), rpm, pIn: o.pIn, imep: o.y.imep, Vd: eng.Vd, ve: o.y.ve, resid: o.y.resid, pEvo: o.y.pEvo, mode: 'idle' },
  seq: Object.assign({}, Q, { raw: { g: b64(Q.raw.g, Float64Array), t: b64(Q.raw.t, Float64Array), outs: Q.raw.outs.map(q => ({ mdot: b64(q.mdot, Float32Array), u: b64(q.u, Float32Array), T: b64(q.T, Float32Array), rho: b64(q.rho, Float32Array) })) } }) };
fs.writeFileSync(out, JSON.stringify(res));
// summary
const mean = a => a.reduce((p, q) => p + q, 0) / a.length, sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
const c = Q.cyl.filter(z => z.i >= Q.xf), im = c.map(z => z.imep), b = Q.bud.slice(Q.xf), S = k => b.reduce((p, q) => p + q[k], 0) / b.length;
const byK = {}; c.forEach(z => { (byK[z.k] = byK[z.k] || []).push(z); });
console.log(JSON.stringify({ kase, man: Q.idle.man, rpm, ms: { idle: t1 - t0, seq: Q.ms }, settled: Q.settled, pMan0_kPa: +(o.pIn / 1e3).toFixed(1), pMan_kPa: +(Q.p0 / 1e3).toFixed(1), K: +Q.ctl.K.toFixed(3),
  burn: Q.idle.burn, afr: +Q.idle.afr.toFixed(2), xb: +mean(c.map(z => z.xb)).toFixed(4), xbByCyl: Object.values(byK).map(a => +mean(a.map(z => z.xb)).toFixed(3)), imepByCyl: Object.values(byK).map(a => +(mean(a.map(z => z.imep)) / 1e5).toFixed(3)),
  covPred: +mean(c.map(z => z.cov)).toFixed(4), covSim: +(sd(im) / Math.abs(mean(im))).toFixed(4), weakDrawn: +(c.filter(z => z.ce < 0.7).length / c.length).toFixed(4), weak70: +(im.filter(x => x < 0.7 * mean(im)).length / im.length).toFixed(4),
  pEvo_bar: +(mean(c.map(z => z.pEvo)) / 1e5).toFixed(3), tEvo_K: Math.round(mean(c.map(z => z.tEvo || 0))), imep_bar: +(mean(im) / 1e5).toFixed(3),
  budget_g_per_cycle: { air: +(1e3 * S('air')).toFixed(3), pushedToMan: +(1e3 * S('mOut')).toFixed(3), burnedPushed: +(1e3 * S('bOut')).toFixed(3), burnedReturned: +(1e3 * S('bIn')).toFixed(3), burnedLostOut: +(1e3 * S('airOut')).toFixed(4) }, xMan: +S('x').toFixed(4),
  rpmSd: +(sd(Q.per.slice(Q.xf).map(p => p.rpm)) / mean(Q.per.slice(Q.xf).map(p => p.rpm))).toFixed(4), pSd: +(sd(Q.per.slice(Q.xf).map(p => p.p)) / mean(Q.per.slice(Q.xf).map(p => p.p))).toFixed(4), ctl: Q.ctl, sens: Q.sens,
  settle: Q.idle.settle.map(z => [+(z.im / 1e5).toFixed(3), +(z.p / 1e3).toFixed(1), +z.xb.toFixed(3), +z.k.toFixed(3), +(z.pEvo / 1e5).toFixed(3)]) }));
