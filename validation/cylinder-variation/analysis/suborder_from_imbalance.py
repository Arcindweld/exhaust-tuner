#!/usr/bin/env python3
"""Sub-firing orders produced by cylinder-to-cylinder and cycle-to-cycle differences in a pulse train.

Documentation/data only (Exhaust Tuner, docs/RESEARCH_CYLINDER_VARIATION_2026-11-24.md). Runs in about a second.
No engine physics: N identical pulses per 720 degree cycle, pulse i at crank angle theta_i with amplitude 1 + a_i
and time offset t_i (crank degrees). The line at cycle order k (k = 2 x crank order) is
    X_k = P(k) * sum_i (1 + a_i) exp(-j 2 pi k (theta_i + t_i) / 720)
P(k) (the pulse's own spectrum times the pipes' transfer) is taken as flat here, so every level printed is a SOURCE
pattern level relative to the firing line at equal P. The pipes then add their own tilt dH (dB at the sub-order minus
dB at the firing order); section 5 inverts with that tilt as an input.

Sections (each prints a table and writes a CSV next to this file, in ./results/):
 1. Random fixed spread (amplitude s.d. sigma_a, timing s.d. sigma_t): Monte Carlo vs the closed form
        E|X_k|^2 / |X_N|^2 = (sigma_a^2 + (2 pi k sigma_t / 720)^2) / N        (small spreads, k not a multiple of N)
    reported three ways: power mean over the N-1 sub-orders below the firing line, the median of the LOUDEST of them
    (what "firing order X dB above the loudest lower order" measures), and the 90th percentile of that loudest one.
 2. Systematic patterns, exact: one cylinder weak by delta -> every sub-order at 20 log10(delta / (N - delta)); the two
    cross-plane "follower" cylinders (90 deg after a bank neighbour) weak -> integer orders 1, 2, 3 only;
    a bank-to-bank amplitude offset on cross-plane V8 firing orders (tool presets) -> its own order pattern.
 3. Cross-plane V8 bank pattern: the per-bank pulse train (four pulses, 90/180/270/180 spacing) and which cylinders
    follow their bank neighbour by 90 degrees, for the five cross-plane orders in the tool.
 4. Cycle-to-cycle (random per firing, independent): the floor between lines, closed form
        noise power in bandwidth B / firing line power = sigma_c^2 * B / f_fire
    checked numerically on a 400-cycle train.
 5. Inversion: the amplitude spread (random, or one weak cylinder) needed for a given dominance D of the firing line
    over the loudest lower order, for pipe tilts dH = 0, +6, +12 dB; and the timing spread / path difference that
    would do the same at a given rpm.
"""
import csv, math, os
import numpy as np

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'results')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(20261124)

def even_angles(n):
    return np.arange(n) * 720.0 / n

def lines(amp, ang, kmax):
    """|X_k| for k = 1..kmax for one or many draws. amp, ang: (..., n)."""
    k = np.arange(1, kmax + 1)
    ph = np.exp(-2j * np.pi * k[:, None] * ang[..., None, :] / 720.0)
    return np.abs((amp[..., None, :] * ph).sum(-1))

def db(x):
    return 10 * np.log10(np.maximum(x, 1e-30))   # -300 dB floor: a line that is exactly zero prints as -300

def write(name, header, rows):
    with open(os.path.join(OUT, name), 'w', newline='') as f:
        w = csv.writer(f, lineterminator='\n'); w.writerow(header); w.writerows(rows)

# ---------------------------------------------------------------- 1. random fixed spread
def random_spread(n, sa, st, draws=4000):
    ang0 = even_angles(n)
    a = 1 + sa * rng.standard_normal((draws, n))
    t = ang0 + st * rng.standard_normal((draws, n))
    X = lines(a, t, n)                       # orders 1..n, n = firing
    fire = X[:, n - 1] ** 2
    sub = X[:, :n - 1] ** 2 / fire[:, None]   # sub-orders below the firing line
    pm = db(sub.mean())
    loud = db(sub.max(1))
    k = np.arange(1, n)
    closed = db(((sa ** 2 + (2 * np.pi * k * st / 720) ** 2) / n).mean())
    return pm, closed, np.median(loud), np.percentile(loud, 90)

