#!/usr/bin/env python3
"""Reproduce the comparison tables of docs/SOURCE_CHECK_TIP_AND_ORIFICE_2026-11-24.md.

Standard library only; runs in well under a second:  python3 tip_orifice_check.py
Every formula is labelled with the source it was read in (see the doc and the CSVs for exact locations).
Units: SI inside, inch/psi beside. K is a loss of total pressure in velocity heads q = rho V^2 / 2.
"""
import math

R = 287.0          # J/(kg K), air-like exhaust
P_ATM = 101325.0   # Pa
PSI = 6894.76
INCH = 0.0254


def rho(T_C, p=P_ATM):
    return p / (R * (T_C + 273.15))


def mu_sutherland(T_C):
    T = T_C + 273.15
    return 1.716e-5 * (T / 273.15) ** 1.5 * (273.15 + 110.4) / (T + 110.4)


# ----------------------------------------------------------------------------------------------
# Q1. Tailpipe exit
# ----------------------------------------------------------------------------------------------
def tip_table(D_mm=76.2, V=100.0, temps=(400.0, 600.0, 700.0)):
    print("Q1  tip exit: 3 in (%.1f mm) bore, %.0f m/s (%.0f ft/s)" % (D_mm, V, V / 0.3048))
    print("  T_C   rho    q_kPa  page:0.4q kPa (psi)   handbook:0   total-p loss page 1.4q / handbook 1.0q kPa")
    for T in temps:
        r = rho(T)
        q = 0.5 * r * V * V
        # the page iterates p_e = P_atm + 0.4 q(p_e) at fixed mass flow; show that this barely matters
        m = r * V * math.pi / 4 * (D_mm / 1000) ** 2
        p = P_ATM
        for _ in range(50):
            re = p / (R * (T + 273.15))
            ve = m / (re * math.pi / 4 * (D_mm / 1000) ** 2)
            p = P_ATM + 0.4 * 0.5 * re * ve * ve
        dp_page = p - P_ATM
        print("  %4.0f  %.3f  %.2f   %.2f (%.3f)            0.00         %.2f / %.2f   (m %.3f kg/s)"
              % (T, r, q / 1000, dp_page / 1000, dp_page / PSI, 1.4 * q / 1000, 1.0 * q / 1000, m))
    print()


# ----------------------------------------------------------------------------------------------
# Q2. Orifice / baffle hole.  s = hole area / duct area.  All K on the DUCT (approach) velocity head.
# ----------------------------------------------------------------------------------------------
def K_page_sum(s):
    """The page's baffle-hole sum (mufElems 'baffle' -> mufBackPressureH): contraction (1-s)/2 plus
    expansion (1-s)^2, both on the HOLE head; converted to the duct head by 1/s^2."""
    return ((1 - s) / 2 + (1 - s) ** 2) / s ** 2


def K_page_orificeK(s):
    """The page's orificeK (shown beside the sum since 2026-11-24): (1 + 0.707 sqrt(1-s) - s)^2 / s^2.
    Closed form written from memory in the earlier brief; checked here against the verified forms below."""
    return (1 + 0.707 * math.sqrt(1 - s) - s) ** 2 / s ** 2


def K_idelchik_4_15(s, lbar, lam=0.02):
    """Idelchik, Handbook of Hydraulic Resistance, 3rd ed. (2006), diag. 4-15 (p. 222) with tau from diag. 4-12
    (p. 219), as written out in the Modelica.Fluid.Dissipation documentation (dp_thickEdgedOverall):
    zeta = (0.5(1-s)^0.75 + tau (1-s)^1.375 + (1-s)^2 + lam lbar) / s^2 on the approach velocity,
    tau = (2.4 - lbar) 10^-phi, phi = 0.25 + 0.535 lbar^8 / (0.05 + lbar^8); valid Re > 1e3, lbar = l/d_h > 0.015."""
    phi = 0.25 + 0.535 * lbar ** 8 / (0.05 + lbar ** 8)
    tau = (2.4 - lbar) * 10 ** (-phi)
    return (0.5 * (1 - s) ** 0.75 + tau * (1 - s) ** 1.375 + (1 - s) ** 2 + lam * lbar) / s ** 2


