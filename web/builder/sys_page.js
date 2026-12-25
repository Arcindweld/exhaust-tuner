/* System Builder: the Builder tab. Runs inside the page's own script (U, MM, L, cdim, clen, esc, figT, sec, showInput,
   readInput, setBase, val, engineFlow, catTabParams, PROJ_UI come from it). Every name starts with xb. State: XB.sys
   (SysCore's system; saved with a project through PROJ_UI.xb), the rest is the session's. */
const xbC=window.SysCore;
const XB={sys:xbC.newSystem(),kept:null,card:{job:'',who:'',shop:'',mail:'',note:''},quote:null,scan:null};
const XBS={sel:null,act:{par:null,k:0},undo:[],redo:[],view:null,lay:null,res:null,scan:null,grid:null,clr:null,pick:false,formKey:'',by:'speed',timer:0,scanMsg:'',scanRaw:null,scanPos:{x:0,y:0,z:0,turn:0,up:'z'}};
const xbPsi=pa=>U==='imp'?(pa/6894.757).toFixed(2):(pa/1000).toFixed(2), xbPsiU=()=>U==='imp'?'psi':'kPa', xbPsiA=pa=>U==='imp'?(pa/1000).toFixed(2)+' kPa':(pa/6894.757).toFixed(2)+' psi';
const xbP=pa=>xbPsi(pa)+' '+xbPsiU()+' ('+xbPsiA(pa)+')';
const xbV=v=>U==='imp'?(v*3.28084).toFixed(0)+' ft/s ('+v.toFixed(0)+' m/s)':v.toFixed(0)+' m/s ('+(v*3.28084).toFixed(0)+' ft/s)';
const xbThin=mm=>U==='imp'?(mm/MM).toFixed(3)+' in ('+mm.toFixed(2)+' mm)':mm.toFixed(2)+' mm ('+(mm/MM).toFixed(3)+' in)';   // a wall: three places
// cooling, kept as degrees C per metre, typed in the units chosen
const xbCool=()=>U==='imp'?1.8*0.3048:1, xbShow=el=>{ if(el.dataset.f==='cool'&&el.dataset.g==='f') el.value=String(+(el._b*xbCool()).toFixed(1)); else showInput(el); }, xbRead=el=>{ readInput(el); if(el.dataset.f==='cool'&&el.dataset.g==='f') el._b/=xbCool(); };
const XB_FAST=0.35;   // Mach: over this the page's other tabs already warn that simple loss sums start to read low (0.3 on the Cats tab); a flag, not a limit
/* ----- words for a part ----- */
const XB_MUF={pack:'Straight-through, packed',chamber:'Chambered',rated:'By the maker’s flow rating'};
function xbName(p){ const n=xbC.TYPES[p.type].name; return p.type==='muffler'?(p.kind==='pack'?'Straight-through muffler':p.kind==='chamber'?'Chambered muffler':'Muffler, rated flow'):n; }
function xbSay(q){ const p=q.p, od=cdim(q.od);
  if(p.type==='straight'||p.type==='flex'||p.type==='tip') return od+' × '+clen(p.L)+' long';
  if(p.type==='bend'||p.type==='turndown') return od+', '+(+p.ang.toFixed(1))+'°, '+cdim(p.clr)+' centerline radius';
  if(p.type==='pie') return od+', '+(+p.ang.toFixed(1))+'°, '+(xbC.pieWelds(p.ang,p.per90)+1)+' pieces, '+cdim(p.clr)+' centerline radius';
  if(p.type==='vband') return od; if(p.type==='reducer') return od+' to '+cdim(p.od2)+', '+clen(p.L)+' long';
  if(p.type==='cat') return cdim(p.D)+' × '+clen(p.L)+' brick, '+Math.round(p.cpsi)+' cells per square inch';
  if(p.type==='muffler') return cdim(p.D)+' × '+clen(p.L)+' body, '+od+' in and out'; if(p.type==='merge') return 'two '+od+' into '+cdim(p.od2)+', '+(+p.ang.toFixed(1))+'° each side'; if(p.type==='split') return od+' to two '+cdim(p.od2)+', '+(+p.ang.toFixed(1))+'° each side'; return od; }
/* ----- changing the system: every change goes through here, so undo has it ----- */
function xbDo(fn,key){ const was=JSON.stringify(XB.sys); if(fn()===false) return false; XBS.fit=xbC.fit(XB.sys); if(!(key&&key===XBS.lastKey)) XBS.undo.push(was); XBS.lastKey=key||null; if(XBS.undo.length>100) XBS.undo.shift(); XBS.redo=[]; if(typeof INPUT_GEN==='number') INPUT_GEN++; xbRefresh(); return true; }
function xbStep(from,to){ if(!from.length) return; to.push(JSON.stringify(XB.sys)); XB.sys=JSON.parse(from.pop()); XBS.lastKey=null; XBS.formKey=''; xbRefresh(); }
function xbEnds(){ return XBS.lay?XBS.lay.open.filter(o=>!o.done):[]; }
// a part of side B (the second start's pipe) is picked: parts go in behind it, and the fitted run to the merge follows
const xbOnB=()=>{ const f=XBS.sel&&xbC.find(XB.sys,XBS.sel); return !!f&&f.rk!=='root'; };
// the join whose side a part belongs to (or the merge itself), and what to call its start
const xbJoin=id=>{ const f=id&&xbC.find(XB.sys,id); return f&&XBS.lay.joins.find(j=>j.id===(f.rk!=='root'?f.rk:f.p.id))||null; }, xbSideName=n=>XBS.lay.joins.length>1?'start '+(n+1):'side B';
function xbAdd(type){
  if(xbOnB()){ const q=XBS.lay.parts.find(x=>x.p.id===XBS.sel), J=xbJoin(XBS.sel), p=xbC.makePart(type,null,J.od); if('roll' in p){ const r=xbC.clockToward(q.F,[0,0,-1]); if(r!==null) p.roll=Math.round(r*10)/10; } if(p.od2) p.od2=J.od;
    if(xbDo(()=>xbC.insertAfterB(XB.sys,XBS.sel,p))){ XBS.sel=p.id; XBS.formKey=''; xbRefresh(); } return; }
  if(!xbEnds().length) return;
  const e=xbEnds().find(o=>o.par===XBS.act.par&&o.k===XBS.act.k)||xbEnds()[0];
  if(type==='merge'){ let m=null; if(xbDo(()=>{ m=xbC.addMerge(XB.sys,{par:e.par,k:e.k}); return !!m; })){ XBS.sel=m.id; XBS.act={par:m.id,k:0}; XBS.formKey=''; xbRefresh(); } return; }
  const p=xbC.makePart(type,null,e.od);
  // a new bend starts out turning a useful way: down off a level or rising pipe, level again off one that points down
  if('roll' in p&&type!=='split'){ const r=xbC.clockToward(e.F,e.F.t[2]>-0.5?[0,0,-1]:[1,0,0]); if(r!==null) p.roll=Math.round(r*10)/10;
    if(e.F.t[2]<-0.5) p.ang=Math.round(Math.acos(Math.max(-1,Math.min(1,e.F.t[0])))*1800/Math.PI)/10; }   // off a drop: by the whole angle, so it runs level
  if(type==='split'){ const r=xbC.clockToward(e.F,[0,1,0]); if(r!==null) p.roll=Math.round(r*10)/10; }
  xbDo(()=>xbC.attach(XB.sys,{par:e.par,k:e.k},p)); XBS.sel=p.id; XBS.act={par:p.id,k:0}; XBS.formKey=''; xbRefresh();
}
/* ----- a finished example, so the tab never opens on an empty floor ----- */
function xbExample(){ const s=xbC.newSystem(); Object.assign(s.start,{x:0,y:250,z:650}); let par=null,k=0,od=s.start.od; const a=(t,o)=>{ const p=xbC.makePart(t,o,od); xbC.attach(s,{par,k},p); par=p.id; k=0; if(p.od2) od=p.od2; return p; };
  a('vband'); a('pie',{ang:90,clr:114.3,per90:5,roll:180}); a('straight',{L:152.4}); a('bend',{ang:90,clr:114.3,roll:0}); a('flex'); a('cat'); a('straight',{L:914.4}); a('muffler',{L:457.2}); a('straight',{L:914.4}); a('bend',{ang:30,clr:114.3,roll:0}); a('bend',{ang:30,clr:114.3,roll:180}); return s; }