rows = []
print('1. Random fixed per-cylinder spread: sub-orders below the firing line, dB re firing line (flat P)')
print(' N  sig_a%  sig_t deg | power-mean  closed-form | loudest: median  90th pct')
for n in (2, 4, 6, 8):
    for sa in (0.01, 0.02, 0.05, 0.10, 0.20, 0.40):
        for st in (0.0, 1.0, 3.0):
            pm, cf, lm, l90 = random_spread(n, sa, st)
            rows.append([n, round(100 * sa, 1), st, round(pm, 1), round(cf, 1), round(lm, 1), round(l90, 1)])
            if st in (0.0, 3.0):
                print(f'{n:2d}  {100*sa:5.1f}  {st:5.1f}     | {pm:7.1f}    {cf:7.1f}     | {lm:7.1f}  {l90:7.1f}')
write('random_spread.csv', ['n_cyl', 'amp_sd_pct', 'timing_sd_crank_deg', 'powermean_dB', 'closed_form_dB',
                            'loudest_median_dB', 'loudest_p90_dB'], rows)

# ---------------------------------------------------------------- 2. systematic patterns
print('\n2a. One cylinder weak by delta (exact: every sub-order at 20 log10(delta/(N-delta)))')
rows = []
for n in (2, 4, 6, 8):
    for d in (0.02, 0.05, 0.10, 0.20, 0.50, 1.00):
        a = np.ones(n); a[0] -= d
        X = lines(a, even_angles(n), n)
        num = db((X[:n - 1] ** 2).max() / X[n - 1] ** 2)
        ex = 20 * math.log10(d / (n - d))
        rows.append([n, round(100 * d), round(num, 1), round(ex, 1)])
        print(f' N={n} delta={100*d:5.0f}%  numeric {num:6.1f}  exact {ex:6.1f}')
write('one_weak_cylinder.csv', ['n_cyl', 'deficit_pct', 'numeric_dB', 'exact_dB'], rows)

V8 = {  # tool presets (web/index.html): order, banks
    'GM small-block / Chrysler 1-8-4-3-6-5-7-2': ([1, 8, 4, 3, 6, 5, 7, 2], [1, 3, 5, 7]),
    'GM LS/LT 1-8-7-2-6-5-4-3': ([1, 8, 7, 2, 6, 5, 4, 3], [1, 3, 5, 7]),
    'Ford 289/302 1-5-4-2-6-3-7-8': ([1, 5, 4, 2, 6, 3, 7, 8], [1, 2, 3, 4]),
    'Ford 351/5.0 EFI/4.6 1-3-7-2-6-5-4-8': ([1, 3, 7, 2, 6, 5, 4, 8], [1, 2, 3, 4]),
    'Ford Coyote 1-5-4-8-6-3-7-2': ([1, 5, 4, 8, 6, 3, 7, 2], [1, 2, 3, 4]),
}
print('\n2b. Bank-to-bank amplitude offset b (bank A +b/2, bank B -b/2), both banks summed at one point,')
print('    levels per crank order 0.5..3.5 re the firing line (order 4), dB; b = 10 %')
rows = []
b = 0.10
for name, (order, bankA) in V8.items():
    s = np.array([1 if c in bankA else -1 for c in order])
    a = 1 + 0.5 * b * s
    X = lines(a, even_angles(8), 8)
    lv = [round(db(X[k] ** 2 / X[7] ** 2), 1) for k in range(7)]
    pat = ''.join('A' if c in bankA else 'B' for c in order)
    rows.append([name, pat] + lv)
    print(f' {name:40s} {pat}  ' + ' '.join(f'{v:6.1f}' for v in lv))
write('bank_offset_v8.csv', ['firing_order', 'bank_sequence', 'o0.5', 'o1', 'o1.5', 'o2', 'o2.5', 'o3', 'o3.5'], rows)