def lam_rennels(s):
    """Rennels & Hudson (2012) sharp-contraction jet ratio lambda = 1/Cc = 1 + 0.622(1 - 0.215 b^2 - 0.785 b^5),
    b = diameter ratio, as encoded in fluids.fittings.contraction_sharp."""
    b = math.sqrt(s)
    return 1 + 0.622 * (1 - 0.215 * b ** 2 - 0.785 * b ** 5)


def K_borda_cc(s, Cc=None):
    """Borda-Carnot loss of the vena contracta jet re-expanding to the duct: K = (1/(Cc s) - 1)^2 on the duct head
    (classical momentum balance; the inlet side of the contraction is taken as loss-free)."""
    if Cc is None:
        Cc = 1 / lam_rennels(s)
    return (1 / (Cc * s) - 1) ** 2


def C_RHG_corner(D, beta, Re_D):
    """ISO 5167-2:2003 / ASME MFC-3M Reader-Harris/Gallagher discharge coefficient, corner taps, with the small-pipe
    term for D < 71.12 mm, as written in fluids.flow_meter.C_Reader_Harris_Gallagher."""
    A = (19000 * beta / Re_D) ** 0.8
    L1 = L2 = 0.0
    M2 = 2 * L2 / (1 - beta)
    C = (0.5961 + 0.0261 * beta ** 2 - 0.216 * beta ** 8 + 0.000521 * (1e6 * beta / Re_D) ** 0.7
         + (0.0188 + 0.0063 * A) * beta ** 3.5 * (1e6 / Re_D) ** 0.3
         + (0.043 + 0.080 * math.exp(-10 * L1) - 0.123 * math.exp(-7 * L1)) * (1 - 0.11 * A) * beta ** 4 / (1 - beta ** 4)
         - 0.031 * (M2 - 0.8 * M2 ** 1.1) * beta ** 1.3)
    if D < 0.07112:
        C += 0.11 * (0.75 - beta) * (2.8 - D / 0.0254)
    return C


def K_iso5167(s, C):
    """Permanent (non-recoverable) loss on the pipe head, ISO 5167-2 / ASME MFC-3M as in fluids
    discharge_coefficient_to_K: K = [sqrt(1 - b^4 (1 - C^2)) / (C b^2) - 1]^2."""
    b2 = s
    b4 = s * s
    return (math.sqrt(1 - b4 * (1 - C * C)) / (C * b2) - 1) ** 2


def K_iso5167_approx(s, C):
    """The approximation quoted with it: permanent loss = (1 - beta^1.9) x meter differential, the differential being
    q (1 - b^4) / (C^2 b^4) on the pipe head."""
    b = math.sqrt(s)
    return (1 - b ** 1.9) * (1 - b ** 4) / (C * C * b ** 4)


# ASHRAE fitting 6-8 (Idelchik et al. 1986 diag. 8-6), perforated plate, t/d 0.015, Co on the duct velocity
ASHRAE_6_8 = {0.2: 52.0, 0.3: 18.0, 0.4: 8.3, 0.6: 2.0}


def ashrae_loglog(s):
    ks = sorted(ASHRAE_6_8)
    if s in ASHRAE_6_8:
        return ASHRAE_6_8[s], "table"
    for a, b in zip(ks, ks[1:]):
        if a < s < b:
            ya, yb = math.log(ASHRAE_6_8[a]), math.log(ASHRAE_6_8[b])
            return math.exp(ya + (yb - ya) * (math.log(s) - math.log(a)) / (math.log(b) - math.log(a))), "log-interp"
    return float("nan"), "outside"


D_ENG = 0.032   # m, Gulmez & Ozmen 2021 exhaust pipe
HOLES = [(12.0, None), (16.0, None), (20.0, None), (24.0, None), (28.0, None)]


