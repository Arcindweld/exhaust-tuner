"""Step 8: where in the recording the cycle-to-cycle alternation exists: by stretch (idle, just off idle, the hold)
and, inside the idle, against the local speed and time (cold->warm cannot be separated from time here).
Cycles from the waveform-matching tracker (a7). Per cycle: mean-square of the signal (broadband, 30-200 Hz, 1-5 kHz).
Alternation strength: -lag1 and +lag2 autocorrelation (slow hunting removed by a 9-cycle moving mean), and the
alternating amplitude in 8-cycle blocks as % of the block mean.
Outputs: alternation_by_stretch.json, alternation_blocks_idle.csv
"""
import json, os
import numpy as np
from scipy import signal
from throb_common import load, track_cycles, acf_detrended, HERE

sr, x = load()
BANDS = {'broad': None, 'b30_200': (30, 200), 'b1k_5k': (1000, 5000)}
Y = {}
for k, bd in BANDS.items():
    if bd is None: Y[k] = x
    else:
        sos = signal.butter(4, [bd[0] / (sr / 2), bd[1] / (sr / 2)], btype='band', output='sos'); Y[k] = signal.sosfiltfilt(sos, x)
cs = {k: np.concatenate([[0], np.cumsum(v ** 2)]) for k, v in Y.items()}

STRETCHES = {  # name: (start s, end s, initial cycle period s[, adapt period]) -- speeds from the envelope autocorrelation per 0.5 s
    'idle_A_0p5_2p3_1560rpm': (0.5, 2.3, 0.0767), 'idle_A_2p3_11p5_1500rpm': (2.3, 11.5, 0.0802),
    'hold_2310rpm_12p6_14p0': (12.6, 14.0, 0.0519, False), 'idle_B_15p6_18p2_1470rpm': (15.6, 18.2, 0.0815),
    'hold_5460rpm_23p8_25p3': (23.8, 25.3, 0.0220, False), 'idle_after_28_31': (28.0, 31.0, 0.078)}
out = {}; blocks = []
for name, spec in STRETCHES.items():
    a, b, T0 = spec[:3]
    t, tau, q = track_cycles(a, b, T0, *(spec[3:]))
    d = {'cycles': int(len(tau)), 'rpm': float(120 / tau.mean()), 'match_quality_median': float(np.median(q))}
    i0 = (t * sr).astype(int); i1 = ((t + tau) * sr).astype(int)
    for k in BANDS:
        E = (cs[k][i1] - cs[k][i0]) / (i1 - i0)
        ac, dv = acf_detrended(E)
        d[f'energy_{k}_acf_lag1to4'] = ac
        if k == 'broad':
            Eb, dvb = E, dv
    ac, dvt = acf_detrended(tau); d['duration_acf_lag1to4'] = ac
    d['corr_energy_vs_duration_same_cycle'] = round(float(np.corrcoef(dvb, dvt)[0, 1]), 3)
    # signed alternation (demodulated at half the cycle rate, 5-cycle smoothing): if energy and duration alternate
    # from one engine cause, their signed alternations track each other through every phase slip
    sgn = (-1) ** np.arange(len(dvb)); k5 = np.ones(5) / 5
    aE = np.convolve(sgn * dvb, k5, mode='valid'); aT = np.convolve(sgn * dvt, k5, mode='valid')
    d['corr_signed_alternation_energy_vs_duration'] = round(float(np.corrcoef(aE, aT)[0, 1]), 3)
    d['signed_alternation_sign_changes_energy'] = int(np.sum(np.diff(np.sign(aE)) != 0))
    d['signed_alternation_sign_changes_duration'] = int(np.sum(np.diff(np.sign(aT)) != 0))
    out[name] = d
    if name.startswith('idle_A'):
        Ed = dvb / np.convolve(Eb, np.ones(9) / 9, mode='same')[4:-4]
        tt = t[4:-4]; tauu = tau[4:-4]
        for s in range(0, len(Ed) - 8, 4):
            alt = abs(np.mean(((-1) ** np.arange(8)) * Ed[s:s + 8])) * 100
            altT = abs(np.mean(((-1) ** np.arange(8)) * dvt[s:s + 8])) * 1000
            blocks.append([tt[s], 120 / tauu[s:s + 8].mean(), alt, altT])
blocks = np.array(blocks)
out['idle_A_blocks'] = {'corr_alternation_amp_vs_block_rpm': float(np.corrcoef(blocks[:, 1], blocks[:, 2])[0, 1]),
                        'corr_alternation_amp_vs_time': float(np.corrcoef(blocks[:, 0], blocks[:, 2])[0, 1]),
                        'corr_energy_alt_vs_duration_alt': float(np.corrcoef(blocks[:, 2], blocks[:, 3])[0, 1]),
                        'mean_alt_pct_blocks_rpm_below_1500': float(blocks[blocks[:, 1] < 1500, 2].mean()),
                        'mean_alt_pct_blocks_rpm_above_1540': float(blocks[blocks[:, 1] > 1540, 2].mean()),
                        'n_blocks': int(len(blocks))}
np.savetxt(os.path.join(HERE, 'alternation_blocks_idle.csv'), blocks, delimiter=',', fmt='%.3f',
           header='t_block_start_s,block_rpm,energy_alternation_pct_of_mean,duration_alternation_ms', comments='')
json.dump(out, open(os.path.join(HERE, 'alternation_by_stretch.json'), 'w'), indent=1)
for k, v in out.items(): print(k, v)
