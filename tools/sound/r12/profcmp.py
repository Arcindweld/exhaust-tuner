# profcmp.py (round twelve, item 6) - "Hear my exhaust" on one worker against two (results/prof12_<case>_one.json and _two.json):
# the wall time, each run's levels (the half orders at 1 m, the A-weighted level, the fine cycle's RMS) compared, and the
# timeline of the worker messages.   python3 tools/sound/r12/profcmp.py v8 [twin ...]
import json, os, sys
R = os.path.join(os.path.dirname(__file__), 'results')
for case in sys.argv[1:]:
    a = json.load(open(os.path.join(R, 'prof12_%s_one.json' % case))); b = json.load(open(os.path.join(R, 'prof12_%s_two.json' % case)))
    ds = da = df = 0; same = [x['name'] for x in a['runs']] == [x['name'] for x in b['runs']]
    for x, y in zip(a['runs'], b['runs']):
        if x['spl24'] and y['spl24']: ds = max(ds, max(abs(p - q) for p, q in zip(x['spl24'], y['spl24'])))
        if x['la'] is not None and y['la'] is not None: da = max(da, abs(x['la'] - y['la']))
        if x['fine'] is not None and y['fine'] is not None: df = max(df, abs(x['fine'] - y['fine']))
    print('%s: one worker %.0f s, two workers %.0f s (%.2f x); %d runs, same runs %s; largest difference: half orders %.4f dB, A-weighted level %.4f dB, fine cycle %.4f dB' % (case, a['ms'] / 1000, b['ms'] / 1000, a['ms'] / b['ms'], len(a['runs']), same, ds, da, df))
    for nm, r in (('one', a), ('two', b)):
        print('  ' + nm + ': ' + '; '.join('%.0f s w%d %s %s %s' % (e[0] / 1000, e[1], e[2], e[4] or '', e[5] or '') for e in r['wlog'] if e[2] in ('speed', 'seq', 'done')))
    print('  levels (A-weighted at the Sound tab microphone): ' + ', '.join('%s %s %.2f' % (x['mode'], x['rpm'], x['la']) for x in b['runs'] if x['la'] is not None))
