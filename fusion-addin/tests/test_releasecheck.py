"""The print-file release check (releasecheck.py, cadtools._release_job / exportPrint, docs/ADDIN_RELIABILITY_2026-11-23.md
item 2), offline. Tubes are made as closed revolved meshes from an (axial, radius) profile, with a joint at z = 50 mm:
  - a good tube (a plain seam) passes every check and its report says what was verified;
  - each failure class is built on purpose and must be refused: a 0.2 mm (0.008 in) axial gap between two parts, a
    0.1 mm deep groove 0.3 mm wide at the seam, a 0.05 mm step across it, a hole (one triangle missing), a flipped
    triangle, a degenerate triangle, inside-out normals, a fin (an edge in three triangles), facets too coarse to
    print round, an undeclared bore step, a sliver face and a short edge by the joint, a void shell, an open shell,
    two lumps, and a check that was not run;
  - things that are meant to be there pass: a declared lap-tongue bore step, a 15 degree cone leaving the joint, a
    tube end;
  - the facet table matches the brief's (n >= pi / acos(1 - s / r));
  - cadtools' glue against a stand-in API: the exact slices (planeIntersection's wire edges, stroked) chained and
    walked, the B-rep facts, the seams found from circular edges, the pictures asked of the viewport with the camera
    put back; exportPrint writes the STL and 3MF only when the check passes and removes an old file when it refuses.
   python3 tests/test_releasecheck.py"""
import math
import os
import sys
import tempfile
import types
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))

FAILS = []


def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond:
        FAILS.append(msg)


import releasecheck as REL   # noqa: E402
import roundcheck as RND     # noqa: E402

N = 160
RO, RI = 25.4, 23.0


def revolve(profile, n=N, z_shift=0.0):
    """A closed surface of revolution about z from a closed (z, r) profile loop: one ring of n vertices per profile
    point, bands between consecutive rings, wound consistently and turned outward."""
    V, T = [], []
    for z, r in profile:
        for j in range(n):
            a = 2 * math.pi * j / n
            V.append((r * math.cos(a), r * math.sin(a), z + z_shift))
    m = len(profile)
    for k in range(m):
        k2 = (k + 1) % m
        for j in range(n):
            j2 = (j + 1) % n
            a, b, c, d = k * n + j, k2 * n + j, k2 * n + j2, k * n + j2
            T += [(a, b, c), (a, c, d)]
    vol = sum(REL._dot(V[a], (V[b][1] * V[c][2] - V[b][2] * V[c][1], V[b][2] * V[c][0] - V[b][0] * V[c][2],
                              V[b][0] * V[c][1] - V[b][1] * V[c][0])) for a, b, c in T)
    if vol < 0:
        T = [(a, c, b) for a, b, c in T]
    return V, T


def tube(outer, inner):
    """outer and inner: [(z, r)] from z = 0 to 100; closed by the end faces."""
    return revolve(list(outer) + list(reversed(inner)))


def join(*meshes):
    V, T = [], []
    for v, t in meshes:
        b = len(V)
        V += v
        T += [(a + b, c + b, d + b) for a, c, d in t]
    return V, T


J = {'o': (0.0, 0.0, 50.0), 'n': (0.0, 0.0, 1.0), 'label': 'the joint at 50 mm'}
plain_o = [(0.0, RO), (50.0, RO), (100.0, RO)]
plain_i = [(0.0, RI), (50.0, RI), (100.0, RI)]


def walk(mesh, declared=None, joint=J):
    rows = REL.mesh_walk(mesh[0], mesh[1], joint, RO + 1.0)
    return REL.walk_check('piece', dict(joint), rows, declared, source='mesh')


