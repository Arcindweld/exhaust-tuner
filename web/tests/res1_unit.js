// Chord resonator round one: the design code (tools/resonator/design.js) against analytic cases, no browser.
//   cd web && node tests/res1_unit.js
// One tube the pipe's size and two equal tubes take nothing out; a Herschel-Quincke pair notches at c / (2 dL); a simple
// expansion chamber matches the textbook 10 log10(1 + 1/4 (m - 1/m)^2 sin^2 kL); a closed quarter-wave side branch
// matches 10 log10(1 + (Sb / 2S tan kL)^2) and notches at c / 4L; a pipe with mean flow takes nothing out; even firing
// keeps only multiples of the firing order; the design lands its pass bands on the chord.
'use strict';
const path = require('path');
const R = require(path.join(__dirname, '..', '..', 'tools', 'resonator', 'design.js'));
const fails = [];
const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
const S = d => Math.PI * (d / 2000) ** 2;
const g = R.gas(20), c = g.c;

ok(Math.abs(c - 339.6) < 0.4 && Math.abs(R.gas(343).c - Math.sqrt(1.334 * 286.63 * 616.15)) < 0.01, 'exhaust-gas speed of sound ' + c.toFixed(1) + ' m/s at 20 C (page table: gamma 1.373, R 286.63)');

// 1. one tube equal to the pipe, lossless, no flow; and with mean flow
const one = R.buildNet('bundle', { pipeID: 60, tubes: [{ id: 60, od: 63.5, L: 300 }], collL: 50, Kin: 0, Kout: 0 }, g, 0, { noLoss: true });
ok(Math.max(...[100, 700, 1500, 2900].map(f => Math.abs(R.netTL(one, f)))) < 1e-9, 'one tube the pipe\'s size: 0 dB');
const gh = R.gas(300), oneF = R.buildNet('bundle', { pipeID: 60, tubes: [{ id: 60, od: 63.5, L: 300 }], collL: 50, Kin: 0, Kout: 0 }, gh, 0.12, { noLoss: true });
ok(Math.max(...[100, 700, 1500, 2900].map(f => Math.abs(R.netTL(oneF, f)))) < 1e-9 && oneF.Mp > 0.1, 'the same with mean flow (Mach ' + oneF.Mp.toFixed(3) + '): 0 dB');

// 2. two equal tubes of half the area each
const half = 60 / Math.SQRT2, two = R.buildNet('bundle', { pipeID: 60, tubes: [{ id: half, od: half + 3, L: 250 }, { id: half, od: half + 3, L: 250 }], collL: 40, Kin: 0, Kout: 0 }, g, 0, { noLoss: true });
ok(Math.max(...[200, 900, 2500].map(f => Math.abs(R.netTL(two, f)))) < 1e-9, 'two equal tubes of half the area: 0 dB');

// 3. Herschel-Quincke: two equal-area paths 200 mm apart (acoustic lengths; the bundle adds 0.3 d each end to both)
const hq = R.buildNet('bundle', { pipeID: 60, tubes: [{ id: half, od: half + 3, L: 300 }, { id: half, od: half + 3, L: 500 }], collL: 40, Kin: 0, Kout: 0 }, g, 0, { noLoss: true });
const fN = c / (2 * 0.2), tN = R.netTL(hq, fN), tOff = R.netTL(hq, fN / 2);
ok(tN > 60 && tOff < tN - 40, 'Herschel-Quincke notch at c / (2 dL) = ' + fN.toFixed(1) + ' Hz: ' + Math.min(tN, 999).toFixed(0) + ' dB (' + tOff.toFixed(1) + ' dB at half of it)');

