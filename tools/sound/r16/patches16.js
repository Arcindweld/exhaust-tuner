// patches16.js (round sixteen, item 1c): candidate reconstructions for the pipe scheme, tried on a copy of the page's kernel in a
// script (scheme16.js, PATCH=<name>), never on the page. Each replaces the slope loop of stepPipe (MUSCL-Hancock, HLLC) with a
// reconstruction that gives each cell a right-face and a left-face value, q + oR and q - oL, carried as a slope s = oR + oL (what
// the Hancock half-step evolves, as now) and a skew k = (oR - oL) / 2 added to both faces (zero for the present scheme).
//   o3    : the unlimited third-order (kappa = 1/3) reconstruction, oR = D-/6 + D+/3, oL = D+/6 + D-/3 (van Leer 1977; Toro,
//           Riemann Solvers, 3rd ed., 13.4): s = (D- + D+) / 2, k = (D+ - D-) / 12. No limiter anywhere.
//   limo3 : the third-order limiter of Cada and Torrilhon (J. Comput. Phys. 228, 2009, 4118): each face from phi(theta) with
//           phi_O3 = (2 + theta) / 3 where the data are smooth (a scale-free switch here: the jumps around the cell under
//           REL16 x the state's own scale, p, rho, c or 1) and else max(0, min(phi_O3, max(-theta, min(2 theta, phi_O3, 1.6)))),
//           which does not cut a smooth peak to first order as a TVD limiter does.
//   o3sw  : o3 where the pressure is smooth (Jameson's sensor |p+ - 2p + p-| / (p+ + 2p + p-) under NU16 at the cell and its two
//           neighbours), the present MC-limited slope (k = 0) elsewhere: shocks keep the present scheme.
// REL16 (default 0.01) and NU16 (default 0.002) from the environment. Mass, momentum, energy and the fresh fraction stay in flux
// form (only the face states change), and the face's fallback to the cell's own state when it is not positive is kept.
const SLOPE_LOOP = `  for(let i=0;i<n;i++){
    if(i===0||i===n-1){ dr[i]=du[i]=dp[i]=dxs[i]=0; continue; }
    dr[i]=SL(r[i]-r[i-1],r[i+1]-r[i]); du[i]=SL(u[i]-u[i-1],u[i+1]-u[i]);
    dp[i]=SL(p[i]-p[i-1],p[i+1]-p[i]); dxs[i]=SL(x[i]-x[i-1],x[i+1]-x[i]);
  }`;
const FACE_A = 'let ra=r[a]+0.5*dr[a], ua=u[a]+0.5*du[a], pa=p[a]+0.5*dp[a], xa=x[a]+0.5*dxs[a];';
const FACE_B = 'let rb=r[b]-0.5*dr[b], ub=u[b]-0.5*du[b], pb=p[b]-0.5*dp[b], xb=x[b]-0.5*dxs[b];';
const recon = kind => `  const K16=P.k16&&P.k16.r.length===n?P.k16:(P.k16={r:new Float64Array(n),u:new Float64Array(n),p:new Float64Array(n),x:new Float64Array(n)});
  { const REL=+(globalThis.REL16||0.01), NU=+(globalThis.NU16||0.002), KIND='${kind}';
    const nuAt=i=>i<=0||i>=n-1?0:Math.abs(p[i+1]-2*p[i]+p[i-1])/(p[i+1]+2*p[i]+p[i-1]);
    const one=(qm,q0,qp,sc,smooth,out,i)=>{ const a=q0-qm, b=qp-q0;
      if(KIND==='o3'||(KIND==='o3sw'&&smooth)){ out.s=0.5*(a+b); out.k=(b-a)/12; return; }
      if(KIND==='o3sw'){ out.s=SL(a,b); out.k=0; return; }
      // limo3: right face q0 + 0.5 phi(a/b) b, left face q0 - 0.5 phi(b/a) a
      const sm=Math.sqrt(a*a+b*b)<REL*sc, ph=t=>{ const o=(2+t)/3; return sm?o:Math.max(0,Math.min(o,Math.max(-t,Math.min(2*t,o,1.6)))); };
      const oR=Math.abs(b)>1e-300?0.5*ph(a/b)*b:0, oL=Math.abs(a)>1e-300?0.5*ph(b/a)*a:0; out.s=oR+oL; out.k=0.5*(oR-oL); };
    const o={s:0,k:0};
    for(let i=0;i<n;i++){
      if(i===0||i===n-1){ dr[i]=du[i]=dp[i]=dxs[i]=0; K16.r[i]=K16.u[i]=K16.p[i]=K16.x[i]=0; continue; }
      const smooth=KIND==='o3sw'?Math.max(nuAt(i-1),nuAt(i),nuAt(i+1))<NU:true, c=Math.sqrt(g[i]*p[i]/r[i]);
      one(r[i-1],r[i],r[i+1],r[i],smooth,o,i); dr[i]=o.s; K16.r[i]=o.k;
      one(u[i-1],u[i],u[i+1],c,smooth,o,i); du[i]=o.s; K16.u[i]=o.k;
      one(p[i-1],p[i],p[i+1],p[i],smooth,o,i); dp[i]=o.s; K16.p[i]=o.k;
      one(x[i-1],x[i],x[i+1],1,smooth,o,i); dxs[i]=o.s; K16.x[i]=o.k; } }`;
