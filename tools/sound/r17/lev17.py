# lev17.py (round seventeen): two renders saved by hear16.js (WAV normalised to a 0.89 peak plus its JSON with gain_dB), compared as
# played: each file's level with the normalising gain taken back out (dB re the page's full scale) and its third-octave levels
# 25 Hz - 20 kHz; the largest third-octave difference where the band holds energy (within 60 dB of the loudest band). Numbers only.
#   python3 tools/sound/r17/lev17.py OUT.json A=before.wav B=after.wav [T0 T1: seconds of the file to use]
import sys, json, wave, numpy as np
def load(p):
    w = wave.open(p); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(float) / 32767
    g = json.load(open(p[:-4] + '.json'))['gain_dB']; return sr, x * 10 ** (-g / 20)
def thirds(x, sr):
    X = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2; f = np.fft.rfftfreq(len(x), 1 / sr); out = {}
    for k in range(-16, 14):
        fc = 1000 * 2 ** (k / 3); m = (f >= fc * 2 ** (-1 / 6)) & (f < fc * 2 ** (1 / 6))
        if fc < sr / 2 and m.any(): out[round(fc, 1)] = 10 * np.log10(X[m].sum() + 1e-30)
    return out
out, args = sys.argv[1], dict(a.split('=', 1) for a in sys.argv[2:] if '=' in a); t = [float(a) for a in sys.argv[2:] if '=' not in a]
R = {}
for k in ('A', 'B'):
    sr, x = load(args[k])
    if t: x = x[int(t[0] * sr):int(t[1] * sr)]
    R[k] = {'rms_dB': 10 * np.log10(np.mean(x * x)), 'peak_dB': 20 * np.log10(np.abs(x).max()), 'thirds': thirds(x, sr), 'seconds': len(x) / sr}
top = max(R['A']['thirds'].values()); diff = {f: round(R['B']['thirds'][f] - R['A']['thirds'][f], 2) for f in R['A']['thirds'] if R['A']['thirds'][f] > top - 60 and f in R['B']['thirds']}
res = {'A': args['A'].split('/')[-1], 'B': args['B'].split('/')[-1], 'rms_dB': [round(R[k]['rms_dB'], 3) for k in 'AB'], 'rms_diff_dB': round(R['B']['rms_dB'] - R['A']['rms_dB'], 3),
       'third_octave_diff_dB': diff, 'largest_third_diff_dB': max(diff.values(), key=abs)}
json.dump(res, open(out, 'w'), indent=1); print(json.dumps({k: res[k] for k in ('rms_dB', 'rms_diff_dB', 'largest_third_diff_dB')}))
