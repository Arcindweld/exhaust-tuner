# clicks16.py (round sixteen): one-sample steps in a played WAV. Score each sample by the second difference of the signal against a
# 201-sample running mean of |first difference| (the local step); a click is a score over SCORE (12) with a one-sample step over STEP
# (0.01 of full scale), the detector the coordinator used on the owner's files. Prints the count and each click's time, the time
# modulo 20 ms (the synthesis block) and its size; OUT.json numbers only.
#   python3 tools/sound/r16/clicks16.py OUT.json LABEL=file.wav [...]
import sys, json, wave, numpy as np
SCORE, STEP = 12.0, 0.01
res = {}
for a in sys.argv[2:]:
    lab, p = a.split('=', 1); w = wave.open(p); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(float) / 32767
    d1 = np.diff(x); d2 = np.diff(d1); m = np.convolve(np.abs(d1), np.ones(201) / 201, mode='same')[1:]
    sc = np.abs(d2) / np.maximum(m, 1e-9); hit = np.where((sc > SCORE) & (np.abs(d1[1:]) > STEP))[0] + 1
    ev = []; last = -10
    for i in hit:
        if i - last > 5: ev.append(i)
        last = i
    R = [{'t': round(i / sr, 5), 'mod20ms': round((i / sr) % 0.02 * 1000, 3), 'step': round(float(d1[i]), 4), 'score': round(float(sc[i - 1]), 1)} for i in ev]
    res[lab] = {'count': len(R), 'largest_step': max([abs(r['step']) for r in R], default=0), 'clicks': R[:60]}
    print('%-30s %3d clicks, largest one-sample step %.3f' % (lab, len(R), res[lab]['largest_step']) + ('  first: ' + ', '.join('%.3f s (%.2f ms)' % (r['t'], r['mod20ms']) for r in R[:6]) if R else ''))
json.dump(res, open(sys.argv[1], 'w'), indent=1)
