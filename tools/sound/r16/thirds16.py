# thirds16.py (round sixteen): third-octave levels, 50 Hz to 16 kHz, of a played "Hear my exhaust" WAV (hear16.js) in its three
# parts: the idle (from 0.2 s to the blip's opening), the blip (opening to the fuel cut) and the fuel cut (the track's cut share
# over a half), from the run's own blip track in the JSON beside the WAV. Levels are the page's own buffer (the WAV's samples
# with hear16.js's normalising gain taken back off): dB re full scale of the played buffer, comparable between renders unless
# the page turned a render down (its peaks over 135 dB). Also each band's share of the part's total, the played limit and time.
#   python3 tools/sound/r16/thirds16.py OUT.json LABEL=path/to/render.wav [LABEL=...]
# OUT.json holds numbers only (labels, no paths).
import sys, json, wave, numpy as np
CF = [50 * 2 ** (i / 3) for i in range(28)]   # 50 Hz .. 16 kHz nominal centres (base-2 thirds)
NOM = [50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500, 16000]
def load(p):
    w = wave.open(p); sr = w.getframerate(); n = w.getnframes(); x = np.frombuffer(w.readframes(n), dtype='<i2').astype(float) / 32767; return sr, x
def parts(info, dur):
    b = (info or {}).get('blip') or {}; tr = b.get('track') or []
    t0 = b.get('tOpen', 2.0); cut = [r[0] for r in tr if len(r) > 3 and r[3] > 0.5]
    c0, c1 = (min(cut), max(cut) + 0.05) if cut else (t0 + 0.7, t0 + 1.1)
    return {'idle': (0.2, t0 - 0.02), 'blip': (t0, c0), 'cut': (c0, c1), 'idle_after': (c1 + 0.4, dur - 0.05), 'all': (0.0, dur)}
def thirds(x, sr):
    n = len(x); w = np.hanning(n); X = np.fft.rfft(x * w); P = np.abs(X) ** 2 / (np.sum(w ** 2) * n) * 2; f = np.fft.rfftfreq(n, 1 / sr)
    out = []
    for c in NOM:
        lo, hi = c / 2 ** (1 / 6), c * 2 ** (1 / 6); s = P[(f >= lo) & (f < hi)].sum(); out.append(10 * np.log10(s + 1e-30))
    tot = 10 * np.log10(P[(f >= 20) & (f < 20000)].sum() + 1e-30)
    return out, tot
res = {'bands_Hz': NOM, 'renders': {}}
for a in sys.argv[2:]:
    lab, p = a.split('=', 1); sr, x = load(p); J = json.load(open(p[:-4] + '.json')); g = J.get('gain_dB', 0); x = x / 10 ** (g / 20)
    info = J.get('info') or {}; R = {'dx_mm': round(J.get('dx', 0.02) * 1000, 2), 'secs': round(J.get('secs', 0)), 'fLim_Hz': info.get('fLim'), 'by': info.get('by'), 'band': info.get('band'), 'path': info.get('path'), 'seconds': round(len(x) / sr, 3), 'workers': J.get('workers'), 'parts': {}}
    for k, (t0, t1) in parts(info, len(x) / sr).items():
        if t1 - t0 < 0.1: continue
        seg = x[int(t0 * sr):int(t1 * sr)]; L, tot = thirds(seg, sr)
        R['parts'][k] = {'t': [round(t0, 3), round(t1, 3)], 'total_dB': round(tot, 2), 'third_dB': [round(v, 2) for v in L], 'share_dB': [round(v - tot, 2) for v in L]}
    res['renders'][lab] = R
json.dump(res, open(sys.argv[1], 'w'), indent=1)
for lab, R in res['renders'].items():
    print(lab, 'dx', R['dx_mm'], 'mm, fLim', R['fLim_Hz'], R['by'], ',', R['secs'], 's')
    for k in ('idle', 'blip', 'cut'):
        if k in R['parts']: print('  %-5s' % k, ' '.join('%6.1f' % v for v in R['parts'][k]['third_dB']))
print('  bands', ' '.join('%6d' % v for v in NOM))
