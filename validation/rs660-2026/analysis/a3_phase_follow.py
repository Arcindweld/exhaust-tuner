"""Step 3: does the throb's instantaneous frequency follow the engine (rpm/240) or stay fixed?

Envelope band-passed 5.0-8.0 Hz -> analytic phase. Its instantaneous frequency f_env (averaged over 0.5 s) is
regressed on the half-cycle rate f_c = rpm/240 (same averaging). Slope ~1: engine-locked (follows speed);
slope ~0: fixed frequency. The difference phase phi_env - 2 pi 0.25 crank shows locking directly (flat = locked).
Outputs: throb_phase_follow.csv, throb_phase_follow.json
"""
import json, os
import numpy as np
from scipy import signal
from throb_common import load, envelope, crank_clock, HERE

sr, x = load()
DEC = 40; fs = sr / DEC
out = {}; rows = []
for name, (a, b) in {'idle_A_0p5_11p5': (0.5, 11.5), 'idle_after_28_31': (28.0, 31.0)}.items():
    seg = x[int(a * sr):int(b * sr)]
    crank, rpm = crank_clock(seg, sr)
    e = envelope(seg, sr)[::DEC]; cr = crank[::DEC]; rp = rpm[::DEC]
    sos = signal.butter(3, [5.0 / (fs / 2), 8.0 / (fs / 2)], btype='band', output='sos')
    eb = signal.sosfiltfilt(sos, e - e.mean())
    z = signal.hilbert(eb)
    ph = np.unwrap(np.angle(z))
    t = np.arange(len(e)) / fs
    edge = int(0.5 * fs)
    sl = slice(edge, len(e) - edge)
    finst = np.gradient(ph) * fs / (2 * np.pi)
    fc = rp / 240.0
    k = int(0.5 * fs)
    sm = lambda v: np.convolve(v, np.ones(k) / k, mode='same')
    fe_s, fc_s = sm(finst)[sl][::k // 2], sm(fc)[sl][::k // 2]
    amp = np.abs(z)[sl][::k // 2] / e.mean()
    A = np.vstack([fc_s - fc_s.mean(), np.ones_like(fc_s)]).T
    slope, icpt = np.linalg.lstsq(A, fe_s, rcond=None)[0]
    dphi = (ph - 2 * np.pi * 0.25 * cr)[sl]
    d = {'n_points': int(len(fe_s)), 'throb_freq_mean_hz': float(fe_s.mean()), 'throb_freq_sd_hz': float(fe_s.std()),
         'half_cycle_freq_mean_hz': float(fc_s.mean()), 'half_cycle_freq_sd_hz': float(fc_s.std()),
         'regression_slope_throb_on_halfcycle': float(slope),
         'corr_throb_freq_vs_halfcycle_freq': float(np.corrcoef(fe_s, fc_s)[0, 1]),
         'difference_phase_total_drift_cycles': float((dphi[-1] - dphi[0]) / (2 * np.pi)),
         'difference_phase_sd_deg_after_linear_detrend': float(np.degrees(np.std(signal.detrend(dphi)))),
         'throb_amplitude_mean_rel': float(amp.mean()), 'throb_amplitude_sd_rel': float(amp.std())}
    # time course of the difference phase per 0.5 s (flat stretches = locked)
    dd = dphi[::k] / (2 * np.pi)
    d['difference_phase_cycles_every_0p5s'] = [round(float(v - dd[0]), 2) for v in dd]
    out[name] = d
    for i in range(len(fe_s)):
        rows.append([a + (edge + i * (k // 2)) / fs, fc_s[i], fe_s[i], amp[i]])
np.savetxt(os.path.join(HERE, 'throb_phase_follow.csv'), np.array(rows), delimiter=',', fmt='%.4f',
           header='t_s,half_cycle_rate_hz,throb_inst_freq_hz,throb_amp_rel_mean_envelope', comments='')
json.dump(out, open(os.path.join(HERE, 'throb_phase_follow.json'), 'w'), indent=1)
print(json.dumps(out, indent=1))
