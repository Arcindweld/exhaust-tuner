"""Round three (4.27.0): the release-check cases the coordinator proved in live Fusion after the 4.26.1 fix, offline, each
as ONE body, exported through the add-in's own exportPrint action (the real selection read, _ps_radii at five places,
the seam search, the exact walk, the new sections along the tube and the new unjoined-neighbour check); only the
centreline and the mesh are handed in. The stand-in tube is a body of revolution from an (axial, radius) profile and
behaves like live Fusion (tests/fusion_facts.py): planeIntersection raises when the plane misses the body, the
selection is cleared by any change.
  item 3, 100 mm (3.94 in) tube, 2 in (50.8 mm) OD, 2 mm (0.079 in) wall, each must be REFUSED with no file written:
    a 0.2 mm (0.008 in) wide groove round the outside, 1.5 mm (0.059 in) deep, at mid-length; the same at 30 %;
    0.2 mm wide and 0.05 mm (0.002 in) deep at mid-length; 0.1 mm (0.004 in) wide, 0.05 mm deep at 72 %;
    a groove in the bore at mid-length (0.2 mm wide, 1.0 mm (0.039 in) deep); a 0.05 mm step outside at mid-length;
  and the sound tube must PASS with its STL and 3MF written;
  item 4, two bodies on one axis (live, a Join of bodies that do not touch leaves two): 0.2 mm apart REFUSED naming
    the other body and the gap in mm and inches; 5 mm (0.20 in) apart passes; 0.2 mm apart with meant_to_end passes
    and says so; a body on a parallel axis 1 mm off is not taken for the rest of the tube;
  item 5, a shallow blended dip, 0.05 mm deep over 20 mm (0.79 in), one smooth face whose edges are not circles at the
    wall radius: the seam walk has nothing to walk and every section is round, so before round three it PASSED; the
    sections along the tube refuse it, naming where and by how much; a 15 degree cone (a reducer) is a feature
    stretch and passes.
   python3 tests/test_releasecheck_live_cases.py"""
import math
import os
import re
import shutil
import sys
import tempfile
import types

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)

FAILS = []


def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond:
        FAILS.append(msg)


NS = types.SimpleNamespace
adsk = types.ModuleType('adsk')
core = types.ModuleType('adsk.core')
fusion = types.ModuleType('adsk.fusion')
adsk.core, adsk.fusion = core, fusion
for n in ('HTMLEventHandler', 'CommandCreatedEventHandler', 'InputChangedEventHandler', 'CommandEventHandler', 'ApplicationEventHandler', 'CustomEventHandler'):
    setattr(core, n, object)
sys.modules.update({'adsk': adsk, 'adsk.core': core, 'adsk.fusion': fusion})


class P3(object):
    def __init__(self, x, y, z=0.0):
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
core.Point2D = NS(create=lambda x, y: P3(x, y))
core.Curve3DTypes = NS(Circle3DCurveType='circle', Arc3DCurveType='arc', Line3DCurveType='line', NurbsCurve3DCurveType='nurbs')
core.SurfaceTypes = NS(CylinderSurfaceType='cylinder', ConeSurfaceType='cone', PlaneSurfaceType='plane', NurbsSurfaceType='nurbs',
                       TorusSurfaceType='torus')
core.VisualStyles = NS(ShadedWithVisibleEdgesOnlyVisualStyle='edges')
fusion.PointContainment = NS(PointInsidePointContainment='in', PointOutsidePointContainment='out')

import cadtools as CT      # noqa: E402
import fusion_facts as FF  # noqa: E402
import releasecheck as REL  # noqa: E402

N = 160
RO, RI, L = 25.4, 23.4, 100.0


def coll(xs):
    return NS(count=len(xs), item=lambda i: xs[i])


def r_at(prof, z):
    """Radius of a (z, r) polyline at z; on a vertical step the larger z side's value is taken once past it."""
    for (za, ra), (zb, rb) in zip(prof, prof[1:]):
        if za <= z <= zb and zb > za:
            return ra + (rb - ra) * (z - za) / (zb - za)
    return prof[-1][1] if z >= prof[-1][0] else prof[0][1]


class StrokeEdge(object):
    def __init__(self, pts_cm):
        self.evaluator = NS(getParameterExtents=lambda: (True, 0.0, 1.0), getStrokes=lambda a, b, tol: (True, [P3(*p) for p in pts_cm]))


