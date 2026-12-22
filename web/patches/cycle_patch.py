#!/usr/bin/env python3
"""Knock limit, best-torque spark, peak cylinder pressure and exhaust temperature from the closed cycle (induction/cycle.js, after
ECU Lab): a section on the Intake tab across the rev range on the chosen fuel, and the cylinder pressure at exhaust opening for the
Sound tab's Listen. Re-runnable (markers). Run after fuel_patch.py and listen_patch.py.

    python3 web/patches/cycle_patch.py
"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAGE = os.path.join(ROOT, 'web', 'index.html')
MOD = os.path.join(ROOT, 'induction', 'cycle.js')
s = open(PAGE, encoding='utf-8').read()
B, E = '/*@CYCLE_BEGIN@*/', '/*@CYCLE_END@*/'
HB, HE = '<!--@CYCLE_UI_BEGIN@-->', '<!--@CYCLE_UI_END@-->'
if '/*@FUEL_BEGIN@*/' not in s: sys.exit('run fuel_patch.py first')

HTML = '''        <label class="f adv"><span class="lab">Injection</span>
          <span class="inp"><select id="i-fu-inj"><option value="port" selected>Port</option><option value="direct">Direct</option></select></span></label>
        <label class="f adv"><span class="lab">Knock margin kept below the limit</span>
          <span class="inp"><input id="i-kn-margin" type="number" step="0.5" inputmode="decimal" data-kind="num" data-dp="1" data-base="2"><em>°</em></span></label>
'''

JS = r'''
/* ===== knock and spark from the closed cycle (induction/cycle.js, after ECU Lab) ===== */
const CYC=CycleFactory();
// intake closing at 0.050 in lift, from the advertised duration less 40°, on a 110° centreline: IVC ABDC = duration ÷ 2 − 90
const ivcFromDur=d=>Number.isFinite(d)&&d>150?Math.max(20,d/2-90):45;
function knSection(ind){
  const cc=val('i-disp'), cr=val('i-cr'), red=val('i-red'), peak=val('i-rpm'), idle=val('i-idle');
  if(!(cc>0&&cr>1&&red>0&&peak>0)) return '';
  const sel=$('i-fu-fuel').value, fuel=sel==='flex'?FUEL.blend(val('i-fu-eth')||0):FUEL.FUELS[sel];
  const ncyl=(engineFrom('i').order||[]).length||8, boosted=ind!=='na', ve=(val('i-ve')||85)/100, tin=val('i-tin'), tamb=val('i-tamb');
  const eff=(val('i-eff')||70)/100, ice=Math.max(0,Math.min(1,(val('i-ice')||0)/100)), lam=val('i-fu-lam')>0?val('i-fu-lam'):(boosted?0.80:0.87), margin=Number.isFinite(val('i-kn-margin'))?val('i-kn-margin'):2;
  const lo=Math.max(1500,idle||800), rpms=[...new Set([lo,Math.round((lo+peak)/2/250)*250,Math.round(peak*0.75/250)*250,peak,red].map(Math.round))].sort((a,b)=>a-b);
  const sc=(ind==='pd'||ind==='centri')&&typeof scBlower==='function'?scBlower(ind):null, ratio=val('i-sc-ratio');
  const rows=rpms.map(rpm=>{
    let boost=boosted?Math.max(0,val('i-boost')||0):0, t3=tin;
    if(sc){ const r0=ratio>0?ratio:(boost>0?BLW.ratioFor({blower:sc,ccTotal:cc,ve,tInC:tin,tAmbC:tamb,ice,icDpKpa:val('i-icdp')||0},peak,boost/6.894757):sc.defaultRatio);
      const pt=r0>0?BLW.point({blower:sc,ratio:r0,rpm,ccTotal:cc,ve,tInC:tin,tAmbC:tamb,ice,icDpKpa:val('i-icdp')||0}):null; if(pt){ boost=pt.boostKpa; t3=pt.t3C; } }
    else if(boosted){ const t2=compOut(tin,(101.325+boost)/101.325,eff); t3=t2-ice*(t2-tamb); }
    const map=101.325+boost, emp=ind==='turbo'?101.325+1.2*boost:101.325;
    const a=CYC.analyse({ccTotal:cc,cyl:ncyl,cr,rpm,mapKpa:map,empKpa:emp,intakeC:t3,ve,lambda:lam,fuel,ivcAbdc:ivcFromDur(val('i-dur')),direct:$('i-fu-inj').value==='direct',marginDeg:margin});
    return Object.assign(a,{rpm,boost,t3});
  });
  const imp=U==='imp', pB=x=>imp?(x/6.894757).toFixed(1)+' psi':x.toFixed(0)+' kPa', tC=x=>imp?Math.round(x*1.8+32)+' °F':Math.round(x)+' °C';
  const lim=rows.filter(x=>x.knockLimited);
  let h='<p class="cap">On '+esc(fuel.label)+' (octane index '+rows[0].octaneIndex.toFixed(1)+' in this engine at '+rows[0].rpm.toLocaleString('en-US')+' rpm: RON '+fuel.ron+', MON '+fuel.mon+', K '+rows[0].K.toFixed(2)+'), '+cr.toFixed(1)+':1, wide open, lambda '+lam.toFixed(2)+', '+margin+'° kept below the knock limit.</p>';
  h+='<div class="tblwrap"><table><thead><tr><th>RPM</th>'+(boosted?'<th>Boost</th>':'')+'<th>Charge in</th><th>Best-torque spark</th><th>Knock limit</th><th>Spark</th><th>Work lost</th><th>Peak pressure</th><th>Exhaust</th></tr></thead><tbody>'+
    rows.map(x=>'<tr'+(x.knockLimited?' class="st-warn"':'')+'><td>'+x.rpm.toLocaleString('en-US')+'</td>'+(boosted?'<td>'+pB(x.boost)+'</td>':'')+'<td>'+tC(x.t3)+'</td><td>'+x.mbt.toFixed(1)+'°</td><td>'+(x.kls>=89?'none':x.kls.toFixed(1)+'°')+
      '</td><td>'+x.spark.toFixed(1)+'°'+(x.knockLimited?' (−'+x.retard.toFixed(1)+')':'')+'</td><td>'+(x.imepLossPct>0.05?x.imepLossPct.toFixed(1)+'%':'0')+'</td><td>'+x.peakBar.toFixed(0)+' bar</td><td>'+tC(x.egtC)+'</td></tr>').join('')+'</tbody></table></div>';
  h+=lim.length?'<div class="note warn">Knock-limited at '+lim.map(x=>x.rpm.toLocaleString('en-US')).join(', ')+' rpm: spark has to come back from best torque, which costs the work shown. More octane, a cooler charge, less compression or less boost move the limit out.</div>':'<div class="note ok">Best-torque spark is inside the knock limit at every speed shown.</div>';
  h+='<p class="cap">From one integrated pressure trace per point, intake close to exhaust open: Wiebe burn, two zones, Woschni wall heat, the Livengood-Wu knock integral on the Douaud-Eyzat ignition delay at Kalghatgi’s octane index for this engine’s charge; best torque puts 50% burned 8.5° after TDC. Intake closing from the cam duration above ('+ivcFromDur(val('i-dur')).toFixed(0)+'° after BDC'+(Number.isFinite(val('i-dur'))?'':', assumed')+')'+(ind==='turbo'?'; exhaust manifold pressure taken as 1.2 × boost':'')+'. Ported from ECU Lab (MIT), github.com/DNiev/ecu-lab, without its dissociation and rich-flame chemistry; on a GM LS1 at peak power it gives 26° spark, 61 bar and 775 °C against ECU Lab’s 29°, 59 bar and 757 °C. ECU Lab notes its knock model runs a few degrees pessimistic under boost below 2,000 rpm. A guide to where the limit is, not a spark table to run.</p>';
  return sec('Knock and spark on this fuel',h);
}
{ const r0=TABS.intake.render; TABS.intake.render=()=>{ r0(); try{ const det=$('i-details'); if(det){ let box=document.getElementById('i-knock-sec'); if(!box){ box=document.createElement('div'); box.id='i-knock-sec'; } det.appendChild(box); box.innerHTML=knSection($('i-ind').value); } }catch(e){ console.error(e); } }; }
// Listen: the cylinder at exhaust opening from the same cycle, on 93, at best spark or the knock limit
window.ETListenEvo=q=>{
  if(q.load==='overrun') return null;
  const map={idle:35,part:60,wot:101.325+(q.boostKpa||0)}[q.load]||101.325, rpm=q.plan.mode==='hold'?q.plan.rpm:(q.plan.from+q.plan.to)/2;
  const a=CYC.analyse({ccTotal:q.ccTotal,cyl:q.cylTotal,boreMm:q.bore||0,cr:q.cr,rpm,mapKpa:map,empKpa:101.325,intakeC:35,ve:0.9,lambda:q.load==='wot'?(q.boostKpa>0?0.8:0.87):1,
    fuel:FUEL.FUELS.g93,evoAtdc:180-q.evo});
  return {kPa:a.evoKpa,K:a.evoK,spark:a.spark,knockLimited:a.knockLimited};
};
'''

def rep(old, new):
    global s
    if s.count(old) != 1: sys.exit('expected 1 of %r, found %d' % (old[:80], s.count(old)))
    s = s.replace(old, new)

first = B not in s
if first:
    # inputs after the regulator select, inside the fuel group (outside the fuel markers, so the fuel patch can be re-run)
    rep('      <!--@FUEL_UI_END@-->', '      <!--@FUEL_UI_END@-->\n' + HB + HE)
    tail = '\nshowTab();\n})();'
    k = s.rindex(tail)
    s = s[:k] + '\n' + B + E + s[k:]
i, j = s.index(HB), s.index(HE) + len(HE)
s = s[:i] + HB + '\n      <div class="grid2">\n' + HTML + '      </div>\n      ' + HE + s[j:]
mod = open(MOD, encoding='utf-8').read().replace('</', '<\\/').replace("if(typeof module!=='undefined'&&module.exports) module.exports=CycleFactory;", '')
i, j = s.index(B), s.index(E) + len(E)
s = s[:i] + B + '\n' + mod + '\n' + JS + '\n' + E + s[j:]
open(PAGE, 'w', encoding='utf-8').write(s)
print('ok', 'first run' if first else 'refreshed')
