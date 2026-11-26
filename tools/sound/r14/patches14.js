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
