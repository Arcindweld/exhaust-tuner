/* ===== (round 4, docs/SOUND_REALISM_ROUND4_2026-11-22.md) the engine layer learned from a recording =====
   What an exhaust wave model cannot give and no publication supplies with numbers (three rounds of searching: the engine's
   own mechanical, combustion and intake noise, the flow noise heard behind a vehicle, the size and serial structure of the
   cycle-to-cycle variation) is MEASURED here on a recording of a real engine and kept apart from the exhaust model:
   - ANALYSIS (engStretch), on each steady stretch of the recording: computed order tracking, the phase of one strong
     engine order demodulated along the comb tracker's speed (recTrack) gives the crank angle; the stretch is resampled to
     P points a 720-degree cycle (Fyfe and Munck, "Analysis of computed order tracking", Mech. Syst. Signal Process. 11
     (1997) 187-205). Then the cyclostationary split of Antoni ("Cyclostationarity by examples", Mech. Syst. Signal
     Process. 23 (2009) 987-1036): the ORDER part is the synchronous average (the engine-locked waveform) times each
     cycle's own gain a_n (its projection on the average); the RESIDUAL is the rest. Of the residual only the spectrum
     BETWEEN the orders is kept (the bins next to each cycle order dropped), as the harmonic-plus-residual model of Serra
     and Smith ("Spectral modeling synthesis", Computer Music J. 14(4), 1990, 12-24): its third-octave levels, and its
     envelope against crank angle (24 bins of 30 degrees) in seven octave bands, the residual's second-order
     cyclostationarity (Antoni 2009, section 4). Of the order part only statistics of a_n and of each firing's gain are
     kept: spread, skewness, weak cycles, lag 1-4 autocorrelation, 13 quantiles, the share the residual's own noise adds
     to them taken out (the noise variance of a projection: sum S_r |Y|^2 / (sum |Y|^2)^2), and the speed's hunting.
   - NOTHING THAT COULD REPRODUCE THE RECORDING is kept: no samples, no spectra finer than third octaves, no phase of any
     component; every array in a set is at most ENG_LIM.arr numbers long and a whole set at most ENG_LIM.num numbers
     (engSetOk; tests/wsndreal_ui.js checks every bundled set). The order part, which holds the stock exhaust's own sound,
     is not kept at all, only its gain statistics and its coarse envelope (24 bins) to place the residual's envelope
     against the model's firings.
   - LEVEL: a phone recording has no known gain, so a set is calibrated once, against the model: the model's tonal
     exhaust power (30 Hz - 3 kHz, source units) of the exhaust that was on the recorded engine, at the recording's idle,
     over the recording's order-part power there (engCalSrc). Every stretch's residual is then a power in the model's
     own source units, fixed: the same for every exhaust design, so A/B of exhaust parts is unaffected. An error of the
     model's level for the recorded exhaust moves the layer by the same dB (stated in the caption).
   - SYNTHESIS (engLayer): seeded noise in ten octave bands, each shaped inside by the third octaves at the run's middle
     speed, given its level at the speed of the moment (interpolated in log speed between the recorded stretches;
     beyond them extrapolated with the slope of the two outermost stretches for at most half an octave of speed, then
     held: stated in the caption) and pulsed with the measured envelope against crank angle at the model's own firing
     (cylinder 1's pulse placed as the recording's was). Added to the tip's source signal before the listening path,
     with the distance rule ENG_GEO (the engine is ahead of the tip). The cycle statistics (engCycGen) replace round
     three's per-cylinder draws when the layer plays: one cycle gain sequence shared by every cylinder (the recordings
     measure the whole cycle's energy), a Gaussian AR(4) on the measured lag 1-4 correlation mapped through the measured
     quantiles (spread, skewness and weak cycles), and each firing's own deviation on top; the speed hunts with the
     set's measured size and time constant. */
