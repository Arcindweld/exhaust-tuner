#!/usr/bin/env python3
"""4-Stroke tab, wave simulation: brake torque beside the indicated torque, from a component friction model
(Sandoval and Heywood, SAE 2003-01-0725, coefficients as restated by Marwaha and Subramanian, IJASTECH 6(1) 2022, as ECU Lab
carries them in src/sim/friction.js, MIT), and the mean piston speed at the top of the range against the practice bands.
Re-runnable: skips when already applied.

    python3 web/patches/brake_patch.py
"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAGE = os.path.join(ROOT, 'web', 'index.html')
s = open(PAGE, encoding='utf-8').read()
if 'function fmepSH(' in s:
    print('already applied'); sys.exit(0)

def rep(old, new, n=1):
    global s
    c = s.count(old)
    if c != n: sys.exit('expected %d of %r, found %d' % (n, old[:90], c))
    s = s.replace(old, new)

FN = r'''
/* ----- rubbing friction and piston speed ----- */
// Rubbing friction as a mean effective pressure, kPa, component by component: Sandoval and Heywood, "An Improved Friction Model for
// Spark-Ignition Engines", SAE 2003-01-0725 (the revision of Patton, Nitschke and Heywood, SAE 890836), with the coefficients as restated
// by Marwaha and Subramanian, Int. J. Automotive Science and Technology 6(1):39-48 (2022), as ECU Lab carries them (src/sim/friction.js,
// MIT). Bore, stroke and journals in mm, speed in rpm. Journal sizes when not given: mains 0.65 × bore and rods 0.55 × bore, widths 0.37 and
// 0.41 of their journal (GM Gen III and Vortec crankshafts, ECU Lab). Every follower is charged at the published roller rate, which
// under-charges a flat tappet or bucket engine (ECU Lab could not obtain the flat-follower coefficient either).
// g: {B, S (mm), cyl, cr, vpc (valves per cylinder), banks (1 or 2), ohv (pushrod), mapRatio (manifold ÷ atmospheric, 1 at wide-open NA)}
function fmepSH(N,g){
  N=Math.max(N,100);
  const B=g.B, S=g.S, k=g.cyl, banks=g.banks===2?2:1, mainD=0.65*B, rodD=0.55*B, mainL=0.37*mainD, rodL=0.41*rodD;
  const mains=banks===2?Math.floor(k/2)+1:k+1;
  const camB=g.ohv?Math.floor(k/2)+1:2*banks*(k/banks+1);
  const up=2*S/1000*N/60, brg=(n,D,L)=>0.0202*n*Math.pow(N,0.6)*D**3*L/(k*B*B*S);
  const parts={mains:brg(mains,mainD,mainL),seals:9.36e4*mainD/(k*B*B*S),rods:brg(k,rodD,rodL),skirt:294*up/B,rings:4.06e4*(1+1000/N)/(B*B),
    ringGas:6.89*(g.mapRatio>0?g.mapRatio:1)*(0.088*g.cr+0.182*Math.pow(g.cr,1.33-2.38e-2*up)),cams:6720*Math.pow(N,0.6)*camB/(k*B*B*S),
    followers:0.0076*g.vpc*N/S,oilPump:1.28+0.0079*N-8.4e-7*N*N,waterPump:0.13+0.002*N+3e-7*N*N};
  return {kpa:Object.values(parts).reduce((a,b)=>a+b,0),parts,up};
}
// Mean piston speed bands (Wikipedia, "Mean piston speed", and its sources, as ECU Lab's bottomEnd.js uses them): production cast pistons and
// rods about 21 m/s, forged about 25 (NASCAR Cup, Formula One), race 27 (the Audi R8 V10's 26.9 is the production record). Practice bands,
// not failure points: past them bearings, rings and pins wear out of proportion and the inertia load grows with the square of the speed.
const PISTON_BANDS=[[21,'production cast pistons and rods'],[25,'forged pistons and rods'],[27,'race parts']];
function pistonSpeedBand(up){ const b=PISTON_BANDS.find(x=>up<=x[0]); return b?{ok:true,limit:b[0],name:b[1]}:{ok:false,limit:27,name:'beyond race practice'}; }
'''

rep('if(typeof document===\'undefined\'){ module.exports={vizardPrimary,', FN.lstrip('\n') + '\nif(typeof document===\'undefined\'){ module.exports={fmepSH,pistonSpeedBand,vizardPrimary,')

# the wave simulation table: a brake column for the base design, and the notes under it
rep("""    const b=SIM.res[0];
    h+='<div class="tblwrap" style="margin-top:12px"><table><thead><tr><th>RPM</th><th>'+esc(b.label)+', '+uu+'</th>'+""",
"""    const b=SIM.res[0];
    // brake torque: the simulated work is the whole cycle's (pumping included), so brake = indicated − rubbing friction
    const fg=sp&&sp.e?{B:sp.e.bore*1000,S:sp.e.stroke*1000,cyl:q.cyl,cr:q.cr,vpc:sp.e.nIn===2?4:2,banks:q.cyl>=6?2:1,ohv:sp.e.nIn!==2,mapRatio:1}:null;
    const vTot=q.cc*1e-6, brake=i=>fg?b.tq[i]-fmepSH(SIM.rpms[i],fg).kpa*1000*vTot/(4*Math.PI):NaN;
    h+='<div class="tblwrap" style="margin-top:12px"><table><thead><tr><th>RPM</th><th>'+esc(b.label)+', '+uu+'</th><th>Brake, '+uu+'</th>'+""")
rep("""      SIM.rpms.map((r,i)=>'<tr><td>'+r.toLocaleString('en-US')+'</td><td>'+(b.tq[i]*u).toFixed(0)+'</td>'+""",
"""      SIM.rpms.map((r,i)=>'<tr><td>'+r.toLocaleString('en-US')+'</td><td>'+(b.tq[i]*u).toFixed(0)+'</td><td>'+(brake(i)*u).toFixed(0)+'</td>'+""")
rep("""      '<tr class="cur"><td>Average</td><td>'+(simAvg(b)*u).toFixed(0)+'</td>'+""",
"""      '<tr class="cur"><td>Average</td><td>'+(simAvg(b)*u).toFixed(0)+'</td><td>'+(SIM.rpms.reduce((a,r,i)=>a+brake(i),0)/SIM.rpms.length*u).toFixed(0)+'</td>'+""")
rep("""    h+='<ul class="list">'+lines.join('')+'</ul><p class="cap">The average is the area under the torque curve""",
"""    if(fg){ const top=SIM.rpms[SIM.rpms.length-1], f=fmepSH(top,fg), pb=pistonSpeedBand(f.up), f0=fmepSH(SIM.rpms[0],fg);
      h+='<p class="cap"><b>Brake torque</b> is the indicated torque less rubbing friction, '+(f0.kpa/100).toFixed(2)+' bar at '+SIM.rpms[0].toLocaleString('en-US')+' RPM rising to '+(f.kpa/100).toFixed(2)+' bar at '+top.toLocaleString('en-US')+
        ', from a component model on this bore, stroke and cylinder count (Sandoval and Heywood, SAE 2003-01-0725; coefficients as Marwaha and Subramanian restate them, via ECU Lab). The simulation’s work already includes pumping. '+
        'Assumed here: '+(fg.banks===2?'a V or flat engine (six cylinders or more)':'an inline engine')+', '+(fg.ohv?'a pushrod engine (two valves per cylinder)':'twin overhead cams (four valves)')+', journals sized from the bore, roller followers. '+
        'The brake figure carries the indicated torque’s own uncertainty; compare designs on the indicated columns.</p>'+
        '<p class="cap"><b>Mean piston speed</b> at '+top.toLocaleString('en-US')+' RPM is '+f.up.toFixed(1)+' m/s ('+(f.up*196.85).toFixed(0)+' ft/min): '+(pb.ok?'within the band for '+pb.name+' (up to about '+pb.limit+' m/s)':'past the 27 m/s band of race parts')+
        '. Bands from production practice (Wikipedia, “Mean piston speed”): about 21 m/s for cast production parts, 25 forged, 27 race; past a band the wear and the risk climb, they are not failure points.</p>'; }
    h+='<ul class="list">'+lines.join('')+'</ul><p class="cap">The average is the area under the torque curve""")
open(PAGE, 'w', encoding='utf-8').write(s)
print('ok')
