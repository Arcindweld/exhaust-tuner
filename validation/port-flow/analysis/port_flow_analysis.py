#!/usr/bin/env python3
"""Port-flow library: build port_flow.csv, patterns.csv and tool_comparison.csv from heads.json.

Run from anywhere:  python3 -I validation/port-flow/analysis/port_flow_analysis.py
Small, seconds to run. No third-party packages.

Conversion (same law as web/index.html benchCdA):
  bench cfm is volume flow at the bench reference state (101.325 kPa, 288.7056 K = 60 F) unless stated;
  depression dp [in H2O] x 249.089 Pa; pr = (p0 - dp)/p0
  psi = sqrt(2g/(g-1) * (pr^(2/g) - pr^((g+1)/g)))
  m = Cd*A*sqrt(p0*rho0)*psi ;  Q = m/rho0 ;  cfm = Q[m3/s]*2118.88
  => CdA = cfm/2118.88 * rho0 / (sqrt(p0*rho0)*psi)
  Cd on curtain = CdA / (nv*pi*D*L) ; flow coefficient on seat (valve head) area Cf = CdA / (nv*pi*D^2/4)
The tool's law (index.html area()): A_eff = nv * cd * min(pi*D*L, 0.85*pi*D^2/4), cd = 0.7.
"""
import csv, json, math, os, statistics as st

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
P0, T0, R, G = 101325.0, 288.7056, 287.05, 1.40
RHO0 = P0 / (R * T0)
IN = 0.0254


def psi(dp_in):
    pr = (P0 - dp_in * 249.089) / P0
    return math.sqrt(2 * G / (G - 1) * (pr ** (2 / G) - pr ** ((G + 1) / G)))


def cda_from_cfm(cfm, dp_in):          # m2
    return cfm / 2118.88 * RHO0 / (math.sqrt(P0 * RHO0) * psi(dp_in))


def cfm_from_cda(cda, dp_in):
    return cda * math.sqrt(P0 * RHO0) * psi(dp_in) / RHO0 * 2118.88


def tool_cda(nv, d_m, l_m, cd=0.7, cap=0.85):
    return nv * cd * min(math.pi * d_m * l_m, cap * math.pi / 4 * d_m * d_m)


def nvalves(h, side):
    k = 'nvIn' if side == 'in' else 'nvEx'
    if k in h:
        return h[k]
    # a 4-valve head's port feeds two valves and is flowed with both open
    return h.get('nv', 2 if h['family'].startswith('4v') else 1)