class Face(object):
    def __init__(self, tube, kind, za, zb, rf, edges, area):
        self.tube, self.kind, self.za, self.zb, self.rf = tube, kind, za, zb, rf
        self.edges, self.vertices, self.area = coll(edges), coll([]), area
        x0, y0 = tube.x0, tube.y0
        if kind == 'cylinder':
            self.geometry = NS(surfaceType='cylinder', radius=rf(za) / 10.0, origin=P3(x0 / 10.0, y0 / 10.0, za / 10.0), axis=P3(0, 0, 1))
        else:
            self.geometry = NS(surfaceType=kind)
        self.pointOnFace = self.at(0.3, 0.5)
        face = self

        class Ev(object):
            def parametricRange(self):
                return NS(minPoint=P3(0.0, 0.0), maxPoint=P3(2 * math.pi, 1.0))

            def isParameterOnFace(self, prm):
                return True

            def getPointAtParameter(self, prm):
                return True, face.at(prm.x, prm.y)
        self.evaluator = Ev()

    def at(self, ang, f):
        """A point (cm) on the face: ang round the axis, f from 0 to 1 across it (along z, or across a flat ring)."""
        if self.kind == 'plane':
            r = self.rf[0] + f * (self.rf[1] - self.rf[0])
            z = self.za
        else:
            z = self.za + f * (self.zb - self.za)
            r = self.rf(z)
        return P3((self.tube.x0 + r * math.cos(ang)) / 10.0, (self.tube.y0 + r * math.sin(ang)) / 10.0, z / 10.0)


class Tube(object):
    """A solid of revolution about the line (x0, y0, z) from an outer and an inner (z, r) polyline (mm). Segments listed
    in smooth (by index into outer) are one blended face whose boundary edges are not circles (a dip)."""
    objectType = 'adsk::fusion::BRepBody'

    def __init__(self, name, outer, inner, x0=0.0, y0=0.0, smooth=()):
        self.name, self.outer, self.inner, self.x0, self.y0 = name, outer, inner, x0, y0
        self.entityToken, self.isSolid, self.isValid, self.assemblyContext, self.nativeObject = 'tok-' + name, True, True, None, None
        self.z0, self.z1 = outer[0][0], outer[-1][0]
        self.lumps = coll([1])
        self.shells = coll([NS(isClosed=True, isVoid=False)])
        edges, faces = [], []

        def circle(z, r, kind='circle'):
            e = NS(geometry=NS(curveType=kind, radius=r / 10.0, center=P3(x0 / 10.0, y0 / 10.0, z / 10.0), normal=P3(0, 0, 1)),
                   length=2 * math.pi * r / 10.0, pointOnEdge=P3((x0 + r) / 10.0, y0 / 10.0, z / 10.0))
            edges.append(e)
            return e
        for prof, smooth_ix in ((outer, set(smooth)), (inner, set())):
            k = 0
            segs = list(zip(prof, prof[1:]))
            while k < len(segs):
                (za, ra), (zb, rb) = segs[k]
                if zb == za:                     # a step: a flat ring
                    faces.append(Face(self, 'plane', za, za, (min(ra, rb), max(ra, rb)), [], math.pi * abs(rb * rb - ra * ra) / 100.0))
                    k += 1
                    continue
                if k in smooth_ix:
                    j = k
                    while j + 1 < len(segs) and j + 1 in smooth_ix:
                        j += 1
                    z_end = segs[j][1][0]
                    e0, e1 = circle(za, ra, 'nurbs'), circle(z_end, segs[j][1][1], 'nurbs')
                    faces.append(Face(self, 'nurbs', za, z_end, lambda z, p=prof: r_at(p, z), [e0, e1], 2 * math.pi * ra * (z_end - za) / 100.0))
                    k = j + 1
                    continue
                kind = 'cylinder' if abs(ra - rb) < 1e-12 else 'cone'
                e0, e1 = circle(za, ra), circle(zb, rb)
                faces.append(Face(self, kind, za, zb, (lambda z, r=ra: r) if kind == 'cylinder' else (lambda z, p=prof: r_at(p, z)),
                                  [e0, e1], 2 * math.pi * ra * (zb - za) / 100.0))
                k += 1
        for z in (self.z0, self.z1):             # the two end faces
            faces.append(Face(self, 'plane', z, z, (r_at(inner, z), r_at(outer, z)), [], 1.0))
        # one edge per place (a rim shared by two faces is one edge)
        # one edge per place (a rim shared by two faces is one edge; where a blended face meets a cylinder the edge is
        # the blend's, not a circle)
        by = {}
        for e in edges:
            key = (round(e.geometry.center.z, 6), round(e.geometry.radius, 6))
            if key not in by or e.geometry.curveType == 'nurbs':
                by[key] = e
        uniq = list(by.values())
        self.edges, self.faces = coll(uniq), coll(faces)

    def ro(self, z):
        return r_at(self.outer, z)

    def ri(self, z):
        return r_at(self.inner, z)

    def pointContainment(self, p):
        z = p.z * 10.0
        rho = math.hypot(p.x * 10.0 - self.x0, p.y * 10.0 - self.y0)
        if self.z0 <= z <= self.z1 and self.ri(z) < rho < self.ro(z):
            return 'in'
        return 'out'

    def slice(self, plane):
        z = plane.o.z * 10.0
        if not (self.z0 <= z <= self.z1):
            FF.plane_misses()                   # live: a plane that misses the body raises (fact b)
        es = []
        for r in (self.ro(z), self.ri(z)):
            for q in range(2):
                es.append(StrokeEdge([((self.x0 + r * math.cos(math.pi * (q + f / 90.0))) / 10.0,
                                       (self.y0 + r * math.sin(math.pi * (q + f / 90.0))) / 10.0, z / 10.0) for f in range(91)]))
        return NS(edges=coll(es))

    def mesh(self):
        """The closed revolved mesh (mm) of the profile: one ring per profile point (and extra rings on slopes)."""
        prof = []
        for (za, ra), (zb, rb) in zip(self.outer, self.outer[1:]):
            n = 1 if zb == za or ra == rb else max(1, int((zb - za) / 0.5))
            prof += [(za + (zb - za) * i / n, ra + (rb - ra) * i / n) for i in range(n)]
        prof.append(self.outer[-1])
        inner = list(self.inner)
        V, T = [], []
        loop = prof + list(reversed(inner))
        for z, r in loop:
            for j in range(N):
                a = 2 * math.pi * j / N
                V.append((self.x0 + r * math.cos(a), self.y0 + r * math.sin(a), z))
        m = len(loop)
        for k in range(m):
            k2 = (k + 1) % m
            for j in range(N):
                j2 = (j + 1) % N
                a, b, c, d = k * N + j, k2 * N + j, k2 * N + j2, k * N + j2
                T += [(a, b, c), (a, c, d)]
        vol = sum(REL._dot(V[a], (V[b][1] * V[c][2] - V[b][2] * V[c][1], V[b][2] * V[c][0] - V[b][0] * V[c][2],
                                  V[b][0] * V[c][1] - V[b][1] * V[c][0])) for a, b, c in T)
        if vol < 0:
            T = [(a, c, b) for a, b, c in T]
        return V, T


