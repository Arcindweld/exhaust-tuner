#!/usr/bin/env python3
"""laws19.py (round nineteen, item B): the candidate broadband sources, each from its published law, evaluated OFFLINE on one
settled run of the page's own solver (dump19.js: every exhaust cell's u, rho, T at every recorded step), against a measured case
(measured_cases.json). Nothing is fitted: every constant is the source paper's (or marked ASSUMED where the paper leaves a choice).

  python3 tools/sound/r19/laws19.py <dump base path (no extension)> <case id> <condition index> [OUT.json]

Output: per law, its level at the measured microphone (dB re 20 uPa in the measured analysis bin) in the bands of the case, beside
the measured floor; the model's own loudest order line at the same position; and the gap (law minus measured).

Laws (citations in the docstrings below and in the output):
 B1a  Nelson & Morfey (J. Sound Vib. 79, 1981) in-duct flow noise of a constriction, circular-duct form of Oldham & Ukpoho
      (J. Sound Vib. 140, 1990), eqs. (3)-(4) as restated by A. Guedel, AIVC Contributed Report 02 (eqs. 3-4), with the published
      universal 20 lg K(St) + 120 curve (AIVC CR02 Fig. 12, data of Nelson & Morfey, Oldham & Ukpoho, Oldham & Waddington; read
      from the figure, about +/-3 dB); at every abrupt area change of the network, on the instantaneous flow.
 B1b  the same law at each junction (the collectors' and the Y's merges) with the 90-degree takeoff curve (AIVC CR02 Fig. 12
      curve 5), ASSUMED merge loss 1.0 dynamic head of the branch.
 B1c  straight-pipe regenerated noise, OAPWL = 7 + 50 lg U + 10 lg A (dB re 1 pW; as quoted by F. Tao, PhD thesis, Southampton
      2016, eq. 1.6, its ref. 26), on every straight run, its whole power put in the band (an upper bound: no spectrum given).
 B2   the tailpipe jet: Lighthill's U^8 with Hoch et al.'s density term (the page's jetPower, K 6e-5) and the page's jet spectrum
      (third octaves +6 dB/octave to St 0.2, -3 dB/octave above) on the instantaneous exit flow; plus the published upper bound of
      broadband amplification by excitation, +7 dB (Ahuja, Lepicovsky, Tam, Morris, Burrin, NASA CR-3538, 1982: up to 5 dB
      measured, up to 7 dB in the earlier work it cites, at excitation Strouhal 0.4-0.8).
 B3   entropy noise: the broadband temperature fluctuation in the band that the floor would need, under the page's mass source
      (rho' U A as the monopole's strength) and under a compact open-end conversion of order M (the volume source's physics).
 B4   trailing-edge noise of the tailpipe lip: Brooks, Pope & Marcolini, NASA RP-1218 (1989), eq. (26) SPL = 10 lg(delta* M^5 L
      Dh / re^2) + A(St/St1) + (K1 - 3), K1 128.5 (Rc > 8e5, eq. 47), St1 = 0.02 M^-0.6 (eq. 32), A = A_max (eq. 36: the upper
      envelope), delta* = R/8 (a 1/7-power fully developed pipe profile), L = pi D, both sides (+3 dB), Dh = 1 (an upper bound;
      about 0.1 at 45 degrees behind an annular lip).
"""
import sys, json, math
import numpy as np

R_AIR = 287.0
T0, P0 = 293.15, 101325.0
RHO0, C0 = P0 / (R_AIR * T0), math.sqrt(1.4 * R_AIR * T0)

# 120 + 20 lg K(St): AIVC CR02 Fig. 12 (universal; the dampers' and orifice plates' trend line of Oldham & Ukpoho below St 3)
K_EXP = [(0.1, 62), (2.5, 61), (3, 58), (5, 51), (10, 44), (20, 33), (35, 26), (70, 16), (100, 12)]
# curve 5 (90-degree abrupt takeoff), Fig. 12, read from figure
K_TAKE = [(0.13, 80), (0.3, 76), (0.6, 70), (1.4, 64), (3, 57), (6, 51), (13, 38), (20, 32), (40, 22), (100, 12)]

