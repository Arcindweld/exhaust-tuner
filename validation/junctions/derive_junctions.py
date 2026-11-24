"""Derived numbers for docs/RESEARCH_JUNCTION_MODELS_2026-11-24.md (runs in well under a second).
Linear plane-wave acoustics only; every formula is written out in the brief. No third-party code."""
import math
IN = 0.0254

def db(x): return 20*math.log10(max(abs(x), 1e-12))

# 1. constant-pressure node: T = 2 A_i / sum A
def cp_T(Ai, areas): return 2*Ai/sum(areas)

# 2. leg-length difference ahead of an ideal merge (Y, point X): two banks whose trains are
#    identical but shifted so that half orders are in antiphase. Path delay tau = dL / c_eff.
#    half order k: |1 - e^{-i w tau}| = 2|sin(pi f tau)|; whole order: 2|cos(pi f tau)|
def half_whole(f, tau): return 2*abs(math.sin(math.pi*f*tau)), 2*abs(math.cos(math.pi*f*tau))

# 3. H-pipe: balance tube of area Sh, effective length Le between two mains of area S.
#    differential mode: shunt = closed... see brief: |Td| = 1/sqrt(1+(Sh/2S)^2 cot^2(k Le/2))
#    common mode: |Tc| = 1/sqrt(1+(Sh/2S)^2 tan^2(k Le/2))
def h_modes(f, c, S, Sh, Le):
    k = 2*math.pi*f/c; a = Sh/(2*S); x = k*Le/2
    Td = 1/math.sqrt(1 + (a/math.tan(x))**2)
    Tc = 1/math.sqrt(1 + (a*math.tan(x))**2)
    return Td, Tc

# 4. aperture (window) X: two straight pipes of area S coupled at one station by a window of area Aw,
#    inertial length lw, resistance r (normalised by rho c / Aw). |Td| = |z|/|z + Aw/S|, z = r + i k lw
def window_Td(f, c, S, Aw, lw, r=0.0):
    k = 2*math.pi*f/c; z = complex(r, k*lw)
    return abs(z/(z + Aw/S))

# 5. linearised momentum junction (Winterbone-Bassett form, inflows mass-weighted): differential
#    transmission through a symmetric X, Td = 2 M (1-cos(3 d/4)) / (1 + M (3 - cos(3 d/4))/2)
def bassett_Td(M, delta_deg):
    c3 = math.cos(0.75*math.radians(delta_deg))
    return 2*M*(1-c3)/(1 + M*(3-c3)/2)

if __name__ == '__main__':
    print('# constant-pressure transmission')
    for name, areas in [('T equal 3', [1,1,1]), ('X equal 4', [1,1,1,1]), ('Y 2 into 1 of summed area', [1,1,2]),
                        ('4-1 collector, 1.625 in ID primaries, 2.87 in ID collector', [1.625**2]*4+[2.87**2]),
                        ('4-1 collector, 1.75 in ID primaries, 3.37 in ID collector', [1.75**2]*4+[3.37**2]),
                        ('2-1 merge, 2.37 in ID legs, 2.87 in ID outlet', [2.37**2]*2+[2.87**2])]:
        print(name, 'T from a leg =', round(cp_T(areas[0], areas), 3), ' R =', round(cp_T(areas[0], areas)-1, 3))
    print('# Selamet 2004 V6: ideal half-order change, 540 mm -> 19 mm (both sign conventions give |dL|)')
    for c in (550.0, 590.0):
        for rpm in (2000, 3000, 4000):
            row = []
            for k in (1.5, 4.5, 7.5, 3.0):
                f = k*rpm/60
                h1, w1 = half_whole(f, 0.540/c); h2, w2 = half_whole(f, 0.019/c)
                row.append((k, round(db(h1)-db(h2), 1) if k % 1 else round(db(w2)-db(w1), 2)))
            print('c', c, 'rpm', rpm, row)
    print('# V8 point X, leg difference ahead of the X: half order at each tip re one bank alone (dB), c_eff 550 m/s')
    for dL_in in (0.5, 1, 2, 4, 6, 12):
        tau = dL_in*IN/550
        out = []
        for rpm in (800, 2000, 3000, 5000):
            for k in (0.5, 1.5, 2.5, 3.5):
                h, _ = half_whole(k*rpm/60, tau)
                out.append(round(db(h/2), 1))   # node: p_J = (p_A + p_B)/2 for four equal pipes
        print(dL_in, 'in', out)
    print('# H pipe differential/common transmission, mains 2.37 in ID, c 500 m/s')
    S = math.pi/4*(2.37*IN)**2
    for dh_in, L_in in ((2.37, 6), (2.37, 12), (2.37, 24), (1.87, 6), (1.87, 12)):
        Sh = math.pi/4*(dh_in*IN)**2; Le = L_in*IN + 2*0.3*dh_in*IN   # end correction 0.3 d each end: ASSUMED
        r = []
        for f in (50, 100, 200, 400, 800):
            Td, Tc = h_modes(f, 500, S, Sh, Le); r.append((f, round(db(Td), 1), round(db(Tc), 1)))
        print('tube', dh_in, 'in ID x', L_in, 'in:', r, ' Td=1 at f =', round(500/(2*Le)), 'Hz')
    print('# window X, S = 2.37 in ID pipes, c 500')
    for Aw_S, lw_mm in ((2.0, 30), (1.0, 27), (0.5, 19), (0.25, 13)):
        Aw = Aw_S*S
        r = [(f, round(db(window_Td(f, 500, S, Aw, lw_mm/1000)), 1)) for f in (50, 100, 200, 400, 800, 1600)]
        print('Aw/S', Aw_S, 'lw', lw_mm, 'mm', r)
    print('# linearised momentum X: Td dB')
    for M in (0.02, 0.05, 0.1, 0.2, 0.3):
        print('M', M, [(d, round(db(bassett_Td(M, d)), 1)) for d in (15, 30, 45, 60, 90)])

