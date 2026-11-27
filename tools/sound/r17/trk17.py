# trk17.py (round seventeen, item E): an engine's speed against time from a sound file, for running our model on the same trace.
# Firing events are the sharp rises of the BAND (default 1-6 kHz) envelope (Hilbert magnitude smoothed over 0.7 ms; peaks at least
# MIND s apart whose prominence passes FRAC of the envelope's largest value within 0.15 s); the speed at each event from the time over
# the last CYL events (one cycle of a CYL-cylinder four-stroke: RPM = 120 / that time, so an uneven V-twin's 315 / 405 gaps count as
# one cycle together), then a 7-event median and a 0.1 s grid. Output JSON: [[t s, rpm], ...]. Numbers only.
# LOW=file.json: a trace made from the low band (BAND=30,400 SMOOTH=0.008 MIND=0.025), taken wherever it reads under LOWMAX RPM (its
# well-separated idle pulses) where both read under it, this one elsewhere; then a 0.5 s running median.
#   python3 tools/sound/r17/trk17.py IN.wav OUT.json CYL [BAND=1000,6000] [SMOOTH=0.0007] [MIND=0.004] [FRAC=0.3] [RMIN=500] [RMAX=9500] [LOW=..] [LOWMAX=1400]
import sys, json, wave, numpy as np
from scipy.signal import butter, sosfiltfilt, hilbert, find_peaks
from scipy.ndimage import maximum_filter1d
p, out, cyl = sys.argv[1], sys.argv[2], int(sys.argv[3]); kw = dict(a.split('=') for a in sys.argv[4:])
lo, hi = [float(v) for v in kw.get('BAND', '1000,6000').split(',')]; MIND = float(kw.get('MIND', 0.004)); FRAC = float(kw.get('FRAC', 0.3)); RMIN = float(kw.get('RMIN', 500)); RMAX = float(kw.get('RMAX', 9500))
w = wave.open(p); sr = w.getframerate(); ch = w.getnchannels(); x = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(float).reshape(-1, ch).mean(axis=1)
e = np.abs(hilbert(sosfiltfilt(butter(4, [lo, hi], btype='band', fs=sr, output='sos'), x))); k = max(1, int(float(kw.get('SMOOTH', 0.0007)) * sr)); e = np.convolve(e, np.ones(k) / k, 'same')
loc = maximum_filter1d(e, int(0.3 * sr)); pk, pr = find_peaks(e, distance=int(MIND * sr), prominence=0); pk = pk[pr['prominences'] > FRAC * loc[pk]]
t = pk / sr; res = []
for i in range(cyl, len(t)):
    T = t[i] - t[i - cyl]; r = 120 / T
    if RMIN <= r <= RMAX: res.append([t[i], r])
r = np.array([z[1] for z in res]); med = np.array([np.median(r[max(0, j - 3):j + 4]) for j in range(len(r))]); tt = np.array([z[0] for z in res])
grid = np.arange(np.ceil(tt[0] * 10) / 10, tt[-1], 0.1); g = np.interp(grid, tt, med)
if 'LOW' in kw:
    Lw = np.array(json.load(open(kw['LOW']))); gl = np.interp(grid, Lw[:, 0], Lw[:, 1]); g = np.where((gl < float(kw.get('LOWMAX', 1400))) & (g < float(kw.get('LOWMAX', 1400))), gl, g)
g = np.array([np.median(g[max(0, k - 2):k + 3]) for k in range(len(g))])
json.dump([[round(float(a), 2), round(float(b), 1)] for a, b in zip(grid, g)], open(out, 'w'))
print(len(pk), 'events;', len(grid), 'points; RPM', ' '.join('%.0f:%.0f' % (a, b) for a, b in list(zip(grid, g))[::10]))
