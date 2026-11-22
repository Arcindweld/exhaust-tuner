// how much burned gas the idle pushes back out of the intake runner's mouth (the fixed-pressure manifold takes it and
// returns fresh air): node tools/sound/irregular/mouthloss.js spec.json [rpm]
const fs = require('fs'); const { html, wsndSpeedRun } = require('./lib.js');
const src = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();')).replace('      st.th+=dth;\n', '      if(opts.hook) opts.hook({st,all,dt,dth,cyls,ins,outs,chambers});\n      st.th+=dth;\n');
const W = new Function(src + '\nreturn wsFactory();')();
const s = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), rpm = +(process.argv[3] || s.idle || 750), e = W.makeEngine(s.e, s.intake, s.exhaust, s.opt);
const o = wsndSpeedRun(W, e, rpm, { dx: 0.02, load: 'none' }, null); let out = 0, burnedOut = 0, inn = 0;
const r = W.runSpeed(e, { rpm, cycles: 2, dx: 0.02, state: o.y.state, pIn: o.pIn, hook: c => { for (const L of c.ins) { const P = L[0], f1 = P.f1[0], f4 = P.f4[0]; if (f1 < 0) { out -= f1 * c.dt; burnedOut -= (f1 - f4) * c.dt; } else inn += f1 * c.dt; } } });
const h = r.history[1], N = e.phases.length, trapped = h.perCyl ? null : null;
console.log(JSON.stringify({ cam: s.e.cam, pIn: Math.round(o.pIn), resid: +h.resid.toFixed(3), ve: +h.ve.toFixed(3), perCycleIn_g: +(1000 * inn / 2).toFixed(3), backOut_g: +(1000 * out / 2).toFixed(3), burnedLost_g: +(1000 * burnedOut / 2).toFixed(3), burnedLostShareOfIn: +(burnedOut / inn).toFixed(3) }));
