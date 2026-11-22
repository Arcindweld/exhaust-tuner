#!/usr/bin/env python3
"""tipcyc.py - the sequence run's own tip pulse from cycle to cycle (before any playback): per-cycle RMS of d(mdot)/dt
summed over the exits, its COV, skewness of the energy, weak cycles (under 0.75 of the median), lag 1-4 correlation; and
the cylinders' IMEP statistics.   python3 tools/sound/irregular/tipcyc.py CACHE.json [...]"""
import json, sys, base64, numpy as np
dec = lambda s, t: np.frombuffer(base64.b64decode(s), dtype=t)
def acf(v, L=4):
    v = np.asarray(v, float) - np.mean(v); d = (v * v).sum() or 1e-30
    return [round(float((v[:-k] * v[k:]).sum() / d), 2) for k in range(1, L + 1)]
for f in sys.argv[1:]:
    C = json.load(open(f)); Q = C['seq']; g = dec(Q['raw']['g'], np.float64); t = dec(Q['raw']['t'], np.float64)
    d = np.zeros(len(t))
    for o in Q['raw']['outs']: m = dec(o['mdot'], np.float32).astype(float); d[1:] += np.diff(m) / np.maximum(np.diff(t), 1e-12)
    c = np.floor((g - Q['G0']) / 720).astype(int); dt = np.r_[0, np.diff(t)]; ok = (c >= Q['xf']) & (c < Q['n'] + Q['xf'])
    E = np.array([(d[(c == k)] ** 2 * dt[c == k]).sum() / max(dt[c == k].sum(), 1e-12) for k in range(Q['xf'], Q['n'] + Q['xf'])]); r = np.sqrt(E)
    cyl = [z for z in Q['cyl'] if z['i'] >= Q['xf']]; im = np.array([z['imep'] for z in cyl])
    print(json.dumps({'file': f.split('/')[-1], 'cycles': len(r), 'tip_rms_cov_pct': round(float(r.std() / r.mean() * 100), 1), 'tip_energy_skew': round(float(((E - E.mean()) ** 3).mean() / E.std() ** 3), 2),
        'tip_weak': round(float((r < 0.75 * np.median(r)).mean()), 3), 'tip_acf': acf(E), 'imep_cov_pct': round(float(im.std() / abs(im.mean()) * 100), 1),
        'xb': round(float(np.mean([z['xb'] for z in cyl])), 3), 'weak_drawn': round(float(np.mean([z['ce'] < 0.999 for z in cyl])), 3), 'rpm_sd_pct': round(float(np.std([p['rpm'] for p in Q['per']]) / np.mean([p['rpm'] for p in Q['per']]) * 100), 2)}))
