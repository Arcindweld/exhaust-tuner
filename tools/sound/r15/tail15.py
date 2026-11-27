# tail15.py (round fifteen, item 1a) - the street panel's hold split at the 20 mm grid's limit, and whether a 20 mm run's own
# spectrum predicts what a 5 mm run adds above that limit.
# Data: grid15.js (results/grid15_20.json; grid15_5mdx.json, the 5 mm runs read to their own limit; grid15_5.json, the same read as
# grids 12 and 14 read them, cut at the 20 mm limit, a fault of those scripts): the panel's own hold by harmonic (legalLevel's rows: half order o, f Hz,
# L dB at the test point with the two-ray ground term g), no load at 3,750 RPM, five V8 systems, each on 20 and 5 mm cells.
# Measured (5 mm): E_lo the A-weighted energy of the harmonics the 20 mm run also resolves (f <= its last harmonic), E_hi the rest
# (to the 5 mm run's own limit, about 11 kHz); the tail's share of the reading 10 log10((E_lo + E_hi) / E_lo).
# Predicted from the 20 mm run alone (the ground term taken off before, put back after, at each harmonic; A-weighting after):
#   S  the slope of its last resolved octave against the one before (octave band levels), carried on per octave to the 5 mm limit;
#   N  a 1/n roll-off of the harmonics' amplitude (a steepened wave: -6 dB an octave a harmonic) from the octave below the last
#      resolved one (flim/4 to flim/2, under the grid's own roll-off: the scheme takes 0.25 to 1 dB off 1 kHz over 3 m on 20 mm
#      cells, 3 to 11 dB off 2 kHz, tools/sound/r13/results/scheme_pipe.json);
#   N2 the same 1/n roll-off from the last resolved octave itself (the grid's roll-off left in).
# Rule (the brief): a method is used only if it lands within 1 dB of the 5 mm run's high band (10 log10 E_hi) on every system.
#   python3 tools/sound/r15/tail15.py > tools/sound/r15/results/tail15.txt   (and results/tail15.json)
import json, math, os
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, 'results')
def aw(f):
    f2 = f * f; return 20 * math.log10(12194 ** 2 * f2 * f2 / ((f2 + 20.6 ** 2) * math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))) + 2.0
def tworay(f, h, d=0.5):
    Hh = max(0.2, h); r2 = math.hypot(d, 2 * Hh); k = 2 * math.pi * f / 343.0; g = d / r2; ph = k * (r2 - d)
    return 20 * math.log10(math.hypot(1 + g * math.cos(ph), g * math.sin(ph)))
def e(L): return 10 ** (L / 10)
def db(E): return 10 * math.log10(E) if E > 0 else -300.0
def key(n): return n.replace(' 20 mm', '').replace(' 5 mm', '')
A = {key(r['name']): r for r in json.load(open(os.path.join(R, 'grid15_20.json')))}
B = {}
try: B = {key(r['name']): r for r in json.load(open(os.path.join(R, 'grid15_5mdx.json')))}   # the 5 mm runs with their own cells' limit (MDX=1)
except Exception: pass
B0 = {key(r['name']): r for r in json.load(open(os.path.join(R, 'grid15_5.json')))}   # the same runs cut at the 20 mm limit, as grid12/14 read them
NAMES = {'V8 default': 'default V8 (chambered can)', 'V8 stock-like 227.5': 'stock-like V8 (converters, resonator, three-pass)', 'open headers': 'open headers',
         'V8 straight pipe': 'default V8, converter and no muffler', 'V8 packed straight-through': 'default V8, packed straight-through can'}
