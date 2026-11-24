#!/usr/bin/env python3
"""Transfer-matrix (plane-wave, coupled-duct) targets for the perforated muffler cases C04, C05, C06.

Written 2026-11-24 for docs/RESEARCH_PERFORATE_TIME_DOMAIN_2026-11-24.md. Independent of web/index.html.

Theory (no mean flow, time factor exp(+i w t), k = w/c, rho0 c u written as w):
  N perforated tubes j (inner diameter d_j, specific perforate impedance zeta_j) inside one cavity of area
  S_c = pi/4 (D^2 - sum d_j^2) (thin walls, as Selamet, Easwaran and Falkowski 1999, eqs. 3-17):
    tube j : p_j'' + k^2 p_j - (4 i k / (d_j zeta_j)) (p_j - p_c) = 0
    cavity : p_c'' + k^2 p_c + sum_j (4 i k d_j / ((D^2 - sum d^2) zeta_j)) (p_j - p_c) = 0
  (Sullivan and Crocker 1978; Sullivan 1979; Munjal 1987 ch. 3.8; the page's calcAbsorb has the same two-duct form.)
  State y = [p_1..p_N, p_c, p_1'..p_N', p_c'], y' = B y, carried over each axial segment by expm(B l); unperforated
  segments have zero coupling. Momentum: w = rho0 c u = i p' / k.
  Perforate (Sullivan and Crocker 1978, as used by Selamet et al. 1999 eq. 68 and Dickey et al. 1998):
    zeta = [6e-3 + i k (t + 0.75 d_h)] / sigma
  Variant 'page': the page's perfZ with no packing: [0.006 + i k (t + 0.85 d_h F(sigma))] / sigma,
    F = mean of Ingard 1 - 0.7 sqrt(s) and Fok 1 - 1.41 sqrt(s) + 0.34 s^1.5 + 0.07 s^2.5.
  Boundary conditions: cavity rigid at its end plates / baffles (p_c' = 0); a tube end that opens into an end chamber
  goes through a plain length (remaining plain tube + baffle + end correction 0.425 d (1 - 1.25 d / D_eff), Ingard via
  Selamet 1999 eq. 40 / Dickey 1998 eq. 13) to the chamber's face, where the pressures are equal and the volume flows add
  into a closed chamber of length l_ch: A_ch w_in = A_ch i tan(k l_ch) p (Selamet 1999 eq. 37). Sealed tube end: w = 0.
  TL between equal inlet and outlet pipes: 20 log10 |(T11 + T12 + T21 + T22) / 2| with [p; w]_in = T [p; w]_out.

  'lumped' (C04 only): what the page's wave solver does today (wsndExt 'packed' / tl_cases.js perfSlices): the core pipe
  with n = round(L / 50 mm) side volumes, each a neck of area sigma pi d l_s, length t + 0.85 d_h and a volume of the
  annulus slice, no axial wave in the annulus, no linear resistance (only the solver's quadratic exit loss, nil at
  small amplitude). Shown to explain the 31.7 dB the solver gave at 690 Hz.

Usage: python3 -I perf_tmm.py [outdir]     (writes c04_tmm_target.csv, c05_tmm_target.csv, c06_tmm_target.csv,
       c07_tmm_packed_models.csv)
"""
import sys, os, json, math
import numpy as np
from scipy.linalg import expm

HERE = os.path.dirname(os.path.abspath(__file__))
CASES = os.path.dirname(HERE)


def zeta_sc(k, t, dh, s):
    return (6e-3 + 1j * k * (t + 0.75 * dh)) / s


def zeta_page(k, t, dh, s):
    F = ((1 - 0.7 * math.sqrt(s)) + (1 - 1.41 * math.sqrt(s) + 0.34 * s ** 1.5 + 0.07 * s ** 2.5)) / 2
    return (0.006 + 1j * k * (t + 0.85 * dh * F)) / s