def k2(curve, st):
    x = np.log10(np.clip(st, curve[0][0], curve[-1][0]))
    lx = np.log10([c[0] for c in curve]); ly = [c[1] for c in curve]
    return 10 ** ((np.interp(x, lx, ly) - 120) / 10)

def thirds(f):  # third-octave bandwidth at f
    return f * (2 ** (1 / 6) - 2 ** (-1 / 6))

def load(base):
    m = json.load(open(base + '.json'))
    a = np.fromfile(base + '.f32', dtype=np.float32).reshape(m['nstep'], 3, m['ncell']).astype(np.float64)
    t = np.array(m['time']); dt = np.gradient(t)
    off = np.cumsum([0] + [p['n'] for p in m['pipes']])
    return m, a, dt / dt.sum(), off

def cell(off, p, i):
    return off[p] + i

def steps(m, off):
    """abrupt area changes: inside a pipe (consecutive cells, a run of changes collapsed to one step) and across chain links"""
    out = []
    for pi, P in enumerate(m['pipes']):
        D = P['D']; i = 0
        while i < len(D) - 1:
            if abs(D[i + 1] - D[i]) / D[i] > 0.02:
                j = i + 1
                while j < len(D) - 1 and abs(D[j + 1] - D[j]) / D[j] > 0.02 and (D[j + 1] - D[j]) * (D[i + 1] - D[i]) > 0: j += 1
                out.append({'where': 'pipe %d cells %d-%d' % (pi, i, j), 'a': cell(off, pi, i), 'b': cell(off, pi, j), 'Da': D[i], 'Db': D[j]})
                i = j
            else: i += 1
    for pa, pb in m['chain']:
        Da, Db = m['pipes'][pa]['D'][-1], m['pipes'][pb]['D'][0]
        if abs(Db - Da) / Da > 0.02: out.append({'where': 'link %d->%d' % (pa, pb), 'a': cell(off, pa, m['pipes'][pa]['n'] - 1), 'b': cell(off, pb, 0), 'Da': Da, 'Db': Db})
    return out

def nm_psd(fs, A_L, r_L, sig, Uc, dp, rho, c, curve, d_over=None):
    """Nelson-Morfey / Oldham-Ukpoho in-duct power spectral density (W/Hz) at frequencies fs for one instant (arrays over time)"""
    d = d_over if d_over else math.pi * r_L * (1 - sig) / 2  # characteristic dimension (eq. 3-4 definitions)
    psd = np.zeros((len(fs),) + np.shape(Uc))
    fco = 1.84 * c / (2 * math.pi * r_L)
    for k, f in enumerate(fs):
        st = f * d / np.maximum(Uc, 1e-3)
        K2 = k2(curve, st)
        below = K2 * A_L * dp ** 2 / (4 * rho * c)
        above = K2 * math.pi * A_L ** 2 * f ** 2 * dp ** 2 / (6 * rho * c ** 3) * (1 + 3 * c / (8 * r_L * f))
        psd[k] = np.where(f < fco, below, above) / thirds(f)
    return psd

def main_line(m, off, T):
    """the tail's line back to the last junction: [(pipe index, length m, bore m, mean c)] from the junction to the open end"""
    tail = m['tails'][0]; line = [tail]
    prev = {b: a for a, b in m['chain']}
    while line[0] in prev: line.insert(0, prev[line[0]])
    segs = []
    for p in line:
        P = m['pipes'][p]; Tm = float(np.mean(P['Tm'])); segs.append((p, P['n'] * P['dx'], float(np.mean(P['D'])), math.sqrt(1.35 * R_AIR * Tm), P['n']))
    return segs

def rho_c(c):
    """the gas density at atmospheric pressure for a sound speed c (gamma 1.35)"""
    return P0 / (R_AIR * c * c / (1.35 * R_AIR))