/* ----- fields ----- */
function xbField(group,key,label,kind,v,min,max,cls){ const u=kind==='len'||kind==='long'?'<em>'+(U==='imp'?'in':'mm')+'</em>':kind==='deg'?'<em>°</em>':kind==='temp'?'<em>'+(U==='imp'?'°F':'°C')+'</em>':'';
  const dk=kind==='long'?'len':kind==='deg'?'num':kind;
  return '<label class="f'+(cls?' '+cls:'')+'"><span class="lab">'+label+'</span><span class="inp"><input class="xbin" id="xb-'+group+'-'+key+'" type="number" step="any" inputmode="decimal" data-g="'+group+'" data-k="'+group+'.'+key+'" data-f="'+key+'" data-kind="'+dk+'" data-dp="'+(kind==='deg'?1:3)+'" data-v="'+v+'"'+(min!=null?' data-min="'+min+'" data-max="'+max+'"':'')+'>'+u+'</span>'+(dk==='len'?'<span class="hint xbalt"></span>':'')+'</label>'; }
const xbAlt=el=>{ const h=el.closest('.f').querySelector('.xbalt'); if(h) h.textContent=Number.isFinite(el._b)?(U==='imp'?el._b.toFixed(1)+' mm':(el._b/MM).toFixed(3)+' in'):''; };
const XB_DIRS=[['Up',[0,0,1]],['Down',[0,0,-1]],['Left',[0,-1,0]],['Right',[0,1,0]],['Rear',[1,0,0]],['Front',[-1,0,0]]];
function xbForms(){
  document.querySelectorAll('#xb-card .xbtxt').forEach(el=>{ const v=(XB.card||{})[el.dataset.f]||''; if(el!==document.activeElement&&el.value!==v) el.value=v; });
  const s=XB.sys, q=XBS.sel&&XBS.lay.parts.find(x=>x.p.id===XBS.sel), key=JSON.stringify([U,XBS.sel,q&&q.p.type,q&&q.p.kind,s.start.kind,s.flow.by,s.target.on,XBS.lay.joins.map(j=>j.id).join(),q&&q.p.auto,!!XBS.scan,XBS.undo.length&&!XBS.lastKey?XBS.undo.length:0,XBS.redo.length]);
  if(key===XBS.formKey) return; XBS.formKey=key;
  let h='';
  if(q&&q.p.auto){ h+='<div class="grp">Picked part: '+esc(xbName(q.p))+', fitted</div><p class="cap u-m0">'+xbSay(q)+'. This piece is worked out so that '+xbSideName(XBS.lay.joins.indexOf(xbJoin(q.p.id))+1)+' reaches the merge, and is made again whenever something moves. Parts you add now go in ahead of the fitted ones.</p><div class="grid2 u-mt12">'+xbField('w'+(XBS.lay.joins.indexOf(xbJoin(q.p.id))||''),'clr','Bend radius to fit with','len',xbJoin(q.p.id).side.clr||1.5*q.od,15,1500)+'</div>'; }
  else if(q){ const p=q.p;
    h+='<div class="grp">Picked part: '+esc(xbName(p))+'</div><div class="grid2">'+xbC.TYPES[p.type].f.filter(f=>f[2]!=='pick'&&!((f[0]==='cfm'||f[0]==='inh')&&p.kind!=='rated')).map(f=>xbField('p',f[0],f[1],f[2],p[f[0]],f[4],f[5])).join('')+
      (p.type==='muffler'?'<label class="f span2"><span class="lab">Inside</span><span class="inp"><select id="xb-kind">'+Object.keys(XB_MUF).map(k=>'<option value="'+k+'"'+(p.kind===k?' selected':'')+'>'+XB_MUF[k]+'</option>').join('')+'</select></span></label>':'')+'</div>'+
      ('roll' in p?'<p class="lab u-mt12" id="xb-dirlab">'+(p.type==='split'?'First side goes toward':p.type==='merge'?'The other pipe comes from':'Turn it toward')+'</p><div class="xbdirs" role="group" aria-labelledby="xb-dirlab">'+XB_DIRS.map((d,i)=>'<button type="button" class="btn" data-xbdir="'+i+'"'+(xbC.clockToward(q.F,d[1])===null?' disabled':'')+'>'+d[0]+'</button>').join('')+'</div>':'')+
      '<div class="actions u-mt12">'+(p.type==='pie'?'<button type="button" class="btn" data-xb="pietpl">Its printable templates</button>':'')+(p.type==='split'?'<button type="button" class="btn" data-xb="mirror"'+(p.kids[0]?'':' disabled')+'>Copy side A to side B, mirrored</button>':'')+'<button type="button" class="btn" data-xb="before">Add a straight before it</button><button type="button" class="btn" data-xb="remove">Remove this part</button></div>';
  } else h+='<p class="cap u-m0">Click a part in the view or a row in the losses table to change its sizes.</p>';
  $('xb-part').innerHTML=h;
  $('xb-start').innerHTML='<div class="grp u-mt0">Where it starts</div><div class="grid2"><label class="f span2"><span class="lab">It bolts to</span><span class="inp"><select id="xb-skind"><option value="turbo">The turbo’s outlet</option><option value="collector">A header collector</option><option value="pipe">An existing pipe</option></select></span></label>'+
    xbField('s','od','Tube outside diameter','len',s.start.od,20,250)+xbField('s','wall','Tube wall','len',s.start.wall,0.5,6)+'</div>'+
    '<p class="lab u-mt12">Measured with a tape and a plumb bob</p><div class="grid2">'+xbField('s','x','Back from your mark','len',s.start.x,-6000,6000)+xbField('s','y','Right of the car’s center, minus for left','len',s.start.y,-1500,1500)+xbField('s','z','Up from the floor','len',s.start.z,-500,3000)+'<span></span>'+
    xbField('s','yaw','Points right of straight back','deg',s.start.yaw,-180,180)+xbField('s','pitch','Points up, minus for down','deg',s.start.pitch,-90,90)+'</div>'+
    '<label class="xbck u-mt12"><input type="checkbox" id="xb-ton"'+(s.target.on?' checked':'')+'> I know where the tip should end</label>'+(s.target.on?'<div class="grid2 u-mt12">'+xbField('t','x','Back from your mark','len',s.target.x,-8000,8000)+xbField('t','y','Right of center, minus for left','len',s.target.y,-1500,1500)+xbField('t','z','Up from the floor','len',s.target.z,-500,3000)+'</div>':'');
  XBS.lay.joins.forEach((j,i)=>{ const w=j.side, g='w'+(i||''); if(!w) return; $('xb-start').insertAdjacentHTML('beforeend','<div class="grp" style="margin-top:22px">'+(i?'Start '+(i+2):'The second start')+'</div><div class="grid2">'+xbField(g,'x','Back from your mark','len',w.x,-6000,6000)+xbField(g,'y','Right of the car’s center, minus for left','len',w.y,-1500,1500)+xbField(g,'z','Up from the floor','len',w.z,-500,3000)+xbField(g,'pct','Its part of the gas, %, 0 for an even share','num',w.pct||0,0,95)+xbField(g,'yaw','Points right of straight back','deg',w.yaw,-180,180)+xbField(g,'pitch','Points up, minus for down','deg',w.pitch,-90,90)+'</div>'); });
  if(s.target.on) $('xb-start').insertAdjacentHTML('beforeend','<div class="actions u-mt12"><label class="f"><span class="lab">Tip points</span><span class="inp"><select id="xb-tdir">'+[['r','Rear'],['l','Left'],['s','Right'],['d','Down']].map(x=>'<option value="'+x[0]+'"'+(XBS.tdir===x[0]?' selected':'')+'>'+x[1]+'</option>').join('')+'</select></span></label><button type="button" class="btn" data-xb="route">Route the open end to my mark</button></div><p class="hint" id="xb-rmsg" role="status"></p>');
  $('xb-skind').value=s.start.kind;
  $('xb-flow').innerHTML='<div class="grp">The gas going through it</div><div class="grid2"><label class="f span2"><span class="lab">Work it out from</span><span class="inp"><select id="xb-by"><option value="hp">Engine power</option><option value="flow">Exhaust flow I know</option></select></span></label>'+
    (s.flow.by==='hp'?xbField('f','hp',(XBS.lay.joins.length?'Engine power, '+(XBS.lay.joins.length>1?'all the':'both')+' pipes':'Power through this pipe')+', hp','num',s.flow.hp,1,5000)+xbField('f','bsfc','Fuel used, lb per hp per hour','num',s.flow.bsfc,0.3,1.2)+xbField('f','afr','Air to fuel, by weight','num',s.flow.afr,5,20):xbField('f','lbmin','Exhaust flow, lb per minute','num',s.flow.lbmin,0.2,600))+
    xbField('f','T','Gas temperature at the start','temp',s.flow.T,0,1100)+xbField('f','cool','Cooling along the pipe, '+(U==='imp'?'°F per foot':'°C per meter'),'num',s.flow.cool,0,300)+'</div><p class="hint u-mt12">'+(XBS.lay.joins.length?'This is for all the pipes together; each carries an even share unless you type its part under its start. ':s.flow.by==='hp'?'With duals that never join, enter half the engine’s power. ':'')+'Fuel use 0.55 and 11.8 to 1 are usual full-throttle figures for a turbo gasoline engine; use about 0.50 and 12.8 without a turbo. The temperature and the cooling are estimates until you measure them.</p><div class="actions u-mt12"><button type="button" class="btn" data-xb="fromcat">Use the Cats tab’s engine</button></div>';
  $('xb-by').value=s.flow.by;
  $('xb-scan').innerHTML='<div class="grp">Your scan, behind it</div><label class="f"><span class="lab">'+(XBS.scan?'Load another STL':'Load an STL scan')+'</span><span class="inp"><input type="file" id="xb-file" accept=".stl"></span></label><div class="actions u-mt12">'+(XBS.scan?'<button type="button" class="btn" data-xb="pick" aria-pressed="false">Pick the start on it</button><button type="button" class="btn" data-xb="noscan">Take it away</button>':'')+'</div><p class="hint u-mt12" id="xb-scanmsg"></p>'+
    (XBS.scan?'<div class="grid2 u-mt12">'+xbField('c','x','Move back','len',XBS.scanPos.x)+xbField('c','y','Move right','len',XBS.scanPos.y)+xbField('c','z','Move up','len',XBS.scanPos.z)+xbField('c','turn','Turn, seen from above','deg',XBS.scanPos.turn)+'<label class="f span2"><span class="lab">Up in the file is</span><span class="inp"><select id="xb-up"><option value="z">Z</option><option value="y">Y</option></select></span></label></div>':'');
  $('xb-card').innerHTML='<div class="grp">Fusion model</div><div class="actions u-m0"><button type="button" class="btn" data-xb="fusion">'+(FUSION?'Build it in Fusion':'Save it for Fusion')+'</button></div><p class="hint u-mt12" id="xb-fmsg" role="status">Each part its own component on joints, every size a named parameter, in a new design. Change one and everything after it follows.'+(FUSION?'':' Needs the Exhaust Tuner add-in of this version or later in Fusion.')+'</p><div class="grp">For your customer</div><div class="grid2">'+[['job','Job or car'],['who','Customer'],['shop','Your shop'],['mail','Your email, for their answer']].map(f=>'<label class="f"><span class="lab">'+f[1]+'</span><span class="inp"><input class="xbtxt" id="xb-card-'+f[0]+'" data-f="'+f[0]+'" type="'+(f[0]==='mail'?'email':'text')+'" autocomplete="off" maxlength="120"></span></label>').join('')+'<label class="f span2"><span class="lab">A note to them</span><textarea class="xbtxt" id="xb-card-note" data-f="note" rows="3" maxlength="2000"></textarea></label></div><div class="actions u-mt12"><button type="button" class="btn" data-xb="card">Save the customer’s file</button></div><p class="hint u-mt12" id="xb-cardmsg" role="status">One file they open in a browser: the exhaust in 3D, the parts and their sizes, your note, and buttons to approve it or ask. No pressures, no costs.</p>';
  if(XBS.scan) $('xb-up').value=XBS.scanPos.up;
  document.querySelectorAll('#panel-builder .xbin').forEach(el=>{ el._b=parseFloat(el.dataset.v); xbShow(el); xbAlt(el); });
  document.querySelectorAll('#xb-card .xbtxt').forEach(el=>{ el.value=(XB.card||{})[el.dataset.f]||''; });
  $('xb-undo').disabled=!XBS.undo.length; $('xb-redo').disabled=!XBS.redo.length;
}
const xbObj=g=>g==='s'?XB.sys.start:g[0]==='w'?(xbC.merges(XB.sys)[+g.slice(1)||0]||{}).side:g==='t'?XB.sys.target:g==='f'?XB.sys.flow:g==='c'?XBS.scanPos:(xbC.find(XB.sys,XBS.sel)||{}).p;
document.addEventListener('input',e=>{ const el=e.target.closest&&e.target.closest('#panel-builder input.xbin'); if(!el) return; xbRead(el); xbAlt(el); const o=xbObj(el.dataset.g), b=el._b; if(!o||!Number.isFinite(b)) return;
  if(el.dataset.g==='c'){ o[el.dataset.f]=b; xbScanPlace(); xbRefresh(); return; } xbDo(()=>{ if(o[el.dataset.f]===b) return false; o[el.dataset.f]=b; },XBS.sel+el.dataset.k); });
