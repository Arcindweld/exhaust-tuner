// patches13.js (round thirteen): experiments on a copy of the page's kernel (wsFactory) in a script, never on the page:
// name -> [[text in the kernel, replacement], ...]; each text must occur once. Used by iso13.js (PATCH=<name>).
// taylor: the turbulent pipe's axial dispersion of what the flow carries (Taylor 1954, Proc. R. Soc. A 223, 446: K = 10.1 a u*,
// a the radius, u* = |u| sqrt(f / 2) the friction velocity on the kernel's Fanning f) on the entropy wave only: the potential
// temperature theta = T (p0 / p)^((gamma - 1) / gamma) (zero for a sound wave) and the fresh fraction x, by an explicit face flux
// added to the HLLC flux of the pipe's interior faces; K dt / dx^2 held at 0.45 at most (explicit stability). Ends and junctions:
// none (one cell). An experiment in a copy of the kernel only.
const TAYLOR = ['P.dtS=dt;   // (2026-11-23, opt.endRad) the step, for a radiating open end\'s filter',
  'P.dtS=dt; if(globalThis.__TAYLOR){ const kT=10.1*0.5*Math.sqrt(FANNING/2)*(globalThis.__TAYLOR.k||1), PR=101325; let cap=0; for(let j=1;j<n;j++){ const a=j-1, b=j, ua=Math.abs(u[a]), ub=Math.abs(u[b]), Df=0.5*(D[a]+D[b]); let K=kT*Df*0.5*(ua+ub); const lam=K*dt/(dx*dx); if(lam>0.45){ K=0.45*dx*dx/dt; cap++; } if(!(K>0)) continue; const ga=g[a], gb=g[b], Ta=p[a]/(Rm[a]*r[a]), Tb=p[b]/(Rm[b]*r[b]), tha=Ta*Math.pow(PR/p[a],(ga-1)/ga), thb=Tb*Math.pow(PR/p[b],(gb-1)/gb), rf=0.5*(r[a]+r[b]), cpf=0.5*(cp[a]+cp[b]), pf=0.5*(p[a]+p[b]), gf=0.5*(ga+gb), af=Af[j]; f3[j]-=K*rf*cpf*Math.pow(pf/PR,(gf-1)/gf)*(thb-tha)/dx*af; f4[j]-=K*rf*(x[b]-x[a])/dx*af; } if(cap) globalThis.__TAYLOR.caps=(globalThis.__TAYLOR.caps||0)+cap; }   // (experiment: Taylor dispersion)'];
// uface: the open end's face speed kept on the pipe (P.ufc) and recorded beside the end cell's (rec.outs[j].uf), for the source test
const UFACE = [['    P.f1[j]=m; P.f2[j]=m*g.u+g.p*af; P.f3[j]=m*h0; P.f4[j]=m*g.x;\n  };\n}\n// the pressure on an end face', '    P.f1[j]=m; P.f2[j]=m*g.u+g.p*af; P.f3[j]=m*h0; P.f4[j]=m*g.x; P.ufc=g.u;\n  };\n}\n// the pressure on an end face'],
  ['R.mdot.push(md); R.u.push(P.u[i]);', 'R.mdot.push(md); R.u.push(P.u[i]); (R.uf=R.uf||[]).push(P.ufc);']];
