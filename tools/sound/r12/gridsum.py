# gridsum.py (round twelve, item 3) - the stationary reading against the cell size, and Richardson-style extrapolation from
# the three finest grids of each case (observed order p = log2((L1 - L2) / (L2 - L3)); L_inf = L3 + (L3 - L2) / (2^p - 1),
# only when the increments shrink, p > 0.3); the panel's hold level (legalSpl / legalLevel, la_raw) from grid12.js.
#   python3 tools/sound/r12/gridsum.py > tools/sound/r12/results/gridsum.txt
import json, math, os
R = os.path.join(os.path.dirname(__file__), 'results'); rows = []
for f in ('grid_bike_raw.json', 'grid_bike_125.json', 'grid_v8.json', 'grid_v8stock.json'):
    rows += json.load(open(os.path.join(R, f)))
cases = {}
for r in rows:
    n = r['name'].rsplit(' ', 2)[0]; cases.setdefault(n, {})[r['dx']] = (r.get('la_raw', r['la_page']), r['secs'])
for n, v in cases.items():
    dxs = sorted(v, reverse=True); L = [v[d][0] for d in dxs]
    print(n + ': ' + ', '.join('%g mm %.2f dB(A) (%d s)' % (d * 1000, v[d][0], v[d][1]) for d in dxs))
    for i in range(len(dxs) - 2):
        a, b, c = L[i:i + 3]; d1, d2 = b - a, c - b; p = math.log2(d1 / d2) if d1 * d2 > 0 else float('nan')
        ext = c + d2 / (2 ** p - 1) if p == p and p > 0.3 else float('nan')
        print('   %g/%g/%g mm: steps %+.2f, %+.2f dB; observed order %s; extrapolated %s' % (dxs[i] * 1000, dxs[i + 1] * 1000, dxs[i + 2] * 1000, d1, d2, ('%.2f' % p) if p == p else 'none (the steps do not shrink)', ('%.2f dB(A), %+.2f over the %g mm reading, %+.2f over the %g mm' % (ext, ext - c, dxs[i + 2] * 1000, ext - b, dxs[i + 1] * 1000)) if ext == ext else 'not possible'))
