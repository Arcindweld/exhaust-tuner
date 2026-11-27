// Loads the page's 1-D wave model (wsFactory in web/index.html) into Node, the way web/tests/wave_wasm.js does, with
// optional, read-only instrumentation for the validation scripts in this folder:
//   load({fanning})          the model; fanning overrides the constant Fanning friction factor (0 = no friction and
//                            no wall heat transfer, which the model ties to friction by Reynolds' analogy)
//   load({gamma})            the constant gas's ratio of specific heats (default 1.35; it matters only with spec.e.gas
//                            'const', since 2026-11-12 the model's default gas has its own gamma(T, x)), for the gamma experiments
//   load({hook: true})       runSpeed calls opts.hook(ctx) after every time step with the step's state (pipes, cylinders,
//                            the step's dt and the cylinder's heat release, wall heat (with Woschni's coefficient, area and velocity) and p dV), for the conservation
//                            and trace scripts. The replacements only expose values; they do not change any arithmetic.
// The page itself is never modified. PAGE=path picks another copy of the page.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const PAGE = process.env.PAGE || path.join(ROOT, 'web', 'index.html');

function source() {
  const html = fs.readFileSync(PAGE, 'utf8');
  const a = html.indexOf('function wsFactory(){'), z = html.indexOf('\nconst WS=wsFactory();');
  if (a < 0 || z < 0) throw new Error('wsFactory not found in ' + PAGE);
  return html.slice(a, z);
}
function swap(src, from, to) {
  const n = src.split(from).length - 1;
  if (n !== 1) throw new Error('instrumentation: expected one "' + from.slice(0, 60) + '", found ' + n);
  return src.replace(from, to);
}
function build(o) {
  o = o || {};
  let src = source();
  if (o.gamma != null) src = swap(src, 'const GAM=1.35,', 'const GAM=' + Number(o.gamma) + ',');
  if (o.fanning != null) src = swap(src, 'const FANNING=0.005;', 'const FANNING=' + Number(o.fanning) + ';');
  if (o.hook) {
    // (round sixteen) the cylinder's energy line since round fourteen's piston work (Ub, the step's mean pressure) or the one before
    const EL = src.indexOf('const Ub=(G?cy.m*gasE(G,cy.T,cy.x):cy.m*CV*cy.T)+') >= 0 ? 'const Ub=(G?cy.m*gasE(G,cy.T,cy.x):cy.m*CV*cy.T)+' : 'const U=(G?cy.m*gasE(G,cy.T,cy.x):cy.m*CV*cy.T)-cy.p*dV+';
    src = swap(src, EL, 'cy._dV=dV; cy._pdV=cy.p*dV; cy._qw=qw; cy._Q=cy.burnQ*dxb; cy._mI=mI; cy._mE=mE; cy._mIp=vIn[k].m*dt; cy._xIp=vIn[k].x; cy._hI=vIn[k].h; cy._hE=vEx[k].h; cy._fuel=(vInC[k].fuel||0)*dt; cy._hIC=vInC[k].h; cy._xIC=vInC[k].x; cy._xE=vEx[k].x; cy._p0=cy.p; cy._rev=(vInC[k]!==vIn[k]&&vInC[k].m<0)?(vIn[k].m*vIn[k].h-vInC[k].m*vInC[k].h)*dt:0;\n        ' + EL);
    // the wall heat each pipe cell actually took this step (J; + into the gas), accumulated in P._qc (read-only: the same
    // expression the step adds, evaluated again). Both the page before the exhaust-port law (2026-11-13, part 7) and after.
    src = swap(src, 'function stepPipe(P,dt){', 'function stepPipe(P,dt){ if(!P._qc) P._qc=new Float64Array(P.n);');
    const oldQ = '    q3[i]+=-k*(f3[i+1]-f3[i])+dt*fr*cp[i]*(P.Tw-Ti);\n';
    const newQ = '    q3[i]+=-k*(f3[i+1]-f3[i])+(i<np?dt*P.hp*Math.PI*D[i]*(P.Twp-Ti):dt*fr*cp[i]*(P.Tw-Ti));\n';
    const newQ8 = '    q3[i]+=-k*(f3[i+1]-f3[i])+(i>=npa&&i<np?dt*P.hp*Math.PI*D[i]*(P.Twp-Ti):dt*fr*cp[i]*(P.Tw-Ti));\n';   // part 8: intake ports too
    if (src.indexOf(newQ8) >= 0) src = swap(src, newQ8, newQ8 + '    P._qc[i]+=(i>=npa&&i<np?dt*P.hp*Math.PI*D[i]*(P.Twp-Ti):dt*fr*cp[i]*(P.Tw-Ti))*dx;\n');
    else if (src.indexOf(newQ) >= 0) src = swap(src, newQ, newQ + '    P._qc[i]+=(i<np?dt*P.hp*Math.PI*D[i]*(P.Twp-Ti):dt*fr*cp[i]*(P.Tw-Ti))*dx;\n');
    else src = swap(src, oldQ, oldQ + '    P._qc[i]+=dt*fr*cp[i]*(P.Tw-Ti)*dx;\n');
    src = swap(src, 'qw=hc*Aw*(cy.T-(e.Twall||450))*dt;', 'qw=hc*Aw*(cy.T-(e.Twall||450))*dt; cy._hc=hc; cy._Aw=Aw; cy._wv=wv;');
    src = swap(src, '      st.th+=dth;\n', '      if(opts.hook) opts.hook({st,all,dt,dth,cyls,ins,prims,chambers,outs,eng,th:st.th,TB,PL});\n      st.th+=dth;\n');
  }
  // WS_PATCHES=<file.json> ([[from, to], ...], each 'from' found exactly once): experiment-only source changes (part 8's
  // one-change experiments on physics the page does not have, e.g. results/patch_premix.json); the page is never modified
  if (process.env.WS_PATCHES) for (const [from, to] of JSON.parse(fs.readFileSync(process.env.WS_PATCHES, 'utf8'))) src = swap(src, from, to);
  return src;
}
function load(o) { return new Function(build(o) + '\nreturn wsFactory();')(); }
// build(o): the same source as text, for running the scripts' model inside a browser (web/tests/specparity_lib.js: Node's
// Math.pow, exp, sin, cos ... are not Chromium's, so a bit-for-bit comparison with the page has to run in the page)
module.exports = { load, build, ROOT, PAGE };
