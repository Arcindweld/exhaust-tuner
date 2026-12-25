/* System Builder: the scan kept with a project. The mesh is packed (corners shared, squeezed with gzip) and kept in this browser's
   own database (IndexedDB) under a key made from its contents; the project holds the key, the name and where it was placed. An
   exported project file carries the mesh itself, so it opens on another computer. */
const XB_DB='exhaust-scans';
const xbGz=async(u8,un)=>new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new (un?DecompressionStream:CompressionStream)('gzip'))).arrayBuffer());
/* Float32 triangle corners -> bytes: 'XBS1', corners, triangles, the corners (0.01 mm steps, each as the step from the one before),
   then the triangles (each number as the step from the one before), and gzip over it. Steps this small are far under a scanner's own error */
async function xbScanPack(t){ const n=t.length/3, seen=new Map(), v=[], ix=new Int32Array(n); let far=0;
  for(let i=0;i<n;i++){ const a=Math.round(t[3*i]*100), b=Math.round(t[3*i+1]*100), c=Math.round(t[3*i+2]*100), k=a+','+b+','+c; let j=seen.get(k); if(j===undefined){ j=v.length/3; seen.set(k,j); v.push(a,b,c); far=Math.max(far,Math.abs(a),Math.abs(b),Math.abs(c)); } ix[i]=j; }
  if(far>1e9) throw new Error('This scan is too far from its own zero to keep.');
  const o=new Int32Array(3+v.length+n); o[0]=0x31534258; o[1]=v.length/3; o[2]=n/3; for(let i=0;i<v.length;i++) o[3+i]=v[i]-(i>2?v[i-3]:0); for(let i=0;i<n;i++) o[3+v.length+i]=ix[i]-(i?ix[i-1]:0);
  return xbGz(new Uint8Array(o.buffer)); }
async function xbScanUnpack(u8){ const b=await xbGz(u8,true), o=new Int32Array(b.buffer,b.byteOffset,b.byteLength>>2); if(o[0]!==0x31534258||o.length!==3+3*o[1]+3*o[2]) throw new Error('The saved scan is damaged.');
  const nv=o[1], n=3*o[2], v=new Int32Array(3*nv), t=new Float32Array(3*n); for(let i=0;i<3*nv;i++) v[i]=o[3+i]+(i>2?v[i-3]:0); let j=0; for(let i=0;i<n;i++){ j+=o[3+3*nv+i]; if(j<0||j>=nv) throw new Error('The saved scan is damaged.'); t[3*i]=v[3*j]/100; t[3*i+1]=v[3*j+1]/100; t[3*i+2]=v[3*j+2]/100; } return t; }
const xbScanKey=u8=>{ let h=2166136261, g=5381; for(let i=0;i<u8.length;i++){ h^=u8[i]; h=Math.imul(h,16777619); g=(Math.imul(g,33)^u8[i])>>>0; } return (h>>>0).toString(36)+'-'+g.toString(36)+'-'+u8.length.toString(36); };
const xbDb=()=>new Promise((ok,no)=>{ if(!window.indexedDB) return no(new Error('no storage')); let q; try{ q=indexedDB.open(XB_DB,1); }catch(e){ return no(e); } q.onupgradeneeded=()=>q.result.createObjectStore('mesh'); q.onsuccess=()=>ok(q.result); q.onerror=()=>no(q.error); q.onblocked=()=>no(new Error('blocked')); });
const xbDbDo=async(mode,fn)=>{ const d=await xbDb(); try{ return await new Promise((ok,no)=>{ const t=d.transaction('mesh',mode), r=fn(t.objectStore('mesh')); t.oncomplete=()=>ok(r&&r.result); t.onerror=t.onabort=()=>no(t.error||new Error('not kept')); }); } finally{ d.close(); } };
const xbB64=u8=>{ let s=''; for(let i=0;i<u8.length;i+=32768) s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768)); return btoa(s); }, xbUn64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const xbScanTell=t=>{ XBS.scanMsg=t; const m=$('xb-scanmsg'); if(m) m.textContent=t; };
// a mesh just loaded: kept, and the project pointed at it
async function xbScanKeep(name){ const raw=XBS.scanRaw, n=raw.length/9, say=name+', '+n.toLocaleString('en-US')+' triangles, read as millimeters.'+(n>800000?' A mesh this big will be slow; about 300,000 is plenty here.':'');
  xbScanTell(say+' Keeping it…');
  try{ const u8=await xbScanPack(raw), key=xbScanKey(u8); await xbDbDo('readwrite',s=>{ s.put(u8,key); }); if(XBS.scanRaw!==raw) return; XB.scan={key,name,n,pos:XBS.scanPos}; XBS.scanKey=key; xbScanTell(say+' It is saved with the project ('+(u8.length/1e6).toFixed(1)+' MB).'); }
  catch(e){ if(XBS.scanRaw!==raw) return; XB.scan=null; XBS.scanKey=null; xbScanTell(say+' This browser would not keep it, so load it again next time.'); } }
// the project asks for a scan that is not on the screen: fetched; a project without one takes the last one's away
async function xbScanSync(){ const w=XB.scan; if(!w){ if(XBS.scanKey){ XBS.scan=XBS.scanRaw=XBS.grid=XBS.clr=XBS.scanKey=null; XBS.scanMsg=''; XBS.formKey=''; return true; } return false; } if(w.key===XBS.scanKey) return false;
  XBS.scanKey=w.key; XBS.scan=XBS.scanRaw=XBS.grid=XBS.clr=null; xbScanTell('Opening '+w.name+'…');
  try{ const u8=await xbDbDo('readonly',s=>s.get(w.key)); if(!u8) throw new Error('gone'); const t=await xbScanUnpack(u8); if(XBS.scanKey!==w.key) return false; XBS.scanRaw=t; XBS.scanPos=w.pos=Object.assign({x:0,y:0,z:0,turn:0,up:'z'},w.pos); XBS.scanMsg=w.name+', '+w.n.toLocaleString('en-US')+' triangles, saved with the project.'; xbScanPlace(); }
  catch(e){ if(XBS.scanKey!==w.key) return false; XBS.scanMsg=w.name+' was used in this project but is not kept in this browser. Load the file again, or import the project’s exported file.'; }
  XBS.formKey=''; if(cur==='builder') xbRefresh(); return true; }
// project files: the mesh goes out with the project and is taken back in
async function xbScanOut(d){ const w=d&&d.ui&&d.ui.xb&&d.ui.xb.scan; if(!w) return d; try{ const u8=await xbDbDo('readonly',s=>s.get(w.key)); if(u8) return Object.assign({},d,{scanMesh:{key:w.key,gz:xbB64(u8)}}); }catch(e){} return d; }
async function xbScanIn(d){ const m=d&&d.scanMesh; if(!m) return d; delete d.scanMesh; try{ const u8=xbUn64(m.gz); await xbScanUnpack(u8); if(xbScanKey(u8)===m.key) await xbDbDo('readwrite',s=>{ s.put(u8,m.key); }); }catch(e){} return d; }
// after a project is deleted: meshes no project uses any more
async function xbScanTidy(){ try{ const used=new Set([XB.scan&&XB.scan.key,...projLoadAll().map(p=>((p.data.ui||{}).xb||{}).scan).filter(Boolean).map(w=>w.key)]), keys=await xbDbDo('readonly',s=>s.getAllKeys()), old=keys.filter(k=>!used.has(k)); if(old.length) await xbDbDo('readwrite',s=>{ old.forEach(k=>{ s.delete(k); }); }); }catch(e){} }