# ---------------------------------------------------------------- the good tube
good = tube(plain_o, plain_i)
mc = REL.mesh_check(*good)
w = walk(good)
ok(mc['ok'] and mc['shells'] == 1 and mc['volume_mm3'] > 0, 'a plain tube: ' + mc['line'][:110])
vol_true = math.pi * (RO ** 2 - RI ** 2) * 100 * (N / (2 * math.pi)) * math.sin(2 * math.pi / N)
ok(abs(mc['volume_mm3'] - vol_true) < 1e-6 * vol_true, 'its volume is the faceted annulus: %.1f mm3' % mc['volume_mm3'])
ok(w['ok'] and w['facets'] == [N] and w['base_loops'] == 2, 'the walk across its seam: no problem, 2 loops, %s facets' % w['facets'])
ok(len(REL.stations()) == 60 and abs(REL.stations()[29] + 0.05) < 1e-12 and abs(REL.stations()[-1] - 2.95) < 1e-12,
   '60 slices, 0.1 mm apart, +-0.05 to +-2.95 mm from the joint (none on it)')

# ---------------------------------------------------------------- each failure class
gap = join(tube([(0.0, RO), (49.9, RO)], [(0.0, RI), (49.9, RI)]), revolve([(50.1, RO), (100.0, RO), (100.0, RI), (50.1, RI)]))
mg, wg = REL.mesh_check(*gap), walk(gap)
ok(not mg['ok'] and mg['shells'] == 2, 'a 0.2 mm axial gap: the mesh is two shells (%s)' % '; '.join(mg['why']))
ok(not wg['ok'] and wg['gap_mm'] is not None and abs(wg['gap_mm'] - 0.2) < 1e-9 and 'close it' in wg['problems'][0],
   'and the walk sees the missing contour, %.2f mm wide: "%s"' % (wg['gap_mm'] or 0, wg['problems'][0][:150]))
groove = tube([(0.0, RO), (49.85, RO), (49.85, RO - 0.1), (50.15, RO - 0.1), (50.15, RO), (100.0, RO)], plain_i)
mgr, wgr = REL.mesh_check(*groove), walk(groove)
ok(mgr['ok'] and not wgr['ok'] and any('groove or step' in p for p in wgr['problems']),
   'a 0.1 mm deep, 0.3 mm groove: watertight, but the walk refuses it: "%s"' % (wgr['problems'] or [''])[0][:140])
step = tube([(0.0, RO), (50.0, RO), (50.0, RO - 0.05), (100.0, RO - 0.05)], plain_i)
ws = walk(step)
ok(not ws['ok'] and any('jumps' in p and 'outside' in p for p in ws['problems']), 'a 0.05 mm step: "%s"' % (ws['problems'] or [''])[0][:140])
V, T = good
hole = (V, T[:5] + T[6:])
mh = REL.mesh_check(*hole)
ok(not mh['ok'] and mh['boundary'] == 3, 'one triangle missing: %s' % '; '.join(mh['why']))
flip = (V, [T[0][::-1]] + T[1:])
mf = REL.mesh_check(*flip)
ok(not mf['ok'] and mf['flipped'] == 3, 'one triangle flipped: %s' % '; '.join(mf['why']))
degen = (V + [V[0], V[1]], T + [(0, 1, len(V))])
md = REL.mesh_check(*degen)
ok(not md['ok'] and md['degenerate'] >= 1, 'a degenerate triangle (a vertex repeated at the same place): %s' % '; '.join(md['why']))
inv = (V, [t[::-1] for t in T])
mi = REL.mesh_check(*inv)
ok(not mi['ok'] and mi['volume_mm3'] < 0 and 'inward' in mi['line'], 'inside out: %s' % '; '.join(mi['why']))
fin = (V + [(0.0, 0.0, 200.0)], T + [(T[0][0], T[0][1], len(V))])
mfi = REL.mesh_check(*fin)
ok(not mfi['ok'] and mfi['nonmanifold'] == 1, 'a fin on an edge: %s' % '; '.join(mfi['why']))
coarse = revolve(list(plain_o) + list(reversed(plain_i)), n=40)
fc = REL.facet_check(RO, walk(coarse)['facets'][0])
ok(not fc['ok'] and fc['need'] == 80 and '40 facets' in fc['line'], 'facets too coarse: ' + fc['line'][:130])
lap = tube(plain_o, [(0.0, RI), (50.0, RI), (50.0, 24.1), (100.0, 24.1)])
ok(not walk(lap)['ok'], 'a bore step that nobody declared is refused')
wl = walk(lap, declared={1: (RI, 24.1)})
ok(wl['ok'], 'the same step declared as the lap tongue\'s (bore %.1f to %.1f mm) passes' % (RI, 24.1))
ok_l, lines_l = REL.release('PIECE 2', REL.solid_check({'is_solid': True, 'lumps': 1, 'shells': [(True, False)]}),
                            [dict(wl, label='the tongue join at cut 1')], REL.sliver_check([], [], [J], RO), REL.mesh_check(*lap),
                            REL.facet_check(RO, N, None), REL.fit_check([(True, 'lap')]))
