"""Bend tables and bend-machine files (bendfiles.py; docs/ADDIN_RELIABILITY_2026-11-23.md item 4):
  - the brief's worked examples, in millimetres and in inches: R = 3 in (76.2 mm), a 90 deg bend takes 3.00 in
    (76.2 mm) of each leg and 4.71 in (119.7 mm) of arc, a 45 deg bend 1.24 in (31.6 mm) and 2.36 in (59.8 mm);
  - XYZ <-> LRA: the intersection points of a routed 3-D tube (router.chain_geometry) turned back into rows by the
    brief's conversion equal router.lra_schedule's rows (lengths, rotations with their sign, angles, radii);
  - the sign: a bend turning up after one turning left is +90 (right-hand rule about the feed), as the header says;
  - every table and file carries the sign convention and the column definitions; YBC and XYZ in inches are the mm
    files divided by 25.4; the total centreline length is stated;
  - cadtools attaches the files to a route's answer and the header to every bend table.
   python3 tests/test_bendfiles.py"""
import math
import os
import sys
import types

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))

FAILS = []


def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond:
        FAILS.append(msg)


import bendfiles as BF   # noqa: E402
import router as RT      # noqa: E402

# ---------------------------------------------------------------- the brief's worked examples, both units
for unit, R, leg in (('mm', 76.2, 200.0), ('in', 3.0, 200.0 / 25.4)):
    rows = BF.lra_from_xyz([((0, 0, 0), None), ((leg, 0, 0), R), ((leg, leg, 0), None)])
    T = leg - rows[0]['L']
    arc = R * math.radians(rows[0]['A'])
    want_T, want_arc = (76.2, 119.7) if unit == 'mm' else (3.00, 4.71)
    tol = 0.05 if unit == 'mm' else 0.005           # the brief rounds to 0.1 mm and 0.01 in
    ok(abs(rows[0]['A'] - 90) < 1e-9 and abs(T - want_T) < tol and abs(arc - want_arc) < tol
       and abs(rows[1]['L'] - rows[0]['L']) < 1e-9,
       '90 deg at R %g %s: tangent %.3f %s of each leg (brief %.2f), arc %.3f (brief %.2f)' % (R, unit, T, unit, want_T, arc, want_arc))
    c45 = (math.cos(math.radians(45)), math.sin(math.radians(45)), 0.0)
    rows45 = BF.lra_from_xyz([((0, 0, 0), None), ((leg, 0, 0), R), ((leg + leg * c45[0], leg * c45[1], 0), None)])
    T45 = leg - rows45[0]['L']
    arc45 = R * math.radians(rows45[0]['A'])
    want_T, want_arc = (31.6, 59.8) if unit == 'mm' else (1.24, 2.36)
    tol = 0.05 if unit == 'mm' else 0.005
    ok(abs(rows45[0]['A'] - 45) < 1e-9 and abs(T45 - want_T) < tol and abs(arc45 - want_arc) < tol,
       '45 deg at R %g %s: tangent %.3f (brief %.2f), arc %.3f (brief %.2f)' % (R, unit, T45, want_T, arc45, want_arc))

# ---------------------------------------------------------------- XYZ <-> LRA on a 3-D route
Q = [(0.0, 0.0, 0.0), (30.0, 0.0, 0.0), (30.0, 25.0, 5.0), (55.0, 30.0, 30.0), (80.0, 10.0, 35.0), (110.0, 10.0, 35.0)]
geo = RT.chain_geometry(Q, 6.35)
el = geo['elems']
rows = RT.lra_schedule(el)
pts = BF.xyz_points(el)
back = BF.lra_from_xyz(pts)
same = len(rows) == len(back) and all(
    abs(a['L'] - b['L']) < 1e-6 and (a['A'] is None) == (b['A'] is None) and (a['A'] is None or abs(a['A'] - b['A']) < 1e-6) and
    (a['R'] is None) == (b['R'] is None) and (a['R'] is None or abs(a['R'] - b['R']) < 1e-6) and
    (a['CLR'] is None or abs(a['CLR'] - b['CLR']) < 1e-9) for a, b in zip(rows, back))
ok(same and any(r['R'] and r['R'] < 0 for r in rows) or same and any(r['R'] and r['R'] > 0 for r in rows),
   'a 4-bend 3-D tube: XYZ points back to LRA match lra_schedule exactly (R %s)' % [round(r['R'], 2) if r['R'] is not None else None for r in rows])
ok(all(math.dist(p, q) < 1e-6 for (p, _r), q in zip(pts[1:-1], Q[1:-1])), 'its intersection points are the polyline corners the route was fitted to')
tot = BF.total_length(rows)
ok(abs(tot - sum(RT.elem_len(e) for e in el)) < 1e-6, 'total centreline length = sum L + sum CLR x A: %.4f cm' % tot)