const ENG_T3=Array.from({length:29},(_,i)=>1000*Math.pow(2,(i-16)/3));     // third-octave centres, 24.8 Hz - 16 kHz (base two)
const ENG_OB=Array.from({length:10},(_,i)=>1000*Math.pow(2,i-5));          // octave centres 31.25 Hz - 16 kHz
const ENG_MB=[2,3,4,5,6,7,8];                                              // the octaves whose envelope is measured: 125 Hz - 8 kHz
const ENG_NB=24, ENG_Q=[0.02,0.05,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,0.95,0.98];
const ENG_LIM={arr:32,num:2500};
const ENG={on:'auto',pick:'',cyc:true,mine:[],learn:{ft:3,axis:'behind',ex:'page',msg:null,bad:false},via:false};
// the engine is ahead of the tip: the layer falls with the distance from the engine, the exhaust with that from the tip
// (both as 1/r): played at d from the tip, the layer is scaled by d (dr + D) / (dr (d + D)) against the recording's dr
const ENG_GEO=(d,dr,D)=>d>0&&dr>0?d*(dr+(D||0))/(dr*(d+(D||0))):1;
function engCx(re,im){ return Math.hypot(re,im); }
// one steady stretch [t0, t1] s of a recording x (sr), the comb track's speed rpmAt(t); ctx {cyc, kf, fire (firing angles, deg of 720)}
function engStretch(x,sr,t0,t1,rpmAt,ctx){
  const i0=Math.max(0,Math.round(t0*sr)), i1=Math.min(x.length,Math.round(t1*sr)), n=i1-i0; if(n<sr) return null;
  let mu=0; for(let i=i0;i<i1;i++) mu+=x[i]/n;
  const dec=Math.max(1,Math.round(sr/1000)), fd=sr/dec, nd=Math.floor(n/dec), tB=j=>t0+(j+0.5)/fd;
  const ph0=new Float64Array(nd); let rb=0; for(let j=0;j<nd;j++){ const r=rpmAt(tB(j)); rb+=r/nd; ph0[j]=(j?ph0[j-1]:0)+r/120/fd; }
  const fc=rb/120;
  // the order whose phase gives the crank angle: of the cycle orders 2-32 at 40 Hz - 2 kHz, the one standing most above
  // its surroundings in one spectrum of the stretch
  let N=1; while(N<n) N<<=1; const re=new Float64Array(N), im=new Float64Array(N); for(let i=0;i<n;i++) re[i]=x[i0+i]-mu; fftIP(re,im,false);
  const df=sr/N, band=(a,b)=>{ let s=0,c=0; for(let k=Math.max(1,Math.ceil(a/df));k<=Math.floor(b/df)&&k<N/2;k++){ s+=re[k]*re[k]+im[k]*im[k]; c++; } return c?s/c:0; };
  let cB=0, sB=-1; for(let c=2;c<=32;c++){ const f=c*fc; if(f<40||f>2000) continue; const on=band(f-0.2*fc,f+0.2*fc), off=(band(f-0.5*fc,f-0.3*fc)+band(f+0.3*fc,f+0.5*fc))/2, s=on/(off||1e-30); if(s>sB){ sB=s; cB=c; } }
  if(!cB) return null;
  // demodulated along the coarse phase, averaged to 1 kHz, then a Hann window two cycles long (zero at the next order)
  const zr=new Float64Array(nd), zi=new Float64Array(nd);
  for(let j=0;j<nd;j++){ let a=0,b=0; for(let q=0;q<dec;q++){ const i=i0+j*dec+q, u=(q+0.5)/dec-0.5, p=ph0[j]+u*rb/120/fd, w=2*Math.PI*cB*p, v=x[i]-mu; a+=v*Math.cos(w); b-=v*Math.sin(w); } zr[j]=a; zi[j]=b; }
  const L=Math.max(3,2*Math.round(fd/fc)+1), h=Array.from({length:L},(_,k)=>0.5-0.5*Math.cos(2*Math.PI*(k+1)/(L+1))), hL=(L-1)/2;
  const th=new Float64Array(nd); let prev=0, wrap=0;
  for(let j=0;j<nd;j++){ let a=0,b=0; for(let k=0;k<L;k++){ const m=j+k-hL; if(m<0||m>=nd) continue; a+=h[k]*zr[m]; b+=h[k]*zi[m]; } let p=Math.atan2(b,a);
    if(j){ while(p+wrap-prev>Math.PI) wrap-=2*Math.PI; while(p+wrap-prev<-Math.PI) wrap+=2*Math.PI; } prev=p+wrap; th[j]=ph0[j]+prev/(2*Math.PI*cB); }
  const j0=hL+1, j1=nd-hL-2; if(j1-j0<fd) return null;
  for(let j=j0+1;j<=j1;j++) if(th[j]<th[j-1]) th[j]=th[j-1]+1e-9;
  // resampled to P points a cycle (P fc above the recording's own rate, so no aliasing)
  let P=1; while(P<1.1*sr/fc) P<<=1;
  const c0=Math.ceil(th[j0]), nc=Math.floor(th[j1])-c0-1; if(nc<6) return null;
  const Y=new Float64Array(nc*P), xs=i=>x[Math.min(i1-1,Math.max(i0,i))]-mu;
  let jj=j0;
  for(let m=0;m<nc*P;m++){ const T=c0+m/P; while(jj<j1-1&&th[jj+1]<=T) jj++; const u=(T-th[jj])/((th[jj+1]-th[jj])||1e-12), tt=(jj+u+0.5)*dec-0.5, k=Math.floor(tt), v=tt-k;
    const p0=xs(i0+k-1),p1=xs(i0+k),p2=xs(i0+k+1),p3=xs(i0+k+2); Y[m]=p1+0.5*v*(p2-p0+v*(2*p0-5*p1+4*p2-p3+v*(3*(p1-p2)+p3-p0))); }
  // the synchronous average, each cycle's gain on it, the residual
  const yb=new Float64Array(P); for(let m=0;m<nc*P;m++) yb[m%P]+=Y[m]/nc;
  let yy=0; for(let i=0;i<P;i++) yy+=yb[i]*yb[i];
  const a=new Float64Array(nc); for(let c=0;c<nc;c++){ let s=0; for(let i=0;i<P;i++) s+=Y[c*P+i]*yb[i]; a[c]=s/(yy||1e-30); }
  const R=new Float64Array(nc*P); for(let c=0;c<nc;c++) for(let i=0;i<P;i++) R[c*P+i]=Y[c*P+i]-a[c]*yb[i];
  const Br=Float64Array.from(yb), Bi=new Float64Array(P); fftIP(Br,Bi,false); const Yk=Array.from({length:P/2},(_,k)=>Br[k]*Br[k]+Bi[k]*Bi[k]);
  let a2=0; for(let c=0;c<nc;c++) a2+=a[c]*a[c]/nc;
  let eo=0; for(let k=1;k<P/2;k++){ const f=k*fc; if(f>=30&&f<=3000) eo+=2*Yk[k]/(P*P); } eo*=a2;
  // the residual's own noise in each gain: its mean spectrum per cycle against the average's
  const Sr=new Float64Array(P/2); for(let c=0;c<nc;c++){ const rr=R.slice(c*P,(c+1)*P), ri=new Float64Array(P); fftIP(rr,ri,false); for(let k=0;k<P/2;k++) Sr[k]+=(rr[k]*rr[k]+ri[k]*ri[k])/nc; }
  let sn=0, sd=0; for(let k=1;k<P/2;k++){ sn+=Sr[k]*Yk[k]; sd+=Yk[k]; } const am=a.reduce((s,v)=>s+v,0)/nc, vN=sn/(sd*sd||1e-30)/(am*am||1e-30);
  const cyc=engStats(Array.from(a,v=>v/am),vN);
  // the firings: the engine's angles placed where the average's pulse energy lines up best (as sndPrep places the model's)
  const fire=(ctx.fire&&ctx.fire.length?ctx.fire:Array.from({length:Math.max(1,2*(ctx.kf||1))},(_,i)=>i*720/Math.max(1,2*(ctx.kf||1)))).map(v=>((v%720)+720)%720/720);
  const wE=Math.max(1,Math.round(6*P/720)), eS=new Float64Array(P); { let s=0; for(let j=-wE;j<=wE;j++){ const v=yb[(j+P)%P]; s+=v*v; } for(let i=0;i<P;i++){ eS[i]=s; const o=yb[(i-wE+P)%P], w=yb[(i+wE+1)%P]; s+=w*w-o*o; } }
  let s0=0, sb=-1; for(let s=0;s<P;s+=Math.max(1,P>>11)){ let sc=0; fire.forEach(p=>{ sc+=eS[(s+Math.round(p*P))%P]; }); if(sc>sb){ sb=sc; s0=s; } }
  const evs=fire.map(p=>((s0/P+p)%1+1)%1), ord=evs.map((v,i)=>[v,i]).sort((p,q)=>p[0]-q[0]), nf=ord.length;
  const fr=[]; let fN=0;
  const slots=ord.map((z,i)=>{ const pv=i?ord[i-1][0]:ord[nf-1][0]-1, nx=i+1<nf?ord[i+1][0]:ord[0][0]+1; return [Math.round((z[0]+pv)/2*P),Math.round((z[0]+nx)/2*P)]; });
  const fg=slots.map(([s,e])=>{ let q=0; for(let i=s;i<e;i++){ const v=yb[((i%P)+P)%P]; q+=v*v; } return q; });
  const fb=slots.map(()=>new Float64Array(nc));
  for(let c=0;c<nc;c++) slots.forEach(([s,e],k)=>{ let q=0, rr=0; for(let i=s;i<e;i++){ const ii=((i%P)+P)%P, m=c*P+ii; q+=Y[m]*yb[ii]; rr+=R[m]*R[m]; } fb[k][c]=q/(fg[k]||1e-30); fN+=rr/(e-s)/(fg[k]||1e-30)/nc/nf; });
  for(let c=0;c<nc;c++) fb.forEach((v,k)=>{ const mk=fb[k].reduce((s,u)=>s+u,0)/nc; fr.push(v[c]/(mk||1e-30)); });
  const fir=engStats(fr,fN);
  // the residual between the orders: blocks of K cycles, the bins next to each cycle order dropped
  let K=1; while(2*K<=Math.min(16,nc)) K<<=1; const nb=Math.floor(nc/K), NB=K*P, dfa=fc/K, fTop=Math.min(0.48*sr,0.45*P*fc);
  const r3=new Float64Array(ENG_T3.length), md=ENG_MB.map(()=>new Float64Array(ENG_NB)), mc=ENG_MB.map(()=>0); let rT=0;
  const t3e=ENG_T3.map(f=>[f/Math.pow(2,1/6),f*Math.pow(2,1/6)]), obE=ENG_OB.map(f=>[f/Math.SQRT2,f*Math.SQRT2]);
  for(let bk=0;bk<nb;bk++){ const br=R.slice(bk*NB,(bk+1)*NB), bi=new Float64Array(NB); fftIP(br,bi,false);
    const keep=b=>{ const m=b%K; return m!==0&&m!==1&&m!==K-1; };
    for(let b=1;b<NB/2;b++){ if(!keep(b)) continue; const f=b*dfa; if(f>fTop) break; const p=2*(br[b]*br[b]+bi[b]*bi[b])/(NB*NB)*K/(K-3)/nb;
      if(f>=30) rT+=p; for(let t=0;t<t3e.length;t++) if(f>=t3e[t][0]&&f<t3e[t][1]){ r3[t]+=p; break; } }
    ENG_MB.forEach((ob,q)=>{ const [lo,hi]=obE[ob]; if(hi>fTop) return; const zr=new Float64Array(NB), zi=new Float64Array(NB);
      for(let b=1;b<NB/2;b++){ const f=b*dfa; if(f>=lo&&f<hi&&keep(b)){ zr[b]=br[b]; zi[b]=bi[b]; } }
      fftIP(zr,zi,true); for(let m=0;m<NB;m++){ const v=2*zr[m], bin=Math.floor((((m%P)/P-s0/P)%1+1)%1*ENG_NB)%ENG_NB; md[q][bin]+=v*v; } mc[q]++; }); }
  const mod=md.map((row,q)=>{ if(!mc[q]) return null; const s=row.reduce((p,v)=>p+v,0)/ENG_NB; return s>0?Array.from(row,v=>+(v/s).toFixed(2)):null; });
  const oe=new Float64Array(ENG_NB); for(let i=0;i<P;i++){ const bin=Math.floor((((i/P-s0/P)%1)+1)%1*ENG_NB)%ENG_NB; oe[bin]+=yb[i]*yb[i]; } const oem=oe.reduce((p,v)=>p+v,0)/ENG_NB;
  // the speed's hunting, from the crank angle: each cycle's mean speed
  const tc=[]; for(let j=j0+1;j<=j1;j++){ const k=Math.floor(th[j]); if(k>Math.floor(th[j-1])){ const u=(k-th[j-1])/((th[j]-th[j-1])||1e-12); tc.push(tB(j-1)+u/fd); } }
  const rp=[]; for(let i=1;i<tc.length;i++) rp.push(120/(tc[i]-tc[i-1]));
  let hunt=null; if(rp.length>=6){ const m=rp.reduce((p,v)=>p+v,0)/rp.length, nI=rp.length, xm=(nI-1)/2; let sxy=0,sxx=0; rp.forEach((v,i)=>{ sxy+=(i-xm)*(v/m-1); sxx+=(i-xm)**2; });
    const d=rp.map((v,i)=>v/m-1-sxy/sxx*(i-xm)), v2=d.reduce((p,v)=>p+v*v,0)/nI, r1=d.slice(1).reduce((p,v,i)=>p+v*d[i],0)/nI/(v2||1e-30), dd=d.slice(1).map((v,i)=>v-d[i]);
    hunt={rms:+(100*Math.sqrt(v2)).toFixed(2),tau:+(r1>0.01&&r1<0.999?-(1/fc)/Math.log(r1):1/fc).toFixed(2),jit:+(100*Math.sqrt(dd.reduce((p,v)=>p+v*v,0)/dd.length/2)).toFixed(2)}; }
  return {t0:+t0.toFixed(2),t1:+t1.toFixed(2),rpm:Math.round(rb),ncyc:nc,c:cB,P,fTop:Math.round(fTop),ordDb:10*Math.log10(eo+1e-30),resDb:10*Math.log10(rT+1e-30),
    r3:Array.from(r3,(v,t)=>ENG_T3[t]*Math.pow(2,1/6)<=fTop&&v>0?10*Math.log10(v):null),mod,oEnv:Array.from(oe,v=>+(v/(oem||1)).toFixed(2)),cyc,fir,hunt};
}
// spread, skewness, weak cycles, lag 1-4 autocorrelation and quantiles of a gain sequence g (mean 1), with the variance vN
// that the residual's noise adds taken out (it is independent from cycle to cycle, so only the lag-0 variance carries it)
function engStats(g,vN){
  const n=g.length, m=g.reduce((a,b)=>a+b,0)/n, d=g.map(v=>v/m-1), v=d.reduce((a,b)=>a+b*b,0)/n, sk=d.reduce((a,b)=>a+b*b*b,0)/n/Math.pow(v||1e-30,1.5);
  const acf=[1,2,3,4].map(k=>k<n?d.slice(k).reduce((a,b,i)=>a+b*d[i],0)/n/(v||1e-30):0), vT=Math.max(0.1*v,v-(vN||0)), k=Math.sqrt(vT/(v||1e-30));
  const s=d.slice().sort((a,b)=>a-b), qu=ENG_Q.map(p=>{ const x=p*(n-1), i=Math.floor(x), u=x-i; return s[i]+(i+1<n?u*(s[i+1]-s[i]):0); });
  const med=1+qu[6]*k;
  return {n,covRaw:+(100*Math.sqrt(v)).toFixed(2),cov:+(100*Math.sqrt(vT)).toFixed(2),noise:+(100*Math.min(1,(vN||0)/(v||1e-30))).toFixed(1),
    skew:+Math.max(-3,Math.min(3,sk*Math.pow(v/vT,1.5))).toFixed(2),weak:+(d.filter(x=>1+x*k<0.75*med).length/n).toFixed(3),
    acfRaw:acf.map(x=>+x.toFixed(3)),acf:acf.map(x=>+Math.max(-0.95,Math.min(0.95,x*v/vT)).toFixed(3)),q:qu.map(x=>+(1+x*k).toFixed(3))};
}
// a set from analysed stretches: levels made relative to the calibration stretch's order part (the lowest idle stretch)
function engBuildSet(st,meta){
  st=st.filter(Boolean).sort((a,b)=>a.rpm-b.rpm); if(!st.length) return null; const cal=st[meta.calIdx||0];
  const one=s=>({rpm:s.rpm,t:[s.t0,s.t1],ncyc:s.ncyc,ordRel:+(s.ordDb-cal.ordDb).toFixed(1),ratio:+(s.resDb-s.ordDb).toFixed(1),r3:s.r3.map(v=>v==null?null:+(v-cal.ordDb).toFixed(1)),
    mod:s.mod,oEnv:s.oEnv,cyc:{cov:s.cyc.cov,covRaw:s.cyc.covRaw,noise:s.cyc.noise,skew:s.cyc.skew,weak:s.cyc.weak,acf:s.cyc.acf,q:s.cyc.q},fir:{cov:s.fir.cov,covRaw:s.fir.covRaw,acf:s.fir.acf},hunt:s.hunt});
  const S=Object.assign({v:1,id:meta.id,name:meta.name,family:meta.family,cyl:meta.cyl,fire:meta.fire,from:meta.from,mic:meta.mic,ahead:meta.ahead,cal:{rpm:cal.rpm,src:meta.calSrc!=null?+(+meta.calSrc).toFixed(2):null,what:meta.calWhat||''},
    range:[st[0].rpm,st[st.length-1].rpm],st:st.map(one)},meta.extra||{});
  // the residual's rise with speed at the frequencies the tip's flow dominates: jet noise goes as U^8, U as the speed
  if(st.length>=2){ const lo=st[0], hi=st[st.length-1], lr=10*Math.log10(hi.rpm/lo.rpm), ex=(a,b)=>{ const v=[]; ENG_T3.forEach((f,t)=>{ if(f>=a&&f<b&&lo.r3[t]!=null&&hi.r3[t]!=null) v.push((hi.r3[t]-lo.r3[t])/lr); }); v.sort((p,q)=>p-q); return v.length?+v[v.length>>1].toFixed(1):null; };
    S.flow={rpm:[lo.rpm,hi.rpm],n125:ex(90,500),n500:ex(500,2000),n2k:ex(2000,8000),n8k:ex(8000,17000)}; }
  return S;
}
// no set may hold enough to rebuild a recording: arrays short, numbers few, nothing named as audio or a phase
function engSetOk(S){
  let num=0, ok=true; const walk=(o,k)=>{ if(/phase|sample|audio|wav|pcm/i.test(k||'')) ok=false;
    if(Array.isArray(o)){ if(o.length>ENG_LIM.arr) ok=false; o.forEach(v=>walk(v)); } else if(o&&typeof o==='object') Object.keys(o).forEach(q=>walk(o[q],q)); else if(typeof o==='number') num++; };
  walk(S); return ok&&num<=ENG_LIM.num&&!!(S&&S.st&&S.st.length&&S.cal); }