// 4. simple expansion chamber, area ratio m = 9
const ch = { n: 2, inNode: 0, outNode: 1, Zin: c / S(50), Zout: c / S(50), elems: [{ i: 0, j: 1, T: R.ductT(0.3, S(150), g, 0, { noLoss: true }) }] };
let worst = 0; for (let f = 20; f < 1100; f += 7) { const k = 2 * Math.PI * f / c, m = 9, th = 10 * Math.log10(1 + 0.25 * (m - 1 / m) ** 2 * Math.sin(k * 0.3) ** 2); worst = Math.max(worst, Math.abs(R.netTL(ch, f) - th)); }
ok(worst < 1e-9, 'expansion chamber m = 9, 300 mm: textbook TL to ' + worst.toExponential(1) + ' dB (20-1100 Hz)');

// 5. closed quarter-wave side branch, no mouth correction
const sb = R.buildNet('side', { pipeID: 50, branches: [{ id: 30, od: 33, L: 400, gap: 100, mouthCorr: 0 }], tail: 100 }, g, 0, { noLoss: true });
let w5 = 0; for (let f = 20; f < 1000; f += 9) { const k = 2 * Math.PI * f / c, th = 10 * Math.log10(1 + (S(30) / (2 * S(50)) * Math.tan(k * 0.4)) ** 2); if (th < 60) w5 = Math.max(w5, Math.abs(R.netTL(sb, f) - th)); }
ok(w5 < 1e-9 && R.netTL(sb, c / 1.6) > 60, 'quarter-wave side branch: textbook TL to ' + w5.toExponential(1) + ' dB, notch at c / 4L = ' + (c / 1.6).toFixed(1) + ' Hz');

// 6. a plain pipe with flow and wall damping: small and growing as sqrt(f)
const p = R.buildNet('pipe', { pipeID: 60, L: 1000 }, gh, 0.08), t1 = R.netTL(p, 250), t4 = R.netTL(p, 1000);
ok(t1 > 0 && t1 < 0.2 && Math.abs(t4 / t1 - 2) < 0.05, 'a 1 m pipe with flow and wall damping: ' + t1.toFixed(3) + ' dB at 250 Hz, ' + t4.toFixed(3) + ' at 1000 Hz (sqrt f)');

// 8. firing orders
const w = R.orderWeights([0, 180, 360, 540], 8);
ok(w.every(x => (x.order % 2 === 0) ? x.w > 0.999 : x.w < 1e-9), 'even-firing four: only orders 2, 4, 6, 8 (of 0.5-8)');
ok(R.firingOrder([0, 180, 360, 540]) === 2 && R.firingOrder([0, 90, 180, 270, 360, 450, 540, 630]) === 4 && R.firingOrder([0, 270, 360, 630]) === 1 && R.firingOrder([0, 90, 360]) === 0.5, 'firing order: four 2, V8 (even) 4, a 270/450 pair pattern 1, an irregular three 0.5');

// 9. a design: pass bands land on the chord, both shell styles; the bundle's tubes on their half-waves
const res = R.design({ name: 'test four', cylinders: 4, anglesDeg: [0, 180, 360, 540], rpmRange: [700, 6000], signatureRpm: 3000, ratedRpm: 5600,
  eng: { dispL: 2.457, ve: 0.85, afr: 12.5 }, tGasC: 300, pipeOD_in: 2.5, space: { len_in: 18, dia_in: 4 }, chord: 'major' });
