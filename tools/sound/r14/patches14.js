// patches14.js (round fourteen): experiments on a copy of the page's kernel (wsFactory) in a script, never on the page.
// name -> [[text in the kernel, replacement], ...]; each text must occur once.
// taylor: the turbulent pipe's axial dispersion of what the flow carries (Taylor 1954, Proc. R. Soc. A 223, 446: K = 10.1 a u*,
// a the radius, u* = |u| sqrt(f / 2) the friction velocity, f the Fanning factor; here f = 0.005, the kernel's own value, held
// as its own constant so the reference case can turn the kernel's friction off and keep the mixing), applied as a Fickian face
// flux on the entropy wave only: the potential temperature theta = T (p0 / p)^((gamma - 1) / gamma) (zero for a sound wave) and
// the fresh fraction x, added to the HLLC flux of each pipe's interior faces (energy: -K rho cp (dT / dx - ((gamma - 1) / gamma)
// (T / p) dp / dx), the entropy gradient T ds / cp = dT - ((gamma - 1) / gamma) (T / p) dp written between two neighbouring cells
// (round thirteen's copy took the potential temperature with four powers a face; the same to first order in the cells' pressure
// difference, and at constant pressure exactly -K rho cp dT / dx); fresh mass: -K rho dx / dx). K dt / dx^2 held at 0.45 at most
// (explicit stability; the count of capped face steps is kept). Ends and junctions: none (one cell each).
// Options on globalThis.__TAYLOR: k (a multiple of Taylor's K, default 1), K0 (a constant K in m^2/s instead, for the
// reference case), caps (the count of capped face steps, returned).
const TAYLOR = ['P.dtS=dt;   // (2026-11-23, opt.endRad) the step, for a radiating open end\'s filter',
  'P.dtS=dt; if(globalThis.__TAYLOR){ const TT=globalThis.__TAYLOR, kT=10.1*0.5*Math.sqrt(0.005/2)*(TT.k==null?1:TT.k), K0=TT.K0; let cap=0, pb_pa=0; for(let j=1;j<n;j++){ const a=j-1, b=j; let K=K0!=null?K0:kT*0.5*(D[a]+D[b])*0.5*(Math.abs(u[a])+Math.abs(u[b])); const lam=K*dt/(dx*dx); if(lam>0.45){ K=0.45*dx*dx/dt; cap++; } if(!(K>0)) continue; const Ta=p[a]/(Rm[a]*r[a]), Tb=p[b]/(Rm[b]*r[b]), gf=0.5*(g[a]+g[b]), Tf=0.5*(Ta+Tb), pf=0.5*(p[a]+p[b]), rf=0.5*(r[a]+r[b]), cpf=0.5*(cp[a]+cp[b]), af=Af[j]; f3[j]-=K*rf*cpf*((Tb-Ta)-(gf-1)/gf*Tf*(pb_pa=p[b]-p[a])/pf)/dx*af; f4[j]-=K*rf*(x[b]-x[a])/dx*af; } if(cap) TT.caps=(TT.caps||0)+cap; }'];