seams_l = [l for l in lines_l if 'Seams' in l][0]
ok(ok_l and 'walked: the tongue join at cut 1 (mesh; the bore steps 23.000 mm (0.90551 in) to 24.100 mm (0.94882 in) as declared)' in seams_l,
   'round three: a passing report names each joint walked and the step declared at it: ' + seams_l.strip()[-150:])
wl2 = walk(lap, declared={1: (RI, 23.5)})
ok(not wl2['ok'] and 'should step' in wl2['problems'][0], 'declared 0.5 mm but stepping 1.1 mm: refused')
t15 = math.tan(math.radians(15))
cone = tube([(0.0, RO), (50.0, RO), (53.5, RO + 3.5 * t15)] + [(z, RO + (z - 50.0) * t15) for z in (60.0, 100.0)],
            [(0.0, RI), (50.0, RI)] + [(z, RI + (z - 50.0) * t15) for z in (53.5, 60.0, 100.0)])
ok(walk(cone)['ok'], 'a 15 degree cone leaving the joint (0.027 mm more radius every 0.1 mm) is not a step')
end = walk(good, joint={'o': (0.0, 0.0, 100.0), 'n': (0.0, 0.0, 1.0), 'label': 'the end'})
ok(end['ok'] and end.get('end'), 'an end face (nothing beyond it) is recognised and not judged as a seam')

# ---------------------------------------------------------------- B-rep facts, slivers, the whole report
ok(REL.solid_check({'is_solid': True, 'lumps': 1, 'shells': [(True, False)]})['ok'], 'one lump, one closed shell: passes')
for facts, word in (({'is_solid': True, 'lumps': 1, 'shells': [(True, False), (True, True)]}, 'void'),
                    ({'is_solid': True, 'lumps': 1, 'shells': [(False, False)]}, 'open'),
                    ({'is_solid': True, 'lumps': 2, 'shells': [(True, False), (True, False)]}, 'separate pieces'),
                    ({'is_solid': False, 'lumps': 1, 'shells': [(False, False)]}, 'not a solid')):
    r = REL.solid_check(facts)
    ok(not r['ok'] and word in r['line'], 'refused: ' + r['line'][:120])
sl = REL.sliver_check([(0.4, (RO, 0.0, 51.0)), (0.4, (RO, 0.0, 80.0)), (300.0, (RO, 0.0, 50.0))],
                      [(0.05, (RO, 0.0, 49.0)), (5.0, (RO, 0.0, 49.0))], [J], RO)
ok(not sl['ok'] and len(sl['problems']) == 2 and 'sliver face of 0.400 mm2' in sl['problems'][0] and 'short edge' in sl['problems'][1],
   'a 0.4 mm2 face and a 0.05 mm edge by the joint are listed; the same face 30 mm away is not')
round_rep = RND.check(good, centreline=[(0.0, 0.0, 0.0), (0.0, 0.0, 100.0)])
fit = REL.fit_check([(True, 'lap tongues 1.1 mm thick'), (True, 'no overlap')])
ok_all, lines = REL.release('PIECE 1', REL.solid_check({'is_solid': True, 'lumps': 1, 'shells': [(True, False)]}), [w], REL.sliver_check([], [], [J], RO),
                            mc, REL.facet_check(RO, N, round_rep), fit, None)
text = '\n'.join(lines)
ok(ok_all and lines[0] == 'RELEASE CHECK PIECE 1: PASSED, file written' and 'no gap, groove, step or missing contour' in text and
   '4 Seam pictures: not made' in text and '80 for 0.02 mm, 112 for the 0.01 mm' in text,
   'the good piece passes, and the report says what was verified:\n' + text)
