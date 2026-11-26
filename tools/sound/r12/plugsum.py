# plugsum.py (round twelve, item 1) - where the plug muffler's old solve broke, from results/plug12.json: for each porosity and
# perforate length (each half, inches), packed (100 kg/m3) and bare, the lowest frequency over the sweep (all tubes, shells, gas
# temperatures and flows) at which the old solve was not finite or differed from the modal solve by more than 0.1 dB, and the
# largest difference there; and what the Mufflers tab showed at the break (0 dB, the 40 dB cap, or a wrong finite value).
#   python3 tools/sound/r12/plugsum.py > tools/sound/r12/results/plugsum.txt
import json, collections, os
d = json.load(open(os.path.join(os.path.dirname(__file__), 'results', 'plug12.json')))
FS = d['FS']
rows = collections.defaultdict(lambda: [None, 0, 0, 0])   # lowest break f, worst |diff|, cases broken, cases
for c, a in zip(d['before'], d['after']):
    if c.get('err') or a.get('err'): continue
    p = c['p']; k = (p['rho'], round(p['sigma'] * 100), round(p['lperf'] / 25.4, 1)); r = rows[k]; r[3] += 1; hit = False
    for f, o, n in zip(FS, c['raw'], a['raw']):
        bad = not isinstance(o, (int, float)) or abs(o - n) > 0.1
        if bad:
            hit = True; r[0] = f if r[0] is None else min(r[0], f)
            r[1] = max(r[1], 999 if not isinstance(o, (int, float)) else abs(o - n))
    if hit: r[2] += 1
lens = sorted(set(k[2] for k in rows))
print('plug muffler, old solve against the modal solve: lowest frequency (Hz) where the old solve broke / worst difference (dB, 999 = not finite) / cases broken of cases')
print('perforate length each half, in: ' + ' | '.join(str(l) + ' (' + str(round(l * 25.4)) + ' mm)' for l in lens))
for rho in (0, 100):
    print('\n' + ('bare' if rho == 0 else 'packed 100 kg/m3'))
    for por in (5, 10, 15, 20, 25, 30, 35, 40):
        cells = []
        for l in lens:
            r = rows.get((rho, por, l))
            cells.append('-' if not r else ('ok (0/' + str(r[3]) + ')' if r[0] is None else str(round(r[0])) + ' Hz / ' + str(round(r[1], 1)) + ' / ' + str(r[2]) + ' of ' + str(r[3])))
        print(str(por) + ' %: ' + ' | '.join(cells))
sh = collections.Counter('not finite (shown as the 40 dB cap)' if x['why'] == 'not finite' else ('shown as 0 dB' if x['shownOld'] == 0 else ('shown at the cap' if x['shownOld'] == 40 else 'a wrong finite value')) for x in d['broken'])
print('\nat the first break, what the Mufflers tab showed: ' + ', '.join(k + ' ' + str(v) for k, v in sh.items()) + ' (of ' + str(d['nBroken']) + ' broken cases out of ' + str(d['nCases']) + ')')
print('modal solve: cases with a value not finite or negative: ' + str(d['newNotFiniteOrNegative']) + '; calcAbsorb bit-identical on both pages over ' + str(d['nAbsorb']) + ' cans: ' + str(d['absorbBitIdentical']))
print('finite-difference check (400 / 800 cells, Richardson) against the old and the modal solve, dB:')
for x in d['fd']:
    p = x['p']; print('  tube %.1f in, shell %.1f in, shell %.0f in long, perforate %.1f in each, %d %% open, packing %d, %d C, %d Hz: old %.3f, modal %.4f, finite difference %.4f (modal - FD %.4f)' % (p['dpipe'] / 25.4, p['dsh'] / 25.4, p['lch'] / 25.4, p['lperf'] / 25.4, round(p['sigma'] * 100), p['rho'], p['tC'], x['f'], x['old'], x['modal'], x['richardson'], x['modal'] - x['richardson']))
print('catalogue straight-through parts used for the ranges: ' + json.dumps(d['cat']))
