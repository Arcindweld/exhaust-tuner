# pairs16.py (round sixteen, item 1-0): the listening files for the owner from hear16.js renders. Each file is matched to -20 dBFS RMS
# (NORM=peak: its peak at -3 dBFS instead)
# (mono 16-bit), and levels.txt gives each one's RMS and peak, the idle's band-envelope figures (env16's: 95th over 5th percentile and
# peak over mean of the 4 ms envelope at 300-1000 and 1000-2300 Hz; the correlation at one cycle's lag) and the share of the
# 400-1600 Hz band in the total, dB.
#   python3 tools/sound/r16/pairs16.py OUTDIR "<title line>" NAME=render.wav[:t0,t1[:rpm]] ...
import sys, os, wave, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
def load(p):
    w = wave.open(p); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(float) / 32767; return sr, x
from scipy.signal import butter, sosfiltfilt, hilbert
def envfig(x, sr, lo, hi):
    y = sosfiltfilt(butter(4, [lo, hi], btype='band', fs=sr, output='sos'), x); e = np.abs(hilbert(y)); k = max(1, int(0.004 * sr)); e = np.convolve(e, np.ones(k) / k, mode='same')[int(0.05 * sr):-int(0.05 * sr)]
    return 20 * np.log10(np.percentile(e, 95) / max(np.percentile(e, 5), 1e-12)), e.max() / e.mean()
def acf(x, sr, lo, hi, lag):
    y = sosfiltfilt(butter(4, [lo, hi], btype='band', fs=sr, output='sos'), x); L = int(round(lag * sr)); a, b = y[:-L], y[L:]; return float(np.sum(a * b) / np.sqrt(np.sum(a * a) * np.sum(b * b)))
def share(x, sr, lo, hi):
    X = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2; f = np.fft.rfftfreq(len(x), 1 / sr); return 10 * np.log10(X[(f >= lo) & (f < hi)].sum() / X[(f >= 20) & (f < 20000)].sum())
out, title = sys.argv[1], sys.argv[2]; lines = [title, '']
for a in sys.argv[3:]:
    name, rest = a.split('=', 1); parts = rest.split(':'); p = parts[0]; sr, x = load(p)
    if len(parts) > 1: t0, t1 = map(float, parts[1].split(',')); x = x[int(t0 * sr):int(t1 * sr)]
    rpm = float(parts[2]) if len(parts) > 2 else 800.0
    if os.environ.get('NORM') == 'peak': y = x * 10 ** (-3 / 20) / np.abs(x).max()   # peak at -3 dBFS (RMS given in the line)
    else:
        g = 10 ** ((-20 - 20 * np.log10(np.sqrt(np.mean(x ** 2)))) / 20); y = x * g; pk = np.abs(y).max()
        if pk > 0.98: y *= 0.98 / pk
    w = wave.open(os.path.join(out, name), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
    e1, e2 = envfig(y, sr, 300, 1000), envfig(y, sr, 1000, 2300)
    lines.append('%-44s %4.1f s  RMS %5.1f dBFS  peak %5.1f dBFS | envelope 300-1000 Hz %4.1f dB / %3.1f, 1000-2300 Hz %4.1f dB / %3.1f | cycle-lag corr 300-3000 Hz %5.2f | 400-1600 Hz share %5.1f dB'
                 % (name, len(y) / sr, 20 * np.log10(np.sqrt(np.mean(y ** 2))), 20 * np.log10(np.abs(y).max()), e1[0], e1[1], e2[0], e2[1], acf(y, sr, 300, 3000, 120 / rpm), share(y, sr, 400, 1600)))
open(os.path.join(out, 'levels.txt'), 'a').write('\n'.join(lines) + '\n\n'); print('\n'.join(lines))