document.addEventListener('input',e=>{ const el=e.target.closest&&e.target.closest('#xb-card .xbtxt'); if(!el) return; if(!XB.card) XB.card={}; XB.card[el.dataset.f]=el.value; });
document.addEventListener('change',e=>{ const t=e.target; if(!t.closest||!t.closest('#panel-builder')) return;
  if(t.id==='xb-skind') xbDo(()=>{ XB.sys.start.kind=t.value; }); else if(t.id==='xb-by') xbDo(()=>{ XB.sys.flow.by=t.value; if(t.value==='flow') XB.sys.flow.lbmin=+(xbC.massFlow(Object.assign({},XB.sys.flow,{by:'hp'}))*60/0.45359237).toFixed(2); });
  else if(t.id==='xb-ton') xbDo(()=>{ XB.sys.target.on=t.checked; }); else if(t.id==='xb-kind') xbDo(()=>{ xbC.find(XB.sys,XBS.sel).p.kind=t.value; });
  else if(t.id==='xb-tdir') XBS.tdir=t.value; else if(t.id==='xb-up'){ XBS.scanPos.up=t.value; xbScanPlace(); xbRefresh(); } else if(t.id==='xb-file'&&t.files[0]) xbScanLoad(t.files[0]); });
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('#panel-builder [data-xb],#panel-builder [data-xbadd],#panel-builder [data-xbdir],#panel-builder [data-xbsel],#panel-builder [data-xblook]'); if(!b) return; const d=b.dataset;
  if(d.xbadd) return xbAdd(d.xbadd); if(d.xblook) return XBS.view&&(d.xblook==='fit'?XBS.view.fit():XBS.view.look(d.xblook));
  if(d.xbsel){ XBS.sel=d.xbsel; return xbRefresh(); }
  if(d.xbdir){ const q=XBS.lay.parts.find(x=>x.p.id===XBS.sel), r=xbC.clockToward(q.F,XB_DIRS[+d.xbdir][1]); if(r!==null){ xbDo(()=>{ q.p.roll=Math.round(r*100)/100; }); } return; }
  const a=d.xb;
  if(a==='undo') xbStep(XBS.undo,XBS.redo); else if(a==='redo') xbStep(XBS.redo,XBS.undo);
  else if(a==='remove'){ const f=xbC.find(XB.sys,XBS.sel); xbDo(()=>xbC.remove(XB.sys,XBS.sel)); XBS.sel=f&&f.par?f.par.id:null; XBS.act={par:XBS.sel,k:f?f.k:0}; xbRefresh(); }
  else if(a==='before'){ const f=xbC.find(XB.sys,XBS.sel), q=XBS.lay.parts.find(x=>x.p.id===XBS.sel), p=xbC.makePart('straight',{L:152.4},q.od); xbDo(()=>f&&xbC.insertBefore(XB.sys,XBS.sel,p)); XBS.sel=p.id; xbRefresh(); }
  else if(a==='pietpl'){ const q=XBS.lay.parts.find(x=>x.p.id===XBS.sel), p=q.p; setBase('pc-od',q.od); setBase('pc-wall',q.wall); setBase('pc-clr',p.clr); setBase('pc-ang',p.ang); $('pc-ends').value='square'; setBase('pc-n',xbC.pieWelds(p.ang,p.per90)+1); setBase('pc-seg',NaN); $('pc-seg').value='';
    if(typeof INPUT_GEN==='number') INPUT_GEN++; $('pc-ends').dispatchEvent(new Event('change',{bubbles:true})); location.hash='headers'; setTimeout(()=>$('pc-form').scrollIntoView({block:'start'}),350); }
  else if(a==='card') xbCard(); else if(a==='fusion') xbToFusion();
  else if(a==='route'){ const e=xbEnds().find(o=>o.par===XBS.act.par&&o.k===XBS.act.k), t=XB.sys.target, g={r:[1,0,0],l:[0,-1,0],s:[0,1,0],d:[0,0,-1]}[XBS.tdir||'r'], R=e&&xbC.routeTo(e.F,{o:[t.x,t.y,t.z],t:g},e.od);
    if(!R||!R.parts.length){ $('xb-rmsg').textContent=e?'Two bends of 1.5 times the tube cannot get from the open end to the mark pointing that way. Move the mark farther off, or turn the pipe toward it first.':'There is no open end. Take the tip off first.'; return; }
    xbDo(()=>{ let at={par:e.par,k:e.k}; R.parts.forEach(p=>{ xbC.attach(XB.sys,at,p); at={par:p.id,k:0}; }); }); XBS.act={par:R.parts[R.parts.length-1].id,k:0}; XBS.sel=null; XBS.formKey=''; xbRefresh(); }
  else if(a==='mirror') xbDo(()=>xbC.mirrorSide(XB.sys,XBS.sel));
  else if(a==='clear') { xbDo(()=>{ XB.sys.root=null; }); XBS.sel=null; XBS.act={par:null,k:0}; xbRefresh(); }
  else if(a==='example'){ xbDo(()=>{ XB.sys=xbExample(); }); XBS.sel=null; xbRefresh(); if(XBS.view) XBS.view.fit(); }
  else if(a==='keep'){ XB.kept={sys:JSON.parse(JSON.stringify(XB.sys)),push:XBS.res.p0,v:xbTop().v}; xbRefresh(); } else if(a==='unkeep'){ XB.kept=null; xbRefresh(); }
  else if(a==='swap'){ const k=XB.kept, now={sys:JSON.parse(JSON.stringify(XB.sys)),push:XBS.res&&!XBS.res.err?XBS.res.p0:k.push,v:XBS.res&&!XBS.res.err?xbTop().v:k.v}; xbDo(()=>{ XB.sys=JSON.parse(JSON.stringify(k.sys)); }); XB.kept=now; XBS.sel=null; xbRefresh(); }
  else if(a==='fromcat'){ const p=catTabParams(); if(!p||!(p.disp>0&&p.rpm>0&&p.ve>0&&p.afr>0)){ $('xb-msg').innerHTML='<div class="note warn">The Cats tab has no complete engine yet. Fill it in there first.</div>'; return; }
    const f=engineFlow({disp:p.disp,rpm:p.rpm,ve:p.ve,boost:p.boost,afr:p.afr,tgas:p.tgas,cyc:p.cyc}); xbDo(()=>{ XB.sys.flow.by='flow'; XB.sys.flow.lbmin=+(f.mEx*60/0.45359237).toFixed(2); XB.sys.flow.T=p.tgas; }); XBS.formKey=''; xbRefresh(); }
  else if(a==='pick'){ XBS.pick=!XBS.pick; b.setAttribute('aria-pressed',XBS.pick); b.textContent=XBS.pick?'Click the scan now':'Pick the start on it'; xbDraw(); }
  else if(a==='noscan'){ XB.scan=null; XBS.scan=XBS.scanRaw=XBS.grid=XBS.scanKey=null; XBS.clr=null; XBS.pick=false; XBS.scanMsg=''; xbRefresh(); }
  else if(a==='quote') xbQuoteSave(); else if(a==='sound') xbToSound(); else if(a==='copy') xbCopy(b); });
