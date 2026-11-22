#!/usr/bin/env python3
"""stats.py - the validation table's measures for several WAV segments (analyze.py's own measures).
    python3 tools/sound/irregular/stats.py OUT.json label:file.wav:t0:t1:rpm:fire [...]"""
import json, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import analyze
out, rows = sys.argv[1], []
for spec in sys.argv[2:]:
    label, f, t0, t1, rpm, fire = spec.rsplit(':', 5)
    sr, x = analyze.load(f, float(t0) if t0 else None, float(t1) if t1 else None)
    r = analyze.analyze(x, sr, float(rpm), float(fire)); r['label'] = label; r.pop('env_mod_spectrum', None); rows.append(r)
json.dump(rows, open(out, 'w'), indent=1)
K = [('firing COV %', lambda r: '%.1f' % r.get('firing_rms_cov_pct', float('nan'))), ('cycle COV %', lambda r: '%.1f' % r['cycle_rms_cov_pct']),
     ('skew', lambda r: '%+.2f' % r['cycle_energy_skew']), ('weak', lambda r: '%.2f' % r['weak_cycle_fraction']),
     ('cycle acf 1-4', lambda r: '/'.join('%+.2f' % v for v in r['cycle_energy_acf'])), ('firing acf 1-4', lambda r: '/'.join('%+.2f' % v for v in r.get('firing_energy_acf', []))),
     ('depth half/cycle %', lambda r: '%.1f/%.1f' % (r['env_mod_depth_pct']['half_cycle'] or 0, r['env_mod_depth_pct']['cycle'] or 0)),
     ('6.2-6.7 Hz %', lambda r: '%.1f' % (r['env_band_pct']['6.2-6.7'] or 0)), ('3-40 Hz %', lambda r: '%.1f' % (r['env_band_pct']['3-40'] or 0)),
     ('gap dB', lambda r: '%.1f' % (r['gap_median_dB'] or 0)), ('TNR dB', lambda r: '%.1f' % r['TNR_dB']), ('slots', lambda r: '/'.join('%.2f' % v for v in r.get('slot_rms_rel', []))),
     ('rpm std %', lambda r: '%.2f' % r['rpm_std_pct'])]
print('| measure | ' + ' | '.join(r['label'] for r in rows) + ' |'); print('|---' * (len(rows) + 1) + '|')
for k, f in K: print('| ' + k + ' | ' + ' | '.join(f(r) for r in rows) + ' |')
