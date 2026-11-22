#!/usr/bin/env python3
"""levels.py - octave bands (the reviewer's: 20-60, 60-125, 125-250, 250-500, 500-1k, 1-2k, 2-4k, 4-8k, 8k+ Hz, dB re the
total above 20 Hz) and the energy above 3 kHz (dB re the same total) of each WAV, as a text table.
    python3 tools/sound/levels.py OUT.txt a.wav b.wav ...
"""
import sys, os
import numpy as np
from scipy.io import wavfile
from scipy.signal import welch

EDGES = [20, 60, 125, 250, 500, 1000, 2000, 4000, 8000, 24000]


def levels(path):
    sr, x = wavfile.read(path)
    x = x.astype(np.float64)
    if x.ndim > 1:
        x = x.mean(1)
    f, P = welch(x, sr, nperseg=1 << 15)
    m = f >= 20
    tot = P[m].sum()
    b = [10 * np.log10(P[(f >= a) & (f < c)].sum() / tot + 1e-30) for a, c in zip(EDGES[:-1], EDGES[1:])]
    hf = 10 * np.log10(P[f >= 3000].sum() / tot + 1e-30)
    return b, hf, len(x) / sr


def main(a):
    out, files = a[0], a[1:]
    rows = ['file'.ljust(34) + ' dur s ' + ' '.join(('%d-%s' % (lo, hi if hi < 24000 else '')).rjust(9) for lo, hi in zip(EDGES[:-1], EDGES[1:])) + '  >3 kHz']
    for p in files:
        b, hf, d = levels(p)
        rows.append(os.path.basename(p).ljust(34) + ('%6.1f ' % d) + ' '.join('%9.1f' % v for v in b) + '  %6.1f' % hf)
    txt = 'Octave bands, dB re the total above 20 Hz (Welch, 32768-point Hann); energy above 3 kHz dB re the same total.\n' + '\n'.join(rows) + '\n'
    open(out, 'w').write(txt)
    print(txt)


if __name__ == '__main__':
    main(sys.argv[1:])
