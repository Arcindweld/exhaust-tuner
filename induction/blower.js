/* Superchargers as machines: what a given blower on a given pulley makes on this engine across the rev range, what it
 * heats the charge to, and what it costs the crank.
 *
 * Ported from ECU Lab (https://github.com/DNiev/ecu-lab, src/sim/blower.js, compressorMap.js and the BLOWER_OPTS catalogue in
 * hardware.js), MIT licence, Copyright (c) CaribouTuning and Turtle.GTI. There the engine's appetite comes from its VE table;
 * here from the Intake tab's volumetric efficiency, displacement, inlet and outside air and intercooler.
 *
 *   POSITIVE DISPLACEMENT (Roots, twin-screw): a fixed volume per rotor turn, less what leaks back through the clearances,
 *     m = ρ_inlet · D_rev · N_rotor · η_vol,   η_vol = 1 − leak · √(PR − 1) / (N / N_max)
 *     and the boost settles where the engine swallows exactly that. Adiabatic efficiency is best near the blower's design
 *     pressure ratio and 70% of rated speed; above the design ratio it follows isochoric compression down.
 *   CENTRIFUGAL: the impeller's tip speed sets the pressure, PR = (1 + η σ U² / (c_p T_in))^(γ/(γ−1)), U = π D N, read on a
 *     parametric map (an efficiency island with a surge line and a choke flow).
 *   DRIVE POWER: W = ṁ c_p T_in (PR^0.286 − 1) / η + bearing and gear drag, through the belt (95%) or gearbox (92%).
 *
 * Every empirical number is in SC_K or the catalogue, with ECU Lab's notes on where it came from.
 */