def path_gain(segs, src_pipe, src_cell, fs_fine, upstream):
    """C(f) = power radiated from the open end / the downstream in-duct power the same force makes in an endless duct of the
    source's bore (Nelson & Morfey's reference, W = F^2 / (4 A rho c)). Plane waves; lossless pipes (Kirchhoff's wall loss is
    under 1 dB over these lengths at 2 kHz); the open end unflanged (Levine & Schwinger: the page's |R| fit, 0.6133 a end
    correction, ka in the outside air); the line upstream of its first pipe 'anechoic' or 'rigid'; p and volume velocity q
    continuous at area changes (Munjal). A force F on the fluid at the source plane: p jumps by F/A, q is continuous."""
    def Tm(L, Z, k):
        return np.array([[np.cos(k * L), 1j * Z * np.sin(k * L)], [1j * np.sin(k * L) / Z, np.cos(k * L)]])
    Zof = lambda D_, c_: rho_c(c_) * c_ / (math.pi * D_ * D_ / 4)
    pidx = [s[0] for s in segs]; si = pidx.index(src_pipe)
    p_, L_s, D_s, c_s, n_s = segs[si]; xs = (src_cell + 0.5) / n_s * L_s; Zs = Zof(D_s, c_s)
    out = []
    for f in fs_fine:
        w_ = 2 * math.pi * f
        pT, Lt, Dt, ct, nT = segs[-1]; a = Dt / 2; kk = min(1.5, w_ * a / C0)
        R0 = min(1, max(0.05, 1 + 0.01336 * kk - 0.59079 * kk ** 2 + 0.33576 * kk ** 3 - 0.06432 * kk ** 4))
        Rc = -R0 * np.exp(-2j * w_ / ct * 0.6133 * a)
        v = np.array([Zof(Dt, ct) * (1 + Rc) / (1 - Rc), 1.0], dtype=complex)   # [p, q] at the open end
        for j in range(len(segs) - 1, si, -1):
            _, L_, D_, c_, _n = segs[j]; v = Tm(L_, Zof(D_, c_), w_ / c_) @ v
        v = Tm(L_s - xs, Zs, w_ / c_s) @ v
        Zd = v[0] / v[1]
        if upstream == 'anechoic':
            _, L0, D0, c0_, _n = segs[0]; u = np.array([-Zof(D0, c0_), 1.0], dtype=complex)
        else:
            u = np.array([1.0, 1e-12], dtype=complex)
        for j in range(0, si):
            _, L_, D_, c_, _n = segs[j]; u = np.linalg.solve(Tm(L_, Zof(D_, c_), w_ / c_), u)
        u = np.linalg.solve(Tm(xs, Zs, w_ / c_s), u)
        Zu = u[0] / u[1]
        out.append(np.real(Zd) / abs(Zd - Zu) ** 2 * 4 * Zs)
    return np.array(out)

