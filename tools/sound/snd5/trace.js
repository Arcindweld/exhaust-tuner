// item 2 of round 5: one strong and one weak cycle traced from the cylinder to the radiated sound, at the sound's idle
// (the settled idle engine of wsndSeqRun, as tools/sound/idle/pulse.js): cylinder 1's second cycle burning ce of its
// charge (1 = the reference). Per firing window (pulseCentres): the cylinder at exhaust opening, the exhaust valve's
// mass (blowdown EVO -> BDC, displacement BDC -> EVC), the port's and the tip pipe's first cell's pressure swing, the tip
// face's mass flow and volume flow (mdot / rho of the end cell), and the window energies of the two monopole sources:
// d(mdot)/dt (the page's) and rho0 d(Q)/dt (Jones and Brown 1981, NASA TM-84061 eq. 26: atmospheric density x outlet
// area x d(u)/dt). node tools/sound/snd5/trace.js rs660|outback|SPEC.json [end: ideal|rad] [ce list, e.g. 1,0.7,0.3,0]
const fs = require('fs'), path = require('path'); const L = require('../irregular/lib.js');
const html = L.html; let src = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
const hooked = src.replace('      st.th+=dth;\n', '      if(opts.hook) opts.hook({st,all,dt,cyls,ins,prims,outs,vEx});\n      st.th+=dth;\n');
if (hooked === src) throw new Error('hook text not found');
const WS = new Function(hooked + '\nreturn wsFactory();')(), { wsndSpeedRun, wsndSeqRun, SND_SEQ, cloneState, pulseCentres, tipDeriv, unwrap } = L;
const [kase, endK = 'ideal', ceS = '1,0.7,0.3,0'] = process.argv.slice(2);
let s, rpm; if (kase === 'rs660') { s = require('../rs660_stock.js').spec(false); rpm = 1442; } else if (kase === 'outback') { s = require('../round4/runcache.js').outbackSpec('/tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/irr/outback_spec.json'); rpm = 735; } else { s = JSON.parse(fs.readFileSync(kase, 'utf8')); rpm = s.idle || 750; }
if (endK === 'rad') s.opt = Object.assign({}, s.opt, { endRad: 'unflanged' });
const N = s.opt.phases.length, e0 = s.e, Vd = Math.PI / 4 * e0.bore * e0.bore * e0.stroke * N, J = 0.255 / 2.5e-3 * Vd;
const eng0 = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), o = wsndSpeedRun(WS, eng0, rpm, { dx: 0.02, load: 'none' }, null);
const Q = wsndSeqRun(WS, eng0, { state: o.y.state, pIn: o.pIn, ve: o.y.ve, resid: o.y.resid, rpm, n: 0, seed: 777, dx: 0.02, J, M: Object.assign({}, SND_SEQ, { xf: 0 }), idle: { man: 'auto' }, keep: true });
const eng = Q.eng, e = eng.e, Mn = { nov: true, th: Q.idle.th, xlim: SND_SEQ.xlim }, U = Array.from({ length: 8 }, () => [0.5, 0.5, 1, 0.5]);
const RHO0 = WS.PATM / (287.05 * 298.15);
function run(ce) { e.cyc = eng.phases.map((_, k) => ({ u: U, ce: k === 0 ? [1, ce, 1, 1, 1] : undefined })); e.cycM = Mn;
  const T = { t: [], th: [], pc: [], mv: [], pport: [], ptip0: [] }; let t = 0;
  const r = WS.runSpeed(eng, { rpm, cycles: 4, dx: 0.02, state: cloneState(Q.state), pIn: o.pIn, imK: Q.ctl.K, cycAt: 0, record: true, recordCycles: 4,
    hook: c => { t += c.dt; T.t.push(t); T.th.push(c.st.th); T.pc.push(c.cyls[0].p); T.mv.push(-c.vEx[0].m); T.pport.push(c.prims[0][0].p[0]); const P = c.outs[0]; T.ptip0.push(P.p[0]); } });
  r.T = T; return r; }