def Bmat(k, d, D, zetas, do=None):
    """coupling matrix for N tubes (inner diameters d, outer do (porosity basis; default d), zetas or None for
    unperforated) + 1 cavity. Tube: p'' + k^2 p - 4 i k do / (d^2 zeta) (p - p_c); cavity area pi/4 (D^2 - sum do^2)."""
    N = len(d); n = N + 1
    do = do or d
    Dsq = D * D - sum(x * x for x in do)
    K = np.zeros((n, n), complex)   # p'' = K p
    for j in range(N):
        K[j, j] = -k * k
        if zetas[j] is not None:
            a = 4j * k * do[j] / (d[j] * d[j] * zetas[j])
            K[j, j] += a; K[j, N] -= a
            b = 4j * k * do[j] / (Dsq * zetas[j])
            K[N, j] -= b; K[N, N] += b
    K[N, N] += -k * k
    B = np.zeros((2 * n, 2 * n), complex)
    B[:n, n:] = np.eye(n)
    B[n:, :n] = K
    return B


def chain(k, d, D, segs, do=None):
    """segs: list of (length, [zeta_j or None]); returns F with y(L) = F y(0)"""
    n = len(d) + 1
    F = np.eye(2 * n, dtype=complex)
    for l, z in segs:
        if l > 0:
            F = expm(Bmat(k, d, D, z, do) * l) @ F
    return F


def T2(k, l):
    """[p; w]_left = T2(l) [p; w]_right for a plain tube of length l"""
    return np.array([[math.cos(k * l), 1j * math.sin(k * l)], [1j * math.sin(k * l), math.cos(k * l)]])


def end_corr(d, Deff):
    return 0.425 * d * (1 - 1.25 * d / Deff)


def tl_from(Ein, Eout, G):
    """solve [G; Ein] y0 = [0; e_i] for the two inlet basis states, map to the outlet, invert"""
    S = np.vstack([G, Ein])
    if S.shape[0] != S.shape[1]:
        raise RuntimeError('system %s' % (S.shape,))
    rhs = np.zeros((S.shape[0], 2), complex); rhs[-2, 0] = 1; rhs[-1, 1] = 1
    Y = np.linalg.solve(S, rhs)
    Mio = Eout @ Y                     # [p; w]_out = Mio [p; w]_in
    T = np.linalg.inv(Mio)
    return 20 * math.log10(abs(T[0, 0] + T[0, 1] + T[1, 0] + T[1, 1]) / 2)


def rows(n, F=None):
    """helpers returning row-selectors of p_j and w_j at x=0 (F None) or x=L (F given) as functions of y0"""
    I = np.eye(2 * n, dtype=complex)
    M = I if F is None else F
    return M


def concentric(f, c, d, D, L, t, dh, s, zf=zeta_sc, do=None, lpl=0.0):
    """do: tube outer diameter (porosity basis); lpl: unperforated length at each end inside the cavity"""
    k = 2 * math.pi * f / c
    F = chain(k, [d], D, [(lpl, [None]), (L - 2 * lpl, [zf(k, t, dh, s)]), (lpl, [None])], [do or d])
    n = 2
    I = np.eye(4, dtype=complex)
    w = lambda M, j: 1j / k * M[n + j]     # w = i p' / k
    G = np.array([I[n + 1], F[n + 1]])       # cavity p' = 0 at both ends
    Ein = np.array([I[0], w(I, 0)]); Eout = np.array([F[0], w(F, 0)])
    return tl_from(Ein, Eout, G)


def concentric_lumped(f, c, d, D, L, t, dh, s, rho=1.2):
    """the page's solver today: core pipe with lumped slice side branches (frequency-domain equivalent)"""
    k = 2 * math.pi * f / c; w_ = 2 * math.pi * f
    nsl = max(3, round(L / 0.05)); ls = L / nsl
    Aan = math.pi / 4 * (D * D - (d + 2 * t) ** 2); An = s * math.pi * d * ls; Le = t + 0.85 * dh
    S = math.pi * d * d / 4; Z0 = rho * c / S
    M = np.eye(2, dtype=complex)   # [p; v] volume velocity
    def pipe(l):
        return np.array([[math.cos(k * l), 1j * Z0 * math.sin(k * l)], [1j * math.sin(k * l) / Z0, math.cos(k * l)]])
    for q in range(nsl):
        Zb = 1j * w_ * rho * Le / An + 1 / (1j * w_ * Aan * ls / (rho * c * c))
        M = M @ pipe(ls / 2) @ np.array([[1, 0], [1 / Zb, 1]]) @ pipe(ls / 2)
    return 20 * math.log10(abs(M[0, 0] + M[0, 1] / Z0 + M[1, 0] * Z0 + M[1, 1]) / 2)


