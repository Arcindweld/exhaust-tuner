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

UI_JS = r'''
/* ===== Sound tab: Listen (sound/pulse_sound.js, after ECU Lab) ===== */
const PSND=PulseSoundFactory();
const LISTEN={runs:[],ctx:null,node:null,gain:null,busy:false,seq:0};
function listenSpec(){
  const sp=soundParams(); if(sp.err) return {err:sp.err};
  const e=sp.e, p=sp.p;
  if(e.cyc==='r') return {err:'Listening is not modelled for rotary engines yet: the exhaust event here is a piston with a valve or a port.'};
  const plan=$('s-ln-plan').value;
  if(!(val('s-ln-cc')>0)) return {err:'Fill in the engine displacement under Listen.'};
  if(!(val('s-ln-cr')>1)) return {err:'The compression ratio must be above 1.'};
  if(!(val('s-ln-evo')>0&&val('s-ln-evo')<120)) return {err:'Exhaust opening must be between 0 and 120° before BDC.'};
  let trunk, split=null;
  const keep=list=>list.filter(x=>x.L>0).map(x=>({L:x.L,A:x.A,c:x.c,kind:x.kind||'pipe'}));
  if(p.secs){ trunk=keep(p.secs); if(p.secs.split) split={a:keep(p.secs.split.a),b:keep(p.secs.split.b)};
    if(!trunk.length||(split&&(!split.a.length||!split.b.length))) return {err:'Every part of the pipe needs at least one section with a length.'}; }
  else { if(!(p.dpipe>0)) return {err:'Fill in the tube size under Pipe and shell vibration: the one-size pipe takes its size from there.'};
    trunk=[{L:p.len/1000,A:Math.PI/4*(p.dpipe/1000)**2,c:sos(p.egt),kind:'pipe'}]; }
  const rpm={idle:p.idle,cruise:p.cruise,red:p.red,rpm:val('s-ln-rpm')};
  const pl=plan==='sweep'?{mode:'sweep',from:p.idle,to:p.red}:{mode:'hold',rpm:rpm[plan]};
  if(pl.mode==='hold'&&!(pl.rpm>0)) return {err:'Fill in the engine speed to play.'};
  const ind=sp.ind, boosted=ind!=='na';
  // a turbo's or blower's tone: its frequency from the Induction fields (a turbo's shaft speed taken as rising with engine speed to the
  // full-boost figure at redline, an estimate); its level is not computed, and is set 15 dB under the exhaust note
  let tone=null;
  if(boosted&&$('s-ln-tone').value==='on'){
    const hz=ind==='roots'?(r=>r*val('s-rratio')*2*Math.round(val('s-lobes'))/60):ind==='screw'?(r=>r*val('s-sratio')*Math.round(val('s-mlobes'))/60):
      ind==='centri'?(r=>r*val('s-belt')*val('s-step')*Math.round(val('s-blades'))/60):(r=>val('s-nt')*Math.min(1,r/p.red)/60);
    if(Number.isFinite(hz(p.red))&&hz(p.red)>0) tone={hz,relDb:-15};
  }
  return {sr:44100,seconds:Math.min(20,Math.max(1,val('s-ln-secs')||6)),cycle:p.pp.cycle,angles:p.pp.angles.slice(),cylTotal:e.order.length,
    ccTotal:val('s-ln-cc'),bore:val('s-ln-bore')>0?val('s-ln-bore'):null,cr:val('s-ln-cr'),evo:val('s-ln-evo'),evc:val('s-ln-evc'),twoStroke:e.cyc==='2',
    overlap:val('s-ln-ovl')||0,plan:pl,load:$('s-ln-load').value,boostKpa:boosted?Math.max(0,val('s-ln-boost')||0):0,
    sys:{trunk,split,turbo:sp.turbo},micM:Math.max(0.1,(val('s-ln-mic')||914.4)/1000),space:$('s-ln-space').value,seed:7,tone,
    label:{plan:$('s-ln-plan').selectedOptions[0].textContent+(pl.mode==='hold'?' ('+Math.round(pl.rpm)+' rpm)':' ('+Math.round(pl.from)+' to '+Math.round(pl.to)+' rpm)'),
      load:$('s-ln-load').selectedOptions[0].textContent,which:sp.which,secs:p.secs?allSecs(p.secs).length+' sections'+(p.secs.split?', two tips':''):'one size',
      space:$('s-ln-space').selectedOptions[0].textContent}};
}
const listenKey=q=>q&&!q.err?JSON.stringify(Object.assign({},q,{tone:q.tone?1:0,label:0})):'';
function listenSync(){
  const ind=$('s-ind').value, boosted=ind!=='na', e=engineFrom('s');
  $('s-ln-rpm-wrap').hidden=$('s-ln-plan').value!=='rpm';
  $('s-ln-boost-wrap').hidden=!boosted; $('s-ln-tone-wrap').hidden=!boosted;
  $('s-ln-evc-wrap').hidden=e.cyc==='2';
  listenShow();
}
function listenStop(){ try{ if(LISTEN.node) LISTEN.node.stop(); }catch(err){} LISTEN.node=null; document.querySelectorAll('#s-ln-out button[data-ln-play]').forEach(b=>b.textContent='Play'); }
function listenPlay(k){
  const run=LISTEN.runs[k]; if(!run) return;
  listenStop();
  try{
    if(!LISTEN.ctx) LISTEN.ctx=new (window.AudioContext||window.webkitAudioContext)();
    const ctx=LISTEN.ctx, r=run.res, buf=ctx.createBuffer(2,r.left.length,r.sr), g=LISTEN.gain;
    const L=buf.getChannelData(0), Rr=buf.getChannelData(1);
    for(let i=0;i<r.left.length;i++){ L[i]=Math.max(-1,Math.min(1,r.left[i]*g)); Rr[i]=Math.max(-1,Math.min(1,r.right[i]*g)); }
    const node=ctx.createBufferSource(); node.buffer=buf; node.connect(ctx.destination); node.onended=()=>{ if(LISTEN.node===node) listenStop(); };
    if(ctx.state==='suspended') ctx.resume(); node.start(); LISTEN.node=node;
    const b=document.querySelector('#s-ln-out button[data-ln-play="'+k+'"]'); if(b) b.textContent='Playing…';
  }catch(err){ $('s-ln-msg').innerHTML='<div class="note bad">This browser could not play the sound ('+esc(err.message)+'). Download the WAV instead.</div>'; }
}
function listenWav(k){
  const run=LISTEN.runs[k]; if(!run) return;
  const w=PSND.wav(run.res,1/LISTEN.gain), a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([w.buf],{type:'audio/wav'})); a.download='exhaust-tuner-listen-'+run.n+'.wav'; document.body.appendChild(a); a.click(); a.remove();
}
function listenShow(){
  const out=$('s-ln-out'); if(!out) return;
  const q=listenSpec(), key=listenKey(q);
  let h='';
  if(q.err) h+='<div class="note warn">'+esc(q.err)+'</div>';
  if(LISTEN.busy) h+='<div class="note">Rendering… the pipes, every exhaust event and the room are being computed.</div>';
  const ref=LISTEN.runs[0];
  LISTEN.runs.forEach((run,k)=>{
    const r=run.res, d=ref&&k>0?r.leq-ref.res.leq:null;
    h+='<div class="note'+(k===0?' ok':'')+'" style="margin-top:8px"><b>'+(k===0?'Latest render':'Previous render')+'</b> · '+esc(run.q.label.plan)+', '+esc(run.q.label.load.toLowerCase())+
      ', '+esc(run.q.label.which)+', pipe in '+esc(run.q.label.secs)+', '+esc(run.q.label.space.toLowerCase())+'<br>'+
      'Model level at the microphone: '+r.leq.toFixed(1)+' dB Leq, '+r.lpk.toFixed(1)+' dB peak'+(d!=null?' ('+(d>=0?'+':'')+d.toFixed(1)+' dB against the latest)':'')+
      '. Cylinder at exhaust opening: '+(r.evo.pevo/100).toFixed(2)+' bar, '+Math.round(r.cylK-273.15)+' °C.'+
      (k===0&&run.key!==key&&!q.err?' <span class="warn">Inputs changed since this render.</span>':'')+
      '<div class="actions" style="margin-top:6px"><button type="button" class="btn" data-ln-play="'+k+'">Play</button><button type="button" class="btn" data-ln-wav="'+k+'">Download WAV</button></div></div>';
  });
  if(LISTEN.runs.length) h+='<p class="cap">Both renders play at the same gain, so a louder design sounds louder. Full scale in the WAV is '+(1/LISTEN.gain).toFixed(0)+' Pa. '+
    '<button type="button" class="btn" id="s-ln-reset" style="padding:2px 8px">Reset the playback level</button></p>';
  h+='<details style="margin-top:8px"><summary>How the sound is made, and its limits</summary><p class="cap">Each cylinder’s exhaust event is computed: the cylinder pressure at valve opening from a fuel-air cycle on the displacement, compression and throttle above; blowdown through the valve, choked then subsonic, into the first pipe’s impedance; then the piston’s push. Every pulse steepens on its way down the first two sections. It is then played through the impulse response of the pipe on this tab: a plane-wave waveguide in which every section has its length, area and gas temperature, every area step reflects by its impedance step, a split is a three-way junction, each tip reflects the lows and radiates the rest, the walls, a packed body and a converter take energy out, and the mean flow damps it all. The firing angles are this engine’s, so the rhythm comes from the firing order. Checked against the page’s pipe modes (within 1%) and against the textbook expansion-chamber transmission loss (within 0.4 dB): sound/test_pulse_sound.js. Method after ECU Lab (MIT), github.com/DNiev/ecu-lab.</p><ul class="cap">'+PSND.LIMITS.map(x=>'<li>'+esc(x)+'</li>').join('')+'<li>The model level is for comparing designs with each other, not a calibrated sound level: on the checks so far it reads high.</li></ul></details>';
  out.innerHTML=h;
}
function listenGo(){
  const q=listenSpec(); if(q.err){ listenShow(); return; }
  if(LISTEN.busy) return;
  LISTEN.busy=true; listenStop(); listenShow();
  const id=++LISTEN.seq;
  setTimeout(()=>{
    let res;
    try{ res=PSND.render(q); }catch(err){ LISTEN.busy=false; $('s-ln-msg').innerHTML='<div class="note bad">The render failed: '+esc(err.message)+'</div>'; listenShow(); return; }
    if(id!==LISTEN.seq) return;
    LISTEN.busy=false;
    if(!LISTEN.gain) LISTEN.gain=0.89/Math.max(1e-6,res.peak);     // the first render sets the level: its peak at -1 dBFS
    LISTEN.runs.unshift({q,res,key:listenKey(q),n:Date.now()%100000}); LISTEN.runs=LISTEN.runs.slice(0,2);
    $('s-ln-msg').innerHTML=res.peak*LISTEN.gain>1?'<div class="note warn">This render is '+(20*Math.log10(res.peak*LISTEN.gain)).toFixed(1)+' dB over the playback level set by the first one, so its loudest peaks are clipped. Reset the playback level to hear it clean.</div>':'';
    listenShow(); listenPlay(0);
  },30);
}
$('s-ln-go').addEventListener('click',listenGo);
$('s-ln-stop').addEventListener('click',listenStop);
$('s-ln-out').addEventListener('click',ev=>{
  const p=ev.target.closest('button[data-ln-play]'); if(p){ listenPlay(+p.dataset.lnPlay); return; }
  const w=ev.target.closest('button[data-ln-wav]'); if(w){ listenWav(+w.dataset.lnWav); return; }
  if(ev.target.id==='s-ln-reset'){ const r=LISTEN.runs[0]; if(r) LISTEN.gain=0.89/Math.max(1e-6,r.res.peak); $('s-ln-msg').innerHTML=''; listenShow(); }
});
TABS.sound.render=()=>{ renderSound(); listenSync(); };
window.ETListen={LISTEN,listenSpec};    // for the page tests
'''