module.exports = {
  uface: UFACE,
  taylor: [TAYLOR],
  // the slope limiters joined by an unlimited central slope (a + b) / 2 (Fromm's scheme in MUSCL-Hancock form: second order,
  // not TVD), only to see how much of the entropy wave's loss is the limiter clipping smooth extrema
  central: [['const LIMITERS={minmod,vanleer:vanLeer,mc:mcLim};', 'const LIMITERS={minmod,vanleer:vanLeer,mc:mcLim,central:(a,b)=>0.5*(a+b)};']],
  // every pipe's cells no smaller than the grid: a short piece gets fewer cells (at least 2) instead of six smaller ones
  min2: [['const P=makePipe({L:rn.L,dx:Math.min(dx,rn.L/6),area,', 'const P=makePipe({L:rn.L,dx:Math.min(dx,rn.L/2),area,'],
    ['const n=Math.max(6,Math.round(spec.L/spec.dx)), dx=spec.L/n;', 'const n=Math.max(2,Math.round(spec.L/spec.dx)), dx=spec.L/n;']],
};
// choke: the step junction's fallback (one static pressure on both sides, used when the characteristic solve fails or an end
// would be sonic) passes whatever mass the pressures give, even into a contraction that cannot take it: on the 660 twin's line
// (a 66.6 mm (2.62 in) megaphone end into the converter's 47.5 mm (1.87 in) cone) the small side then received more than its
// sonic flux and the cone's flow ran away (round thirteen, trace13.js). Here, when the flow goes into the smaller pipe and that
// side's state is at or above its sound speed, the joint is solved as a choked contraction instead: the upstream end state on
// its own arriving wave (isentropic, as the junction's other laws), the throat sonic at the upstream stagnation state
// (isentropic contraction, the junction's own law into a smaller pipe), the same mass flow on both sides (bisection on the
// upstream pressure); the small side's face takes the sonic state. If no such state brackets, the old fallback stands.
module.exports.choke = [['    p1=ps; p2=ps; s1(p1); s2(p2);\n  }\n  a.jp=p1; a.jq=p2;',
`    p1=ps; p2=ps; s1(p1); s2(p2);
    const upF=A1*r1*u1>=0;
    if(upF?(A2<A1&&Math.abs(u2)>=c2):(A1<A2&&Math.abs(u1)>=c1)){
      const sU=upF?s1:s2, AU=upF?A1:A2, AD=upF?A2:A1, gU=upF?gL:gR, pc=upF?pL:pR, dir=upF?1:-1;
      const st=pU=>{ sU(pU); const cU=upF?c1:c2, rU=upF?r1:r2, uU=upF?u1:u2, c0=Math.sqrt(cU*cU+0.5*(gU-1)*uU*uU), cs=c0*Math.sqrt(2/(gU+1)), rs=rU*Math.pow(cs/cU,2/(gU-1)); return {cU,rU,uU,cs,rs,F:AU*rU*uU*dir-AD*rs*cs}; };
      // the low end of the bracket: the upstream end sonic on its own arriving wave (u = c there: c = J / (1 + 2 / (gamma - 1))), where its
      // mass flux is greatest and exceeds the throat's (the larger area); above it the end state is subsonic
      const JU=upF?JL:-JR, cUc=upF?cL:cR, exU=upF?ex:exR, cSon=JU/(1+2/(gU-1)), pSon=cSon>0?pc*Math.pow(cSon/cUc,1/exU):0;
      let lo=pSon*(1+1e-9), hi=3*pc; const Fl=pSon>0?st(lo).F:-1, Fh=st(hi).F;
      if(Fl>0&&Fh<0){ for(let it=0;it<60;it++){ const mid=0.5*(lo+hi); if(st(mid).F>0) lo=mid; else hi=mid; }
        const pU=0.5*(lo+hi), S=st(pU), m=AU*S.rU*S.uU, pD=S.rs*S.cs*S.cs/gU, uD=dir*S.cs, iU=upF?i:0, PU=upF?a:b, xx=PU.x[iU];
        const h0=G?gasH(G,pU/(S.rU*PU.Rm[iU]),xx)+0.5*S.uU*S.uU:S.cU*S.cU/G1+0.5*S.uU*S.uU;
        if(upF){ a.jp=pU; a.jq=pD; a.f1[a.n]=m; a.f2[a.n]=m*S.uU+pU*A1; a.f3[a.n]=m*h0; a.f4[a.n]=m*xx; b.f1[0]=m; b.f2[0]=m*uD+pD*A2; b.f3[0]=m*h0; b.f4[0]=m*xx; }
        else { a.jp=pD; a.jq=pU; a.f1[a.n]=m; a.f2[a.n]=m*uD+pD*A1; a.f3[a.n]=m*h0; a.f4[a.n]=m*xx; b.f1[0]=m; b.f2[0]=m*S.uU+pU*A2; b.f3[0]=m*h0; b.f4[0]=m*xx; }
        if(globalThis.__CHOKE){ globalThis.__CHOKE.n++; if(globalThis.__CHOKE.log.length<40) globalThis.__CHOKE.log.push([upF,+(pU/1000).toFixed(2),+(pD/1000).toFixed(2),+m.toFixed(4),+S.uU.toFixed(1),+S.cs.toFixed(1),+(A1*1e4).toFixed(2),+(A2*1e4).toFixed(2),+(pL/1000).toFixed(2),+(pR/1000).toFixed(2),+uL.toFixed(1),+uR.toFixed(1)]); }
        return; }
      if(globalThis.__CHOKE&&globalThis.__CHOKE.nb.length<20) globalThis.__CHOKE.nb.push([upF,+Fl.toPrecision(4),+Fh.toPrecision(4),+(pL/1000).toFixed(2),+(pR/1000).toFixed(2),+uL.toFixed(1),+uR.toFixed(1),+(A1*1e4).toFixed(2),+(A2*1e4).toFixed(2)]);
      s1(p1); s2(p2); }
  }
  a.jp=p1; a.jq=p2;`]];