const ces = ceS.split(',').map(Number), runs = ces.map(run), ref = runs[ces.indexOf(1)] || runs[0], cen = pulseCentres(ref.rec, eng);
// per firing window: the tip energies, and from the hook series the valve mass and pressure swings (times matched on the record's time base)
function windows(r) { const { d, t } = tipDeriv(r.rec), u = unwrap(r.rec.angle), md = r.rec.outs.map(q => q.mdot), rh = r.rec.outs.map(q => q.rho), n = t.length;
  const dq = new Float64Array(n); for (let i = 1; i < n; i++) { let s = 0; md.forEach((m, j) => { s += RHO0 * (m[i] / rh[j][i] - m[i - 1] / rh[j][i - 1]) / (t[i] - t[i - 1]); }); dq[i] = s; }
  const cs = cen.slice().sort((a, b) => a - b), nn = cs.length, out = [], nC = Math.floor(u[n - 1] / 720) + 1;
  for (let c = 0; c < nC; c++) for (let j = 0; j < nn; j++) { const gp = ((cs[j] - cs[(j - 1 + nn) % nn]) % 720 + 720) % 720 || 720, gn = ((cs[(j + 1) % nn] - cs[j]) % 720 + 720) % 720 || 720, A = c * 720 + cs[j] - gp / 2, B = c * 720 + cs[j] + gn / 2;
    if (A < u[0] || B > u[n - 1]) continue; let E1 = 0, E2 = 0, mx = -1e9, mn = 1e9, qx = -1e9, qn = 1e9;
    for (let i = 1; i < n; i++) if (u[i] >= A && u[i] < B) { const w = t[i] - t[i - 1]; E1 += d[i] * d[i] * w; E2 += dq[i] * dq[i] * w; let m = 0, q = 0; md.forEach((M, jj) => { m += M[i]; q += M[i] / rh[jj][i]; }); mx = Math.max(mx, m); mn = Math.min(mn, m); qx = Math.max(qx, q); qn = Math.min(qn, q); }
    out.push({ c, j, E1, E2, mdotSwing: mx - mn, qSwing: qx - qn }); }
  return out; }
const W0 = windows(ref), rows = [];
for (let k = 0; k < ces.length; k++) { const r = runs[k], W = windows(r), h = r.history.map(z => z.perCyl[0]), z = h.find(q => q.seq && q.seq.i === 1) || {};
  // the hook series over the affected cycle: valve mass out and the swings (cylinder 1's cycle 1 ends at its IVC: the exhaust event of that cycle falls in the record's third cycle window)
  const T = r.T, T0 = ref.T, nT = Math.min(T.t.length, T0.t.length), seg = (a, b) => { let mo = 0, pmx = -1e9, pmn = 1e9, tmx = -1e9, tmn = 1e9; for (let i = a; i < b && i < T.t.length; i++) { const dt = T.t[i] - (i ? T.t[i - 1] : 0); if (T.mv[i] > 0) mo += T.mv[i] * dt; pmx = Math.max(pmx, T.pport[i]); pmn = Math.min(pmn, T.pport[i]); tmx = Math.max(tmx, T.ptip0[i]); tmn = Math.min(tmn, T.ptip0[i]); } return { mo, port: pmx - pmn, tip0: tmx - tmn }; };
  const iCh = W.findIndex((w, i) => Math.abs(w.E1 / W0[i].E1 - 1) > 1e-6);
  rows.push({ ce: ces[k], pEvo_bar: z.pEvo ? +(z.pEvo / 1e5).toFixed(3) : null, tEvo: z.tEvo ? Math.round(z.tEvo) : null, imep: z.imep ? +(z.imep / 1e5).toFixed(3) : null, firstChanged: iCh,
    win: W.map((w, i) => ({ c: w.c, j: w.j, dE_mdot: +(w.E1 / W0[i].E1 - 1).toFixed(3), dE_rho0Q: +(w.E2 / W0[i].E2 - 1).toFixed(3), dSwing_mdot: +(w.mdotSwing / W0[i].mdotSwing - 1).toFixed(3), dSwing_Q: +(w.qSwing / W0[i].qSwing - 1).toFixed(3) })).slice(Math.max(0, iCh - 1), iCh + 3) }); }
// the reference: share of the tip pulse from blowdown and from displacement (valve mass EVO..BDC and BDC..EVC), the mean tip gas density and its swing
const zr = ref.history.map(z => z.perCyl[0]).find(q => q.seq && q.seq.i === 1) || {};
const rh = ref.rec.outs[0].rho, rm = rh.reduce((a, b) => a + b, 0) / rh.length, rsd = Math.sqrt(rh.reduce((a, b) => a + (b - rm) ** 2, 0) / rh.length);
const bd = (() => { const T = ref.T; let bl = 0, di = 0; const evo = eng.evo, ph = eng.phases[0]; for (let i = 0; i < T.t.length; i++) { const dt = T.t[i] - (i ? T.t[i - 1] : 0), tk = ((T.th[i] - ph) % 720 + 720) % 720; if (T.mv[i] > 0) { if (tk >= evo && tk < 180) bl += T.mv[i] * dt; else di += T.mv[i] * dt; } } return { blow: bl, disp: di }; })();
console.log(JSON.stringify({ kase, end: endK, rpm, pMan: Math.round(Q.p0), settled: Q.settled, ref: { pEvo_bar: zr.pEvo ? +(zr.pEvo / 1e5).toFixed(3) : null, tipRho: +rm.toFixed(3), tipRhoSdPct: +(100 * rsd / rm).toFixed(1), rho0: +RHO0.toFixed(3), valveMass_g: { evoToBdc: +(1e3 * bd.blow).toFixed(3), rest: +(1e3 * bd.disp).toFixed(3) } }, rows }));
