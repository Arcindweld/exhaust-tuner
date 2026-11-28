# lm17.py (round seventeen, items B and E): the four listening measures of an idle stretch of a sound file, the coordinator's
# measures from the owner's reference files (numbers only, any WAV in, no samples out):
#   fall:  after each firing, the time each band's envelope (Hilbert magnitude, 1 ms mean) takes to fall 20 dB below its peak
#          within the firing (ms, median over firings); bands 100-400, 400-1000, 1000-2500, 2500-6000, 6000-12000 Hz;
#   floor: each band's envelope between firings (median of the middle third of each gap) against the firing's peak, dB;
#   corr:  the same cylinder's firings one cycle apart, correlation of the band-passed waveform over a window from 2 ms before the
#          firing to 60 % of the gap after it, the largest over shifts of up to 0.5 ms (the firing's time is read from an 8 ms
#          envelope, so the windows are aligned to within that); bands 100-1000, 1000-4000, 4000-12000 Hz; median over firings;
#   click: the spectrum of those windows (power summed over all firings) by octave, dB against the 125-250 Hz octave.
# Firings: peaks of the 30-400 Hz envelope (8 ms mean) at least MIND s apart above FRAC of the stretch's largest; CYL cylinders
# (CYL firings a cycle).   python3 tools/sound/r17/lm17.py IN.wav T0 T1 CYL OUT.json [MIND=0.025] [FRAC=0.35] [LABEL=...]
import sys, json, wave, numpy as np
from scipy.signal import butter, sosfiltfilt, hilbert, find_peaks
p, t0, t1, cyl, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
kw = dict(a.split('=', 1) for a in sys.argv[6:]); MIND = float(kw.get('MIND', 0.025)); FRAC = float(kw.get('FRAC', 0.35))
w = wave.open(p); sr = w.getframerate(); ch = w.getnchannels(); x = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(float).reshape(-1, ch).mean(axis=1)[int(t0 * sr):int(t1 * sr)]
bp = lambda y, lo, hi: sosfiltfilt(butter(4, [lo, min(hi, 0.45 * sr)], btype='band', fs=sr, output='sos'), y)
env = lambda y, s: np.convolve(np.abs(hilbert(y)), np.ones(max(1, int(s * sr))) / max(1, int(s * sr)), 'same')
e = env(bp(x, 30, 400), 0.008); pk, _ = find_peaks(e, distance=int(MIND * sr), height=FRAC * e.max()); pk = pk[(pk > int(0.05 * sr)) & (pk < len(x) - int(0.2 * sr))]
gaps = np.diff(pk); res = {'file': p.split('/')[-1], 'label': kw.get('LABEL', ''), 't0': t0, 't1': t1, 'firings': int(len(pk)), 'mean_gap_ms': round(float(gaps.mean() / sr * 1000), 1) if len(gaps) else None}
B1 = [(100, 400), (400, 1000), (1000, 2500), (2500, 6000), (6000, 12000)]; fall = {}; floor = {}
for lo, hi in B1:
    en = env(bp(x, lo, hi), 0.001); F = []; L = []
    for i in range(len(pk) - 1):
        a, b = pk[i], pk[i + 1]; seg = en[max(0, a - int(0.005 * sr)):b]; k = int(np.argmax(seg)); pv = seg[k]; after = np.where(seg[k:] < pv * 0.1)[0]
        if len(after): F.append(after[0] / sr * 1000)
        g = b - a; mid = en[a + g // 3:a + 2 * g // 3]; L.append(20 * np.log10(np.median(mid) / pv + 1e-12))
    fall['%d-%d' % (lo, hi)] = round(float(np.median(F)), 1) if F else None; floor['%d-%d' % (lo, hi)] = round(float(np.median(L)), 1) if L else None
res['fall_20dB_ms'] = fall; res['between_firings_dB'] = floor
B2 = [(100, 1000), (1000, 4000), (4000, 12000)]; corr = {}
for lo, hi in B2:
    y = bp(x, lo, hi); C = []
    for i in range(cyl, len(pk)):
        a, b = pk[i - cyl], pk[i]; g = int(np.median(gaps)) if len(gaps) else int(0.05 * sr); s0 = int(0.002 * sr); L_ = s0 + int(0.6 * g)
        if b - s0 < 0 or a - s0 < 0 or b + L_ - s0 > len(y): continue
        u = y[a - s0:a - s0 + L_]; M = int(0.0005 * sr); best = -1
        for d in range(-M, M + 1):
            if b - s0 + d < 0 or b - s0 + d + L_ > len(y): continue
            v = y[b - s0 + d:b - s0 + d + L_]; best = max(best, float(np.dot(u, v) / np.sqrt(np.dot(u, u) * np.dot(v, v) + 1e-30)))
        C.append(best)
    corr['%d-%d' % (lo, hi)] = round(float(np.median(C)), 2) if C else None
res['same_cylinder_correlation'] = corr
g = int(np.median(gaps)) if len(gaps) else int(0.05 * sr); s0 = int(0.002 * sr); L_ = s0 + int(0.6 * g); nf = 1 << int(np.ceil(np.log2(L_))); P = np.zeros(nf // 2 + 1)
for a in pk:
    if a - s0 >= 0 and a - s0 + L_ <= len(x): P += np.abs(np.fft.rfft(x[a - s0:a - s0 + L_] * np.hanning(L_), nf)) ** 2
f = np.fft.rfftfreq(nf, 1 / sr); oc = lambda lo: P[(f >= lo) & (f < 2 * lo)].sum()
ref = oc(125); res['click_octaves_dB_re_125_250'] = {str(lo): round(float(10 * np.log10(oc(lo) / ref + 1e-30)), 1) for lo in (250, 500, 1000, 2000, 4000, 8000) if 2 * lo < sr / 2}
json.dump(res, open(out, 'w'), indent=1); print(json.dumps(res))