ok_m, lines_m = REL.release('PIECE 1', REL.solid_check({'is_solid': True, 'lumps': 1, 'shells': [(True, False)]}), None,
                            REL.sliver_check([], [], [J], RO), mc, REL.facet_check(RO, N, round_rep), fit, 'x')
ok(not ok_m and 'NOT CHECKED' in lines_m[2] and lines_m[0].endswith('REFUSED, no file written'), 'a check not run refuses the file: ' + lines_m[2].strip())
ok(not REL.release('P', None, [w], sl, mc, fc, fit)[0], 'missing B-rep facts refuse the file')
ok(not REL.release('P', REL.solid_check({'is_solid': True, 'lumps': 1, 'shells': [(True, False)]}), [w],
                   REL.sliver_check([], [], [J], RO), mc, REL.facet_check(RO, N, round_rep),
                   REL.fit_check([(False, 'overlaps PIECE 2')]))[0], 'a keying failure (pieces overlap) refuses the file')
ok(REL.facet_table() == [(25.4, [80, 56, 36]), (50.8, [112, 80, 51]), (76.2, [138, 97, 62]), (101.6, [159, 112, 71]), (152.4, [194, 138, 87])],
   'the facet table is the brief\'s (1, 2, 3, 4, 6 in OD at 0.01 / 0.02 / 0.05 mm)')

# ---------------------------------------------------------------- chaining the exact slice's stroked edges
arcs = []
for q in range(4):
    pts = [(RO * math.cos(math.pi / 2 * (q + f / 20.0)), RO * math.sin(math.pi / 2 * (q + f / 20.0)), 50.05) for f in range(21)]
    arcs.append(pts if q % 2 else pts[::-1])
arcs = [arcs[2], arcs[0], arcs[3], arcs[1]]
lp = REL.loops_from_polylines(arcs, (0.0, 0.0, 50.05), (0.0, 0.0, 1.0))
sm = REL.summarise(lp, RO + 1)
ok(len(lp) == 1 and lp[0][0] and sm['loops'] and abs(sm['loops'][0]['r'] - RO) < 1e-3,
   'four arcs, shuffled and two reversed, chain into one closed loop of radius %.4f mm' % (sm['loops'][0]['r'] if sm['loops'] else 0))

# ---------------------------------------------------------------- cadtools' glue against a stand-in API
adsk = types.ModuleType('adsk')
core = types.ModuleType('adsk.core')
fusion = types.ModuleType('adsk.fusion')
adsk.core, adsk.fusion = core, fusion
for n in ('HTMLEventHandler', 'CommandCreatedEventHandler', 'InputChangedEventHandler', 'CommandEventHandler', 'ApplicationEventHandler', 'CustomEventHandler'):
    setattr(core, n, object)
sys.modules.update({'adsk': adsk, 'adsk.core': core, 'adsk.fusion': fusion})


class P3(object):
    def __init__(self, x, y, z):
        self.x, self.y, self.z = float(x), float(y), float(z)

    @staticmethod
    def create(x=0.0, y=0.0, z=0.0):
        return P3(x, y, z)


class Plane(object):
    @staticmethod
    def create(o, n):
        p = Plane()
        p.o, p.n = o, n
        return p


core.Point3D, core.Vector3D, core.Plane = P3, P3, Plane
core.Curve3DTypes = types.SimpleNamespace(Circle3DCurveType='circle', Arc3DCurveType='arc', Line3DCurveType='line')
core.VisualStyles = types.SimpleNamespace(ShadedWithVisibleEdgesOnlyVisualStyle='edges')
import cadtools as CT    # noqa: E402
import fusion_facts as FF  # noqa: E402  (round three: live Fusion's planeIntersection)
import jobs as JB        # noqa: E402
import printsplit as PS  # noqa: E402
ALONG = CT._along(PS.stations_from_polyline([(0.0, 0.0, float(z)) for z in range(0, 101, 5)], [0] * 21))


def coll(xs):
    return types.SimpleNamespace(count=len(xs), item=lambda i: xs[i])


class StrokeEdge(object):
    def __init__(self, pts_cm):
        self.evaluator = types.SimpleNamespace(getParameterExtents=lambda: (True, 0.0, 1.0),
                                               getStrokes=lambda a, b, tol: (True, [P3(*p) for p in pts_cm]))


