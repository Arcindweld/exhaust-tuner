/* The closed cycle on a crank-angle grid: knock limit, best-torque spark, peak cylinder pressure and exhaust temperature
 * from one integrated pressure trace.
 *
 * Ported from ECU Lab (https://github.com/DNiev/ecu-lab, src/sim/cycle.js, thermo.js and coefficients.js), MIT licence,
 * Copyright (c) CaribouTuning and Turtle.GTI. Two zones sharing one pressure: Wiebe heat release after a flame-development delay,
 * slider-crank volume, Woschni wall heat transfer, crevices and blowby, the unburned zone compressed isentropically less its wall
 * loss, the burned zone from an open-system enthalpy balance. Knock is the Livengood-Wu integral of the Douaud-Eyzat ignition
 * delay over the end gas, read at Kalghatgi's octane index OI = RON − K (RON − MON) for this engine's own pressure and temperature
 * history. Best-torque spark (MBT) puts 50% burned 8.5° after TDC.
 *
 * Left out here, against ECU Lab: dissociation in the burned gas, nitrous, the fuel's dew point and the rich-flame chemistry
 * (a rich mixture is charged the heat its air can burn, which reads rich exhaust a little hot). Every number is ECU Lab's, in CK.
 */
function CycleFactory(){
'use strict';
const R=287.05, ATM=101325;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const CK={
  STEP_DEG:2, WIEBE_A:5, WIEBE_M:2, FLAME_DEV_DEG:8,
  BURN_BASE_DEG:42, BURN_FASTEST_LAMBDA:0.9, BURN_LEAN:4.2, BURN_RICH:1.4, BURN_RESIDUAL:3.8, BURN_RPM_REF:4000, BURN_PER_RPM:0.00004,
  GAMMA_U:1.35, GAMMA_B:1.235, WOSCHNI_C1:2.28, WOSCHNI_C2:3.24e-3, WOSCHNI_K:3.26, WALL_K:450, CREVICE_FRAC:0.022, BLOWBY_PER_BAR_S:0.00025,
  CP_B_RISE:0.30, CP_B_REF_K:1800, BURNED_MAX_K:2900,
  ENDGAS_BURN_LIMIT:0.95, ENDGAS_FLAME_COUPLING:0.035,
  // Douaud & Eyzat ignition delay, tau = 1.3 × 17.68 (ON/100)^3.402 (p/atm)^-1.7 exp(3800/T) ms
  TAU_SCALE:1.3, DE_A:17.68, DE_B:3.402, DE_N:1.7, DE_E:3800,
  // Kalghatgi's K: where the end gas sits between the RON test (325 K intake) and the MON test (422 K), by its temperature at 15 bar
  K_REF_PA:15e5, RON_INTAKE_K:325.15, MON_INTAKE_K:422.15, K_MIN:-1.5, K_MAX:1,
  SEARCH_MIN:-10, SEARCH_MAX:45, SEARCH_TOL:0.25, HUMP_PROBE:5, UNBOUNDED:90,
  MFB50_ATDC:8.5, MBT_MIN:10, MBT_MAX:50, COMPLETENESS:0.97,
  PORT_NTU:1.0, PORT_FLOW_REF:4.0, PORT_FLOW_EXP:0.2,
  RESIDUAL_BASE:0.04, RESIDUAL_CR_REF:10.5, RESIDUAL_PER_OVERLAP:0.004, RESIDUAL_LOAD_EXP:1.15, RESIDUAL_MAX:0.35, RESIDUAL_K:1050,
  EVAP_PORT:0.1, EVAP_DIRECT:0.8, LATENT_GAS:350000, LATENT_ETH:760000, CHARGE_CP:1005
};
function cylVol(th,vc,vs,rod){ const t=th*Math.PI/180, s=Math.sin(t); return vc+vs/2*(rod+1-Math.cos(t)-Math.sqrt(Math.max(0,rod*rod-s*s))); }
function burnDeg(rpm,lambda,residual){
  const off=lambda-CK.BURN_FASTEST_LAMBDA, pen=off>0?CK.BURN_LEAN:CK.BURN_RICH;
  return CK.BURN_BASE_DEG*(1+off*off*pen)*(1+residual*CK.BURN_RESIDUAL)*clamp(1+(rpm-CK.BURN_RPM_REF)*CK.BURN_PER_RPM,0.7,1.6);
}
function mbtFromBurn(bd,fd){ const half=Math.pow(Math.log(2)/CK.WIEBE_A,1/(CK.WIEBE_M+1)); return clamp((fd==null?CK.FLAME_DEV_DEG:fd)+half*bd-CK.MFB50_ATDC,CK.MBT_MIN,CK.MBT_MAX); }
function octaneK(tK,pPa){ const e=(CK.GAMMA_U-1)/CK.GAMMA_U, t15=(t,p)=>t*Math.pow(CK.K_REF_PA/Math.max(1,p),e);
  const ron=t15(CK.RON_INTAKE_K,ATM), mon=t15(CK.MON_INTAKE_K,ATM); return clamp((t15(tK,pPa)-ron)/(mon-ron),CK.K_MIN,CK.K_MAX); }
function octaneIndex(fuel,tK,pPa){ return fuel.ron-octaneK(tK,pPa)*(fuel.ron-fuel.mon); }

// one closed cycle, IVC to EVO (crank degrees after TDC firing; IVC = −180 + ivcAbdc)
function runCycle(c){
  const step=CK.STEP_DEG, th0=-180+c.ivcAbdc, burnStart=-c.sparkBtdc+CK.FLAME_DEV_DEG, burnEnd=burnStart+c.burnDeg, evo=c.evoAtdc;
  const boreA=Math.PI/4*c.boreM*c.boreM, up=2*c.strokeM*c.rpm/60, vIvc=cylVol(th0,c.vc,c.vs,c.rod), msPerDeg=1000/(6*Math.max(c.rpm,1));
  const tauFuel=CK.TAU_SCALE*CK.DE_A*Math.pow(c.octane/100,CK.DE_B);
  const cvU=R/(CK.GAMMA_U-1), cpU=cvU+R, cpB=R/(CK.GAMMA_B-1)+R, qPerKg=c.massKg>0?c.heatJ/c.massKg:0, crev=c.vc*CK.CREVICE_FRAC;
  let p=c.pIvc, v=vIvc, work=0, pk=p, pkDeg=th0, pkEnd=c.tIvc, pkBurned=c.tIvc, knock=0, mfb50=burnStart+c.burnDeg/2, prevB=0, crossed=false;
  let tU=c.tIvc, tB=c.tIvc, blowby=0, endCool=0;
  const xb=th=>th<=burnStart?0:th>=burnEnd?1:1-Math.exp(-CK.WIEBE_A*Math.pow((th-burnStart)/c.burnDeg,CK.WIEBE_M+1));
  for(let th=th0;th<evo;th+=step){
    const thN=th+step, vN=cylVol(thN,c.vc,c.vs,c.rod), b=xb(thN), dQ=(b-prevB)*c.heatJ, g=CK.GAMMA_U+(CK.GAMMA_B-CK.GAMMA_U)*b;
    const mass=c.massKg*(1-blowby), tGas=p*v/(mass*R), area=2*boreA+Math.PI*c.boreM*c.strokeM*Math.max(0,(v-c.vc)/c.vs);
    const pMot=c.pIvc*Math.pow(vIvc/v,CK.GAMMA_U);
    const w=CK.WOSCHNI_C1*up+(b>0?CK.WOSCHNI_C2*(c.vs*c.tIvc/(c.pIvc*vIvc))*Math.max(0,p-pMot):0);
    const h=CK.WOSCHNI_K*Math.pow(c.boreM,-0.2)*Math.pow(p/1000,0.8)*Math.pow(tGas,-0.55)*Math.pow(Math.max(w,0.1),0.8);
    const dt=step/(6*Math.max(c.rpm,1)), dQw=h*area*(tGas-CK.WALL_K)*dt, wv=Math.max(v-crev,c.vc*0.1);
    const pN=Math.max(1,p+(g-1)/wv*(dQ-dQw)-g*p*(vN-v)/wv);
    work+=(p+pN)/2*(vN-v);
    blowby+=CK.BLOWBY_PER_BAR_S*(pN/1e5)*dt;
    tU=c.tIvc*Math.pow(pN/c.pIvc,(CK.GAMMA_U-1)/CK.GAMMA_U)-endCool;
    endCool+=h*area*Math.max(0,tU-CK.WALL_K)*dt/Math.max(1e-9,mass*cvU);
    tU=Math.max(CK.WALL_K,tU);
    if(b>0){ const dB=b-prevB; if(prevB<=0) tB=tU;
      const flowWork=b*R*tB/Math.max(p,1)*(pN-p), hIn=dB*(cpU*tU-cpB*tB), rel=dB*qPerKg, qW=h*area*b*Math.max(0,tB-CK.WALL_K)*dt/Math.max(1e-9,mass);
      const cpHot=cpB*(1+CK.CP_B_RISE*Math.max(0,tB-CK.CP_B_REF_K)/1000);
      tB=clamp(tB+(flowWork+hIn+rel-qW)/(b*cpHot),tU,CK.BURNED_MAX_K); if(tB>pkBurned) pkBurned=tB; }
    const share=b<CK.ENDGAS_BURN_LIMIT?1:prevB<CK.ENDGAS_BURN_LIMIT?(CK.ENDGAS_BURN_LIMIT-prevB)/Math.max(1e-9,b-prevB):0;
    if(share>0){ const tE=tU+(tB-tU)*b*CK.ENDGAS_FLAME_COUPLING; if(tE>pkEnd) pkEnd=tE;
      const tau=tauFuel*Math.pow(pN/ATM,-CK.DE_N)*Math.exp(CK.DE_E/tE); knock+=share*step*msPerDeg/tau; }
    if(pN>pk){ pk=pN; pkDeg=thN; } if(!crossed&&b>=0.5){ mfb50=thN; crossed=true; }
    p=pN; v=vN; prevB=b;
  }
  // exhaust: the blowdown share leaves expanded to the manifold, the rest is pushed out against the port walls (ECU Lab)
  const ratio=Math.min(1,c.empPa/Math.max(p,1)), tBlow=tB*Math.pow(Math.max(0.05,ratio),(CK.GAMMA_B-1)/CK.GAMMA_B);
  const fBlow=1-Math.pow(Math.max(0.05,ratio),1/CK.GAMMA_B), ntu=CK.PORT_NTU*Math.pow(CK.PORT_FLOW_REF/Math.max(1e-9,c.massKg*c.rpm),CK.PORT_FLOW_EXP);
  const tDisp=CK.WALL_K+(tBlow-CK.WALL_K)*Math.exp(-ntu);
  return {imepGrossPa:work/c.vs,evoPa:p,evoK:tB,peakPa:pk,peakDeg:pkDeg,peakEndGasK:pkEnd,peakBurnedK:pkBurned,exhaustK:Math.max(CK.WALL_K,fBlow*tBlow+(1-fBlow)*tDisp),knock,mfb50,blowby};
}
function knockLimit(c){
  const at=s=>runCycle(Object.assign({},c,{sparkBtdc:s})).knock-1;
  let b=CK.SEARCH_MAX, fb=at(b);
  if(fb<0){ let prev=fb, found=false;
    for(let s=CK.SEARCH_MAX-CK.HUMP_PROBE;s>CK.SEARCH_MIN;s-=CK.HUMP_PROBE){ const f=at(s); if(f>=0){ b=s; fb=f; found=true; break; } if(f<=prev) break; prev=f; }
    if(!found) return CK.UNBOUNDED; }
  let a=CK.SEARCH_MIN, fa=at(a); if(fa>=0) return a;
  let side=0;
  for(let i=0;i<60&&b-a>CK.SEARCH_TOL;i++){ let x=b-fb*(b-a)/(fb-fa); if(!(x>a+CK.SEARCH_TOL/2&&x<b-CK.SEARCH_TOL/2)) x=(a+b)/2;
    const fx=at(x); if(fx>=0){ b=x; fb=fx; if(side===-1) fa/=2; side=-1; } else { a=x; fa=fx; if(side===1) fb/=2; side=1; } }
  return a;
}
// an operating point from the things a builder knows.
// q: {ccTotal, cyl, boreMm, strokeMm (blank: estimated from the displacement as the page does), cr, rodRatio (default 3.4), rpm,
//     mapKpa, empKpa (default mapKpa for NA, or given), intakeC (charge temperature at the valve), ve (0–1), lambda, fuel {ron,mon,stoich,lhv,
//     latentHeat?}, ivcAbdc (default 45), evoAtdc (default 130), overlapDeg, direct (bool), marginDeg (knock margin kept, default 2)}
function analyse(q){
  const vs=q.ccTotal*1e-6/q.cyl;
  let B=q.boreMm>0?q.boreMm/1000:null, S=q.strokeMm>0?q.strokeMm/1000:null;
  if(B&&!S) S=vs/(Math.PI*B*B/4); else if(S&&!B) B=Math.sqrt(vs/S*4/Math.PI); else if(!B&&!S){ S=Math.cbrt(vs*4/(Math.PI*1.44)); B=1.2*S; }
  const cr=Math.max(4,q.cr), vc=vs/(cr-1), rod=q.rodRatio||3.4, ivc=q.ivcAbdc==null?45:q.ivcAbdc, evo=q.evoAtdc==null?130:q.evoAtdc;
  const map=q.mapKpa, emp=q.empKpa>0?q.empKpa:map*1.0, lam=q.lambda>0?q.lambda:0.88, fuel=q.fuel;
  // residual from the pressure ratio across the cylinder, overlap and clearance (ECU Lab thermo.js)
  const resid=clamp(CK.RESIDUAL_BASE*Math.pow(Math.max(0.05,Math.max(101.325,emp)/Math.max(1,map)),CK.RESIDUAL_LOAD_EXP)*(1+(q.overlapDeg||0)*CK.RESIDUAL_PER_OVERLAP)*(CK.RESIDUAL_CR_REF-1)/Math.max(1.5,cr-1),0,CK.RESIDUAL_MAX);
  const tIn=(q.intakeC==null?40:q.intakeC)+273.15, airKg=(q.ve>0?q.ve:0.9)*vs*map*1000/(R*tIn), fuelKg=airKg/(lam*fuel.stoich);
  // fuel evaporating cools the charge: a tenth of it in the cylinder with port injection, most of it with direct (ECU Lab)
  const latent=fuel.latentHeat||(fuel.stoich<12?CK.LATENT_ETH:CK.LATENT_GAS), evapK=fuelKg*latent*(q.direct?CK.EVAP_DIRECT:CK.EVAP_PORT)/(airKg*CK.CHARGE_CP);
  const cooled=tIn-evapK, vIvc=cylVol(-180+ivc,vc,vs,rod), pIvc=airKg*R*cooled/vIvc, tIvc=cooled*(1-resid)+CK.RESIDUAL_K*resid;
  const mass=(airKg+fuelKg)/Math.max(0.05,1-resid), heatJ=Math.min(fuelKg,airKg/fuel.stoich)*fuel.lhv*CK.COMPLETENESS;
  const ON=octaneIndex(fuel,tIvc,pIvc), bd=burnDeg(q.rpm,lam,resid);
  const c={rpm:q.rpm,pIvc,tIvc,heatJ,vc,vs,rod,ivcAbdc:ivc,evoAtdc:evo,burnDeg:bd,octane:ON,boreM:B,strokeM:S,massKg:mass,empPa:emp*1000};
  const mbt=mbtFromBurn(bd), kls=knockLimit(c), margin=q.marginDeg==null?2:q.marginDeg;
  const spark=Math.min(mbt,kls-margin), run=runCycle(Object.assign({},c,{sparkBtdc:spark})), best=runCycle(Object.assign({},c,{sparkBtdc:mbt}));
  return {mbt,kls,spark,knockLimited:kls-margin<mbt,retard:Math.max(0,mbt-(kls-margin)),octaneIndex:ON,K:octaneK(tIvc,pIvc),residual:resid,burnDeg:bd,
    peakBar:run.peakPa/1e5,peakDeg:run.peakDeg,evoKpa:run.evoPa/1000,evoK:run.evoK,egtC:run.exhaustK-273.15,imepBar:run.imepGrossPa/1e5,
    imepLossPct:100*(1-run.imepGrossPa/best.imepGrossPa),pIvcKpa:pIvc/1000,tIvcC:tIvc-273.15,boreMm:B*1000,strokeMm:S*1000};
}
return {CK,cylVol,burnDeg,mbtFromBurn,octaneK,octaneIndex,runCycle,knockLimit,analyse};
}
if(typeof module!=='undefined'&&module.exports) module.exports=CycleFactory;