def orifice_table(m=0.0116, T_C=450.0):
    Re_D = 4 * m / (math.pi * D_ENG * mu_sutherland(T_C))
    print("Q2  orifice in a duct, K on the DUCT head (divide by s^2 ... i.e. multiply by s^2 for the hole head)")
    print("    engine case Re_D = %.0f (m %.4f kg/s, %.0f C); ISO 5167 validity: D 50-1000 mm (this pipe 32 mm: OUTSIDE)" % (Re_D, m, T_C))
    hdr = "  s       d_mm  page_sum  orificeK  Idel4-15(thin) Idel4-15(t=2mm)  Borda+Cc(Rennels)  ISO5167  ISO_approx  ASHRAE6-8  page/Idel"
    print(hdr)
    rows = []
    for s, label in [(0.10, None), (12 ** 2 / 32 ** 2, 12), (0.25, 16), (20 ** 2 / 32 ** 2, 20), (24 ** 2 / 32 ** 2, 24), (28 ** 2 / 32 ** 2, 28)]:
        d = math.sqrt(s) * 32
        lbar = 2.0 / d
        C = C_RHG_corner(D_ENG, math.sqrt(s), Re_D)
        ash, how = ashrae_loglog(round(s, 4))
        r = dict(s=s, d=d, page=K_page_sum(s), orK=K_page_orificeK(s), id_thin=K_idelchik_4_15(s, 0.015),
                 id_t2=K_idelchik_4_15(s, lbar), bc=K_borda_cc(s), iso=K_iso5167(s, C), isoa=K_iso5167_approx(s, C),
                 C=C, ash=ash, how=how)
        rows.append(r)
        print("  %.4f  %5.1f  %8.2f  %8.2f  %13.2f  %15.2f  %17.2f  %7.2f  %10.2f  %9s  %.2f"
              % (s, d, r['page'], r['orK'], r['id_thin'], r['id_t2'], r['bc'], r['iso'], r['isoa'],
                 ("%.1f(%s)" % (ash, how[0])) if ash == ash else "-", r['page'] / r['id_thin']))
    print("    (ISO C at each s: " + ", ".join("%.3f" % r['C'] for r in rows) + ")")
    for s in ASHRAE_6_8:
        print("    check at ASHRAE point s %.1f: table %.1f  orificeK %.1f  Idelchik 4-15 thin %.1f  Borda+Cc %.1f  ISO %.1f  page sum %.1f"
              % (s, ASHRAE_6_8[s], K_page_orificeK(s), K_idelchik_4_15(s, 0.015), K_borda_cc(s),
                 K_iso5167(s, C_RHG_corner(0.1, math.sqrt(s), 1e5)), K_page_sum(s)))
    print()
    return rows


# Gulmez & Ozmen 2021, Table 2: back pressure (kPa) with each orifice, 40 Nm and max torque, 1,600 rpm
GO_T2 = {28: (1.2852, 1.2921), 24: (1.7800, 1.799), 20: (3.0290, 3.0853), 16: (7.3214, 7.4822), 12: (25.9458, 26.2589)}


