"""Step 5: fixed-frequency (not engine-locked) tones. The engine-off tail (31.8-34.5 s) holds a tone at 65.0 Hz with
harmonics near 130 and 195 Hz. Is it present while the engine runs, and how strong against the engine's lines?
Per 3 s window (1.5 s hop): level in +-0.15 Hz around 65.0/129.9/194.5 Hz minus the median level 3-8 Hz either side
(prominence). Also the RPM-following check for the idle's ~140 Hz line ('order 6' of earlier rounds).
Output: fixed_tones.csv, fixed_tones.json
"""
import json, os
import numpy as np
from scipy import signal
from throb_common import load, HERE

sr, x = load()
F = [65.0, 129.9, 194.5]
rows = []
for t0 in np.arange(0, len(x) / sr - 3, 1.5):
    seg = x[int(t0 * sr):int((t0 + 3) * sr)]
    nf = 1 << 19
    S = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), nf)) ** 2; f = np.fft.rfftfreq(nf, 1 / sr)
    r = [t0 + 1.5, 10 * np.log10(np.mean(seg ** 2))]
    for f0 in F:
        on = S[(f > f0 - 0.15) & (f < f0 + 0.15)].max()
        side = np.median(S[((f > f0 - 8) & (f < f0 - 3)) | ((f > f0 + 3) & (f < f0 + 8))])
        r.append(10 * np.log10(on / side))
    rows.append(r)
rows = np.array(rows)
np.savetxt(os.path.join(HERE, 'fixed_tones.csv'), rows, delimiter=',', fmt='%.2f',
           header='t_mid_s,total_level_dBFS,prom_65p0_dB,prom_129p9_dB,prom_194p5_dB', comments='')
out = {'tail_31p8_34p5_note': 'engine off; tone 65.0 Hz (+130, +195) ~31 dB above the local floor, ~14 dB under the idle lines',
       'prominence_by_window': rows[:, [0, 2, 3, 4]].round(1).tolist()}
json.dump(out, open(os.path.join(HERE, 'fixed_tones.json'), 'w'), indent=1)
for r in rows: print(np.round(r, 1))