def main():
    base, cid, ci = sys.argv[1], sys.argv[2], int(sys.argv[3])
    case = [c for c in json.load(open(__file__.replace('laws19.py', 'measured_cases.json')))['cases'] if c['id'] == cid][0]
    cond = case['conditions'][ci]
    m, a, w, off = load(base)
    u, rho, T = a[:, 0, :], a[:, 1, :], a[:, 2, :]
    c = np.sqrt(1.35 * R_AIR * T)
    r_mic, enbw = 0.5, 1.5 * 48000 / 16384   # 0.5 m; the assumed bin (Hann over 16,384 at 48 kHz)
    bands = {'0.5-1 kHz': (500, 1000), '1-2 kHz': (1000, 2000), '2-4 kHz': (2000, 4000), '4-8 kHz': (4000, 8000)}
    fs = np.array([500 * 2 ** (k / 6) for k in range(25)])  # 0.5-8 kHz, sixth octaves
    to_bin = lambda W_per_Hz: 10 * np.log10(np.maximum(W_per_Hz, 1e-30) * enbw * RHO0 * C0 / (4 * math.pi * r_mic ** 2) / 4e-10)
    def band(arr):  # mean power spectral density over a band -> dB per bin at the microphone
        return {k: round(float(to_bin(np.mean(arr[(fs >= lo) & (fs <= hi)]))), 1) for k, (lo, hi) in bands.items()}
    res = {'case': cid, 'condition': cond, 'dump': {k: m[k] for k in ('rpm', 'pIn', 'dx', 'imep', 've', 'nstep', 'ncell')}, 'mic': '0.5 m, spherical spreading, no directivity', 'bin_Hz_enbw': enbw, 'laws': {}}
    tail = m['tails'][0]; it = cell(off, tail, m['pipes'][tail]['n'] - 1); Dt = m['pipes'][tail]['D'][-1]; At = math.pi / 4 * Dt ** 2
    Ut, Tt, rt = u[:, it], T[:, it], rho[:, it]
    res['tip'] = {'U_mean': round(float(np.sum(w * Ut)), 1), 'U_p95': round(float(np.percentile(Ut, 95)), 1), 'U_p5': round(float(np.percentile(Ut, 5)), 1), 'T_mean': round(float(np.sum(w * Tt))), 'D': Dt}
    # the model's orders at the microphone: monopole of the tip's volume flow (u A) and of its mass flow / rho0 (the page's default)
    per = 120.0 / m['rpm']; t = np.array(m['time']); tt = t - t[0]; ncyc = round(tt[-1] / per)
    N = 1 << 15; tg = np.arange(N) * (ncyc * per / N)
    for name, q in (('volume', Ut * At), ('mass', Ut * At * rt / RHO0)):
        qg = np.interp(tg, tt, q); Q = np.fft.rfft(qg - qg.mean()) / N * 2; fh = np.fft.rfftfreq(N, tg[1])
        p = RHO0 * 2 * math.pi * fh * np.abs(Q) / (4 * math.pi * r_mic) / math.sqrt(2)
        L = 20 * np.log10(np.maximum(p, 1e-12) / 2e-5)
        lim = min(4000, 0.5 * float(np.mean(c[:, it])) / (8 * m['dx']) * 2)
        sel = (fh > 20) & (fh < lim)
        res['orders_' + name] = {'loudest_dB': round(float(L[sel].max()), 1), 'at_Hz': round(float(fh[sel][np.argmax(L[sel])]), 1),
            'in_bands_max': {k: (round(float(L[(fh >= lo) & (fh < hi)].max()), 1) if hi <= lim else None) for k, (lo, hi) in bands.items()}, 'solver_limit_Hz': round(lim)}
    # B1a: every abrupt area change
    tot = np.zeros(len(fs)); tot_an = np.zeros(len(fs)); tot_rg = np.zeros(len(fs)); rows = []; page_rows = []; ML = main_line(m, off, T)
    for s in steps(m, off):
        A_a, A_b = math.pi / 4 * s['Da'] ** 2, math.pi / 4 * s['Db'] ** 2
        small, large = (s['a'], s['b']) if A_a < A_b else (s['b'], s['a'])
        As, AL = min(A_a, A_b), max(A_a, A_b); sig = As / AL; rL = math.sqrt(AL / math.pi)
        us = u[:, small]; out_of_small = np.sign(us) == (1 if small == s['a'] else -1)  # flow leaves the small side: expansion
        zeta = np.where(out_of_small, (1 - sig) ** 2, 0.5 * (1 - sig))   # Borda-Carnot; contraction 0.5 (1 - sigma) (Weisbach)
        Uc = np.abs(us); r_ = rho[:, small]; cc = c[:, large]; dp = zeta * 0.5 * r_ * Uc ** 2
        psd = nm_psd(fs, AL, rL, sig, Uc, dp, r_, cc, K_EXP) @ w
        row = {'where': s['where'], 'D_small_mm': round(1000 * min(s['Da'], s['Db']), 1), 'D_large_mm': round(1000 * max(s['Da'], s['Db']), 1),
            'Uc_mean': round(float(w @ Uc), 1), 'Uc_p95': round(float(np.percentile(Uc, 95)), 1), 'dp_rms_kPa': round(float(math.sqrt(w @ dp ** 2)) / 1000, 2), 'at_mic_no_loss': band(psd)}
        lp = int(np.searchsorted(off, large, side='right') - 1); lc = large - off[lp]
        # where the source sits (ASSUMED, from published flow lengths): an expansion's sound is made over the separated region
        # behind the step, reattaching 6-8 step heights downstream (Eaton & Johnston, AIAA J. 19 (1981) 1093: backward-facing
        # steps; 7 h taken), h = (D_large - D_small) / 2; a contraction's over 2 small-pipe bores past the plane (its vena
        # contracta and reattachment). The path gain is averaged over the cells of that region in the pipe downstream of the plane.
        dpipe = int(np.searchsorted(off, max(s['a'], s['b']), side='right') - 1); dcell0 = max(s['a'], s['b']) - off[dpipe]
        Pd = m['pipes'][dpipe]; reach = 7 * (max(s['Da'], s['Db']) - min(s['Da'], s['Db'])) / 2 if s['Db'] > s['Da'] else 2 * min(s['Da'], s['Db'])
        cells = [dcell0 + j for j in range(max(1, int(round(reach / Pd['dx'])))) if dcell0 + j < Pd['n']]
        row['source_region_m'] = round(len(cells) * Pd['dx'], 3)
        tot += psd
        if dpipe in [q[0] for q in ML]:
            for up, acc in (('anechoic', tot_an), ('rigid', tot_rg)):
                g = np.array([np.mean([np.mean(path_gain(ML, dpipe, cc_, f * 2 ** np.linspace(-1 / 12, 1 / 12, 12), up)) for cc_ in cells]) for f in fs])
                acc += psd * g; row['at_mic_path_' + up] = band(psd * g)
        else:
            row['upstream_of_the_line'] = True
        rows.append(row)
        # the page's own laws at the same opening (SND_FLOW: SRL damper fit with the 'plane' hot-gas factor; Gordon's pressure-drop law)
        if lp in [q[0] for q in ML] and np.any(out_of_small):
            S_, D_ = AL, 2 * rL; Tg = T[:, large]; cg = np.sqrt(1.35 * R_AIR * Tg); rg = P0 / (R_AIR * Tg)
            hot = (rg / RHO0) * (C0 / cg) ** 3; fco = 1.84 * cg / (math.pi * D_)
            srl = np.zeros(len(fs))
            for k, f in enumerate(fs):
                St = f * D_ / np.maximum(Uc, 1); KD = np.where(St < 25, 5.0 - 10.7 * np.log10(St), 40.2 - 35.9 * np.log10(St))
                per_hz = 10 ** ((KD - 18) / 10) * Uc ** 5 * S_ * D_ / 0.7071 * 1e-12 * np.where(f < fco, hot * (cg / C0) ** 2, hot) * (Uc >= 1)
                srl[k] = w @ per_hz
            BC = (1 - sig) ** 2; dpg = 0.5 * rg * Uc ** 2 * BC; Wg = float(w @ (2.5e-4 * dpg ** 3 * D_ ** 2 / (rg ** 2 * cg ** 3)))
            page_rows.append({'where': s['where'], 'SRL_at_mic_no_path': band(srl), 'Gordon_W': Wg, 'Gordon_at_mic_if_all_in_band': {k: round(float(to_bin(Wg / (hi - lo))), 1) for k, (lo, hi) in bands.items()}})
    res['laws']['B1a_nelson_morfey_area_changes'] = {'each': rows, 'sum_at_mic_no_loss': band(tot), 'sum_line_path_anechoic': band(tot_an), 'sum_line_path_rigid': band(tot_rg),
        'note': 'no_loss: every step\'s downstream in-duct power all radiated (an upper bound); path_*: only the steps on the tail\'s line (after the last junction), carried by plane waves to the open end and radiated, the line upstream of its first pipe anechoic or rigid'}
    res['laws']['B0_page_laws_same_openings'] = page_rows
    # B1b: junctions (merges) as takeoffs
    totj = np.zeros(len(fs)); totj_an = np.zeros(len(fs)); totj_rg = np.zeros(len(fs)); rj = []
    for nd in m['nodes']:
        outs = [e for e in nd if e['side'] == -1]
        if not outs: continue
        po = outs[0]['p']; Do = m['pipes'][po]['D'][0]; Ao = math.pi / 4 * Do ** 2; ro = math.sqrt(Ao / math.pi)
        for e in nd:
            if e['side'] != 1: continue
            P = m['pipes'][e['p']]; ib = cell(off, e['p'], P['n'] - 1); Db = P['D'][-1]; Ab = math.pi / 4 * Db ** 2
            ub = np.maximum(u[:, ib], 0); dp = 1.0 * 0.5 * rho[:, ib] * ub ** 2
            # a merge: the branch's bore as the size (St = f D_branch / U_branch: ASSUMED mapping of the takeoff curve to a merge)
            psd = nm_psd(fs, Ao, ro, min(0.999, Ab / Ao), ub, dp, rho[:, ib], c[:, ib], K_TAKE, d_over=Db) @ w
            totj += psd; row = {'branch_pipe': e['p'], 'into_pipe': po, 'U_mean': round(float(w @ ub), 1), 'at_mic_no_loss': band(psd)}
            if po in [q[0] for q in ML]:   # the Y: carried down the tail's line, made over 2 bores past the merge (ASSUMED)
                Pd = m['pipes'][po]; cells = list(range(max(1, int(round(2 * Do / Pd['dx'])))))
                for up, acc in (('anechoic', totj_an), ('rigid', totj_rg)):
                    g = np.array([np.mean([np.mean(path_gain(ML, po, cc_, f * 2 ** np.linspace(-1 / 12, 1 / 12, 12), up)) for cc_ in cells]) for f in fs])
                    acc += psd * g; row['at_mic_path_' + up] = band(psd * g)
            rj.append(row)
    res['laws']['B1b_junctions_takeoff'] = {'each': rj, 'sum_at_mic_no_loss': band(totj), 'Y_on_line_path_anechoic': band(totj_an), 'Y_on_line_path_rigid': band(totj_rg),
        'note': 'ASSUMED loss 1.0 x the branch dynamic head and the 90-degree takeoff curve with the branch bore as its size; no_loss: every merge, all radiated (upper bound); path: the Y only, down the line'}
    # B1c: straight pipes, ASHRAE-type overall law, whole power in each band (upper bound)
    Wc = 0.0
    for pi, P in enumerate(m['pipes']):
        ii = [cell(off, pi, i) for i in range(P['n'])]; Um = np.abs(u[:, ii]).mean(axis=1); A = math.pi / 4 * np.mean(P['D']) ** 2
        Wc += float(w @ (10 ** ((7 + 50 * np.log10(np.maximum(Um, 1e-3)) + 10 * math.log10(A)) / 10) * 1e-12))
    res['laws']['B1c_straight_pipes'] = {'W_total': Wc, 'at_mic_if_all_in_each_band': {k: round(float(to_bin(Wc / (hi - lo))), 1) for k, (lo, hi) in bands.items()}}
    # B2: the tailpipe jet on the instantaneous exit flow
    Ua = np.abs(Ut); M = Ua / 343.0; mm = M ** 3.5; om = 3 * mm / (0.6 + mm) - 1
    Wj = 6e-5 * 1.2 * Ua ** 8 * Dt ** 2 / 343.0 ** 5 * (298.15 / Tt) ** om
    fp = 0.2 * np.maximum(Ua, 1) / Dt; f0 = fp / 2 ** (1 / 3)
    # the page's jetNoise shape per hertz: x^2 / (1 + x^3) / f, x = f / f0, normalised to the power at each instant
    fg = np.logspace(0, 5, 2000)
    psdj = np.zeros(len(fs))
    for k, f in enumerate(fs):
        x = f / f0; shape = x * x / (1 + x ** 3) / f
        xs = fg[None, :] / f0[:, None]; norm = np.trapezoid(xs ** 2 / (1 + xs ** 3) / fg[None, :], fg, axis=1)
        psdj[k] = w @ (Wj * shape / norm)
    res['laws']['B2_tailpipe_jet'] = {'W_mean': float(w @ Wj), 'W_at_mean_U': float(6e-5 * 1.2 * (w @ Ua) ** 8 * Dt ** 2 / 343.0 ** 5), 'at_mic': band(psdj),
        'at_mic_plus_7dB_excitation_bound': {k: round(v + 7, 1) for k, v in band(psdj).items()}, 'peak_Hz_at_mean_U': round(float(0.2 * (w @ Ua) / Dt))}
    # B3: the broadband T'/T the floor would need in each band
    need = {}
    for k, (lo, hi) in bands.items():
        Lm = cond['bands'][k]['floor']; p2 = (2e-5 * 10 ** (Lm / 20)) ** 2 / enbw * (hi - lo)   # measured band pressure^2 (from the per-bin floor)
        om_c = 2 * math.pi * math.sqrt(lo * hi); Um = float(w @ Ua); rm = float(w @ rt)
        mass = math.sqrt(p2) * 4 * math.pi * r_mic / (RHO0 * om_c * Um * At * rm / RHO0)   # rho'/rho under the mass source
        need[k] = {'Tprime_over_T_rms_mass_source_pct': round(100 * mass, 2), 'with_order_M_conversion_pct': round(100 * mass / max(1e-3, Um / 343.0), 2)}
    res['laws']['B3_entropy_needed'] = need
    # B4: trailing-edge noise of the lip (BPM eq. 26 x2 sides, Dh 1, A_max)
    def amax(aa):
        aa = np.abs(aa)
        return np.where(aa < 0.13, np.sqrt(np.maximum(67.552 - 886.788 * aa ** 2, 0)) - 8.219, np.where(aa <= 0.321, -15.901 * aa + 1.098, -4.669 * aa ** 3 + 3.491 * aa ** 2 - 16.699 * aa + 1.149))
    ds = Dt / 2 / 8; L = math.pi * Dt; Mt = np.maximum(M, 1e-3); st1 = 0.02 * Mt ** -0.6
    p2te = np.zeros(len(fs))
    for k, f in enumerate(fs):
        stt = f * ds / np.maximum(Ua, 1)
        spl = 10 * np.log10(ds * Mt ** 5 * L * 1.0 / r_mic ** 2) + amax(np.log10(stt / st1)) + (128.5 - 3) + 3
        p2te[k] = w @ ((2e-5) ** 2 * 10 ** (spl / 10)) / thirds(f)
    res['laws']['B4_lip_trailing_edge'] = {'at_mic_Dh1': {kk: round(float(10 * np.log10(np.mean(p2te[(fs >= lo) & (fs <= hi)]) * enbw / 4e-10)), 1) for kk, (lo, hi) in bands.items()}, 'delta_star_mm': round(1000 * ds, 2)}
    # the comparison
    meas = {k: cond['bands'][k]['floor'] for k in bands}
    cmp = {}
    for name, lv in (('B1a', res['laws']['B1a_nelson_morfey_area_changes']['sum_at_mic_no_loss']), ('B1a_line_anechoic', res['laws']['B1a_nelson_morfey_area_changes']['sum_line_path_anechoic']), ('B1a_line_rigid', res['laws']['B1a_nelson_morfey_area_changes']['sum_line_path_rigid']), ('B1b', res['laws']['B1b_junctions_takeoff']['sum_at_mic_no_loss']), ('B1b_Y_anechoic', res['laws']['B1b_junctions_takeoff']['Y_on_line_path_anechoic']), ('B1b_Y_rigid', res['laws']['B1b_junctions_takeoff']['Y_on_line_path_rigid']),
                     ('B1c', res['laws']['B1c_straight_pipes']['at_mic_if_all_in_each_band']), ('B2', res['laws']['B2_tailpipe_jet']['at_mic']),
                     ('B2+7', res['laws']['B2_tailpipe_jet']['at_mic_plus_7dB_excitation_bound']), ('B4', res['laws']['B4_lip_trailing_edge']['at_mic_Dh1'])):
        cmp[name] = {k: round(lv[k] - meas[k], 1) for k in bands}
    res['measured_floor'] = meas; res['law_minus_measured_dB'] = cmp
    s = json.dumps(res, indent=1)
    if len(sys.argv) > 4: open(sys.argv[4], 'w').write(s)
    print(json.dumps({'case': cid, 'cond': ci, 'rpm': m['rpm'], 'tip': res['tip'], 'orders_volume_loudest': res['orders_volume']['loudest_dB'], 'orders_mass_loudest': res['orders_mass']['loudest_dB'],
                      'measured_orders_max': cond['orders_max_dB'], 'measured': meas, 'law_minus_measured': cmp, 'B3': need}, indent=None))

if __name__ == '__main__':
    main()
