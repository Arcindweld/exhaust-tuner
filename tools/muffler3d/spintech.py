#!/usr/bin/env python3
"""spintech.py - a Spintech-style muffler in 3-D, still gas (docs/MUFFLER_3D_1_2026-12-25.md). Needs gmsh and the built program.

The inside is read off FIG. 2 of US 5,824,972 (Butler, 1998; expired), whose six scrolls are the count and layout SpinTech's own picture
and 3000-series page give. The figure has no dimensions; scaled so its case is the 3331's 8.5 in (215.9 mm) wide, it is 13.1 in
(333 mm) long with 2.44 in (62 mm) pipes, against the 3331's 13 and 2.5 in. So the sizes are the patent drawing's, good to a few per cent of it, and NOT
measured on a 3331. Left out: gas flow, the metering screens, the pipes' flares."""
import json, math, os, subprocess, tempfile

B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'rust', 'et_fem', 'target', 'release', 'exhaust-tuner-fem')
W, H, L, DP, LP, SHEET = 215.9, 101.6, 330.2, 60.3, 60.0, 1.5      # mm; pipe bore of 2.5 in x 16 ga tube; sheet 16 ga, ASSUMED (patent: 14 to 20 ga)
MM = 215.9 / 581                                                   # mm a pixel of the figure
# the sheet's centre line about the scroll's centre: angle from the case's middle line, turning downstream first (degrees), radius (pixels)
SPIRAL = [(-6, 132), (12, 124), (36, 112), (77, 100), (130, 92), (180, 89), (225, 93), (269, 97), (315, 94), (357, 89), (378, 82)]
# centres: side (-1, +1), distance from the middle line, distance from the inlet end (pixels)
CENTRES = [(-1, 154.5, 122), (-1, 144.5, 325), (-1, 137.5, 530), (1, 172.5, 209), (1, 135.5, 416), (1, 97.5, 626)]
VENT_AT, VENT = 168, 2.1   # the three rows of vents as one full-height slit of about their open area (30 holes of about 3 mm: ESTIMATED)


def radius(a):
    """monotone cubic through SPIRAL (Fritsch and Carlson)"""
    x, y = zip(*SPIRAL)
    n = len(x); h = [x[i + 1] - x[i] for i in range(n - 1)]; d = [(y[i + 1] - y[i]) / h[i] for i in range(n - 1)]
    m = [d[0]] + [0 if d[i - 1] * d[i] <= 0 else 2 / (1 / d[i - 1] + 1 / d[i]) for i in range(1, n - 1)] + [d[-1]]
    i = max(0, min(n - 2, next((j for j in range(n - 1) if a <= x[j + 1]), n - 2)))
    t = (a - x[i]) / h[i]
    return MM * (y[i] * (1 + 2 * t) * (1 - t) ** 2 + m[i] * h[i] * t * (1 - t) ** 2 + y[i + 1] * t * t * (3 - 2 * t) + m[i + 1] * h[i] * t * t * (t - 1))


def sheet(c, a0, a1, n):
    """one scroll's sheet between two angles: its two faces as (across, along) points in mm"""
    s, x0, z0 = c
    def p(a):
        r, q = radius(a), math.radians(a)
        return (r * math.cos(q), r * math.sin(q))
    faces = ([], [])
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        (x, z), (u, v), (u1, v1) = p(a), p(min(a + .5, 378)), p(max(a - .5, -6))
        t = math.hypot(u - u1, v - v1); nx, nz = (v - v1) / t, -(u - u1) / t
        for f, k in zip(faces, (SHEET / 2, -SHEET / 2)):
            f.append((s * (MM * x0 - x - k * nx), MM * z0 + z + k * nz))
    return faces


def pieces(centres, vents):
    out = []
    for c in centres:
        if vents:
            g = math.degrees(VENT / radius(VENT_AT)) / 2
            out += [sheet(c, -6, VENT_AT - g, 22), sheet(c, VENT_AT + g, 378, 26)]
        else:
            out.append(sheet(c, -6, 378, 46))
    return out


