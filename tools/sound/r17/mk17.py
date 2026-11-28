# mk17.py (round seventeen): listening files. Each input WAV (any rate, mono or stereo, 16-bit) is written as mono 16-bit at the same
# rate, scaled to a target: PEAK (dBFS, default -3) or, with LUFS=x, to that integrated loudness (ITU-R BS.1770-4: K-weighting by its
# two 48 kHz biquads, 400 ms blocks with 75 % overlap, gates at -70 LUFS and 10 LU below the ungated mean; 48 kHz input only) with its
# true peak (4x oversampled) kept under -1 dBFS (the file is turned down if it would pass). levels.txt in OUTDIR gets each file's
# integrated loudness, true peak, RMS and the gain applied. Numbers only; the inputs are not copied anywhere else.
# Every file gets a 5 ms raised-cosine fade in and out (an excerpt cut mid-waveform would start with a step: a tick).
#   python3 tools/sound/r17/mk17.py OUTDIR [LUFS=-23] NAME=in.wav[:t0,t1] ...
import sys, os, wave, numpy as np
from scipy.signal import lfilter, resample_poly
def load(p):
    w = wave.open(p); sr = w.getframerate(); ch = w.getnchannels(); x = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(float).reshape(-1, ch).mean(axis=1) / 32768; return sr, x
def lufs(x, sr):
    if sr != 48000: x = resample_poly(x, 48000, sr); sr = 48000
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x)
    y = lfilter([1.0, -2.0, 1.0], [1, -1.99004745483398, 0.99007225036621], y)
    B = int(0.4 * sr); H = B // 4; z = np.array([np.mean(y[i:i + B] ** 2) for i in range(0, len(y) - B + 1, H)]); L = -0.691 + 10 * np.log10(z + 1e-30)
    z1 = z[L > -70]; 
    if not len(z1): return -99.0
    Lr = -0.691 + 10 * np.log10(z1.mean()) - 10; z2 = z[(L > -70) & (L > Lr)]; return -0.691 + 10 * np.log10(z2.mean())
def tpeak(x): return 20 * np.log10(np.abs(resample_poly(x, 4, 1)).max() + 1e-30)
out = sys.argv[1]; os.makedirs(out, exist_ok=True); opts = [a for a in sys.argv[2:] if a.startswith('LUFS=') or a.startswith('PEAK=')]; T = dict(a.split('=') for a in opts)
lines = []
for a in sys.argv[2:]:
    if a in opts: continue
    name, src = a.split('=', 1); seg = None
    if ':' in src: src, s = src.rsplit(':', 1); seg = [float(v) for v in s.split(',')]
    sr, x = load(src)
    if seg: x = x[int(seg[0] * sr):int(seg[1] * sr)]
    nf = int(0.005 * sr); fw = 0.5 - 0.5 * np.cos(np.pi * np.arange(nf) / nf); x = x.copy(); x[:nf] *= fw; x[-nf:] *= fw[::-1]
    if 'LUFS' in T: g = 10 ** ((float(T['LUFS']) - lufs(x, sr)) / 20)
    else: g = 10 ** ((float(T.get('PEAK', -3)) - 20 * np.log10(np.abs(x).max())) / 20)
    tp = tpeak(x * g)
    if tp > -1: g *= 10 ** ((-1 - tp) / 20)
    y = np.clip(x * g, -1, 1); w = wave.open(os.path.join(out, name + '.wav'), 'w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()
    lines.append('%-34s %6.1f s  loudness %6.1f LUFS  true peak %5.1f dBFS  RMS %6.1f dBFS  gain %+6.1f dB  (5 ms fades)' % (name + '.wav', len(y) / sr, lufs(y, sr), tpeak(y), 20 * np.log10(np.sqrt(np.mean(y * y)) + 1e-30), 20 * np.log10(g)))
open(os.path.join(out, 'levels.txt'), 'a').write('\n'.join(lines) + '\n'); print('\n'.join(lines))