def three_pass(f, c, g, zf=zeta_sc):
    """g: d (tube ID), D (shell ID), la, lp, lb (plain/perforated/plain in the central cavity), tb (baffle),
    l_rec (right end chamber, tubes 1 and 2 open into it, tube 3 passes through), l_lec (left, tubes 2 and 3 open,
    tube 1 passes through), t, dh, s. Inlet tube 1 at x = 0, outlet tube 3 at x = L."""
    k = 2 * math.pi * f / c; d = g['d']; D = g['D']; ds = [d, d, d]
    z = zf(k, g['t'], g['dh'], g['s'])
    F = chain(k, ds, D, [(g['la'], [None] * 3), (g['lp'], [z] * 3), (g['lb'], [None] * 3)], [g.get('do', d)] * 3)
    n = 4; I = np.eye(8, dtype=complex)
    P = lambda M, j: M[j]; W = lambda M, j: 1j / k * M[n + j]
    A = math.pi * d * d / 4
    do = g.get('do', d)
    Arec = math.pi / 4 * (D * D - do * do); Alec = Arec      # one tube passes through each end chamber
    Deff = math.sqrt(D * D - do * do)
    de = end_corr(d, Deff); lm = g['tb'] + de
    # mouths: right end (x = L) through +lm: [p;w]_mouth = T2(-lm) [p;w]_L ; left end: [p;w]_mouth = T2(lm) [p;w]_0
    def mouthR(j):
        T = T2(k, -lm); return T[0, 0] * P(F, j) + T[0, 1] * W(F, j), T[1, 0] * P(F, j) + T[1, 1] * W(F, j)
    def mouthL(j):
        T = T2(k, lm); return T[0, 0] * P(I, j) + T[0, 1] * W(I, j), T[1, 0] * P(I, j) + T[1, 1] * W(I, j)
    p1, w1 = mouthR(0); p2, w2 = mouthR(1)
    G = [I[n + 3], F[n + 3],                                                 # cavity rigid at both baffles
         p1 - p2, A * w1 + A * w2 - Arec * 1j * math.tan(k * g['l_rec']) * p1]   # right end chamber
    q2, v2 = mouthL(1); q3, v3 = mouthL(2)
    G += [q2 - q3, -(A * v2 + A * v3) - Alec * 1j * math.tan(k * g['l_lec']) * q2]  # left end chamber
    Ein = np.array([P(I, 0), W(I, 0)]); Eout = np.array([P(F, 2), W(F, 2)])
    return tl_from(Ein, Eout, np.array(G))


def two_pass_cross(f, c, g, zf=zeta_sc):
    """inlet tube 1 sealed at x = L, outlet tube 2 sealed at x = 0, both perforated over lp, cavity rigid ends"""
    k = 2 * math.pi * f / c; d = g['d']; D = g['D']; ds = [d, d]
    z = zf(k, g['t'], g['dh'], g['s'])
    F = chain(k, ds, D, [(g['la'], [None] * 2), (g['lp'], [z] * 2), (g['lb'], [None] * 2)], [g.get('do', d)] * 2)
    n = 3; I = np.eye(6, dtype=complex)
    W = lambda M, j: 1j / k * M[n + j]
    G = np.array([I[n + 2], F[n + 2], W(F, 0), W(I, 1)])
    Ein = np.array([I[0], W(I, 0)]); Eout = np.array([F[1], W(F, 1)])
    return tl_from(Ein, Eout, G)


# ---------- packed annulus (C07, Kirby 2001 silencer A): frequency-domain packing model against the simplest model a
# time-domain line can carry ----------
def fibre_db(f, rho0, R):
    """the page's fibreProps (Delany-Bazley-type fit, Antebas et al.): normalised (km/k0, Zm/(rho0 c))"""
    X = f * rho0 / R
    Zm = complex(1 + 0.09534 * X ** -0.754, -0.08504 * X ** -0.732)
    km = complex(1 + 0.16 * X ** -0.577, -0.18897 * X ** -0.595)
    return km, Zm