// the model's tonal power of a prepared run, 30 Hz - 3 kHz, source units (dB): what a set's levels are tied to
function engCalSrc(R0,sr){ sr=sr||48000; const n=1<<16, S=sndSynth([R0],{sr,n,rpmAt:()=>R0.rpm,vary:false,band:true,jet:false}), re=Float64Array.from(S.x), im=new Float64Array(n); fftIP(re,im,false);
  let p=0; for(let k=1;k<n/2;k++){ const f=k*sr/n; if(f>=30&&f<=3000) p+=2*(re[k]*re[k]+im[k]*im[k])/(n*n); } return 10*Math.log10(p+1e-30); }
// the stretches either side of a speed (log speed), with the extrapolation rule
function engAt(S,r){ const st=S.st, lr=Math.log(r); if(st.length===1) return {a:st[0],b:st[0],u:0,ex:0};
  if(r<=st[0].rpm){ const u=(lr-Math.log(st[0].rpm))/(Math.log(st[1].rpm)-Math.log(st[0].rpm)); return {a:st[0],b:st[1],u:Math.max(u,-0.5*Math.LN2/(Math.log(st[1].rpm)-Math.log(st[0].rpm))),ex:r<st[0].rpm/Math.SQRT2?-1:r<st[0].rpm?-0.5:0}; }
  const z=st.length-1; if(r>=st[z].rpm){ const u=(lr-Math.log(st[z-1].rpm))/(Math.log(st[z].rpm)-Math.log(st[z-1].rpm)), um=1+0.5*Math.LN2/(Math.log(st[z].rpm)-Math.log(st[z-1].rpm)); return {a:st[z-1],b:st[z],u:Math.min(u,um),ex:r>st[z].rpm*Math.SQRT2?1:r>st[z].rpm?0.5:0}; }
  let i=0; while(st[i+1].rpm<r) i++; return {a:st[i],b:st[i+1],u:(lr-Math.log(st[i].rpm))/(Math.log(st[i+1].rpm)-Math.log(st[i].rpm)),ex:0}; }