fusion.TemporaryBRepManager = NS(get=lambda: NS(planeIntersection=lambda b, pl: b.slice(pl)))


class Viewport(object):
    def __init__(self):
        self.camera, self.visualStyle = NS(eye=P3(1, 2, 3), target=P3(0, 0, 0), upVector=P3(0, 0, 1), isSmoothTransition=True), 'shaded'

    def refresh(self):
        pass

    def saveAsImageFile(self, fn, w, h):
        open(fn, 'wb').write(b'png')
        return True


TMP = tempfile.mkdtemp(prefix='et_release_cases_')
CT.PRINT_DIR = TMP
SEL = FF.Selections()
CT._app = NS(activeViewport=Viewport(), activeDocument=NS(name='Test design'))
CT._ui = NS(activeSelections=SEL, palettes=NS(itemById=lambda i: None))
DESIGN = []                                   # every solid in the stand-in design
CT._all_solids = lambda: list(DESIGN)
CT._ps_native = lambda b: b
CT._ps_find_path = lambda b: ['the Pipe path of ' + b.name]
CT._ps_chain = lambda c: c
CUR = {}
CT._ps_stations = lambda ch: ([(CUR['b'].x0, CUR['b'].y0, CUR['b'].z0 + (CUR['b'].z1 - CUR['b'].z0) * k / 20.0) for k in range(21)],
                              [0] * 21, {0: None})


def ps_mesh(b, r):
    V, T = b.mesh()
    return V, [i for t in T for i in t], {'triangles': len(T)}, []


CT._ps_mesh = ps_mesh
plain_o, plain_i = [(0.0, RO), (L, RO)], [(0.0, RI), (L, RI)]