def fibre_darcy(f, rho0, R, phi=0.95, alpha=1.0):
    """Darcy (Rayleigh / phenomenological) fluid, superficial velocity: (rho0 alpha/phi) du/dt + R u = -dp/dx,
    (phi/(rho0 c^2)) dp/dt = -du/dx (adiabatic). Normalised km^2 = alpha (1 - i X), km Zm = (alpha/phi)(1 - i X),
    X = phi R / (w rho0 alpha). This is what a time-domain annulus line with a momentum sink R u carries."""
    X = phi * R / (2 * math.pi * f * rho0 * alpha)
    km = np.sqrt(alpha * (1 - 1j * X))
    if km.imag > 0: km = -km
    KZ = (alpha / phi) * (1 - 1j * X)
    return km, KZ / km


def concentric_packed(f, c, rho0, d, do, D, L, t, dh, s, R, model):
    k = 2 * math.pi * f / c
    km, Zm = (fibre_db if model == 'db' else fibre_darcy)(f, rho0, R)
    KZ = km * Zm
    sF = ((1 - 0.7 * math.sqrt(s)) + (1 - 1.41 * math.sqrt(s) + 0.34 * s ** 1.5 + 0.07 * s ** 2.5)) / 2
    z = (0.006 + 1j * k * (t + 0.425 * dh * (1 + KZ) * sF)) / s       # the page's perfZ, fibre-backed (Antebas eqs. 32-34)
    Dsq = D * D - do * do
    a = 4j * k * do / (d * d * z); b = 4j * k * do / (Dsq * z) * KZ
    K = np.array([[-k * k + a, -a], [-b, -(k * km) ** 2 + b]])
    B = np.zeros((4, 4), complex); B[:2, 2:] = np.eye(2); B[2:, :2] = K
    F = expm(B * L); I = np.eye(4, dtype=complex)
    G = np.array([I[3], F[3]])
    Ein = np.array([I[0], 1j / k * I[2]]); Eout = np.array([F[0], 1j / k * F[2]])
    return tl_from(Ein, Eout, G)


def concentric_segmented(f, c, d, D, L, t, dh, s, nseg, do=None, lpl=0.0, rho=1.2):
    """Sullivan's segmentation (1979) = what a time-domain pair of lines coupled cell by cell does: core and annulus as
    plain ducts, the perforate lumped into nseg planes (one per cell, at each cell's middle), each passing a volume flow
    Q = (p1 - p2) / Z, Z = rho c zeta / (pi do dx). Annulus rigid at both ends. Converges to concentric() as nseg grows."""
    do = do or d; k = 2 * math.pi * f / c
    S1 = math.pi * d * d / 4; S2 = math.pi / 4 * (D * D - do * do); Z1 = rho * c / S1; Z2 = rho * c / S2
    def duct(l, Z):
        return np.array([[math.cos(k * l), 1j * Z * math.sin(k * l)], [1j * math.sin(k * l) / Z, math.cos(k * l)]])
    def pair(l):
        M = np.zeros((4, 4), complex); M[:2, :2] = duct(l, Z1); M[2:, 2:] = duct(l, Z2); return M
    Lp = L - 2 * lpl; dx = Lp / nseg; z = zeta_sc(k, t, dh, s); Zs = rho * c * z / (math.pi * do * dx)
    P = np.eye(4, dtype=complex)    # [p1, v1, p2, v2]_left = P [..]_right
    plane = np.eye(4, dtype=complex)
    # right-to-left: left side v1 = v1r + Q, v2 = v2r - Q, Q = (p1 - p2)/Zs (p continuous)
    plane[1, 0] += 1 / Zs; plane[1, 2] -= 1 / Zs; plane[3, 0] -= 1 / Zs; plane[3, 2] += 1 / Zs
    P = P @ pair(lpl)
    for q in range(nseg):
        P = P @ pair(dx / 2) @ plane @ pair(dx / 2)
    P = P @ pair(lpl)
    # unknowns at right end: p1r, v1r, p2r (v2r = 0); left: v2l = 0
    # left state = P @ [p1r, v1r, p2r, 0]; condition row 3 of left = 0
    A = P[:, [0, 1, 2]]
    # eliminate p2r: A[3] . x = 0 -> p2r = -(A30 p1r + A31 v1r)/A32
    T = np.zeros((2, 2), complex)
    for j in (0, 1):
        x = np.zeros(3, complex); x[j] = 1; x[2] = -(A[3, j]) / A[3, 2]
        left = A @ x
        T[0, j] = left[0]; T[1, j] = left[1]
    return 20 * math.log10(abs(T[0, 0] + T[0, 1] / Z1 + T[1, 0] * Z1 + T[1, 1]) / 2)


