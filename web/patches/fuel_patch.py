#!/usr/bin/env python3
"""Intake tab: the fuel system for the engine's airflow at peak power (induction/fuel.js, fuel figures after ECU Lab): fuel flow,
injector size at a duty cycle, pump flow, on the chosen fuel and on the others for comparison. Re-runnable (markers).

    python3 web/patches/fuel_patch.py
"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAGE = os.path.join(ROOT, 'web', 'index.html')
MOD = os.path.join(ROOT, 'induction', 'fuel.js')
s = open(PAGE, encoding='utf-8').read()
B, E = '/*@FUEL_BEGIN@*/', '/*@FUEL_END@*/'
HB, HE = '<!--@FUEL_UI_BEGIN@-->', '<!--@FUEL_UI_END@-->'

HTML = '''      <div class="grp">Fuel system</div>
      <div class="grid2">
        <label class="f span2"><span class="lab">Fuel</span>
          <span class="inp"><select id="i-fu-fuel"><option value="g91">91 AKI pump gasoline</option><option value="g93" selected>93 AKI pump gasoline</option><option value="r100">100 AKI unleaded race fuel</option><option value="e85">E85</option><option value="flex">Flex blend, ethanol share below</option></select></span></label>
        <label class="f" id="i-fu-eth-wrap" hidden><span class="lab">Ethanol, by volume</span>
          <span class="inp"><input id="i-fu-eth" type="number" step="1" inputmode="numeric" data-kind="num" data-dp="0" data-base="30"><em>%</em></span></label>
        <label class="f"><span class="lab">Lambda at full power, blank for typical</span>
          <span class="inp"><input id="i-fu-lam" type="number" step="0.01" inputmode="decimal" data-kind="num" data-dp="2" data-base=""></span></label>
        <label class="f"><span class="lab">Injectors, blank for one per cylinder</span>
          <span class="inp"><input id="i-fu-n" type="number" step="1" inputmode="numeric" data-kind="num" data-dp="0" data-base=""></span></label>
        <label class="f adv"><span class="lab">Highest duty cycle</span>
          <span class="inp"><input id="i-fu-duty" type="number" step="1" inputmode="numeric" data-kind="num" data-dp="0" data-base="80"><em>%</em></span></label>
        <label class="f adv"><span class="lab">Fuel pressure (base, across the injector)</span>
          <span class="inp"><input id="i-fu-rail" type="number" step="any" inputmode="decimal" data-kind="press" data-base="300"><em data-u="press">psi</em></span></label>
        <label class="f adv"><span class="lab">Pressure the injector is rated at</span>
          <span class="inp"><input id="i-fu-rated" type="number" step="any" inputmode="decimal" data-kind="press" data-base="300"><em data-u="press">psi</em></span></label>
        <label class="f adv"><span class="lab">Regulator</span>
          <span class="inp"><select id="i-fu-ref"><option value="1" selected>Boost-referenced (1:1)</option><option value="0">Fixed (returnless, not referenced)</option></select></span></label>
      </div>
'''

JS = r'''
/* ===== Intake tab: fuel system (induction/fuel.js) ===== */
const FUEL=FuelFactory();
function fuSection(ind,p,r){
  const sel=$('i-fu-fuel').value; $('i-fu-eth-wrap').hidden=sel!=='flex';
  const cc=val('i-disp'), ve=(val('i-ve')||85)/100, rpm=val('i-rpm'); if(!(cc>0&&rpm>0)) return '';
  const boosted=ind!=='na', boost=boosted?Math.max(0,val('i-boost')||0):0, pr=(101.325+boost)/101.325;
  const tin=val('i-tin'), tamb=val('i-tamb'), eff=boosted?((val('i-eff')||70)/100):1, ice=boosted?Math.max(0,Math.min(1,(val('i-ice')||0)/100)):0;
  const t2=boosted?compOut(tin,pr,eff):tin, t3=t2-ice*(t2-tamb);
  // the engine's air at peak power: VE × charge density × displacement × rpm/120 (with a blower, the blower's own solve)
  let air=ve*(101.325+boost)*1000/(287.05*(t3+273.15))*cc*1e-6*rpm/120, how='volumetric efficiency × charge density × displacement × rpm ÷ 120';
  if((ind==='pd'||ind==='centri')&&typeof scBlower==='function'){ try{ const b=scBlower(ind); const rr=val('i-sc-ratio'); if(b&&rr>0){ const pt=BLW.point({blower:b,ratio:rr,rpm,ccTotal:cc,ve,tInC:tin,tAmbC:tamb,ice,icDpKpa:val('i-icdp')||0}); air=pt.flowKgS; how='the supercharger’s delivery at this pulley'; } }catch(e){} }
  const fuels=sel==='flex'?[FUEL.blend(val('i-fu-eth')||0),FUEL.FUELS.g93,FUEL.FUELS.e85]:[FUEL.FUELS[sel]].concat(Object.keys(FUEL.FUELS).filter(k=>k!==sel).map(k=>FUEL.FUELS[k]));
  const lam=val('i-fu-lam')>0?val('i-fu-lam'):(boosted?0.80:0.87);
  const ncyl=(engineFrom('i').order||[]).length||8, n=Math.round(val('i-fu-n'))>0?Math.round(val('i-fu-n')):ncyl;
  const q={airKgS:air,lambda:lam,injectors:n,duty:Math.max(0.3,Math.min(1,(val('i-fu-duty')||80)/100)),ratedKpa:val('i-fu-rated')||300,railKpa:val('i-fu-rail')||300,boostKpa:boost,boostRef:$('i-fu-ref').value==='1',pumpMargin:1.2};
  const imp=U==='imp', rows=fuels.map(f=>({f,s:FUEL.size(Object.assign({},q,{fuel:f}))}));
  const flo=x=>imp?x.toFixed(1)+' gal/h':x.toFixed(0)+' L/h';
  let h='<p class="cap">Air at peak power, '+Math.round(rpm).toLocaleString('en-US')+' rpm: '+(imp?(air*132.277).toFixed(1)+' lb/min':(air*1000).toFixed(0)+' g/s')+' ('+how+'), at lambda '+lam.toFixed(2)+(val('i-fu-lam')>0?'':' (typical full-power mixture: 0.84 to 0.90 naturally aspirated, 0.76 to 0.87 boosted, Heywood and common practice)')+
    ', '+n+' injectors at '+Math.round(q.duty*100)+'% duty. At about 10 to 11 crank hp per lb/min of air (Garrett) that air is good for roughly '+Math.round(air*132.277*10)+' to '+Math.round(air*132.277*11)+' hp.</p>';
  h+='<div class="tblwrap"><table><thead><tr><th>Fuel</th><th>Fuel flow</th><th>Each injector, here</th><th>Rated size to buy</th><th>Pump, with 20% margin</th></tr></thead><tbody>'+
    rows.map((x,i)=>'<tr'+(i===0?' class="cur"':'')+'><td>'+esc(x.f.label)+'</td><td>'+flo(imp?x.s.gph:x.s.lph)+'</td><td>'+x.s.ccMinEach.toFixed(0)+' cc/min</td><td>'+x.s.ratedCcMin.toFixed(0)+' cc/min ('+x.s.ratedLbHr.toFixed(0)+' lb/h)</td><td>'+flo(imp?x.s.pumpLph/3.78541:x.s.pumpLph)+' at '+(imp?(x.s.pumpKpa/6.894757).toFixed(0)+' psi':x.s.pumpKpa.toFixed(0)+' kPa')+'</td></tr>').join('')+'</tbody></table></div>';
  const r0=rows[0].s;
  if(!q.boostRef&&boost>0) h+='<div class="note warn">With a fixed regulator the pressure across the injector falls from '+(imp?(q.railKpa/6.894757).toFixed(0)+' to '+(r0.dP/6.894757).toFixed(0)+' psi':q.railKpa.toFixed(0)+' to '+r0.dP.toFixed(0)+' kPa')+' at full boost, so each injector flows '+Math.round(r0.scale*100)+'% of its rating.</div>';
  h+='<p class="cap">Fuel mass = air ÷ (lambda × stoichiometric ratio); injector flow scales with the square root of the pressure across it; lb/h converted at this fuel’s density. E85 needs about 1.5 times the fuel mass and 1.43 times the volume of gasoline for the same air and lambda, and carries about two-thirds of the energy per kilogram, so it makes similar power from the same air. Fuel figures (stoichiometric ratio, density, heating value, RON/MON) from ECU Lab (MIT), github.com/DNiev/ecu-lab. The highest duty cycle a port injector should see is a tuning rule (80 to 85%), not a physical limit.</p>';
  return sec('Fuel system for this airflow',h);
}
{ const r0=TABS.intake.render; TABS.intake.render=()=>{ r0(); try{ const ind=$('i-ind').value, det=$('i-details'); if(det){ let box=document.getElementById('i-fuel-sec'); if(!box){ box=document.createElement('div'); box.id='i-fuel-sec'; } det.appendChild(box); box.innerHTML=fuSection(ind); } }catch(e){} }; }
'''

def rep(old, new):
    global s
    if s.count(old) != 1: sys.exit('expected 1 of %r, found %d' % (old[:80], s.count(old)))
    s = s.replace(old, new)

first = B not in s
if first:
    rep('      <div class="grp">Intake</div>', HB + HE + '\n      <div class="grp">Intake</div>')
    tail = '\nshowTab();\n})();'
    k = s.rindex(tail)
    s = s[:k] + '\n' + B + E + s[k:]
i, j = s.index(HB), s.index(HE) + len(HE)
s = s[:i] + HB + '\n' + HTML + '      ' + HE + s[j:]
mod = open(MOD, encoding='utf-8').read().replace('</', '<\\/').replace("if(typeof module!=='undefined'&&module.exports) module.exports=FuelFactory;", '')
i, j = s.index(B), s.index(E) + len(E)
s = s[:i] + B + '\n' + mod + '\n' + JS + '\n' + E + s[j:]
open(PAGE, 'w', encoding='utf-8').write(s)
print('ok', 'first run' if first else 'refreshed')