print('\n2c. Cross-plane "follower" penalty: the two cylinders that fire 90 deg after a bank neighbour weak by delta')
print('    (both banks summed); levels per crank order 0.5..3.5 re order 4, dB')
rows = []
for name, (order, bankA) in V8.items():
    fol = []
    for inb in (lambda c: c in bankA, lambda c: c not in bankA):
        idx = [i for i, c in enumerate(order) if inb(c)]
        fol += [order[idx[(j + 1) % 4]] for j in range(4) if (idx[(j + 1) % 4] - idx[j]) % 8 == 1]
    for d in (0.05, 0.10):
        a = np.array([1 - d if c in fol else 1.0 for c in order])
        X = lines(a, even_angles(8), 8)
        lv = [round(db(X[k] ** 2 / X[7] ** 2), 1) for k in range(7)]
        rows.append([name, ' '.join(map(str, fol)), round(100 * d)] + lv)
        print(f' {name:40s} followers {fol} delta {100*d:3.0f}%  ' + ' '.join(f'{v:6.1f}' for v in lv))
write('follower_penalty_v8.csv', ['firing_order', 'follower_cylinders', 'deficit_pct', 'o0.5', 'o1', 'o1.5', 'o2', 'o2.5',
                                  'o3', 'o3.5'], rows)

# ---------------------------------------------------------------- 3. cross-plane bank pattern
print('\n3. Cross-plane V8: per-bank firing gaps and the cylinders that fire 90 deg after a bank neighbour')
rows = []
for name, (order, bankA) in V8.items():
    for bank_name, inb in (('A', lambda c: c in bankA), ('B', lambda c: c not in bankA)):
        idx = [i for i, c in enumerate(order) if inb(c)]
        cyl = [order[i] for i in idx]
        gaps = [((idx[(j + 1) % 4] - idx[j]) % 8) * 90 for j in range(4)]
        follow90 = [cyl[(j + 1) % 4] for j in range(4) if gaps[j] == 90]
        lead90 = [cyl[j] for j in range(4) if gaps[j] == 90]
        # single bank train, four equal pulses at its own crank angles: lines re that bank's order-4 line
        ang = np.array([i * 90.0 for i in idx])
        X = lines(np.ones(4), ang, 8)
        lv = [round(db(X[k] ** 2 / max(X[7] ** 2, 1e-30)), 1) for k in range(8)]
        rows.append([name, bank_name, '-'.join(map(str, cyl)), '/'.join(map(str, gaps)),
                     ' '.join(map(str, lead90)) + ' -> ' + ' '.join(map(str, follow90))] + lv)
        print(f' {name:40s} bank {bank_name}: {"-".join(map(str,cyl)):8s} gaps {"/".join(map(str,gaps)):15s} '
              f'90-deg pair {lead90}->{follow90}  orders 0.5..4: ' + ' '.join(f'{v:5.1f}' for v in lv))
write('crossplane_bank_trains.csv', ['firing_order', 'bank', 'bank_sequence', 'gaps_deg', '90deg_pairs_lead->follow',
                                     'o0.5', 'o1', 'o1.5', 'o2', 'o2.5', 'o3', 'o3.5', 'o4'], rows)