def exact_body(ro_of, ri_of, seams, facts=None, small=()):
    """A tube body whose exact section at height z is two circles ro_of(z), ri_of(z) (None: no material there)."""
    def plane_x(body, plane):
        z = plane.o.z * 10.0
        es = []
        if not 0.0 <= z <= 100.0:        # past the tube's ends: live Fusion raises (fact b); at an end face it cuts
            FF.plane_misses()
        for r in (ro_of(z), ri_of(z)):
            if r is None:
                continue
            for q in range(2):
                es.append(StrokeEdge([(r * math.cos(math.pi * (q + f / 60.0)) / 10.0, r * math.sin(math.pi * (q + f / 60.0)) / 10.0, z / 10.0)
                                      for f in range(61)]))
        if not es:                       # in a gap between two lumps the plane misses the body: live Fusion raises
            FF.plane_misses()
        return types.SimpleNamespace(edges=coll(es))
    edges = [types.SimpleNamespace(geometry=types.SimpleNamespace(curveType='circle', radius=RO / 10.0, center=P3(0, 0, z / 10.0),
                                                                  normal=P3(0, 0, 1)), length=2 * math.pi * RO / 10.0,
                                   pointOnEdge=P3(RO / 10.0, 0, z / 10.0)) for z in seams]
    edges += [types.SimpleNamespace(geometry=types.SimpleNamespace(curveType='line'), length=L / 10.0, pointOnEdge=P3(*(v / 10.0 for v in p)))
              for L, p in small]
    faces = [types.SimpleNamespace(area=60.0, pointOnFace=P3(RO / 10.0, 0, 2.5))]
    f = facts or {'is_solid': True, 'lumps': 1, 'shells': [(True, False)]}
    shells = [types.SimpleNamespace(isClosed=c, isVoid=v) for c, v in f['shells']]
    return types.SimpleNamespace(isSolid=f['is_solid'], lumps=coll([None] * f['lumps']), shells=coll(shells), edges=coll(edges),
                                 faces=coll(faces), name='TUBE', px=plane_x)


fusion.TemporaryBRepManager = types.SimpleNamespace(get=lambda: types.SimpleNamespace(planeIntersection=lambda b, pl: b.px(b, pl)))


SAVED = []


class Viewport(object):
    def __init__(self):
        self._cam = types.SimpleNamespace(eye=P3(1, 2, 3), target=P3(0, 0, 0), upVector=P3(0, 0, 1), isSmoothTransition=True, tag='original')
        self.visualStyle = 'shaded'

    @property
    def camera(self):
        return types.SimpleNamespace(**vars(self._cam))

    @camera.setter
    def camera(self, c):
        self._cam = c

    def refresh(self):
        pass

    def saveAsImageFile(self, fn, w, h):
        SAVED.append((fn, w, h, self.visualStyle, self._cam.target.z))
        open(fn, 'wb').write(b'png')
        return True


VP = Viewport()
CT._app = types.SimpleNamespace(activeViewport=VP, activeDocument=types.SimpleNamespace(name='Test design'))
td = tempfile.mkdtemp()
rr = RND.check(good, centreline=[(0.0, 0.0, 0.0), (0.0, 0.0, 100.0)])
flat_idx = [i for t in good[1] for i in t]
body = exact_body(lambda z: RO, lambda z: RI, [0.0, 50.0, 100.0])
ok_r, lines_r = JB.run_sync(CT._release_job(body, 'TUBE', RO, good[0], flat_idx, rr, td, fit=[(True, 'one piece')], along=ALONG))
txt = '\n'.join(lines_r)
ok(ok_r and '1 exact' not in txt and '2 Seams: 1 joint walk on the exact B-rep and 1 on the mesh' in txt and
   '2 Sections along the tube: 100 exact sections' in txt,
   'cadtools: the plain tube passes; the seam at 50 mm is walked exactly and on the mesh, its two ends are not seams:\n' + txt)