module.exports = { taylor: [TAYLOR] };
// smooth (item 3): the valve law's two corners smoothed, in a copy of the kernel only. (1) The orifice's sqrt(dp) corner: below
// a pressure difference of EPS = 0.3 % of the upstream pressure (s = 1 - pd / p0 < EPS) psi(s) is the quadratic A s + B s^2
// matching psi's value and slope at s = EPS (C1), so the flow rises linearly from zero instead of with an infinite slope.
// (2) The switch of the upstream side: valveFlow takes the pipe's stagnation state upstream when p0 > the cylinder's p, else the
// cylinder's into the pipe cell's static p, so at the switch the flow jumps by the reverse law's flow at p0 / p whenever the
// pipe cell moves. Here, over z = (p0 - p_cyl) / max(p0, p_cyl) in (-EPS, EPS), the two laws are blended with a smoothstep
// weight w = 3 t^2 - 2 t^3 (t = (z + EPS) / (2 EPS)): m = w m_forward - (1 - w) m_reverse; the enthalpy, composition and jet speed
// carried are the side the net flow comes from (so the energy flux m h passes zero with m). __SMOOTH.eps overrides EPS.
module.exports.smooth = [
  ['  const psi=pr<=prc?(cg?PSIC:Math.sqrt(gm)*Math.pow(2/(gm+1),(gm+1)/(2*(gm-1)))):Math.sqrt(2*gm/(gm-1)*(Math.pow(pr,2/gm)-Math.pow(pr,(gm+1)/gm)));',
   '  const EPS=(globalThis.__SMOOTH&&globalThis.__SMOOTH.eps)||0.003, kk=2*gm/(gm-1), Fp=q=>kk*(Math.pow(q,2/gm)-Math.pow(q,(gm+1)/gm));\n  let psi=pr<=prc?(cg?PSIC:Math.sqrt(gm)*Math.pow(2/(gm+1),(gm+1)/(2*(gm-1)))):Math.sqrt(Fp(pr));\n  if(1-pr<EPS){ const q=1-EPS, ps=Math.sqrt(Fp(q)), dF=kk*(2/gm*Math.pow(q,2/gm-1)-(gm+1)/gm*Math.pow(q,1/gm)), dps=-dF/(2*ps), B=(dps*EPS-ps)/(EPS*EPS), A=ps/EPS-B*EPS, s=1-pr; psi=A*s+B*s*s; }'],
  ['  if(p0>cyl.p) return {m:orifice(CdA,p0,T0,cyl.p,gm,P.Rm[i]),h:G?gasH(G,T,P.x[i])+0.5*u*u:CP*T0,x:P.x[i],uj:0};\n  return {m:-orifice(CdA,cyl.p,cyl.T,p,cyl.g,cyl.R),h:G?gasH(G,cyl.T,cyl.x):CP*cyl.T,x:cyl.x,uj:jetSpeed(cyl.p,cyl.T,p,cyl.g,cyl.cp)};',
   '  const EPS=(globalThis.__SMOOTH&&globalThis.__SMOOTH.eps)||0.003, z=(p0-cyl.p)/Math.max(p0,cyl.p);\n  if(Math.abs(z)<EPS){ const t=(z+EPS)/(2*EPS), w=t*t*(3-2*t), mf=p0>cyl.p?orifice(CdA,p0,T0,cyl.p,gm,P.Rm[i]):0, mr=cyl.p>p?orifice(CdA,cyl.p,cyl.T,p,cyl.g,cyl.R):0, m=w*mf-(1-w)*mr;\n    if(globalThis.__SMOOTH) globalThis.__SMOOTH.n=(globalThis.__SMOOTH.n||0)+1;\n    return m>=0?{m,h:G?gasH(G,T,P.x[i])+0.5*u*u:CP*T0,x:P.x[i],uj:0}:{m,h:G?gasH(G,cyl.T,cyl.x):CP*cyl.T,x:cyl.x,uj:jetSpeed(cyl.p,cyl.T,p,cyl.g,cyl.cp)}; }\n  if(p0>cyl.p) return {m:orifice(CdA,p0,T0,cyl.p,gm,P.Rm[i]),h:G?gasH(G,T,P.x[i])+0.5*u*u:CP*T0,x:P.x[i],uj:0};\n  return {m:-orifice(CdA,cyl.p,cyl.T,p,cyl.g,cyl.R),h:G?gasH(G,cyl.T,cyl.x):CP*cyl.T,x:cyl.x,uj:jetSpeed(cyl.p,cyl.T,p,cyl.g,cyl.cp)};']];
// nodechoke (item 6a): the collector node (junctionN) solves one pressure for every end, each end's state isentropic on its own
// arriving wave. An end flowing INTO the node was given that state whatever the node's pressure, so at a node pressure under the
// end's sonic pressure the end's face went supersonic on its characteristic (traced on the 660 twin's open 2-into-1 at 8,500 to
// 9,250 RPM: thousands of steps a run, none at 9,500 where it settles). Real flow chokes there: the end's face takes the sonic
// state on its own wave (u = c = |J| / (1 + 2 / (gamma - 1))), passing its sonic flux, its face at its own sonic pressure.
module.exports.nodechoke = [
  ['  const inflow=(E,ps)=>{ const s=ps/E.p, c=E.c*Math.pow(s,E.ex), r=E.r*Math.pow(s,E.ig), u=E.side>0?E.J-E.k2*c:E.J+E.k2*c; E.cs=c; E.us=u; E.rs=r; return E.side*r*u*E.A; };\n  const h0of=E=>G?gasH(G,ps/(E.rs*E.R),E.x)+0.5*E.us*E.us:E.cs*E.cs/G1+0.5*E.us*E.us;',
   '  const inflow=(E,ps)=>{ const s=ps/E.p; let c=E.c*Math.pow(s,E.ex), r=E.r*Math.pow(s,E.ig), u=E.side>0?E.J-E.k2*c:E.J+E.k2*c; E.pf=ps;\n    if(E.side*u>c){ c=Math.abs(E.J)/(1+E.k2); u=E.side*c; r=E.r*Math.pow(c/E.c,E.k2); E.pf=E.p*Math.pow(c/E.c,1/E.ex); }\n    E.cs=c; E.us=u; E.rs=r; return E.side*r*u*E.A; };\n  const h0of=E=>G?gasH(G,E.pf/(E.rs*E.R),E.x)+0.5*E.us*E.us:E.cs*E.cs/G1+0.5*E.us*E.us;'],
  ['    P.f1[j]=f; P.f2[j]=f*E.us+ps*E.A; P.f3[j]=f*h0; P.f4[j]=f*xx;\n  }\n}\n/* (2026-11-24, sound round seven',
   '    P.f1[j]=f; P.f2[j]=f*E.us+E.pf*E.A; P.f3[j]=f*h0; P.f4[j]=f*xx;\n  }\n}\n/* (2026-11-24, sound round seven']];
