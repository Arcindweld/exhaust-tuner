/* Pulse sound: hear an exhaust design before it is built.
 *
 * The source is each cylinder's exhaust event, computed: the cylinder pressure at valve opening from
 * a fuel-air cycle, blowdown through the valve (choked, then subsonic), then the piston pushing out
 * the rest. Each pulse steepens on its way down the first pipe (finite-amplitude waves). The source is
 * played through the impulse response of the ACTUAL pipe sections on the Sound tab. That response
 * comes from a plane-wave waveguide: every section has its own length, area and gas temperature, every
 * area step reflects and transmits by its impedance step, a split (dual tips) is a three-way pressure
 * junction, and each open tip reflects the lows inverted and radiates the rest. The tip's mass flow is
 * radiated as a monopole over a hard ground (the microphone on the ground, as the validation
 * recordings are made).
 *
 * Ported and adapted from ECU Lab (https://github.com/DNiev/ecu-lab, src/sim/acoustics.js and
 * src/ui/audio/pulseExhaust.js), MIT licence, Copyright (c) CaribouTuning and Turtle.GTI. ECU Lab
 * guesses its pipe lengths from displacement; here every pipe is the one on the Sound tab, the firing
 * angles are the engine's own (so a cross-plane V8 bank's 90/180/270/180 rhythm comes from the firing
 * order, not from a bank-offset fudge), the response keeps its real gain (not peak-normalised), so a
 * muffler or a cat is heard as quieter, and the absolute level is an estimate in pascals at the mic.
 *
 * Every empirical number is in K below, with where it came from. Limits are listed in LIMITS.
 * Pure JavaScript, no DOM: the page inlines this file, and Node runs its tests (sound/test_pulse_sound.js).
 */