document.addEventListener('keydown',e=>{ if(cur!=='builder'||e.target.closest('input,select,textarea,dialog')) return; const z=(e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase();
  if(z==='z'){ e.preventDefault(); if(e.shiftKey) xbStep(XBS.redo,XBS.undo); else xbStep(XBS.undo,XBS.redo); } else if(z==='y'){ e.preventDefault(); xbStep(XBS.redo,XBS.undo); }
  else if((e.key==='Delete'||e.key==='Backspace')&&XBS.sel&&e.target.closest('#xb-view')){ e.preventDefault(); const b=document.querySelector('#panel-builder [data-xb="remove"]'); if(b) b.click(); } });
/* ----- the scan ----- */
async function xbScanLoad(f){ const say=t=>{ XBS.scanMsg=t; const m=$('xb-scanmsg'); if(m) m.textContent=t; };
  if(f.size>400e6) return say('That file is over 400 MB. Reduce the mesh first.'); say('Reading '+f.name+'…');
  try{ XBS.scanRaw=xbC.readStl(await f.arrayBuffer()); const n=XBS.scanRaw.length/9; XBS.scanPos={x:0,y:0,z:0,turn:0,up:'z'}; XBS.scanKey='new'; XB.scan={key:'new',name:f.name,n,pos:XBS.scanPos}; xbScanPlace(); XBS.formKey=''; xbRefresh(); await xbScanKeep(f.name); }
  catch(err){ say(err.message||'The file could not be read.'); } }
function xbScanPlace(){ const r=XBS.scanRaw; if(!r) return; const p=XBS.scanPos, c=Math.cos(p.turn*Math.PI/180), s=Math.sin(p.turn*Math.PI/180), o=new Float32Array(r.length), y=p.up==='y';
  for(let i=0;i<r.length;i+=3){ const a=r[i], b=y?-r[i+2]:r[i+1], z=y?r[i+1]:r[i+2]; o[i]=a*c-b*s+p.x; o[i+1]=a*s+b*c+p.y; o[i+2]=z+p.z; } XBS.scan=o; XBS.grid=null; }
const XB_NEAR=25.4;
function xbClear(){ clearTimeout(XBS.timer); if(!XBS.scan){ XBS.clr=null; return; } XBS.timer=setTimeout(()=>{ if(!XBS.scan||cur!=='builder') return; if(!XBS.grid) XBS.grid=xbC.scanGrid(XBS.scan,40); XBS.clr=xbC.clearance(XBS.lay,XBS.grid,XB_NEAR,12,60); xbDetails(); xbDraw(); },220); }
/* ----- drawing ----- */
const XB_RAMP={light:['#A9C8EE','#12407F'],dark:['#2A5C9E','#CFE3FB']};
function xbMix(t){ const dk=getComputedStyle(document.documentElement).colorScheme.includes('dark'), [a,b]=XB_RAMP[dk?'dark':'light'].map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)); return a.map((x,i)=>x+(b[i]-x)*Math.min(1,Math.max(0,t))); }
function xbRange(){ const r=XBS.res; if(!r||r.err) return null; const v=Object.values(r.rows).map(x=>x.v); return v.length?[Math.min(...v),Math.max(...v)]:null; }
function xbDraw(){ if(!XBS.view||!XBS.lay) return; const R=xbRange(), rows=XBS.res&&XBS.res.rows, clr=XBS.clr, s=XB.sys;
  const n=XBS.lay.parts.length, changed=n!==XBS.drawnN; XBS.drawnN=n;
  XBS.view.draw({changed,layout:XBS.lay,sel:XBS.sel,active:XBS.act,inch:U==='imp',scan:XBS.scan,pickScan:XBS.pick,start:[s.start.x,s.start.y,s.start.z],target:s.target.on?[s.target.x,s.target.y,s.target.z]:null,
    color:id=>clr&&clr[id]<=0?[0.80,0.20,0.16]:clr&&clr[id]<XB_NEAR/2?[0.93,0.66,0.13]:R&&rows[id]?xbMix(R[1]-R[0]<1?0.5:(rows[id].v-R[0])/(R[1]-R[0])):[0.6,0.64,0.68]});
  const g=$('xb-legend'); g.innerHTML=(R?'<span>Gas speed</span><span>'+xbV(R[0])+'</span><i class="xbramp" style="background:linear-gradient(90deg,'+[0,1].map(t=>'rgb('+xbMix(t).map(x=>Math.round(x*255)).join()+')').join()+')"></i><span>'+xbV(R[1])+'</span>':'')+(clr?'<span><i class="xbsw" style="background:#CC3329"></i>touches the scan</span><span><i class="xbsw" style="background:#EDA821"></i>within '+cdim(XB_NEAR/2)+'</span>':'')+'<span>Floor grid: '+(U==='imp'?'6 in (152 mm)':'200 mm (7.9 in)')+'</span>'; }
