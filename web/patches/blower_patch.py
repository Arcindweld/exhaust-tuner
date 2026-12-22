#!/usr/bin/env python3
"""Intake tab: superchargers as machines (induction/blower.js, after ECU Lab). With a Roots, twin-screw or centrifugal blower
chosen, a pulley ratio (or the ratio solved for the Boost field) gives boost, charge temperature, airflow and drive power across
the rev range. Re-runnable: the module, its UI code and its inputs sit between markers and are replaced on each run.

    python3 web/patches/blower_patch.py
"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAGE = os.path.join(ROOT, 'web', 'index.html')
MOD = os.path.join(ROOT, 'induction', 'blower.js')
s = open(PAGE, encoding='utf-8').read()

def rep(old, new, n=1):
    global s
    c = s.count(old)
    if c != n: sys.exit('expected %d of %r, found %d' % (n, old[:90], c))
    s = s.replace(old, new)

B, E = '/*@BLOWER_BEGIN@*/', '/*@BLOWER_END@*/'
HB, HE = '<!--@BLOWER_UI_BEGIN@-->', '<!--@BLOWER_UI_END@-->'

HTML = '''        <div class="grid2" id="i-sc-wrap" style="grid-column:1/-1" hidden>
          <label class="f span2"><span class="lab">Supercharger, for boost across the range</span>
            <span class="inp"><select id="i-sc-model"></select></span></label>
          <label class="f"><span class="lab">Pulley ratio, crank ÷ blower, blank to match the Boost above</span>
            <span class="inp"><input id="i-sc-ratio" type="number" step="0.01" inputmode="decimal" data-kind="num" data-dp="2" data-base=""></span></label>
          <div class="grid2" id="i-sc-custom" style="grid-column:1/-1" hidden>
            <label class="f"><span class="lab">Displacement per rotor turn</span>
              <span class="inp"><input id="i-sc-disp" type="number" step="any" inputmode="decimal" data-kind="num" data-dp="2" data-base="2.3"><em>L</em></span></label>
            <label class="f"><span class="lab">Rated rotor speed</span>
              <span class="inp"><input id="i-sc-max" type="number" step="any" inputmode="decimal" data-kind="num" data-dp="0" data-base="16000"><em>rpm</em></span></label>
            <label class="f"><span class="lab">Peak adiabatic efficiency, from the maker</span>
              <span class="inp"><input id="i-sc-eta" type="number" step="any" inputmode="decimal" data-kind="num" data-dp="0" data-base="70"><em>%</em></span></label>
            <label class="f"><span class="lab">Pressure ratio it is best at</span>
              <span class="inp"><input id="i-sc-prb" type="number" step="0.05" inputmode="decimal" data-kind="num" data-dp="2" data-base="1.5"></span></label>
            <label class="f"><span class="lab">Lobes passing the outlet per turn (whine)</span>
              <span class="inp"><input id="i-sc-lobes" type="number" step="1" inputmode="numeric" data-kind="num" data-dp="0" data-base="4"></span></label>
          </div>
        </div>
'''

JS = r'''
/* ===== Intake tab: superchargers across the range (induction/blower.js, after ECU Lab) ===== */
const BLW=BlowerFactory();
function scBlower(ind){
  const k=$('i-sc-model').value;
  if(k==='custom'){ const t=ind==='centri'?null:'twinscrew';
    if(!t) return null;
    return {label:'Your blower',type:t,dispL:val('i-sc-disp'),maxRpm:val('i-sc-max'),etaPeak:(val('i-sc-eta')||70)/100,prBest:val('i-sc-prb')||1.5,
      leak:0.05,dragWAtMax:1500,whine:Math.round(val('i-sc-lobes'))||4}; }
  return BLW.SC_CAT[k]||null;
}
function scSync(ind){
  const wrap=$('i-sc-wrap'); if(!wrap) return;
  const on=ind==='pd'||ind==='centri'; wrap.hidden=!on; if(!on) return;
  // every blower stays in the list (a saved project's choice can always be set again); the ones that are not this kind are switched off
  const sel=$('i-sc-model'), fits=o=>(o.dataset.t==='centrifugal')===(ind==='centri');
  for(const o of sel.options) o.disabled=o.hidden=!fits(o);
  if(!sel.selectedOptions[0]||!fits(sel.selectedOptions[0])){ const o=[...sel.options].find(fits); if(o) sel.value=o.value; }
  $('i-sc-custom').hidden=sel.value!=='custom';
}
function scSection(ind,p,r){
  if(!(ind==='pd'||ind==='centri')) return '';
  const b=scBlower(ind); if(!b) return '';
  if(b.type!=='centrifugal'&&!(b.dispL>0&&b.maxRpm>0)) return sec('Supercharger across the range','<div class="note warn">Fill in the blower’s displacement per turn and rated speed.</div>');
  const cc=val('i-disp'), ve=(val('i-ve')||85)/100, idle=val('i-idle'), red=val('i-red'), peak=val('i-rpm'), boost=val('i-boost');
  if(!(cc>0&&red>0&&peak>0)) return '';
  if(![val('i-tin'),val('i-tamb')].every(Number.isFinite)) return sec('Supercharger across the range','<div class="note">Fill in the intake air and outside air temperatures above to run the supercharger across the range.</div>');
  const base={blower:b,ccTotal:cc,ve,tInC:val('i-tin'),tAmbC:val('i-tamb'),ice:Math.max(0,Math.min(1,(val('i-ice')||0)/100)),icDpKpa:val('i-icdp')||0};
  let ratio=val('i-sc-ratio'), solved=false;
  if(!(ratio>0)){ ratio=boost>0?BLW.ratioFor(base,peak,boost/6.894757):b.defaultRatio; solved=boost>0;
    if(!(ratio>0)) return sec('Supercharger across the range','<div class="note warn">'+esc(b.label)+' cannot make '+(boost/6.894757).toFixed(1)+' psi on this engine at '+Math.round(peak).toLocaleString('en-US')+' rpm on any pulley up to 6:1. Choose a bigger blower or a lower boost.</div>'); }
  const lo=Math.max(1000,idle||800), n=8, rpms=[...Array(n)].map((_,i)=>Math.round((lo+(red-lo)*i/(n-1))/50)*50);
  const q=Object.assign({},base,{ratio}), rows=BLW.curve(q,rpms), imp=U==='imp';
  const pB=x=>imp?x.toFixed(1)+' psi':(x*6.894757).toFixed(0)+' kPa', tC=x=>imp?Math.round(x*1.8+32)+' °F':Math.round(x)+' °C';
  const pw=w=>imp?(w/745.7).toFixed(0)+' hp':(w/1000).toFixed(0)+' kW', fl=k=>imp?(k*132.277).toFixed(0)+' lb/min':(k*1000).toFixed(0)+' g/s';
  const over=rows.filter(x=>x.overspeed), surge=rows.filter(x=>x.surge), choke=rows.filter(x=>x.choke);
  let h='<p class="cap">'+esc(b.label)+(solved?' on a '+ratio.toFixed(2)+':1 pulley ratio, solved so it makes the Boost above at '+Math.round(peak).toLocaleString('en-US')+' rpm':' on a '+ratio.toFixed(2)+':1 pulley ratio')+
    ', on this engine at '+Math.round(ve*100)+'% volumetric efficiency'+(base.ice>0?', with the intercooler above':'')+'. '+
    (b.type==='centrifugal'?'A centrifugal’s boost comes from its impeller tip speed, so it climbs with the square of engine speed.':'A Roots or screw blower pumps a fixed volume per turn, so the boost settles where the engine swallows it and is there from low down.')+'</p>';
  h+='<div class="tblwrap"><table><thead><tr><th>RPM</th><th>Blower rpm</th><th>Boost</th><th>Efficiency</th><th>Out of the blower</th><th>Into the engine</th><th>Air</th><th>Power to drive it</th><th>Whine</th></tr></thead><tbody>'+
    rows.map(x=>'<tr'+(x.overspeed?' class="st-warn"':'')+'><td>'+x.rpm.toLocaleString('en-US')+'</td><td>'+Math.round(x.rotorRpm).toLocaleString('en-US')+(x.overspeed?' (over)':'')+'</td><td>'+pB(x.boostPsi)+
      '</td><td>'+Math.round(x.eta*100)+'%'+(x.surge?' surge':x.choke?' choke':'')+'</td><td>'+tC(x.t2C)+'</td><td>'+tC(x.t3C)+'</td><td>'+fl(x.flowKgS)+'</td><td>'+pw(x.driveW)+'</td><td>'+Math.round(x.whineHz)+' Hz</td></tr>').join('')+
    '</tbody></table></div>';
  if(over.length) h+='<div class="note bad">Past its rated '+b.maxRpm.toLocaleString('en-US')+' rpm from '+over[0].rpm.toLocaleString('en-US')+' engine rpm. A ratio of '+(b.maxRpm/(red*(b.stepUp||1))).toFixed(2)+':1 or less keeps it inside to '+Math.round(red).toLocaleString('en-US')+'.</div>';
  if(surge.length) h+='<div class="note warn">In surge at '+surge.map(x=>x.rpm.toLocaleString('en-US')).join(', ')+' rpm: the engine draws less than the impeller needs at that pressure ratio.</div>';
  if(choke.length) h+='<div class="note warn">Past choke at '+choke.map(x=>x.rpm.toLocaleString('en-US')).join(', ')+' rpm: the inducer cannot pass more, and boost falls away.</div>';
  h+='<p class="cap">How: '+(b.type==='centrifugal'?'pressure ratio from tip speed, (1 + η σ U² ÷ c_p T)^(γ ÷ (γ − 1)), read on a parametric map with a surge line and choke flow':'delivery = inlet density × litres per turn × rotor speed × (1 − leakage × √(PR − 1) ÷ speed fraction), boost where that meets the engine’s appetite')+
    '; drive power = air × c_p × inlet temperature × (PR^0.286 − 1) ÷ efficiency, plus bearing and gear drag, through the '+(b.type==='centrifugal'?'gearbox (92%)':'belt (95%)')+
    '. The Boost above is at the manifold; the blower makes the intercooler core’s loss on top. Volumetric efficiency is taken as the one figure above at every speed. Makers’ figures and the model from ECU Lab (MIT), github.com/DNiev/ecu-lab; its leakage, drag and efficiency-shape numbers are fitted, not measured. Check against the kit maker’s boost chart for your pulley before you buy one.</p>';
  return sec('Supercharger across the range',h);
}
{ const f0=fiSection; fiSection=function(ind,p,r){ return f0(ind,p,r)+scSection(ind,p,r); }; }
{ const r0=TABS.intake.render; TABS.intake.render=()=>{ scSync($('i-ind').value); r0(); }; }
$('i-sc-model').innerHTML=Object.entries(BLW.SC_CAT).map(([k,b])=>'<option value="'+k+'" data-t="'+b.type+'">'+esc(b.label)+'</option>').join('')+'<option value="custom" data-t="custom">Another Roots or screw blower (your figures)</option>';
$('i-sc-model').addEventListener('change',()=>{ $('i-sc-custom').hidden=$('i-sc-model').value!=='custom'; });
'''

first = B not in s
if first:
    rep('''        <label class="f adv"><span class="lab">Horsepower, blank to skip</span>''', HB + HE + '\n        <label class="f adv"><span class="lab">Horsepower, blank to skip</span>')
    # the wrapper replaces fiSection, so it must be a reassignable binding
    rep('function fiSection(ind,p,r){ return fiSection0(ind,p,r)+b5BoostSections(ind,p,r); }',
        'let fiSection=function(ind,p,r){ return fiSection0(ind,p,r)+b5BoostSections(ind,p,r); };')
    tail = '\nshowTab();\n})();'
    k = s.rindex(tail)
    s = s[:k] + '\n' + B + E + s[k:]
i, j = s.index(HB), s.index(HE) + len(HE)
s = s[:i] + HB + '\n' + HTML + '        ' + HE + s[j:]
mod = open(MOD, encoding='utf-8').read().replace('</', '<\\/').replace("if(typeof module!=='undefined'&&module.exports) module.exports=BlowerFactory;", '')
i, j = s.index(B), s.index(E) + len(E)
s = s[:i] + B + '\n' + mod + '\n' + JS + '\n' + E + s[j:]
open(PAGE, 'w', encoding='utf-8').write(s)
print('ok', 'first run' if first else 'refreshed')