def main():
    d = json.load(open(os.path.join(ROOT, 'heads.json')))
    heads, srcs = d['heads'], d['sources']
    rows = []
    for h in heads:
        dp = h['dp']
        dp_used = dp if dp else 28.0
        for i, L in enumerate(h['lift']):
            ci = h['in'][i] if i < len(h['in']) else None
            ce = h['ex'][i] if i < len(h['ex']) else None
            enp = h.get('ex_nopipe', [None] * len(h['lift']))[i] if 'ex_nopipe' in h else None
            r = dict(id=h['id'], engine=h['engine'], preset=h.get('preset') or '', family=h['family'], head=h['head'],
                     d_int_in=h['dIn'], d_int_mm=round(h['dIn'] * 25.4, 2) if h['dIn'] else None,
                     d_exh_in=h['dEx'], d_exh_mm=round(h['dEx'] * 25.4, 2) if h['dEx'] else None,
                     n_int=nvalves(h, 'in'), n_exh=nvalves(h, 'ex'),
                     lift_in=round(L, 4) if L else 'peak (lift not stated)', lift_mm=round(L * 25.4, 2) if L else '', int_cfm=ci, exh_cfm=ce, exh_cfm_nopipe=enp,
                     depression_inH2O=dp if dp else '', depression_basis='stated' if dp else 'not stated (28 assumed for Cd)',
                     bore_in=h.get('bore') or '', exh_pipe=h.get('pipe', 'unstated'), pipe_d_in=h.get('pipe_d', ''),
                     source=h['src'], quality=h['q'], note=h.get('note', ''))
            for side, cfm, key in (('int', ci, 'dIn'), ('exh', ce, 'dEx')):
                D = h[key]
                nv = r['n_' + side]
                if cfm and D and L:
                    A = cda_from_cfm(cfm, dp_used)
                    Dm, Lm = D * IN, L * IN
                    r['cd_curtain_' + side] = round(A / (nv * math.pi * Dm * Lm), 3)
                    r['cf_seat_' + side] = round(A / (nv * math.pi * Dm * Dm / 4), 3)
                    r['l_over_d_' + side] = round(L / D, 3)
                    r['tool_cfm_' + side] = round(cfm_from_cda(tool_cda(nv, Dm, Lm), dp_used), 1)
                else:
                    for k in ('cd_curtain_', 'cf_seat_', 'l_over_d_', 'tool_cfm_'):
                        r[k + side] = None
            rows.append(r)
    cols = list(rows[0].keys())
    with open(os.path.join(ROOT, 'port_flow.csv'), 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=cols, lineterminator='\n')
        w.writeheader()
        for r in rows:
            w.writerow({k: ('' if v is None else v) for k, v in r.items()})

    # ---------------- per-head summary + patterns ----------------
    def fam_group(f):
        if f.startswith('4v') or f.startswith('3v'):
            return '4v pent-roof (car)' if 'moto' not in f else '4v motorcycle'
        if 'hemi' in f:
            return '2v hemi / canted'
        return '2v wedge (incl. LS, BBC, SBF, SBC, Modular 2V)'
    summ = []
    for h in heads:
        dpu = h['dp'] or 28.0
        lifts = h['lift']
        ins = [x if x else None for x in h['in']]
        exs = [x if x else None for x in h['ex']]
        s = dict(id=h['id'], family=h['family'], group=fam_group(h['family']), quality=h['q'], stock='y' if h.get('stock') else 'n',
                 dp_stated='y' if h['dp'] else 'n', n_points=len(lifts), pipe=h.get('pipe', 'unstated'))
        vi, ve = [x for x in ins if x], [x for x in exs if x]
        s['int_peak_cfm'] = max(vi) if vi else None
        s['exh_peak_cfm'] = max(ve) if ve else None
        # E/I at peaks, and at every common lift >= 0.2 in
        s['ei_peak'] = round(s['exh_peak_cfm'] / s['int_peak_cfm'], 3) if vi and ve else None
        common = [(L, a, b) for L, a, b in zip(lifts, ins, exs) if a and b]
        s['ei_at_max_common_lift'] = round(common[-1][2] / common[-1][1], 3) if common else None
        lowc = [(L, a, b) for L, a, b in common if L and L <= 0.105]
        s['ei_low_lift'] = round(lowc[-1][2] / lowc[-1][1], 3) if lowc else None
        for side, vals, key in (('int', ins, 'dIn'), ('exh', exs, 'dEx')):
            D = h[key]
            nv = nvalves(h, 'in' if side == 'int' else 'ex')
            if D and any(vals) and all(lifts):
                Dm = D * IN
                cfs = [(L, cda_from_cfm(v, dpu) / (nv * math.pi * Dm * Dm / 4)) for L, v in zip(lifts, vals) if v]
                cds = [(L, cda_from_cfm(v, dpu) / (nv * math.pi * Dm * L * IN)) for L, v in zip(lifts, vals) if v]
                pk = max(cfs, key=lambda t: t[1])
                s['cf_seat_peak_' + side] = round(pk[1], 3)
                s['l_d_at_peak_' + side] = round(pk[0] / D, 3)
                s['max_l_d_tested_' + side] = round(max(lifts) / D, 3)
                # lift reaching 95% of peak flow
                peakv = max(v for v in vals if v)
                l95 = next(L for L, v in zip(lifts, vals) if v and v >= 0.95 * peakv)
                s['l_d_95pct_' + side] = round(l95 / D, 3)
                lo = [c for L, c in cds if 0.04 <= L / D <= 0.105]   # below L/D 0.04 bench leakage and seat geometry dominate
                s['cd_curtain_lowlift_' + side] = round(st.median(lo), 3) if lo else None
                s['tool_ratio_peak_' + side] = round(min(0.7 * min(math.pi * Dm * pk[0] * IN, 0.85 * math.pi * Dm * Dm / 4) * nv,
                                                        1e9) / (pk[1] * nv * math.pi * Dm * Dm / 4), 3)
            else:
                for k in ('cf_seat_peak_', 'l_d_at_peak_', 'max_l_d_tested_', 'l_d_95pct_', 'cd_curtain_lowlift_', 'tool_ratio_peak_'):
                    s[k + side] = None
        summ.append(s)
    keys = []
    for s in summ:
        for k in s:
            if k not in keys:
                keys.append(k)
    with open(os.path.join(HERE, 'head_summary.csv'), 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=keys, lineterminator='\n')
        w.writeheader()
        for s in summ:
            w.writerow({k: ('' if s.get(k) is None else s.get(k)) for k in keys})

    def stats(vals):
        v = sorted(x for x in vals if x is not None)
        if not v:
            return dict(n=0, median='', p10='', p90='', min='', max='')
        q = lambda p: v[min(len(v) - 1, max(0, int(round(p * (len(v) - 1)))))]
        return dict(n=len(v), median=round(st.median(v), 3), p10=round(q(0.1), 3), p90=round(q(0.9), 3),
                    min=round(v[0], 3), max=round(v[-1], 3))
    pat = []
    groups = sorted(set(s['group'] for s in summ))
    metrics = [('ei_peak', 'exhaust/intake ratio of peak flows'),
               ('ei_at_max_common_lift', 'exhaust/intake ratio at highest common lift'),
               ('ei_low_lift', 'exhaust/intake ratio at lift <= 0.100 in'),
               ('cf_seat_peak_int', 'intake flow coefficient on seat area at its best lift'),
               ('cf_seat_peak_exh', 'exhaust flow coefficient on seat area at its best lift'),
               ('cd_curtain_lowlift_int', 'intake Cd on curtain, L/D <= 0.105 (median per head)'),
               ('cd_curtain_lowlift_exh', 'exhaust Cd on curtain, L/D <= 0.105 (median per head)'),
               ('l_d_95pct_int', 'intake L/D where flow first reaches 95% of peak'),
               ('l_d_95pct_exh', 'exhaust L/D where flow first reaches 95% of peak'),
               ('tool_ratio_peak_int', 'tool law / bench at intake best lift'),
               ('tool_ratio_peak_exh', 'tool law / bench at exhaust best lift')]
    subsets = [('all', lambda s: True), ('quality A/B, depression stated', lambda s: s['quality'] in 'AB' and s['dp_stated'] == 'y'),
               ('multi-point (>=4 lifts)', lambda s: s['n_points'] >= 4),
               ('stock heads', lambda s: s['stock'] == 'y'),
               ('stock heads, quality A/B', lambda s: s['stock'] == 'y' and s['quality'] in 'AB'),
               ('aftermarket/ported, quality A/B', lambda s: s['stock'] == 'n' and s['quality'] in 'AB')]
    for g in groups + ['ALL']:
        for sname, sf in subsets:
            sel = [s for s in summ if (g == 'ALL' or s['group'] == g) and sf(s)]
            for m, desc in metrics:
                r = dict(group=g, subset=sname, metric=m, description=desc)
                r.update(stats([s.get(m) for s in sel]))
                if r['n']:
                    pat.append(r)
    # stub pipe effect (L92 4.155 bore, same head, pipe vs no pipe)
    h = next(x for x in heads if x['id'] == 'l92-stock-4155')
    for L, a, b in zip(h['lift'], h['ex'], h['ex_nopipe']):
        pat.append(dict(group='2v wedge (incl. LS, BBC, SBF, SBC, Modular 2V)', subset='L92 stock, 4.155 bore, WCCH',
                        metric='exh_pipe_gain_at_%.3f_in' % L, description='exhaust cfm with 2.5 in stub / without',
                        n=1, median=round(a / b, 3), p10='', p90='', min='', max=''))
    with open(os.path.join(ROOT, 'patterns.csv'), 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=['group', 'subset', 'metric', 'description', 'n', 'median', 'p10', 'p90', 'min', 'max'], lineterminator='\n')
        w.writeheader()
        for r in pat:
            w.writerow(r)

    # ---------------- smallest change: cap on the seat that centres the law (cd 0.7 kept) ----------------
    fit = {}
    for g in groups:
        for side in ('int', 'exh'):
            for sname, sf in (('stock A/B', lambda s: s['stock'] == 'y' and s['quality'] in 'AB'), ('all A/B', lambda s: s['quality'] in 'AB'), ('all', lambda s: True)):
                v = [s['cf_seat_peak_' + side] for s in summ if s['group'] == g and sf(s) and s.get('cf_seat_peak_' + side)]
                if v:
                    fit[(g, side, sname)] = (len(v), round(st.median(v), 3), round(st.median(v) / 0.7, 3))
    with open(os.path.join(HERE, 'fitted_caps.csv'), 'w', newline='') as f:
        w = csv.writer(f, lineterminator='\n')
        w.writerow(['group', 'valve', 'subset', 'n_heads', 'median_cf_seat_at_best_lift', 'cap_on_seat_with_cd_0.7'])
        for k, v in sorted(fit.items()):
            w.writerow(list(k) + list(v))
    PROPOSED_CAP = {'2v wedge (incl. LS, BBC, SBF, SBC, Modular 2V)': {'int': 0.85, 'exh': 1.10},
                    '2v hemi / canted': {'int': 0.95, 'exh': 1.00},
                    '4v pent-roof (car)': {'int': 0.85, 'exh': 0.85}}

    # ---------------- tool comparison for chosen heads ----------------
    chosen = ['ls3-stock-hr', 'lt1-gen5-stock', 'l92-stock-4155', 'hemi57-eagle', 'bbc-858-l72', 'ford-z304', 'sbc-afr190-vortec', '2jzgte-stock-m2']
    tc = []
    for hid in chosen:
        h = next((x for x in heads if x['id'] == hid), None)
        if not h:
            continue
        dpu = h['dp'] or 28.0
        for side, key, vals in (('intake', 'dIn', h['in']), ('exhaust', 'dEx', h['ex'])):
            D = h[key]
            nv = nvalves(h, 'in' if side == 'intake' else 'ex')
            for L, v in zip(h['lift'], vals):
                if not v:
                    continue
                Dm, Lm = D * IN, L * IN
                tcfm = cfm_from_cda(tool_cda(nv, Dm, Lm), dpu)
                capp = PROPOSED_CAP[fam_group(h['family'])]['int' if side == 'intake' else 'exh']
                pcfm = cfm_from_cda(tool_cda(nv, Dm, Lm, 0.7, capp), dpu)
                tc.append(dict(head=hid, quality=h['q'], valve=side, n_valves=nv, d_in=D, d_mm=round(D * 25.4, 2),
                               lift_in=L, lift_mm=round(L * 25.4, 2), l_over_d=round(L / D, 3),
                               depression_inH2O=dpu, bench_cfm=v, tool_cfm=round(tcfm, 1), tool_over_bench=round(tcfm / v, 3),
                               proposed_cap=capp, proposed_cfm=round(pcfm, 1), proposed_over_bench=round(pcfm / v, 3),
                               bench_cd_curtain=round(cda_from_cfm(v, dpu) / (nv * math.pi * Dm * Lm), 3),
                               bench_cf_seat=round(cda_from_cfm(v, dpu) / (nv * math.pi * Dm * Dm / 4), 3)))
    with open(os.path.join(ROOT, 'tool_comparison.csv'), 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(tc[0].keys()), lineterminator='\n')
        w.writeheader()
        for r in tc:
            w.writerow(r)

    # ---------------- console report ----------------
    print('ideal cfm per in2 at 28 in H2O (compressible):', round(cfm_from_cda(IN * IN, 28), 2))
    print('ideal cfm per in2 at 25 / 10 in:', round(cfm_from_cda(IN * IN, 25), 2), round(cfm_from_cda(IN * IN, 10), 2))
    print('ratio 28/25 compressible vs sqrt:', round(psi(28) / psi(25), 4), round(math.sqrt(28 / 25), 4))
    print('ratio 28/10 compressible vs sqrt:', round(psi(28) / psi(10), 4), round(math.sqrt(28 / 10), 4))
    dp25mbar = 2500 / 249.089
    print('25 mbar = %.3f in H2O; 28/25mbar factor compressible %.4f sqrt %.4f' % (dp25mbar, psi(28) / psi(dp25mbar), math.sqrt(28 / dp25mbar)))
    for k, v in sorted(fit.items()):
        print('FIT', k, v)
    for hid in chosen:
        for side in ('intake', 'exhaust'):
            rr = [r for r in tc if r['head'] == hid and r['valve'] == side]
            if rr:
                big = [r for r in rr if r['l_over_d'] >= 0.25]
                print('TC', hid, side, 'all lifts tool/bench median', round(st.median(r['tool_over_bench'] for r in rr), 3),
                      'at L/D>=0.25', round(st.median(r['tool_over_bench'] for r in big), 3) if big else '',
                      'proposed', round(st.median(r['proposed_over_bench'] for r in rr), 3))
    print('heads', len(heads), 'rows', len(rows), 'with valves+cfm',
          sum(1 for r in rows if r['cd_curtain_int'] or r['cd_curtain_exh']))
    for r in pat:
        if r['subset'] in ('all', 'quality A/B, depression stated') and r['metric'] in ('ei_peak', 'cf_seat_peak_int', 'cf_seat_peak_exh', 'cd_curtain_lowlift_int', 'cd_curtain_lowlift_exh', 'l_d_95pct_int', 'l_d_95pct_exh', 'tool_ratio_peak_exh', 'tool_ratio_peak_int'):
            print(r['group'][:28].ljust(28), r['subset'][:14].ljust(14), r['metric'].ljust(24), r['n'], r['median'], r['p10'], r['p90'])


if __name__ == '__main__':
    main()