def groove(prof, z, w, depth):
    """prof with a square groove w wide, depth deep (negative: into a bore, outward) centred at z."""
    a, b = z - w / 2.0, z + w / 2.0
    r = r_at(prof, z)
    return [(prof[0][0], prof[0][1]), (a, r), (a, r - depth), (b, r - depth), (b, r), (prof[-1][0], prof[-1][1])]


def export(body, others=(), **data):
    DESIGN[:] = [body] + list(others)
    CUR['b'] = body
    SEL.set([body])
    res = CT.dispatch('exportPrint', __import__('json').dumps(dict({'format': 'both', 'name': body.name}, **data)))
    rel = res.get('release') or {}
    folder = os.path.join(TMP, 'Test design')
    files = [f for f in (os.path.join(folder, body.name + '.stl'), os.path.join(folder, body.name + '.3mf')) if os.path.isfile(f)]
    return res, rel.get('report', ''), files


def line(rep, head):
    return next((l.strip() for l in rep.splitlines() if l.strip().startswith(head)), '')


# ---------------------------------------------------------------- item 3: the live cases, each one body
cases = [('GROOVE MID', groove(plain_o, 50.0, 0.2, 1.5), plain_i),
         ('GROOVE 30', groove(plain_o, 30.0, 0.2, 1.5), plain_i),
         ('SHALLOW MID', groove(plain_o, 50.0, 0.2, 0.05), plain_i),
         ('NARROW 72', groove(plain_o, 72.0, 0.1, 0.05), plain_i),
         ('BORE GROOVE', plain_o, groove(plain_i, 50.0, 0.2, -1.0)),
         ('STEP MID', [(0.0, RO), (50.0, RO), (50.0, RO - 0.05), (L, RO - 0.05)], plain_i)]
for name, outer, inner in cases:
    res, rep, files = export(Tube(name, outer, inner))
    why = [l.strip() for l in rep.splitlines() if 'FAILED' in l]
    ok(not res.get('ok') and 'REFUSED' in res.get('msg', '') and not files,
       '%s: REFUSED, no file written (%s)' % (name, '; '.join(w[:150] for w in why) or res.get('msg', '')[:200]))
res, rep, files = export(Tube('SOUND', plain_o, plain_i))
ok(res.get('ok') and len(files) == 2 and 'PASSED' in rep, 'SOUND tube: PASSED, STL and 3MF written (%s)' % res.get('msg', '')[:160])
ok(re.match(r'2 Sections along the tube: 9\d exact sections every 1\.0 mm \(0\.039 in\)', line(rep, '2 Sections along the tube')),
   'its report lists the sections along the tube: ' + line(rep, '2 Sections along the tube')[:160])
ok(abs(res['release']['od_mm'] - 2 * RO) < 1e-6 and abs(res['release']['bore_mm'] - 2 * RI) < 1e-6,
   'the sound tube measures %.3f mm OD, %.3f mm bore' % (res['release']['od_mm'], res['release']['bore_mm']))
res, rep, files = export(Tube('GROOVE MID', groove(plain_o, 50.0, 0.2, 1.5), plain_i))
ok(abs(res['release']['od_mm'] - 2 * RO) < 1e-6,
   'with the groove at the exact middle the reference OD is still the tube\'s (%.3f mm), not the groove\'s (4.26.1 fix kept)'
   % res['release']['od_mm'])

# ---------------------------------------------------------------- item 4: two parts of one tube, not joined
a = Tube('GAP A', [(0.0, RO), (49.9, RO)], [(0.0, RI), (49.9, RI)])
b = Tube('GAP B', [(50.1, RO), (L, RO)], [(50.1, RI), (L, RI)])
res, rep, files = export(a, [b])
nb = line(rep, '2 Unjoined neighbours')
ok(not res.get('ok') and not files and 'GAP B' in nb and '0.20 mm (0.0079 in) past the end of GAP A' in nb and 'not joined' in nb,
   'two bodies 0.2 mm apart on one axis: REFUSED, naming the other and the gap: ' + nb[:240])
res2, rep2, files2 = export(b, [a])
ok(not res2.get('ok') and '0.20 mm (0.0079 in) past the start of GAP B' in line(rep2, '2 Unjoined neighbours'),
   'and from the other side: ' + line(rep2, '2 Unjoined neighbours')[:160])
c = Tube('APART B', [(55.0, RO), (L, RO)], [(55.0, RI), (L, RI)])
a5 = Tube('APART A', [(0.0, RO), (50.0, RO)], [(0.0, RI), (50.0, RI)])
res, rep, files = export(a5, [c])
ok(res.get('ok') and files and 'no other body' in line(rep, '2 Unjoined neighbours'),
   'two bodies 5 mm (0.20 in) apart: passes, written (%s)' % line(rep, '2 Unjoined neighbours')[:120])
