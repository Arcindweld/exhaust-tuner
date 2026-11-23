"""Shared helpers for the RS 660 idle-throb analysis (numpy/scipy only).

Reads the owner's recording, tracks engine speed from the order lines and gives a crank-angle clock.
Conventions: 'order' = multiple of crank rotation rate (rev/s); the 4-stroke cycle rate is order 0.5;
half the cycle rate is order 0.25.
"""
import os
import numpy as np
import scipy.io.wavfile as wavfile
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
WAV = os.path.join(HERE, '..', 'recordings', 'idle_to_5500.wav')


def load(path=WAV):
    import warnings
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        sr, x = wavfile.read(path)
    x = x.astype(np.float64)
    if x.ndim > 1:
        x = x.mean(axis=1)
    x /= np.max(np.abs(x))
    return sr, x


def coarse_track(x, sr, win=0.5, hop=0.05, rpm_lo=900, rpm_hi=7000, orders=None):
    """Harmonic-comb speed estimate per frame. Returns times (s), rpm."""
    if orders is None:
        orders = np.arange(0.5, 12.01, 0.5)
    n = int(win * sr)
    nfft = 1 << int(np.ceil(np.log2(n * 8)))
    h = int(hop * sr)
    w = np.hanning(n)
    fr = np.fft.rfftfreq(nfft, 1 / sr)
    cand = np.arange(rpm_lo, rpm_hi, 2.0)
    ts, rp = [], []
    prev = None
    for s in range(0, len(x) - n, h):
        S = np.abs(np.fft.rfft(x[s:s + n] * w, nfft))
        L = np.log(S + 1e-9 * S.max())
        f = cand[:, None] / 60.0 * orders[None, :]
        idx = np.clip(np.round(f / fr[1]).astype(int), 0, len(fr) - 1)
        score = L[idx].mean(axis=1)
        if prev is not None:  # continuity prior: penalise jumps > 15 %
            score = score - 3.0 * (np.abs(np.log(cand / prev)) > 0.15)
        r = cand[np.argmax(score)]
        prev = r
        ts.append((s + n / 2) / sr)
        rp.append(r)
    return np.array(ts), np.array(rp)


def refine_track(x, sr, t_c, rpm_c, order, bw_frac=0.25):
    """Fine speed from the instantaneous phase of one order line.

    Heterodynes the signal with the coarse track's phase for `order`, low-passes, and adds the residual phase.
    Returns per-sample crank angle (rev) and rpm at sample rate.
    """
    t = np.arange(len(x)) / sr
    rpm0 = np.interp(t, t_c, rpm_c)
    ph0 = 2 * np.pi * np.cumsum(rpm0 / 60.0 * order) / sr
    z = x * np.exp(-1j * ph0)
    fc = bw_frac * np.median(rpm_c) / 60.0  # low-pass at a quarter of crank rate
    b, a = signal.butter(4, fc / (sr / 2))
    zl = signal.filtfilt(b, a, z)
    dph = np.unwrap(np.angle(zl))
    ph = ph0 + dph
    crank_rev = ph / (2 * np.pi * order)
    # smooth derivative for rpm
    rpm = np.gradient(crank_rev) * sr * 60.0
    rpm = signal.filtfilt(b, a, rpm)
    return crank_rev, rpm, np.abs(zl)


def envelope(x, sr, band=None, smooth_ms=4.0):
    """Full-wave rectified, moving-average envelope (the reviewer's measure in round four A.8)."""
    y = x
    if band is not None:
        lo, hi = band
        sos = signal.butter(4, [lo / (sr / 2), min(hi / (sr / 2), 0.99)], btype='band', output='sos')
        y = signal.sosfiltfilt(sos, x)
    e = np.abs(y)
    n = max(1, int(smooth_ms * 1e-3 * sr))
    e = np.convolve(e, np.ones(n) / n, mode='same')
    return e


def crank_clock(seg, sr, bw_frac=0.25, seed=(50, 80, 2.5), ref_orders=(2.5, 4.0)):
    """Crank angle (rev) and rpm per sample from orders 2.5 and 4 (seed: the 50-80 Hz peak taken as order 2.5)."""
    # coarse from order-2.5 peak (as a1), refine with orders 2.5 and 4, average crank angle
    n = int(0.5 * sr); nf = 1 << 17; f = np.fft.rfftfreq(nf, 1 / sr); m = (f > seed[0]) & (f < seed[1])
    tc, rc = [], []
    for s in range(0, len(seg) - n, int(0.1 * sr)):
        S = np.abs(np.fft.rfft(seg[s:s + n] * np.hanning(n), nf))[m]
        tc.append((s + n / 2) / sr); rc.append(f[m][np.argmax(S)] / seed[2] * 60)
    rc = signal.medfilt(np.array(rc), 5)
    c25, r25, _ = refine_track(seg, sr, np.array(tc), rc, ref_orders[0], bw_frac)
    c4, r4, _ = refine_track(seg, sr, np.array(tc), rc, ref_orders[1], bw_frac)
    c = 0.5 * ((c25 - c25[0]) + (c4 - c4[0]))
    return c, 0.5 * (r25 + r4)




_SR, _X = None, None


def _bandpassed():
    global _SR, _X
    if _X is None:
        sr, x = load()
        sos = signal.butter(4, [30 / (sr / 2), 1000 / (sr / 2)], btype='band', output='sos')
        _SR, _X = sr / 4, signal.sosfiltfilt(sos, x)[::4]
    return _X, _SR


def track_cycles(a, b, T0, adapt=True):
    """Cycle starts (s), durations (s), match quality by waveform matching (30-1000 Hz), see a7."""
    y, fs = _bandpassed()
    i = int(a * fs); n = int(T0 * fs); ts = [i]; taus = []; cc_q = []
    while ts[-1] + 2.3 * n < b * fs:
        i = ts[-1]
        ref = y[i:i + n]
        lo, hi = int(0.85 * n), int(1.15 * n)
        c = np.array([np.dot(ref, y[i + L:i + L + n]) / np.sqrt(np.dot(y[i + L:i + L + n], y[i + L:i + L + n]) * np.dot(ref, ref))
                      for L in range(lo, hi)])
        j = np.argmax(c)
        d = 0.0
        if 0 < j < len(c) - 1:
            d = 0.5 * (c[j - 1] - c[j + 1]) / (c[j - 1] - 2 * c[j] + c[j + 1])
        tau = (lo + j + d) / fs
        taus.append(tau); cc_q.append(c[j])
        ts.append(i + lo + j)
        if adapt:
            n = int(np.mean(taus[-5:]) * fs)
    return np.array(ts[:-1]) / fs, np.array(taus), np.array(cc_q)


def acf_detrended(v, L=4):
    v = v - np.convolve(v, np.ones(9) / 9, mode='same'); v = v[4:-4]
    return [round(float(np.corrcoef(v[:-l], v[l:])[0, 1]), 3) for l in range(1, L + 1)], v


