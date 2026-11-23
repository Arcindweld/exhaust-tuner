"""Step 1: engine speed over the idle stretches from the order lines.

Method: the strongest idle line (50-80 Hz) is identified as order 2.5 by its ratios to the next two lines
(1.60 = 4/2.5 and 2.19 = 5.5/2.5, see line_ratios in the output), and its peak per 0.25 s frame gives a coarse speed.
That coarse track is refined by the instantaneous phase of orders 2.5, 4 and 5.5 separately (heterodyne + low-pass).
Agreement between the three independent lines is the check that the track is right.
Outputs: speed_track.csv (20 Hz), speed_summary.json.
"""
import json, os
import numpy as np
from scipy import signal
from throb_common import load, refine_track, HERE

sr, x = load()
T = len(x) / sr


def peak_track(x, lo, hi, win=0.5, hop=0.1):
    n = int(win * sr); nf = 1 << 17
    f = np.fft.rfftfreq(nf, 1 / sr); m = (f > lo) & (f < hi)
    ts, fs = [], []
    for s in range(0, len(x) - n, int(hop * sr)):
        S = np.abs(np.fft.rfft(x[s:s + n] * np.hanning(n), nf))[m]
        i = np.argmax(S)
        # parabolic interpolation
        if 0 < i < len(S) - 1:
            a, b, c = np.log(S[i - 1:i + 2]); d = 0.5 * (a - c) / (a - 2 * b + c)
        else:
            d = 0
        fs.append(f[m][i] + d * (f[1] - f[0])); ts.append((s + n / 2) / sr)
    return np.array(ts), np.array(fs)


# idle stretches only (the rev and the hold need a different seed band)
out = {}
rows_all = []
for name, (a, b) in {'idle_A_0p3_12p0': (0.3, 12.0), 'idle_after_27p8_31p2': (27.8, 31.2)}.items():
    seg = x[int(a * sr):int(b * sr)]
    tc, fc = peak_track(seg, 50, 80)
    rc = signal.medfilt(fc / 2.5 * 60, 5)
    tr = {}
    for o in (2.5, 4.0, 5.5):
        _, r, amp = refine_track(seg, sr, tc, rc, o)
        tr[o] = r
    t = np.arange(len(seg)) / sr
    tt = np.arange(0.3, (b - a) - 0.3, 0.05)
    R = {o: np.interp(tt, t, tr[o]) for o in tr}
    for i, ti in enumerate(tt):
        rows_all.append([a + ti, np.interp(ti, tc, rc), R[2.5][i], R[4.0][i], R[5.5][i]])
    d = {}
    for o in R:
        d[f'order_{o}'] = {'mean_rpm': float(R[o].mean()), 'std_pct': float(100 * R[o].std() / R[o].mean()),
                           'min': float(R[o].min()), 'max': float(R[o].max())}
    d['corr_2p5_vs_4'] = float(np.corrcoef(R[2.5], R[4.0])[0, 1])
    d['corr_2p5_vs_5p5'] = float(np.corrcoef(R[2.5], R[5.5])[0, 1])
    d['mean_abs_diff_2p5_vs_4_rpm'] = float(np.mean(np.abs(R[2.5] - R[4.0])))
    rm = (R[2.5] + R[4.0]) / 2
    d['cycle_rate_hz_mean'] = float(rm.mean() / 120)
    d['half_cycle_rate_hz_mean'] = float(rm.mean() / 240)
    d['half_cycle_rate_hz_range_5_95pct'] = [float(np.percentile(rm, 5) / 240), float(np.percentile(rm, 95) / 240)]
    # speed spectrum (hunting)
    f, P = signal.welch(rm - rm.mean(), 20.0, nperseg=min(len(rm), 128))
    d['speed_spectrum_peak_hz'] = float(f[1:][np.argmax(P[1:])])
    out[name] = d

# line ratios per 1 s window in the first idle (identification of the orders)
rat = []
for t0 in np.arange(0.5, 11.5, 1.0):
    seg = x[int(t0 * sr):int((t0 + 1) * sr)]
    n = len(seg); nf = 1 << 19
    S = np.abs(np.fft.rfft(seg * np.hanning(n), nf)); f = np.fft.rfftfreq(nf, 1 / sr)
    pk = []
    for lo, hi in ((50, 75), (85, 115), (125, 160)):
        m = (f > lo) & (f < hi); pk.append(f[m][np.argmax(S[m])])
    rat.append([pk[1] / pk[0], pk[2] / pk[0]])
rat = np.array(rat)
out['line_ratios_1s_windows'] = {'L2_over_L1_mean': float(rat[:, 0].mean()), 'L2_over_L1_sd': float(rat[:, 0].std()),
                                 'L3_over_L1_mean': float(rat[:, 1].mean()), 'L3_over_L1_sd': float(rat[:, 1].std()),
                                 'expected_if_2p5_4_5p5': [1.6, 2.2], 'expected_if_2p5_4_6': [1.6, 2.4]}
np.savetxt(os.path.join(HERE, 'speed_track.csv'), np.array(rows_all), delimiter=',', fmt='%.3f',
           header='t_s,rpm_coarse_from_order2p5_peak,rpm_order2p5_phase,rpm_order4_phase,rpm_order5p5_phase', comments='')
json.dump(out, open(os.path.join(HERE, 'speed_summary.json'), 'w'), indent=1)
print(json.dumps(out, indent=1))
