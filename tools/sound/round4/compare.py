#!/usr/bin/env python3
"""compare.py (round 4) - analyze.py's measures on several WAV segments side by side, as a markdown table.
    python3 tools/sound/round4/compare.py OUT.json --fire 1 'label=FILE[:t0:t1]@rpm' ...
"""
import sys, json, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import numpy as np
from analyze import load, analyze

def main(a):
    out = a[0]; fire = float(a[a.index('--fire') + 1]); items = [x for x in a[1:] if '=' in x]
    res = {}
    for it in items:
        lab, rest = it.split('=', 1); spec, rpm = rest.rsplit('@', 1); parts = spec.split(':')
        f = parts[0]; t0 = float(parts[1]) if len(parts) > 1 else None; t1 = float(parts[2]) if len(parts) > 2 else None
        sr, x = load(f, t0, t1); r = analyze(x, sr, float(rpm), fire); r.pop('env_mod_spectrum', None); res[lab] = r
    json.dump(res, open(out, 'w'), indent=1)
    labs = list(res)
    def row(name, fn):
        vals = []
        for l in labs:
            try: v = fn(res[l])
            except Exception: v = None
            vals.append('-' if v is None else (('%.1f' % v) if isinstance(v, float) else str(v)))
        print('| ' + name + ' | ' + ' | '.join(vals) + ' |')
    print('| measure | ' + ' | '.join(labs) + ' |'); print('|---|' + '---|' * len(labs))
    octs = list(res[labs[0]]['octaves_dB'].keys())
    row('octaves ' + '/'.join(octs) + ' Hz', lambda r: '/'.join('%.0f' % r['octaves_dB'][k] for k in octs))
    row('tonal-to-noise dB', lambda r: r['TNR_dB']); row('gap between orders dB', lambda r: r['gap_median_dB'])
    row('cycle RMS COV %', lambda r: r['cycle_rms_cov_pct']); row('per-firing COV %', lambda r: r.get('firing_rms_cov_pct'))
    row('cycle energy acf 1/2/3/4', lambda r: '/'.join('%+.2f' % v for v in r['cycle_energy_acf']))
    row('firing energy acf 1/2/3/4', lambda r: '/'.join('%+.2f' % v for v in r['firing_energy_acf']))
    row('skew', lambda r: r['cycle_energy_skew']); row('weak cycles', lambda r: '%.2f' % r['weak_cycle_fraction'])
    row('envelope std/mean', lambda r: r['env_std_over_mean']); row('envelope peak Hz', lambda r: r['env_mod_peak_Hz'])
    row('depth % half-cycle / cycle / firing', lambda r: '/'.join('-' if v is None else '%.1f' % v for v in [r['env_mod_depth_pct']['half_cycle'], r['env_mod_depth_pct']['cycle'], r['env_mod_depth_pct']['firing']]))
    row('energy above 3 kHz dB', lambda r: r['above_3k_dB']); row('fluctuation strength (approx. vacil)', lambda r: r['fluct_strength_vacil'])
    row('rpm jitter short / std %', lambda r: '%.2f/%.2f' % (r['rpm_jitter_short_pct'], r['rpm_std_pct']))

if __name__ == '__main__':
    main(sys.argv[1:])
