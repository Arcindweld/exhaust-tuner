/* Fuel for an airflow: how much fuel the engine's air needs on each fuel, the injectors that carry it at a duty cycle, and
 * the pump that feeds them.
 *
 * Fuel figures from ECU Lab (https://github.com/DNiev/ecu-lab, src/sim/hardware.js OCTANE_OPTS and src/sim/ecu/fuelBlend.js),
 * MIT licence, Copyright (c) CaribouTuning and Turtle.GTI: US pump 91 and 93 AKI (RON 96 / MON 86 and 98 / 88), 100 AKI unleaded
 * race fuel, and E85 at the EN 15293 minimums (RON 104 / MON 88), each with its stoichiometric air-fuel ratio, liquid density and
 * lower heating value. A flex blend mixes the stoichiometric ratio and heating value by mass and the density by volume, with
 * ethanol taken as 9.0:1, 0.789 kg/L and 26.9 MJ/kg (fitted there so 85% lands on the E85 entry).
 *
 *   fuel mass flow   = air mass flow ÷ (λ × stoichiometric ratio)
 *   injector flow    = fuel volume flow ÷ injectors ÷ duty, rated at the test pressure: flow ∝ √(pressure across the injector)
 *   pump flow        = fuel volume flow × margin, at rail pressure plus boost when the regulator is boost-referenced
 */
function FuelFactory(){
'use strict';
const FUELS={
  g91:{label:'91 AKI pump gasoline',aki:91,ron:96,mon:86,stoich:14.7,density:0.745,lhv:44.0e6},
  g93:{label:'93 AKI pump gasoline',aki:93,ron:98,mon:88,stoich:14.7,density:0.745,lhv:44.0e6},
  r100:{label:'100 AKI unleaded race fuel',aki:100,ron:104,mon:96,stoich:14.6,density:0.750,lhv:43.5e6},
  e85:{label:'E85',aki:96,ron:104,mon:88,stoich:9.8,density:0.782,lhv:29.2e6}
};
const ETHANOL={stoich:9.0,density:0.789,lhv:26.9e6};
function blend(ePct,gas){
  gas=gas||FUELS.g93; const v=Math.min(1,Math.max(0,ePct/100)), e=v*ETHANOL.density, m=e/Math.max(1e-9,e+(1-v)*gas.density);
  // octane does not blend linearly: ethanol's first few percent buy most of it, concave to the E85 entry at 85% (ECU Lab)
  const x=Math.min(1,v/0.85), oc=(g,e)=>v<=0.85?g+(e-g)*(1-(1-x)*(1-x)):e, E85=FUELS.e85;
  return {label:'E'+Math.round(v*100)+' (flex blend with '+gas.label+')',ron:oc(gas.ron,E85.ron),mon:oc(gas.mon,E85.mon),stoich:m*ETHANOL.stoich+(1-m)*gas.stoich,density:v*ETHANOL.density+(1-v)*gas.density,lhv:m*ETHANOL.lhv+(1-m)*gas.lhv,ethanolPct:v*100};
}
// q: {airKgS (whole engine), fuel, lambda, injectors, duty (0–1), ratedKpa (the flow rating's test pressure), railKpa (base pressure across
//     the injector), boostKpa (gauge, at the manifold), boostRef (regulator tracks boost 1:1), pumpMargin (e.g. 1.2)}
function size(q){
  const f=q.fuel, fuelKgS=q.airKgS/(q.lambda*f.stoich), lph=fuelKgS/f.density*3600;        // litres per hour, whole engine
  const dP=q.boostRef?q.railKpa:q.railKpa-Math.max(0,q.boostKpa||0);                        // pressure across the injector at full boost
  const scale=Math.sqrt(Math.max(1e-6,dP)/q.ratedKpa);                                        // an injector rated at ratedKpa flows × scale here
  const ccMinEach=lph*1000/60/q.injectors/q.duty, ratedCcMin=ccMinEach/scale;
  const pumpKpa=q.railKpa+(q.boostRef?Math.max(0,q.boostKpa||0):0);
  return {fuelKgS,lph,gph:lph/3.78541,ccMinEach,ratedCcMin,ratedLbHr:ratedCcMin*f.density*60/453.592,dP,scale,pumpLph:lph*(q.pumpMargin||1),pumpKpa,
    energyW:fuelKgS*f.lhv};
}
return {FUELS,ETHANOL,blend,size};
}
if(typeof module!=='undefined'&&module.exports) module.exports=FuelFactory;