const faces = [[FACE_A, 'let ra=r[a]+0.5*dr[a]+K16.r[a], ua=u[a]+0.5*du[a]+K16.u[a], pa=p[a]+0.5*dp[a]+K16.p[a], xa=x[a]+0.5*dxs[a]+K16.x[a];'],
  [FACE_B, 'let rb=r[b]-0.5*dr[b]+K16.r[b], ub=u[b]-0.5*du[b]+K16.u[b], pb=p[b]-0.5*dp[b]+K16.p[b], xb=x[b]-0.5*dxs[b]+K16.x[b];']];
// vcount (item 1-0): count, per cylinder and valve, the steps where the valve's mass flow changes sign while the valve is open
// (and the sign changes of p_cyl - p_port); with __VC.rec the first cylinder's exhaust and intake valve flows each step. Read only.
const VCOUNT = [['        vEx[k]=valveFlow(eng.CdAex(tk),cy,ep,0);            // m > 0 means header gas flowing back into the cylinder',
  `        vEx[k]=valveFlow(eng.CdAex(tk),cy,ep,0);            // m > 0 means header gas flowing back into the cylinder
        { const Z=globalThis.__VC; if(Z){ const s=Z.c[k]||(Z.c[k]={e:0,i:0,de:0,di:0,pe:0,pi:0,qe:0,qi:0,ne:0,ni:0});
          const oe=eng.CdAex(tk)>0, oi=eng.CdAin(tk)>0, se=Math.sign(vEx[k].m), si=Math.sign(vIn[k].m), qe=Math.sign(cy.p-ep.p[0]), qi=Math.sign(cy.p-ip.p[ip.n-1]);
          if(oe){ s.ne++; if(se&&s.pe&&se!==s.pe) s.e++; if(qe&&s.qe&&qe!==s.qe) s.de++; if(se) s.pe=se; if(qe) s.qe=qe; } else { s.pe=0; s.qe=0; }
          if(oi){ s.ni++; if(si&&s.pi&&si!==s.pi) s.i++; if(qi&&s.qi&&qi!==s.qi) s.di++; if(si) s.pi=si; if(qi) s.qi=qi; } else { s.pi=0; s.qi=0; }
          if(Z.rec&&k===0){ Z.rec.t.push(st.th); Z.rec.e.push(vEx[k].m); Z.rec.i.push(vIn[k].m); } } }`]];
// vcap (item 1-0): the valve's flow over one step held to what would bring the cylinder and the port's end cell to one pressure.
// The orifice law is quasi-steady: through it the flow runs down the pressure difference and stops where the two pressures meet;
// explicit over a step, a wide-open valve between the cylinder and a small end cell moved more than that, so the difference
// reversed every step (the flow alternating sign step by step through the exhaust and intake strokes). Here |m| dt is held to
// dm_eq = |p_cyl - p_cell| / (k_cyl + k_cell), k = gamma R T_in / V each (the pressure rise of a volume for each kg of gas let in
// at T_in, the temperature of the gas that crosses), V the cylinder's volume and the end cell's (A dx). __VCAP.k scales dm_eq.
const VCAP_FN = `
      if(globalThis.__VCAP) for(let k=0;k<N;k++){ const cy=cyls[k], ip=ins[k][ins[k].length-1], ep=prims[k][0], Vc=eng.vol(cy.th), KK=globalThis.__VCAP.k||1;
        const cap=(v,P,i)=>{ if(!v||!v.m) return 1; const pc=P.p[i], dp=cy.p-pc; if(!(dp*v.m<0)) return 1;
          const Tin=v.m>0?pc/(P.Rm[i]*P.r[i]):cy.T, Rin=v.m>0?P.Rm[i]:cy.R, kc=cy.g*Rin*Tin/Vc, kp=P.g[i]*Rin*Tin/(P.A[i]*P.dx), meq=KK*Math.abs(dp)/(kc+kp), mm=Math.abs(v.m)*dt;
          if(mm<=meq) return 1; globalThis.__VCAP.n=(globalThis.__VCAP.n||0)+1; return meq/mm; };
        const fe=cap(vEx[k],ep,0); if(fe<1) vEx[k]=Object.assign({},vEx[k],{m:vEx[k].m*fe});
        const fi=cap(vIn[k],ip,ip.n-1); if(fi<1){ const same=vInC[k]===vIn[k]; vIn[k]=Object.assign({},vIn[k],{m:vIn[k].m*fi}); vInC[k]=same?vIn[k]:Object.assign({},vInC[k],{m:vInC[k].m*fi}); } }`;