function PulseSoundFactory(){
'use strict';
const R=287.0;                    // J/(kg·K), air and burned gas alike (Heywood uses 287 for both to within 1%)
const LHV=43.4e6;                 // J/kg, gasoline lower heating value (Heywood, Internal Combustion Engine Fundamentals, App. D: 43.0–44.0)
const AFR_ST=14.7;                // stoichiometric air-fuel ratio, gasoline
const P_ATM=101.325;              // kPa

const K={
  // --- the fuel-air cycle that sets the cylinder pressure at exhaust valve opening (estimates) ---
  GAMMA_U:1.30,                   // unburned mixture during compression (Heywood fig. 4-4: 1.3 to 1.35)
  GAMMA_B:1.25,                   // burned gas during expansion (Heywood: 1.2 to 1.3 at expansion temperatures)
  HEAT_TO_GAS:0.70,               // share of the fuel's heat left in the gas: about 0.95 combustion efficiency less 20–25% to the walls
                                  // (Heywood ch. 12). Checked: a 10:1 engine at wide-open throttle lands at 4.5–5.5 bar at valve opening,
                                  // inside the 3.5–6 times manifold pressure ECU Lab quotes for the blowdown (docs/accuracy.md, turbo.js).
  VE_TRAP:0.85,                   // trapped air over ideal at manifold conditions (typical wide-open full-load VE)
  T_INLET:320,                    // K, trapped charge temperature at intake valve close (typical, warm engine)
  ROD:3.4,                        // rod length over crank radius: the page's wave simulation uses rod = 1.7 × stroke
  // --- the exhaust event (ECU Lab ACOUSTIC values) ---
  VALVE_AREA_FRAC:0.13,           // effective exhaust flow area over bore area (valve head 0.36 B, curtain area ≈ 0.8 of the disc)
  VALVE_CD:0.72,                  // valve discharge coefficient
  CAM_RAMP_DEG:62,                // crank degrees to full lift (and the same closing)
  CAM_SHAPE:0.7,                  // flank curvature (below 1: off the seat quickly)
  P_FLOOR:5000,                   // Pa absolute: the waves add linearly here, so a strong rarefaction could otherwise go below vacuum
  PORT_BACK_KPA:4,                // mean port pressure above the barometer at light drive
  PORT_BACK_PER_DRIVE_KPA:30,     // and how much it rises when the system is driven hard
  DRIVE_REF_W:260000,             // exhaust enthalpy flux that reads as fully driven (a 3.5 L at its power peak)
  // --- cycle-to-cycle variation (ECU Lab) ---
COV_FLOOR:0.02, COV_LIGHT_LOAD:0.10,  // CoV of the pressure at valve opening. The light-load part belongs to idle: the Outback recording
                                  // repeats 0.95 from cycle to cycle at 735 rpm (60–250 Hz) but 1.00 at 1,980 and above, so it fades between:
  COV_IDLE_RPM:1000, COV_FADE_RPM:1000,
  WANDER:0.010, WANDER_S:1.7,     // a held engine speed drifts: 1.1–1.4 % measured on the Outback, falling to 1/e in 1.7 s
  COV_PERSISTENCE:0.55,           // lag-one autocorrelation of IMEP in dilute spark ignition, 0.3–0.6
  CYLINDER_SPREAD:0.035,          // fixed cylinder-to-cylinder spread in charge
  LOPE_OVERLAP_MIN_DEG:1.5, LOPE_PER_OVERLAP_DEG:0.013, LOPE_MAX:0.6, LOPE_IDLE_RPM:800, LOPE_FADE_RPM:2000,
  TURBULENCE:0,                   // ECU Lab rides 15% jet turbulence on the flow. Left out: turbulence across the port is not a coherent
                                  // fluctuation of the whole section's mass flow, so as a plane-wave source it came out 20–30 dB too loud.
                                  // Jet hiss is listed under LIMITS instead. Set above 0 to hear it the ECU Lab way.
  TURB_HZ:2000,                   // the turbulence is band-limited to what a pipe carries
  SOURCE_HZ:5000,                 // and the flow itself to 5 kHz (ECU Lab, after engine-sim): the gas in the port cannot change its flow faster
  // --- the pipes (ECU Lab values, per pass) ---
  // wall loss is worked out from each pipe's own bore and gas (Kirchhoff, in lossOf); ECU Lab's 4,000 Hz·m corner took about 8 dB more
  // off 4 kHz over 2.5 m than a steel pipe does
  VALVE_END_REFLECTION:0.6,       // how much of a returning wave the valve end sends back
  TURBINE_END_REFLECTION:0.3,     // the turbine outlet face, when the pipe starts at a turbine (estimate: a rotor passes most of it)
  CAT_KEEP:0.80, CAT_HZ_M:1400,   // a converter: 10–15 dB insertion loss across the mid band
  PACK_HZ:200,                    // a packed (absorptive) muffler body, one pass: about 9 dB at 250 Hz, 14 at 500, 20 at 1,000, typical of a 13 in can.
  PACK_AREA:2,                    // and its perforated core guides the wave: the body reflects like this many times the pipe's area, not like an
                                  // empty box of the whole case. As an empty box with a 1,330 Hz corner the tailpipe behind it rang at
                                  // 400–500 Hz at every speed, 9–21 dB over the Outback recording (docs/SOUND_ROUGHNESS_2026-12-23.md).
  TURBINE_KEEP:0.42, TURBINE_HZ:2333, TURBINE_L:0.15,  // a turbine ahead of the pipe: what survives one pass and its corner (700 Hz·m over 0.3 m)
  END_FLOW_LOSS:1,                // the open end's flow loss (1: the quasi-steady value; 0: none, the end rings freely)
  STEP_FLOW_LOSS:1,               // the same at every change of bore and merge (1: Borda-Carnot; 0: none)
  FLOW_FRICTION:0.03, FLOW_CORNER:2.5, FLOW_MACH_STEP:0.02, // mean flow damps every section
  IR_MAX_S:0.45, IR_FLOOR_DB:-70,
  OVERSAMPLE:4,                   // the waveguide runs at 4× the audio rate: 3.4 mm length resolution at 44.1 kHz and 600 m/s
  SHOCK_MIN_STEP:0.2,             // the steepest a steepened front may get, in samples
  // --- flow roughness: the broadband part of a real exhaust, carried by the gas leaving the tip ---
  // Fitted to a real car, not taken from a jet-noise law: on the fixed-gain 2004 Outback recording the part of the sound that does NOT
  // repeat from cycle to cycle follows this model's own tip gas speed to the power 1.5 (sound pressure) at 735 to 3,550 rpm, no load
  // (docs/SOUND_ROUGHNESS_2026-12-23.md). Under load it is carried on by the same law and has not been checked against a recording.
  ROUGH:0.030, ROUGH_EXP:1.5,       // Pa at 1 m from a 1 m² opening at 1 m/s; exponent of the gas speed
  ROUGH_LO:500, ROUGH_HI:8500, ROUGH_TILT_DB:-1.3,   // band, Hz, and slope per octave (the recording's 1 to 8 kHz octaves)
  ROUGH_DECAY:2,                  // the eddies outlive the pulse that made them: decay time = this × pipe diameter / gas speed
  // --- radiation and the space ---
  GROUND:2,
  T_AMB:293.15,                   // K, outside air                       // pressure doubling on a hard ground plane (microphone on the ground)
  END_CORR:0.6133                 // open-end correction × radius (Levine & Schwinger), the same the page's pipe modes use
};
const LIMITS=[
  'Absolute level is an estimate: the source strength rests on a fuel-air cycle with a fixed 70% of the fuel heat left in the gas, and the radiation on a monopole over hard ground.',
  'Plane waves only, as the page’s pipe-mode calculation: a muffler body is a plain expansion chamber of the area entered (no baffles, perforates or Helmholtz necks inside it), a packed body adds a lowpass, a cat adds a fixed loss. Above the first cross mode of a wide box (about 1.84 c ÷ π D) the real box behaves differently.',
  'Without a header entered, all cylinders feeding the pipe enter it at the start of the first section. With one, each cylinder has its own primary (equal or unequal), optionally paired into secondaries (4-2-1, tri-Y), meeting in a plain junction: merge-collector geometry (cone angles, spikes) is not resolved.',
  'The rough, breathy part follows the gas speed at the tip by a law fitted to one real car (a 2004 Outback, no load, 735 to 3,550 rpm); under load it is carried on unchecked. Shell (breakout) noise, induction noise and mechanical noise are not included, except an optional turbo or supercharger tone.',
  'The space is generic: ground only, or a synthetic reverberant tail for an open lot or a shop, not a measured room.'
];

// ---------- small helpers ----------
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function rng(seed){ let s=(seed>>>0)||1; return ()=>{ s^=s<<13; s>>>=0; s^=s>>>17; s^=s<<5; s>>>=0; return s/4294967296; }; }
function gauss(r){ let u=0,v=0; while(u===0) u=r(); while(v===0) v=r(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }
function cylVol(thDeg,vc,vs,rod){ const t=thDeg*Math.PI/180, s=Math.sin(t); return vc+vs/2*(rod+1-Math.cos(t)-Math.sqrt(Math.max(0,rod*rod-s*s))); }
const tempOfC=c=>(c/20.05)**2;    // K, the page's speed of sound: c = 20.05 √T

// ---------- the cylinder at exhaust valve opening ----------
// q: vd m³ (one cylinder), cr, evo (° before BDC), mapKpa (absolute), fuel (true = fired), lambda
function evoState(q){
  const vd=q.vd, cr=Math.max(1.5,q.cr), vc=vd/(cr-1), lam=q.lambda>0?q.lambda:1;
  const ma=K.VE_TRAP*q.mapKpa*1000*vd/(R*K.T_INLET);
  const p2=q.mapKpa*Math.pow(cr,K.GAMMA_U);                                  // kPa at TDC, compressed from BDC
  const mf=q.fuel?ma/(lam*AFR_ST):0;
  // a rich mixture releases no more heat than the air can burn (fuel past stoichiometric is charged nothing)
  const Q=Math.min(mf,ma/AFR_ST)*LHV*K.HEAT_TO_GAS;
  const p3=p2+(K.GAMMA_B-1)*Q/vc/1000;                                       // kPa, heat added at TDC (constant volume)
  const vevo=cylVol(180-q.evo,vc,vd,K.ROD);
  const pevo=p3*Math.pow(vc/vevo,q.fuel?K.GAMMA_B:K.GAMMA_U);
  const m=ma+mf, T=pevo*1000*vevo/(m*R);
  return {vc,vd,ma,mf,m,p2,p3,pevo,T,vevo,Q};
}

// ---------- one exhaust event: filling and emptying through the valve, sample by sample ----------
// After ECU Lab's exhaustEvent (blowdown along the cam flank, choked then subsonic, then the piston's push), with the energy kept
// properly when gas flows BACK in: the gas that comes in is exhaust at the port temperature and mixes with the charge, so on a closed
// throttle the cylinder is not credited with cold, dense air it never had. Leaving gas expands isentropically; the piston compresses
// what is trapped; the walls are adiabatic over the event. The valve does not flow into an infinite room: it flows into the first
// pipe, whose characteristic impedance Z = c / A (pressure per unit mass flow, for a plane wave) raises the port pressure while gas
// leaves and lowers it while gas is drawn back, ṗ_port = p_back ± Z·ṁ. That is what holds a closed throttle's backflow (and the
// piston's subsonic push) to what the pipe can actually supply; a choked blowdown does not feel it. The reflections that come back
// later are the pipe system's, in its impulse response.
// g: {vd,vc,rod,valveArea,gamma,openDeg,closeDeg,portK,Zport}; returns {flow kg/s out of the port (negative = back in), jet Mach}
function exhaustEvent(g,evoKpa,cylK,rpm,sr,backKpa){
  const gm=g.gamma, openDeg=g.openDeg, span=Math.max(1,g.closeDeg-openDeg);
  const degPerSample=6*clamp(rpm,60,20000)/sr, n=Math.max(2,Math.ceil(span/degPerSample));
  const flow=new Float32Array(n), jet=new Float32Array(n);
  const pb=Math.max(1,backKpa)*1000, tb=Math.max(300,g.portK);
  let th=openDeg, V=cylVol(th,g.vc,g.vd,g.rod), T=Math.max(300,cylK), m=Math.max(1,evoKpa)*1000*V/(R*T);
  const crit=Math.pow(2/(gm+1),gm/(gm-1)), choked=Math.sqrt(gm)*Math.pow(2/(gm+1),(gm+1)/(2*(gm-1)));
  const fc=2*gm/(gm-1), mc=2/(gm-1), invG=1/gm, dt=1/sr;
  const through=r=>r<=crit?choked:Math.sqrt(Math.max(0,fc*(Math.pow(r,2*invG)-Math.pow(r,(gm+1)*invG))));
  for(let i=0;i<n;i++){
    const into=th-openDeg, ramp=clamp(Math.min(into,span-into)/K.CAM_RAMP_DEG,0,1);
    const lift=ramp>=1?1:Math.pow((1-Math.cos(Math.PI*ramp))/2,K.CAM_SHAPE);
    const area=g.valveArea*K.VALVE_CD*lift;
    // the piston moves first: the trapped gas is compressed (or expanded) isentropically
    const vN=cylVol(th+degPerSample,g.vc,g.vd,g.rod), T1=T*Math.pow(V/vN,gm-1), p1=m*R*T1/vN;
    // orifice flow with the port pressure the flow itself makes: solve ṁ = orifice(p1, p_back + Z ṁ) by bisection
    const orf=pd=>pd<=p1?area*p1*through(pd/p1)/Math.sqrt(R*T1):-area*pd*through(p1/pd)/Math.sqrt(R*tb);
    const Z=g.Zport||0, m0=orf(pb);
    let md=m0, mach=0;
    if(Z>0&&m0!==0){ let lo=Math.min(0,m0), hi=Math.max(0,m0); for(let it=0;it<18;it++){ const mid=(lo+hi)/2; if(mid-orf(pb+Z*mid)>0) hi=mid; else lo=mid; } md=(lo+hi)/2; }
    const pport=pb+Z*md;
    if(md>=0){ const r=Math.min(1,pport/p1); mach=r<=crit?1:Math.sqrt(mc*Math.max(0,Math.pow(1/r,(gm-1)*invG)-1));
      md=Math.min(md,Math.max(0,m-m*Math.pow(pb/p1,invG))/dt);       // no further than level with the port
      const m2=m-md*dt; T=T1*Math.pow(m2/m,gm-1); m=m2; }
    else {
      md=Math.max(md,-Math.max(0,pb-p1)*vN/(gm*R*tb)/dt);                       // inflow mixes in at the port temperature, up to the port's pressure
      const dm=-md*dt, m2=m+dm; T=(m*T1+gm*dm*tb)/m2; m=m2; }
    flow[i]=md; jet[i]=md>0?mach:0; V=vN; th+=degPerSample;
  }
  return {flow,jet};
}

// two one-pole lowpasses in series (a smooth 12 dB/octave roll-off), padded so the tail is kept
function lowpass2(x,hz,sr){
  const pad=Math.ceil(sr/hz*4), y=new Float32Array(x.length+pad), p=Math.exp(-2*Math.PI*hz/sr); let a=0,b=0;
  for(let i=0;i<y.length;i++){ const v=i<x.length?x[i]:0; a=v+p*(a-v); b=a+p*(b-a); y[i]=b; }
  return y;
}
// ---------- finite-amplitude steepening down the first two sections (ECU Lab steepenPulse) ----------
function steepen(flow,runs,c,gm,rho,sr){
  const n=flow.length, out=new Float32Array(n), at=new Float64Array(n), beta=(gm+1)/2;
  let last=-Infinity;
  for(let i=0;i<n;i++){
    let early=0;
    for(const [L,A] of runs){ const u=flow[i]/(rho*A); early+=L/c-L/Math.max(c*0.2,c+beta*u); }
    at[i]=Math.max(i-early*sr,last+K.SHOCK_MIN_STEP); last=at[i];
  }
  let k=0;
  for(let j=0;j<n;j++){
    while(k<n-2&&at[k+1]<j) k++;
    const sp=at[k+1]-at[k], f=sp>0?clamp((j-at[k])/sp,0,1):0;
    out[j]=j<at[0]?0:flow[k]+f*(flow[k+1]-flow[k]);
  }
  return out;
}

// ---------- the pipe system's impulse responses (waveguide on a network of tubes) ----------
// sys: {trunk:[{L m, A m², c m/s, kind}], split:{a:[...],b:[...]}|null, turbo:bool, mdot kg/s mean through the system,
//       branch:{at m along the trunk, L, A, c}|null (a closed side branch against drone; with a crossover, one on each bank),
//       header:{prim:[{L,A,c}] one per injection (cylinder), stages:[{groups:[[i,j],...], secs:[[{L,A,c},...] per group]}],
//               tree:{in:[cylinder index or another {in, secs}...], secs:[{L,A,c}...]} instead of stages: pipes joining as many times as there are}|null}
// Every tube is a pair of delay lines between two nodes. Nodes: a valve end (reflects, and is where flow enters), a junction of any
// number of tubes (pressure scattering by admittance A·c, which is A/ρc at one pressure), or an open tip (lows reflected inverted, the
// rest radiated as ṁ = A (p⁺ − p⁻)/c). Entering flow ṁ makes p = c ṁ / A in its tube. One response per valve end: the path from each
// cylinder to the tip is its own when the primaries differ.
function buildNet(sys){
  const tubes=[], nodes=[], valves=[];
  const node=(type,extra)=>{ nodes.push(Object.assign({type,ends:[]},extra||{})); return nodes.length-1; };
  const tube=(s,a,b,share)=>{ tubes.push({s:Object.assign({kind:'pipe'},s),a,b,share}); const t=tubes.length-1; nodes[a].ends.push([t,'a']); nodes[b].ends.push([t,'b']); return t; };
  const core=(s,i,list)=>{ if(s.kind!=='pack') return s; const n=[list[i-1],list[i+1]].filter(x=>x&&x.kind!=='pack').map(x=>x.A);
    return n.length?Object.assign({},s,{A:Math.min(s.A,K.PACK_AREA*Math.max(...n))}):s; };
  // br: a dead-end side branch {at m along the list, L, A, c}: a tube to a node with nothing else on it, which sends every wave back as it
  // came, the closed end. It is put where a pipe section holds that point, else at the end of the body that does
  const chain=(list,from,share,br)=>{ let at=from, x=0, put=!br; const step=s=>{ const nx=node('junction'); tube(s,at,nx,share); at=nx; }, hang=()=>{ tube({L:br.L,A:br.A,c:br.c,kind:'pipe'},at,node('junction'),0); put=true; };
    list.map(core).forEach(s=>{ const cut=put?0:br.at-x; x+=s.L; if(!put&&cut<s.L){ if(s.kind==='pipe'&&cut>0.03&&s.L-cut>0.03){ step(Object.assign({},s,{L:cut})); hang(); step(Object.assign({},s,{L:s.L-cut})); } else if(s.kind==='pipe'&&cut<=0.03&&at!==from){ hang(); step(s); } else { step(s); hang(); } } else step(s); });
    return at; };
  const long=l=>l.reduce((a,s)=>a+s.L,0);
  const nInj=sys.header?sys.header.prim.length:1;
  // two banks joined by a crossover: each bank's primaries and line run to the joint, then each side has its own way out.
  // An X is one junction of the four pipes; an H two, with its own cross tube between them
  if(sys.xo&&sys.header){ const X=sys.xo, nc=nInj, ends=[0,1].map(b=>{ const fin=node('junction');
      X.groups[b].forEach(k=>{ const v=node('valve',{inj:k}); valves.push(v); const e=node('junction'); tube(sys.header.prim[k],v,e,1/nc); mergeInto(e,fin); }); return chain(X.pre[b],fin,X.groups[b].length/nc,sys.branch&&sys.branch.at<long(X.pre[b])?sys.branch:null); });
    if(X.type==='x'){ mergeInto(ends[1],ends[0]); ends[1]=ends[0]; } else tube(X.tube,ends[0],ends[1],0);
    const at=[0,1].map(b=>chain(X.post[b],ends[b],0.5,sys.branch&&sys.branch.at>=long(X.pre[b])?Object.assign({},sys.branch,{at:sys.branch.at-long(X.pre[b])}):null)); at.forEach(n=>{ nodes[n].type='open'; });
    valves.sort((a,b)=>nodes[a].inj-nodes[b].inj);
    return {tubes,nodes:nodes.map((n,i)=>Object.assign(n,{i})).filter(n=>!n.dead),valves,tips:at,nInj}; }
  let start;
  if(sys.header){
    const H=sys.header, nc=H.prim.length, fin=node('junction');
    const ends=H.prim.map((s,k)=>{ const v=node('valve',{inj:k}); valves.push(v); const e=node('junction'); tube(s,v,e,1/nc); return e; });
    if(H.tree){ const grow=b=>{ const m=node('junction'); let n=0; b.in.forEach(x=>{ if(typeof x==='number'){ mergeInto(ends[x],m); n++; } else { const r=grow(x); mergeInto(r.end,m); n+=r.n; } }); return {end:b.secs&&b.secs.length?chain(b.secs,m,n/nc):m,n}; }; mergeInto(grow(H.tree).end,fin); }
    else if(H.stages&&H.stages.length){
      // one stage of grouping (4-2-1, tri-Y): each group's primaries meet, run down that group's own secondary, then all meet
      const st=H.stages[0];
      st.groups.forEach((g,gi)=>{ const m=node('junction'); g.forEach(k=>{ mergeInto(ends[k],m); }); const e=chain(st.secs[gi]||[],m,g.length/nc); mergeInto(e,fin); });
      H.prim.forEach((_,k)=>{ if(!st.groups.some(g=>g.indexOf(k)>=0)) mergeInto(ends[k],fin); });
    } else ends.forEach(e=>mergeInto(e,fin));
    start=fin;
  } else { start=node('valve',{inj:0}); valves.push(start); }
  function mergeInto(a,b){ if(a===b) return; nodes[a].ends.forEach(([t,w])=>{ tubes[t][w]=b; nodes[b].ends.push([t,w]); }); nodes[a].ends=[]; nodes[a].dead=true; }
  if(sys.turbo) start=chain([{L:K.TURBINE_L,A:sys.trunk[0].A,c:sys.trunk[0].c,kind:'turbine'}],start,1);
  let end=chain(sys.trunk,start,1,sys.branch||null);
  const tipsAt=[];
  if(sys.split){ const ea=chain(sys.split.a,end,0.5), eb=chain(sys.split.b,end,0.5); tipsAt.push(ea,eb); } else tipsAt.push(end);
  tipsAt.forEach(n=>{ nodes[n].type='open'; });
  return {tubes,nodes:nodes.map((n,i)=>Object.assign(n,{i})).filter(n=>!n.dead),valves,tips:tipsAt,nInj};
}
// The network as a time-stepped machine, at OVERSAMPLE × the audio rate. Each tube carries a forward and a backward travelling
// pressure wave in circular buffers; a write lands at a (possibly fractional) delay ahead, so a tube can carry a wave whose crest
// travels faster than its base (steepening). Loss per pass: a one-pole lowpass and a keep factor, both retuned by the mean flow.
function makeNet(sys,sr,o){
  o=o||{};
  const os=K.OVERSAMPLE, fs=sr*os, net=buildNet(sys);
  const pAbs=(sys.pAbsKpa||P_ATM)*1000;
  net.tips.forEach(n=>{ const t=net.tubes[net.nodes.find(x=>x.i===n).ends[0][0]]; t.s=Object.assign({},t.s,{L:t.s.L+K.END_CORR*Math.sqrt(t.s.A/Math.PI)}); t.tip=true; });
  const T=net.tubes.map(t=>({s:t.s,share:t.share,tip:!!t.tip,Y:t.s.A*t.s.c,D:Math.sqrt(4*t.s.A/Math.PI),rho:pAbs/(R*tempOfC(t.s.c)),
    lpR:0,lpL:0,aR:0,aL:0,lastF:-1e9,lastV:0,lastB:-1e9,steep:false}));
  const lossOf=(q,md,pipeMach)=>{
    const s=q.s, mach=md*q.share/(q.rho*s.A*s.c);
    // viscous and thermal wall loss of a plane wave (Kirchhoff): exp(−α L), α = √(π f ν) / (c a) · (1 + (γ−1)/√Pr), which grows as √f.
    // Carried as a flat part (its value at 100 Hz) and a one-pole whose loss is right at 3 kHz.
    const tk=tempOfC(s.c), nu=1.458e-6*Math.pow(tk,1.5)/(tk+110.4)/q.rho, al=f=>Math.sqrt(Math.PI*f*nu)/(s.c*q.D/2)*(1+0.33/Math.sqrt(0.7));
    const wall=3000/Math.sqrt(Math.max(1e-6,Math.exp(2*(al(3000)-al(100))*s.L)-1));
    let keep=Math.exp(-al(100)*s.L)*Math.exp(-K.FLOW_FRICTION*mach*s.L/q.D), extraHz=Infinity;
    if(s.kind==='cat'){ keep*=K.CAT_KEEP; extraHz=K.CAT_HZ_M/Math.max(0.05,s.L); }
    else if(s.kind==='pack') extraHz=K.PACK_HZ;
    else if(s.kind==='turbine'){ keep*=K.TURBINE_KEEP; extraHz=K.TURBINE_HZ; }
    const graze=Number.isFinite(extraHz)?Math.max(mach,pipeMach):mach;
    const corner=Math.min(wall,extraHz)/(1+K.FLOW_CORNER*graze);
    return {keep,pole:Math.exp(-2*Math.PI*Math.min(corner,fs*0.45)/fs),mach};
  };
  const setFlow=md=>{ md=Math.max(0,md||0);
    const pm=Math.max(0,...T.filter(q=>q.s.kind==='pipe'&&q.share>=(sys.xo?0.499:0.999)).map(q=>md*q.share/(q.rho*q.s.A*q.s.c)));
    T.forEach(q=>{ const l=lossOf(q,md,pm); q.keep=l.keep; q.pole=l.pole; q.mach=l.mach; }); };
  setFlow(sys.mdot);
  // delays: the travel time less each pass's filter lag (p/(1−p) samples), and at a tip half the open end's lag, so every section
  // still rings at its own length (checked against the page's pipe modes)
  T.forEach(q=>{ let lag=q.pole/(1-q.pole);
    if(q.tip){ const rr=Math.sqrt(q.s.A/Math.PI), op=Math.exp(-2*Math.PI*Math.min(fs*0.45,0.6*q.s.c/(2*Math.PI*rr))/fs); lag+=op/(1-op)/2; }
    q.delay=Math.max(1,Math.round(q.s.L/q.s.c*fs-lag)); q.N=Math.ceil(q.delay*1.6)+4; q.R=new Float64Array(q.N); q.Lb=new Float64Array(q.N); });
  const nodes=net.nodes.map(n=>({type:n.type,inj:n.inj,ends:n.ends.map(([t,w])=>({t:T[t],w,m:0,r:0,sg:1,Z:T[t].rho*T[t].s.c/T[t].s.A})),openLp:0,lastM:0,openPole:0}));
  nodes.forEach(n=>{ const sA=n.ends.reduce((a,e)=>a+e.t.s.A,0); if(n.ends.length>1) n.ends.forEach(e=>{ e.sg=e.t.s.A/Math.max(1e-9,sA-e.t.s.A); });
    n.sY=n.ends.reduce((a,e)=>a+e.t.Y,0);
    if(n.type==='open'){ const tb=n.ends[0].t, rr=Math.sqrt(tb.s.A/Math.PI); n.openPole=Math.exp(-2*Math.PI*Math.min(fs*0.45,0.6*tb.s.c/(2*Math.PI*rr))/fs); } });
  const valves=nodes.filter(n=>n.type==='valve'), tips=nodes.filter(n=>n.type==='open');
  // every pipe steepens the wave going out through it, not only the one the valve blows into (when asked)
  if(o.steepen) T.forEach(q=>{ if(q.s.kind==='pipe') q.steep=true; });
  let step=0;
  // write v into a tube leaving end w ('a' = forward), d samples ahead; a steepening tube moves a crest ahead by its own speed
  const write=(q,w,v,d)=>{
    if(w==='a'){
      if(q.steep){ const u=v/(q.rho*q.s.c), beta=(1.25+1)/2, c=q.s.c;
        const dd=q.s.L*fs*(1/Math.max(c*0.2,c+beta*u)), t=Math.max(step+Math.min(q.N-2,Math.max(1,dd-(q.s.L/c*fs-q.delay))),q.lastF+K.SHOCK_MIN_STEP);
        // the wave is reshaped, not re-added: every slot between the last arrival and this one takes the value between the two, so a
        // front that bunches up keeps its height and a stretched tail has no holes in it
        const t0=Math.max(q.lastF,step), v0=q.lastV; for(let k=Math.floor(t0)+1;k<=t;k++) q.R[k%q.N]=v0+(v-v0)*clamp((k-t0)/Math.max(1e-9,t-t0),0,1);
        q.lastF=t; q.lastV=v; }
      else q.R[(step+d)%q.N]+=v;
    } else q.Lb[(step+d)%q.N]+=v;
  };
  // one step: arrivals, then every node; valve(n, pIn) returns the wave the valve end sends back into its tube
  const outs=tips.map(()=>0);
  function advance(valve){
    for(const q of T){ const j=step%q.N, r=q.R[j], l=q.Lb[j]; q.R[j]=0; q.Lb[j]=0;
      q.lpR=r+q.pole*(q.lpR-r); q.lpL=l+q.pole*(q.lpL-l); q.aR=q.lpR*q.keep; q.aL=q.lpL*q.keep; }
    // a tube's delay counts from the write: arrivals at step+delay were written at step
    for(const n of nodes){
      const e0=n.ends[0];
      if(n.type==='valve'){ const q=e0.t, pin=e0.w==='a'?q.aL:q.aR; write(q,e0.w==='a'?'a':'b',valve(n,pin),q.delay); }
      else if(n.type==='open'){ const q=e0.t, inc=e0.w==='b'?q.aR:q.aL;
        n.openLp=inc+n.openPole*(n.openLp-inc);
        // gas moving through the end takes energy from the wave: going out it leaves as a jet that is not recovered, coming in it
        // separates round the rim. Quasi-steady, the reflection falls to (1 − M)/(1 + M) of itself, M the gas speed at that instant
        const mE=Math.min(0.9,K.END_FLOW_LOSS*Math.abs(n.lastM)/(q.rho*q.s.A*q.s.c)), ref=n.openLp*(1-mE)/(1+mE);
        write(q,e0.w==='b'?'b':'a',-ref,q.delay);
        const mTip=q.s.A/q.s.c*(inc+ref); outs[tips.indexOf(n)]=(mTip-n.lastM)*fs; n.lastM=mTip; if(o.tipFlow) o.tipFlow[tips.indexOf(n)]=mTip; }
      else {
        // a change of bore: gas jetting from a pipe into more room loses (1 − σ)² of its ½ρu² (Borda-Carnot), gas drawn from more room
        // into a pipe about half of (1 − σ); σ the area ratio, u the speed in the pipe at that instant. Each such end carries that as a
        // resistance in series with its own impedance, so the junction can only take energy out
        let num=0, den=0; for(const e of n.ends){ const q=e.t, a=e.w==='b'?q.aR:q.aL;
          e.r=e.sg<0.9?K.STEP_FLOW_LOSS*(e.m>0?(1-e.sg)*(1-e.sg):0.5*(1-e.sg))*q.rho*Math.abs(e.m)/(2*q.s.A*q.s.A):0;   // e.m: m³/s into the junction
          const g=1/(e.Z+e.r); num+=2*a*g; den+=g; }
        const pJ=num/den;
        for(const e of n.ends){ const q=e.t, a=e.w==='b'?q.aR:q.aL; e.m=(2*a-pJ)/(e.Z+e.r); write(q,e.w==='b'?'b':'a',a-e.m*e.Z,q.delay); } }
    }
    step++;
    return outs;
  }
  return {fs,os,T,nodes,valves,tips,advance,setFlow,nInj:net.nInj,energy:()=>{ let e=0; for(const q of T){ e=Math.max(e,Math.abs(q.lpR),Math.abs(q.lpL)); for(let j=0;j<q.N;j++) e=Math.max(e,Math.abs(q.R[j]),Math.abs(q.Lb[j])); } return e; }};
}
// impulse responses: flow entering at each valve end in turn, the valve end reflecting by VALVE_END_REFLECTION
function impulseResponses(sys,sr){
  const per=[]; let mach=null, nInj=1;
  for(let inj=0;;inj++){
    const N=makeNet(sys,sr), fs=N.fs, os=N.os; nInj=N.nInj; if(inj>=nInj) break; mach=N.T.map(q=>q.mach);
    const rEnd=(sys.turbo&&!sys.header)?K.TURBINE_END_REFLECTION:K.VALVE_END_REFLECTION;
    const nMax=Math.round(K.IR_MAX_S*fs), floor=Math.pow(10,K.IR_FLOOR_DB/20), outs=N.tips.map(()=>new Float64Array(nMax));
    let mx=0; N.tips.forEach(n=>{ mx=Math.max(mx,n.ends[0].t.s.A/n.ends[0].t.s.c); });
    let peak=0, len=nMax;
    for(let t=0;t<nMax;t++){
      if(t>0&&(t&511)===0&&peak>0&&4*N.energy()*mx*fs<peak*floor){ len=t; break; }
      const o=N.advance((n,pin)=>(t===0&&n.inj===inj?n.ends[0].t.s.c/n.ends[0].t.s.A*os:0)+rEnd*pin);   // × os: one audio sample of flow is os waveguide samples
      o.forEach((d,k)=>{ outs[k][t]=d; if(Math.abs(d)>peak) peak=Math.abs(d); });
    }
    per.push({tips:decimate(outs,len,os),len:Math.ceil(len/os)});
  }
  return {per,mach,nInj};
}
// back to the audio rate: windowed-sinc lowpass at 0.45 × the audio rate, then every os-th sample
function decimate(outs,len,os){
  const taps=16*os+1, h=new Float64Array(taps), fcN=0.45/os; let hs=0;
  for(let i=0;i<taps;i++){ const x=i-(taps-1)/2, w=0.42-0.5*Math.cos(2*Math.PI*i/(taps-1))+0.08*Math.cos(4*Math.PI*i/(taps-1));
    h[i]=(x===0?2*fcN:Math.sin(2*Math.PI*fcN*x)/(Math.PI*x))*w; hs+=h[i]; }
  for(let i=0;i<taps;i++) h[i]/=hs;
  const nOut=Math.max(2,Math.ceil(len/os)), half=(taps-1)/2;
  return outs.map(o=>{ const r=new Float32Array(nOut);
    for(let j=0;j<nOut;j++){ const c=j*os; let a=0; for(let i=0;i<taps;i++){ const k=c+i-half; if(k>=0&&k<len) a+=h[i]*o[k]; } r[j]=a; }
    return r; });
}
// one response (the first valve end's), as before
function impulseResponse(sys,sr){ const r=impulseResponses(sys,sr); return {tips:r.per[0].tips,mach:r.mach,len:r.per[0].len}; }

// ---------- FFT convolution (radix-2, in place) ----------
function fft(re,im,inv){
  const n=re.length;
  for(let i=1,j=0;i<n;i++){ let b=n>>1; for(;j&b;b>>=1) j^=b; j^=b; if(i<j){ let t=re[i];re[i]=re[j];re[j]=t; t=im[i];im[i]=im[j];im[j]=t; } }
  for(let len=2;len<=n;len<<=1){ const a=(inv?2:-2)*Math.PI/len, wr=Math.cos(a), wi=Math.sin(a);
    for(let i=0;i<n;i+=len){ let cr=1,ci=0;
      for(let j=0;j<len/2;j++){ const ur=re[i+j],ui=im[i+j], k=i+j+len/2, vr=re[k]*cr-im[k]*ci, vi=re[k]*ci+im[k]*cr;
        re[i+j]=ur+vr; im[i+j]=ui+vi; re[k]=ur-vr; im[k]=ui-vi; const t=cr*wr-ci*wi; ci=cr*wi+ci*wr; cr=t; } } }
  if(inv) for(let i=0;i<n;i++){ re[i]/=n; im[i]/=n; }
}
// add conv(x[x0..x1), h) into y starting at x0
function convAdd(x,x0,x1,h,y){
  const nx=x1-x0, nh=h.length; if(nx<=0||nh<=0) return;
  let N=1; while(N<nx+nh-1) N<<=1;
  const ar=new Float64Array(N), ai=new Float64Array(N), br=new Float64Array(N), bi=new Float64Array(N);
  for(let i=0;i<nx;i++) ar[i]=x[x0+i]; for(let i=0;i<nh;i++) br[i]=h[i];
  fft(ar,ai,false); fft(br,bi,false);
  for(let i=0;i<N;i++){ const r=ar[i]*br[i]-ai[i]*bi[i], m=ar[i]*bi[i]+ai[i]*br[i]; ar[i]=r; ai[i]=m; }
  fft(ar,ai,true);
  const lim=Math.min(N,y.length-x0); for(let i=0;i<lim;i++) y[x0+i]+=ar[i];
}
function convolve(x,h,block){
  const y=new Float64Array(x.length); const B=block||Math.max(4096,1<<Math.ceil(Math.log2(h.length)));
  for(let s=0;s<x.length;s+=B) convAdd(x,s,Math.min(x.length,s+B),h,y);
  return y;
}

// ---------- a generic space (synthetic, not measured) ----------
const SPACES={
  off:null,
  lot:{name:'Open lot (building wall nearby)',t60:0.45,secs:0.55,wet:0.22,early:[[7,0.35],[13,0.22],[23,0.15]]},   // ECU Lab SPACE, less its ground bounce (the mic is on the ground)
  shop:{name:'Shop or garage',t60:1.1,secs:1.4,wet:0.38,early:[[5,0.5],[9,0.42],[14,0.35],[21,0.3],[29,0.22]]}  // estimate: a block-wall shop, RT60 about 1 s
};
function spaceIR(kind,sr,seed){
  const sp=SPACES[kind]; if(!sp) return null;
  const n=Math.round(sp.secs*sr), h=new Float64Array(n), r=rng(seed||7);
  h[0]=1;
  sp.early.forEach(([ms,g])=>{ const k=Math.round(ms/1000*sr); if(k<n) h[k]+=g; });
  // the reverberant tail: decaying noise, scaled so its energy is wet² of the direct sound's
  let lp=0; const pole=Math.exp(-2*Math.PI*4000/sr), start=Math.round(0.012*sr), tail=new Float64Array(n); let e=0;
  for(let i=start;i<n;i++){ const t=i/sr, env=Math.pow(10,-3*t/sp.t60), w=r()*2-1; lp=w+pole*(lp-w); tail[i]=env*lp; e+=tail[i]*tail[i]; }
  const k=sp.wet/Math.sqrt(e||1); for(let i=start;i<n;i++) h[i]+=k*tail[i];
  return h;
}

// ---------- the whole render ----------
// q: {sr, seconds, cycle (720 or 360), angles:[firing angles of the cylinders on this pipe], cylTotal, ccTotal (cm³), bore mm|null,
//     cr, evo (° BBDC), evc (° ATDC, 4-stroke), twoStroke, overlap (°), plan:{mode:'hold',rpm}|{mode:'sweep',from,to},
//     load:'idle'|'part'|'wot'|'overrun', boostKpa (gauge, 0 NA), lambda, sys:{trunk,split,turbo}, micM, space, seed,
//     tone:{hz:(rpm)=>Hz | k,cap, level Pa | relDb}|null, header (see impulseResponses), mapKpa (overrides the load's), progress(fraction) }
// ---------- flow roughness at a tip: noise whose strength follows the gas speed there, pulse by pulse ----------
// The noise is white, band-limited and tilted; its strength at each instant is ROUGH · √A · u^ROUGH_EXP, with the eddies of each pulse
// dying away over ROUGH_DECAY diameters of travel rather than at once.
const roughFilt=(()=>{ const m={}; return sr=>{ if(m[sr]) return m[sr];
  const N=1024, re=new Float64Array(N), im=new Float64Array(N), hi=Math.min(K.ROUGH_HI,0.45*sr); let e=0;
  for(let i=0;i<=N/2;i++){ const f=i*sr/N, oc=Math.log2(Math.max(f,1)/1000);
    const a=f<=0?0:Math.pow(10,(K.ROUGH_TILT_DB-3.0103)*oc/20)/Math.sqrt((1+Math.pow(K.ROUGH_LO/f,6))*(1+Math.pow(f/hi,6)));
    re[i]=a; if(i>0&&i<N/2) re[N-i]=a; }
  fft(re,im,true); const h=new Float64Array(513);
  for(let i=0;i<513;i++){ const k=i-256; h[i]=re[(k+N)%N]*(0.5+0.5*Math.cos(Math.PI*k/257)); e+=h[i]*h[i]; }
  for(let i=0;i<513;i++) h[i]/=Math.sqrt(e);
  return m[sr]=h; }; })();
function roughness(m,tube,n,sr,seed){
  const A=tube.s.A, r=rng(seed), w=new Float64Array(n+256), amp=new Float64Array(n), g=K.ROUGH*Math.sqrt(A);
  let s2=0; for(let i=0;i<n;i++){ const u=m[i]/(tube.rho*A); s2+=u*u; } const uRms=Math.sqrt(s2/Math.max(1,n));
  const tau=K.ROUGH_DECAY*tube.D/Math.max(1,uRms), p=tau>0?Math.exp(-1/(tau*sr)):0; let e=0;
  for(let i=0;i<n;i++){ const u=Math.abs(m[i]/(tube.rho*A)), v=Math.pow(u,2*K.ROUGH_EXP); e=v+p*(e-v); amp[i]=g*Math.sqrt(e); }
  for(let i=0;i<w.length;i++) w[i]=gauss(r);
  const v=convolve(w,roughFilt(sr)); for(let i=0;i<n;i++) amp[i]*=v[i+256];
  return amp;
}
function renderPipe(q){
  const sr=q.sr||44100, n=Math.round((q.seconds||4)*sr);
  const nc=q.angles.length, cyc=q.cycle||720, vd=q.ccTotal*1e-6/q.cylTotal;
  let B=q.bore>0?q.bore/1000:null; if(!B){ const S=Math.cbrt(vd*4/(Math.PI*1.44)); B=1.2*S; }
  const cr=Math.max(1.5,q.cr), vc=vd/(cr-1);
  const openDeg=180-q.evo, closeDeg=q.twoStroke?180+q.evo:360+(Number.isFinite(q.evc)?q.evc:10);
  const loads={idle:{map:35,fuel:true,lambda:1.0,th:0},part:{map:60,fuel:true,lambda:1.0,th:0.5},wot:{map:P_ATM,fuel:true,lambda:0.88,th:1},overrun:{map:65,fuel:false,lambda:1,th:0}};
  // 65 kPa on the fuel cut is fitted, not a manifold reading (closed throttles read 25 to 35): the 2004 Outback coming off the gas at
  // 2,925 rpm is 1.5 dB over its own no-load hold at 40-250 Hz, and 25 kPa here gave 7; bleed air and the ECU's fuel tail-off are not modelled
  const L=loads[q.load]||loads.wot;
  const mapKpa=q.mapKpa>0?q.mapKpa:L.map+(q.load==='wot'?Math.max(0,q.boostKpa||0):0);   // a measured or calibrated manifold pressure wins
  const st=evoState({vd,cr,evo:q.evo,mapKpa,fuel:L.fuel,lambda:q.lambda>0?q.lambda:L.lambda});
  // a closed-cycle model (induction/cycle.js) can supply the cylinder at exhaust opening instead of the fuel-air estimate
  if(L.fuel&&q.evoOverride&&q.evoOverride.kPa>0&&q.evoOverride.K>0){ st.pevo=q.evoOverride.kPa; st.T=q.evoOverride.K; st.fromCycle=true; }
  const cylK=Math.max(300,st.T);
  // a test run (plan.mode 'drive'): the throttle moves, so the cylinder at valve opening is worked out for the throttle of the moment:
  // th 0 the closed throttle, 1 wide open (the load's own manifold pressure, boost and closed-cycle figures), below 0 the fuel cut
  const DR=q.plan.mode==='drive'?q.plan:null, stAt=DR?(()=>{ const memo={}, top=evoState({vd,cr,evo:q.evo,mapKpa:loads.wot.map+Math.max(0,q.boostKpa||0),fuel:true,lambda:loads.wot.lambda});
    const ov=q.evoOverride&&q.evoOverride.kPa>0&&q.evoOverride.K>0?{p:q.evoOverride.kPa/top.pevo,T:q.evoOverride.K/top.T}:null;
    return th=>{ const k=Math.round(clamp(th,-1,1)*50); if(memo[k]) return memo[k]; const x=k/50, fuel=x>-0.5, u=Math.max(0,x);
      const s=evoState({vd,cr,evo:q.evo,mapKpa:fuel?loads.idle.map+(loads.wot.map+Math.max(0,q.boostKpa||0)-loads.idle.map)*u:loads.overrun.map,fuel,lambda:loads.idle.lambda+(loads.wot.lambda-loads.idle.lambda)*u});
      if(fuel&&ov){ s.pevo*=1+(ov.p-1)*u; s.T*=1+(ov.T-1)*u; } return memo[k]=s; }; })():null;
  const thAt=t=>{ if(!DR) return L.th; const x=t/DR.dt, i=Math.max(0,Math.min(DR.th.length-2,Math.floor(x))); return DR.th[i]+(DR.th[i+1]-DR.th[i])*clamp(x-i,0,1); };
  const sys=q.sys, H=sys.header&&sys.header.prim&&sys.header.prim.length===nc?sys.header:null;
  // the pipe each cylinder blows into first, and the one after it (where the pulse keeps steepening)
  const after=sys.trunk[0]||(sys.split?sys.split.a[0]:null);
  const treeSec=(b,k)=>{ for(const x of b.in){ if(x===k) return b.secs&&b.secs[0]||null; if(typeof x!=='number'){ const r=treeSec(x,k); if(r) return r; } } return null; };
  const stageSec=k=>{ if(H&&H.tree) return treeSec(H.tree,k); const st=H&&H.stages&&H.stages[0]; if(!st) return null; const gi=st.groups.findIndex(g=>g.indexOf(k)>=0); return gi>=0&&st.secs[gi]&&st.secs[gi][0]||null; };
  const firstOf=k=>H?H.prim[k]:sys.trunk[0], secondOf=k=>H?(stageSec(k)||after):(sys.trunk[1]||(sys.split?sys.split.a[0]:null));
  const first=firstOf(0);
  const portK=Math.max(400,tempOfC(first.c));
  const geoOf=k=>({vd,vc,rod:K.ROD,valveArea:K.VALVE_AREA_FRAC*Math.PI/4*B*B,gamma:L.fuel?K.GAMMA_B:K.GAMMA_U,openDeg,closeDeg,
    portK:Math.max(400,tempOfC(firstOf(k).c)),Zport:firstOf(k).c/firstOf(k).A});
  const geo=geoOf(0);
  const rpmPlan=t=>DR?(()=>{ const x=t/DR.dt, i=Math.max(0,Math.min(DR.rpm.length-2,Math.floor(x))); return DR.rpm[i]+(DR.rpm[i+1]-DR.rpm[i])*clamp(x-i,0,1); })():q.plan.mode==='sweep'?q.plan.from+(q.plan.to-q.plan.from)*t/(q.seconds||4):q.plan.rpm;
  // the slow drift of a real held speed (seeded, 100 points a second); a sweep is driven, so it has none
  const drift=[]; if(q.plan.mode!=='sweep'&&K.WANDER>0&&q.wander!==false){ const w=rng((q.driftSeed||q.seed||12345)^0x5bd1), a=Math.exp(-0.01/(K.WANDER_S/2)); let u=0, v=0, e=0;
    for(let i=0,N=Math.ceil((q.seconds||4)*100)+202;i<N+2000;i++){ u=a*u+gauss(w); v=a*v+(1-a)*u; if(i>=2000) drift.push(v); }
    const sd=Math.sqrt((1/(1-a*a))*(1+a*a)/((1+a)*(1+a))); for(let i=0;i<drift.length;i++) drift[i]*=K.WANDER/sd; }
  const rpmAt=t=>{ if(!drift.length) return rpmPlan(t); const x=t*100, i=Math.min(drift.length-2,Math.floor(x)); const r0=rpmPlan(t); return r0*(1+(DR?clamp(1-(r0-1000)/1000,0,1):1)*clamp(drift[i]+(drift[i+1]-drift[i])*(x-i),-0.03,0.03)); };
  // mean mass flow through the pipe and the drive it represents, at an engine speed
  const cyclesPerS=r=>r/60/(cyc/360);
  const mdotAt=(r,t)=>(DR?stAt(thAt(t||0)):st).m*nc*cyclesPerS(r);
  const driveAt=(r,t)=>clamp(mdotAt(r,t)*1005*Math.max(0,portK-300)/K.DRIVE_REF_W,0,1);
  const backAt=(r,t)=>P_ATM+K.PORT_BACK_KPA+K.PORT_BACK_PER_DRIVE_KPA*driveAt(r,t);
  const rhoPort=r=>backAt(r)*1000/(R*portK);
  const runsOf=k=>{ const f=firstOf(k), s2=secondOf(k); return [[f.L,f.A]].concat(s2?[[s2.L,s2.A]]:[]); };
  const geos=q.angles.map((_,k)=>geoOf(k)), runsK=q.angles.map((_,k)=>runsOf(k));
  // cycle-to-cycle variation
  const load01=L.th, lopeAt=r=>{ const ov=q.overlap||0, sev=ov>K.LOPE_OVERLAP_MIN_DEG?Math.min(K.LOPE_MAX,ov*K.LOPE_PER_OVERLAP_DEG):0;
    return sev*clamp(1-(Math.max(0,r)-K.LOPE_IDLE_RPM)/K.LOPE_FADE_RPM,0.12,1); };
  const r=rng(q.seed||12345), spread=q.angles.map(()=>1+K.CYLINDER_SPREAD*gauss(r));
  const prev=q.angles.map(()=>0);
  // The valves and the pipes run together, step by step: each cylinder's valve flows into its own pipe end at the port pressure that
  // pipe holds right then (the mean back pressure plus every wave arriving back from collectors, mufflers and the tip), so a pulse
  // returning from a neighbour's blowdown, or a header's scavenging rarefaction, changes how the next cylinder empties. That
  // interaction is what a 4-2-1 Subaru manifold's burble is made of; a source computed on its own and convolved with the pipes
  // cannot have it.
  const tipFlow=[], flowT=[];                                      // kg/s leaving each tip, kept at the audio rate for the flow roughness
  const net=makeNet({trunk:sys.trunk,split:sys.split,turbo:sys.turbo,header:H,xo:H&&sys.xo||null,branch:sys.branch||null,mdot:mdotAt(rpmAt(0)),pAbsKpa:P_ATM},sr,{steepen:true,tipFlow});
  const fs=net.fs, os=net.os, nfs=n*os+Math.round(0.05*fs);
  const tipsN=net.tips.length, ysF=[]; for(let k=0;k<tipsN;k++) ysF.push(new Float64Array(nfs));
  const gm=geo.gamma, crit=Math.pow(2/(gm+1),gm/(gm-1)), choked=Math.sqrt(gm)*Math.pow(2/(gm+1),(gm+1)/(2*(gm-1)));
  const fc=2*gm/(gm-1), invG=1/gm;
  const through=x=>x<=crit?choked:Math.sqrt(Math.max(0,fc*(Math.pow(x,2*invG)-Math.pow(x,(gm+1)*invG))));
  const span=closeDeg-openDeg;
  const cyl=q.angles.map((_,k)=>({open:false,into:0,m:0,T:0,V:0,area:0,p1:0,T1:0,vN:0}));
  // which cylinders each valve end serves: its own with a header, all of them through one end without
  const served=net.valves.map(v=>H?[v.inj]:q.angles.map((_,k)=>k));
  const rClosed=H?1:(sys.turbo?K.TURBINE_END_REFLECTION:K.VALVE_END_REFLECTION);   // a shut valve is a wall; one shared end stands for the rest
  const zOf=net.valves.map(v=>v.ends[0].t.s.c/v.ends[0].t.s.A);
  const tbOf=net.valves.map(v=>Math.max(300,tempOfC(v.ends[0].t.s.c)));
  const lpOut=net.valves.map(()=>0), srcPole=Math.exp(-2*Math.PI*K.SOURCE_HZ/fs);
  let theta=0, events=0, nextCycle=0, pb=backAt(rpmAt(0))*1000, blockN=Math.round(0.05*fs), mdots=[];
  const evAngles=q.angles.map(a=>((a+openDeg)%cyc+cyc)%cyc);
  const orf=(c,pd,tb)=>pd<=c.p1?c.area*c.p1*through(pd/c.p1)/Math.sqrt(R*c.T1):-c.area*pd*through(c.p1/pd)/Math.sqrt(R*tb);
  // what drives the pipe is the volume the gas takes up in it, not its mass: gas hotter than the pipe's swells the wave (a wide-open
  // blowdown), cold air pumped through on a fuel cut shrinks it. Gas drawn back is the pipe's own.
  const swell=(c,pd,tb)=>pd<=c.p1?c.T1/tb:1;
  const valveFn=(node,pin)=>{
    const idx=net.valves.indexOf(node), list=served[idx], Z=zOf[idx], tb=tbOf[idx];
    let open=null; for(const k of list) if(cyl[k].open){ (open=open||[]).push(k); }
    if(!open){ lpOut[idx]=srcPole*lpOut[idx]; return rClosed*pin+lpOut[idx]; }
    // the port pressure the flow itself makes: p_port = p_back + (1 + r) p_in + Z ṁ, solved with the orifices
    const base=pb+(1+rClosed)*pin;
    const tot=md=>{ let s=0; const pd=Math.max(K.P_FLOOR,base+Z*md); for(const k of open) s+=orf(cyl[k],pd,tb)*swell(cyl[k],pd,tb); return s; };
    const m0=tot(0); let md=m0;
    if(m0!==0){ let lo=Math.min(0,m0), hi=Math.max(0,m0); for(let it=0;it<16;it++){ const mid=(lo+hi)/2; if(mid-tot(mid)>0) hi=mid; else lo=mid; } md=(lo+hi)/2; }
    const pport=Math.max(K.P_FLOOR,base+Z*md), dt=1/fs;
    let total=0;
    for(const k of open){ const c=cyl[k], sw=swell(c,pport,tb); let mk=orf(c,pport,tb);
      if(mk>=0){ mk=Math.min(mk,Math.max(0,c.m-c.m*Math.pow(Math.min(1,pport/c.p1),invG))/dt); const m2=c.m-mk*dt; c.T=c.T1*Math.pow(m2/c.m,gm-1); c.m=m2; }
      else { mk=Math.max(mk,-Math.max(0,pport-c.p1)*c.vN/(gm*R*tb)/dt); const dm=-mk*dt, m2=c.m+dm; c.T=(c.m*c.T1+gm*dm*tb)/m2; c.m=m2; }
      c.V=c.vN; total+=mk*sw; }
    // the flow enters the pipe band-limited (the gas in the port cannot change its flow faster than about 5 kHz)
    lpOut[idx]=Z*total+srcPole*(lpOut[idx]-Z*total);
    return rClosed*pin+lpOut[idx];
  };
  for(let i=0;i<nfs;i++){
    const tS=i/fs, rpm=rpmAt(Math.min(tS,(q.seconds||4))), dth=6*rpm/fs;
    if(i%blockN===0){ const md=mdotAt(rpm,tS); net.setFlow(md); pb=backAt(rpm,tS)*1000; mdots.push(md); }
    // valves opening this step
    for(let k=0;k<nc;k++){
      const a=evAngles[k]+nextCycle*cyc;
      if(a>=theta&&a<theta+dth&&tS<(q.seconds||4)){
        const th=thAt(tS), sk=DR?stAt(th):st, fired=DR?th>-0.5:L.fuel, load1=DR?Math.max(0,th):load01;
        const cov=K.COV_FLOOR+K.COV_LIGHT_LOAD*(1-load1)*clamp(1-(rpm-K.COV_IDLE_RPM)/K.COV_FADE_RPM,0,1)+lopeAt(rpm);
        const z=K.COV_PERSISTENCE*prev[k]+Math.sqrt(1-K.COV_PERSISTENCE**2)*gauss(r); prev[k]=z;
        const evo=fired?sk.pevo*Math.max(0.2,(1+cov*z)*spread[k]):sk.pevo;
        const c=cyl[k]; c.open=true; c.into=(theta+dth-a); c.V=cylVol(openDeg+c.into,vc,vd,K.ROD); c.T=DR?Math.max(300,sk.T):cylK; c.m=evo*1000*c.V/(R*c.T); events++;
      }
    }
    // the piston moves and each valve lifts along its cam flank
    for(let k=0;k<nc;k++){ const c=cyl[k]; if(!c.open) continue;
      if(c.into>=span){ c.open=false; continue; }
      const ramp=clamp(Math.min(c.into,span-c.into)/K.CAM_RAMP_DEG,0,1), lift=ramp>=1?1:Math.pow((1-Math.cos(Math.PI*ramp))/2,K.CAM_SHAPE);
      c.area=geo.valveArea*K.VALVE_CD*lift;
      c.vN=cylVol(openDeg+c.into+dth,vc,vd,K.ROD); c.T1=c.T*Math.pow(c.V/c.vN,gm-1); c.p1=c.m*R*c.T1/c.vN;
      c.into+=dth; }
    if(q.progress&&i%Math.round(0.25*fs)===0) q.progress(i/nfs);
    const o=net.advance(valveFn);
    for(let k=0;k<tipsN;k++) ysF[k][i]=o[k];
    if(K.ROUGH>0&&i%os===0) for(let k=0;k<tipsN;k++) (flowT[k]=flowT[k]||new Float32Array(Math.ceil(nfs/os)))[i/os]=tipFlow[k];
    theta+=dth;
    while(theta>=(nextCycle+1)*cyc) nextCycle++;
  }
  const ys=decimate(ysF,nfs,os);
  const blocks=mdots.map(md=>({mdot:md})), cache={size:mdots.length};
  // radiate: a monopole over hard ground. The hot gas leaving the tip displaces outside air by its volume, Q = ṁ / ρ_tip, so
  // p = G ρ₀ / (4π r) · dQ/dt = G (T_tip / T₀) / (4π r) · dṁ/dt at the same pressure (the response already holds dṁ/dt)
  const tipC=(sys.split?sys.split.a[sys.split.a.length-1]:sys.trunk[sys.trunk.length-1]).c;
  const g=K.GROUND*(tempOfC(tipC)/K.T_AMB)/(4*Math.PI*Math.max(0.1,q.micM||1));
  let left=new Float64Array(n), right=new Float64Array(n);
  if(tipsN===1){ for(let i=0;i<n;i++){ left[i]=right[i]=g*ys[0][i]; } }
  else { const sep=0.6; for(let i=0;i<n;i++){ left[i]=g*(ys[0][i]+sep*ys[1][i]); right[i]=g*(ys[1][i]+sep*ys[0][i]); } }
  if(K.ROUGH>0&&q.rough!==false){ const mic=Math.max(0.1,q.micM||1), sep=0.6;
    for(let k=0;k<tipsN;k++){ const v=roughness(flowT[k],net.tips[k].ends[0].t,n,sr,(q.seed||12345)+101*(k+1));
      for(let i=0;i<n;i++){ const x=v[i]/mic; if(tipsN===1){ left[i]+=x; right[i]+=x; } else { left[i]+=k===0?x:sep*x; right[i]+=k===0?sep*x:x; } } } }
  // turbo or blower tone (optional; its level is not computed: either given in Pa, or relDb under the exhaust note's peak)
  if(q.tone&&!(q.tone.level>0)&&Number.isFinite(q.tone.relDb)){ let e=0; for(let i=0;i<n;i++) e+=left[i]*left[i]; q.tone.level=Math.sqrt(2*e/n)*Math.pow(10,q.tone.relDb/20); }
  // the tone's frequency: a function of engine speed, or {k Hz per rpm, cap Hz} (a turbo's shaft speed tops out at full boost)
  const toneHz=q.tone?(typeof q.tone.hz==='function'?q.tone.hz:(r=>Math.min(q.tone.k*r,q.tone.cap>0?q.tone.cap:Infinity))):null;
  if(q.tone&&q.tone.level>0){ let ph=0; for(let i=0;i<n;i++){ const f=toneHz(rpmAt(i/sr)); ph+=2*Math.PI*f/sr; const v=q.tone.level*Math.sin(ph); left[i]+=v; right[i]+=v; } }
  // the space
  const sp=spaceIR(q.space,sr,q.seed);
  if(sp){ left=convolve(left,sp).slice(0,n); right=convolve(right,sp).slice(0,n); }
  // level, Pa
  let sum=0, pk=0; for(let i=0;i<n;i++){ const v=(left[i]+right[i])/2; sum+=v*v; pk=Math.max(pk,Math.abs(left[i]),Math.abs(right[i])); }
  const rms=Math.sqrt(sum/n);
  return {sr,left:Float32Array.from(left),right:Float32Array.from(right),stereo:tipsN===2,events,
    leq:20*Math.log10(Math.max(1e-9,rms)/20e-6),lpk:20*Math.log10(Math.max(1e-9,pk)/20e-6),rms,peak:pk,
    evo:st,cylK,portK,mdot:blocks.map(b=>b.mdot),irCount:cache.size,
    driftPct:drift.length?100*Math.sqrt(drift.reduce((t,x)=>t+x*x,0)/drift.length-(drift.reduce((t,x)=>t+x,0)/drift.length)**2):0};
}

// ---------- a test run: idle, two blips in neutral, a full pull in gear, lift off, back to idle ----------
// The engine speed is worked out from the throttle: in neutral it gains UP rpm/s wide open and falls on friction and pumping; in gear the
// pull covers the range in PULL_S and the car holds the engine up on the lift. Times and rates are typical, not a particular car's.
function drivePlan(idle,red){
  idle=Math.max(300,idle||800); red=Math.max(idle*2,red||6000);
  const dt=0.01, UP=2.6*red, PULL_S=5, r0=Math.max(1.8*idle,0.27*red), rpm=[], th=[]; let n=idle, a=0, t=0, gear=false;
  const step=want=>{ a+=(want-a)*(1-Math.exp(-dt/0.045)); const u=Math.max(0,a);
    if(gear) n+=dt*(want>0?u*(red-r0)/PULL_S*(0.82+0.36*Math.sin(Math.PI*Math.min(1,n/red))):-(0.12*red+0.26*n)*(1-u));
    else n+=dt*(u*UP-(1-u)*(n>idle?0.10*red+1.5*(n-idle):2*(n-idle)));
    n=clamp(n,0.93*idle,red); rpm.push(n); th.push(want===0&&n>1.6*idle?Math.min(a,0):a); t+=dt; };
  const run=(sec,want)=>{ for(let e=t+sec;t<e;) step(want); }, till=(ok,want,max)=>{ for(let e=t+max;t<e&&!ok();) step(want); };
  run(2.6,0); till(()=>n>=0.46*red,1,1); till(()=>n<1.5*idle,-1,3); run(0.5,0); till(()=>n>=0.60*red,1,1); till(()=>n<1.5*idle,-1,3); run(0.7,0);
  // away in gear: the clutch brings the engine to the start of the pull
  till(()=>n>=r0,0.35,1.5); gear=true; till(()=>n>=0.985*red,1,9); till(()=>n<=0.30*red,-1,6); gear=false; till(()=>n<1.4*idle,-1,3); run(2.2,0);
  return {mode:'drive',dt,rpm,th,seconds:rpm.length*dt,from:idle,to:red};
}

// ---------- the whole engine: this pipe and, with separate pipes per bank, the other one ----------
// q.other: {angles:[the other pipe's firing angles]}. It is taken as this pipe's mirror image (same lengths, sizes and muffler), turns
// with the same crank (same speed, same drift) and has its own cycle-to-cycle variation. Its tip is heard at 0.6 on the far side.
// The two pipes can be rendered apart (pipesOf gives each one's own request) and put together after (mixPipes).
function pipesOf(q){
  if(q.plan&&q.plan.mode==='drive'&&!q.plan.rpm){ const plan=drivePlan(q.plan.idle,q.plan.red); q=Object.assign({},q,{plan,seconds:plan.seconds}); }
  if(!(q.other&&q.other.angles&&q.other.angles.length)) return [Object.assign({},q,{other:null})];
  const seed=q.seed||12345, same=q.sys.header&&q.other.angles.length!==q.angles.length;
  return [Object.assign({},q,{other:null,driftSeed:seed}),
    Object.assign({},q,{other:null,angles:q.other.angles,seed:seed+977,driftSeed:seed,tone:null,sys:same?Object.assign({},q.sys,{header:null}):q.sys})];
}
function mixPipes(rs){
  const a=rs[0], b=rs[1]; if(!b) return a;
  const n=a.left.length, sep=0.6; let sum=0, pk=0;
  for(let i=0;i<n;i++){ const x=a.left[i], y=a.right[i]; const l=x+sep*b.left[i], r=sep*y+b.right[i]; a.left[i]=l; a.right[i]=r;
    const v=(l+r)/2; sum+=v*v; pk=Math.max(pk,Math.abs(l),Math.abs(r)); }
  const rms=Math.sqrt(sum/n);
  return Object.assign(a,{stereo:true,events:a.events+b.events,rms,peak:pk,leq:20*Math.log10(Math.max(1e-9,rms)/20e-6),lpk:20*Math.log10(Math.max(1e-9,pk)/20e-6)});
}
function render(q){ const pg=q.progress, ps=pipesOf(q);
  return mixPipes(ps.map((x,i)=>renderPipe(Object.assign(x,{progress:pg?f=>pg((i+f)/ps.length):null})))); }

// ---------- a 16-bit PCM WAV, scaled so full scale is fsPa pascals ----------
function wav(res,fsPa){
  const n=res.left.length, ch=2, sr=res.sr, buf=new ArrayBuffer(44+n*ch*2), dv=new DataView(buf);
  const w=(o,s)=>{ for(let i=0;i<s.length;i++) dv.setUint8(o+i,s.charCodeAt(i)); };
  w(0,'RIFF'); dv.setUint32(4,36+n*ch*2,true); w(8,'WAVE'); w(12,'fmt '); dv.setUint32(16,16,true); dv.setUint16(20,1,true); dv.setUint16(22,ch,true);
  dv.setUint32(24,sr,true); dv.setUint32(28,sr*ch*2,true); dv.setUint16(32,ch*2,true); dv.setUint16(34,16,true); w(36,'data'); dv.setUint32(40,n*ch*2,true);
  let o=44, clip=0;
  for(let i=0;i<n;i++) for(const s of [res.left[i],res.right[i]]){ let v=s/fsPa; if(v>1){v=1;clip++;} if(v<-1){v=-1;clip++;} dv.setInt16(o,Math.round(v*32767),true); o+=2; }
  return {buf,clip};
}

return {pipesOf,mixPipes,renderPipe,drivePlan,roughness,K,LIMITS,SPACES,evoState,exhaustEvent,steepen,impulseResponse,impulseResponses,render,wav,fft,convolve,cylVol};
}
if(typeof module!=='undefined'&&module.exports) module.exports=PulseSoundFactory;