out = []
CUTS = (('the 20 mm limit', 1.0), ('half of it', 0.5), ('a quarter of it', 0.25))
for k, a in A.items():
    rows20 = a['panel']['rows']; h = a['panel']['h']; f20 = max(r[1] for r in rows20); df = rows20[0][1]
    b = B.get(k); f5 = max(r[1] for r in b['panel']['rows']) if b else 11218.75
    E20 = sum(e(r[2] + aw(r[1])) for r in rows20)
    row = {'system': NAMES.get(k, k), 'f20_Hz': round(f20), 'f5_Hz': round(f5), 'reading20_dBA': round(db(E20), 2), 'cuts': []}
    if k in B0: row['reading5_cut_at_20mm_limit_dBA'] = round(db(sum(e(r[2] + aw(r[1])) for r in B0[k]['panel']['rows'])), 2)
    if b: row['reading5_dBA'] = round(db(sum(e(r[2] + aw(r[1])) for r in b['panel']['rows'])), 2)
    for lab, fr in CUTS:
        fc = f20 * fr
        def band(lo, hi): return sum(e(r[2] - r[3]) for r in rows20 if lo < r[1] <= hi + 1e-6)
        def nh(lo, hi): return sum(1 for r in rows20 if lo < r[1] <= hi + 1e-6)
        Eb1, Eb0 = band(fc / 2, fc), band(fc / 4, fc / 2); s = db(Eb1) - db(Eb0)
        per1, per0 = Eb1 / nh(fc / 2, fc), Eb0 / nh(fc / 4, fc / 2); fc1, fc0 = fc / math.sqrt(2), fc / (2 * math.sqrt(2))
        fs = [r[1] for r in (b['panel']['rows'] if b else []) if r[1] > fc + 1e-6] or [fc + df * i for i in range(1, int(round((f5 - fc) / df)) + 1)]
        def pred(Lh): return db(sum(e(Lh(f) + tworay(f, h) + aw(f)) for f in fs))
        P = {'S': pred(lambda f: db(per1) + (s - 3) * math.log2(f / fc1)), 'N': pred(lambda f: db(per0) - 6 * math.log2(f / fc0)), 'N2': pred(lambda f: db(per1) - 6 * math.log2(f / fc1))}
        Elo20 = sum(e(r[2] + aw(r[1])) for r in rows20 if r[1] <= fc + 1e-6)
        c = {'cut': lab, 'fc_Hz': round(fc), 'octaveSlope_dB': round(s, 2), 'pred_above_dBA': {m: round(v, 2) for m, v in P.items()},
             'pred_reading_dBA': {m: round(db(Elo20 + e(v)), 2) for m, v in P.items()}}
        if b:
            rows5 = b['panel']['rows']; Elo = sum(e(r[2] + aw(r[1])) for r in rows5 if r[1] <= fc + 1e-6); Ehi = sum(e(r[2] + aw(r[1])) for r in rows5 if r[1] > fc + 1e-6)
            c.update({'lo5_dBA': round(db(Elo), 2), 'lo20_dBA': round(db(Elo20), 2), 'hi5_dBA': round(db(Ehi), 2), 'hi20_dBA': round(db(E20 - Elo20), 2) if E20 > Elo20 else None,
                      'share_above_in_5mm_dB': round(db(Elo + Ehi) - db(Elo), 2), 'err_dB': {m: round(v - db(Ehi), 2) for m, v in P.items()}})
        row['cuts'].append(c)
    out.append(row)
json.dump({'rpm': 3750, 'rows': out}, open(os.path.join(R, 'tail15.json'), 'w'), indent=1)
for r in out:
    print('%s: 20 mm reading %.2f dB(A) (limit %d Hz); 5 mm %s dB(A) (read to the 20 mm limit as grids 12 and 14 did: %s)' % (r['system'], r['reading20_dBA'], r['f20_Hz'], r.get('reading5_dBA'), r.get('reading5_cut_at_20mm_limit_dBA')))
    for c in r['cuts']:
        print('  above %s (%d Hz): 5 mm %s dB(A) (20 mm %s); below it 5 mm %s, 20 mm %s; predicted from the 20 mm run S / N / N2 %s, error %s' % (c['cut'], c['fc_Hz'], c.get('hi5_dBA'), c.get('hi20_dBA'), c.get('lo5_dBA'), c.get('lo20_dBA'), c['pred_above_dBA'], c.get('err_dB')))
for lab, _ in CUTS:
    ok = {m: bool([r for r in out if 'err_dB' in r['cuts'][0]]) and all(abs(c['err_dB'][m]) <= 1.0 for r in out for c in r['cuts'] if c['cut'] == lab and 'err_dB' in c) for m in ('S', 'N', 'N2')}
    print('above %s: within 1 dB on every system with a 5 mm run: %s' % (lab, ok))