def geo(centres, vents, h, curve):
    g = 'SetFactory("OpenCASCADE");\nGeometry.OCCBooleanPreserveNumbering=1;\nBox(1)={%g,%g,0,%g,%g,%g};\nCylinder(2)={0,0,%g,0,0,%g,%g}; Cylinder(3)={0,0,%g,0,0,%g,%g};\n' % (
        -W / 2, -H / 2, W, H, L, -LP, LP, DP / 2, L, LP, DP / 2)
    vol = []
    for i, (a, b) in enumerate(pieces(centres, vents)):
        k = 1000 * (i + 1)
        for j, (x, z) in enumerate(a + b[::-1]):
            g += 'Point(%d)={%.5f,%g,%.5f};\n' % (k + j, x, -H / 2, z)
        n, m = len(a), 2 * len(a)
        g += 'Spline(%d)={%d:%d}; Line(%d)={%d,%d}; Spline(%d)={%d:%d}; Line(%d)={%d,%d};\n' % (k, k, k + n - 1, k + 1, k + n - 1, k + n, k + 2, k + n, k + m - 1, k + 3, k + m - 1, k)
        g += 'Curve Loop(%d)={%d:%d}; Plane Surface(%d)={%d};\ne%d()=Extrude{0,%g,0}{Surface{%d};};\n' % (k, k, k + 3, k, k, i, H, k)
        vol.append('e%d(1)' % i)
    g += 'c()=BooleanDifference{Volume{1};Delete;}{Volume{%s};Delete;};\n' % ','.join(vol) if vol else 'c()={1};\n'
    g += 'v()=BooleanFragments{Volume{c()};Delete;}{Volume{2,3};Delete;};\nIf (#v()!=3)\n Error("the inside fell into %g pieces",#v()); Exit;\nEndIf\n'
    g += 'Dilate{{0,0,0},0.001}{Volume{v()};}\n'
    g += 'Physical Volume("case")={v(0)}; Physical Volume("in")={v(1)}; Physical Volume("out")={v(2)};\ne=1e-5;\n'
    for n, z in (('port1', -LP), ('port2', L + LP)):
        g += 'Physical Surface("%s")=Surface In BoundingBox{-1,-1,%g-e,1,1,%g+e};\n' % (n, z / 1000, z / 1000)
    return g + 'Mesh.MeshSizeMax=%g; Mesh.MeshSizeFromCurvature=%g; Mesh.ElementOrder=2; Mesh.HighOrderOptimize=1; Mesh.MshFileVersion=2.2;\n' % (h, curve)


def solve(centres, f, vents=False, h=.02, curve=20, c=495.0):
    """curve: elements a full turn; under about 20 the flat facets of a 1.5 mm sheet cut each other. c: the gas's sound speed, 495 m/s at about 330 C (626 F), ASSUMED"""
    with tempfile.TemporaryDirectory() as d:
        t = lambda n: os.path.join(d, n)
        open(t('m.geo'), 'w').write(geo(centres, vents, h, curve))
        o = subprocess.run(['gmsh', '-3', t('m.geo'), '-o', t('m.msh'), '-v', '2'], capture_output=True, text=True)
        if 'Error' in o.stdout + o.stderr or not os.path.exists(t('m.msh')):
            raise SystemExit('gmsh: ' + (o.stdout + o.stderr)[-500:])
        rho = 101325 * 1.4 / (c * c)
        json.dump(dict(gas=dict(c=c, rho=rho), open=[['case', 'in'], ['case', 'out']], ports=[dict(name='port1', pipe=LP / 1000), dict(name='port2', pipe=LP / 1000)], freqs=f), open(t('c.json'), 'w'))
        r = subprocess.run([B, t('c.json'), '--mesh', t('m.msh')], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        if r.returncode:
            raise SystemExit(r.stderr[-300:])
        return json.loads(r.stdout)


def main():
    f = [25 * i for i in range(3, 114)]
    band = lambda r, a: -10 * math.log10(sum(v) / len(v)) if (v := [10 ** (-p['tl'] / 10) for p in r['points'] if a / 2 ** .5 <= p['f'] < a * 2 ** .5]) else 0
    print('scroll: body %.0f mm, over the lip %.0f mm, mouth %.0f mm (radii at 354 and -6 degrees)' % (2 * radius(180), radius(-6) + radius(180), radius(-6) - radius(354)))
    out = []
    d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'validation', 'muffler3d', 'spintech_still_gas.json')
    def save(**k):
        json.dump(dict(what=__doc__, octaves_hz=[125, 250, 500, 1000, 2000], runs=out, **k), open(d, 'w'), indent=1)
    for n, a in (('empty case', dict(centres=[])), ('3 scrolls, one row', dict(centres=CENTRES[:3])), ('6 scrolls', dict(centres=CENTRES)), ('6 scrolls, vents', dict(centres=CENTRES, vents=True))):
        r = solve(f=f, **a)
        b = [round(band(r, x), 1) for x in (125, 250, 500, 1000, 2000)]
        out.append(dict(inside=n, unknowns=r['unknowns'], octaves_dB=b, tl=[[p['f'], round(p['tl'], 2)] for p in r['points']]))
        print('%-20s %6d unknowns, case %.2f L   %s   %s' % (n, r['unknowns'], 1000 * r['volumes_m3']['case'], b, r['notes'][:1]), flush=True)
        save()
    r = solve(CENTRES, f[::8], h=.014, curve=30)      # the mesh check: every eighth frequency
    e = [abs(p['tl'] - q[1]) for p, q in zip(r['points'], out[2]['tl'][::8])]
    k = dict(unknowns=r['unknowns'], points=len(e), mean_dB=round(sum(e) / len(e), 3), max_dB=round(max(e), 3))
    print('mesh check, 6 scrolls', k, flush=True)
    save(mesh_check=k)


if __name__ == '__main__':
    main()