// the residual's third octaves at a speed, dB in the model's source units (null where neither stretch reached)
function engLevels(S,r){ const z=engAt(S,r), c=S.cal.src||0; return ENG_T3.map((_,t)=>{ const A=z.a.r3[t], B=z.b.r3[t]; if(A==null&&B==null) return null; if(A==null||B==null) return c+(A==null?B:A); return c+A+z.u*(B-A); }); }
// the layer: n samples along rpmAt(t), phAt(i) the model's cycle phase at sample i and ev0At(i) its cylinder-1 pulse, gain the distance rule
function engLayer(S,n,sr,rpmAt,phAt,ev0At,o){ o=o||{}; let N=1; while(N<n) N<<=1;
  const rng=sndRng((o.seed||12345)+401), re=new Float64Array(N), im=new Float64Array(N);
  for(let i=0;i<N;i++) re[i]=rng.g(); fftIP(re,im,false);
  const ts=[], dtB=0.02; for(let t=0;t<=n/sr+dtB;t+=dtB) ts.push(rpmAt(Math.min(t,(n-1)/sr)));
  const mid=ts.slice().sort((a,b)=>a-b)[ts.length>>1], Lm=engLevels(S,mid), out=new Float32Array(n);
  const lvAt=ts.map(r=>engLevels(S,r)), lo=ENG_OB.map(f=>f/Math.SQRT2), hi=ENG_OB.map(f=>f*Math.SQRT2);
  const obPow=L=>ENG_OB.map((_,b)=>{ let p=0; ENG_T3.forEach((f,t)=>{ if(f>=lo[b]&&f<hi[b]&&L[t]!=null) p+=Math.pow(10,L[t]/10); }); return p; });
  const Pb=lvAt.map(obPow), Pm=obPow(Lm);
  const zAt=(f)=>{ for(let t=0;t<ENG_T3.length;t++){ const a=ENG_T3[t]/Math.pow(2,1/6), b=ENG_T3[t]*Math.pow(2,1/6); if(f>=a&&f<b) return t; } return -1; };
  let tot=0;
  ENG_OB.forEach((fc,b)=>{ if(!(Pm[b]>0)&&!Pb.some(p=>p[b]>0)) return;
    const yr=new Float64Array(N), yi=new Float64Array(N); let e=0;
    for(let k=1;k<N/2;k++){ const f=k*sr/N, x=Math.log2(f/fc); if(x<-1||x>1) continue; const w=Math.cos(Math.PI/2*Math.max(-1,Math.min(1,x)))**2, t=zAt(f), sh=t>=0&&Lm[t]!=null&&Pm[b]>0?Math.pow(10,Lm[t]/10)/Pm[b]*3:1, g=Math.sqrt(w*sh);
      yr[k]=re[k]*g; yi[k]=im[k]*g; yr[N-k]=re[N-k]*g; yi[N-k]=im[N-k]*g; e+=2*(w*sh); }
    fftIP(yr,yi,true); let s2=0; for(let i=0;i<n;i++) s2+=yr[i]*yr[i]; const nk=1/Math.sqrt(s2/n||1);
    const mq=ENG_MB.indexOf(b), mb=mq>=0?mq:b>8?ENG_MB.length-1:-1;
    const rows=mb<0?null:ts.map(r=>{ const zz=engAt(S,r), ra=zz.a.mod&&zz.a.mod[mb], rb=zz.b.mod&&zz.b.mod[mb]; return zz.u<0.5?(ra||rb):(rb||ra); });
    for(let i=0;i<n;i++){ const t=i/sr, jb=Math.min(Pb.length-1,Math.floor(t/dtB)), u=t/dtB-jb, pw=Pb[jb][b]*(1-u)+(Pb[Math.min(Pb.length-1,jb+1)][b])*u;
      let m=1; const row=rows&&rows[jb];
      if(row){ const a=((phAt(i)-ev0At(i))%1+1)%1*ENG_NB, j=Math.floor(a)%ENG_NB, v=a-Math.floor(a); m=Math.max(0,row[j]*(1-v)+row[(j+1)%ENG_NB]*v); }
      const y=yr[i]*nk*Math.sqrt(Math.max(0,pw)*m)*(o.gain||1); out[i]+=y; tot+=y*y; } });
  return {y:out,W:tot/n,mid:Math.round(mid)};
}
// the cycle gain sequence from a set's statistics at speed r: g(k) for cycle k (k counts on), shared by every cylinder
function engCycPrep(st){ if(st._g) return st._g; const C=st.cyc, rho=C.acf.slice(), q=C.q;
  const yw=r=>{ const p=4, a=[]; let e=1, ok=true; const R=k=>k?r[k-1]:1; let phi=[];
    for(let m=1;m<=p;m++){ let s=R(m); for(let j=1;j<m;j++) s-=phi[j-1]*R(m-j); const k=s/e; const nw=phi.map((v,j)=>v-k*phi[m-2-j]); nw.push(k); phi=nw; e*=1-k*k; if(!(e>1e-3)){ ok=false; break; } }
    return ok?{phi,e}:null; };
  const map=z=>{ const u=0.5*(1+sndErf(z/Math.SQRT2)), P=ENG_Q; if(u<=P[0]) return q[0]+(q[1]-q[0])*(u-P[0])/(P[1]-P[0]); if(u>=P[P.length-1]){ const k=P.length-1; return q[k]+(q[k]-q[k-1])*(u-P[k])/(P[k]-P[k-1]); }
    let i=0; while(P[i+1]<u) i++; return q[i]+(q[i+1]-q[i])*(u-P[i])/(P[i+1]-P[i]); };
  let tgt=rho.slice(), fit=yw(tgt)||yw([rho[0],rho[1],0,0])||{phi:[0,0,0,0],e:1};
  // the quantile map lowers the correlation a little: two passes correct the Gaussian targets on a test sequence
  for(let it=0;it<2;it++){ const r=sndRng(777+it), M=4096, z=new Float64Array(M), g=new Float64Array(M);
    for(let i=0;i<M;i++){ let s=Math.sqrt(fit.e)*r.g(); for(let j=0;j<4;j++) if(i-j-1>=0) s+=fit.phi[j]*z[i-j-1]; z[i]=s; }
    const zs=Math.sqrt(z.reduce((a,v)=>a+v*v,0)/M)||1; for(let i=0;i<M;i++) g[i]=map(z[i]/zs); const gm=g.reduce((a,v)=>a+v,0)/M, d=Array.from(g,v=>v-gm), v=d.reduce((a,x)=>a+x*x,0)/M;
    const got=[1,2,3,4].map(k=>d.slice(k).reduce((a,x,i)=>a+x*d[i],0)/M/(v||1)); tgt=tgt.map((t,k)=>Math.abs(got[k])>0.02?Math.max(-0.95,Math.min(0.95,t*rho[k]/got[k])):t); fit=yw(tgt)||fit; }
  const fc=st.fir.cov/100, cc=C.cov/100, sw=Math.sqrt(Math.max(0,(1+fc*fc)/(1+cc*cc)-1));
  return (st._g={phi:fit.phi,e:fit.e,map,sw}); }
