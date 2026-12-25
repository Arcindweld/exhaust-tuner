// The Builder designs the Fusion hand-over is tested with (system_*.json), from the page's own core. "node make_system_fixtures.js"
// writes them; "... --check" says whether the ones here still match what the page sends.
const C=require('../../web/builder/sys_core.js'),fs=require('fs'),path=require('path'),check=process.argv.includes('--check');let bad=0;
const put=(n,d)=>{const f=path.join(__dirname,'fixtures','system_'+n+'.json'),t=JSON.stringify(d);if(!check)return fs.writeFileSync(f,t);const ok=fs.existsSync(f)&&fs.readFileSync(f,'utf8')===t;if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+n+' is what the page sends');};

const sys=C.newSystem();Object.assign(sys.start,{x:120,y:-250,z:480,yaw:7,pitch:-12});let at={par:null,k:0};const add=(t,o)=>{const L=C.layout(sys),e=L.open.find(z=>!z.done&&z.par===at.par&&z.k===at.k);const p=C.makePart(t,o,e.od);if(!C.attach(sys,at,p))throw t;at={par:p.id,k:0};return p};
add('straight',{L:250});add('bend',{ang:45,roll:30});add('straight',{L:180});add('vband');add('flex');add('cat',{D:127,L:100,cone:60});add('bend',{ang:60,roll:-50});add('pie',{ang:90,roll:100,per90:5});add('reducer',{od2:88.9,L:90});add('muffler',{L:350,D:160,kind:'pack'});const s=add('split',{ang:22,roll:40});
at={par:s.id,k:0};add('bend',{ang:30,roll:10});add('muffler',{L:300,D:130,kind:'chamber'});add('tip');at={par:s.id,k:1};add('straight',{L:200});add('turndown',{ang:60});
put('all_parts',C.fusionDoc(sys));const j=JSON.parse(JSON.stringify(sys));
// changed sizes, for the live change test: the layout says where the ends must go
const set={};C.walk(j,p=>{if(p.type==='straight'&&p.L===250)p.L=310;if(p.type==='bend'&&p.ang===45){p.ang=52;p.roll=75}if(p.type==='pie')p.ang=84;if(p.type==='split'){p.ang=27;p.roll=65}if(p.type==='reducer')p.od2=95});j.start.od=70;j.start.yaw=0;j.start.y=0;put('all_parts_changed',C.fusionDoc(j));
const m=C.newSystem();Object.assign(m.start,{x:0,y:-300,z:500,od:63.5});at={par:null,k:0};const add2=(t,o)=>{const L=C.layout(m),e=L.open.find(z=>!z.done&&!z.bank&&z.par===at.par&&z.k===at.k);const p=C.makePart(t,o,e.od);C.attach(m,at,p);at={par:p.id,k:0};return p};add2('bend',{ang:40,roll:180});add2('straight',{L:300});const g=C.addMerge(m,at);if(!g)throw 'merge';at={par:g.id,k:0};add2('straight',{L:400});add2('tip');C.fit(m);
put('merge',C.fusionDoc(m,{units:'mm'}));
const h=JSON.parse(JSON.stringify(sys));const big={};let k=0;C.walk(h,p=>{if(typeof p.roll==='number'&&p.type!=='turndown')p.roll+=[170,-130,95,-160,120][k++%5];if(p.ang&&p.type!=='pie'&&p.type!=='split')p.ang=Math.min(120,p.ang*1.6)});Object.assign(h.start,{yaw:-120,pitch:35,x:-300,z:0});
put('all_parts_swung',C.fusionDoc(h));
const m2=JSON.parse(JSON.stringify(m));C.walk(m2,p=>{if(p.type==='straight')p.L*=1.3;if(p.type==='merge'){p.od2=(p.od2||76.2)+6;p.L+=30}});C.fit(m2);put('merge_changed',C.fusionDoc(m2,{units:'mm'}));

const far=JSON.parse(JSON.stringify(sys));let n9=0;C.walk(far,p=>{if(p.type==='bend')p.ang=[165,8,150][n9++%3];if(p.type==='turndown')p.ang=12;if(p.type==='pie')p.ang=178});put('all_parts_far',C.fusionDoc(far));
// three starts: a second merge on the same run
{const t=JSON.parse(JSON.stringify(m)),L=C.layout(t),e=L.open.find(z=>!z.done&&!z.bank)||(()=>{const last=L.parts.filter(q=>!q.bank).pop();C.remove(t,last.p.id);return C.layout(t).open.find(z=>!z.done&&!z.bank)})(),p=C.makePart('straight',{L:900},e.od);C.attach(t,{par:e.par,k:e.k},p);
if(!C.addMerge(t,{par:p.id,k:0})||!C.fit(t).ok)throw new Error('no second merge');put('merge_three',C.fusionDoc(t));
const u=JSON.parse(JSON.stringify(t));C.walk(u,q=>{if(q.type==='straight'&&!q.auto)q.L+=40});C.fit(u);put('merge_three_changed',C.fusionDoc(u))}
{const t=C.newSystem();let a={par:null,k:0};[['flange',{D:120}],['straight',{L:200}],['flange'],['tip']].forEach(([y,o])=>{const e=C.layout(t).open.find(z=>!z.done),p=C.makePart(y,o,e.od);C.attach(t,a,p);a={par:p.id,k:0}});put('flanges',C.fusionDoc(t))}
{const h=C.header421({len1:500});if(!h)throw new Error('no header');put('header421',C.fusionDoc(h.sys));
// the same with its shop part, as sys_sheet.js xbShopDoc sends it: the tack jig on one frame, split to the bed
{const S=require('../../web/builder/sys_shop.js'),L=C.layout(h.sys),J=S.job(h.sys,L,{maker:S.GENERIC}),r=v=>Math.round(v*1e6)/1e6,d=C.fusionDoc(h.sys);d.shop={tubes:J.tubes.map(t=>{let s=0;return{name:t.name,od:r(t.od),joints:t.pcs.slice(0,-1).map(q=>r(s+=q.len)),segs:t.segs.map(x=>({kind:x.kind,p0:x.p0.map(r),p1:x.p1.map(r),t0:x.t0.map(r),length:r(x.length),radius:x.radius?r(x.radius):null}))}}),jig:{style:'base',layout:'model',material:'ASA',bed_mm:256}};put('header421_jig',d)}
const u=h.sys;u.start.x+=25;u.root.kids[0]&&C.walk(u,p=>{if(p.type==='straight'&&!p.auto&&p.L>60)p.L+=6});if(!C.fit(u).ok)throw new Error('no fit');put('header421_changed',C.fusionDoc(u))}
process.exit(bad?1:0);