/* ----- results ----- */
function xbTop(){ let t={v:0,M:0,id:null}; Object.keys(XBS.res.rows).forEach(id=>{ const r=XBS.res.rows[id]; if(r.v>t.v) t={v:r.v,M:r.M,id}; }); return t; }
function xbSides(q){ return q.path.map(x=>'AB'[x[1]]).join(''); }
const xbWhere=q=>q.bank?', start '+(q.bank+1):xbSides(q)?', side '+xbSides(q):'';
function xbKey(){ const r=XBS.res, L=XBS.lay, s=XB.sys, k=XB.kept; let h='';
  if(!s.root) h='<div class="note">Press + in the view, then pick a part. Each part snaps onto the open end you chose.</div>';
  else if(r.err) h='<div class="note bad">'+esc(r.err)+'</div>';
  else { const t=xbTop(), long=Math.max(...L.open.map(o=>o.dist)), dl=k?r.p0-k.push:0;
    h='<div class="figs">'+figT('Back pressure at the '+(s.start.kind==='turbo'?'turbo':'start'),xbPsi(r.back),xbPsiU(),xbPsiA(r.back))+r.sides.map((x,i)=>figT('Back pressure at start '+(i+2),xbPsi(x.back),xbPsiU(),xbPsiA(x.back))).join('')+figT('Fastest gas',U==='imp'?(t.v*3.28084).toFixed(0):t.v.toFixed(0),U==='imp'?'ft/s':'m/s',(U==='imp'?t.v.toFixed(0)+' m/s':(t.v*3.28084).toFixed(0)+' ft/s')+', Mach '+t.M.toFixed(2))+
      (()=>{ const a=L_(long,'l'); return figT('Start to tip',a.n,a.u,a.a); })()+(L.low?(()=>{ const a=L_(L.low.z,'d'); return figT('Lowest point off the floor',a.n,a.u,a.a,L.low.z<0?'st-bad':''); })():'')+'</div>';
    if(k) h+='<div class="note'+(dl<-1?' ok':'')+'" id="xb-cmp">'+(Math.abs(dl)<1?'<b>The same push</b> as the kept one.':'The engine has to push <b>'+xbP(Math.abs(dl))+(dl<0?' less':' more')+'</b> than with the kept one.')+' This counts the gas’s speed too, so it holds between different tube sizes, where a gauge alone can mislead.</div>';
    L.joins.forEach((j,i)=>{ if(j.joined) return; const f=XBS.fit&&XBS.fit.by[j.id], n=xbSideName(i+1), N=n[0].toUpperCase()+n.slice(1); h+='<div class="note bad" id="xb-nofit'+(i||'')+'">'+(f&&f.size?N+' ends in a different tube size than the merge takes. End it in '+cdim(j.od)+'.':N+' cannot reach the merge with two bends of this radius. Move the merge farther along, shorten '+n+', or use a tighter radius.')+' The figures here count side A alone.</div>'; });
    if(L.low&&L.low.z<0) h+='<div class="note bad">The pipe goes below the floor. Check the start height and which way the bends turn.</div>';
    if(t.M>XB_FAST){ const q=L.parts.find(x=>x.p.id===t.id); h+='<div class="note warn">The gas reaches Mach '+t.M.toFixed(2)+' in the '+esc(xbName(q.p).toLowerCase())+'. That is fast for an exhaust: a bigger tube there gives the most back.</div>'; } }
  $('xb-key').innerHTML=h; }
const L_=(mm,k)=>L(mm,k);   // xbKey and xbDetails hold the layout as L
function xbTargetText(){ const t=XB.sys.target; if(!t.on||!XBS.lay.open.length) return ''; const P=[t.x,t.y,t.z]; let b=null; XBS.lay.open.forEach(o=>{ const d=xbC.V.sub(P,o.F.o), l=xbC.V.len(d); if(!b||l<b.l) b={d,l}; });
  if(b.l<1) return '<div class="note ok">The tip ends on your mark.</div>'; const w=[['farther back','farther forward'],['to the right','to the left'],['higher','lower']], bits=b.d.map((x,i)=>Math.abs(x)<0.5?'':cdim(Math.abs(x))+' '+w[i][x>0?0:1]).filter(Boolean); return '<div class="note"><b>To reach your mark</b> the nearest end has to go '+bits.join(', ')+'.</div>'; }
function xbOrderRows(){ const O=xbC.order(XB.sys,XBS.lay), R=[];
  O.tube.forEach(t=>R.push(['Straight tube, '+cdim(t.od)+' outside, '+xbThin(XB.sys.start.wall)+' wall',(t.mm/304.8).toFixed(1)+' ft ('+(t.mm/1000).toFixed(2)+' m)']));
  O.stock.forEach(b=>R.push(['Mandrel bend, '+cdim(b.od)+', '+b.stock+'°, '+cdim(b.clr)+' radius'+(b.whole?'':'. Cut from it: '+b.cut.split(', ').map(x=>x+'°').join(', ')),String(b.n)]));
  O.buy.filter(b=>b.type!=='bend').forEach(b=>R.push([b.type==='merge'?'Y merge, two '+cdim(b.od)+' into '+cdim(b.od2)+', '+(+b.ang.toFixed(1))+'° each side':b.type==='split'?'Y split, '+cdim(b.od)+' to two '+cdim(b.od2):b.type==='cat'?'Converter, '+cdim(b.D)+' × '+clen(b.L)+' brick, '+Math.round(b.cpsi)+' cells per square inch, '+cdim(b.od)+' ends':b.type==='muffler'?'Muffler, '+cdim(b.D)+' × '+clen(b.L)+' body, '+cdim(b.od)+' ends':b.type==='reducer'?'Reducer, '+cdim(b.od)+' to '+cdim(b.od2)+', '+clen(b.L)+' long':b.type==='flex'?'Flex, '+cdim(b.od)+' × '+clen(b.L)+' long':'V-band set, '+cdim(b.od),String(b.n)])); return {R,O}; }