function BlowerFactory(){
'use strict';
const R=287.05, CP=1005, GX=0.286, P_ATM=101.325, PSI=6.894757;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const SC_K={
  BEST_SPEED_FRAC:0.7,     // positive-displacement efficiency is best at 70% of rated speed (ECU Lab, against the makers' figures)
  EFF_PR_FALLOFF:0.9,      // and falls quadratically below the design pressure ratio
  EFF_SPEED_FALLOFF:0.6,   // and either side of the best speed
  EFF_FLOOR:0.3,
  MIN_VOL_EFF:0.3,         // volumetric efficiency never below this however slowly a rotor is pushed
  WORK_FACTOR:0.88,        // centrifugal slip × power input factor, 0.85–0.9 for backswept impellers
  BELT_EFF:0.95, GEAR_EFF:0.92,
  MAP_EFF_FALLOFF:0.28, MAP_PR_WEIGHT:1.9, MAP_EFF_FLOOR:0.30, SURGE_EFF_PENALTY:0.55, CHOKE_EFF_PENALTY:0.70, SURGE_MIN_PR:1.15,
  MAX_PSI:40
};
// The makers' figures (ECU Lab's notes): Eaton M90, 90 in³ (1.47 L) per turn, 14,000 rpm, Roots (no internal compression, 50–55%).
// Eaton TVS R1900, 1.9 L per turn, 18,000 rpm, to PR ~1.8, up to 75% (Eaton). Whipple W175AX 2.9 L, 18,000 rpm, 78% adiabatic and
// 99% volumetric, built-in ratio 1.36 (Whipple). ProCharger P-1SC-1, 4.10:1 step-up, 65,000 rpm impeller, 32 psi and 1,200 cfm
// (ProCharger); its peak efficiency is not published, 76% is inside the 60–80% quoted for centrifugals, and the tip diameter is
// fitted so 65,000 rpm at that efficiency makes about 30 psi. leak and drag are ECU Lab's fits. whine: lobes or blades passing
// the outlet per turn.
const SC_CAT={
  m90:{label:'Eaton M90 (Roots, 1.47 L)',type:'roots',dispL:1.47,maxRpm:14000,etaPeak:0.55,prBest:1.4,leak:0.08,dragWAtMax:1200,defaultRatio:1.7,whine:3},
  tvs1900:{label:'Eaton TVS R1900 (Roots, 1.9 L)',type:'roots',dispL:1.9,maxRpm:18000,etaPeak:0.75,prBest:1.6,leak:0.05,dragWAtMax:1500,defaultRatio:1.45,whine:4},
  whipple29:{label:'Whipple 2.9 L (twin-screw)',type:'twinscrew',dispL:2.9,maxRpm:18000,etaPeak:0.78,prBest:1.45,leak:0.03,dragWAtMax:1800,defaultRatio:1.1,whine:4},
  p1sc1:{label:'ProCharger P-1SC-1 (centrifugal)',type:'centrifugal',stepUp:4.10,maxRpm:65000,tipDiaM:0.121,dragWAtMax:1500,defaultRatio:1.4,whine:12,
    etaMax:0.76,pkFlowKgS:0.45,pkPr:2.2,surgeSlope:0.17,chokeFlowKgS:0.67}
};
function compressorMap(c,flow,prIn){
  const pr=Math.max(1,prIn), surgeFlow=c.surgeSlope*(pr-1), surge=pr>SC_K.SURGE_MIN_PR&&flow<surgeFlow, choke=flow>c.chokeFlowKgS;
  const dF=flow/c.pkFlowKgS-1, dP=pr/c.pkPr-1;
  let eff=c.etaMax*(1-SC_K.MAP_EFF_FALLOFF*(dF*dF+SC_K.MAP_PR_WEIGHT*dP*dP));
  if(surge) eff*=SC_K.SURGE_EFF_PENALTY; if(choke) eff*=SC_K.CHOKE_EFF_PENALTY;
  return {eff:clamp(eff,SC_K.MAP_EFF_FLOOR,c.etaMax),surge,choke,margin:clamp(Math.min(flow-surgeFlow,c.chokeFlowKgS-flow)/Math.max(1e-6,c.chokeFlowKgS-surgeFlow),0,1)};
}
const isochoric=pr=>pr>1?(Math.pow(pr,GX)-1)/(GX*(pr-1)):1;
function pdEfficiency(b,pr,speedFrac){
  const d=(pr-b.prBest)/b.prBest, f=pr<=b.prBest?1-SC_K.EFF_PR_FALLOFF*d*d:isochoric(pr)/isochoric(b.prBest), dN=speedFrac-SC_K.BEST_SPEED_FRAC;
  return clamp(b.etaPeak*f*(1-SC_K.EFF_SPEED_FALLOFF*dN*dN),SC_K.EFF_FLOOR,b.etaPeak);
}
function pdFlow(b,rotorRpm,pr,rhoIn){
  const sf=Math.max(0.05,rotorRpm/b.maxRpm), ve=clamp(1-b.leak*Math.sqrt(Math.max(0,pr-1))/sf,SC_K.MIN_VOL_EFF,1);
  return rhoIn*b.dispL/1000*rotorRpm/60*ve;
}
function centriPr(b,impRpm,eta,tInK){ const U=Math.PI*b.tipDiaM*impRpm/60; return Math.pow(1+eta*SC_K.WORK_FACTOR*U*U/(CP*tInK),1/GX); }
// the charge after the blower and the intercooler, K
function chargeK(tInK,tAmbK,pr,eta,ice){ const t2=tInK*(1+(Math.pow(pr,GX)-1)/Math.max(0.05,eta)); return {t2,t3:t2-clamp(ice,0,1)*(t2-tAmbK)}; }

// q: {blower (catalogue entry), ratio (crank ÷ blower pulley), rpm, ccTotal (cm³), ve (0–1, at manifold conditions), tInC, tAmbC,
//     ice (intercooler effectiveness 0–1), icDpKpa (pressure lost across the core), baroKpa}
function point(q){
  const b=q.blower, baro=q.baroKpa||P_ATM, tIn=(q.tInC==null?25:q.tInC)+273.15, tAmb=(q.tAmbC==null?25:q.tAmbC)+273.15;
  const rotor=q.rpm*q.ratio*(b.stepUp||1), speedFrac=rotor/b.maxRpm, rhoIn=baro*1000/(R*tIn);
  // what the engine swallows at a manifold pressure, given how hot the blower made the charge
  const engine=(mapKpa,eta,prOut)=>{ const t=chargeK(tIn,tAmb,prOut,eta,q.ice||0).t3; return q.ve*mapKpa*1000/(R*t)*q.ccTotal*1e-6*q.rpm/120; };
  const dp=q.icDpKpa||0;   // the blower makes the core's loss on top of the manifold's boost
  let s;
  if(b.type==='centrifugal'){
    const at=psi=>{ const map=baro+psi*PSI, prOut=(map+dp)/baro;
      let m=compressorMap(b,0,prOut), flow=engine(map,m.eff,prOut); m=compressorMap(b,flow,prOut); flow=engine(map,m.eff,prOut);
      let made=centriPr(b,rotor,m.eff,tIn); if(flow>b.chokeFlowKgS) made=1+(made-1)*Math.pow(b.chokeFlowKgS/flow,2);
      return {made:Math.max(0,(made*baro-baro-dp)/PSI),prOut,eta:m.eff,flow,map:m}; };
    let lo=0, hi=SC_K.MAX_PSI; if(at(0).made<=0){ s=at(0); s.psi=0; }
    else { for(let i=0;i<40;i++){ const mid=(lo+hi)/2; if(at(mid).made>=mid) lo=mid; else hi=mid; } s=at(lo); s.psi=lo; }
  } else {
    const at=psi=>{ const map=baro+psi*PSI, prOut=(map+dp)/baro, eta=pdEfficiency(b,prOut,speedFrac), del=pdFlow(b,rotor,prOut,rhoIn), took=engine(map,eta,prOut);
      return {gap:del-took,prOut,eta,flow:del}; };
    if(at(0).gap>0){ let lo=0, hi=SC_K.MAX_PSI; for(let i=0;i<40;i++){ const mid=(lo+hi)/2; if(at(mid).gap>0) lo=mid; else hi=mid; } s=at(lo); s.psi=lo; }
    else { s=at(0); s.psi=0; s.flow=engine(baro,s.eta,1); }   // too small or too slow: the bypass is held open and the engine breathes round it
  }
  const pr=s.prOut, t=chargeK(tIn,tAmb,pr,s.eta,q.ice||0);
  const comp=s.flow*CP*tIn*(Math.pow(Math.max(1,pr),GX)-1)/Math.max(0.05,s.eta), drag=b.dragWAtMax*speedFrac*speedFrac;
  const driveW=(comp+drag)/(b.type==='centrifugal'?SC_K.GEAR_EFF:SC_K.BELT_EFF);
  return {rpm:q.rpm,rotorRpm:rotor,overspeed:rotor>b.maxRpm,boostPsi:s.psi,boostKpa:s.psi*PSI,pr,eta:s.eta,flowKgS:s.flow,t2C:t.t2-273.15,t3C:t.t3-273.15,
    driveW,surge:!!(s.map&&s.map.surge),choke:!!(s.map&&s.map.choke),margin:s.map?s.map.margin:null,whineHz:rotor/60*(b.whine||0)};
}
function curve(q,rpms){ return rpms.map(r=>point(Object.assign({},q,{rpm:r}))); }
// the pulley ratio (crank ÷ blower) that makes a boost at an engine speed
function ratioFor(q,rpm,psi){
  let lo=0.3, hi=6;
  if(point(Object.assign({},q,{rpm,ratio:hi})).boostPsi<psi) return null;
  for(let i=0;i<40;i++){ const mid=(lo+hi)/2; if(point(Object.assign({},q,{rpm,ratio:mid})).boostPsi<psi) lo=mid; else hi=mid; }
  return (lo+hi)/2;
}
return {SC_K,SC_CAT,compressorMap,pdEfficiency,pdFlow,centriPr,point,curve,ratioFor};
}
if(typeof module!=='undefined'&&module.exports) module.exports=BlowerFactory;
