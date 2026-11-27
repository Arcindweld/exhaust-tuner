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
module.exports = {
  o3: [[SLOPE_LOOP, recon('o3')], ...faces],
  limo3: [[SLOPE_LOOP, recon('limo3')], ...faces],
  o3sw: [[SLOPE_LOOP, recon('o3sw')], ...faces],
  SLOPE_LOOP, FACE_A, FACE_B, recon, faces,
};