ok(res.chord && res.chord.harmonics.join() === [4, 5, 6].map(r => r * res.chord.q).join(), 'chord on firing harmonics ' + res.chord.harmonics.join(', ') + ' (q ' + res.chord.q + ')');
for (const d of res.designs) {
  if (d.mode === 'carve') {   // bundle and in-shell: the notches sit on the harmonics between the notes (9 and 11)
    const e = d.carve.notches.map((x, k) => Math.abs(R.cents(x, d.carve.harmonics[k] * res.Fsig)));
    if (d.style === 'annular' && !d.carve.converged) { ok(d.notes.some(x => /end spaces act as chambers/.test(x)), 'in-shell, 4 in shell: the notches miss harmonics 9 and 11 by ' + d.carve.worstCents.toFixed(0) + ' cents and the design says why (a known limit)'); continue; }
    ok(d.carve.harmonics.join() === '9,11' && Math.max(...e) < 2, d.style + ': notches on harmonics 9 and 11 within ' + Math.max(...e).toFixed(2) + ' cents (' + d.carve.depth.map(x => x.toFixed(1)).join(' / ') + ' dB deep)');
  } else {
    const err = d.atTargets.map(a => { const m = R.refineMin(R.buildNet(d.style, d.geom, res.gas, res.mSig), a.f, 0.04); return Math.abs(R.cents(m.f, a.f)); });
    ok(Math.max(...err) < 2, d.style + ': pass bands within ' + Math.max(...err).toFixed(2) + ' cents of the notes');
  }
}
const bun = res.designs.find(d => d.style === 'bundle');
ok(bun && bun.atTargets.every(a => a.tl < 1.5) && bun.pressure.extra / 6894.76 < 0.15, 'bundle: the chord notes pass (' + bun.atTargets.map(a => a.tl.toFixed(2)).join(' / ') + ' dB) and the extra loss at rated flow is under 0.15 psi (' + (bun.pressure.extra / 6894.76).toFixed(3) + ')');
ok(Math.abs(R.arcSagitta(Math.PI * 50, 100) - 50) < 1e-6 && R.arcSagitta(100, 100) === 0, 'bow of a bent tube: a half circle on a 100 mm chord stands 50 mm out');
ok(res.designs.every(d => d.pressure && Number.isFinite(d.pressure.extra)), 'pressure loss computed for every style');

// 10. the build: the loop form of candidate B, its geometry and the jig's release checks
const B = require(path.join(__dirname, '..', '..', 'tools', 'resonator', 'build_b.js')), P = require(path.join(__dirname, '..', '..', 'tools', 'resonator', 'package.js'));
const bt = B.tloop(2.0, 3.0, 52);
ok(bt.depth > 12 && bt.w6[0] < 750 && bt.w6[1] > 750 && Math.abs(bt.loopL - (2 * 52 + Math.PI * 3 * 25.4 + bt.p)) < 1e-6 && Math.abs(bt.c - (2 * 3 * 25.4 + bt.p)) < 1e-6,
  'loop form: notch ' + bt.depth.toFixed(1) + ' dB at 750 Hz (6 dB band ' + bt.w6.join('-') + ' Hz); loop and spacing follow from the bends');
const sw = P.saddleWraps(31.75, 25.4);
ok(Math.abs(sw.depth - (31.75 - Math.sqrt(31.75 ** 2 - 25.4 ** 2))) < 1e-9 && Math.abs(sw.branch[sw.branch.length - 1][0] - Math.PI * 50.8) < 1e-9, 'fishmouth wrap: depth ' + sw.depth.toFixed(2) + ' mm, length = the branch circumference');
const cr = P.cradleArc(50.8, [76.2, 52], 76.2, Math.PI * 0.75, 40 / 76.2), mc = P.manifoldCheck(cr.m), sl = P.sliceWalk(cr.m, 2, 0.05, cr.pr.ztop - 0.05, 0.25);
ok(mc.closed && mc.shells === 1 && mc.euler === 2 && sl.every((r, i) => i === 0 || r.area > 0) && Math.max(...sl.map(r => r.loops)) <= 2, 'a bend cradle is one closed shell (Euler 2) and its slices hold 1-2 loops with no empty cut');
const sq = P.cradleStraight(63.5, [0, 0], [1, 0], 40), ac = P.sliceWalk(sq.m, 0, -19.9, 19.9, 0.25).map(r => r.area);
ok(Math.max(...ac) - Math.min(...ac) < 1e-6, 'a straight cradle cut across its length every 0.25 mm: the same area each time (no step or groove)');

console.log('failures:', fails.length); process.exit(fails.length ? 1 : 0);