function xbDetails(){ const r=XBS.res, L=XBS.lay, s=XB.sys; let h=xbTargetText(); XBS.text='';
  if(s.root&&!r.err){ const big=Math.max(...L.parts.map(q=>r.rows[q.p.id].dp0)), clr=XBS.clr;
    h+=sec('Where the pressure goes','<div class="tblwrap"><table id="xb-loss"><thead><tr><th>Part</th><th>Costs</th><th>Share</th><th>Gas speed</th>'+(clr?'<th>To the scan</th>':'')+'</tr></thead><tbody>'+L.parts.map((q,i)=>{ const x=r.rows[q.p.id]; return '<tr class="'+(q.p.id===XBS.sel?'cur':'')+'"><td><button type="button" class="xbrow" data-xbsel="'+q.p.id+'">'+(i+1)+'. '+esc(xbName(q.p))+xbWhere(q)+'</button><small class="u2">'+xbSay(q)+'</small></td><td>'+xbPsi(x.dp0)+' '+xbPsiU()+' <small class="u2">('+xbPsiA(x.dp0)+')</small></td><td><i class="xbbar" style="width:'+(big>0?Math.max(2,x.dp0/big*64):0).toFixed(0)+'px"></i></td><td>'+unit2(xbV(x.v))+'</td>'+(clr?'<td>'+(clr[q.p.id]<=0?'<b>touches</b>':clr[q.p.id]===Infinity?'over '+cdim(XB_NEAR):cdim(clr[q.p.id]))+'</td>':'')+'</tr>'; }).join('')+'</tbody></table></div>'+
      '<div class="tblwrap u-mt12"><table id="xb-tips"><thead><tr><th>Path</th><th>Parts cost</th><th>Speed change</th><th>Gauge at the start</th><th>Gas leaving the tip</th></tr></thead><tbody>'+r.paths.map((p,i)=>'<tr><td>'+(L.merge?'Start '+(p.bank+1)+' to tip'+(L.open.length>1?' '+(i%L.open.length+1):''):r.paths.length>1?'Start to tip '+(i+1):'Start to tip')+'<small class="u2 xbsub">'+clen(p.dist)+(p.tip&&L.open.length>1?', '+(p.tip.md/r.md*100).toFixed(0)+'% of the gas':'')+'</small></td><td>'+unit2(xbP(p.lost))+'</td><td>'+unit2((p.exitHead-p.startHead>=0?'+':'−')+xbP(Math.abs(p.exitHead-p.startHead)))+'</td><td><b>'+unit2(xbP(p.back))+'</b></td><td>'+(p.tip?unit2(xbV(p.tip.v)):'')+'</td></tr>').join('')+'</tbody></table></div>'+
      '<p class="cap">What a part costs is pressure the gas never gets back. The speed change is the gas leaving the tip faster or slower than it left the '+(s.start.kind==='turbo'?'turbo':'start')+'; adding the two gives what a gauge at the start reads. Exhaust flow '+(r.md*60/0.45359237).toFixed(1)+' lb/min ('+(r.md*1000).toFixed(0)+' g/s).</p>'+Object.values(r.rows).filter(x=>x.note).map(x=>'<div class="note warn">'+esc(x.note)+'</div>').join('')+
      '<div class="actions u-mt12">'+(XB.kept?'<button type="button" class="btn" data-xb="swap">Swap with the kept one</button><button type="button" class="btn" data-xb="unkeep">Forget the kept one</button>':'<button type="button" class="btn" data-xb="keep">Keep this one to compare</button>')+'<button type="button" class="btn" data-xb="sound">Hear it on the Sound tab</button></div><p class="hint" id="xb-smsg" role="status"></p>'); }
  if(s.root){ const {R,O}=xbOrderRows(); XBS.text=R.map(x=>x.join(': ')).join('\n').replace(/<[^>]*>/g,'');
    h+=O.warn.map(w=>'<div class="note bad">'+esc(w.t)+'</div>').join('')+sec('What to buy and cut','<div class="tblwrap"><table id="xb-order"><thead><tr><th>Item</th><th>How much</th></tr></thead><tbody>'+R.map(x=>'<tr><td>'+unit2(x[0])+'</td><td>'+unit2(x[1])+'</td></tr>').join('')+'</tbody></table></div><p class="cap">Tube is the exact length used plus '+cdim(1.5875)+' for every saw cut; add your own spare. Bends are listed as 45°, 90° and 180° stock, with several cut from one where they fit, a saw cut between them; check that your supplier has that radius. Pie-cut pieces are in the tube length; their templates are on the <button type="button" class="linkish" data-goto="headers">Headers tab</button>.</p><div class="actions u-mt12"><button type="button" class="btn" data-xb="copy">Copy this list</button></div><textarea id="xb-copybox" class="u-mt12" aria-label="The list to copy" hidden></textarea>')+xbQuoteHtml(); }
  h+='<details class="method u-mt12" id="xb-method"><summary>How it is worked out, and its limits</summary><p class="cap">Steady flow at full power, worked back from each tip with the gas’s density and speed changing along the way (one-dimensional compressible flow, hot-gas properties at the temperature there). Tube friction: Haaland, drawn tube. Bends: Crane TP-410 with Idelchik’s angle factor; pie cuts add 0.385 ÷ welds (Hooper 1981; Locklin 1950); two bends closer than 8 diameters share their losses (Idelchik 6-16). Cones and the Y split: Idelchik as tabulated by ASHRAE; the Y’s figure is for a smooth split in square duct, the nearest one published. The Y merge: Idelchik 7-30 by its angle, both pipes flowing the same. Converter: laminar flow in square cells (Shah and London). Turned-down tip: ASHRAE 2-10.</p>'+
    '<p class="cap"><b>Reads low:</b> a straight-through muffler counts as plain tube, and lined flex as smooth tube, because makers do not publish their losses. <b>Estimates:</b> a chambered muffler uses one maker’s bench figure (Flowmaster 42541) at every size; type your maker’s flow rating instead when you have it. A V-band counts as a '+cdim(1)+' step.</p><p class="cap"><b>Not here:</b> pulses, scavenging and sound (4-Stroke and Sound tabs), one bank pulling on the other at the merge, and heat growth. It has not been checked against a gauge on a car yet.</p></details>';
  $('xb-details').innerHTML=h; }
function xbCopy(b){ const box=$('xb-copybox'), old=b.textContent, done=()=>setTimeout(()=>{ b.textContent=old; },1800); (navigator.clipboard?navigator.clipboard.writeText(XBS.text):Promise.reject()).then(()=>{ b.textContent='Copied'; box.hidden=true; done(); },()=>{ box.hidden=false; box.value=XBS.text; box.focus(); box.select(); b.textContent='Select and copy'; done(); }); }
/* ----- to the Sound tab: the parts as its sections (same bore joined; at most ten; one split) ----- */
function xbSections(){ const L=XBS.lay, rows=[], w=2*XB.sys.start.wall; if(L.joins.length>1) return {err:'The Sound tab takes one merge; this system has '+L.joins.length+'.'}; if(L.merge&&!L.joined) return {err:'Side B has to reach the merge first.'}; if(L.parts.filter(q=>q.p.type==='split').length>1) return {err:'The Sound tab takes one split at most.'};
  const put=(part,kind,len,d)=>{ const a=rows[rows.length-1]; if(!(len>0)) return; if(a&&a.part===part&&a.kind===kind&&kind==='pipe'&&Math.abs(a.d-d)<0.5) a.L+=len; else rows.push({part,kind,L:len,d}); };
  // two banks that join: what follows the merge is the pipe the sections hold; each bank's own pipe goes to Listen as a secondary
  const dm=L.merge&&L.parts.find(q=>q.p.id===L.merge.id).dist;
  L.parts.filter(q=>!L.merge||(!q.bank&&q.dist>=dm)).forEach(q=>{ const p=q.p, part=q.path.length?'ab'[q.path[0][1]]:'main', d=(p.type==='merge'?q.od2:q.od)-w, d2=q.od2-w;
    if(p.type==='reducer'){ put(part,'pipe',q.L/2,d); put(part,'pipe',q.L/2,d2); } else if(p.type==='cat'){ put(part,'pipe',p.cone,(d+p.D)/2); put(part,'cat',p.L,p.D); put(part,'pipe',p.cone,(d+p.D)/2); }
    else if(p.type==='muffler') put(part,p.kind==='pack'?'pack':'box',p.L,p.D); else put(part,'pipe',q.L,d); });
  const split=L.parts.some(q=>q.p.type==='split'); if(split&&!(rows.some(r=>r.part==='a')&&rows.some(r=>r.part==='b'))) return {err:'Put at least one part on each side of the split first.'};
  while(rows.length>10){ let bi=-1,bd=Infinity; for(let i=1;i<rows.length;i++){ const a=rows[i-1], b=rows[i]; if(a.part===b.part&&a.kind==='pipe'&&b.kind==='pipe'){ const x=Math.abs(a.d-b.d); if(x<bd){ bd=x; bi=i; } } } if(bi<0) return {err:'The Sound tab takes ten sections; this system needs '+rows.length+'.'}; const a=rows[bi-1], b=rows[bi], n=a.L+b.L; a.d=Math.sqrt((a.L*a.d*a.d+b.L*b.d*b.d)/n); a.L=n; rows.splice(bi,1); }
  if(rows.length<2){ const a=rows[0]; if(!a) return {err:'Add a part first.'}; a.L/=2; rows.push(Object.assign({},a)); }
  if(L.merge) return {rows,banks:{L:[dm,L.endB.dist],d:L.merge.od-w,legs:[L.parts.filter(q=>!q.bank&&q.dist<dm),L.parts.filter(q=>q.bank)].map(xbLeg)}};
  return {rows}; }
