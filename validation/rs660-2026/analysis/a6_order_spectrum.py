"""Step 6: order spectrum of the idle on the crank-angle clock (computed order tracking), to settle which order is
loudest ('order 6' in earlier rounds, which a 270-degree twin's firing pattern should cancel).
Arithmetic for the cancellation: two equal pulses per 720 deg at 0 and 270 deg; at crank order n the second pulse's
phase is 2 pi n (270/360) = 1.5 pi n; they cancel when 0.75 n = m + 1/2, i.e. n = 2/3 (4m+2): orders 2, 6, 10, 14.
Also checked: the envelope autocorrelation's cycle period (independent of the order identification).
Outputs: order_spectrum_idle.csv, order_spectrum_idle.json
"""
import json, os
import numpy as np
from scipy import signal
from throb_common import load, crank_clock, envelope, HERE

sr, x = load()
out = {}; rows = None
for name, (a, b) in {'idle_A_0p5_11p5': (0.5, 11.5), 'idle_after_28_31': (28.0, 31.0)}.items():
    seg = x[int(a * sr):int(b * sr)]
    crank, rpm = crank_clock(seg, sr)
    K = 1024
    u = np.arange(0, crank[-1] - crank[0], 1.0 / K)
    xu = np.interp(u, crank - crank[0], seg)
    nrev = int(len(u) / K) // 4 * 4  # whole cycles
    xu = xu[:nrev * K]
    S = np.abs(np.fft.rfft(xu * np.hanning(len(xu)))) ** 2
    o = np.fft.rfftfreq(len(xu), 1.0 / K)
    lev = {}
    for n in np.arange(0.5, 16.01, 0.5):
        mm = np.abs(o - n) < 0.06
        lev[float(n)] = 10 * np.log10(S[mm].sum())
    ref = max(lev.values())
    rel = {k: round(v - ref, 1) for k, v in lev.items()}
    # quarter orders (the throb's sidebands) relative to the same reference
    q = {}
    for n in np.arange(0.25, 8.01, 0.5):
        mm = np.abs(o - n) < 0.06
        q[float(n)] = round(10 * np.log10(S[mm].sum()) - ref, 1)
    # envelope autocorrelation: cycle period
    e = envelope(seg, sr)[::10]; fs = sr / 10; e = e - e.mean()
    ac = np.correlate(e, e, 'full')[len(e) - 1:]; ac /= ac[0]
    lag = np.arange(len(ac)) / fs
    mm = (lag > 0.06) & (lag < 0.11)
    Tc = lag[mm][np.argmax(ac[mm])]
    out[name] = {'mean_rpm_clock': float(rpm.mean()), 'cycle_period_from_envelope_acf_ms': float(Tc * 1000),
                 'rpm_from_envelope_acf': float(120 / Tc), 'loudest_order': max(rel, key=rel.get),
                 'order_levels_dB_rel_loudest': rel, 'quarter_order_levels_dB_rel_loudest': q,
                 'expected_cancelled_orders_270deg': [2, 6, 10, 14]}
    if rows is None:
        mm = o < 16.5
        rows = np.column_stack([o[mm][::4], 10 * np.log10(S[mm][::4] + 1e-30) - ref])
np.savetxt(os.path.join(HERE, 'order_spectrum_idle.csv'), rows, delimiter=',', fmt='%.4f',
           header='crank_order,level_dB_rel_loudest_order_idle_A', comments='')
json.dump(out, open(os.path.join(HERE, 'order_spectrum_idle.json'), 'w'), indent=1)
for k, v in out.items():
    print(k, v['mean_rpm_clock'], v['rpm_from_envelope_acf'], v['loudest_order'])
    print('  ', v['order_levels_dB_rel_loudest'])
    print('  q', v['quarter_order_levels_dB_rel_loudest'])
