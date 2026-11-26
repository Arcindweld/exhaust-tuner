# gridsum13.py (round thirteen, item 3f): the bike stationary hold's grid share from all three cans, Richardson from 5 / 2.5 /
# 1.25 mm (round twelve's 10 / 5 / 2.5 mm runs, tools/sound/r12/results/grid_bike_raw.json and grid_bike_125.json; this round's
# Moderate and Race at 1.25 mm, results/grid_bike_mod125.json, grid_bike_race125.json; the panel's hold, unrounded).
#   python3 tools/sound/r13/gridsum13.py > tools/sound/r13/results/gridsum13.txt
import json, math, os
H = os.path.dirname(os.path.abspath(__file__)); R12 = os.path.join(H, '..', 'r12', 'results')
raw = {r['name']: r['la_raw'] for r in json.load(open(os.path.join(R12, 'grid_bike_raw.json')))}
for f, d in [(os.path.join(R12, 'grid_bike_125.json'), None), (os.path.join(H, 'results', 'grid_bike_mod125.json'), None), (os.path.join(H, 'results', 'grid_bike_race125.json'), None)]:
    for r in json.load(open(f)): raw[r['name']] = r['la_raw']
for can in ['SQ', 'Moderate', 'Race']:
    L = [raw[can + ' ' + s] for s in ['10 mm', '5 mm', '2.5 mm', '1.25 mm']]
    d1, d2, d3 = L[1] - L[0], L[2] - L[1], L[3] - L[2]
    p = math.log2(d2 / d3) if d2 > 0 and d3 > 0 else float('nan')
    ext = L[3] + d3 / (2 ** p - 1) if p > 0 else float('nan')
    print('%s: 10 / 5 / 2.5 / 1.25 mm %.2f / %.2f / %.2f / %.2f dB(A); steps +%.2f, +%.2f, +%.2f; order from the three finest %.2f; extrapolated %.2f, +%.2f over the 5 mm reading' % (can, *L, d1, d2, d3, p, ext, ext - L[1]))
