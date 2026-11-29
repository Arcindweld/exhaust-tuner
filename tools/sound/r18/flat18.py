# flat18.py (round eighteen, the owner's "futuristic" item; the coordinator's measure): spectral flatness (geometric over arithmetic mean of
# the power spectrum) and the 95th over 20th percentile of the power ("peak to valley") by band, 1 s Hann windows, half overlap, averaged.
#   python3 tools/sound/r18/flat18.py FILE.wav:T0:DUR [...]   (numbers only; no samples written)
import sys,numpy as np,wave
def rd(f,t0,d):
    w=wave.open(f); sr=w.getframerate(); ch=w.getnchannels(); sw=w.getsampwidth(); n=w.getnframes()
    x=np.frombuffer(w.readframes(n),dtype={2:np.int16,4:np.int32}[sw]).astype(float)/(2**(8*sw-1)); x=x.reshape(-1,ch).mean(1)
    return x[int(t0*sr):int((t0+d)*sr)],sr
for spec in sys.argv[1:]:
    f,t0,d=spec.split(':'); x,sr=rd(f,float(t0),float(d))
    # spectral flatness and peak-to-valley in bands, 1 s windows averaged
    N=sr; out=[]
    for lo,hi in [(100,500),(500,1500),(1500,3000),(3000,6000)]:
        vals=[]
        for k in range(0,len(x)-N,N//2):
            X=np.abs(np.fft.rfft(x[k:k+N]*np.hanning(N)))**2; fr=np.fft.rfftfreq(N,1/sr); b=X[(fr>=lo)&(fr<hi)]+1e-20
            vals.append((np.exp(np.log(b).mean())/b.mean(), 10*np.log10(np.percentile(b,95)/np.percentile(b,20))))
        v=np.array(vals).mean(0); out.append('%d-%d flat %.3f pk/val %.0f dB'%(lo,hi,v[0],v[1]))
    print(f.split('/')[-1][:28].ljust(28),' | '.join(out))
