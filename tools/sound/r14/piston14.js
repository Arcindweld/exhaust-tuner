// piston14.js (round fourteen, item 4a): the piston's work in a closed cylinder. The page's makeEngine (its vol and dvol) on the
// default V8's engine (tools/sound/r13/results/specs13.json 'dflt'), and the cylinder's energy step written as runSpeed writes it
// for a closed cylinder with no heat, no flow and no burn (web/index.html runSpeed: p = m R T / vol(tk) at the step's start;
// dV = dvol(tk) dtheta; U = m e(T) - p dV; T from U at the new step; work += p dV; the Rust twin, rust/et_wave/src/lib.rs, the
// same lines). Compressed from bottom centre (180 deg) to top centre (360) in N steps and expanded back to 540 in N steps; an
// adiabatic closed cycle must return its internal energy and give zero net work. Reported: the energy error per cycle against
// the start's internal energy and against the compression work, and the net work's error, for both gases (the kernel's constant
// gas, gamma 1.35; the engine's gas G, air-fuel mixture, cp(T)), and beside it the same with the work taken as the trapezoid of
// the start and end pressures with the exact volume change (V(tk + dtheta) - V(tk)), iterated to convergence (the brief's fix).
//   node tools/sound/r14/piston14.js > tools/sound/r14/results/piston14.json
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
const WS = new Function(html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();')) + '\nreturn wsFactory();')();
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'sound', 'r13', 'results', 'specs13.json'), 'utf8')).specs.dflt.spec;
const eng = WS.makeEngine(S.e, S.intake, S.exhaust, S.opt), G = eng.gas, RG = WS.RG, CV = WS.CV, rad = d => d * Math.PI / 180;
const gasE = (T, x) => WS.gas.at(G, T, x).e, gasR = x => WS.gas.at(G, 300, x).R, gasT = (e, x, T) => WS.gas.T(G, e, x, T, false);
const out = { engine: { bore_mm: +(S.e.bore * 1000).toFixed(1), stroke_mm: +(S.e.stroke * 1000).toFixed(1), cr: S.e.cr, Vd_L: +(eng.Vd * 1000).toFixed(4) }, rows: [] };
for (const gas of ['const', 'engine']) for (const N of [180, 720, 1800, 3600]) for (const how of ['kernel', 'trapezoid']) {
  const dth = 180 / N, x = 1; let T = 330, V0 = eng.vol(180), p0 = 101325, R = gas === 'const' ? RG : gasR(x), m = p0 * V0 / (R * T);
  const U0 = gas === 'const' ? m * CV * T : m * gasE(T, x); let U = U0, work = 0, wComp = 0;
  for (let s = 0; s < 2 * N; s++) { const tk = 180 + s * dth, V = eng.vol(tk), p = m * R * T / V;
    if (how === 'kernel') { const dV = eng.dvol(tk) * rad(dth); U = U - p * dV; work += p * dV; if (s < N) wComp -= p * dV; T = gas === 'const' ? U / (m * CV) : gasT(U / m, x, T); }
    else { const V1 = eng.vol(tk + dth), dV = V1 - V; let T1 = T, U1 = U; for (let it = 0; it < 50; it++) { const p1 = m * R * T1 / V1; const Un = U - 0.5 * (p + p1) * dV; const Tn = gas === 'const' ? Un / (m * CV) : gasT(Un / m, x, T1); const done = Math.abs(Tn - T1) < 1e-13 * T1; T1 = Tn; U1 = Un; if (done) break; }
      const p1 = m * R * T1 / V1; work += 0.5 * (p + p1) * dV; if (s < N) wComp -= 0.5 * (p + p1) * dV; U = U1; T = T1; } }
  out.rows.push({ gas, how, stepsEachStroke: N, dtheta_deg: +dth.toFixed(4), energyErrPerCycle_ofU: +((U - U0) / U0).toExponential(3), energyErr_ofCompressionWork: +((U - U0) / wComp).toExponential(3), netWork_J: +work.toExponential(3), compressionWork_J: +wComp.toFixed(3), endT_K: +T.toFixed(4) });
  console.error(JSON.stringify(out.rows[out.rows.length - 1])); }
console.log(JSON.stringify(out, null, 1));
