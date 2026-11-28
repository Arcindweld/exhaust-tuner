# om17.py (round seventeen, item G): the order map of a sound file along a speed trace, the same arithmetic as the page's sndOrderMap
# (computed order tracking: 256 points a crankshaft turn along the trace, windows of 8 turns, Hann, half overlapping, orders 0.5 to 12
# in steps of 0.5, each window at its mean speed, the mean power by 100 RPM band, dB below the loudest cell). Numbers only out.
#   python3 tools/sound/r17/om17.py IN.wav TRACE.json T0 T1 OUT.json
import sys, json, wave, numpy as np
p, trf, t0, t1, out = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
w = wave.open(p); sr = w.getframerate(); ch = w.getnchannels(); x = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(float).reshape(-1, ch).mean(axis=1)
x = x[int(t0 * sr):int(t1 * sr)]; T = np.array(json.load(open(trf))); tt = np.arange(len(x)) / sr + t0; r = np.interp(tt, T[:, 0], T[:, 1])
ang = np.concatenate([[0], np.cumsum(r[:-1] / 60 / sr)]); P = 256; m = int(ang[-1] * P); a = np.arange(m) / P
y = np.interp(a, ang, x); rp = np.interp(a, ang, r); W = 8 * P; nb = 24; hw = np.hanning(W); cells = {}
for s in range(0, m - W, W // 2):
    X = np.fft.rfft(y[s:s + W] * hw); b = int(round(rp[s:s + W].mean() / 100)); pw = np.array([abs(X[o * 4]) ** 2 for o in range(1, nb + 1)])
    c = cells.setdefault(b, [0, np.zeros(nb)]); c[0] += 1; c[1] += pw
top = max((c[1] / c[0]).max() for c in cells.values())
rows = [{'rpm': b * 100, 'db': [round(float(10 * np.log10(v / top + 1e-12)), 1) for v in cells[b][1] / cells[b][0]]} for b in sorted(cells)]
json.dump({'file': p.split('/')[-1], 't0': t0, 't1': t1, 'orders': [o / 2 for o in range(1, nb + 1)], 'rows': rows}, open(out, 'w'))
print(len(rows), 'RPM bands', rows[0]['rpm'], '-', rows[-1]['rpm'])