function xbToFusion(){ const say=(t,bad)=>{ const m=$('xb-fmsg'); if(!m) return; m.textContent=t; m.classList.toggle('st-bad',!!bad); }; if(!XB.sys.root) return say('Build something first.',true);
  const doc=xbC.fusionDoc(XB.sys,{units:U==='imp'?'in':'mm',title:(XB.card.job||'').trim()||'Exhaust system'});
  if(FUSION){ say('Building '+doc.parts.length+' parts in a new design. Fusion does not answer while it draws: allow about 5 seconds a part.'); return fxJob('buildSystem',{doc}).then(r=>say(r&&r.msg||'No reply from Fusion.',!(r&&r.ok))); }
  return saveTextFile('exhaust-for-fusion.json',JSON.stringify(doc),'application/json',(t,bad)=>say(/^(Saved|Downloaded)/.test(t)?t+' In Fusion press Solid, Create, Build exhaust system and pick it.':t,bad)); }
// one bank ahead of the merge, part by part, as the player's pipes (m, m²): converters and mufflers keep their own bodies
function xbLeg(parts){ const w=2*XB.sys.start.wall, out=[], put=(L,d,kind)=>{ if(!(L>0)) return; const a=out[out.length-1], A=Math.PI/4*(d/1000)**2; if(a&&a.kind===kind&&kind==='pipe'&&Math.abs(a.A/A-1)<0.01) a.L+=L/1000; else out.push({L:L/1000,A,kind}); };
  parts.forEach(q=>{ const p=q.p, d=q.od-w; if(p.type==='cat'){ put(p.cone,(d+p.D)/2,'pipe'); put(p.L,p.D,'cat'); put(p.cone,(d+p.D)/2,'pipe'); } else if(p.type==='muffler') put(p.L,p.D,p.kind==='pack'?'pack':'box'); else if(p.type==='reducer'){ put(q.L/2,d,'pipe'); put(q.L/2,q.od2-w,'pipe'); } else put(q.L,d,'pipe'); });
  return out; }
function xbToSound(){ const r=xbSections(); if(r.err){ $('xb-smsg').textContent=r.err; return; } const sel=(id,v)=>{ const el=$(id); el.value=v; el.dispatchEvent(new Event('change',{bubbles:true})); };
  if(r.banks){ const was=$('s-feed').value, cyl=f=>{ sel('s-feed',f); const q=soundParams(); return q.err?[]:q.p.pp.cyls.slice().sort((a,b)=>a-b); }, A=cyl('a'), B=cyl('b');
    if(!A.length||!B.length||A.some(c=>B.includes(c))){ sel('s-feed',was); $('xb-smsg').textContent='The Sound tab’s engine has one bank, so two pipes that join cannot be heard with it. Pick a V or flat engine there first.'; return; }
    const show=mm=>U==='imp'?(mm/MM).toFixed(1):mm.toFixed(0); sel('s-feed','all'); sel('s-ln-hdr','pairs'); const put=(id,v)=>{ const el=$(id); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); };
    put('s-ln-pairs',A.join(',')+'; '+B.join(',')); setBase('s-ln-sd',r.banks.d); put('s-ln-sl',r.banks.L.map(show).join(', ')); const none=!$('s-ln-pl').value.trim(); if(none) put('s-ln-pl',show(406.4)); if(window.ETListen) ETListen.LISTEN.legs={secs:r.banks.legs,sl:$('s-ln-sl').value,pairs:$('s-ln-pairs').value,d:r.banks.d};
    XBS.heard='Both banks are set: each bank’s pipe is a secondary under Listen, and the sections hold what follows the merge, so play it with Listen; the charts above it see only the joined pipe.'+(none?' The primaries had no length, so 16 in (406 mm) stands in; put yours in.':''); }
  else if($('s-ln-hdr').value==='pairs'&&XBS.heard){ sel('s-ln-hdr','none'); }
  if(!r.banks) XBS.heard='';
  sel('s-ln-src','pipe'); sel('s-lay','secs'); sel('s-nsec',String(r.rows.length)); r.rows.forEach((x,i)=>{ const n=i+1; sel('s-p'+n,x.part); sel('s-k'+n,x.kind); sel('s-sh'+n,'round'); setBase('s-L'+n,x.L); setBase('s-W'+n,x.d); $('s-T'+n)._b=NaN; $('s-T'+n).value=''; });
  setBase('s-egt',XB.sys.flow.T); if(typeof INPUT_GEN==='number') INPUT_GEN++; location.hash='sound';
  setTimeout(()=>{ let n=$('xb-heard'); if(!n){ n=document.createElement('div'); n.id='xb-heard'; n.className='xb-heard'; n.setAttribute('role','status'); $('s-ln-hdr').closest('.grid2').before(n); } n.hidden=!XBS.heard; n.textContent=XBS.heard||''; if(XBS.heard) n.scrollIntoView({block:'center'}); },350); }
