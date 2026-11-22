// the idle's burned-gas share against valve overlap, run on for 24 cycles past the no-load search at its manifold pressure
// (the search converges the volumetric efficiency, not the runner's gas), with the burned gas the runner's mouth loses
//   node tools/sound/irregular/settle.js spec.json ivo,ivc,evo,evc [...]
const fs = require('fs'); const { html, wsndSpeedRun } = require('./lib.js');
const src = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();')).replace('      st.th+=dth;\n', '      if(opts.hook) opts.hook({st,all,dt,dth,cyls,ins,outs,chambers});\n      st.th+=dth;\n');
const W = new Function(src + '\nreturn wsFactory();')();
const base = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), rpm = base.idle || 750;
for (const c of process.argv.slice(3)) { const [ivo, ivc, evo, evc] = c.split(',').map(Number), s = JSON.parse(JSON.stringify(base)); s.e.cam = { ivo, ivc, evo, evc };
  const e = W.makeEngine(s.e, s.intake, s.exhaust, s.opt), o = wsndSpeedRun(W, e, rpm, { dx: 0.02, load: 'none' }, null); let st = o.y.state; const xs = [], im = [];
  let inn = 0, lost = 0;
  for (let k = 0; k < 6; k++) { const r = W.runSpeed(e, { rpm, cycles: 4, dx: 0.02, state: st, pIn: o.pIn, hook: k === 5 ? (q => { for (const L of q.ins) { const P = L[0], f1 = P.f1[0], f4 = P.f4[0]; if (f1 < 0) lost -= (f1 - f4) * q.dt; else inn += f1 * q.dt; } }) : undefined }); st = r.state; xs.push(+r.resid.toFixed(3)); im.push(+(r.imep / 1e5).toFixed(3)); }
  console.log(JSON.stringify({ cam: s.e.cam, overlap: ivo + evc, pIn: Math.round(o.pIn), residAtSearch: +o.y.resid.toFixed(3), residEvery4: xs, imepEvery4: im, burnedLostShareOfInflow: +(lost / inn).toFixed(3) })); }