# ---------------------------------------------------------------- 4. cycle-to-cycle floor
print('\n4. Cycle-to-cycle independent spread sigma_c: floor between lines (narrow pulses, 400 cycles)')
rows = []
n, cycles, spc = 8, 400, 720           # samples per cycle = 1 per crank degree
for sc in (0.02, 0.05, 0.10):
    L = cycles * spc
    x = np.zeros(L)
    pos = (np.arange(cycles * n) * (spc // n))
    x[pos] = 1 + sc * rng.standard_normal(cycles * n)
    S = np.abs(np.fft.rfft(x)) ** 2
    df_cyc = 1.0 / cycles              # bin width in cycle orders
    fire_bin = int(round(n / df_cyc))
    line = S[fire_bin]
    # floor: median of bins away from any cycle-order line
    k = np.arange(len(S)); offline = (k % int(round(1 / df_cyc))) != 0
    floor = np.mean(S[offline][1:fire_bin * 2])
    # closed form per bin: sigma_c^2 * B / f_fire with B = one bin (df_cyc cycle orders), f_fire = n cycle orders
    cf = db(sc ** 2 * df_cyc / n)
    num = db(floor / line)
    integ = db(sc ** 2)                 # integrated over one firing-frequency band
    rows.append([n, round(100 * sc), round(num, 1), round(cf, 1), round(integ, 1)])
    print(f' sigma_c={100*sc:4.0f}%  floor per bin (B = f_cycle/400) numeric {num:6.1f} closed {cf:6.1f} dB; '
          f'integrated over a band one firing-frequency wide {integ:6.1f} dB re firing line')
write('cycle_floor.csv', ['n_cyl', 'sigma_c_pct', 'floor_per_bin_numeric_dB', 'floor_per_bin_closed_dB',
                          'floor_integrated_over_f_fire_dB'], rows)
print('   1 Hz analysis bandwidth: floor = 10 log10(sigma_c^2 * 1 Hz / f_fire). Example V8 3000 rpm (f_fire 200 Hz),'
      f' sigma_c 5 %: {db(0.05**2*1/200):.1f} dB per 1 Hz bin')

# ---------------------------------------------------------------- 5. inversion
print('\n5. Needed spread for a dominance D (firing line minus loudest lower order), pipe tilt dH')
rows = []
def loud_median_factor(n, draws=6000):
    # loudest of the n-1 sub-orders, median, for unit sigma_a (power re sigma^2/n)
    a = 1 + 0.01 * rng.standard_normal((draws, n))
    X = lines(a, np.broadcast_to(even_angles(n), (draws, n)), n)
    sub = X[:, :n - 1] ** 2 / X[:, n - 1:n] ** 2
    return np.median(sub.max(1)) / (0.01 ** 2 / n)
for n in (4, 6, 8):
    g = loud_median_factor(n)
    for D in (-3, 0, 3, 11, 15, 19, 30):
        for dH in (0, 6, 12):
            # loudest sub-order re firing (dB) = -D ; source part = -D - dH
            src = 10 ** ((-D - dH) / 10)
            sa = math.sqrt(src * n / g)
            r = src ** 0.5                   # one weak cylinder: delta/(n-delta) = r
            dl = n * r / (1 + r)
            dls = round(100 * dl, 1) if dl <= 1 else 'impossible (>100 %: more than a dead cylinder)'
            rows.append([n, D, dH, round(100 * sa, 1), dls])
            if dH in (0, 12):
                print(f' N={n} D={D:4d} dB tilt {dH:2d}: random sigma_a {100*sa:7.1f} %   or one cylinder short by {dls}')
write('inversion.csv', ['n_cyl', 'dominance_dB', 'pipe_tilt_dB', 'random_amp_sd_pct_needed', 'one_weak_deficit_pct_needed'], rows)

print('\n5b. Path (timing) differences: sub-order level at order k from a pulse arriving dL later (one cylinder),')
print('    sound speed 550 m/s assumed; equivalent to a time offset dt = dL / c')
rows = []
for n in (4, 8):
    for rpm in (800, 3000, 6000):
        for dL_mm in (25, 50, 100, 300):
            dt_deg = dL_mm / 1000 / 550 * rpm / 60 * 360
            ang = even_angles(n).copy(); ang[0] += dt_deg
            X = lines(np.ones(n), ang, n)
            lv = db((X[:n - 1] ** 2).max() / X[n - 1] ** 2)
            rows.append([n, rpm, dL_mm, round(dL_mm / 25.4, 2), round(dt_deg, 2), round(lv, 1)])
            print(f' N={n} {rpm:5d} rpm  one path {dL_mm:3d} mm ({dL_mm/25.4:4.1f} in) longer = {dt_deg:5.2f} crank deg -> loudest sub-order {lv:6.1f} dB')
write('path_offset.csv', ['n_cyl', 'rpm', 'extra_path_mm', 'extra_path_in', 'offset_crank_deg', 'loudest_suborder_dB'], rows)
