// the tip pulse's response to one weak cycle at the sound's idle (this round's idle engine, settled): cylinder 1's cycle
// burning 70 / 30 / 0 % of its charge against the same run unchanged; the energy of d(mdot)/dt in that firing's window and
// the next one's, the cylinder's pressure and temperature at exhaust opening (irregular/perturb.js's measure)
//   node tools/sound/idle/pulse.js CASE [man] [idle options JSON]
const fs = require('fs'); const L = require('../irregular/lib.js'), { WS, wsndSpeedRun, wsndSeqRun, SND_SEQ, firingEnergy, pulseCentres, cloneState } = L;
const [kase, man, extraS] = process.argv.slice(2);
let s, rpm; if (kase === 'rs660') { s = require('../rs660_stock.js').spec(false); rpm = 1442; } else if (kase === 'outback') { s = require('../round4/runcache.js').outbackSpec('/tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/irr/outback_spec.json'); rpm = 735; } else { s = JSON.parse(fs.readFileSync(kase, 'utf8')); rpm = s.idle || 750; }
const N = s.opt.phases.length, e0 = s.e, Vd = Math.PI / 4 * e0.bore * e0.bore * e0.stroke * N, J = 0.255 / 2.5e-3 * Vd;
const eng0 = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), o = wsndSpeedRun(WS, eng0, rpm, { dx: 0.02, load: 'none' }, null);
const Q = wsndSeqRun(WS, eng0, { state: o.y.state, pIn: o.pIn, ve: o.y.ve, resid: o.y.resid, rpm, n: 0, seed: 777, dx: 0.02, J, M: Object.assign({}, SND_SEQ, { xf: 0 }), idle: Object.assign({ man: man || 'auto' }, extraS ? JSON.parse(extraS) : {}), keep: true });
const eng = Q.eng, e = eng.e, Mn = { nov: true, th: Q.idle.th, xlim: SND_SEQ.xlim }, U = Array.from({ length: 8 }, () => [0.5, 0.5, 1, 0.5]);
const run = ce => { e.cyc = eng.phases.map((_, k) => ({ u: U, ce: k === 0 ? [1, ce, 1, 1, 1] : undefined })); e.cycM = Mn;
  const r = WS.runSpeed(eng, { rpm, cycles: 4, dx: 0.02, state: cloneState(Q.state), pIn: o.pIn, imK: Q.ctl.K, cycAt: 0, record: true, recordCycles: 4 }); return r; };
const ref = run(1), cen = pulseCentres(ref.rec, eng), fe = r => firingEnergy(r.rec, cen);
const F0 = fe(ref), out = [];
for (const ce of [0.7, 0.3, 0]) { const r = run(ce), F = fe(r);
  // cylinder 1's cycle with index 1 (the second cycle): its firing's window is the j=0 window of the cycle after (EVO follows IVC by about 600 deg)
  const z = r.history.map(h => h.perCyl[0]), z0 = ref.history.map(h => h.perCyl[0]);
  const ii = F.findIndex((f, i) => f.j === 0 && f.c >= 1 && Math.abs(F0[i].e - f.e) / F0[i].e > 1e-6);
  const zz = z.find(q => q.seq && q.seq.i === 1), z1 = z0.find(q => q.seq && q.seq.i === 1);
  out.push({ ce, imep: +(zz.imep / z1.imep - 1).toFixed(3), pEvo_bar: +(zz.pEvo / 1e5).toFixed(3), pEvo0_bar: +(z1.pEvo / 1e5).toFixed(3), tEvo: Math.round(zz.tEvo), tEvo0: Math.round(z1.tEvo), windows: F.map((f, i) => [f.c, f.j, +(f.e / F0[i].e - 1).toFixed(3)]),
    firstChangedWindow: ii, itsFiring: ii >= 0 ? +(F[ii].e / F0[ii].e - 1).toFixed(3) : null, next: ii >= 0 ? +(F[ii + 1].e / F0[ii + 1].e - 1).toFixed(3) : null, after: ii >= 0 ? +(F[ii + 2].e / F0[ii + 2].e - 1).toFixed(3) : null }); }
console.log(JSON.stringify({ kase, man: Q.idle.man, pMan: Math.round(Q.p0), burn: Q.idle.burn, xb: Q.idle.settle.length ? Q.idle.settle[Q.idle.settle.length - 1].xb : null, settled: Q.settled, out }));
