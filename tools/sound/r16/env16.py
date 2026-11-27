# env16.py (round sixteen, item 1-0): does the idle's band above 300 Hz pulse with the firings or is it a steady hiss?
# For the idle part of a played WAV (hear16.js; 0.2 s to the blip's opening, from its JSON), in bands 300-1000 Hz and 1000-2300 Hz
# (and 30-300 Hz for reference): the band's envelope (zero-phase band-pass, |analytic signal|, 4 ms moving mean), its 95th over 5th
# percentile (dB) and peak over mean; and the band signal's autocorrelation at one engine cycle's lag (120 / idle RPM), for
# 30-300 Hz and 300-3000 Hz. A firing-pulse signal has a large envelope swing and repeats with the cycle; a steady coloured hiss has
# a small swing and does not.
#   python3 tools/sound/r16/env16.py OUT.json LABEL=path.wav [LABEL=...]      (OUT.json: numbers and labels only)
#   a WAV with no JSON beside it: IDLE=t0,t1 and RPM=... from the environment
import sys, os, json, wave, numpy as np
from scipy.signal import butter, sosfiltfilt, hilbert
def load(p):
    w = wave.open(p); sr = w.getframerate(); n = w.getnframes(); ch = w.getnchannels(); x = np.frombuffer(w.readframes(n), dtype='<i2').astype(float) / 32767
    if ch > 1: x = x.reshape(-1, ch).mean(axis=1)
    return sr, x
def band(x, sr, lo, hi): return sosfiltfilt(butter(4, [lo, hi], btype='band', fs=sr, output='sos'), x)
def envfig(x, sr, lo, hi):
    y = band(x, sr, lo, hi); e = np.abs(hilbert(y)); k = max(1, int(0.004 * sr)); e = np.convolve(e, np.ones(k) / k, mode='same')
    e = e[int(0.05 * sr):-int(0.05 * sr)]; p95, p5 = np.percentile(e, 95), np.percentile(e, 5)
    return {'p95_over_p5_dB': round(20 * np.log10(p95 / max(p5, 1e-12)), 2), 'peak_over_mean': round(float(e.max() / e.mean()), 2)}
def acf(x, sr, lo, hi, lag):
    y = band(x, sr, lo, hi); L = int(round(lag * sr)); a, b = y[:-L], y[L:]
    return round(float(np.sum(a * b) / np.sqrt(np.sum(a * a) * np.sum(b * b))), 3) if L < len(y) // 2 else None
out = {'bands': {'env': [[300, 1000], [1000, 2300], [30, 300]], 'acf': [[30, 300], [300, 3000]]}, 'files': {}}
for a in sys.argv[2:]:
    lab, p = a.split('=', 1); sr, x = load(p); jp = p[:-4] + '.json'
    if os.path.exists(jp):
        J = json.load(open(jp)); b = ((J.get('info') or {}).get('blip') or {}); t0, t1 = 0.2, b.get('tOpen', 2.0) - 0.02; rpm = b.get('idle', 800)
    else:
        t0, t1 = map(float, os.environ['IDLE'].split(',')); rpm = float(os.environ['RPM'])
    seg = x[int(t0 * sr):int(t1 * sr)]; lag = 120.0 / rpm
    R = {'t': [t0, t1], 'idle_rpm': rpm, 'cycle_s': round(lag, 4)}
    for lo, hi in out['bands']['env']: R['env_%d_%d' % (lo, hi)] = envfig(seg, sr, lo, hi)
    for lo, hi in out['bands']['acf']: R['acf_cycle_%d_%d' % (lo, hi)] = acf(seg, sr, lo, hi, lag)
    out['files'][lab] = R
    print('%-22s env 300-1k %5.1f dB /%5.1f  1k-2.3k %5.1f dB /%5.1f  | acf@cycle 30-300 %6.3f  300-3k %6.3f' % (lab, R['env_300_1000']['p95_over_p5_dB'], R['env_300_1000']['peak_over_mean'], R['env_1000_2300']['p95_over_p5_dB'], R['env_1000_2300']['peak_over_mean'], R['acf_cycle_30_300'] or 0, R['acf_cycle_300_3000'] or 0))
json.dump(out, open(sys.argv[1], 'w'), indent=1)