const VCAP = [['      const dth=Math.min(dt*w,0.5); dt=dth/w; JDT=dt;', '      const dth=Math.min(dt*w,0.5); dt=dth/w; JDT=dt;' + VCAP_FN]];
// vchar (item 1-0): the valve's flow solved against the pipe's own arriving wave instead of the end cell's frozen state. The valve is
// a quasi-steady orifice between the cylinder and the pipe's end FACE; the face lies on the characteristic arriving from the pipe
// (linear acoustics about the end cell, the C- wave at a left end, C+ at a right end: p_f = p + c M / A - s rho c u, M the mass flow
// into the pipe, s +1 at a left end and -1 at a right end), the same footing the kernel's junctions and open ends stand on (Benson,
// The Thermodynamics and Gas Dynamics of IC Engines, 1982, ch. 7; the characteristic boundary). The orifice flow at that face
// pressure and the wave's flow are made equal (Illinois false position, 1e-9 of the pressure); the gas carried, its composition and
// the jet's speed by the direction, as before. Explicitly against the cell's state, a wide-open valve's flow reversed sign every
// step at a step-to-step oscillation of the end cell (vcount: about 2,000 sign changes a cycle a valve on the default Camaro).
const VCHAR = [[`function valveFlow(CdA,cyl,P,i){
  const G=P.G;
  if(!(CdA>0)) return {m:0,h:G?gasH(G,cyl.T,cyl.x):CP*cyl.T,x:cyl.x,uj:0};
  const r=P.r[i], u=P.u[i], p=P.p[i], gm=P.g[i], T=p/(P.Rm[i]*r);
  const T0=T+0.5*u*u/P.cp[i], p0=p*Math.pow(T0/T,gm/(gm-1));`, `function valveFlow(CdA,cyl,P,i){
  const G=P.G;
  if(!(CdA>0)) return {m:0,h:G?gasH(G,cyl.T,cyl.x):CP*cyl.T,x:cyl.x,uj:0};
  const r=P.r[i], u=P.u[i], p=P.p[i], gm=P.g[i], T=p/(P.Rm[i]*r);
  if(globalThis.__VCHAR!==false){ const c=Math.sqrt(gm*p/r), s=i===0?1:-1, A=P.Af[i===0?0:P.n], Rp=P.Rm[i], cpp=P.cp[i], e=(gm-1)/gm;
    const face=pf=>{ const Tf=T*Math.pow(pf/p,e), M=(pf-p+s*r*c*u)*A/c; return [Tf,M]; };
    const orf=pf=>{ if(cyl.p>=pf) return orifice(CdA,cyl.p,cyl.T,pf,cyl.g,cyl.R); const [Tf,M]=face(pf), rf=pf/(Rp*Tf), uf=M/(rf*A), T0f=Tf+0.5*uf*uf/cpp, p0f=pf*Math.pow(T0f/Tf,1/e); return -orifice(CdA,p0f,T0f,cyl.p,gm,Rp); };
    const R=pf=>orf(pf)-face(pf)[1];
    let a=Math.max(1,0.05*Math.min(p,cyl.p)), b=2*Math.max(p,cyl.p)+r*c*Math.abs(u), fa=R(a), fb=R(b), side=0;
    for(let k=0;k<12&&fb>0;k++){ b*=2; fb=R(b); }
    let pf=p; if(fa>0&&fb<0){ for(let it=0;it<60;it++){ pf=(a*fb-b*fa)/(fb-fa); const fp=R(pf); if(Math.abs(fp)<1e-12*(Math.abs(fa)+Math.abs(fb))||Math.abs(b-a)<1e-9*pf) break;
        if(fp>0){ a=pf; fa=fp; if(side===1) fb/=2; side=1; } else { b=pf; fb=fp; if(side===-1) fa/=2; side=-1; } } }
    const M=orf(pf);
    if(globalThis.__VCHAR) globalThis.__VCHAR.n=(globalThis.__VCHAR.n||0)+1;
    if(M>0) return {m:-M,h:G?gasH(G,cyl.T,cyl.x):CP*cyl.T,x:cyl.x,uj:jetSpeed(cyl.p,cyl.T,pf,cyl.g,cyl.cp)};
    const [Tf]=face(pf); const uf=M/(pf/(Rp*Tf)*A);
    return {m:-M,h:G?gasH(G,Tf,P.x[i])+0.5*uf*uf:CP*(Tf+0.5*uf*uf/cpp),x:P.x[i],uj:0}; }
  const T0=T+0.5*u*u/P.cp[i], p0=p*Math.pow(T0/T,gm/(gm-1));`]];
module.exports = {
  vchar: VCHAR,
  vcap: VCAP,
  vcount: VCOUNT,
  o3: [[SLOPE_LOOP, recon('o3')], ...faces],
  limo3: [[SLOPE_LOOP, recon('limo3')], ...faces],
  o3sw: [[SLOPE_LOOP, recon('o3sw')], ...faces],
  SLOPE_LOOP, FACE_A, FACE_B, recon, faces,
};