// (the AR(4)'s innovations have the prediction-error variance e of the unit-variance process, so z has unit variance)
function engCycGen(S,seed){ const rv=sndRng((seed||12345)+53), rf=sndRng((seed||12345)+59), z=[], g=[], w=[], F=[];
  return {cyc:(k,r)=>{ while(g.length<=k){ const st=engAt(S,r||S.st[0].rpm), A=engCycPrep(st.u<0.5?st.a:st.b), m=z.length; let s=Math.sqrt(A.e)*rv.g(); for(let j=0;j<4;j++) if(m-j-1>=0) s+=A.phi[j]*z[m-j-1]; z.push(s);
      g.push(A.map(Math.max(-4,Math.min(4,s)))); w.push(A.sw); } return g[k]; },
    fir:(e,k)=>{ const a=F[e]||(F[e]=[]); while(a.length<=k) a.push(rf.g()); return a[k]; }, sw:k=>w[Math.min(k,w.length-1)]||0 }; }
function sndErf(x){ const t=1/(1+0.3275911*Math.abs(x)), y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x); return x>=0?y:-y; }
// the bundled sets: statistics only, made by tools/sound/round4/englearn.js from the owner's recordings (no audio in them)
const ENG_SETS=[];
// which sets fit the engine on the 4-Stroke and Sound tabs
function engFamily(){ const k=$('s-eng')?$('s-eng').value:''; if(/^m2[abc]$/.test(k)) return 'ptwin'; if(k==='f4') return 'boxer4';
  const e=ENGLIB[k]; if(e&&e.order&&e.order.length===8) return 'v8'; return k||'other'; }
const ENG_FAM_NAME={ptwin:'a parallel twin',boxer4:'a flat-four boxer',v8:'a V8',other:'this engine'};
function engChoices(){ const fam=engFamily(), cyl=SIM.inp?SIM.inp.cyl:null;
  return ENG_SETS.filter(s=>s.family===fam).concat(ENG.mine.filter(s=>s.family===fam||(cyl&&s.cyl===cyl&&fam==='other'))); }
function engCurrent(){ const c=engChoices(); return c.find(s=>s.id===ENG.pick)||c[0]||null; }
// on for "Hear my exhaust" (when a set fits), off for the A / B buttons unless set otherwise
function engActive(via){ if(ENG.on==='off') return null; const S=engCurrent(); if(!S) return null; return ENG.on==='on'||via?S:null; }
function engRangeTxt(S){ return S.range[0]===S.range[1]?S.range[0].toLocaleString('en-US')+' RPM':S.range[0].toLocaleString('en-US')+' to '+S.range[1].toLocaleString('en-US')+' RPM'; }
