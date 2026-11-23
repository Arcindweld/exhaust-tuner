#!/usr/bin/env python3
"""floor.py - the broadband floor between the orders above 1 kHz (round 5, item 3), the same way on a recording and on
the page's output. Welch spectrum (0.5 s Hann, half overlap) of the segment; in each band 1-2, 2-4, 4-8 kHz: the median
over the half orders in the band of the peak level at the order (+-1 bin) and of the minimum in the middle half of the way
to the next half order; reported as the floor re the segment's total power (dB per Hz, i.e. density re total) and the
order-to-floor difference (dB).   python3 floor.py FILE.wav --t0 S --t1 S --rpm R [--json]"""
import sys, json, argparse, numpy as np
def load(p, t0, t1):
    from scipy.io import wavfile
    sr, x = wavfile.read(p); x = x.astype(float)
    if x.ndim > 1: x = x.mean(1)
    a, b = int((t0 or 0) * sr), int(t1 * sr) if t1 else len(x); return x[a:b], sr
def welch(x, sr, T=0.5):
    n = int(T * sr); w = np.hanning(n); P = None; m = 0
    for s in range(0, len(x) - n, n // 2):
        f = np.fft.rfft(x[s:s + n] * w); q = np.abs(f) ** 2; P = q if P is None else P + q; m += 1
    return np.fft.rfftfreq(n, 1 / sr), P / m
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('f'); ap.add_argument('--t0', type=float); ap.add_argument('--t1', type=float); ap.add_argument('--rpm', type=float, required=True); ap.add_argument('--label', default='')
    a = ap.parse_args(); x, sr = load(a.f, a.t0, a.t1); f, P = welch(x, sr); df = f[1]; tot = P.sum(); h = a.rpm / 120
    out = {'file': a.label or a.f.split('/')[-1], 'rpm': a.rpm}
    for lo, hi in [(1000, 2000), (2000, 4000), (4000, 8000)]:
        pk, fl = [], []
        k = int(np.ceil(lo / h))
        while k * h < hi:
            i = int(round(k * h / df)); j0, j1 = int(round((k + 0.25) * h / df)), int(round((k + 0.75) * h / df))
            if j1 > j0 and i + 1 < len(P): pk.append(P[i - 1:i + 2].max()); fl.append(P[j0:j1 + 1].min())
            k += 1
        if pk:
            fpk, ffl = np.median(pk), np.median(fl)
            out[f'{lo}-{hi}'] = {'floor_re_total_dB': round(10 * np.log10(ffl / tot), 1), 'order_minus_floor_dB': round(10 * np.log10(fpk / ffl), 1), 'band_re_total_dB': round(10 * np.log10(P[(f >= lo) & (f < hi)].sum() / tot), 1)}
    print(json.dumps(out))
main()