def extra():
    print('# X default geometry of the X-pipe builder: crossing angle of each pipe 20 deg -> turn to the far outlet 40 deg')
    for M in (0.01, 0.02, 0.05, 0.1, 0.2, 0.3):
        print('M', M, 'Td', round(db(bassett_Td(M, 40)), 1), 'dB')
    print('# window model with the builder geometry (ID 2.37 in, each pipe 20 deg, merge 1 x ID)')
    D = 2.37*IN; S = math.pi/4*D*D; Lo = D/math.sin(math.radians(20)) + D; Aw = math.pi/4*D*Lo; lw = 0.4*D
    print('Lo', round(Lo/IN, 2), 'in', 'Aw/S', round(Aw/S, 2), 'lw', round(lw*1000, 1), 'mm',
          [(f, round(db(window_Td(f, 500, S, Aw, lw)), 1)) for f in (50, 100, 200, 400, 800, 1600)])
    print('# Y with one leg in line and one at beta: relative transmission difference ~ M (1 - cos(3 beta/4)), floor of the equalised case')
    for M in (0.055, 0.11):
        for beta in (30, 45, 60):
            dT = M*(1-math.cos(0.75*math.radians(beta)))
            r = []
            for rpm, k in ((2000, 1.5), (4000, 1.5), (2000, 4.5), (4000, 4.5)):
                h, _ = half_whole(k*rpm/60, 0.540/550)
                r.append((rpm, k, round(db(h/dT), 1)))
            print('M', M, 'beta', beta, 'dT', round(dT, 4), 'max drop baseline->equalised (dB)', r)
    print('# Mach examples')
    # 400 hp V8 WOT: 298 kW, BSFC 0.30 kg/kWh, AFR 12.5, per bank half; 800 K, 1.05 atm, 2.37 in ID
    mf = 298*0.30/3600; m = mf*(1+12.5)/2; rho = 1.05*101325/(287*800); A = math.pi/4*(2.37*IN)**2; c = math.sqrt(1.35*287*800)
    print('V8 400 hp per bank', round(m, 3), 'kg/s, u', round(m/(rho*A), 1), 'm/s, c', round(c), 'M', round(m/(rho*A)/c, 3))
    # 4.3 L V6 WOT 4000 rpm, VE 0.85, 1.2 kg/m3 air, AFR 12.5; per bank; 57 mm leg; 900 K
    ma = 4.3e-3*4000/120*0.85*1.2; m = ma*(1+1/12.5)/2; rho = 101325/(287*900); A = math.pi/4*0.057**2; c = math.sqrt(1.35*287*900)
    print('V6 4000 rpm per bank', round(m, 4), 'kg/s, u', round(m/(rho*A), 1), 'M', round(m/(rho*A)/c, 3))

if __name__ == '__main__':
    extra()