def chamberTL(m, l, f, c):
    return 10 * math.log10(1 + 0.25 * (m - 1 / m) ** 2 * math.sin(2 * math.pi * f / c * l) ** 2)


def extrema(fs, tl):
    out = []
    for i in range(1, len(fs) - 1):
        if tl[i] > tl[i - 1] and tl[i] >= tl[i + 1]: out.append(('peak', fs[i], round(tl[i], 1)))
        if tl[i] < tl[i - 1] and tl[i] <= tl[i + 1]: out.append(('trough', fs[i], round(tl[i], 1)))
    return out


def write(path, head, cols):
    with open(path, 'w') as fh:
        fh.write(','.join(head) + '\n')
        for r in zip(*cols):
            fh.write(','.join(('%g' % x) if isinstance(x, (int, float)) else str(x) for x in r) + '\n')


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else CASES
    rep = {}
    # ---------- self-checks (1) an almost closed perforate (sigma 1e-6) gives TL ~ 0; (2) a light, lossless perforate
    # (zeta = i k 0.01 m: a 10 mm mass layer, about 4 times lighter than C04's) approaches the plain expansion chamber of the
    # shell's diameter at low frequency (a fully transparent wall makes the exponentials too stiff to evaluate) ----------
    c = 343.0
    rep['selfcheck_closed_perforate_TL'] = [(f, round(concentric(f, c, 0.0508, 0.1015, 0.2572, 0.00079, 0.00249, 1e-6), 3)) for f in (200, 700, 1500)]
    rep['selfcheck_light_perforate_vs_chamber'] = [(f, round(concentric(f, c, 0.0508, 0.1015, 0.2572, 0, 0, 1, zf=lambda k, t, dh, s: 1j * k * 0.01), 2),
                                                    round(chamberTL((0.1015 / 0.0508) ** 2, 0.2572, f, c), 2)) for f in (100, 200, 300, 400, 500)]
    # ---------- C04 (Dickey et al. 1998 Table 2: d1 5.08, d2 10.15 / 7.62 cm, t 0.079 cm, dh 0.249 cm) ----------
    J = json.load(open(os.path.join(CASES, 'C04_concentric_tube_resonator_long_and_short.json')))
    c = 343.0   # room air (the paper gives no c for these figures; 343 m/s at 20 C assumed)
    fs = list(range(20, 3001, 10))
    # tube OD 5.08 cm (porosity basis, Dickey et al. 2000 Table I), wall 0.079 cm -> ID 4.922 cm; 0.36 cm unperforated
    # at each end inside the cavity (Dickey 2000 Table I, column lp, resonators 1 and 3)
    long_ = dict(d=0.04922, do=0.0508, D=0.1015, L=0.2572, t=0.00079, dh=0.00249, s=0.020, lpl=0.0036)
    short = dict(d=0.04922, do=0.0508, D=0.0762, L=0.0667, t=0.00079, dh=0.00249, s=0.037, lpl=0.0036)
    lump = dict(d=0.0508, D=0.1015, L=0.2572, t=0.00079, dh=0.00249, s=0.020)   # as tools/sound/snd6/tl_cases.js builds it
    Lsc = [concentric(f, c, **long_) for f in fs]
    Lpg = [concentric(f, c, **long_, zf=zeta_page) for f in fs]
    Llu = [concentric_lumped(f, c, **lump) for f in fs]
    Ssc = [concentric(f, c, **short) for f in fs]
    write(os.path.join(out, 'c04_tmm_target.csv'), ['f_Hz', 'TL_long_SC_dB', 'TL_long_pageZ_dB', 'TL_long_lumped_slices_today_dB', 'TL_short_SC_dB'],
          [fs, [round(x, 2) for x in Lsc], [round(x, 2) for x in Lpg], [round(x, 2) for x in Llu], [round(x, 2) for x in Ssc]])
    meas = J['measured']['long_resonator']
    rep['C04_long_at_measured'] = [(m['f_Hz'], m['value_dB'], round(concentric(m['f_Hz'], c, **long_), 1), round(concentric(m['f_Hz'], c, **long_, zf=zeta_page), 1), round(concentric_lumped(m['f_Hz'], c, **lump), 1)) for m in meas]
    rep['C04_long_SC_extrema'] = extrema(fs, Lsc)
    rep['C04_long_lumped_extrema'] = extrema(fs, Llu)
    rep['C04_short_SC_extrema'] = extrema(fs, Ssc)
    # slice Helmholtz frequency of today's lumped model (derived)
    g = lump; Le = g['t'] + 0.85 * g['dh']; Aan = math.pi / 4 * (g['D'] ** 2 - (g['d'] + 2 * g['t']) ** 2)
    rep['C04_lumped_slice_helmholtz_Hz'] = round(c / (2 * math.pi) * math.sqrt(g['s'] * math.pi * g['d'] / (Aan * Le)), 1)
    # ---------- C05 (Selamet, Easwaran, Falkowski 1999, Fig. 6 caption) ----------
    c = 343.7
    g5 = dict(d=0.0489, D=0.1651, la=0.02794, lp=0.27432, lb=0.02794, tb=0.0127, l_rec=0.150, l_lec=0.102, t=0.0008, dh=0.00234, s=0.045)
    g5b = dict(g5, l_rec=0.102, l_lec=0.150)
    fs5 = list(range(10, 1201, 5))
    A5 = [three_pass(f, c, g5) for f in fs5]; B5 = [three_pass(f, c, g5b) for f in fs5]
    P5 = [three_pass(f, c, g5, zf=zeta_page) for f in fs5]
    write(os.path.join(out, 'c05_tmm_target.csv'), ['f_Hz', 'TL_SC_rec150_lec102_dB', 'TL_SC_rec102_lec150_dB', 'TL_pageZ_rec150_lec102_dB'],
          [fs5, [round(x, 2) for x in A5], [round(x, 2) for x in B5], [round(x, 2) for x in P5]])
    J5 = json.load(open(os.path.join(CASES, 'C05_three_pass_selamet1999.json')))
    rep['C05_at_measured'] = [(m['f_Hz'], m['value_dB'], round(three_pass(m['f_Hz'], c, g5), 1), round(three_pass(m['f_Hz'], c, g5b), 1)) for m in J5['measured']['points']]
    rep['C05_extrema_rec150'] = extrema(fs5, A5)
    # ---------- C06 (Dickey, Selamet, Novak 1998): tubes OD 5.08, wall 0.08 -> ID 4.92 cm; casing 16.51; central
    # cavity 25.5 cm; baffles 1.27; end volumes 831 / 892 cm3; 400 holes 2.49 mm per tube, 4.8 %.
    c = 344.0
    d6, D6 = 0.0492, 0.1651
    Aend = math.pi / 4 * (D6 ** 2 - 0.0508 ** 2)          # one tube (OD) passes through each end chamber
    l831, l892 = 831e-6 / Aend, 892e-6 / Aend              # derived; Dickey et al. 2000 Table I prints 4.29 and 4.60 cm
    de = end_corr(d6, D6)
    l0 = 0.0444 - 2 * de                                   # Dickey 1998 eq. 14: l0 + 2 delta = 4.44 cm
    lpl = 0.0055                                           # Dickey 2000 Table I (lp, muffler 1): 0.55 cm; derived from l0 - tb: %.4f
    g6 = dict(d=d6, do=0.0508, D=D6, la=lpl, lp=0.2548 - 2 * lpl, lb=lpl, tb=0.0127, l_rec=0.0429, l_lec=0.0460, t=0.00081, dh=0.00249, s=0.048)
    g6b = dict(g6, l_rec=l892, l_lec=l831)
    fs6 = list(range(10, 1201, 5))
    A6 = [three_pass(f, c, g6) for f in fs6]; B6 = [three_pass(f, c, g6b) for f in fs6]
    T6 = [two_pass_cross(f, c, g6) for f in fs6]
    write(os.path.join(out, 'c06_tmm_target.csv'), ['f_Hz', 'TL_3pass_SC_dB', 'TL_3pass_SC_chambers_swapped_dB', 'TL_2pass_crossflow_SC_dB'],
          [fs6, [round(x, 2) for x in A6], [round(x, 2) for x in B6], [round(x, 2) for x in T6]])
    J6 = json.load(open(os.path.join(CASES, 'C06_three_pass_and_two_pass_dickey1998.json')))
    rep['C06_geometry_derived_vs_Dickey2000'] = dict(end_len_831_m=round(l831, 4), end_len_892_m=round(l892, 4), table_I=[0.0429, 0.0460], end_corr_m=round(de, 4), l0_m=round(l0, 4), plain_from_l0_m=round(l0 - 0.0127, 4), table_I_lp=0.0055, lp_m=round(g6['lp'], 4))
    rep['C06_3pass_at_measured'] = [(m['f_Hz'], m['value_dB'], round(three_pass(m['f_Hz'], c, g6), 1), round(three_pass(m['f_Hz'], c, g6b), 1)) for m in J6['measured']['three_pass']]
    rep['C06_2pass_at_measured'] = [(m['f_Hz'], m['value_dB'], round(two_pass_cross(m['f_Hz'], c, g6), 1)) for m in J6['measured']['two_pass_cross_flow']]
    rep['C06_3pass_extrema'] = extrema(fs6, A6)
    rep['C06_2pass_extrema'] = extrema(fs6, T6)
    # ---------- segmentation convergence (cells per perforate for a time-domain pair of lines) on C04 long ----------
    c = 343.0
    lg = {k_: v for k_, v in long_.items()}
    seg = {}
    for dxmm in (50, 25, 20, 10, 5):
        n = max(1, round((lg['L'] - 2 * lg['lpl']) / (dxmm / 1000)))
        seg[dxmm] = [round(concentric_segmented(m['f_Hz'], c, nseg=n, **lg), 1) for m in meas]
    seg['distributed'] = [round(concentric(m['f_Hz'], c, **long_), 1) for m in meas]
    seg['f_Hz'] = [m['f_Hz'] for m in meas]
    rep['C04_segmentation_convergence_by_cell_mm'] = seg
    # ---------- C07 Kirby 2001 silencer A: airway 74 mm, shell 152.4 mm, 315 mm, E-glass 30,716 Pa s/m2 (120 kg/m3),
    # porosity of the material 0.952, perforate 1 mm wall, 3.5 mm holes, 26.3 % open; M 0; c and rho of room air assumed
    c, rho0 = 343.0, 1.2
    g7 = dict(d=0.074, do=0.076, D=0.1524, L=0.315, t=0.001, dh=0.0035, s=0.263, R=30716.0)
    J7 = json.load(open(os.path.join(CASES, 'C07_dissipative_kirby2001.json')))
    rep['C07_A_M0_at_measured_db_vs_darcy'] = [(m['f_Hz'], m['value_dB'], round(concentric_packed(m['f_Hz'], c, rho0, model='db', **g7), 1),
        round(concentric_packed(m['f_Hz'], c, rho0, model='darcy', **g7), 1)) for m in J7['measured']['A_M0']]
    fs7 = list(range(50, 2501, 10))
    write(os.path.join(out, 'c07_tmm_packed_models.csv'), ['f_Hz', 'TL_DelanyBazley_type_dB', 'TL_Darcy_time_domain_form_dB'],
          [fs7, [round(concentric_packed(f, c, rho0, model='db', **g7), 2) for f in fs7], [round(concentric_packed(f, c, rho0, model='darcy', **g7), 2) for f in fs7]])
    print(json.dumps(rep, indent=1))


if __name__ == '__main__':
    main()
