# gridsum14.py (round fourteen, item 1) - the street panel's hold level (la_raw: every resolved harmonic and the jet) and its
# first 24 half orders alone (la_12, fixed bands, so a finer grid admitting higher harmonics does not enter), against the cell
# size, without and with Taylor's mixing (grid14.js; the unmixed default V8 and bike cans from round twelve's grid12.js, the
# same route), with round twelve's extrapolation from the three finest grids (observed order p = log2(d1 / d2), L_inf = L3 + d2 /
# (2^p - 1), only when the steps shrink and p > 0.3).
#   python3 tools/sound/r14/gridsum14.py > tools/sound/r14/results/gridsum14.txt
import json, math, os
H = os.path.dirname(os.path.abspath(__file__)); R14 = os.path.join(H, 'results'); R12 = os.path.join(H, '..', 'r12', 'results')
def load(p, pick=None):
    rows = json.load(open(p)); return [r for r in rows if pick is None or r['name'].startswith(pick)]
CASES = [('V8 default', load(os.path.join(R12, 'grid_v8.json')), load(os.path.join(R14, 'grid14_v8_mix.json'))),
         ('V8 stock-like, 227.5 mm (8.96 in) shell', load(os.path.join(R14, 'grid14_stock.json')), load(os.path.join(R14, 'grid14_stock_mix.json'))),
         ('V8 open headers', load(os.path.join(R14, 'grid14_open.json')), load(os.path.join(R14, 'grid14_open_mix.json'))),
         ('660 twin, Stock quiet', load(os.path.join(R12, 'grid_bike_raw.json'), 'SQ'), load(os.path.join(R14, 'grid14_bike_sq_mix.json'))),
         ('660 twin, Moderate', load(os.path.join(R12, 'grid_bike_raw.json'), 'Moderate'), load(os.path.join(R14, 'grid14_bike_mod_mix.json'))),
         ('660 twin, Race', load(os.path.join(R12, 'grid_bike_raw.json'), 'Race'), load(os.path.join(R14, 'grid14_bike_race_mix.json')))]
def ext(L):
    if len(L) < 3: return None
    a, b, c = L[-3:]; d1, d2 = b - a, c - b
    if d1 * d2 <= 0: return None
    p = math.log2(d1 / d2)
    return (c + d2 / (2 ** p - 1), p) if p > 0.3 else None
for name, plain, mix in CASES:
    print(name)
    for lab, rows in (('no mixing', plain), ('Taylor mixing', mix)):
        rows = sorted(rows, key=lambda r: -r['dx']); dx = [r['dx'] for r in rows]
        for key in ('la_raw', 'la_12'):
            L = [r.get(key, r['la_page']) for r in rows]
            st = ', '.join('%+.2f' % (L[i + 1] - L[i]) for i in range(len(L) - 1)); e = ext(L)
            print('  %-14s %-7s %s | steps %s | %s' % (lab, key, ' / '.join('%g mm %.2f' % (d * 1000, v) for d, v in zip(dx, L)), st,
                  ('extrapolated %.2f (order %.2f), %+.2f over the %g mm reading' % (e[0], e[1], e[0] - L[dx.index(0.02)] if 0.02 in dx else e[0] - L[dx.index(0.005)], 20 if 0.02 in dx else 5)) if e else 'no extrapolation (the steps do not shrink)'))