def engine_check(m=0.0116):
    print("Q2b engine test (Gulmez & Ozmen 2021, Table 2): measured rise over the 28 mm plate vs predicted K(d) - K(28) times q")
    A = math.pi / 4 * D_ENG ** 2
    models = {
        "page sum": lambda s, d: K_page_sum(s),
        "Idelchik 4-15 t=2mm": lambda s, d: K_idelchik_4_15(s, 2.0 / d),
        "orificeK": lambda s, d: K_page_orificeK(s),
        "ISO 5167": lambda s, d: K_iso5167(s, C_RHG_corner(D_ENG, math.sqrt(s), 4 * m / (math.pi * D_ENG * mu_sutherland(450)))),
    }
    meas = {d: GO_T2[d][0] - GO_T2[28][0] for d in (24, 20, 16, 12)}
    print("  measured rise at 40 Nm, kPa: " + ", ".join("%d mm %.3f" % (d, meas[d]) for d in (24, 20, 16, 12)))
    for name, f in models.items():
        dK = {d: f((d / 32) ** 2, d) - f((28 / 32) ** 2, 28) for d in (24, 20, 16, 12)}
        out = []
        for T in (350.0, 450.0, 550.0):
            q = m * m / (2 * rho(T) * A * A)
            out.append("%3.0fC: " % T + " ".join("%+.0f%%" % (100 * (dK[d] * q / 1000 / meas[d] - 1)) for d in (24, 20, 16)))
        # least-squares q through the origin on 24/20/16, and the gas temperature x pulsation factor it implies
        num = sum(dK[d] * meas[d] * 1000 for d in (24, 20, 16))
        den = sum(dK[d] ** 2 for d in (24, 20, 16))
        qfit = num / den
        hT = m * m / (2 * qfit * A * A) and (P_ATM * 2 * qfit * A * A / (m * m * R)) - 273.15
        print("  %-20s %s | fitted q %.0f Pa -> needs h x T_abs = %.0f K (h = pulsation factor >= 1; T_C if h=1: %.0f)"
              % (name, " | ".join(out), qfit, hT + 273.15, hT))
    print()


# ----------------------------------------------------------------------------------------------
# Q3. Conical diffusers below 20 deg, area ratio 0.25 (2:1 diameter), K on the small (upstream) head
# ----------------------------------------------------------------------------------------------
IDEL1966_ANG = [3, 6, 8, 10, 12, 14, 16, 20]
IDEL1966_EXP_025 = [0.02, 0.05, 0.06, 0.08, 0.1, 0.13, 0.15, 0.2]        # fluids diffuser_conical_Idelchik_data, A 0.25
IDEL1966_FRIC_ANG = [2, 3, 6, 8, 10, 12, 14, 16, 20]
IDEL1966_FRIC_025 = [0.14, 0.1, 0.05, 0.03, 0.03, 0.02, 0.02, 0.02, 0.01]  # fluids contraction_conical_friction_Idelchik, A 0.25
ASHRAE_4_1_025 = {10: 0.16, 15: 0.22, 20: 0.30}                            # Idelchik et al. 1986 diag. 5-2 via ASHRAE 4-1


def interp(xs, ys, x):
    for a, b, ya, yb in zip(xs, xs[1:], ys, ys[1:]):
        if a <= x <= b:
            return ya + (yb - ya) * (x - a) / (b - a)
    return float("nan")


def K_rennels_cone(theta, beta, fd=0.02):
    t = math.radians(theta)
    return 8.30 * math.tan(t / 2) ** 1.75 * (1 - beta ** 2) ** 2 + 0.125 * fd * (1 - beta ** 4) / math.sin(t / 2)


def diffuser_table():
    print("Q3  conical diffuser, area ratio 0.25 (diameter 2:1), K on the inlet head, f 0.02 for Rennels' friction term")
    print("  angle  Rennels2012  Idelchik1966(fluids)  Idelchik1986(ASHRAE 4-1)  1966/Rennels  1986/Rennels")
    for th in (8, 10, 12, 16, 20):
        kr = K_rennels_cone(th, 0.5)
        ki = interp(IDEL1966_ANG, IDEL1966_EXP_025, th) + interp(IDEL1966_FRIC_ANG, IDEL1966_FRIC_025, th)
        ka = ASHRAE_4_1_025.get(th)
        if ka is None and 10 < th < 20:
            ka = interp([10, 15, 20], [0.16, 0.22, 0.30], th)
        print("  %4d   %10.3f  %20.3f  %24s  %12.2f  %12s" % (th, kr, ki, ("%.3f" % ka) if ka else "not tabulated",
                                                             ki / kr, ("%.2f" % (ka / kr)) if ka else "-"))
    print()


if __name__ == "__main__":
    tip_table()
    orifice_table()
    engine_check()
    diffuser_table()
