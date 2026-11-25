"""bandil.py (round eleven, item 1; the silencer-floor brief's change 1) - the modelled Stock quiet can's loss band by band
at the test point (0.5 m, 45 deg, two-ray ground, A-weighted contributions), from tools/sound/r11/results/bc_set1.json:
  open headers - can run  (the whole system's insertion loss against the open headers)
  line, no can - can run  (the can's own: the same line with the can replaced by pipe of its length)
beside the brief's bound (docs/RESEARCH_SILENCER_FLOOR_2026-11-25.md 3.4: Kirby 2001 silencer A, 5.75 L, measured cold 6 / 16 /
25 / 31 dB at 250 / 500 / 750 / 1,000 Hz, hot-shifted to about 3 / 9.7 / 22.7 / 31 dB at 250 / 500 / 1,000 / 1,500 Hz).
Also a sensitivity, NOT a model: the can run's bands if the can's own loss were held to that bound (log-f interpolation, held
at 31 dB above 1.5 kHz), and if it were held to the bound only above the can's first cross mode (1.84 c / (pi D)).
  python3 tools/sound/r11/bandil.py > tools/sound/r11/results/bandil.json"""
import json, math, os
H = os.path.dirname(os.path.abspath(__file__))
R = {r['name']: r for r in json.load(open(os.path.join(H, 'results', 'bc_set1.json')))}
op, ln, cn = R['open headers'], R['line, no can'], R['base']
bands = cn['bands']
e = lambda L: 10 ** (L / 10) if L > -200 else 0.0
dB = lambda x: 10 * math.log10(x) if x > 0 else -300.0
oct_c = [125, 250, 500, 1000, 2000, 4000]
def octs(r):
    out = []
    for c in oct_c:
        s = sum(e(L) for f, L in zip(bands, r['bandsA']) if c / math.sqrt(2) <= f < c * math.sqrt(2))
        out.append(round(dB(s), 1))
    return out
O, L_, C = octs(op), octs(ln), octs(cn)
pts = [(250, 3.0), (500, 9.7), (1000, 22.7), (1500, 31.0)]
def bound(f):
    if f <= pts[0][0]: return pts[0][1] * (f / pts[0][0])  # below 250 Hz: falling with f (an extrapolation, stated)
    if f >= pts[-1][0]: return pts[-1][1]
    for (f0, a0), (f1, a1) in zip(pts, pts[1:]):
        if f0 <= f <= f1: return a0 + (a1 - a0) * math.log(f / f0) / math.log(f1 / f0)
T = cn['Tgas']; c = math.sqrt(1.35 * 287 * T); D = cn['mufDims']['D'] / 1000; fco = 1.84 * c / (math.pi * D)
cap_all = cap_hi = 0.0; rows = []
for f, Lo, Ll, Lc in zip(bands, op['bandsA'], ln['bandsA'], cn['bandsA']):
    il_can = Ll - Lc if Ll > -200 and Lc > -200 else None
    b = bound(f)
    Lc_all = max(Lc, Ll - b) if il_can is not None else Lc
    Lc_hi = max(Lc, Ll - b) if (il_can is not None and f > fco) else Lc
    cap_all += e(Lc_all); cap_hi += e(Lc_hi)
    rows.append({'f': f, 'open': Lo, 'line': Ll, 'can': Lc, 'il_system': round(Lo - Lc, 1) if Lc > -200 else None, 'il_can': round(il_can, 1) if il_can is not None else None, 'bound': round(b, 1)})
out = {'note': __doc__.split('\n')[0], 'Tgas_K': T, 'shell_mm': round(D * 1000, 1), 'cross_mode_Hz': round(fco), 'oct_c': oct_c,
       'oct_open': O, 'oct_line': L_, 'oct_can': C, 'oct_il_system': [round(a - b, 1) for a, b in zip(O, C)], 'oct_il_can': [round(a - b, 1) for a, b in zip(L_, C)],
       'la_open': op['la_all'], 'la_line': ln['la_all'], 'la_can': cn['la_all'],
       'la_can_if_held_to_bound_everywhere': round(dB(cap_all), 1), 'la_can_if_held_above_cross_mode': round(dB(cap_hi), 1), 'thirds': rows}
print(json.dumps(out, indent=1))
