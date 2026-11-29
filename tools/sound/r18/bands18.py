# bands18.py (round eighteen, item E): band power (dB of full scale, 1 s Hann windows averaged) and spectral flatness of stretches of WAVs,
# with flat18.py's windows; numbers only.   python3 tools/sound/r18/bands18.py OUT.json FILE.wav:T0:DUR:LABEL [...]
import sys, json, wave, numpy as np
out = []
for spec in sys.argv[2:]:
    f, t0, d, lab = spec.split(':'); w = wave.open(f); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768
    x = x[int(float(t0) * sr):int((float(t0) + float(d)) * sr)]; N = sr; r = {'file': f.split('/')[-1], 'stretch': lab}
    for lo, hi in [(100, 500), (500, 1500), (1500, 3000), (3000, 6000), (6000, 12000)]:
        P, F = [], []
        for k in range(0, len(x) - N + 1, N // 2):
            X = np.abs(np.fft.rfft(x[k:k + N] * np.hanning(N))) ** 2; fr = np.fft.rfftfreq(N, 1 / sr); b = X[(fr >= lo) & (fr < hi)] + 1e-20
            P.append(b.sum()); F.append(np.exp(np.log(b).mean()) / b.mean())
        r['%d-%d' % (lo, hi)] = {'dB': round(10 * np.log10(np.mean(P) / (N * N / 4)), 1), 'flat': round(float(np.mean(F)), 3)}
    out.append(r); print(r['file'][:26].ljust(26), lab.ljust(5), ' | '.join('%s %.1f dB %.3f' % (k, v['dB'], v['flat']) for k, v in r.items() if '-' in k))
json.dump(out, open(sys.argv[1], 'w'), indent=1)
