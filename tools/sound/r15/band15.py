# band15.py (round fifteen, item 1) - where in the band the 20 to 5 mm rise of the street panel's hold sits (no mixing; the panel's own
# harmonics, A-weighted, at the test point): below 750 Hz (the first 24 half orders at 3,750 RPM: the carried slugs, round thirteen),
# 750 Hz to 1.5 kHz, and 1.5 kHz to the 20 mm cells' limit (where the scheme's own loss of sound waves grows: 3 to 11 dB over 3 m at
# 2 kHz on 20 mm cells, tools/sound/r13/results/scheme_pipe.json). grid15_20.json against grid15_5mdx.json (and grid15_5.json for
# the packed can, which was not rerun: below the limit the two are the same run).   python3 tools/sound/r15/band15.py > results/band15.txt
import json, math, os
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, 'results')
def aw(f):
    f2 = f * f; return 20 * math.log10(12194 ** 2 * f2 * f2 / ((f2 + 20.6 ** 2) * math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))) + 2.0
k = lambda n: n.replace(' 20 mm', '').replace(' 5 mm', '')
A = {k(r['name']): r for r in json.load(open(os.path.join(R, 'grid15_20.json')))}
B = {k(r['name']): r for r in json.load(open(os.path.join(R, 'grid15_5.json')))}
B.update({k(r['name']): r for r in json.load(open(os.path.join(R, 'grid15_5mdx.json')))})
def band(r, lo, hi): return 10 * math.log10(sum(10 ** ((x[2] + aw(x[1])) / 10) for x in r['panel']['rows'] if lo < x[1] <= hi + 1e-6) + 1e-30)
print('system | band | 20 mm dB(A) | 5 mm dB(A) | rise dB')
for n in A:
    f20 = max(x[1] for x in A[n]['panel']['rows'])
    for lo, hi in ((0, 750), (750, 1500), (1500, f20)):
        a, b = band(A[n], lo, hi), band(B[n], lo, hi); print('%s | %d-%d Hz | %.2f | %.2f | %+.2f' % (n, lo, hi, a, b, b - a))
