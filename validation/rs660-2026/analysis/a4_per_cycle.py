"""Step 4: cycle by cycle. Is there a strong/weak alternation of whole engine cycles, in which bands, does it slip,
and do alternate cycles also differ in duration (speed) or pulse timing?

Cycle = 2 crank revs on the crank clock (orders 2.5 and 4). Per cycle: envelope energy in bands; cycle duration
(from a wider-band clock, low-pass 0.4 order); pulse timing = shift (crank deg) maximising the cross-correlation of
the cycle's broadband envelope with the stretch's mean cycle envelope.
Alternation index A = -lag1 autocorrelation of the detrended series (1 = perfect alternation).
Phase slips: sign of (-1)^k * (E_k - running mean) changes; run lengths reported.
Outputs: per_cycle_idle.csv, per_cycle_summary.json
"""
import json, os
import numpy as np
from scipy import signal
from throb_common import load, envelope, crank_clock, HERE

sr, x = load()
BANDS = {'broad': None, 'b30_200': (30, 200), 'b200_1k': (200, 1000), 'b1k_5k': (1000, 5000), 'b5k_15k': (5000, 15000)}


def acf(v, L=6):
    v = signal.detrend(v)
    v = v - np.convolve(v, np.ones(9) / 9, mode='same') if len(v) > 30 else v  # remove slow hunting
    v = v[4:-4]
    return [float(np.corrcoef(v[:-l], v[l:])[0, 1]) for l in range(1, L + 1)], v


def runs(v):
    v = signal.detrend(v)
    s = np.sign(((-1) ** np.arange(len(v))) * (v - np.convolve(v, np.ones(9) / 9, mode='same')))[4:-4]
    r = []; c = 1
    for i in range(1, len(s)):
        if s[i] == s[i - 1]: c += 1
        else: r.append(c); c = 1
    r.append(c)
    return r


