"""Step 7: cycle durations WITHOUT the narrow-band order clock (independent check of the speed alternation).

Cycle-to-cycle waveform matching: starting at t_k, the next cycle start is t_k + tau, tau in [0.85, 1.15] x the local
cycle period, chosen to maximise the normalised cross-correlation of the band-passed (30-1000 Hz) waveform over one
cycle. Sub-sample refinement by parabolic fit. Caveat: if alternate cycles differ in shape, matching k to k+1 can bias
tau; the order-phase clock (a4) has different biases, so agreement of the two is the check.
Outputs: cycle_durations_direct.csv, cycle_durations_direct.json
"""
import json, os
import numpy as np
from scipy import signal
from throb_common import HERE

from throb_common import track_cycles as track, acf_detrended as acf

out = {}; rows = []
for name, (a, b, T0) in {'idle_A_0p5_11p5': (0.5, 11.5, 0.0795), 'idle_A_0p5_2p3_before_alternation': (0.5, 2.3, 0.076),
                         'idle_A_2p3_11p5': (2.3, 11.5, 0.081), 'idle_after_28_31': (28.0, 31.0, 0.078)}.items():
    t, tau, q = track(a, b, T0)
    ac, dv = acf(tau)
    d = {'cycles': int(len(tau)), 'mean_cycle_ms': float(1000 * tau.mean()), 'rpm': float(120 / tau.mean()),
         'match_quality_median': float(np.median(q)), 'duration_acf_lag1to4': ac,
         'duration_alternating_part_ms': float(1000 * np.abs(np.mean(((-1) ** np.arange(len(dv))) * dv))),
         'duration_sd_after_detrend_ms': float(1000 * dv.std()),
         'duration_sd_after_detrend_pct': float(100 * dv.std() / tau.mean())}
    # alternation amplitude in short blocks of 8 cycles (sign kept within blocks only)
    blk = [abs(np.mean(((-1) ** np.arange(8)) * dv[s:s + 8])) * 1000 for s in range(0, len(dv) - 8, 8)]
    d['alternation_amp_ms_8cycle_blocks'] = [round(float(v), 2) for v in blk]
    out[name] = d
    if name == 'idle_A_0p5_11p5':
        rows = np.column_stack([t, tau * 1000, q])
np.savetxt(os.path.join(HERE, 'cycle_durations_direct.csv'), rows, delimiter=',', fmt='%.4f',
           header='t_cycle_start_s,cycle_ms,match_corr', comments='')
json.dump(out, open(os.path.join(HERE, 'cycle_durations_direct.json'), 'w'), indent=1)
print(json.dumps(out, indent=1))