res, rep, files = export(a, [b], meant_to_end=True)
ok(res.get('ok') and files and 'meant to end there' in line(rep, '2 Unjoined neighbours'),
   'the same 0.2 mm gap with meant_to_end set: passes and says why: ' + line(rep, '2 Unjoined neighbours')[:200])
off = Tube('PARALLEL', [(50.1, RO), (L, RO)], [(50.1, RI), (L, RI)], x0=1.0)
res, rep, files = export(a, [off])
ok(res.get('ok') and 'no other body' in line(rep, '2 Unjoined neighbours'),
   'a body on a parallel axis 1 mm (0.04 in) off is not the rest of this tube')
thin = Tube('THINNER', [(50.1, RO - 0.5), (L, RO - 0.5)], [(50.1, RI), (L, RI)])
res, rep, files = export(a, [thin])
ok(res.get('ok'), 'a body on the axis with a 0.5 mm (0.020 in) smaller outside radius is not taken for it either')
over = Tube('OVERLAP', [(49.5, RO), (L, RO)], [(49.5, RI), (L, RI)])
res, rep, files = export(a, [over])
ok(not res.get('ok') and '0.40 mm (0.0157 in) into the end of GAP A' in line(rep, '2 Unjoined neighbours'),
   'a coaxial body overlapping the end by 0.4 mm without being joined: refused: ' + line(rep, '2 Unjoined neighbours')[:160])

# ---------------------------------------------------------------- item 5: sections along the tube
dip = [(0.0, RO)] + [(40.0 + k, RO - 0.025 * (1 - math.cos(2 * math.pi * k / 20.0))) for k in range(21)] + [(L, RO)]
smooth = list(range(1, 21))                    # the 20 segments from 40 to 60 mm: one blended face
db = Tube('DIP', dip, plain_i, smooth=smooth)
ok(not [e for e in (db.edges.item(i) for i in range(db.edges.count)) if e.geometry.curveType == 'circle' and 39.0 < 10 * e.geometry.center.z < 61.0],
   'the stand-in dip has no circular edge between 39 and 61 mm (its face edges are not circles)')
res, rep, files = export(db)
sec = line(rep, '2 Sections along the tube')
ok(not res.get('ok') and not files and 'FAILED' in sec and 'outside radius' in sec and 'under the median' in sec and
   re.search(r'worst at (49\.5|50\.5) mm', sec),
   'a 0.05 mm deep blended dip with no circular edge: REFUSED by the sections along the tube: ' + sec[:260])
ok('2 Seams: no fused joint' in rep or 'no gap, groove, step' in line(rep, '2 Seams'),
   'the seam walk alone does not see it (%s): what round three adds' % line(rep, '2 Seams')[:90])
t15 = math.tan(math.radians(15))
cone_o = [(0.0, RO), (50.0, RO), (60.0, RO + 10 * t15), (L, RO + 10 * t15)]
cone_i = [(0.0, RI), (50.0, RI), (60.0, RI + 10 * t15), (L, RI + 10 * t15)]
res, rep, files = export(Tube('REDUCER', cone_o, cone_i))
sec = line(rep, '2 Sections along the tube')
ok('FAILED' not in sec and 'not measured where a face leaves the wall on purpose' in sec,
   'a 15 degree cone: its stretch is a feature, the sections pass: ' + sec[:200])
rows = [(s + 0.5, {'loops': [{'r': RO, 'area': 1.0}, {'r': RI, 'area': 1.0}], 'other': 0}) for s in range(100)]
rows[40] = (40.5, {'loops': [{'r': RO}], 'other': 0})
r40 = REL.section_check(rows)
ok(not r40['ok'] and 'not the tube\'s 2 loops' in r40['line'], 'a section with a loop missing in the middle is refused: ' + r40['line'][:140])
rows[40] = (40.5, None)
ok(REL.section_check(rows)['ok'], 'a section inside a declared feature stretch is not judged')
ok(not REL.section_check([(0.5, rows[0][1])])['ok'], 'too few sections: not checked, refused')

shutil.rmtree(TMP, ignore_errors=True)
print('test_releasecheck_live_cases: ' + ('%d FAIL' % len(FAILS) if FAILS else 'all pass'))
sys.exit(1 if FAILS else 0)