out = {}; rows = []
for name, (a, b) in {'idle_A_0p5_11p5': (0.5, 11.5), 'idle_A_0p5_6': (0.5, 6.0), 'idle_A_6p0_11p5': (6.0, 11.5),
                     'idle_after_28_31': (28.0, 31.0)}.items():
    seg = x[int(a * sr):int(b * sr)]
    crank, rpm = crank_clock(seg, sr)
    crank_w, rpm_w = crank_clock(seg, sr, bw_frac=0.4)
    t = np.arange(len(seg)) / sr
    ncyc = int((crank[-1] - crank[0]) // 2) - 1
    edges = crank[0] + 2.0 * np.arange(ncyc + 1)
    tb = np.interp(edges, crank, t)          # cycle boundaries (s)
    tbw = np.interp(edges, crank_w - crank_w[0] + crank[0], t)
    dur = np.diff(tbw)                         # cycle duration from wide clock
    E = {}
    for bn, band in BANDS.items():
        e = envelope(seg, sr, band) ** 2
        cs = np.concatenate([[0], np.cumsum(e)])
        ib = np.clip((tb * sr).astype(int), 0, len(e))
        E[bn] = (cs[ib[1:]] - cs[ib[:-1]]) / np.diff(ib)
    # timing: each cycle's broadband envelope in crank-angle bins vs the mean cycle
    eb = envelope(seg, sr)
    K = 360
    ang = (crank - crank[0]) * 360.0  # crank deg
    shifts = []
    cyc_env = []
    for k in range(ncyc):
        g = np.linspace(720 * k, 720 * (k + 1), K, endpoint=False)
        cyc_env.append(np.interp(g, ang, eb))
    cyc_env = np.array(cyc_env)
    tmpl = cyc_env.mean(0)
    for k in range(ncyc):
        cc = np.fft.irfft(np.fft.rfft(cyc_env[k] - cyc_env[k].mean()) * np.conj(np.fft.rfft(tmpl - tmpl.mean())))
        s = np.argmax(cc); s = s if s < K / 2 else s - K
        shifts.append(s * 720.0 / K)
    shifts = np.array(shifts)
    # per-cylinder pulse energy inside each cycle: the two firings sit 270 deg apart; split the cycle at the
    # template's two largest lobes (A window around lobe 1, B around lobe 2)
    lob = np.argsort(tmpl)[::-1]
    p1 = lob[0]; p2 = next(i for i in lob if min(abs(i - p1), K - abs(i - p1)) > K * 0.25)
    def win(c, p, half=K // 8):
        idx = (np.arange(p - half, p + half)) % K
        return c[:, idx].mean(1)
    EA, EB = win(cyc_env ** 2, p1), win(cyc_env ** 2, p2)
    d = {'cycles': int(ncyc), 'mean_rpm': float(rpm.mean()),
         'template_lobe_separation_deg': float(((p2 - p1) % K) * 720.0 / K)}
    for bn in BANDS:
        ac, _ = acf(E[bn]); d[f'energy_{bn}_acf_lag1to6'] = [round(v, 3) for v in ac]
        r = runs(E[bn]); d[f'energy_{bn}_alternation_runs_mean_len'] = float(np.mean(r)); d[f'energy_{bn}_runs'] = r
        v = signal.detrend(E[bn]); d[f'energy_{bn}_alternating_part_pct'] = float(
            100 * np.abs(np.mean(((-1) ** np.arange(len(v))) * v)) / np.mean(E[bn]))
    # cross-band coherence of the alternation: correlation of (-1)^k deviations between bands
    devs = {bn: acf(E[bn])[1] for bn in BANDS}
    d['band_corr_of_cycle_energy_deviations'] = {f'{p}~{q}': round(float(np.corrcoef(devs[p], devs[q])[0, 1]), 3)
                                                 for i, p in enumerate(BANDS) for q in list(BANDS)[i + 1:]}
    ac, dv = acf(dur); d['duration_acf_lag1to6'] = [round(v, 3) for v in ac]
    d['duration_sd_pct'] = float(100 * np.std(dv) / dur.mean())
    d['duration_runs_mean_len'] = float(np.mean(runs(dur)))
    ac, sv = acf(shifts); d['timing_shift_acf_lag1to6'] = [round(v, 3) for v in ac]
    d['timing_shift_sd_deg'] = float(np.std(sv))
    d['timing_runs_mean_len'] = float(np.mean(runs(shifts)))
    # does a loud cycle come with a short (fast) cycle? same-cycle and next-cycle correlations
    eb_dev = acf(E['broad'])[1]
    d['corr_energy_vs_duration_same_cycle'] = float(np.corrcoef(eb_dev, dv)[0, 1])
    d['corr_energy_k_vs_duration_k+1'] = float(np.corrcoef(eb_dev[:-1], dv[1:])[0, 1])
    d['corr_energy_vs_timing_same_cycle'] = float(np.corrcoef(eb_dev, sv)[0, 1])
    acA, _ = acf(EA); acB, _ = acf(EB)
    d['lobe1_energy_acf_lag1to4'] = [round(v, 3) for v in acA[:4]]
    d['lobe2_energy_acf_lag1to4'] = [round(v, 3) for v in acB[:4]]
    dA = acf(EA)[1]; dB = acf(EB)[1]
    d['corr_lobe1_vs_lobe2_same_cycle'] = float(np.corrcoef(dA, dB)[0, 1])
    # null for run lengths: geometric with p=0.5 -> mean 2.0
    d['note'] = 'runs: lengths of stretches where the strong/weak alternation keeps its phase; mean 2.0 = random'
    out[name] = d
    if name == 'idle_A_0p5_11p5':
        for k in range(ncyc):
            rows.append([a + tb[k], dur[k] * 1000, shifts[k], *[E[bn][k] for bn in BANDS], EA[k], EB[k]])
np.savetxt(os.path.join(HERE, 'per_cycle_idle.csv'), np.array(rows), delimiter=',', fmt='%.6g',
           header='t_start_s,cycle_ms,timing_shift_deg,' + ','.join(f'E_{b}' for b in BANDS) + ',E_lobe1,E_lobe2',
           comments='')
json.dump(out, open(os.path.join(HERE, 'per_cycle_summary.json'), 'w'), indent=1)
for k, v in out.items():
    print('==', k)
    for kk, vv in v.items():
        if not kk.endswith('_runs'): print('  ', kk, vv)
