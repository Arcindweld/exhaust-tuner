"""b1: RS 660 idle (owner's recording): does the loud exhaust pulse come before or after the speed-up, and how
much of the loudness alternation could the speed alternation itself explain (kinematic scaling)?

Cycles from the waveform-matching tracker of validation/rs660-2026/analysis (throb_common.track_cycles). Inside each
cycle the two firing lobes are located by matching the stretch's mean 30-200 Hz envelope around each lobe
(+-0.06 cycle search). Per lobe: time, energy (mean square of the broadband signal, +-0.1 cycle). Intervals
between successive lobes: the one that ENDS at a lobe ("pre") contains most of that firing's power stroke if the
heard lobe is its exhaust blowdown (EVO about 130-150 deg after TDC; the lobes are 270/450 deg apart);
the one that STARTS at it ("post") contains the next firing's power stroke.
Detrending: 9-point moving mean per lobe series. Elasticity = slope of ln(energy) on ln(duration).
Output: rs660_order_of_events.json
"""
import json, os, sys
import numpy as np
from scipy import signal
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'rs660-2026', 'analysis'))
from throb_common import load, track_cycles, envelope  # noqa: E402

sr, x = load()
env = envelope(x, sr, (30, 200))
x2 = x ** 2
cs = np.concatenate([[0], np.cumsum(x2)])


def dt(v, n=9):
    return v - np.convolve(v, np.ones(n) / n, mode='same')


def ms(a, b):
    i0, i1 = int(a * sr), int(b * sr)
    return (cs[i1] - cs[i0]) / max(1, i1 - i0)


out = {}
for name, (a, b, T0) in {'idle_A_2p3_11p5': (2.3, 11.5, 0.0802), 'idle_after_28_31': (28.0, 31.0, 0.078)}.items():
    t, tau, q = track_cycles(a, b, T0)
    P = 200  # template on cycle phase
    tmpl = np.zeros(P)
    for tk, dk in zip(t, tau):
        tmpl += np.interp(tk + dk * np.arange(P) / P, np.arange(len(env)) / sr, env)
    tmpl /= len(t)
    sm = np.convolve(np.r_[tmpl, tmpl, tmpl], np.ones(9) / 9, 'same')[P:2 * P]
    pk = signal.find_peaks(np.r_[sm, sm], distance=P // 5)[0]
    pk = pk[pk < P]
    pk = pk[np.argsort(sm[pk])[-2:]]; pk.sort()  # two lobes
    lobes = []
    for tk, dk in zip(t, tau):
        for li, p in enumerate(pk):
            w = int(0.12 * P); ph = (p + np.arange(-w, w)) % P; ref = tmpl[ph] - tmpl[ph].mean()
            best, bs = -9, 0
            for s in np.arange(-0.06, 0.0601, 0.002):
                tt = tk + dk * ((p + np.arange(-w, w)) / P + s)
                y = np.interp(tt, np.arange(len(env)) / sr, env); y = y - y.mean()
                c = np.dot(ref, y) / np.sqrt(np.dot(ref, ref) * np.dot(y, y) + 1e-30)
                if c > best: best, bs = c, s
            T = tk + dk * (p / P + bs)
            lobes.append((T, li, ms(T - 0.1 * dk, T + 0.1 * dk)))
    L = np.array(sorted(lobes))
    T, lid, E = L[:, 0], L[:, 1].astype(int), L[:, 2]
    pre = np.r_[np.nan, np.diff(T)]; post = np.r_[np.diff(T), np.nan]
    d = {'cycles': int(len(t)), 'rpm': float(120 / tau.mean()), 'lobe_phase_in_cycle': [float(p / P) for p in pk]}
    for li in (0, 1):
        m = (lid == li); m[0] = m[-1] = False
        e = np.log(E[m]); ip = np.log(pre[m]); io = np.log(post[m])
        e, ip, io = dt(e)[4:-4], dt(ip)[4:-4], dt(io)[4:-4]
        d[f'lobe{li}'] = {'n': int(m.sum()), 'mean_pre_interval_ms': float(1000 * np.nanmean(pre[m])),
                          'mean_post_interval_ms': float(1000 * np.nanmean(post[m])),
                          'corr_energy_vs_pre_interval': round(float(np.corrcoef(e, ip)[0, 1]), 3),
                          'corr_energy_vs_post_interval': round(float(np.corrcoef(e, io)[0, 1]), 3),
                          'energy_lag1_same_lobe': round(float(np.corrcoef(e[:-1], e[1:])[0, 1]), 3),
                          'pre_interval_lag1_same_lobe': round(float(np.corrcoef(ip[:-1], ip[1:])[0, 1]), 3),
                          'elasticity_energy_on_pre_interval': round(float(np.polyfit(ip, e, 1)[0]), 2)}
    # whole-cycle: fast (detrended) vs slow (moving-mean) relation of ln E and ln tau
    Ec = np.array([ms(tk, tk + dk) for tk, dk in zip(t, tau)])
    le, lt = np.log(Ec), np.log(tau)
    f_e, f_t = dt(le)[4:-4], dt(lt)[4:-4]
    k9 = np.ones(9) / 9
    s_e, s_t = np.convolve(le, k9, 'valid'), np.convolve(lt, k9, 'valid')
    d['cycle_fast_elasticity_lnE_on_lntau'] = round(float(np.polyfit(f_t, f_e, 1)[0]), 2)
    d['cycle_fast_corr'] = round(float(np.corrcoef(f_t, f_e)[0, 1]), 3)
    d['cycle_slow_elasticity_lnE_on_lntau_9cycle_means'] = round(float(np.polyfit(s_t, s_e, 1)[0]), 2)
    d['cycle_slow_corr'] = round(float(np.corrcoef(s_t, s_e)[0, 1]), 3)
    d['cycle_duration_sd_fast_pct'] = round(float(100 * f_t.std()), 2)
    d['cycle_energy_sd_fast_pct'] = round(float(100 * f_e.std()), 2)
    out[name] = d
json.dump(out, open(os.path.join(HERE, 'rs660_order_of_events.json'), 'w'), indent=1)
print(json.dumps(out, indent=1))
