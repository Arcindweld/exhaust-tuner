// twin15.js (round fifteen, item 2): tools/sound/r14/twin14.js on this round's page (the choked collector node, junctionNChoke), its
// hooks for the node changed to count: the branch entered (nTrig), solved (nChoke), no bracket (nFail), and any end left faster than
// its sound speed after the node's solve (nSuper, 1e-9 slack). Results to stdout as before.
// twin14.js (round fourteen, item 6a): the 660 twin's open 2-into-1 at full throttle (round eleven's 'spec', the 4-Stroke tab's
// header and collector, tools/sound/r11/results/twin_spec_r11.json) did not settle at 8,500 to 9,250 RPM (round thirteen: IMEP
// spread 17 to 19 % over 10 cycles). Traced as round thirteen traced the line's breakdown (trace13.js): counters in a copy of
// the kernel only, which change no arithmetic: stepPipe's predictor fallback (a face's predicted state not positive), prim's
// pressure floor (1 Pa) and the density floor, the step junction's one-pressure fallback and its choked-contraction branch, the
// collector node (junctionN): Newton not converged (the bisection taken) and an end left supersonic by the node's pressure.
// Each speed from cold through wsndSpeedRun, then CYC more cycles on 20 mm cells (and DX), the IMEP of each, the counters
// over those cycles. A two-state alternation with every counter at zero is the model's own two-cycle limit cycle, not a fallback.
//   [PATCH=nodechoke] [RPMS=8500,9000,9250,9500] [DX=0.02] [CYC=24] node tools/sound/r14/twin14.js > tools/sound/r14/results/twin14_<...>.json
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
let src = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
const P = (a, b, after) => { const k = after ? src.indexOf(after) : 0; if (k < 0) throw new Error('anchor not found'); const head = src.slice(0, k), tail = src.slice(k), at = tail.indexOf(a);
  if (at < 0 || (!after && src.split(a).length !== 2)) throw new Error('hook text not found once: ' + a.slice(0, 60)); src = head + tail.slice(0, at) + b + tail.slice(at + a.length); };   // after: the first occurrence after that text (the collector node's own lines)
P('    if(!(ra>0&&pa>0)){ ra=r[a]; ua=u[a]; pa=p[a]; xa=x[a]; }\n    if(!(rb>0&&pb>0)){ rb=r[b]; ub=u[b]; pb=p[b]; xb=x[b]; }',
  '    if(!(ra>0&&pa>0)){ ra=r[a]; ua=u[a]; pa=p[a]; xa=x[a]; globalThis.__C.pred++; }\n    if(!(rb>0&&pb>0)){ rb=r[b]; ub=u[b]; pb=p[b]; xb=x[b]; globalThis.__C.pred++; }');
P('r[i]=rr; u[i]=uu; p[i]=Math.max(1,G1*(E-0.5*rr*uu*uu));', 'r[i]=rr; u[i]=uu; p[i]=Math.max(1,G1*(E-0.5*rr*uu*uu)); if(p[i]===1) globalThis.__C.pfloor++;');
P('    if(q1[i]<1e-6*A[i]) q1[i]=1e-6*A[i];', '    if(q1[i]<1e-6*A[i]){ q1[i]=1e-6*A[i]; globalThis.__C.rfloor++; }');
P('    p1=ps; p2=ps; s1(p1); s2(p2);\n', '    p1=ps; p2=ps; s1(p1); s2(p2); globalThis.__C.jfall++;\n');
P('  if(!ok){ let lo=Math.min(...ends.map(E=>E.p))*0.2', '  if(!ok) globalThis.__C.nBisect++;\n  if(!ok){ let lo=Math.min(...ends.map(E=>E.p))*0.2', 'function junctionN(J){');
P('  if(ends.some(E=>Math.abs(E.us)>E.cs)){ if(junctionNChoke(J,G)) return; g(ps); }', '  if(ends.some(E=>Math.abs(E.us)>E.cs)){ globalThis.__C.nTrig++; if(junctionNChoke(J,G)) return; globalThis.__C.nFail++; g(ps); }\n  for(const E of ends) if(Math.abs(E.us)>E.cs*(1+1e-9)){ globalThis.__C.nSuper++; break; }');
P('  const ps=0.5*(lo+hi); g(ps); J.p=ps; J.nChoke=(J.nChoke||0)+1;', '  const ps=0.5*(lo+hi); g(ps); J.p=ps; J.nChoke=(J.nChoke||0)+1; globalThis.__C.nChoke++; for(const E of ends) if(Math.abs(E.us)>E.cs*(1+1e-9)){ globalThis.__C.nSuper++; break; }');
if (process.env.PATCH) for (const nm of process.env.PATCH.split(',')) for (const [a, b] of require('../r14/patches14.js')[nm]) P(a, b);   // PATCH=nodechoke: the change tested on this copy
const WS = new Function(src + '\nreturn wsFactory();')();
const grab = name => { const a = html.indexOf('function ' + name + '('); let d = 0, i = html.indexOf('{', a); for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (!d) break; } } return html.slice(a, i + 1); };
const wsndSpeedRun = new Function('return ' + grab('wsndSpeedRun'))();
const T = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'sound', 'r11', 'results', 'twin_spec_r11.json'), 'utf8')), Vd = T.q.cc * 1e-6, dx = +(process.env.DX || 0.02), CYC = +(process.env.CYC || 24);
const RPMS = (process.env.RPMS || '8500,9000,9250,9500').split(',').map(Number), out = { spec: 'the 660 twin, open 2-into-1 (round eleven)', dx, rows: [] };
const zero = () => ({ pred: 0, pfloor: 0, rfloor: 0, jfall: 0, nBisect: 0, nTrig: 0, nChoke: 0, nFail: 0, nSuper: 0 });
for (const rpm of RPMS) { const s = JSON.parse(JSON.stringify(T[process.env.SPEC || 'spec'])), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); globalThis.__C = zero();
  const t0 = Date.now(), o = wsndSpeedRun(WS, eng, rpm, { dx, load: 'wot' }, null), y = o.y, c0 = globalThis.__C; globalThis.__C = zero();
  const z = y.broken ? null : WS.runSpeed(eng, { rpm, cycles: CYC, dx, state: y.state }), im = z ? z.history.map(h => h.imep / 1e5) : [];
  const last = im.slice(-10), mu = last.reduce((a, v) => a + v, 0) / (last.length || 1), odd = last.filter((v, i) => i % 2), even = last.filter((v, i) => !(i % 2)), m = a => a.reduce((s, v) => s + v, 0) / (a.length || 1);
  const row = { rpm, finite: !y.broken, imep_bar: im.map(v => +v.toFixed(3)), spread10_pct: last.length ? +(100 * (Math.max(...last) - Math.min(...last)) / mu).toFixed(2) : null,
    alternation: last.length ? { even: +m(even).toFixed(3), odd: +m(odd).toFixed(3), spreadWithinEven_pct: +(100 * (Math.max(...even) - Math.min(...even)) / mu).toFixed(3), spreadWithinOdd_pct: +(100 * (Math.max(...odd) - Math.min(...odd)) / mu).toFixed(3) } : null,
    countersWarmup: c0, countersLastCycles: globalThis.__C, s: (Date.now() - t0) / 1000 };
  out.rows.push(row); console.error(JSON.stringify({ rpm, spread: row.spread10_pct, alt: row.alternation, c: row.countersLastCycles })); }
console.log(JSON.stringify(out, null, 1));