/* ----- the customer's file: one HTML page with the same geometry and view inside it, nothing loaded from anywhere ----- */
function xbCardHtml(){ const L=XBS.lay, c=XB.card||{}, sys=JSON.parse(JSON.stringify({v:1,start:XB.sys.start,root:XB.sys.root}));
  const src=[...document.scripts].map(x=>x.textContent).find(t=>t.includes('@BUILDER_CORE_BEGIN@'))||'', a=src.indexOf('/* System Builder core:'), b=src.indexOf('/* System Builder: the Builder tab.'); if(a<0||b<a) return null;
  const J=JSON.stringify(sys), code=(()=>{ let h=2166136261; for(let i=0;i<J.length;i++){ h^=J.charCodeAt(i); h=Math.imul(h,16777619); } return (h>>>0).toString(16).toUpperCase().padStart(8,'0').slice(0,6); })();      // the design's own code: an answer names the version it was about
  const job=c.job||'Your exhaust', mail=/^[^\s@<>"'?&]+@[^\s@<>"'?&]+$/.test((c.mail||'').trim())?c.mail.trim():'', to=(sub,body)=>'mailto:'+mail+'?subject='+encodeURIComponent(sub)+'&body='+encodeURIComponent(body);
  const img=XBS.view&&XBS.view.snap?XBS.view.snap():'', day=new Date().toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'}), long=Math.max(...L.open.map(o=>o.dist));
  const strip=h=>h.replace(/<[^>]*>/g,'');
  return {code,name:(job.replace(/[^\w .-]+/g,' ').trim()||'Exhaust')+' exhaust.html',html:`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(job)}</title>
<style>:root{--ink:#16191d;--muted:#5c6670;--faint:#8a949e;--accent:#b3560b;--line:#d9dde2;--raised:#fff}*{box-sizing:border-box}body{margin:0;background:#eef1f4;color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}main{max-width:920px;margin:0 auto;padding:28px 16px 48px}h1{font-size:30px;line-height:1.15;margin:0 0 6px}h2{font-size:19px;margin:30px 0 8px}.by{color:var(--muted);margin:0}.note{white-space:pre-wrap;background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin:18px 0 0}
#v{position:relative;height:min(60vh,520px);background:#fff;border:1px solid var(--line);border-radius:12px;margin-top:18px;overflow:hidden}#v canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}#v img{width:100%;height:100%;object-fit:contain}.xb-over{position:absolute;inset:0;pointer-events:none}.xb-over>*{position:absolute;left:0;top:0;font-size:12px;color:var(--muted)}.xb-plus,.xb-tgt{display:none}.xb-nogl{padding:16px}
.bar{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}button,.b{font:inherit;font-weight:500;min-height:44px;padding:9px 16px;border-radius:10px;border:1px solid var(--line);background:#fff;color:var(--ink);cursor:pointer;text-decoration:none;display:inline-block}.go{background:#1d6b3a;border-color:#1d6b3a;color:#fff}ol{padding:0;margin:0;list-style:none;background:#fff;border:1px solid var(--line);border-radius:12px;overflow:hidden}li{padding:10px 16px;border-top:1px solid var(--line);cursor:pointer}li:first-child{border-top:0}li.on{background:#fbeee2}li b{display:block;font-weight:600}li span,small{color:var(--muted);font-size:14px}</style></head><body><main>
<h1>${esc(job)}</h1><p class="by">${[c.who&&'For '+esc(c.who),c.shop&&'From '+esc(c.shop),day,'Design '+code].filter(Boolean).join(' · ')}</p>
${c.note?'<p class="note">'+esc(c.note)+'</p>':''}<div id="v">${img?'<img alt="The exhaust, drawn in 3D" src="'+img+'">':''}</div>
<div class="bar" id="look" hidden><button data-l="three">Angled</button><button data-l="side">Side</button><button data-l="top">Top</button><button data-l="rear">Rear</button></div>
${mail?'<h2>Your answer</h2><div class="bar"><a class="b go" href="'+esc(to('Approved: '+job+' ('+code+')','I approve this design, '+code+'.'))+'">Approve this design</a><a class="b" href="'+esc(to('Question: '+job+' ('+code+')','About design '+code+': '))+'">Ask a question</a></div><p><small>These open an email to '+esc(mail)+'. Nothing is sent until you send it.</small></p>':''}
<h2>What it is made of</h2><p class="by">${strip(clen(long))} from start to tip${L.low?', lowest point '+strip(cdim(L.low.z))+' off the floor':''}. Tap a part to find it.</p>
<ol>${L.parts.map((q,i)=>'<li data-p="'+esc(String(q.p.id))+'"><b>'+(i+1)+'. '+esc(xbName(q.p))+esc(L.merge&&q.bank?', second pipe':xbSides(q)?', side '+xbSides(q):'')+'</b><span>'+strip(xbSay(q))+'</span></li>').join('')}</ol>
</main><script>
${src.slice(a,b)}
(function(){var S=${J.replace(/</g,'\\u003c')},L=SysCore.layout(S),host=document.getElementById('v'),pic=host.innerHTML,sel=null,view=SysView.mount(host,{onPick:function(id){pick(id)},onEnd:function(){},endLabel:function(){return ''}});
if(view.dead){host.innerHTML=pic;return}document.getElementById('look').hidden=false;
function draw(){view.draw({layout:L,sel:sel,active:null,inch:${U==='imp'},scan:null,start:null,target:null,color:function(){return [0.63,0.67,0.72]}})}
function pick(id){sel=id;document.querySelectorAll('li').forEach(function(li){li.classList.toggle('on',li.dataset.p===id)});draw()}
document.querySelector('ol').addEventListener('click',function(e){var li=e.target.closest('li');if(li)pick(li.dataset.p)});document.getElementById('look').addEventListener('click',function(e){if(e.target.dataset.l)view.look(e.target.dataset.l)});draw();
})();
<\/script></body></html>`}; }
function xbCard(){ const say=(t,bad)=>{ const m=$('xb-cardmsg'); m.textContent=t; m.classList.toggle('st-bad',!!bad); }; if(!XB.sys.root) return say('Build something first.',true); if((XB.card.mail||'').trim()&&!/^[^\s@<>"'?&]+@[^\s@<>"'?&]+$/.test(XB.card.mail.trim())) return say('That email address does not look right.',true);
  const f=xbCardHtml(); if(!f) return say('The file could not be made here.',true); XBS.card=f; saveTextFile(f.name,f.html,'text/html',(t,bad)=>say(t+(bad?'':' It is design '+f.code+'; their answer will name it.'),bad)); }
/* ----- refresh ----- */
function xbRefresh(){ xbScanSync(); if(!XBS.fit||XBS.fitFor!==XB.sys){ XBS.fit=xbC.fit(XB.sys); XBS.fitFor=XB.sys; } XBS.lay=xbC.layout(XB.sys); XBS.res=xbC.solve(XB.sys,XBS.lay); if(XBS.sel&&!xbC.find(XB.sys,XBS.sel)) XBS.sel=null;
  const E=xbEnds(); if(!E.some(o=>o.par===XBS.act.par&&o.k===XBS.act.k)) XBS.act=E.length?{par:E[E.length-1].par,k:E[E.length-1].k}:{par:null,k:0};
  if(cur!=='builder') return; XBS.clr=XBS.scan?XBS.clr:null; $('xb-msg').innerHTML=''; xbKey(); xbForms(); xbDetails(); xbDraw(); xbClear(); document.querySelectorAll('#xb-pal [data-xbadd]').forEach(b=>{ const t=b.dataset.xbadd, B=xbOnB(), e=E.find(o=>o.par===XBS.act.par&&o.k===XBS.act.k); b.disabled=B?['merge','split','tip','turndown'].includes(t):!E.length||(t==='merge'&&!!(e&&e.path.length)); });
  $('xb-palmsg').textContent=xbOnB()?'Adding to '+xbSideName(XBS.lay.joins.indexOf(xbJoin(XBS.sel))+1)+', behind the picked part':E.length?(E.length>1?'Adding at the marked +':'Adding at the open end'):'Every end has its tip. Remove a tip to go on.'; const m=$('xb-scanmsg'); if(m) m.textContent=XBS.scanMsg||'An STL in millimeters. Parts that touch it turn red.'; }
function renderBuilder(){ if(!XBS.view){ XBS.view=window.SysView.mount($('xb-view'),{onPick:(id,pt)=>{ if(XBS.pick&&pt){ XBS.pick=false; xbDo(()=>{ ['x','y','z'].forEach((k,i)=>{ XB.sys.start[k]=Math.round(pt[i]*10)/10; }); }); XBS.formKey=''; } else XBS.sel=id; xbRefresh(); },
    onEnd:o=>{ XBS.act={par:o.par,k:o.k}; if(xbOnB()) XBS.sel=null; xbRefresh(); const b=document.querySelector('#xb-pal [data-xbadd]'); if(b) b.focus({preventScroll:true}); },endLabel:o=>'Add a part at the open end '+clen(o.dist)+' along'}); }
  xbRefresh(); }
XB.sys=xbExample();
PROJ_UI.xb=[XB,[]];
window.ETBuilder={XB,XBS,xbAdd,xbSections,xbRefresh,brick:(Q,g)=>{ const d=catDp(Q,g); return d.dpFric+d.dpFace; },gas:t=>({rho:rhoGas(t),mu:visc(t),g:exhGamma(t+273.15)}),snap:n=>projSnapshot(n),apply:d=>projApply(d)};
// the drawing's colors come from the theme: drawn again when it changes
new MutationObserver(()=>{ if(cur==='builder') xbDraw(); }).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
if(window.matchMedia){ const m=matchMedia('(prefers-color-scheme: dark)'); if(m.addEventListener) m.addEventListener('change',()=>{ if(cur==='builder') xbDraw(); }); }
