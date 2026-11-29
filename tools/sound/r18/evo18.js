// evo18.js (round eighteen, item B0): the cylinder at exhaust opening, on any copy of the page, two ways:
//   (a) the Sound tab's no-load run at the idle speed (wsndSpeedRun, load 'none': the manifold the friction law gives), the
//       cylinders' pressure at EVO from the run's history (pEvo), averaged over the cylinders;
//   (b) the idle's own engine (wsndSeqRun: stoichiometric, idle spark, the burn law with dilution), settled, then two nominal
//       cycles with the cycle record on (e.cyc), cylinder 1's pressure and temperature at EVO (as tools/sound/idle/pulse.js).
//   PAGE=web/index.html SPEC=spec.json [RPM=800] [ONLY=a|b] OUT=results/x.json node tools/sound/r18/evo18.js
// SPEC: {spec: the solver spec, plan: {idle}} as tools/sound/r16/spec16.js writes it. No machine path is written.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const page = process.env.PAGE || 'web/index.html', html = fs.readFileSync(path.isAbsolute(page) ? page : path.join(ROOT, page), 'utf8');
const WS = new Function(html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();')) + '\nreturn wsFactory();')();
const grab = name => { const a = html.indexOf('\nfunction ' + name + '('); if (a < 0) return null; let d = 0, i = html.indexOf('{', a); for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (!d) break; } } return html.slice(a + 1, i + 1); };
for (const n of ['sndTrustOf', 'sndValveAvg', 'sndPortY', 'sndNetPrep', 'sndLinOf']) { const t = grab(n); if (t) globalThis[n] = new Function('return ' + t)(); }
const cst = n => { const i = html.indexOf('\nconst ' + n + '='); return i < 0 ? null : new Function(html.slice(i + 1, html.indexOf('\n', i + 1)) + '\nreturn ' + n + ';')(); };
for (const n of ['SND_NET', 'SND_TRUST']) { const v = cst(n); if (v) globalThis[n] = v; }
const wsndSpeedRun = new Function('return ' + grab('wsndSpeedRun'))(), wsndSeqRun = grab('wsndSeqRun') ? new Function('return ' + grab('wsndSeqRun'))() : null, SND_SEQ = cst('SND_SEQ');
const D = JSON.parse(fs.readFileSync(process.env.SPEC, 'utf8')), s = D.spec, rpm = +(process.env.RPM || (D.plan && D.plan.idle) || 800);
const eng0 = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), N = eng0.phases.length, out = { page: process.env.PAGE_LABEL || 'web/index.html', rpm };
const o = wsndSpeedRun(WS, eng0, rpm, { dx: 0.02, load: 'none' }, null);
const pc = (o.y.perCyl || []).map(c => c.pEvo).filter(v => v > 0);
out.a = { pIn_kPa: +(o.pIn / 1000).toFixed(2), imep_kPa: +(o.y.imep / 1000).toFixed(2), pEvo_kPa: pc.length ? +(pc.reduce((x, y) => x + y, 0) / pc.length / 1000).toFixed(1) : (o.y.pEvo > 0 ? +(o.y.pEvo / 1000).toFixed(1) : null), resid: +(o.y.resid || 0).toFixed(3), ve: +(o.y.ve || 0).toFixed(4), tEx_K: Math.round(o.y.tEx || 0) };
if (process.env.ONLY !== 'a' && wsndSeqRun && SND_SEQ) {
  const e0 = s.e, Vd = Math.PI / 4 * e0.bore * e0.bore * e0.stroke * N, J = 0.255 / 2.5e-3 * Vd;
  const Q = wsndSeqRun(WS, eng0, { state: o.y.state, pIn: o.pIn, ve: o.y.ve, resid: o.y.resid, rpm, n: 0, seed: 777, dx: 0.02, J, M: Object.assign({}, SND_SEQ, { xf: 0 }), idle: { man: 'auto' }, keep: true });
  const eng = Q.eng, e = eng.e, U = Array.from({ length: 8 }, () => [0.5, 0.5, 1, 0.5]);
  e.cyc = eng.phases.map(() => ({ u: U })); e.cycM = { nov: true, th: Q.idle.th, xlim: SND_SEQ.xlim };
  const cloneState = require('../irregular/lib.js').cloneState;
  const r = WS.runSpeed(eng, { rpm, cycles: 4, dx: 0.02, state: cloneState(Q.state), pIn: o.pIn, imK: Q.ctl && Q.ctl.K, cycAt: 0 });
  const z = r.history.map(h => h.perCyl).filter(Boolean).pop() || [];
  const zz = z.filter(q => q.tEvo > 0);
  out.b = { pMan_kPa: +(Q.p0 / 1000).toFixed(2), burn: Q.idle.burn, settled: Q.settled, imep_kPa: +(r.imep / 1000).toFixed(2),
    pEvo_kPa: zz.length ? +(zz.reduce((x, q) => x + q.pEvo, 0) / zz.length / 1000).toFixed(1) : null, tEvo_K: zz.length ? Math.round(zz.reduce((x, q) => x + q.tEvo, 0) / zz.length) : null,
    xb: zz.length ? +(zz.reduce((x, q) => x + (q.seq ? q.seq.xb : 0), 0) / zz.length).toFixed(3) : null, ivcT_K: zz.length && zz[0].seq ? Math.round(zz[0].seq.T) : null };
}
console.log(JSON.stringify(out)); if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
