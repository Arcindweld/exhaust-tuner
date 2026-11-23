"""b2: Outback (2.5 L flat four) warm idle: the same cycle-to-cycle measures as the RS 660 throb analysis, and the
frequency of its slow speed hunting, for comparison with control-loop frequencies.

Recordings: validation/outback-2004/recordings/startup_idle.wav (warm idle 12-38 s, 680-770 rpm) and
idle_to_2000.wav (0.5-5.5 s, about 700 rpm). Cycles (720 deg) by waveform matching (30-1000 Hz, the RS 660 a7
method, own copy here because throb_common's tracker is bound to the RS 660 file). Per cycle: duration, mean-square
energy (broadband and 30-200 Hz). Autocorrelations after a 9-cycle moving-mean detrend; signed alternation
correlation as RS 660 a8. Hunting: per-cycle rpm resampled at 10 Hz, Welch spectrum (no detrend beyond the mean),
strongest peak 0.05-3 Hz; also the cycle-rate sd.
Output: outback_alternation.json
"""
import json, os, sys
import numpy as np
from scipy import signal
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'rs660-2026', 'analysis'))
from throb_common import load, acf_detrended  # noqa: E402
REC = os.path.join(HERE, '..', '..', 'outback-2004', 'recordings')


def track(y, fs, a, b, T0):
    i = int(a * fs); n = int(T0 * fs); ts = [i]; taus = []; q = []
    while ts[-1] + 2.3 * n < b * fs:
        i = ts[-1]; ref = y[i:i + n]; lo, hi = int(0.85 * n), int(1.15 * n)
        c = np.array([np.dot(ref, y[i + L:i + L + n]) / np.sqrt(np.dot(y[i + L:i + L + n], y[i + L:i + L + n]) * np.dot(ref, ref))
                      for L in range(lo, hi)])
        j = int(np.argmax(c)); d = 0.0
        if 0 < j < len(c) - 1:
            d = 0.5 * (c[j - 1] - c[j + 1]) / (c[j - 1] - 2 * c[j] + c[j + 1])
        taus.append((lo + j + d) / fs); q.append(c[j]); ts.append(i + lo + j)
        n = int(np.mean(taus[-5:]) * fs)
    return np.array(ts[:-1]) / fs, np.array(taus), np.array(q)


out = {}
for f, a, b, rpm0 in [('startup_idle', 12.0, 38.0, 735), ('idle_to_2000', 0.5, 5.5, 705)]:
    sr, x = load(os.path.join(REC, f + '.wav'))
    sos = signal.butter(4, [30 / (sr / 2), 1000 / (sr / 2)], btype='band', output='sos')
    y = signal.sosfiltfilt(sos, x)[::4]; fs = sr / 4
    t, tau, q = track(y, fs, a, b, 120.0 / rpm0)
    d = {'file': f, 't_s': [a, b], 'cycles': int(len(tau)), 'rpm_mean': round(float(120 / tau.mean()), 1),
         'match_quality_median': round(float(np.median(q)), 3)}
    sos2 = signal.butter(4, [30 / (sr / 2), 200 / (sr / 2)], btype='band', output='sos'); xl = signal.sosfiltfilt(sos2, x)
    for k, v in (('broad', x), ('b30_200', xl)):
        cs = np.concatenate([[0], np.cumsum(v ** 2)]); i0 = (t * sr).astype(int); i1 = ((t + tau) * sr).astype(int)
        E = (cs[i1] - cs[i0]) / (i1 - i0)
        ac, dv = acf_detrended(E); d[f'energy_{k}_acf_lag1to4'] = ac
        if k == 'broad': dvb, Eb = dv, E
    ac, dvt = acf_detrended(tau); d['duration_acf_lag1to4'] = ac
    d['corr_energy_vs_duration_same_cycle'] = round(float(np.corrcoef(dvb, dvt)[0, 1]), 3)
    sgn = (-1) ** np.arange(len(dvb)); k5 = np.ones(5) / 5
    aE = np.convolve(sgn * dvb, k5, 'valid'); aT = np.convolve(sgn * dvt, k5, 'valid')
    d['corr_signed_alternation_energy_vs_duration'] = round(float(np.corrcoef(aE, aT)[0, 1]), 3)
    d['duration_sd_fast_pct'] = round(float(100 * dvt.std() / tau.mean()), 2)
    d['energy_sd_fast_pct'] = round(float(100 * (dvb / np.convolve(Eb, np.ones(9) / 9, 'same')[4:-4]).std()), 2)
    rpm = 120 / tau; tc = t + tau / 2
    d['rpm_sd_pct_cycle_rate'] = round(float(100 * rpm.std() / rpm.mean()), 2)
    if b - a > 15:
        tu = np.arange(tc[0], tc[-1], 0.1); ru = np.interp(tu, tc, rpm); ru -= ru.mean()
        fr, P = signal.welch(ru, fs=10.0, nperseg=min(len(ru), 128), detrend='linear')
        m = (fr >= 0.05) & (fr <= 3.0); top = np.argsort(P[m])[::-1][:3]
        d['hunting_spectrum_top3_Hz'] = [round(float(fr[m][i]), 3) for i in top]
        d['hunting_spectrum_resolution_Hz'] = round(float(fr[1]), 3)
        d['hunting_rpm_sd_after_linear_detrend'] = round(float(signal.detrend(ru).std()), 1)
        # zero crossings of the 0.05-1.5 Hz band-passed rpm: mean period
        sb = signal.butter(2, [0.05 / 5, 1.5 / 5], btype='band', output='sos'); rb = signal.sosfiltfilt(sb, ru)
        zc = np.where(np.diff(np.sign(rb)) > 0)[0]
        d['hunting_mean_period_s_upcrossings'] = round(float(np.mean(np.diff(tu[zc]))), 2) if len(zc) > 2 else None
        d['cycles_per_hunting_period'] = round(float(d['hunting_mean_period_s_upcrossings'] / tau.mean()), 1) if len(zc) > 2 else None
    out[f] = d
json.dump(out, open(os.path.join(HERE, 'outback_alternation.json'), 'w'), indent=1)
print(json.dumps(out, indent=1))
