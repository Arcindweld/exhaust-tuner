// evo17b.js (round seventeen): the exhaust valve's opening at a spec's no-load idle as the Sound tab runs it (wsndSpeedRun, load 'none':
// the manifold pressure found for the idle's friction), from the run's averaged valve record (sndValveAvg, 4,096 points a cycle):
// cylinder p and T at the first open point and 1, 5, 10 degrees after, the port's p, the effective area, the mass in the first 20 degrees.
//   SPEC=spec.json [RPM=..] [OLDVALVE=page_before_round16.html] OUT=results/x.json node tools/sound/r17/evo17b.js
const fs = require('fs'); const { kernel, pageFn } = require('./k17.js');
const fnText = (h, name) => { const i = h.indexOf('\nfunction ' + name + '('); let d = 0, j = h.indexOf('{', i); for (; j < h.length; j++) { if (h[j] === '{') d++; else if (h[j] === '}' && !--d) break; } return h.slice(i + 1, j + 1); };
const html = fs.readFileSync('web/index.html', 'utf8'), repl = process.env.OLDVALVE ? [[fnText(html, 'valveFlow'), fnText(fs.readFileSync(process.env.OLDVALVE, 'utf8'), 'valveFlow')]] : [];
const WS = kernel('web/index.html', repl), F = pageFn('web/index.html', ['wsndSpeedRun', 'sndTrustOf', 'sndValveAvg', 'sndPortY']); globalThis.sndTrustOf = F.sndTrustOf; globalThis.sndValveAvg = F.sndValveAvg; globalThis.sndPortY = F.sndPortY;
const D = JSON.parse(fs.readFileSync(process.env.SPEC, 'utf8')), s = D.spec, rpm = +(process.env.RPM || D.plan.idle), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt);
const o = F.wsndSpeedRun(WS, eng, rpm, { dx: 0.02, load: 'none' }, null), V = o.y.rec.vavg, NF = V.NF, res = [];
V.v.forEach((v, k) => { let i0 = -1; for (let i = 0; i < NF; i++) if (v.A[i] > 0 && !(v.A[(i - 1 + NF) % NF] > 0)) { i0 = i; break; } if (i0 < 0) return;
  const at = d => { const j = (i0 + Math.round(d * NF / 720)) % NF; return { deg: d, p_kPa: +(v.p[j] / 1000).toFixed(1), T_K: Math.round(v.T[j]), port_kPa: +(v.pp[j] / 1000).toFixed(1), ratio: +(v.p[j] / v.pp[j]).toFixed(3), area_mm2: +(v.A[j] * 1e6).toFixed(2), mdot_gs: +(v.m[j] * 1000).toFixed(2) }; };
  let m = 0; for (let d = 0; d < 20 * NF / 720; d++) m += v.m[(i0 + d) % NF] * (120 / rpm / NF); res.push({ cyl: k, points: [0, 1, 5, 10].map(at), mass_first20deg_mg: +(m * 1e6).toFixed(2) }); });
const out = { page: 'web/index.html', valve: process.env.OLDVALVE ? 'round fifteen (before round sixteen)' : 'now', rpm, pIn_kPa: +(o.pIn / 1000).toFixed(1), imep_kPa: +(o.y.imep / 1000).toFixed(1), evo: s.e.cam, cylinders: res };
console.log(JSON.stringify({ rpm, pIn: out.pIn_kPa, imep: out.imep_kPa, cam: s.e.cam, cyl0: res[0] })); if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
