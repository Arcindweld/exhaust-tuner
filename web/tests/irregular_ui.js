// Uneven combustion simulated cycle by cycle (docs/SOUND_IRREGULARITY_2026-11-22.md): the solver's per-cycle combustion
// (e.cyc, e.cycM; JavaScript only, refused by rustSpec), the sequence run (wsndSeqRun) and its playback.
//   1. specs without e.cyc run as at the base commit, to the last bit (history and recording)
//   2. mass and energy balance of the solver over a perturbed sequence (partial burns, a misfire, slower and later burns)
//   3. a forced misfire changes the next cycle (its unburned charge: more fresh charge, less burned gas, more work)
//   4. the variation model: the weak share rises with dilution; drawn shares within the binomial bounds of the predicted
//   5. a long-overlap cam: more burned gas trapped, a larger predicted and simulated spread than the stock cam (same seed)
//   6. the switch off = the sound before, sample for sample (the base commit's page, the same run); on: a different idle
//   7. the switch and cycles in the Hear my exhaust controls, the project key, an old project's defaults
//   8. progress while the sequence runs, and cancel
// (2026-11-22, docs/SOUND_IDLE_PHYSICS_2026-11-22.md) the sound's idle engine:
//   9. the idle manifold (intake.idleMan): refused for WebAssembly; mass and burned gas conserved in the volume and in the
//      whole intake (runners and volume) against the valves' fluxes; burned gas pushed out of a runner is returned, not lost
//  10. the page V8: the long-overlap cam rougher than the stock cam (more burned gas returned, more trapped, larger spread),
//      the stock idle's plenum within the cited 25-40 kPa, the cylinder above the exhaust's pressure at exhaust opening
//  11. the idle cylinder above the exhaust's pressure at exhaust opening; a 70 % burn's pulse change small (a 30 % burn's
//      is still louder: reported, not forced)
// node tests/irregular_ui.js   (from web/)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const fails = []; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
const T0 = Date.now(), BASE = 'a023a74', BASE6 = 'a786ac9';
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cut = h => h.slice(h.indexOf('function wsFactory(){'), h.indexOf('\nconst WS=wsFactory();'));
const W = new Function(cut(html) + '\nreturn wsFactory();')();
const grab = (h, name) => { const a = h.indexOf('function ' + name + '('); let d = 0, i = h.indexOf('{', a); for (; i < h.length; i++) { if (h[i] === '{') d++; else if (h[i] === '}') { d--; if (!d) break; } } return h.slice(a, i + 1); };
const wsndSpeedRun = new Function('return ' + grab(html, 'wsndSpeedRun'))(), wsndSeqRun = new Function('return ' + grab(html, 'wsndSeqRun'))();
const SND_SEQ = new Function(html.slice(html.indexOf('const SND_SEQ='), html.indexOf('\n', html.indexOf('const SND_SEQ='))) + '\nreturn SND_SEQ;')();
const { spec: rsSpec } = require(path.join(__dirname, '..', '..', 'tools', 'sound', 'rs660_stock.js'));
const mean = a => a.reduce((p, q) => p + q, 0) / a.length;
// (round fourteen, item 4a) the piston's work changed in every cylinder step (the mean of the step's start and end pressures,
// the exact volume change), so a base commit's page is compared with that change applied to its text, nothing else: the
// checks below still hold the rest of the solver and the idle hold to the base commit's last bit
const r14work = h => { const v0 = '        const V=eng.vol(tk), dV=eng.dvol(tk)*rad(dth);\n', v1 = '        const V=eng.vol(tk), V1=eng.vol(tk+dth), dV=V1-V;\n';
  const re = /        const U=\(G\?cy\.m\*gasE\(G,cy\.T,cy\.x\):cy\.m\*CV\*cy\.T\)-cy\.p\*dV\+mI\*vInC\[k\]\.h\+mE\*vEx\[k\]\.h\+cy\.burnQ\*dxb-qw;\n(        const mf=[^\n]*\n)        if\(G\)\{[^\n]*\n        else \{[^\n]*\n        cy\.work\+=cy\.p\*dV; if\(tk>=540\|\|tk<180\) cy\.workG\+=cy\.p\*dV;/;
  if (h.split(v0).length !== 2 || !re.test(h)) throw new Error('round fourteen: the base page\'s cylinder step not found');
  return h.replace(v0, v1).replace(re, (m, mf) => '        const Ub=(G?cy.m*gasE(G,cy.T,cy.x):cy.m*CV*cy.T)+mI*vInC[k].h+mE*vEx[k].h+cy.burnQ*dxb-qw;\n' + mf +
    '        const m1=Math.max(1e-7,cy.m+mI+mE), x1=Math.min(1,Math.max(0,mf/m1)), R1=G?gasR(G,x1):RG;\n        let T1=cy.T, pm=cy.p;\n        for(let it=0;it<3;it++){ const Ui=Ub-pm*dV; T1=Math.max(200,G?gasT(G,Ui/m1,x1,T1,false):Ui/(m1*CV)); pm=0.5*(cy.p+m1*R1*T1/V1); }\n        const U=Ub-pm*dV;\n        cy.m=m1; cy.x=x1; cy.T=Math.max(200,G?gasT(G,U/m1,x1,T1,false):U/(m1*CV));\n        cy.work+=pm*dV; if(tk>=540||tk<180) cy.workG+=pm*dV;'); };
// (round sixteen, item 1-0, changed expectation) the valve's flow is solved on the pipe's arriving wave in every cylinder step, so the
// base pages get the page's own valveFlow too (their old one swapped for it whole, nothing else): the checks still hold the rest of
// the solver and the idle hold to the base commits' last bit
const r16valve = h => { const o = grab(h, 'valveFlow'); if (!o || h.split(o).length !== 2) throw new Error('round sixteen: the base page\'s valveFlow not found'); return h.replace(o, grab(html, 'valveFlow')); };
// (round sixteen, changed expectation) the synthesis' 20 ms blocks are overlap-added (sndSynth made twice on grids half a block apart):
// the base page's sndSynth gets the same, nothing else, so the switch-off hold is still compared to the base commit's last bit
const r16ola = h => { const f = 'function sndSynth(R,o){', l = 'for(let b0=0;b0<n;b0+=blk){ const b1=Math.min(n,b0+blk), rm=o.rpmAt((b0+b1)/2/sr), [a,b,u]=between(rm), h=rm/120;';
  if (h.split(f).length !== 2 || h.split(l).length !== 2) throw new Error('round sixteen: the base page\'s sndSynth not found');
  return h.replace(f, "const sndTri=(i,blk)=>{ const f=(i%blk)/blk; return 1-Math.abs(2*f-1); };\nfunction sndOla(fn,R,o){ const blk=Math.max(1,Math.round(0.02*o.sr)), A=fn(R,o), B=fn(R,Object.assign({},o,{trace:null,blkOff:Math.floor(blk/2)})), n=o.n;\n  const mix=(a,b)=>{ if(!a||!b) return a; const y=new Float32Array(n); for(let i=0;i<n;i++){ const w=sndTri(i,blk); y[i]=w*a[i]+(1-w)*b[i]; } return y; };\n  return Object.assign({},A,{x:mix(A.x,B.x),jet:mix(A.jet,B.jet)}); }\nfunction sndSynth(R,o){ return sndOla(sndSynth1,R,o); }\nfunction sndSynth1(R,o){")
    .replace(l, 'const off=o.blkOff||0;\n  for(let b0=0,b1=0;b0<n;b0=b1){ b1=Math.min(n,(Math.floor((b0+off)/blk)+1)*blk-off); const rm=o.rpmAt((b0+b1)/2/sr), [a,b,u]=between(rm), h=rm/120;'); };
// (round eighteen, item E, changed expectation) where a run has no full band the solver's top is faded over the third-octave below its
// limit (sndTopFade), not cut: the base page's sndSynth1 gets the same factor on its harmonics' magnitude (and the page's own
// sndTopFade), nothing else, so the switch-off hold is still compared to the base commit's last bit
const r18fade = h => { const m = 'const mg=Math.exp(Math.log(ma)+u*(Math.log(mb)-Math.log(ma)))*2/(na===nb?na:N), p=pa+u*dp;', f = 'function sndSynth1(R,o){', i = html.indexOf('const sndTopFade=');
  if (h.split(m).length !== 2 || h.split(f).length !== 2 || i < 0) throw new Error('round eighteen: the base page\'s sndSynth1 not found');
  return h.replace(f, html.slice(i, html.indexOf('\n', i)) + '\n' + f).replace(m, 'const mg=Math.exp(Math.log(ma)+u*(Math.log(mb)-Math.log(ma)))*2/(na===nb?na:N)*(o.band===false||(a.full&&b.full)?1:sndTopFade(k*h,lim)), p=pa+u*dp;'); };
let baseHtml = null, base6 = null; try { baseHtml = r16valve(r14work(cp.execSync('git show ' + BASE + ':web/index.html', { cwd: path.join(__dirname, '..'), maxBuffer: 1 << 28 }).toString())); base6 = r18fade(r16ola(r16valve(r14work(cp.execSync('git show ' + BASE6 + ':web/index.html', { cwd: path.join(__dirname, '..'), maxBuffer: 1 << 28 }).toString())))); } catch (e) { console.log('base pages: ' + e.message); }
(async () => {
  // ---- 1. no e.cyc: the base commit's solver to the last bit
  if (baseHtml) { const W0 = new Function(cut(baseHtml) + '\nreturn wsFactory();')(), s = rsSpec(false);
    const run = X => { const e = X.makeEngine(JSON.parse(JSON.stringify(s.e)), s.intake, s.exhaust, s.opt); let r = X.runSpeed(e, { rpm: 1442, cycles: 2, dx: 0.03, pIn: 30000 }); r = X.runSpeed(e, { rpm: 1442, cycles: 1, dx: 0.03, state: r.state, record: true, pIn: 30000 }); return JSON.stringify({ h: r.history, r: Object.assign({}, r.rec, { steep: undefined, mouths: undefined, mouthP: undefined, valves: undefined, net: undefined, mS: undefined, mSb: undefined, nm: undefined }) }); };   // (2026-11-23) rec.steep: the rasp indicator's read-only record, not in the base commit; (2026-11-24) rec.mouths / mouthP: the intake source's, likewise; (round seventeen) rec.valves, rec.net, rec.mS: the trust checks' and the linear path's read-only record, likewise; (round eighteen) rec.mSb: the mass balance's read-only flag (the chambers' gas counted), likewise; (round nineteen) rec.nm: the changes of bore's cells every step, the in-pipe flow noise's read-only record, likewise
    const sd = Object.assign({}, s, { e: Object.assign({}, s.e, { dead: [1] }) }), runD = X => { const e = X.makeEngine(JSON.parse(JSON.stringify(sd.e)), sd.intake, sd.exhaust, sd.opt); return JSON.stringify(X.runSpeed(e, { rpm: 1442, cycles: 2, dx: 0.03, pIn: 30000, record: true }).history); };
    ok(run(W) === run(W0) && runD(W) === runD(W0), 'without e.cyc the solver is the base commit\'s (' + BASE + ', with round fourteen\'s piston work and round sixteen\'s valve applied to it) to the last bit: the RS 660 estimate\'s history and tip recording, and with a cylinder not firing (e.dead)');
  } else ok(false, 'the base commit ' + BASE + ' could be read with git');
  let thr = null; try { W.rustSpec({ e: { cyc: [{ ce: [1] }] } }); } catch (e) { thr = e.jsOnly; }
  ok(thr === true && W.jsOnly({ e: { cyc: [] } }).indexOf('e.cyc') >= 0, 'rustSpec refuses e.cyc (JavaScript only, as e.dead): every WebAssembly caller runs the JavaScript instead');

  // ---- 2. mass and energy over a perturbed sequence (the hooked solver of wavegas_ui.js section 6)
  { const anchor = '        const U=Ub-pm*dV;\n';   // (round fourteen) the work is the mean pressure's, pm dV
    const hooked = cut(html).replace(anchor, anchor + '        cy._pdV=pm*dV; cy._qw=qw; cy._Q=cy.burnQ*dxb;\n').replace('      st.th+=dth;\n', '      if(opts.hook) opts.hook({st,all,dt,dth,cyls,ins,outs,chambers});\n      st.th+=dth;\n');
    const WH = new Function(hooked + '\nreturn wsFactory();')(), GS = WH.gas;
    const ENG = { bore: 0.0866, stroke: 0.0863, rod: 0.145, cr: 10, cd: 0.7, nIn: 2, dIn: 0.033, liftIn: 0.0089, nEx: 2, dEx: 0.0275, liftEx: 0.0081, cam: { ivo: 20, ivc: 60, evo: 60, evc: 20 }, burn: { start: 20, dur: 50 }, afr: 14.6, eta: 0.9, fuel: 'air' };   // the fuel's heat without its vapour's mass, as wavegas_ui.js section 6 books it
    const eng = WH.makeEngine(ENG, { segs: [{ L: 0.3, d0: 0.0368, d1: 0.0368 }], Tw: 320 }, { segs: [{ L: 0.4, d0: 0.0445, d1: 0.0445 }, { L: 0.2, d0: 0.09, d1: 0.09 }, { L: 0.2, d0: 0.0445, d1: 0.0445 }], Tw: 700 }, { phases: [0] });
    const G = eng.gas, FAN = 0.005; let st = WH.runSpeed(eng, { rpm: 3000, cycles: 3, dx: 0.01, pIn: 60000 }).state;
    eng.e.cyc = [{ ce: [1, 0.5, 0, 1, 0.3, 1], dur: [1, 1.3, 1, 0.8, 1, 1], ign: [0, 8, 0, -5, 0, 0] }];
    const stored = s => { let M = 0, E = 0; for (const P of [].concat(...s.ins, ...s.prims)) for (let i = 0; i < P.n; i++) { M += P.q1[i] * P.dx; E += P.q3[i] * P.dx; } for (const c of s.cyls) { M += c.m; E += c.m * GS.at(G, c.T, c.x).e; } return { M, E }; };
    let prev = null, th0 = null; const B = { mIn: 0, mOut: 0, eIn: 0, eOut: 0, src: 0, dM: 0, dE: 0, Q: 0 };
    // balanced from the second cycle on (as wavegas_ui.js: the run's first steps settle the mouth's pressure step)
    const r = WH.runSpeed(eng, { rpm: 3000, cycles: 6, dx: 0.01, state: st, pIn: 60000, cycAt: 0, hook: c => { if (th0 === null) th0 = c.st.th; const now = stored(c.st), dt = c.dt;
      if (c.st.th - th0 < 720 - 1e-9) { prev = now; return; }
      for (const L of c.ins) { B.mIn += L[0].f1[0] * dt; B.eIn += L[0].f3[0] * dt; } for (const P of c.outs) { B.mOut += P.f1[P.n] * dt; B.eOut += P.f3[P.n] * dt; }
      for (const cy of c.cyls) { B.src += cy._Q - cy._qw - cy._pdV; B.Q += cy._Q; }
      for (const P of c.all) for (let i = 0; i < P.n; i++) B.src += dt * 2 * FAN * P.r[i] * Math.abs(P.u[i]) * P.A[i] / P.D[i] * P.cp[i] * (P.Tw - P.p[i] / (P.Rm[i] * P.r[i])) * P.dx;
      B.dM += now.M - prev.M; B.dE += now.E - prev.E; prev = now; } });
    const mr = (B.dM - (B.mIn - B.mOut)) / B.mIn, er = (B.dE - (B.eIn - B.eOut + B.src)) / B.Q, cyc = r.history.map(h => h.perCyl[0]).filter(z => z.seq);
    const mis = cyc.find(z => z.seq.ce === 0), half = cyc.find(z => z.seq.ce === 0.5);
    ok(Math.abs(mr) < 1e-9 && Math.abs(er) < 1e-9, 'perturbed sequence (combustion 100/50/0/100/30 %, burn 30 % longer and 8 degrees later, 20 % shorter and 5 earlier), cycles 2-6: mass residual ' + mr.toExponential(2) + ', energy residual / heat released ' + er.toExponential(2));
    ok(mis && half && mis.xEx > 0.5 && half.xEx > 0.2 && mis.imep < 0 && half.imep < cyc.find(z => z.seq.ce === 1).imep, 'the misfire\'s charge leaves unburned (fresh share of its exhaust ' + (mis ? mis.xEx.toFixed(2) : '?') + ', half burn ' + (half ? half.xEx.toFixed(2) : '?') + '), its IMEP ' + (mis ? (mis.imep / 1e5).toFixed(2) : '?') + ' bar (the pumping loop only)'); }

  // ---- 3. prior-cycle coupling: a forced misfire's next cycle (RS 660 estimate at its no-load idle, 30 mm grid)
  const s = rsSpec(false), dx = 0.03, e0 = W.makeEngine(s.e, s.intake, s.exhaust, s.opt), o0 = wsndSpeedRun(W, e0, 1442, { dx, load: 'none' }, null);
  const clone = (x, seen = new Map()) => { if (x === null || typeof x !== 'object') return x; if (seen.has(x)) return seen.get(x); if (ArrayBuffer.isView(x)) { const y = x.slice(); seen.set(x, y); return y; } const y = Array.isArray(x) ? [] : Object.create(Object.getPrototypeOf(x)); seen.set(x, y); for (const k of Object.keys(x)) y[k] = typeof x[k] === 'function' ? x[k] : clone(x[k], seen); return y; };
  { const run = ce => { const e = W.makeEngine(JSON.parse(JSON.stringify(s.e)), s.intake, s.exhaust, s.opt); e.e.cyc = [{ ce }, {}]; const r = W.runSpeed(e, { rpm: 1442, cycles: 5, dx, state: clone(o0.y.state), pIn: o0.pIn, cycAt: 0 }), c = {}; r.history.forEach(h => h.perCyl.forEach((z, k) => { if (z.seq && k === 0) c[z.seq.i] = z; })); return c; };
    const A = run([]), M = run([1, 0, 1, 1]), d1 = M[2].imep / A[2].imep - 1, dx1 = M[2].seq.xb - A[2].seq.xb;
    ok(M[1].imep < 0 && d1 > 0.15 && dx1 < -0.02 && M[2].seq.m > A[2].seq.m, 'a forced misfire (cylinder 1, idle 1,442 RPM): the next cycle traps ' + (100 * (M[2].seq.m / A[2].seq.m - 1)).toFixed(1) + ' % more charge with ' + (100 * dx1).toFixed(1) + ' points less burned gas and does ' + (100 * d1).toFixed(0) + ' % more work: prior-cycle coupling from the solver itself'); }

  // ---- 4. the variation model
  { const M = { sd0: SND_SEQ.sd0, si: 1, xlim: SND_SEQ.xlim, c0: SND_SEQ.c0, x0: SND_SEQ.x0, k: SND_SEQ.k, cmax: SND_SEQ.cmax, sD: 0.5, sI: 0.01, E2: 1.6, fmis: SND_SEQ.fmis, pmax: SND_SEQ.pmax };
    const p = xb => W.cycDraw(M, xb, [0.5, 0.5, 0.999, 0.5], 50).p, c = xb => W.cycDraw(M, xb, [0.5, 0.5, 0.999, 0.5], 50).c;
    let s1 = 1; const rnd = () => { s1 = (s1 * 16807) % 2147483647; return s1 / 2147483647; };
    const draw = xb => { let w = 0; const n = 20000; for (let i = 0; i < n; i++) if (W.cycDraw(M, xb, [rnd(), rnd(), rnd(), rnd()], 50).ce < 1) w++; return w / n; };
    const w20 = draw(0.20), w30 = draw(0.30), b = (q, n) => 4 * Math.sqrt(q * (1 - q) / n) + 1e-3;
    ok(Math.abs(c(0.08) - 0.015) < 1e-12 && Math.abs(c(0.27) - 0.10) < 1e-12 && c(0.5) === SND_SEQ.cmax &&  p(0.1) <= p(0.2) && p(0.2) < p(0.3) && p(0.3) > 0, 'COV of IMEP against dilution through 1.5 % at 0.08 and 10 % at the 0.27 limit (capped at ' + SND_SEQ.cmax + '); weak share ' + [0.1, 0.2, 0.3].map(x => (100 * p(x)).toFixed(2) + ' %').join(' / ') + ' at 10 / 20 / 30 % burned gas');
    ok(Math.abs(w20 - p(0.2)) < b(p(0.2), 20000) && Math.abs(w30 - p(0.3)) < b(p(0.3), 20000), 'drawn weak shares ' + (100 * w20).toFixed(2) + ' / ' + (100 * w30).toFixed(2) + ' % against ' + (100 * p(0.2)).toFixed(2) + ' / ' + (100 * p(0.3)).toFixed(2) + ' % predicted (20 000 draws each)'); }

  // ---- 5. stock cam against a long-overlap cam (25 degrees more opening and closing overlap), the same seed
  const J = 0.255 / 2.5e-3 * Math.PI / 4 * s.e.bore * s.e.bore * s.e.stroke * 2, seqOf = (sp, n) => { const e = W.makeEngine(sp.e, sp.intake, sp.exhaust, sp.opt), o = sp === s ? o0 : wsndSpeedRun(W, e, 1442, { dx, load: 'none' }, null); const t = Date.now();
    const Q = wsndSeqRun(W, sp === s ? e0 : e, { state: o.y.state, pIn: o.pIn, ve: o.y.ve, resid: o.y.resid, rpm: 1442, n, seed: 777, dx, J, M: SND_SEQ }, null); Q.wall = Date.now() - t; return Q; };
  const big = JSON.parse(JSON.stringify(s)); big.e.cam = Object.assign({}, big.e.cam, { ivo: s.e.cam.ivo + 25, evc: s.e.cam.evc + 25 });
  const n5 = 12, Qs = seqOf(s, n5), Qb = seqOf(big, n5);
  const st5 = Q => { const c = Q.cyl.filter(z => z.i >= Q.xf), im = c.map(z => z.imep), m = mean(im); return { xb: mean(c.map(z => z.xb)), pred: mean(c.map(z => z.cov)), cov: Math.sqrt(mean(im.map(x => (x - m) ** 2))) / Math.abs(m), weak: c.filter(z => z.ce < 1).length / c.length, n: c.length, p: mean(c.map(z => z.p)) }; };
  const S5 = st5(Qs), B5 = st5(Qb);
  ok(B5.xb > S5.xb + 0.02 && B5.pred > S5.pred && B5.cov > S5.cov, 'a long-overlap cam (intake opening and exhaust closing 25 degrees wider) traps ' + (100 * B5.xb).toFixed(1) + ' % burned gas against ' + (100 * S5.xb).toFixed(1) + ' %; predicted spread ' + (100 * B5.pred).toFixed(1) + ' against ' + (100 * S5.pred).toFixed(1) + ' %, simulated ' + (100 * B5.cov).toFixed(1) + ' against ' + (100 * S5.cov).toFixed(1) + ' % (' + n5 + ' cycles, seed 777, no knob turned)');
  const bw = (q, n) => q + 4 * Math.sqrt(Math.max(q, 0.01) * (1 - q) / n) + 1 / n;
  ok(S5.weak <= bw(S5.p, S5.n) && B5.weak <= bw(B5.p, B5.n), 'weak firings drawn ' + (100 * S5.weak).toFixed(1) + ' / ' + (100 * B5.weak).toFixed(1) + ' % within the bounds of the share predicted for their dilution (' + (100 * S5.p).toFixed(1) + ' / ' + (100 * B5.p).toFixed(1) + ' %)');
  const per = Qs.wall / (n5 + SND_SEQ.xf + 1 + 10 + Qs.settled) / 1000;
  ok(per < 4, 'run time: ' + per.toFixed(2) + ' s a simulated cycle of the twin on the 30 mm grid (' + Qs.settled + ' settling cycles, 10 of response runs and the sequence), under 4 s');
  // the same seed, the same sequence
  const Qs2 = seqOf(s, 4); ok(JSON.stringify(Qs2.cyl.slice(0, 6).map(z => [z.ce, z.dur, z.imep])) === JSON.stringify(Qs.cyl.slice(0, 6).map(z => [z.ce, z.dur, z.imep])), 'deterministic: the same seed gives the same cycles');

  // ---- 9. the idle manifold: refusal, conservation of mass and burned gas, burned gas returned not lost
  { let thr9 = null; try { W.rustSpec({ e: {}, intake: { idleMan: { vols: [] } } }); } catch (e) { thr9 = e.jsOnly; }
    ok(thr9 === true && W.jsOnly({ intake: { idleMan: {} } }).indexOf('intake.idleMan') >= 0, 'rustSpec refuses intake.idleMan (the sound\'s idle manifold, JavaScript only)');
    const hooked = cut(html).replace('      st.th+=dth;\n', '      if(opts.hook) opts.hook({st,all,dt,dth,cyls,ins,outs,chambers});\n      st.th+=dth;\n'), WH = new Function(hooked + '\nreturn wsFactory();')();
    const bg = JSON.parse(JSON.stringify(rsSpec(false))); bg.e.cam = Object.assign({}, bg.e.cam, { ivo: bg.e.cam.ivo + 35, evc: bg.e.cam.evc + 35 });
    const e9 = WH.makeEngine(bg.e, bg.intake, bg.exhaust, bg.opt), o9 = wsndSpeedRun(WH, e9, 1442, { dx: 0.03, load: 'none' }, null);
    const A9 = WH.orificeFlow(1, 101325, WH.TATM, o9.pIn, 287.05, 1.4), mA = o9.y.ve * 101325 / (e9.gas.Rair * WH.TATM) * e9.Vd * 2 * 1442 / 120;
    const run9 = man => { const sp = man ? Object.assign({}, bg.intake, { idleMan: { vols: [{ cyls: [0, 1], V: 2 * e9.Vd, CdA: mA / A9 }] } }) : bg.intake, e = WH.makeEngine(bg.e, sp, bg.exhaust, bg.opt);
      const st = clone(o9.y.state); st.plen = null; const B = { valve: 0, mouthBurnedOut: 0, mouthOut: 0, valveM: 0 }; let b0 = null, m0 = null, last = null;
      const burned = s => { let b = 0, m = 0; for (const L of s.ins) for (const P of L) for (let i = 0; i < P.n; i++) { b += (P.q1[i] - P.q4[i]) * P.dx; m += P.q1[i] * P.dx; } if (s.im) s.im.g.forEach(g => { b += g.m * (1 - g.x); m += g.m; }); return { b, m }; };
      const r = WH.runSpeed(e, { rpm: 1442, cycles: 3, dx: 0.03, state: st, pIn: o9.pIn, hook: c => { const now = burned(c.st); if (b0 === null) { b0 = now; c.st.im && (c.st.im.a0 = JSON.parse(JSON.stringify(c.st.im.g.map(g => g.acc)))); return; }
        for (const L of c.ins) { const P = L[L.length - 1], j = P.n, M = L[0]; B.valve += (P.f1[j] - P.f4[j]) * c.dt; B.valveM += P.f1[j] * c.dt; if (!c.st.im && M.f1[0] < 0) { B.mouthOut -= M.f1[0] * c.dt; B.mouthBurnedOut -= (M.f1[0] - M.f4[0]) * c.dt; } } last = now; } });
      const g = r.state.im ? r.state.im.g : null, d = g ? g.map((v, i) => { const a = r.state.im.a0[i]; return { air: v.acc.air - a.air, airOut: v.acc.airOut - a.airOut, bOut: v.acc.bOut - a.bOut, bIn: v.acc.bIn - a.bIn, bThr: (v.acc.bThr || 0) - (a.bThr || 0) }; }) : null;
      return { B, dB: last.b - b0.b, dM: last.m - b0.m, d, h: r.history }; };
    const P9 = run9(true), F9 = run9(false), sumd = k => P9.d.reduce((a, v) => a + v[k], 0);
    const resB = (P9.dB + P9.B.valve + sumd('bThr')) / Math.max(1e-12, sumd('bOut')), resM = (P9.dM - (sumd('air') - sumd('airOut') - P9.B.valveM)) / sumd('air');
    ok(Math.abs(resB) < 1e-6 && Math.abs(resM) < 1e-6, 'the idle manifold (a shared plenum, the RS 660 estimate with 35 degrees more overlap at each end, 3 cycles): the intake\'s burned gas (runners and plenum) changes by what the valves pass, residual ' + resB.toExponential(2) + ' of the burned gas pushed into the plenum; its mass by the throttle\'s air less what the valves take, residual ' + resM.toExponential(2));
    // (round sixteen, changed expectation) with the valve on the pipe's arriving wave the overlap's blow-back reaches the throttle: 0.2 mg a
    // cycle of gas now leaves through it (it was under 0.1 % of the air); what the check is for is the burned gas: under 1 % of what
    // was pushed into the plenum leaves through the throttle
    ok(sumd('bOut') > 1e-6 && Math.abs(sumd('bIn') - sumd('bOut')) < 0.35 * sumd('bOut') && sumd('bThr') < 0.01 * sumd('bOut') && F9.B.mouthBurnedOut > 0, 'burned gas pushed out of the runners into the plenum (' + (1e6 * sumd('bOut') / 3).toFixed(1) + ' mg a cycle) is breathed again (' + (1e6 * sumd('bIn') / 3).toFixed(1) + ' mg a cycle back into the runners, ' + (1e6 * sumd('airOut') / 3).toFixed(2) + ' mg out through the throttle, ' + (1e6 * sumd('bThr') / 3).toFixed(2) + ' mg of it burned gas); with the fixed-pressure manifold the same run loses ' + (1e6 * F9.B.mouthBurnedOut / 3).toFixed(1) + ' mg a cycle at the mouths'); }

  // ---- 10. the page V8 (fixtures from the page's default design and its auto system): stock cam against the long-overlap cam
  { const fx = n => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8')), d10 = 0.03;
    const seqV8 = sp => { const e = W.makeEngine(sp.e, sp.intake, sp.exhaust, sp.opt), o = wsndSpeedRun(W, e, 750, { dx: d10, load: 'none' }, null), Vd = e.Vd * 8;
      const Q = wsndSeqRun(W, e, { state: o.y.state, pIn: o.pIn, ve: o.y.ve, resid: o.y.resid, rpm: 750, n: 8, seed: 777, dx: d10, J: 0.255 / 2.5e-3 * Vd, M: SND_SEQ }, null);
      const c = Q.cyl.filter(z => z.i >= Q.xf), im = c.map(z => z.imep), m = mean(im), b = Q.bud.slice(Q.xf);
      return { xb: mean(c.map(z => z.xb)), cov: Math.sqrt(mean(im.map(x => (x - m) ** 2))) / Math.abs(m), pred: mean(c.map(z => z.cov)), ret: mean(b.map(z => z.bIn)), lost: mean(b.map(z => z.airOut)), p: Q.p0, pEvo: mean(c.map(z => z.pEvo)), pEvoOld: o.y.pEvo, ms: Q.ms }; };
    const S10 = seqV8(fx('idle_v8_stock.json')), B10 = seqV8(fx('idle_v8_big.json'));
    ok(B10.ret > 3 * S10.ret && B10.xb > S10.xb + 0.05 && B10.pred >= S10.pred && B10.cov > S10.cov, 'page V8 at idle, long-overlap cam (45/80/85/45) against stock (20/60/60/20): burned gas returned from the plenum ' + (1e3 * B10.ret).toFixed(2) + ' against ' + (1e3 * S10.ret).toFixed(2) + ' g a cycle, trapped burned gas ' + (100 * B10.xb).toFixed(1) + ' against ' + (100 * S10.xb).toFixed(1) + ' %, predicted spread ' + (100 * B10.pred).toFixed(1) + ' against ' + (100 * S10.pred).toFixed(1) + ' %, simulated ' + (100 * B10.cov).toFixed(1) + ' against ' + (100 * S10.cov).toFixed(1) + ' % (8 cycles, 30 mm grid): the big cam idles rougher because its overlap backflow stays in the intake');
    ok(S10.p > 25e3 && S10.p < 40e3 && S10.pEvo > 1.0e5 && S10.pEvoOld < 1.0e5, 'stock V8 idle: plenum ' + (S10.p / 1e3).toFixed(1) + ' kPa (published warm idles 25-40 kPa: Pico Technology AGT-785, Sandquist et al. SAE 972936); cylinder at exhaust opening ' + (S10.pEvo / 1e5).toFixed(2) + ' bar, above the exhaust\'s, where the averaged idle with the page\'s burn had ' + (S10.pEvoOld / 1e5).toFixed(2) + ' bar'); }

  // ---- 11. a weak cycle at the idle makes a weaker tip pulse (the RS 660 estimate, settled idle engine)
  { const Qk = wsndSeqRun(W, e0, { state: o0.y.state, pIn: o0.pIn, ve: o0.y.ve, resid: o0.y.resid, rpm: 1442, n: 0, seed: 777, dx, J, M: Object.assign({}, SND_SEQ, { xf: 0 }), keep: true }, null);
    const ek = Qk.eng, U = Array.from({ length: 8 }, () => [0.5, 0.5, 1, 0.5]);
    const tipE = R => { const t = R.time, out = []; let E = 0; for (let i = 1; i < t.length; i++) { if (R.angle[i] < R.angle[i - 1] - 180) { out.push(E); E = 0; } let d = 0; R.outs.forEach(q => { d += (q.mdot[i] - q.mdot[i - 1]) / ((t[i] - t[i - 1]) || 1e-12); }); E += d * d * (t[i] - t[i - 1]); } out.push(E); const mx0 = Math.max(...out); return out.filter(v => v > 0.1 * mx0); };   // (the recording's last step starts a fragment of a cycle)
    const run11 = ce => { ek.e.cyc = [{ u: U, ce: [1, ce, 1, 1] }, { u: U }]; ek.e.cycM = { nov: true, th: Qk.idle.th, xlim: SND_SEQ.xlim }; const r = W.runSpeed(ek, { rpm: 1442, cycles: 4, dx, state: clone(Qk.state), pIn: o0.pIn, imK: Qk.ctl.K, cycAt: 0, record: true, recordCycles: 4 }); return { E: tipE(r.rec), z: r.history.map(h => h.perCyl[0]) }; };
    const R0 = run11(1), R7 = run11(0.7), R3 = run11(0.3), ch = R => R.E.map((v, i) => v / R0.E[i] - 1), mx = c => c.reduce((a, v) => Math.abs(v) > Math.abs(a) ? v : a, 0), zi = (R, i) => R.z.find(q => q.seq && q.seq.i === i);
    // the previous round's idle (cylinder below the exhaust at opening): +41.8 % / +105 % for a 70 / 30 % burn in its own firing's window
    ok(zi(R0, 1).pEvo > 1.0e5 && mx(ch(R7)) < 0.2 && zi(R7, 1).pEvo < zi(R0, 1).pEvo, 'the idle cylinder is above the exhaust\'s pressure at exhaust opening (' + (zi(R0, 1).pEvo / 1e5).toFixed(2) + ' bar); a cycle burning 70 % of its charge (' + (zi(R7, 1).pEvo / 1e5).toFixed(2) + ' bar at opening) changes the tip\'s cycle energy by ' + (100 * mx(ch(R7))).toFixed(0) + ' %, one burning 30 % (' + (zi(R3, 1).pEvo / 1e5).toFixed(2) + ' bar) by ' + (100 * mx(ch(R3))).toFixed(0) + ' % (previous round: +42 / +105 % in its firing\'s window). STILL LOUDER for a deep partial burn: its cylinder falls below the exhaust and gas flows back in (docs/SOUND_IDLE_PHYSICS_2026-11-22.md 3)'); }

  // ---- 6-8. the page
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }), errs = [];
  const open = async file => { const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file + '#four-stroke'); await pg.waitForTimeout(900); return pg; };
  const pg = await open(path.join(__dirname, '..', 'index.html'));
  const play = async (P, withSeq, on) => P.evaluate(([withSeq, on]) => { const X = window.__wsnd; X.WSND.dx = 0.03; const s = window.__t6s;
    if (!window.__t6) { const e = X.WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), o = X.wsndSpeedRun(X.WS, e, 1442, { dx: 0.03, load: 'none' }, null);
      const m = { rec: o.y.rec, rpm: 1442, pIn: o.pIn, imep: o.y.imep, Vd: e.Vd, ve: o.y.ve, mode: 'idle' }, S = { nIn: 2, whole: true, pack: null, spec: { opt: { phases: [0, 270] } } };
      window.__t6 = { w: X.wsndEntry(m, { cyl: 2 }, S, 'RS 660'), e, o, S }; }
    const T = window.__t6; if (withSeq && !T.w.seq && X.wsndSeqRun) { const Q = X.wsndSeqRun(X.WS, T.e, { state: T.o.y.state, pIn: T.o.pIn, ve: T.o.y.ve, resid: T.o.y.resid, rpm: 1442, n: 6, seed: 777, dx: 0.03, J: 0.067, M: X.SND_SEQ }, null); T.w.seq = X.sndSeqBuild(Q, { cyl: 2 }, T.S, T.w); }
    // (round nineteen) the flow noise played with the openings' law the base commit has ('plane'): the in-pipe law (the new default) is
    // this round's change, not this check's subject; restored after
    const fl0 = X.SND_L.flowLaw; X.SND_L.flowLaw = 'plane';
    if (X.SND_Q) X.SND_Q.on = on; const P = Object.assign({}, X.WSND.play, { rpm: 1442, seconds: 2, listen: Object.assign({}, X.SND_L, { rough: false }), eng: null, seq: true });
    const R = X.wsndRender([T.w], 'hold', P); if (X.SND_Q) X.SND_Q.on = 'auto'; X.SND_L.flowLaw = fl0; return { x: Array.from(R.x), seq: R.info.seq || null }; }, [withSeq, on]);
  await pg.evaluate(sp => { window.__t6s = sp; }, s);
  const A0 = await play(pg, false, 'auto'), Aoff = await play(pg, true, 'off'), Aon = await play(pg, true, 'auto');
  const maxd = (a, c) => { let m = 0; for (let i = 0; i < Math.max(a.length, c.length); i++) m = Math.max(m, Math.abs((a[i] || 0) - (c[i] || 0))); return m; };
  if (base6) { const f = path.join(os.tmpdir(), 'irregular_base_index.html'); fs.writeFileSync(f, base6); const pb = await open(f); await pb.evaluate(sp => { window.__t6s = sp; }, s); const Ab = await play(pb, false, 'auto'); await pb.close(); fs.unlinkSync(f);
    ok(Ab.x.length === A0.x.length && maxd(Ab.x, A0.x) === 0 && maxd(Ab.x, Aoff.x) === 0, 'switch off (and no sequence): the idle hold is the base commit\'s (' + BASE6 + ', with round fourteen\'s piston work, round sixteen\'s valve and overlap-added blocks and round eighteen\'s top fade) sample for sample (' + A0.x.length + ' samples, largest difference ' + maxd(Ab.x, Aoff.x) + ')'); }
  ok(Aon.seq && Aon.seq.cycles === 6 && maxd(Aon.x, A0.x) > 0, 'switch on: the idle is played from the sequence run (' + (Aon.seq ? Aon.seq.loop + ' cycles looped, ' + Aon.seq.fLim + ' Hz limit' : 'none') + ')');
  // 7. the controls and the project key
  await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(700);
  const U = await pg.evaluate(() => { const s = document.getElementById('wsnd-seq'), n = document.getElementById('wsnd-seqn'), lab = s && s.closest('label').textContent;
    const X = window.__wsnd, d0 = window.__proj.snapshot('t'); X.SND_Q.on = 'off'; X.SND_Q.n = 80; const d1 = window.__proj.snapshot('t'); X.SND_Q.on = 'auto'; X.SND_Q.n = 20; window.__proj.apply(d1); const back = [X.SND_Q.on, X.SND_Q.n];
    const old = JSON.parse(JSON.stringify(d1)); delete old.sndSeq; window.__proj.apply(old);
    return { opts: s ? [...s.options].map(o => o.value) : [], ns: n ? [...n.options].map(o => o.value) : [], lab, cap: !!document.getElementById('wsnd-seq-cap'), d0: d0.sndSeq === undefined, d1: d1.sndSeq, back, old: [X.SND_Q.on, X.SND_Q.n] }; });
  ok(U.opts.join() === 'auto,on,off' && U.ns.join() === '20,40,80' && /Simulate uneven combustion \(cycle by cycle\)/.test(U.lab || '') && U.cap, 'the switch "Simulate uneven combustion (cycle by cycle)" (' + U.opts.join(', ') + ') and the cycles (' + U.ns.join(', ') + ') sit in the Hear my exhaust controls with their caption');
  ok(U.d0 && U.d1 && U.d1.on === 'off' && U.d1.n === 80 && U.back.join() === 'off,80' && U.old.join() === 'auto,20', 'project key sndSeq only when changed; it loads back; a project without it loads with the defaults (on for Hear my exhaust, 20 cycles)');
  // 8. progress and cancel: the page's own design, the idle with its sequence run
  await pg.evaluate(() => { const X = window.__wsnd; X.WSND.dx = 0.03; X.SND_Q.n = 20; X.SND_Q.cache.clear(); const q = window.__sim.inp(), A = X.wsndAutoSys(q), parts = A.W ? { sys: A.W, whole: true } : { line: false, whole: true }, r = X.wsndListenRpms(q)[0];
    window.__seqDone = null; X.wsndJob([{ key: 'idle', label: 'Your exhaust', parts, rpms: [r], load: 'none', mode: 'idle', seq: X.wsndSeqWant(q, parts, r) }], sets => { window.__seqDone = sets; }, { rpms: [r], load: 'none' }); });
  const t8 = Date.now(); await pg.waitForFunction(() => /uneven combustion/.test(((document.getElementById('prog-live') || {}).textContent || '') + ' ' + ((window.__wsnd.WSND.msg || {}).t || '')), null, { timeout: 400000 });
  const mid = await pg.evaluate(() => ({ msg: window.__wsnd.WSND.msg.t, busy: window.__wsnd.WSND.busy, cancel: !!document.querySelector('button[data-runcancel="wsnd"]') }));
  ok(mid.busy && /uneven combustion/.test(mid.msg), 'progress while the cycles run: "' + mid.msg + '" (' + ((Date.now() - t8) / 1000).toFixed(0) + ' s in)');
  await pg.evaluate(() => { const b = document.querySelector('button[data-runcancel="wsnd"]'); if (b) b.click(); else document.body.insertAdjacentHTML('beforeend', '<button data-runcancel="wsnd" id="tcan"></button>'), document.getElementById('tcan').click(); });
  await pg.waitForTimeout(600);
  const aft = await pg.evaluate(() => ({ busy: window.__wsnd.WSND.busy, worker: !!window.__wsnd.WSND.worker, done: !!window.__seqDone, msg: window.__wsnd.WSND.msg.t }));
  ok(!aft.busy && !aft.worker && !aft.done, 'cancel stops the run (worker ended, nothing delivered): "' + aft.msg + '"');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log((fails.length ? fails.length + ' FAILED' : 'all passed') + ' in ' + ((Date.now() - T0) / 1000).toFixed(0) + ' s');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
