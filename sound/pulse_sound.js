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
  PORT_BACK_KPA:4,                // mean port pressure above the barometer at light drive
  PORT_BACK_PER_DRIVE_KPA:30,     // and how much it rises when the system is driven hard
  DRIVE_REF_W:260000,             // exhaust enthalpy flux that reads as fully driven (a 3.5 L at its power peak)
  // --- cycle-to-cycle variation (ECU Lab) ---
  COV_FLOOR:0.05, COV_LIGHT_LOAD:0.125,  // CoV of the pressure at valve opening: 1–2% CoV IMEP at WOT, 4–8% at idle, × 2–3 late in the stroke
  COV_PERSISTENCE:0.55,           // lag-one autocorrelation of IMEP in dilute spark ignition, 0.3–0.6
  CYLINDER_SPREAD:0.035,          // fixed cylinder-to-cylinder spread in charge
  LOPE_OVERLAP_MIN_DEG:1.5, LOPE_PER_OVERLAP_DEG:0.013, LOPE_MAX:0.6, LOPE_IDLE_RPM:800, LOPE_FADE_RPM:2000,
  TURBULENCE:0,                   // ECU Lab rides 15% jet turbulence on the flow. Left out: turbulence across the port is not a coherent
                                  // fluctuation of the whole section's mass flow, so as a plane-wave source it came out 20–30 dB too loud.
                                  // Jet hiss is listed under LIMITS instead. Set above 0 to hear it the ECU Lab way.
  TURB_HZ:2000,                   // the turbulence is band-limited to what a pipe carries
  SOURCE_HZ:5000,                 // and the flow itself to 5 kHz (ECU Lab, after engine-sim): the gas in the port cannot change its flow faster
  // --- the pipes (ECU Lab values, per pass) ---
  WALL_LOSS_PER_M:0.040,          // wave amplitude lost per metre of steel pipe
  WALL_LOSS_HZ_M:4000,            // boundary-layer lowpass corner, Hz × metres travelled
  VALVE_END_REFLECTION:0.6,       // how much of a returning wave the valve end sends back
  TURBINE_END_REFLECTION:0.3,     // the turbine outlet face, when the pipe starts at a turbine (estimate: a rotor passes most of it)
  CAT_KEEP:0.80, CAT_HZ_M:1400,   // a converter: 10–15 dB insertion loss across the mid band
  PACK_HZ:1330,                   // a packed (absorptive) muffler body: ECU Lab's straight-through corner, 380 Hz × 3.5
  TURBINE_KEEP:0.42, TURBINE_HZ:2333, TURBINE_L:0.15,  // a turbine ahead of the pipe: what survives one pass and its corner (700 Hz·m over 0.3 m)
  FLOW_FRICTION:0.03, FLOW_CORNER:2.5, FLOW_MACH_STEP:0.02, // mean flow damps every section
  IR_MAX_S:0.45, IR_FLOOR_DB:-70,
  OVERSAMPLE:4,                   // the waveguide runs at 4× the audio rate: 3.4 mm length resolution at 44.1 kHz and 600 m/s
  SHOCK_MIN_STEP:0.2,             // the steepest a steepened front may get, in samples
  // --- radiation and the space ---
  GROUND:2,
  T_AMB:293.15,                   // K, outside air                       // pressure doubling on a hard ground plane (microphone on the ground)
  END_CORR:0.6133                 // open-end correction × radius (Levine & Schwinger), the same the page's pipe modes use
};
const LIMITS=[
  'Absolute level is an estimate: the source strength rests on a fuel-air cycle with a fixed 70% of the fuel heat left in the gas, and the radiation on a monopole over hard ground.',
  'Plane waves only, as the page’s pipe-mode calculation: a muffler body is a plain expansion chamber of the area entered (no baffles, perforates or Helmholtz necks inside it), a packed body adds a lowpass, a cat adds a fixed loss. Above the first cross mode of a wide box (about 1.84 c ÷ π D) the real box behaves differently.',
  'All cylinders feeding the pipe enter it at the start of the first section, through one primary. Separate primaries, collectors and unequal-length runners are not modelled here (the Headers tab and OpenWAM do that).',
  'Shell (breakout) noise, jet and flow hiss, induction noise and mechanical noise are not included, except an optional turbo or supercharger tone.',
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

// ---------- the pipe system's impulse response (waveguide) ----------
// sys: {trunk:[{L m,A m²,c m/s,kind}], split:{a:[...],b:[...]}|null, turbo:bool, mdot kg/s mean, pAbsKpa}
// Returns {tips:[Float32Array,...]} : radiated d(ṁ)/dt at each tip, per unit (kg/s over one sample) of flow entering, at rate sr.
// In pressure waves: entering flow ṁ gives p = c ṁ / A; a tip radiates ṁ = A (p⁺ − p⁻)/c; junctions scatter by admittance A c (∝ A/ρc).
function impulseResponse(sys,sr){
  const os=K.OVERSAMPLE, fs=sr*os;
  const mkList=(list,share)=>list.map(s=>({L:s.L,A:s.A,c:s.c,kind:s.kind||'pipe',share,tip:false}));
  let trunk=mkList(sys.trunk,1);
  if(sys.turbo&&trunk.length) trunk=[{L:K.TURBINE_L,A:trunk[0].A,c:trunk[0].c,kind:'turbine',share:1}].concat(trunk);
  const branches=sys.split?[mkList(sys.split.a,0.5),mkList(sys.split.b,0.5)]:null;
  // open-end correction on each terminal section
  const term=branches?branches.map(b=>b[b.length-1]):[trunk[trunk.length-1]];
  term.forEach(t=>{ t.L=t.L+K.END_CORR*Math.sqrt(t.A/Math.PI); t.tip=true; });
  const pAbs=(sys.pAbsKpa||P_ATM)*1000, md=Math.max(0,sys.mdot||0);
  const pipes=trunk.concat(branches?branches[0].concat(branches[1]):[]).filter(s=>s.kind==='pipe');
  const pipeMach=pipes.length?Math.max(...pipes.map(s=>md*s.share/(pAbs/(R*tempOfC(s.c))*s.A*s.c))):0;
  const mk=s=>{
    const T=tempOfC(s.c), rho=pAbs/(R*T), mach=md*s.share/(rho*s.A*s.c), D=Math.sqrt(4*s.A/Math.PI);
    let keep=Math.pow(1-K.WALL_LOSS_PER_M,s.L)*Math.exp(-K.FLOW_FRICTION*mach*s.L/D);
    let extraHz=Infinity;
    if(s.kind==='cat'){ keep*=K.CAT_KEEP; extraHz=K.CAT_HZ_M/Math.max(0.05,s.L); }
    else if(s.kind==='pack') extraHz=K.PACK_HZ;
    else if(s.kind==='turbine'){ keep*=K.TURBINE_KEEP; extraHz=K.TURBINE_HZ; }
    // a muffler's packing and a converter's channels see the flow grazing them at the pipe's own speed
    const graze=Number.isFinite(extraHz)?Math.max(mach,pipeMach):mach;
    const corner=Math.min(K.WALL_LOSS_HZ_M/Math.max(0.05,s.L),extraHz)/(1+K.FLOW_CORNER*graze);
    const pole=Math.exp(-2*Math.PI*Math.min(corner,fs*0.45)/fs);
    // each pass's lowpass delays the wave by p/(1−p) samples at low frequency; take it off the travel time so the
    // section still rings at its own length (the page's pipe modes are the check), and at a tip, half the open end's own lag
    let lag=pole/(1-pole);
    if(s.tip){ const rr=Math.sqrt(s.A/Math.PI), op=Math.exp(-2*Math.PI*Math.min(fs*0.45,0.6*s.c/(2*Math.PI*rr))/fs); lag+=op/(1-op)/2; }
    const delay=Math.max(1,Math.round(s.L/s.c*fs-lag));
    return {s,delay,keep,pole,Y:s.A*s.c,
      R:new Float64Array(delay),Lb:new Float64Array(delay),lpR:0,lpL:0,aR:0,aL:0,mach};
  };
  const T=trunk.map(mk), B=branches?branches.map(b=>b.map(mk)):null;
  const all=T.concat(B?B[0].concat(B[1]):[]);
  const tips=B?[B[0][B[0].length-1],B[1][B[1].length-1]]:[T[T.length-1]];
  tips.forEach(t=>{ const r=Math.sqrt(t.s.A/Math.PI), fc=0.6*t.s.c/(2*Math.PI*r);   // ka = 1 changeover as a one-pole corner (ECU Lab)
    t.openPole=Math.exp(-2*Math.PI*Math.min(fs*0.45,fc)/fs); t.openLp=0; t.lastM=0; });
  const rEnd=sys.turbo?K.TURBINE_END_REFLECTION:K.VALVE_END_REFLECTION;
  const nMax=Math.round(K.IR_MAX_S*fs), outs=tips.map(()=>new Float64Array(nMax));
  const inj=T[0].s.c/T[0].s.A;                       // pressure per unit mass flow entering
  const chains=[T].concat(B||[]);
  let step=0, peak=0, len=nMax; const floor=Math.pow(10,K.IR_FLOOR_DB/20);
  for(let t=0;t<nMax;t++){
    if(t>0&&(t&511)===0&&peak>0){
      let left=0; for(const q of all){ left=Math.max(left,Math.abs(q.lpR),Math.abs(q.lpL)); for(let j=0;j<q.delay;j++) left=Math.max(left,Math.abs(q.R[j]),Math.abs(q.Lb[j])); }
      let mx=0; tips.forEach(tp=>{ mx=Math.max(mx,tp.s.A/tp.s.c); });
      if(4*left*mx*fs<peak*floor){ len=t; break; }   // a radiated sample is a flow difference × fs, each flow at most 2 × left × A/c
    }
    for(const q of all){ const j=step%q.delay;
      q.lpR=q.R[j]+q.pole*(q.lpR-q.R[j]); q.lpL=q.Lb[j]+q.pole*(q.lpL-q.Lb[j]);
      q.aR=q.lpR*q.keep; q.aL=q.lpL*q.keep; }
    // valve (or turbine) end
    T[0].R[step%T[0].delay]=(t===0?inj*os:0)+rEnd*T[0].aL;   // × os: one audio-rate sample of flow is os waveguide samples
    // two-way junctions along each chain
    for(const ch of chains) for(let i=0;i<ch.length-1;i++){
      const a=ch[i], b=ch[i+1], pJ=2*(a.Y*a.aR+b.Y*b.aL)/(a.Y+b.Y);
      b.R[step%b.delay]=pJ-b.aL; a.Lb[step%a.delay]=pJ-a.aR;
    }
    if(B){ const tr=T[T.length-1], a=B[0][0], b=B[1][0], sY=tr.Y+a.Y+b.Y;
      const pJ=2*(tr.Y*tr.aR+a.Y*a.aL+b.Y*b.aL)/sY;
      tr.Lb[step%tr.delay]=pJ-tr.aR; a.R[step%a.delay]=pJ-a.aL; b.R[step%b.delay]=pJ-b.aL; }
    tips.forEach((tp,k)=>{ const inc=tp.aR; tp.openLp=inc+tp.openPole*(tp.openLp-inc);
      tp.Lb[step%tp.delay]=-tp.openLp;
      const mTip=tp.s.A/tp.s.c*(inc+tp.openLp);
      const d=(mTip-tp.lastM)*fs; tp.lastM=mTip; outs[k][t]=d; peak=Math.max(peak,Math.abs(d)); });
    step++;
  }
  // back to the audio rate: windowed-sinc lowpass at 0.45 sr, then keep every os-th sample (sum, since the impulse was spread over os samples)
  const taps=16*os+1, h=new Float64Array(taps), fcN=0.45/os; let hs=0;
  for(let i=0;i<taps;i++){ const x=i-(taps-1)/2, w=0.42-0.5*Math.cos(2*Math.PI*i/(taps-1))+0.08*Math.cos(4*Math.PI*i/(taps-1));
    h[i]=(x===0?2*fcN:Math.sin(2*Math.PI*fcN*x)/(Math.PI*x))*w; hs+=h[i]; }
  for(let i=0;i<taps;i++) h[i]/=hs;
  const nOut=Math.max(2,Math.ceil(len/os)), half=(taps-1)/2;
  const res=outs.map(o=>{ const r=new Float32Array(nOut);
    for(let j=0;j<nOut;j++){ const c=j*os; let a=0; for(let i=0;i<taps;i++){ const k=c+i-half; if(k>=0&&k<len) a+=h[i]*o[k]; } r[j]=a; }
    return r; });
  return {tips:res,mach:T.map(q=>q.mach),len:nOut};
}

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
//     tone:{hz:(rpm)=>Hz, level Pa}|null }
function render(q){
  const sr=q.sr||44100, n=Math.round((q.seconds||4)*sr);
  const nc=q.angles.length, cyc=q.cycle||720, vd=q.ccTotal*1e-6/q.cylTotal;
  let B=q.bore>0?q.bore/1000:null; if(!B){ const S=Math.cbrt(vd*4/(Math.PI*1.44)); B=1.2*S; }
  const cr=Math.max(1.5,q.cr), vc=vd/(cr-1);
  const openDeg=180-q.evo, closeDeg=q.twoStroke?180+q.evo:360+(Number.isFinite(q.evc)?q.evc:10);
  const loads={idle:{map:35,fuel:true,lambda:1.0,th:0},part:{map:60,fuel:true,lambda:1.0,th:0.5},wot:{map:P_ATM,fuel:true,lambda:0.88,th:1},overrun:{map:25,fuel:false,lambda:1,th:0}};
  const L=loads[q.load]||loads.wot;
  const mapKpa=L.map+(q.load==='wot'?Math.max(0,q.boostKpa||0):0);
  const st=evoState({vd,cr,evo:q.evo,mapKpa,fuel:L.fuel,lambda:q.lambda>0?q.lambda:L.lambda});
  const cylK=Math.max(300,st.T);
  const sys=q.sys, first=sys.trunk[0], second=sys.trunk[1]||(sys.split?sys.split.a[0]:null);
  const portK=Math.max(400,tempOfC(first.c));
  const geo={vd,vc,rod:K.ROD,valveArea:K.VALVE_AREA_FRAC*Math.PI/4*B*B,gamma:L.fuel?K.GAMMA_B:K.GAMMA_U,openDeg,closeDeg,portK,Zport:first.c/first.A};
  const rpmAt=t=>q.plan.mode==='sweep'?q.plan.from+(q.plan.to-q.plan.from)*t/(q.seconds||4):q.plan.rpm;
  // mean mass flow through the pipe and the drive it represents, at an engine speed
  const cyclesPerS=r=>r/60/(cyc/360);
  const mdotAt=r=>st.m*nc*cyclesPerS(r);
  const driveAt=r=>clamp(mdotAt(r)*1005*Math.max(0,portK-300)/K.DRIVE_REF_W,0,1);
  const backAt=r=>P_ATM+K.PORT_BACK_KPA+K.PORT_BACK_PER_DRIVE_KPA*driveAt(r);
  const rhoPort=r=>backAt(r)*1000/(R*portK);
  const runs=[[first.L,first.A]].concat(second?[[second.L,second.A]]:[]);
  // cycle-to-cycle variation
  const load01=L.th, lopeAt=r=>{ const ov=q.overlap||0, sev=ov>K.LOPE_OVERLAP_MIN_DEG?Math.min(K.LOPE_MAX,ov*K.LOPE_PER_OVERLAP_DEG):0;
    return sev*clamp(1-(Math.max(0,r)-K.LOPE_IDLE_RPM)/K.LOPE_FADE_RPM,0.12,1); };
  const r=rng(q.seed||12345), spread=q.angles.map(()=>1+K.CYLINDER_SPREAD*gauss(r));
  const prev=q.angles.map(()=>0);
  // source: lay every event into the flow signal
  const src=new Float64Array(n+Math.round(0.2*sr));
  // turbulence noise, band-limited
  const turb=new Float64Array(src.length); { let lp=0; const pole=Math.exp(-2*Math.PI*K.TURB_HZ/sr); let rms=0;
    for(let i=0;i<turb.length;i++){ const w=r()*2-1; lp=w+pole*(lp-w); turb[i]=lp; rms+=lp*lp; } rms=Math.sqrt(rms/turb.length)||1; for(let i=0;i<turb.length;i++) turb[i]/=rms; }
  let theta=0, events=0;            // crank angle, degrees, from the first cycle's 0
  const evAngles=q.angles.map(a=>((a+openDeg)%cyc+cyc)%cyc);   // where each cylinder's exhaust valve opens in the cycle
  let nextCycle=0;
  for(let i=0;i<n;i++){
    const rpm=rpmAt(i/sr), dth=6*rpm/sr;
    // which events open during this sample
    for(let k=0;k<nc;k++){
      const a=evAngles[k]+nextCycle*cyc;
      if(a>=theta&&a<theta+dth){
        const cov=K.COV_FLOOR+K.COV_LIGHT_LOAD*(1-load01)+lopeAt(rpm);
        const z=K.COV_PERSISTENCE*prev[k]+Math.sqrt(1-K.COV_PERSISTENCE**2)*gauss(r); prev[k]=z;
        const scale=Math.max(0.2,(1+cov*z)*spread[k]);
        const evo=L.fuel?st.pevo*scale:st.pevo;
        const ev=exhaustEvent(geo,evo,cylK,rpm,sr,backAt(rpm));
        const fl=steepen(lowpass2(ev.flow,K.SOURCE_HZ,sr),runs,first.c,geo.gamma,rhoPort(rpm),sr);
        const frac=(a-theta)/dth;
        for(let j=0;j<fl.length;j++){ const idx=i+j; if(idx>=src.length) break;
          let v=fl[j]; if(K.TURBULENCE>0&&j<ev.jet.length&&ev.jet[j]>0) v*=1+K.TURBULENCE*turb[idx];
          src[idx]+=v*(1-frac); if(idx+1<src.length) src[idx+1]+=v*frac; }
        events++;
      }
    }
    theta+=dth;
    while(theta>=(nextCycle+1)*cyc) nextCycle++;
  }
  // the pipes: one response per block of steady mean flow (the response retunes as the flow changes)
  const blocks=[]; const BL=Math.round((q.plan.mode==='sweep'?0.1:q.seconds||4)*sr);
  for(let s=0;s<n;s+=BL){ const rpm=rpmAt((s+BL/2)/sr); blocks.push({s,e:Math.min(n,s+BL),mdot:mdotAt(rpm)}); }
  const cache=new Map(); let tipsN=sys.split?2:1;
  const ys=[]; for(let k=0;k<tipsN;k++) ys.push(new Float64Array(src.length));
  blocks.forEach((b,bi)=>{
    const md=b.mdot, key=Math.round(md/0.005);
    let ir=cache.get(key); if(!ir){ ir=impulseResponse({trunk:sys.trunk,split:sys.split,turbo:sys.turbo,mdot:key*0.005,pAbsKpa:P_ATM},sr); cache.set(key,ir); }
    const e=bi===blocks.length-1?src.length:b.e;
    ir.tips.forEach((h,k)=>convAdd(src,b.s,e,h,ys[k]));
  });
  // radiate: a monopole over hard ground. The hot gas leaving the tip displaces outside air by its volume, Q = ṁ / ρ_tip, so
  // p = G ρ₀ / (4π r) · dQ/dt = G (T_tip / T₀) / (4π r) · dṁ/dt at the same pressure (the response already holds dṁ/dt)
  const tipC=(sys.split?sys.split.a[sys.split.a.length-1]:sys.trunk[sys.trunk.length-1]).c;
  const g=K.GROUND*(tempOfC(tipC)/K.T_AMB)/(4*Math.PI*Math.max(0.1,q.micM||1));
  let left=new Float64Array(n), right=new Float64Array(n);
  if(tipsN===1){ for(let i=0;i<n;i++){ left[i]=right[i]=g*ys[0][i]; } }
  else { const sep=0.6; for(let i=0;i<n;i++){ left[i]=g*(ys[0][i]+sep*ys[1][i]); right[i]=g*(ys[1][i]+sep*ys[0][i]); } }
  // turbo or blower tone (optional; its level is not computed: either given in Pa, or relDb under the exhaust note's peak)
  if(q.tone&&!(q.tone.level>0)&&Number.isFinite(q.tone.relDb)){ let e=0; for(let i=0;i<n;i++) e+=left[i]*left[i]; q.tone.level=Math.sqrt(2*e/n)*Math.pow(10,q.tone.relDb/20); }
  if(q.tone&&q.tone.level>0){ let ph=0; for(let i=0;i<n;i++){ const f=q.tone.hz(rpmAt(i/sr)); ph+=2*Math.PI*f/sr; const v=q.tone.level*Math.sin(ph); left[i]+=v; right[i]+=v; } }
  // the space
  const sp=spaceIR(q.space,sr,q.seed);
  if(sp){ left=convolve(left,sp).slice(0,n); right=convolve(right,sp).slice(0,n); }
  // level, Pa
  let sum=0, pk=0; for(let i=0;i<n;i++){ const v=(left[i]+right[i])/2; sum+=v*v; pk=Math.max(pk,Math.abs(left[i]),Math.abs(right[i])); }
  const rms=Math.sqrt(sum/n);
  return {sr,left:Float32Array.from(left),right:Float32Array.from(right),stereo:tipsN===2,events,
    leq:20*Math.log10(Math.max(1e-9,rms)/20e-6),lpk:20*Math.log10(Math.max(1e-9,pk)/20e-6),rms,peak:pk,
    evo:st,cylK,portK,mdot:blocks.map(b=>b.mdot),irCount:cache.size};
}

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

return {K,LIMITS,SPACES,evoState,exhaustEvent,steepen,impulseResponse,render,wav,fft,convolve,cylVol};
}
if(typeof module!=='undefined'&&module.exports) module.exports=PulseSoundFactory;
