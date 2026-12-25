#!/usr/bin/env python3
"""Sound tab: Listen. Inlines sound/pulse_sound.js into web/index.html and adds the Listen controls, the section types
'packed muffler body' and 'catalytic converter body', and the player. Re-runnable: the module sits between markers and is
replaced on each run; the one-time HTML edits are skipped when already present.

    python3 web/patches/listen_patch.py
"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
PAGE = os.path.join(ROOT, 'web', 'index.html')
MOD = os.path.join(ROOT, 'sound', 'pulse_sound.js')
s = open(PAGE, encoding='utf-8').read()

def rep(old, new, n=1):
    global s
    c = s.count(old)
    if c != n:
        sys.exit('expected %d of %r, found %d' % (n, old[:80], c))
    s = s.replace(old, new)

# 1. the module, between markers, at the end of the main script
mod = open(MOD, encoding='utf-8').read().replace('</', '<\\/')
mod = mod.replace("if(typeof module!=='undefined'&&module.exports) module.exports=PulseSoundFactory;", '')
B, E = '/*@PULSE_SOUND_BEGIN@*/', '/*@PULSE_SOUND_END@*/'
first = B not in s
HB, HE = '<!--@LISTEN_UI_BEGIN@-->', '<!--@LISTEN_UI_END@-->'
if not first and HB not in s:      # pages patched before the markers existed
    a = s.index('      <div class="grp">Listen</div>'); b = s.index('      <div class="grp">Pipe and shell vibration</div>')
    s = s[:a] + HB + HE + '\n' + s[b:]

UI_JS = r'''
/* ===== Sound tab: Listen (sound/pulse_sound.js, after ECU Lab) ===== */
const PSND=PulseSoundFactory();
const LISTEN={runs:[],ctx:null,node:null,gain:null,busy:false,seq:0};
// the exhaust set on the other tabs (Quick, Headers, Mufflers, Crossover), read from the very spec the detailed model runs, as this
// player's pipes: each cylinder's own primary, the collector and its cones in steps, the line, the muffler and the tailpipe
function listenBuild(){
  let q, A, S; try{ simInpRefresh(); q=SIM.inp; if(!q) return {none:'the engine and header are not filled in on the 4-Stroke tab'}; A=wsndAutoSys(q); if(!A.W) return {none:'no exhaust pipe is set yet on the Quick or Mufflers tab'};
    S=wsndSpec(q,{sys:A.W,whole:true,auto:true}); }catch(err){ return {none:'the build could not be read ('+err.message+')'}; }
  const s=S.spec, o=s.opt||{}, W=A.W, notes=[], hot=Number.isFinite(val('s-egt'))?val('s-egt'):650;
  if(!s.e||!o.phases||!(o.collectors||o.collector)) return {none:'this layout has no collector'};
  if((s.exhaust.chambers||[]).length) return {none:'an expansion chamber is not in this player'};
  const area=d=>Math.PI/4*d*d, tC=x=>Math.max(0.35*hot,hot-90*x);   // gas cools about 90 °C a metre down the pipe (assumed)
  // segments (L, d0, d1 in m) from x m down the pipe: a cone in up to four steps, neighbours of one size joined
  const pipes=(segs,x,md)=>{ const out=[]; segs.forEach(g=>{ if(!(g.L>0)) return; const k=Math.abs(g.d1-g.d0)<5e-4?1:Math.min(4,Math.max(2,Math.round(g.L/0.03)));
      for(let i=0;i<k;i++){ const L=g.L/k, d=g.d0+(g.d1-g.d0)*(i+0.5)/k, Ar=g.A||area(d), last=out[out.length-1], kind=g.kind||(k===1&&d*1000>1.6*W.d?'box':'pipe');
        if(last&&last.kind===kind&&Math.abs(last.A/Ar-1)<0.02) last.L+=L; else out.push({L,A:Ar,c:sos(tC(x+L/2)),kind}); x+=L; } });
    return out.filter(z=>z.L>=0.004); };
  // a packed can is drawn in that spec as its bare core with side volumes: here it is a packed body of its own case
  let placed=false; const packed=segs=>{ if(W.mufKind!=='packed'||!W.mufDims) return segs; const Lm=W.mufDims.L/1000; let hit=false;
    const r=segs.map((g,i)=>{ if(!hit&&!g.primary&&g.primary!==false&&Math.abs(g.L-Lm)<2e-3&&Math.abs(g.d1-g.d0)<1e-6){ hit=true; return Object.assign({},g,{kind:'pack',A:area(W.mufDims.D/1000)}); } return g; });
    if(hit) placed=true; return r; };
  const C=o.collectors||[Object.assign({cyls:o.phases.map((_,i)=>i)},o.collector)];
  const prim=k=>{ const sg=(s.exhaust.per_cyl&&s.exhaust.per_cyl[k])||s.exhaust.segs, L=sg.reduce((a,g)=>a+g.L,0), V=sg.reduce((a,g)=>a+g.L*area((g.d0+g.d1)/2),0); return {L,A:V/L,c:sos(hot),kind:'pipe'}; };
  const sum=l=>l.reduce((a,g)=>a+g.L,0);
  let cyls, trunk, stages=[], other=null, xo=null;
  if(o.merge&&C.length===2){ cyls=C[0].cyls.concat(C[1].cyls); const legs=C.map((c,i)=>{ const cut=sndCutSegs(c.segs,o.merge.pos[i]); return pipes(packed(cut?cut[0]:c.segs),0.5); });
    stages=[{groups:C.map(c=>c.cyls.map(k=>cyls.indexOf(k))),secs:legs}]; trunk=pipes(packed(o.merge.segs),0.5+o.merge.pos[0]); }
  else if(o.crossover&&C.length===2){ const X=o.crossover, cut=C.map((c,i)=>sndCutSegs(c.segs,X.pos[i])); if(!cut[0]||!cut[1]) return {none:'the crossover could not be placed on the line'};
    cyls=C[0].cyls.concat(C[1].cyls); const n0=C[0].cyls.length, pre=C.map((c,i)=>pipes(packed(cut[i][0]),0.5)), post=C.map((c,i)=>pipes(packed(cut[i][1]),0.5+X.pos[i]));
    // an X is the two pipes opening into each other: a shared opening of the pipe's own bore, 1.5 bores long (assumed). One ideal
    // junction would cancel the banks' uneven orders almost wholly, while a real X passes part of the gas straight on
    const dx=pre[0][pre[0].length-1].A, isX=X.type!=='h';
    xo={type:'h',isX,tube:{L:isX?1.5*Math.sqrt(4*dx/Math.PI):Math.max(0.03,X.tube.L),A:isX?dx:area(X.tube.d),c:sos(tC(0.5+X.pos[0])),kind:'pipe'},groups:[cyls.map((_,i)=>i).slice(0,n0),cyls.map((_,i)=>i).slice(n0)],pre,post}; trunk=pre[0].concat(post[0]); }
  else if(C.length<=2){ cyls=C[0].cyls.slice(); trunk=pipes(packed(C[0].segs),0.5); if(C[1]) other=C[1].cyls.slice(); }
  else return {none:'more than two collectors'};
  if(!trunk.length||cyls.length<1) return {none:'no pipe after the header'};
  if((C[0].branches||[]).length||(o.merge&&(o.merge.branches||[]).length)) notes.push('side branches and the pockets inside the muffler');
  if(!(o.collectors)&&q.cyl>o.phases.length) notes.push('the other '+(q.cyl-o.phases.length)+' cylinders');
  if(W.mufKind==='packed'&&W.mufDims&&!placed) notes.push('the packed muffler');
  const cam=s.e.cam||{};
  return {q,A,cyls,angles:cyls.map(k=>o.phases[k]),other:other&&other.length===cyls.length?{angles:other.map(k=>o.phases[k])}:null,
    sys:{trunk,split:null,turbo:false,header:{prim:cyls.map(prim),stages},xo},notes,
    cc:q.cc,cyl:q.cyl,cr:s.e.cr,bore:s.e.bore*1000,evo:cam.evo>0?cam.evo:60,evc:Number.isFinite(cam.evc)?cam.evc:10,
    what:(A.from?A.from.replace(/^the /,'')+': ':'')+(A.mufWhat||'no muffler')+(xo?', '+(xo.isX?'X':'H')+'-pipe':'')};
}
function listenSpec(){
  const sp=soundParams(); if(sp.err) return {err:sp.err};
  const e=sp.e, p=sp.p;
  if(e.cyc==='r') return {err:'Listening is not modelled for rotary engines yet: the exhaust event here is a piston with a valve or a port.'};
  const plan=$('s-ln-plan').value;
  const wantB=$('s-ln-src').value==='build', BD=wantB&&e.cyc!=='2'?listenBuild():null, B=BD&&!BD.none?BD:null, why=wantB&&!B?(BD?BD.none:'a two-stroke’s chamber is not in this player'):'';
  if(!B){ if(!(val('s-ln-cc')>0)) return {err:'Fill in the engine displacement under Listen.'};
  if(!(val('s-ln-cr')>1)) return {err:'The compression ratio must be above 1.'};
  if(!(val('s-ln-evo')>0&&val('s-ln-evo')<120)) return {err:'Exhaust opening must be between 0 and 120° before BDC.'}; }
  let trunk, split=null;
  const keep=list=>list.filter(x=>x.L>0).map(x=>({L:x.L,A:x.A,c:x.c,kind:x.kind||'pipe'}));
  if(B) trunk=B.sys.trunk;
  else if(p.secs){ trunk=keep(p.secs); if(p.secs.split) split={a:keep(p.secs.split.a),b:keep(p.secs.split.b)};
    if(!trunk.length||(split&&(!split.a.length||!split.b.length))) return {err:'Every part of the pipe needs at least one section with a length.'}; }
  else { if(!(p.dpipe>0)) return {err:'Fill in the tube size under Pipe and shell vibration: the one-size pipe takes its size from there.'};
    trunk=[{L:p.len/1000,A:Math.PI/4*(p.dpipe/1000)**2,c:sos(p.egt),kind:'pipe'}]; }
  // the cylinders on this pipe in cylinder-number order, each with its own firing angle
  const ea=engAngles(e), cyls=p.pp.cyls.slice().sort((a,b)=>a-b), angles=cyls.map(c=>ea.ang[c]);
  let header=null;
  const hm=$('s-ln-hdr').value;
  if(!B&&hm!=='none'){
    const unit=U==='imp'?MM:1, nums=id=>parseNums($(id).value).map(x=>x*unit);
    const pd=val('s-ln-pd'); if(hm!=='tree'&&!(pd>0)) return {err:'Fill in the primary inside diameter.'};
    let pl=nums('s-ln-pl'); if(pl.length===1) pl=cyls.map(()=>pl[0]);
    if(hm!=='tree'&&(pl.length!==cyls.length||pl.some(x=>!(x>0)))) return {err:'Give one primary length for all, or one for each of the '+cyls.length+' cylinders on this pipe ('+cyls.join(', ')+'), in that order.'};
    const cP=sos(Number.isFinite(val('s-egt'))?val('s-egt'):500);
    if(hm!=='tree'){ header={prim:pl.map(L=>({L:L/1000,A:Math.PI/4*(pd/1000)**2,c:cP,kind:'pipe'})),stages:[]};
    }
    if(hm==='tree'){ const T=LTOOL.tree; if(!T) return {err:'Send the exhaust from the Builder tab first, or pick another header.'}; const seen=[], cP=sos(Number.isFinite(val('s-egt'))?val('s-egt'):500), sc=l=>l.map(x=>Object.assign({c:cP*0.98},x));
      // a start with one cylinder: its own pipe is the primary; with more, each has the primary typed here and meets the others at the start
      const prim=[], grow=b=>{ if(!b.cyls) return {in:b.in.map(grow),secs:sc(b.secs)}; const one=b.cyls.length===1, S=sc(b.secs); b.cyls.forEach(c=>{ const i=cyls.indexOf(c); seen.push(c); if(i>=0) prim[i]=one&&S.length&&S[0].kind==='pipe'?Object.assign({},S[0],{c:cP}):{L:pl.length?pl[Math.min(i,pl.length-1)]/1000:0.05,A:Math.PI/4*((pd>0?pd:Math.sqrt(4*S[0].A/Math.PI)*1000)/1000)**2,c:cP,kind:'pipe'}; }); return {in:b.cyls.map(c=>cyls.indexOf(c)),secs:one&&S.length&&S[0].kind==='pipe'?S.slice(1):S}; };
      const root=grow(T); if(seen.length!==cyls.length||cyls.some(c=>!seen.includes(c))) return {err:'The Builder’s starts carry cylinders '+seen.slice().sort((a,b)=>a-b).join(', ')+', and this engine’s pipe has '+cyls.join(', ')+'. Set them on the Builder tab, then send it again.'}; header={prim,stages:[],tree:root}; }
    if(hm==='pairs'){
      const groups=$('s-ln-pairs').value.split(';').map(g=>parseList(g)).filter(g=>g.length);
      const flat=groups.flat();
      if(!groups.length||flat.some(c=>cyls.indexOf(c)<0)||new Set(flat).size!==flat.length) return {err:'List the pairs by cylinder number, each cylinder once, from the cylinders on this pipe ('+cyls.join(', ')+'): for example 1,3; 2,4.'};
      const sd=val('s-ln-sd'); if(!(sd>0)) return {err:'Fill in the secondary inside diameter.'};
      let sl=nums('s-ln-sl'); if(sl.length===1) sl=groups.map(()=>sl[0]);
      if(sl.length!==groups.length||sl.some(x=>!(x>0))) return {err:'Give one secondary length for all, or one for each of the '+groups.length+' groups, in the order listed.'};
      // the Builder's banks part by part, while the boxes still hold what it put there
      const LG=LISTEN.legs&&LISTEN.legs.sl===$('s-ln-sl').value&&LISTEN.legs.pairs===$('s-ln-pairs').value&&LISTEN.legs.secs.length===groups.length&&Math.abs(LISTEN.legs.d-sd)<0.06?LISTEN.legs:null;
      header.stages=[{groups:groups.map(g=>g.map(c=>cyls.indexOf(c))),secs:LG?LG.secs.map(l=>l.map(x=>Object.assign({c:cP*0.98},x))):sl.map(L=>[{L:L/1000,A:Math.PI/4*(sd/1000)**2,c:cP*0.98,kind:'pipe'}])}];
    }
  }
  const rpm={idle:p.idle,cruise:p.cruise,red:p.red,rpm:val('s-ln-rpm')};
  const pl=plan==='drive'?{mode:'drive',idle:p.idle,red:p.red,from:p.idle,to:p.red}:plan==='sweep'?{mode:'sweep',from:p.idle,to:p.red}:{mode:'hold',rpm:rpm[plan]};
  if(pl.mode==='hold'&&!(pl.rpm>0)) return {err:'Fill in the engine speed to play.'};
  const ind=sp.ind, boosted=ind!=='na';
  // a turbo's or blower's tone: its frequency from the Induction fields (a turbo's shaft speed taken as rising with engine speed to the
  // full-boost figure at redline, an estimate); its level is not computed, and is set 15 dB under the exhaust note
  let tone=null;
  if(boosted&&$('s-ln-tone').value==='on'){
    const k=ind==='roots'?val('s-rratio')*2*Math.round(val('s-lobes'))/60:ind==='screw'?val('s-sratio')*Math.round(val('s-mlobes'))/60:
      ind==='centri'?val('s-belt')*val('s-step')*Math.round(val('s-blades'))/60:val('s-nt')/p.red/60;
    if(Number.isFinite(k)&&k>0) tone={k,cap:ind.startsWith('turbo')?val('s-nt')/60:0,relDb:-15};
  }
  // separate pipes per bank: the rest of the engine leaves by a second pipe, heard too unless switched off
  const rest=e.order.slice().sort((a,b)=>a-b).filter(c=>cyls.indexOf(c)<0);
  const other=rest.length&&rest.length===cyls.length&&$('s-ln-both').value==='on'?{angles:rest.map(c=>ea.ang[c])}:null;
  const both=$('s-ln-both').value==='on', load=plan==='drive'?'wot':plan==='idle'&&$('s-ln-load').value==='wot'?'idle':$('s-ln-load').value;
  return {sr:44100,seconds:Math.min(20,Math.max(1,val('s-ln-secs')||6)),cycle:B?720:p.pp.cycle,angles:B?B.angles:angles,cylTotal:B?B.cyl:e.order.length,
    ccTotal:B?B.cc:val('s-ln-cc'),bore:B?B.bore:val('s-ln-bore')>0?val('s-ln-bore'):null,cr:B?B.cr:val('s-ln-cr'),evo:B?B.evo:val('s-ln-evo'),evc:B?B.evc:val('s-ln-evc'),twoStroke:e.cyc==='2',
    overlap:val('s-ln-ovl')||0,plan:pl,load,boostKpa:boosted?Math.max(0,val('s-ln-boost')||0):0,
    sys:Object.assign(B?Object.assign({},B.sys,{turbo:sp.turbo}):{trunk,split,turbo:sp.turbo,header},LTOOL.branch?{branch:LTOOL.branch}:{}),micM:Math.max(0.1,(val('s-ln-mic')||914.4)/1000),space:$('s-ln-space').value,seed:7,tone,other:B?(both?B.other:null):other,
    label:{plan:$('s-ln-plan').selectedOptions[0].textContent+(pl.mode==='drive'?' ('+Math.round(pl.idle)+' to '+Math.round(pl.red)+' rpm)':pl.mode==='hold'?' ('+Math.round(pl.rpm)+' rpm)':' ('+Math.round(pl.from)+' to '+Math.round(pl.to)+' rpm)'),
      load:plan==='drive'?'throttle by hand':load==='idle'?'closed, idling':$('s-ln-load').selectedOptions[0].textContent,which:B?(B.sys.xo||B.other&&both?'both banks':B.angles.length+' cylinders'):sp.which,build:B?B.what+(LTOOL.branch?', side branch':''):'',left:B?B.notes:[],why,halfB:!!(B&&B.other),secs:B?'the build':(header?(header.tree?'the Builder’s merges, then ':header.stages.length?'paired primaries, then ':'a primary each, then '):'')+(p.secs?allSecs(p.secs).length+' sections'+(p.secs.split?', two tips':''):'one size'),
      space:$('s-ln-space').selectedOptions[0].textContent}};
}
function listenEvo(q){ if(!q||q.err) return q; try{ if(typeof window.ETListenEvo==='function'){ const e=window.ETListenEvo(q); if(e) q.evoOverride=e; } }catch(err){} return q; }
const listenKey=q=>q&&!q.err?JSON.stringify(Object.assign({},q,{tone:q.tone?1:0,label:0})):'';
function listenSync(){
  const ind=$('s-ind').value, boosted=ind!=='na', e=engineFrom('s');
  $('s-ln-rpm-wrap').hidden=$('s-ln-plan').value!=='rpm';
  const drive=$('s-ln-plan').value==='drive'; let q=null; try{ q=listenSpec(); }catch(err){}
  const L=q&&q.label, isB=!!(L&&L.build);
  { let half=isB&&L.halfB; if(!isB) try{ const sp=soundParams(); half=!sp.err&&sp.p.pp.cyls&&sp.p.pp.cyls.length*2===e.order.length; }catch(err){} $('s-ln-both-wrap').hidden=!half; }
  $('s-ln-load-wrap').hidden=drive; $('s-ln-secs-wrap').hidden=drive;
  document.querySelectorAll('#s-listen [data-ln-pipe]').forEach(x=>{ x.hidden=isB; });
  $('s-ln-where').textContent=isB?'For the player at the top of this tab. The engine, header, pipe and muffler come from your build.':'For the player at the top of this tab, which plays the pipe and its sections above.';
  $('s-ln-now').textContent=!q||q.err?'':isB?'Plays '+L.build+(L.left.length?'. Not in it: '+L.left.join('; ')+'.':'.'):(L.why?'Your build cannot be played here: '+L.why+'. Playing the pipe typed on this tab instead.':'Plays the pipe typed on this tab'+(L.secs==='one size'?', with no muffler.':'.'));
  $('s-ln-boost-wrap').hidden=!boosted; $('s-ln-tone-wrap').hidden=!boosted;
  $('s-ln-evc-wrap').hidden=isB||e.cyc==='2';
  const hm=$('s-ln-hdr').value, imp=U==='imp';
  $('s-ln-hdr-wrap').hidden=isB||hm==='none'||hm==='tree'&&!!LTOOL.tree&&!/"cyls":\[\d+,/.test(JSON.stringify(LTOOL.tree)); $('s-ln-pairs-wrap').hidden=hm!=='pairs';
  $('s-ln-pl-lab').textContent='Primary lengths, port to collector, '+(imp?'in':'mm')+', in cylinder-number order (one value for all)';
  $('s-ln-sl-lab').textContent='Secondary lengths, '+(imp?'in':'mm')+', one per pair (one value for all)';
  listenShow(); if(!$('s-ln-tools').firstChild) lnToolsShow();
}
function listenStop(){ if(LTOOL.ab) lnAbStop(); try{ if(LISTEN.node) LISTEN.node.stop(); }catch(err){} LISTEN.node=null; document.querySelectorAll('#s-ln-out button[data-ln-play]').forEach(b=>b.textContent='Play'); }
function listenPlay(k){
  const run=LISTEN.runs[k]; if(!run) return;
  listenStop();
  try{
    if(!LISTEN.ctx) LISTEN.ctx=new (window.AudioContext||window.webkitAudioContext)();
    const ctx=LISTEN.ctx, r=lnOut(run), buf=ctx.createBuffer(2,r.left.length,r.sr), g=LISTEN.gain;
    const L=buf.getChannelData(0), Rr=buf.getChannelData(1);
    for(let i=0;i<r.left.length;i++){ L[i]=Math.max(-1,Math.min(1,r.left[i]*g)); Rr[i]=Math.max(-1,Math.min(1,r.right[i]*g)); }
    const node=ctx.createBufferSource(); node.buffer=buf; node.connect(ctx.destination); node.onended=()=>{ if(LISTEN.node===node) listenStop(); };
    if(ctx.state==='suspended') ctx.resume(); node.start(); LISTEN.node=node;
    const b=document.querySelector('#s-ln-out button[data-ln-play="'+k+'"]'); if(b) b.textContent='Playing…';
  }catch(err){ $('s-ln-msg').innerHTML='<div class="note bad">This browser could not play the sound ('+esc(err.message)+'). Download the WAV instead.</div>'; }
}
function listenWav(k){
  const run=LISTEN.runs[k]; if(!run) return;
  const w=PSND.wav(lnOut(run),1/LISTEN.gain), a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([w.buf],{type:'audio/wav'})); a.download='exhaust-tuner-listen-'+run.n+'.wav'; document.body.appendChild(a); a.click(); a.remove();
}
function listenShow(){
  const out=$('s-ln-out'); if(!out) return;
  const q=listenEvo(listenSpec()), key=listenKey(q);
  let h='';
  if(q.err) h+='<div class="note warn">'+esc(q.err)+'</div>';
  if(LISTEN.busy) h+='<div class="note">Rendering: every valve and every pipe section, step by step, then the room. <progress id="s-ln-bar" max="1" value="'+(LISTEN.prog||0)+'" style="width:100%"></progress></div>';
  const ref=LISTEN.runs[0];
  LISTEN.runs.forEach((run,k)=>{
    const r=run.res, d=ref&&k>0?r.leq-ref.res.leq:null;
    h+='<div class="note'+(k===0?' ok':'')+'" style="margin-top:8px"><b>'+(k===0?'Latest render':'Previous render')+'</b> · '+esc(run.q.label.plan)+', '+esc(run.q.label.load.toLowerCase())+
      ', '+esc(run.q.label.which)+(run.q.label.build?', '+esc(run.q.label.build):', pipe in '+esc(run.q.label.secs))+', '+esc(run.q.label.space.toLowerCase())+'<br>'+
      'Model level at the microphone: '+r.leq.toFixed(1)+' dB Leq, '+r.lpk.toFixed(1)+' dB peak'+(d!=null?' ('+(d>=0?'+':'')+d.toFixed(1)+' dB against the latest)':'')+
      '. Cylinder at exhaust opening: '+(r.evo.pevo/100).toFixed(2)+' bar, '+Math.round(r.cylK-273.15)+' °C'+(r.evo.fromCycle?' (closed cycle on 93'+(run.q.evoOverride&&run.q.evoOverride.knockLimited?', spark held back at the knock limit':' at best-torque spark')+')':'')+'.'+
      (k===0&&run.key!==key&&!q.err?' <span class="warn">Inputs changed since this render.</span>':'')+
      '<div class="actions" style="margin-top:6px"><button type="button" class="btn" data-ln-play="'+k+'">Play</button><button type="button" class="btn" data-ln-wav="'+k+'">Download WAV</button></div></div>';
  });
  if(LISTEN.runs.length>1) h+='<div class="actions u-mt12"><button type="button" class="btn" id="s-ln-ab">Play both, switch as they play</button><button type="button" class="btn primary" id="s-ln-flip" hidden>Switch</button></div>';
  if(LISTEN.runs.length) h+='<p class="cap">Both renders play at the same gain, so a louder design sounds louder. Full scale in the WAV is '+(1/LISTEN.gain).toFixed(0)+' Pa. '+
    '<button type="button" class="btn" id="s-ln-reset" style="padding:2px 8px">Reset the playback level</button></p>';
  h+='<details style="margin-top:8px"><summary>How the sound is made, and its limits</summary><p class="cap">Every cylinder is computed as it empties: the cylinder pressure at valve opening from a closed-cycle model on the displacement, compression and throttle above (93 octane, best-torque spark or the knock limit; Intake tab, Knock and spark), a plain fuel-air cycle on a closed throttle, then the valve lifting along its cam flank, choked and then subsonic flow, and the piston’s push. The valves and the pipes run together, step by step: each valve flows into its own pipe at the pressure that pipe holds at that instant, the waves coming back from collectors, mufflers and the tip included, so one cylinder’s pulse and a header’s scavenging change how the next one empties (that is where a Subaru’s unequal-length burble comes from). The pipe on this tab is a plane-wave waveguide: every section has its length, area and gas temperature, every area step reflects by its impedance step, junctions and splits scatter by admittance, pulses steepen down the primaries, each tip reflects the lows and radiates the rest, and the walls, a packed body, a converter and the mean flow take energy out. The firing angles are this engine’s. Checks (sound/test_pulse_sound.js): pipe modes within 1% of this tab’s; a simple expansion chamber’s transmission loss within 0.4 dB of the textbook formula; unequal-length 4-2-1 primaries carry half orders that equal ones do not. Against the owner’s Outback recordings the order spectrum misses by 6.5 to 12 dB RMS at five speeds, on estimated stock manifold lengths (OpenWAM on the same geometry: 10 to 13 dB). Method after ECU Lab (MIT), github.com/DNiev/ecu-lab.</p><ul class="cap">'+PSND.LIMITS.map(x=>'<li>'+esc(x)+'</li>').join('')+'<li>The model level is for comparing designs with each other, not a calibrated sound level: on the checks so far it reads high.</li></ul></details>';
  out.innerHTML=h; lnAbShow();
}
function listenWorkerSrc(){ return 'const PS=('+PulseSoundFactory.toString()+')();\n'+
      'self.onmessage=function(ev){ try{ var q=ev.data; q.progress=function(f){ self.postMessage({type:"progress",f:f}); };'+
      ' var r=PS.renderPipe(q); delete r.evo.vevo; self.postMessage({type:"done",res:r},[r.left.buffer,r.right.buffer]); }catch(e){ self.postMessage({type:"error",msg:String(e&&e.message||e)}); } };'; }
function listenGo(){
  const q=listenEvo(listenSpec()); if(q.err){ listenShow(); return; }
  if(LISTEN.busy) return;
  LISTEN.busy=true; LISTEN.prog=0; listenStop(); listenShow();
  const id=++LISTEN.seq;
  const fail=msg=>{ LISTEN.busy=false; $('s-ln-msg').innerHTML='<div class="note bad">The render failed: '+esc(msg)+'</div>'; listenShow(); };
  const done=res=>{
    if(id!==LISTEN.seq) return;
    LISTEN.busy=false;
    if(!LISTEN.gain) LISTEN.gain=0.89/Math.max(1e-6,res.peak);     // the first render sets the level: its peak at -1 dBFS
    LISTEN.runs.unshift({q,res,key:listenKey(q),n:Date.now()%100000}); LISTEN.runs=LISTEN.runs.slice(0,2);
    $('s-ln-msg').innerHTML=res.peak*LISTEN.gain>1?'<div class="note warn">This render is '+(20*Math.log10(res.peak*LISTEN.gain)).toFixed(1)+' dB over the playback level set by the first one, so its loudest peaks are clipped. Reset the playback level to hear it clean.</div>':'';
    listenShow(); listenPlay(0);
  };
  // in workers, one per pipe, so the page stays live and two banks render side by side; on the page itself where workers are not available
  const parts=PSND.pipesOf(q), res=parts.map(()=>null), prog=parts.map(()=>0); let ws=[];
  try{ if(!LISTEN.wurl) LISTEN.wurl=URL.createObjectURL(new Blob([listenWorkerSrc()],{type:'text/javascript'}));
    ws=parts.map(()=>new Worker(LISTEN.wurl)); }catch(err){ ws=[]; }
  if(ws.length){
    let over=false; const stop=()=>{ over=true; ws.forEach(w=>w.terminate()); };
    LISTEN.prog=0;
    ws.forEach((w,i)=>{
      w.onmessage=ev=>{ if(over) return; const d=ev.data;
        if(d.type==='progress'){ prog[i]=d.f; LISTEN.prog=prog.reduce((a,b)=>a+b,0)/prog.length; const b=document.getElementById('s-ln-bar'); if(b) b.value=LISTEN.prog; return; }
        if(d.type!=='done'){ stop(); fail(d.msg); return; }
        res[i]=d.res; prog[i]=1; w.terminate(); if(res.every(Boolean)){ over=true; done(PSND.mixPipes(res)); } };
      w.onerror=e=>{ if(over) return; stop(); fail(e.message||'worker error'); };
      w.postMessage(parts[i]); });
  } else setTimeout(()=>{ let r; try{ r=PSND.render(q); }catch(err){ fail(err.message); return; } done(r); },30);
}
$('s-ln-go').addEventListener('click',listenGo);
$('s-ln-stop').addEventListener('click',listenStop);
$('s-ln-out').addEventListener('click',ev=>{
  const p=ev.target.closest('button[data-ln-play]'); if(p){ listenPlay(+p.dataset.lnPlay); return; }
  const w=ev.target.closest('button[data-ln-wav]'); if(w){ listenWav(+w.dataset.lnWav); return; }
  if(ev.target.id==='s-ln-reset'){ const r=LISTEN.runs[0]; if(r) LISTEN.gain=0.89/Math.max(1e-6,r.res.peak); $('s-ln-msg').innerHTML=''; listenShow(); }
});
TABS.sound.render=()=>{ renderSound(); listenSync(); };
// sections typed here are meant to be heard
$('s-lay').addEventListener('change',()=>{ if($('s-lay').value==='secs') $('s-ln-src').value='pipe'; listenSync(); });
['s-ln-src','s-ln-plan'].forEach(id=>$(id).addEventListener('change',listenSync));
window.ETListen={LISTEN,listenSpec,listenBuild,PSND};    // for the page tests
'''

UI_HTML = '''      <div class="grp">Player settings</div>
      <div class="grid2" id="s-listen">
        <span class="hint" style="grid-column:1/-1" id="s-ln-where"></span>
        <label class="f" id="s-ln-load-wrap"><span class="lab">Throttle</span>
          <span class="inp"><select id="s-ln-load"><option value="wot" selected>Wide open</option><option value="part">Part throttle</option><option value="idle">Closed, idling</option><option value="overrun">Closed, fuel cut (overrun)</option></select></span></label>
        <label class="f" data-ln-pipe><span class="lab">Engine displacement</span>
          <span class="inp"><input id="s-ln-cc" type="number" step="any" inputmode="decimal" data-kind="disp" data-base="5735.5"><em data-u="disp">cu in</em></span></label>
        <label class="f" data-ln-pipe><span class="lab">Compression ratio</span>
          <span class="inp"><input id="s-ln-cr" type="number" step="0.1" inputmode="decimal" data-kind="num" data-dp="1" data-base="10"></span></label>
        <label class="f adv" data-ln-pipe><span class="lab">Bore, blank to estimate</span>
          <span class="inp"><input id="s-ln-bore" type="number" step="any" inputmode="decimal" data-kind="len" data-base=""><em data-u="len">in</em></span></label>
        <label class="f adv" data-ln-pipe><span class="lab">Exhaust opens, before BDC</span>
          <span class="inp"><input id="s-ln-evo" type="number" step="any" inputmode="decimal" data-kind="num" data-dp="0" data-base="60"><em>°</em></span></label>
        <label class="f adv" id="s-ln-evc-wrap"><span class="lab">Exhaust closes, after TDC</span>
          <span class="inp"><input id="s-ln-evc" type="number" step="any" inputmode="decimal" data-kind="num" data-dp="0" data-base="10"><em>°</em></span></label>
        <label class="f adv"><span class="lab">Valve overlap at 0.050 in lift (lope)</span>
          <span class="inp"><input id="s-ln-ovl" type="number" step="any" inputmode="decimal" data-kind="num" data-dp="0" data-base="0"><em>°</em></span></label>
        <label class="f" id="s-ln-boost-wrap" hidden><span class="lab">Boost at full throttle</span>
          <span class="inp"><input id="s-ln-boost" type="number" step="any" inputmode="decimal" data-kind="press" data-base="55.158"><em data-u="press">psi</em></span></label>
        <label class="f" id="s-ln-tone-wrap" hidden><span class="lab">Turbo or blower tone</span>
          <span class="inp"><select id="s-ln-tone"><option value="off" selected>Off</option><option value="on">On (level estimated)</option></select></span></label>
        <label class="f span2" data-ln-pipe><span class="lab">Header (what each cylinder blows into first)</span>
          <span class="inp"><select id="s-ln-hdr"><option value="none" selected>None: every cylinder into section 1</option><option value="prim">A primary per cylinder, into one collector</option><option value="pairs">Primaries in pairs, then secondaries (4-2-1, tri-Y)</option><option value="tree">As it is on the Builder tab, every merge</option></select></span></label>
        <div class="grid2" id="s-ln-hdr-wrap" style="grid-column:1/-1" hidden>
          <label class="f"><span class="lab">Primary inside diameter</span>
            <span class="inp"><input id="s-ln-pd" type="number" step="any" inputmode="decimal" data-kind="len" data-base="38"><em data-u="len">in</em></span></label>
          <label class="f span2"><span class="lab" id="s-ln-pl-lab">Primary lengths, port to collector, in cylinder-number order (one value for all)</span>
            <span class="inp"><input id="s-ln-pl" type="text" inputmode="decimal" placeholder="17, 23.6, 17, 23.6" autocomplete="off"></span></label>
          <div class="grid2" id="s-ln-pairs-wrap" style="grid-column:1/-1" hidden>
            <label class="f span2"><span class="lab">Pairs, by cylinder number</span>
              <span class="inp"><input id="s-ln-pairs" type="text" placeholder="1,3; 2,4" value="1,3; 2,4" autocomplete="off"></span></label>
            <label class="f"><span class="lab">Secondary inside diameter</span>
              <span class="inp"><input id="s-ln-sd" type="number" step="any" inputmode="decimal" data-kind="len" data-base="45"><em data-u="len">in</em></span></label>
            <label class="f span2"><span class="lab" id="s-ln-sl-lab">Secondary lengths, one per pair</span>
              <span class="inp"><input id="s-ln-sl" type="text" inputmode="decimal" placeholder="13.8, 25.6" autocomplete="off"></span></label>
          </div>
          <span class="hint" style="grid-column:1/-1">Section 1 then starts where everything has met. The primaries run at the gas temperature at the start of the pipe.</span>
        </div>
        <label class="f"><span class="lab">Microphone from the tip, on the ground</span>
          <span class="inp"><input id="s-ln-mic" type="number" step="any" inputmode="decimal" data-kind="len" data-base="914.4"><em data-u="len">in</em></span></label>
        <label class="f"><span class="lab">Room (reverb)</span>
          <span class="inp"><select id="s-ln-space"><option value="lot" selected>Open lot, a wall nearby</option><option value="shop">Shop or garage</option><option value="off">Off, ground only</option></select></span></label>
        <label class="f" id="s-ln-both-wrap"><span class="lab">The other cylinders’ pipe</span>
          <span class="inp"><select id="s-ln-both"><option value="on" selected>Play both pipes (its mirror image)</option><option value="off">This pipe only</option></select></span></label>
        <label class="f adv" id="s-ln-secs-wrap"><span class="lab">Length</span>
          <span class="inp"><input id="s-ln-secs" type="number" step="1" inputmode="numeric" data-kind="num" data-dp="0" data-base="6"><em>s</em></span></label>
      </div>
'''

TOP_HTML = '''    <style>
      #panel-sound{grid-template-areas:"hear" "key" "draw" "inputs" "details"}
      #s-hear{grid-area:hear;min-width:0}
      #s-hear h3{margin:0 0 4px}
      #s-hear .grid2{align-items:end}
      #s-hear .note{overflow-wrap:anywhere}
      @media (min-width:900px){#panel-sound{grid-template-areas:"hear hear" "inputs key" "inputs draw" "inputs details";grid-template-rows:auto auto auto 1fr}
        #s-hear .grid2{grid-template-columns:repeat(3,minmax(0,1fr))}}
      @media print{#s-hear{display:none}}
    </style>
    <div class="card" id="s-hear">
      <h3>Hear my exhaust</h3>
      <p class="cap u-mt0" id="s-ln-now" aria-live="polite"></p>
      <div class="grid2">
        <label class="f"><span class="lab">Exhaust</span>
          <span class="inp"><select id="s-ln-src"><option value="build" selected>The exhaust you built</option><option value="pipe">The pipe typed on this tab</option></select></span></label>
        <label class="f"><span class="lab">Play</span>
          <span class="inp"><select id="s-ln-plan"><option value="drive" selected>Test run: idle, two blips, a full pull, lift off</option><option value="sweep">Sweep, idle to redline</option><option value="idle">Idle, held</option><option value="cruise">Cruise, held</option><option value="red">Redline, held</option><option value="rpm">One speed, held</option></select></span></label>
        <label class="f" id="s-ln-rpm-wrap" hidden><span class="lab">Engine speed</span>
          <span class="inp"><input id="s-ln-rpm" type="number" step="any" inputmode="decimal" data-kind="num" data-dp="0" data-base="3000"><em>rpm</em></span></label>
      </div>
      <div class="actions"><button type="button" class="btn primary" id="s-ln-go">Hear my exhaust</button><button type="button" class="btn" id="s-ln-stop">Stop</button></div>
      <div id="s-ln-msg"></div>
      <div id="s-ln-out"></div>
      <div id="s-ln-tools" class="u-mt12"></div>
    </div>
'''
TB, TE = '<!--@LISTEN_TOP_BEGIN@-->', '<!--@LISTEN_TOP_END@-->'
if TB not in s:
    rep('    <div class="area-key" id="sound-key"></div>', TB + TE + '\n    <div class="area-key" id="sound-key"></div>')
    rep("Hear the build, check drone at cruise and the street noise test. Press “Hear my exhaust”, or use the quick preview on the Quick tab.", "Hear the build with “Hear my exhaust”, check drone at cruise and the street noise test.")
    rep(">Hear my exhaust'+(LE?' ('+wsndEstTxt(LE)+')':'')+'</button></div>'", ">Hear my exhaust, detailed model'+(LE?' ('+wsndEstTxt(LE)+')':'')+'</button></div>'")
    rep('class="btn primary" data-wsnd="listen"', 'class="btn" data-wsnd="listen"')

if first:
    # section types: a packed body and a converter body, beside the plain chamber
    s, nk = re.subn(r'<option value="box"( selected)?>Muffler, cat or resonator body</option>',
        r'<option value="box"\1>Chamber body: muffler or resonator, no packing</option><option value="pack">Packed muffler body (glass pack, straight-through)</option><option value="cat">Catalytic converter body</option>', s)
    if nk != 10: sys.exit('expected 10 section type selects, found %d' % nk)
    rep("if(sc.kind==='box') mk('rect'", "if(sc.kind&&sc.kind!=='pipe') mk('rect'")
    rep('      <div class="grp">Pipe and shell vibration</div>', HB + HE + '\n      <div class="grp">Pipe and shell vibration</div>')
    # module and UI inside the main script's closure, just before it shows the first tab
    tail = '\nshowTab();\n})();'
    k = s.rindex(tail)
    s = s[:k] + '\n' + B + E + s[k:]
i, j = s.index(TB), s.index(TE) + len(TE)
s = s[:i] + TB + '\n' + TOP_HTML + TE + s[j:]
i, j = s.index(HB), s.index(HE) + len(HE)
s = s[:i] + HB + '\n' + UI_HTML + HE + s[j:]
i, j = s.index(B), s.index(E) + len(E)
s = s[:i] + B + '\n' + mod + '\n' + UI_JS + '\n' + open(os.path.join(ROOT, 'web', 'listen', 'listen_tools.js'), encoding='utf-8').read().rstrip('\n') + '\n' + E + s[j:]
open(PAGE, 'w', encoding='utf-8').write(s)
print('ok', 'first run' if first else 'module refreshed', len(s))