# ---------------------------------------------------------------- the sign
sg = BF.lra_from_xyz([((0, 0, 0), None), ((100, 0, 0), 20.0), ((100, 100, 0), 20.0), ((100, 100, 100), None)])
ok(abs(sg[1]['R'] - 90.0) < 1e-9, 'feed +X, bend to +Y, then bend up to +Z: R = %+.1f (counter-clockwise looking back along +Y)' % sg[1]['R'])
geo2 = RT.chain_geometry([(0, 0, 0), (10, 0, 0), (10, 10, 0), (10, 10, 10)], 2.0)
ok(abs(RT.lra_schedule(geo2['elems'])[1]['R'] - 90.0) < 1e-6, 'lra_schedule gives the same +90 on the routed version')

# ---------------------------------------------------------------- the texts
rows_cm = RT.lra_schedule(el)
tab = BF.lra_table('Primary 1', rows_cm)
ok('+R = counter-clockwise viewed from the bender front' in tab and 'left-hand machine' in tab and
   all(k + ':' in tab for k, _v in BF.COLUMNS) and 'Total centreline length' in tab,
   'the LRA table header: sign convention, a definition for every column, total length')
ok('[%.3f]' % (rows_cm[0]['L'] * 10 / 25.4) in tab, 'and each length in mm with inches in brackets')
ym, yi = BF.ybc_text('Primary 1', rows_cm, 'mm'), BF.ybc_text('Primary 1', rows_cm, 'in')
num = lambda t: [[float(x) for x in l.split('\t')] for l in t.splitlines() if l and not l.startswith('#')]
nm, ni = num(ym), num(yi)
ok(len(nm) == len(rows_cm) and all(abs(a[0] / 25.4 - b[0]) < 3e-4 and (len(a) < 4 or abs(a[3] / 25.4 - b[3]) < 3e-4) and a[1:3] == b[1:3]
                                   for a, b in zip(nm, ni)), 'YBC in inches = YBC in mm / 25.4, angles the same')
ok(nm[0][1] == 0.0 and '+R = counter-clockwise' in ym and 'B of bend 1 is written 0' in ym, 'YBC: first B written 0, header with the sign')
xm, xi = BF.xyz_text('Primary 1', el, 'mm'), BF.xyz_text('Primary 1', el, 'in')
pm, pi_ = num(xm), num(xi)
ok(len(pm) == len(pts) and len(pm[0]) == 3 and len(pm[1]) == 4 and all(abs(a[k] / 25.4 - b[k]) < 1e-4 for a, b in zip(pm, pi_) for k in range(len(a))),
   'XYZ: ends without a radius, inner points with one; inches = mm / 25.4')
ok(abs(pm[1][3] - 63.5) < 1e-3 and '+R = counter-clockwise' in xm, 'XYZ radius 63.5 mm (the 6.35 cm the route used); sign stated')
fl = BF.files_for('Primary 1', el)
ok([f['name'] for f in fl] == ['Primary 1 LRA.txt', 'Primary 1 YBC mm.txt', 'Primary 1 YBC in.txt', 'Primary 1 XYZ mm.txt', 'Primary 1 XYZ in.txt'],
   'five files per tube: %s' % [f['name'] for f in fl])

# ---------------------------------------------------------------- cadtools attaches them
adsk = types.ModuleType('adsk')
core = types.ModuleType('adsk.core')
fusion = types.ModuleType('adsk.fusion')
adsk.core, adsk.fusion = core, fusion
for n in ('HTMLEventHandler', 'CommandCreatedEventHandler', 'InputChangedEventHandler', 'CommandEventHandler', 'ApplicationEventHandler', 'CustomEventHandler'):
    setattr(core, n, object)
sys.modules.update({'adsk': adsk, 'adsk.core': core, 'adsk.fusion': fusion})
import cadtools as CT    # noqa: E402
CT._LAST_TUBES[:] = [{'name': 'Primary 1', 'elems': el, 'od': 4.445}]
items = [{'name': 'Primary 1', 'lra': rows_cm, 'ok': True}]
res = CT._route_result('Built.', [], [{'param': True}], items, False, types.SimpleNamespace(ntri=0, npoints=0, e_cover=0), {})
ok([f['name'] for f in res['files']] == [f['name'] for f in fl] and res['items'][0]['lra_header'][0].startswith('Rotation sign: +R'),
   'a route\'s answer carries the five files and each bend table its header')

print('test_bendfiles: ' + ('%d FAIL' % len(FAILS) if FAILS else 'all pass'))
sys.exit(1 if FAILS else 0)