UI_HTML = '''      <div class="grp">Listen</div>
      <div class="grid2" id="s-listen">
        <span class="hint" style="grid-column:1/-1">Hear this pipe before it is built: the engine above, the pipe and its sections as entered, computed and played here.</span>
        <label class="f span2"><span class="lab">Play</span>
          <span class="inp"><select id="s-ln-plan"><option value="sweep" selected>Sweep, idle to redline</option><option value="idle">Idle, held</option><option value="cruise">Cruise, held</option><option value="red">Redline, held</option><option value="rpm">One speed, held</option></select></span></label>
        <label class="f" id="s-ln-rpm-wrap" hidden><span class="lab">Engine speed</span>
          <span class="inp"><input id="s-ln-rpm" type="number" step="any" inputmode="decimal" data-kind="num" data-dp="0" data-base="3000"><em>rpm</em></span></label>
        <label class="f"><span class="lab">Throttle</span>
          <span class="inp"><select id="s-ln-load"><option value="wot" selected>Wide open</option><option value="part">Part throttle</option><option value="idle">Closed, idling</option><option value="overrun">Closed, fuel cut (overrun)</option></select></span></label>
        <label class="f"><span class="lab">Engine displacement</span>
          <span class="inp"><input id="s-ln-cc" type="number" step="any" inputmode="decimal" data-kind="disp" data-base="5735.5"><em data-u="disp">cu in</em></span></label>
        <label class="f"><span class="lab">Compression ratio</span>
          <span class="inp"><input id="s-ln-cr" type="number" step="0.1" inputmode="decimal" data-kind="num" data-dp="1" data-base="10"></span></label>
        <label class="f adv"><span class="lab">Bore, blank to estimate</span>
          <span class="inp"><input id="s-ln-bore" type="number" step="any" inputmode="decimal" data-kind="len" data-base=""><em data-u="len">in</em></span></label>
        <label class="f adv"><span class="lab">Exhaust opens, before BDC</span>
          <span class="inp"><input id="s-ln-evo" type="number" step="any" inputmode="decimal" data-kind="num" data-dp="0" data-base="60"><em>°</em></span></label>
        <label class="f adv" id="s-ln-evc-wrap"><span class="lab">Exhaust closes, after TDC</span>
          <span class="inp"><input id="s-ln-evc" type="number" step="any" inputmode="decimal" data-kind="num" data-dp="0" data-base="10"><em>°</em></span></label>
        <label class="f adv"><span class="lab">Valve overlap at 0.050 in lift (lope)</span>
          <span class="inp"><input id="s-ln-ovl" type="number" step="any" inputmode="decimal" data-kind="num" data-dp="0" data-base="0"><em>°</em></span></label>
        <label class="f" id="s-ln-boost-wrap" hidden><span class="lab">Boost at full throttle</span>
          <span class="inp"><input id="s-ln-boost" type="number" step="any" inputmode="decimal" data-kind="press" data-base="55.158"><em data-u="press">psi</em></span></label>
        <label class="f" id="s-ln-tone-wrap" hidden><span class="lab">Turbo or blower tone</span>
          <span class="inp"><select id="s-ln-tone"><option value="off" selected>Off</option><option value="on">On (level estimated)</option></select></span></label>
        <label class="f"><span class="lab">Microphone from the tip, on the ground</span>
          <span class="inp"><input id="s-ln-mic" type="number" step="any" inputmode="decimal" data-kind="len" data-base="914.4"><em data-u="len">in</em></span></label>
        <label class="f"><span class="lab">Room (reverb)</span>
          <span class="inp"><select id="s-ln-space"><option value="lot" selected>Open lot, a wall nearby</option><option value="shop">Shop or garage</option><option value="off">Off, ground only</option></select></span></label>
        <label class="f adv"><span class="lab">Length</span>
          <span class="inp"><input id="s-ln-secs" type="number" step="1" inputmode="numeric" data-kind="num" data-dp="0" data-base="6"><em>s</em></span></label>
        <div class="actions" style="grid-column:1/-1;margin-top:0"><button type="button" class="btn" id="s-ln-go">Render and play</button><button type="button" class="btn" id="s-ln-stop">Stop</button></div>
        <div id="s-ln-msg" style="grid-column:1/-1"></div>
        <div id="s-ln-out" style="grid-column:1/-1"></div>
      </div>
'''

if first:
    # section types: a packed body and a converter body, beside the plain chamber
    s, nk = re.subn(r'<option value="box"( selected)?>Muffler, cat or resonator body</option>',
        r'<option value="box"\1>Chamber body: muffler or resonator, no packing</option><option value="pack">Packed muffler body (glass pack, straight-through)</option><option value="cat">Catalytic converter body</option>', s)
    if nk != 10: sys.exit('expected 10 section type selects, found %d' % nk)
    rep("if(sc.kind==='box') mk('rect'", "if(sc.kind&&sc.kind!=='pipe') mk('rect'")
    rep('      <div class="grp">Pipe and shell vibration</div>', UI_HTML + '      <div class="grp">Pipe and shell vibration</div>')
    # module and UI inside the main script's closure, just before it shows the first tab
    tail = '\nshowTab();\n})();'
    k = s.rindex(tail)
    s = s[:k] + '\n' + B + E + s[k:]
i, j = s.index(B), s.index(E) + len(E)
s = s[:i] + B + '\n' + mod + '\n' + UI_JS + '\n' + E + s[j:]
open(PAGE, 'w', encoding='utf-8').write(s)
print('ok', 'first run' if first else 'module refreshed', len(s))
