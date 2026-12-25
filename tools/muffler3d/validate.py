#!/usr/bin/env python3
"""validate.py [size] - exhaust-tuner-fem (rust/et_fem) and the plane-wave model (tools/muffler/model.js) against the published
measurements in validation/muffler-cases (C04, C07, C08), point by point. Needs gmsh, node and the built program
(cargo build --release --manifest-path rust/et_fem/Cargo.toml). size: largest element edge in metres (0.011).
Writes validation/muffler3d/cans.json."""
import glob, json, math, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
EXE = os.path.join(ROOT, 'rust', 'et_fem', 'target', 'release', 'exhaust-tuner-fem')
C, RHO = 343.7, 1.2     # room air: C01's and C05's stated sound speed; the density cancels but for the packing's X
MODEL = '''const m=require(process.argv[1]),[G,P,K,f,c,rho,M]=JSON.parse(process.argv[2]),g={c,rho,mu:1.8e-5,nu:1.5e-5,gamma:1.4,Pr:.71};
const e=m.perforated({d:G.d,D:G.D,L:G.L,sigma:P.open,dh:P.dh,t:P.t,M,pack:K?{sigma:K[1],model:K[0]}:null});
console.log(JSON.stringify(f.map(x=>m.TL(e(x,g),g,G.d))))'''


def load(n):
    return json.load(open(glob.glob(os.path.join(ROOT, 'validation', 'muffler-cases', n + '_*.json'))[0]))


def cases():
    m = lambda o: o['mm'] / 1000
    c4, c7, c8 = load('C04'), load('C07'), load('C08')
    g = c4['geometry']['long']
    yield ('C04 long resonator, 2 % open, empty', dict(D=m(g['shell_d']), L=m(g['perforated_length']), d=m(g['pipe_d'])),
           dict(open=g['porosity'], t=m(g['wall']), dh=m(g['hole_d'])), None, c4['measured']['long_resonator'])
    g, a, p = c7['geometry'], c7['geometry']['silencers']['A'], c7['perforate']
    yield ('C07 Kirby silencer A, packed', dict(D=m(a['shell_d']), L=m(a['length']), d=m(g['airway_d'])),
           dict(open=p['porosity'], t=m(p['wall']), dh=m(p['hole_d'])), ('db', 30716), c7['measured']['A_M0'])
    yield ('C07 Kirby silencer A, packed, gas flowing at Mach 0.15', dict(D=m(a['shell_d']), L=m(a['length']), d=m(g['airway_d'])),
           dict(open=p['porosity'], t=m(p['wall']), dh=m(p['hole_d'])), ('db', 30716), c7['measured']['A_M0.15'])
    g = c8['geometry']
    for k, o, s in (('empty_8.4pct_2.49', .084, None), ('packed100_8.4pct_2.49', .084, 4896), ('packed100_25.7pct_2.49', .257, 4896),
                    ('packed200_8.4pct_2.49', .084, 17378), ('packed200_25.7pct_2.49', .257, 17378)):
        yield ('C08 ' + k, dict(D=m(g['shell_d']), L=m(g['length']), d=m(g['core_id'])), dict(open=o, t=m(g['core_wall']), dh=.00249),
               s and ('roving', s), c8['measured'][k])


def main():
    size = sys.argv[1] if len(sys.argv) > 1 else '0.011'
    out = []
    with tempfile.TemporaryDirectory() as tmp:
        msh, cf = os.path.join(tmp, 'can.msh'), os.path.join(tmp, 'can.json')
        for name, G, P, K, meas in cases():
            f = sorted({q['f_Hz'] for q in meas})
            subprocess.run(['gmsh', '-3', os.path.join(HERE, 'can.geo'), '-v', '1', '-o', msh, '-setnumber', 'h', size]
                           + [x for k, v in G.items() for x in ('-setnumber', k, str(v))], check=True)
            case = dict(gas=dict(c=C, rho=RHO), parts=4, open=[['core', 'in'], ['core', 'out']], perforated=[dict(between=['core', 'annulus'], **P)],
                        ports=[dict(name='port1', pipe=.06), dict(name='port2', pipe=.06)], freqs=f)
            if K:
                case['packing'] = dict(annulus=dict(fit=K[0], resistivity=K[1]))
            mach = 0.15 if 'Mach' in name else 0
            if mach:
                case['flow'] = dict(volumes=['in', 'core', 'out'], along=[0, 0, 1], mach=mach, law='kirby-cummings', friction_velocity=2.56)
            json.dump(case, open(cf, 'w'))
            r = json.loads(subprocess.run([EXE, cf, '--mesh', msh], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, check=True).stdout)
            tl = {q['f']: q['tl'] for q in r['points']}
            pw = dict(zip(f, json.loads(subprocess.check_output(['node', '-e', MODEL, os.path.join(ROOT, 'tools', 'muffler', 'model.js'),
                                                                 json.dumps([G, P, K, f, C, RHO, mach])]))))
            cross = 3.8317 * C / (math.pi * G['D'])
            print('%s (%d unknowns; first mode both pipes on the axis drive: %.0f Hz)' % (name, r['unknowns'], cross))
            rows = []
            for q in meas:
                x, v = q['f_Hz'], q['value_dB']
                rows.append(dict(f_Hz=x, measured_dB=v, plane_dB=round(pw[x], 1), fem_dB=round(tl[x], 1)))
                print('  %5d Hz  measured %5.1f   plane wave %5.1f (%+5.1f)   3-D %5.1f (%+5.1f)' % (x, v, pw[x], pw[x] - v, tl[x], tl[x] - v))
            out.append(dict(case=name, unknowns=r['unknowns'], points=rows))
    d = os.path.join(ROOT, 'validation', 'muffler3d')
    os.makedirs(d, exist_ok=True)
    json.dump(dict(what='exhaust-tuner-fem and the plane-wave model against published measurements (tools/muffler3d/validate.py)',
                   largest_edge_m=float(size), c_m_s=C, rho_kg_m3=RHO, cases=out), open(os.path.join(d, 'cans.json'), 'w'), indent=1)
    p = [q for c in out if 'packed' in c['case'] and 'C08' in c['case'] for q in c['points']]
    e = lambda k: sorted(abs(q[k] - q['measured_dB']) for q in p)
    print('packed C08, %d points: mean error plane wave %.1f dB (largest %.1f), 3-D %.1f dB (largest %.1f)' % (
        len(p), sum(e('plane_dB')) / len(p), e('plane_dB')[-1], sum(e('fem_dB')) / len(p), e('fem_dB')[-1]))


main()