ok(len(SAVED) == 3 and all(s[3] == 'edges' and s[1:3] == (1200, 900) for s in SAVED) and VP._cam.tag == 'original' and VP.visualStyle == 'shaded',
   'a picture per circular edge found (%d), shaded with edges, camera and style put back' % len(SAVED))
gapb = exact_body(lambda z: None if 49.9 < z < 50.1 else RO, lambda z: None if 49.9 < z < 50.1 else RI, [0.0, 49.9, 50.1, 100.0],
                  facts={'is_solid': True, 'lumps': 2, 'shells': [(True, False), (True, False)]})
ok_g, lines_g = JB.run_sync(CT._release_job(gapb, 'TUBE', RO, gap[0], [i for t in gap[1] for i in t], RND.check(gap, centreline=[(0, 0, 0), (0, 0, 100)]), td,
                                            fit=[(True, 'one piece')], pictures=False, along=ALONG))
tg = '\n'.join(lines_g)
ok(not ok_g and 'separate pieces' in tg and 'exact B-rep' in tg and 'gap between the parts' in tg and '0.20 mm (0.0079 in) wide' in tg,
   'cadtools: the 0.2 mm gap is refused by the B-rep facts, the exact walk and the mesh:\n' + tg[:600])
grb = exact_body(lambda z: RO - 0.1 if 49.85 < z < 50.15 else RO, lambda z: RI, [0.0, 49.85, 50.15, 100.0],
                 small=[(0.05, (RO, 0.0, 50.0))])
ok_gr, lines_gr = JB.run_sync(CT._release_job(grb, 'TUBE', RO, groove[0], [i for t in groove[1] for i in t], rr, td, fit=[(True, 'one piece')], pictures=False, along=ALONG))
tgr = '\n'.join(lines_gr)
ok(not ok_gr and 'groove or step' in tgr and 'short edge of 0.050 mm' in tgr, 'cadtools: the groove refused on the exact walk, its short edge listed')

# exportPrint: written only on a pass, an old file removed on a refusal
CT.PRINT_DIR = td
CT._selected = lambda *a: [SELBODY[0]]
CT._bodies_of = lambda ents: list(ents)
CT._kind = lambda e: 'BRepBody'
CT._ps_native = lambda b: b
CT._ps_find_path = lambda b: ['path']
CT._ps_chain = lambda c: c
CT._ps_stations = lambda ch: ([(0.0, 0.0, z) for z in range(0, 101, 5)], [0] * 21, {0: None})
CT._ps_radii = lambda b, st: (RI, RO)
MESH = [good]


def ps_mesh(b, r):
    V, T = MESH[0]
    return V, [i for t in T for i in t], {'triangles': len(T)}, []


CT._ps_mesh = ps_mesh
SELBODY = [body]
res = CT.act_export_print({'format': 'both', 'name': 'TUBE'})
folder = os.path.join(td, 'Test design')
stl, tmf = os.path.join(folder, 'TUBE.stl'), os.path.join(folder, 'TUBE.3mf')
ok(res['ok'] and os.path.isfile(stl) and os.path.isfile(tmf) and 'passed the release check' in res['msg'], 'exportPrint, a good tube: STL and 3MF written (%s)' % res['msg'][:300])
data = open(stl, 'rb').read()
ok(len(data) == 84 + 50 * len(good[1]), 'the STL holds every triangle (%d)' % len(good[1]))
with zipfile.ZipFile(tmf) as z:
    model = z.read('3D/3dmodel.model').decode()
    names = set(z.namelist())
ok({'[Content_Types].xml', '_rels/.rels', '3D/3dmodel.model'} <= names and 'unit="millimeter"' in model and model.count('<triangle ') == len(good[1]),
   'the 3MF: the three parts, unit millimetre, every triangle')
SELBODY[0] = grb
MESH[0] = groove
res2 = CT.act_export_print({'format': 'both', 'name': 'TUBE'})
ok(not res2['ok'] and 'REFUSED' in res2['msg'] and not os.path.isfile(stl) and not os.path.isfile(tmf),
   'exportPrint, the grooved tube: refused, and the old files of that name removed: ' + res2['msg'][:160])

print('test_releasecheck: ' + ('%d FAIL' % len(FAILS) if FAILS else 'all pass'))
sys.exit(1 if FAILS else 0)
