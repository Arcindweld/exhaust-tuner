"""Build a System Builder exhaust in Fusion as a parametric model: the Builder tab's "Fusion model" hand-over.

The page (web/builder/sys_core.js, SysCore.fusionDoc) gives the system as JSON: every part with its sizes, what it is
snapped to, and where its ends come out, in mm and the car's axes (x rearward, y to the car's right, z up). This module
draws it the way a drafter would build an assembly:

  - every size is a named user parameter (Pipe_OD, Pipe_Wall, Start_X .. Start_Pitch, P03_Length, P04_Angle, P04_Clock ...)
  - each part is its own component, drawn on that component's own origin planes with fully constrained sketches: Revolve
    (tubes, cones, cans, joints) and Sweep (bends)
  - each part has a joint origin at each end, and a rigid joint puts its inlet on the outlet before it. The clock is the
    joint's angle, so a change anywhere carries everything after it along

The parts are NOT drawn in place, each on a plane through the one before. That was tried first, live: when a change turns such
a plane far enough Fusion turns the sketch's frame half round, projected lines come back with their ends swapped, and a part
ends up pointing back up the pipe. Sketches on a component's own planes never move.

run(design, doc) builds and checks: every sketch fully constrained, every body solid, every end where the page puts it.
Runs inside Fusion only (adsk); params(), section() and check() are plain Python, tested without it (tests/test_sysbuild.py)."""
import json
import math

FORMAT = 'system-builder'
TOL_MM = 0.02


# ------------------------------------------------------------------ the plan: plain Python
def _off(e, v):
    """expression e plus the number v (mm)"""
    return e if abs(v) < 1e-12 else '%s %s %.4f mm' % (e, '+' if v > 0 else '-', abs(v))


def section(p, od, wall, od_e, wall_e):
    """The turned shapes of a straight-axis part: [(name, stations, outline)]. stations: [(x mm, expression)] along the
    axis after the start; outline: [(station index, radius mm, expression)] in order, closed. Radii of 0 lie on the axis."""
    n, t, L = p['n'], p['type'], p.get('L')
    ro, ri, Ro, Ri = od / 2.0, od / 2.0 - wall, '%s / 2' % od_e, '%s / 2 - %s' % (od_e, wall_e)
    S0 = (0.0, '0 mm')
    if t in ('straight', 'tip'):
        return [('', [S0, (L, n + '_Length')], [(0, ri, Ri), (0, ro, Ro), (1, ro, Ro), (1, ri, Ri)])]
    if t == 'flex':
        return [('', [S0, (L, n + '_Length')], [(0, ri, Ri), (0, ro + 6, _off(Ro, 6)), (1, ro + 6, _off(Ro, 6)), (1, ri, Ri)])]
    if t == 'flange':
        # two flanges with their gasket between, drawn as one round blank: the bolt holes and the outline are the maker's
        return [('flanges', [S0, (L, n + '_Length')], [(0, ri, Ri), (0, p['D'] / 2.0, n + '_Across / 2'), (1, p['D'] / 2.0, n + '_Across / 2'), (1, ri, Ri)])]
    if t == 'vband':
        e = n + '_Length'
        return [('', [S0, (L * 0.35, e + ' * 0.35'), (L * 0.65, e + ' * 0.65'), (L, e)],
                 [(0, ri, Ri), (0, ro + 9, _off(Ro, 9)), (1, ro + 12, _off(Ro, 12)), (2, ro + 12, _off(Ro, 12)), (3, ro + 9, _off(Ro, 9)), (3, ri, Ri)])]
    if t == 'reducer':
        r2, R2 = p['od2'] / 2.0, n + '_OutletOD / 2'
        return [('', [S0, (L, n + '_Length')], [(0, ri, Ri), (0, ro, Ro), (1, r2, R2), (1, r2 - wall, R2 + ' - ' + wall_e)])]
    if t == 'cat':
        a, c, A, C, LB = p['D'] / 2.0, p['cone'], n + '_BrickDia / 2', n + '_Cone', n + '_BrickLength'
        W = wall_e
        brick = ('brick', [S0, (c, C), (c + L, C + ' + ' + LB)], [(1, 0.0, None), (1, a - wall, A + ' - ' + W), (2, a - wall, A + ' - ' + W), (2, 0.0, None)])
        if c <= 0.5:
            # no cones: the brick's case with a flat end each side, one wall thick, inside the brick's length
            return [('', [S0, (L, LB)], [(0, a - wall, A + ' - ' + W), (0, a, A), (1, a, A), (1, a - wall, A + ' - ' + W)]),
                    ('brick', [S0, (L, LB)], [(0, 0.0, None), (0, a - wall, A + ' - ' + W), (1, a - wall, A + ' - ' + W), (1, 0.0, None)])]
        return [('', [S0, (c, C), (c + L, C + ' + ' + LB), (2 * c + L, '2 * ' + C + ' + ' + LB)],
                 [(0, ri, Ri), (0, ro, Ro), (1, a, A), (2, a, A), (3, ro, Ro), (3, ri, Ri), (2, a - wall, A + ' - ' + W), (1, a - wall, A + ' - ' + W)]), brick]
    if t == 'muffler':
        a, A, e, W = p['D'] / 2.0, n + '_BodyDia / 2', n + '_Length', wall_e
        out = [('case', [S0, (wall, W), (L - wall, e + ' - ' + W), (L, e)],
                [(0, ro, Ro), (0, a, A), (3, a, A), (3, ro, Ro), (2, ro, Ro), (2, a - wall, A + ' - ' + W), (1, a - wall, A + ' - ' + W), (1, ro, Ro)])]
        if p.get('kind') == 'pack':
            out.append(('core', [S0, (L, e)], [(0, ri, Ri), (0, ro, Ro), (1, ro, Ro), (1, ri, Ri)]))
        return out
    raise ValueError('no section for ' + t)


FIELDS = {'straight': [('L', 'Length', 'len')], 'tip': [('L', 'Length', 'len')], 'flex': [('L', 'Length', 'len')], 'vband': [('L', 'Length', 'len')], 'flange': [('L', 'Length', 'len'), ('D', 'Across', 'len')],
          'bend': [('ang', 'Angle', 'deg'), ('clr', 'CLR', 'len'), ('roll', 'Clock', 'deg')], 'pie': [('ang', 'Angle', 'deg'), ('clr', 'CLR', 'len'), ('roll', 'Clock', 'deg')],
          'turndown': [('ang', 'Angle', 'deg'), ('clr', 'CLR', 'len'), ('roll', 'Clock', 'deg')],
          'reducer': [('od2', 'OutletOD', 'len'), ('L', 'Length', 'len')], 'cat': [('D', 'BrickDia', 'len'), ('L', 'BrickLength', 'len'), ('cone', 'Cone', 'len')],
          'muffler': [('L', 'Length', 'len'), ('D', 'BodyDia', 'len')],
          'split': [('od2', 'LegOD', 'len'), ('ang', 'SideAngle', 'deg'), ('L', 'Length', 'len'), ('roll', 'Clock', 'deg')],
          'merge': [('od2', 'OutletOD', 'len'), ('ang', 'SideAngle', 'deg'), ('L', 'Length', 'len'), ('roll', 'Clock', 'deg')]}
START = [('x', 'X', 'len', 'rearward'), ('y', 'Y', 'len', "to the car's right"), ('z', 'Z', 'len', 'up from the floor'), ('yaw', 'Yaw', 'deg', 'turned to the right'), ('pitch', 'Pitch', 'deg', 'turned up')]


def sides(doc):
    """the other starts, one for each merge: [the page's side, with 'key' (what its first part is on), 'pre' (StartB, StartC...) and 'label']"""
    out = []
    for i, q in enumerate(doc.get('sides') or ([doc['two']] if doc.get('two') else [])):
        out.append(dict({'key': 'two' if not i else 'two%d' % (i + 1)}, **dict(q, pre='Start' + chr(66 + i), label='Second side start' if not i else 'Start %d' % (i + 2))))
    return out


def params(doc):
    """[(name, 'len' | 'deg', value in mm or degrees, comment)] in the order they are made"""
    s, out = doc['start'], [('Pipe_OD', 'len', doc['start']['od'], 'Outside diameter where the system starts'), ('Pipe_Wall', 'len', doc['start']['wall'], 'Wall, every part')]
    for k, nm, kind, what in START:
        out.append(('Start_' + nm, kind, s[k], 'Start: ' + what))
    for q in sides(doc):
        for k, nm, kind, what in START:
            out.append((q['pre'] + '_' + nm, kind, q[k], '%s: %s' % (q['label'], what)))
    for p in doc['parts']:
        for k, nm, kind in FIELDS[p['type']]:
            if k == 'cone' and p[k] <= 0.5:
                continue
            out.append((p['n'] + '_' + nm, kind, p[k], '%s, %s' % (p['name'], nm)))
    return out


def check(doc):
    """a plain message for what cannot be drawn, or None"""
    if doc.get('format') != FORMAT or doc.get('version') != 1:
        return 'This is not a System Builder file this version reads.'
    if not doc.get('parts'):
        return 'There is no part to draw yet.'
    w = doc['start']['wall']
    for p in doc['parts']:
        lab = p['n'] + ' ' + p['name']
        if p['od'] / 2.0 - w < 1:
            return lab + ': the wall leaves no bore.'
        if p['type'] in ('bend', 'pie', 'turndown') and p['clr'] <= p['od'] / 2.0 + 0.5:
            return lab + ': the centerline radius has to be more than half the tube.'
        if p['type'] == 'muffler' and (p['D'] / 2.0 - w <= p['od'] / 2.0 or p['L'] <= 3 * w):
            return lab + ': the body has to be bigger than the pipe.'
        if p['type'] == 'flange' and p['D'] <= p['od'] + 1:
            return lab + ': the flange has to be bigger than the pipe.'
        if p['type'] == 'cat' and p['D'] / 2.0 - w < 5:
            return lab + ': the brick is too small.'
    return None


def _cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


# ------------------------------------------------------------------ Fusion
R = math.pi / 180.0


class _Part(object):
    """one component, with its own directions. Z: along the pipe from the inlet. Y: the way it bends (its clock). X: square to both,
    and so the same at every end however far the pipe bends. It is drawn on the component's YZ plane, in mm, before it is moved into
    place: points are (z, y).

    Why X matters: a joint origin on a sketch takes its own x from the component's X, laid onto the sketch. For ends that turn about
    X that is X itself at any angle. Bends drawn in the XZ plane had their joint origins turn half round as they passed 90 degrees;
    joint origins given a line or an axis to follow took it from either end once the component had moved. Both measured live"""
    def __init__(self, b, name):
        self.b, self.name = b, name
        self.occ = b.root.occurrences.addNewComponent(b.c.Matrix3D.create())
        # Fusion pins the first component of a design to where it was made, joint or not
        self.occ.isGroundToParent = False
        self.comp = self.occ.component
        self.comp.name = name

    def sketch(self, name, plane=None):
        sk = self.comp.sketches.add(plane or self.comp.yZConstructionPlane)
        sk.name = name
        sk.isVisible = False
        self.b.sketches.append(sk)
        self.sk = sk
        return sk

    def at(self, z, x):
        q = self.sk.modelToSketchSpace(self.b.c.Point3D.create(0, x / 10.0, z / 10.0))
        q.z = 0
        return q

    def line(self, a, b, solid=False):
        """a and b: sketch points, or (z, y)"""
        q = [self.at(*e) if isinstance(e, tuple) else e for e in (a, b)]
        ln = self.sk.sketchCurves.sketchLines.addByTwoPoints(q[0], q[1])
        ln.isConstruction = not solid
        return ln

    def dim(self, ln, expr, z, x):
        try:
            d = self.sk.sketchDimensions.addDistanceDimension(ln.startSketchPoint, ln.endSketchPoint, self.b.f.DimensionOrientations.AlignedDimensionOrientation, self.at(z, x))
        except RuntimeError:
            gc, L = self.sk.geometricConstraints, self.sk.sketchCurves.sketchLines
            raise RuntimeError('%s: %s at (%.1f, %.1f) was not taken. %s; %s' % (self.sk.name, expr, z, x, [gc.item(i).objectType.split('::')[-1] for i in range(gc.count)], [
                (round(l.startSketchPoint.geometry.x, 2), round(l.startSketchPoint.geometry.y, 2), round(l.endSketchPoint.geometry.x, 2), round(l.endSketchPoint.geometry.y, 2), l.isConstruction, l.isFullyConstrained) for l in [L.item(i) for i in range(L.count)]]))
        d.parameter.expression = expr

    def angle(self, a, b, expr, z, x):
        self.sk.sketchDimensions.addAngularDimension(a, b, self.at(z, x)).parameter.expression = expr

    def square(self, a, b):
        self.sk.geometricConstraints.addPerpendicular(a, b)

    def straight(self, ln):
        """ln along the sketch's own up or across, whichever it is drawn"""
        a, b = ln.startSketchPoint.geometry, ln.endSketchPoint.geometry
        gc = self.sk.geometricConstraints
        (gc.addVertical if abs(a.x - b.x) < abs(a.y - b.y) else gc.addHorizontal)(ln)

    def bring(self, ent):
        r = self.sk.project(ent)
        return [r.item(i) for i in range(r.count) if r.item(i).objectType.endswith('SketchPoint')][0]

    def axis(self, L, expr):
        """the centerline, from the origin along z"""
        ln = self.line(self.sk.originPoint, (L, 0))
        self.straight(ln)
        self.dim(ln, expr, L / 2.0, -8)
        return ln

    def outline(self, ax, L, o, t, stations, pts, cap=0.0):
        """a closed outline in stations along the axis line ax and radii from it, every corner placed by dimensions. o, t: where ax
        starts and its direction, (z, y). cap: the last corner is on the axis that far past the last station, and a quarter circle
        about the axis' end runs to it"""
        gc, sd, lines = self.sk.geometricConstraints, self.sk.sketchDimensions, self.sk.sketchCurves.sketchLines
        w = lambda s, r: (o[0] + t[0] * s - t[1] * r, o[1] + t[1] * s + t[0] * r)
        n, last, start, end = len(pts), len(stations) - 1, ax.startSketchPoint, ax.endSketchPoint
        corners = [self.sk.sketchPoints.add(self.at(*w(stations[k][0] + (cap if cap and i == n - 1 else 0), r))) for i, (k, r, _e) in enumerate(pts)]
        for i in range(n):
            if cap and i == n - 2:
                k45 = cap * math.sqrt(0.5)
                arc = self.sk.sketchCurves.sketchArcs.addByThreePoints(corners[i], self.at(*w(stations[last][0] + k45, k45)), corners[n - 1])
                gc.addCoincident(arc.centerSketchPoint, end)
                gc.addCoincident(corners[n - 1], ax)
            else:
                lines.addByTwoPoints(corners[i], corners[(i + 1) % n])
        # Fusion ties a tangent of its own where the arc leaves the tube: one constraint too many beside the dimensions
        for t_ in [gc.item(i) for i in range(gc.count)]:
            if t_.objectType.endswith('TangentConstraint'):
                t_.deleteMe()
        for k, (s, e) in enumerate(stations):
            here = [i for i, q in enumerate(pts) if q[0] == k and not (cap and i == n - 1)]
            if not here:
                continue
            if k == 0:
                q = start
            elif k == last:
                q = end
            else:
                q = self.sk.sketchPoints.add(self.at(*w(s, 0)))
                gc.addCoincident(q, ax)
                d = sd.addDistanceDimension(start, q, self.b.f.DimensionOrientations.AlignedDimensionOrientation, self.at(*w(s / 2.0, -8 - 6.0 * k)))
                d.parameter.expression = e
            done = {}
            for i in here:
                r, key = pts[i][1], round(pts[i][1], 9)
                if r <= 0:
                    gc.addCoincident(corners[i], q)
                elif key in done:
                    gc.addCoincident(corners[i], corners[done[key]])
                else:
                    done[key] = i
                    rung = lines.addByTwoPoints(q, corners[i])
                    rung.isConstruction = True
                    gc.addPerpendicular(rung, ax)
                    if cap and k == last:
                        sd.addRadialDimension(arc, self.at(*w(s + r, r))).parameter.expression = pts[i][2]
                    else:
                        self.dim(rung, pts[i][2], *w(s + 5, r / 2.0))

    def revolve(self, ax, name, op=None, body=None):
        sk = self.sk
        if sk.profiles.count != 1:
            raise RuntimeError('%s: %d closed outlines in the sketch, one expected.' % (name, sk.profiles.count))
        F, rv = self.b.f.FeatureOperations, self.comp.features.revolveFeatures
        inp = rv.createInput(sk.profiles.item(0), ax, F.NewBodyFeatureOperation if op is None else op)
        inp.setAngleExtent(False, self.b.val('360 deg'))
        if body is not None:
            inp.participantBodies = [body]
        ft = rv.add(inp)
        ft.name = name
        return ft

    def port(self, name, pt, x=None):
        """a joint origin at pt in the frame pt comes with. x: what its x has to be"""
        jo = self.comp.jointOrigins
        j = jo.add(jo.createInput(self.b.f.JointGeometry.createByPoint(pt)))
        j.name = name
        j.isLightBulbOn = False
        if x is not None and j.secondaryAxisVector.dotProduct(x) < 1 - 1e-8:
            raise RuntimeError('%s: the joint origin at the %s is not square to the bend.' % (self.name, name.lower()))
        return j.createForAssemblyContext(self.occ)

    def inlet(self):
        return self.port('Inlet', self.comp.originConstructionPoint)

    def side(self, name, plane):
        """at the component's origin, z square to the plane"""
        return self.port(name, self.sketch(self.name + ' ' + name, plane).originPoint)

    def outlet(self, name, ln, deg=0, turn=None, out=None, dist=0.0):
        """the end of the centerline ln, turned deg from the inlet's direction: a joint origin on a sketch across the pipe there.
        turn, out, dist: for an end that turns, the expressions for that angle and for how far out its face is along its own direction
        (dist, mm)"""
        planes, V3 = self.comp.constructionPlanes, self.b.c.Vector3D.create
        d, end = V3(0, math.sin(deg * R), math.cos(deg * R)), ln.endSketchPoint
        label = '%s %s face' % (self.name, name.lower())

        def plane(how, lab):
            inp = planes.createInput()
            how(inp)
            pl = planes.add(inp)
            pl.name, pl.isLightBulbOn = lab, False
            return pl
        if turn is None:
            pl = plane(lambda q: q.setByDistanceOnPath(ln, self.b.val('1')), label)
        else:
            sq = plane(lambda q: q.setByAngle(self.comp.xConstructionAxis, self.b.val(turn), self.comp.xYConstructionPlane), label + ' direction')
            if sq.geometry.normal.dotProduct(d) < 1 - 1e-8:
                sq.definition.angle.expression = '-(%s)' % turn
            if sq.geometry.normal.dotProduct(d) < 1 - 1e-8:
                raise RuntimeError(label + ': the plane does not turn as it should.')
            pl = plane(lambda q: q.setByOffset(sq, self.b.val(out)), label)
            g = pl.geometry.origin
            if abs((g.y * d.y + g.z * d.z) * 10 - dist) > 1e-4:
                raise RuntimeError(label + ': the plane is not at the end of the pipe.')
        self.sketch(label, pl)
        jo = self.port(name, self.bring(end), V3(1, 0, 0))
        return {'jo': jo, 'pt': end.createForAssemblyContext(self.occ), 'deg': deg}


class _Build(object):
    def __init__(self, design, root, doc):
        import adsk.core
        import adsk.fusion
        self.c, self.f, self.design, self.root, self.doc = adsk.core, adsk.fusion, design, root, doc
        self.inch = doc.get('units') != 'mm'
        self.sketches, self.bodies, self.notes, self.ends = [], [], [], []
        up = adsk.core.Application.get().preferences.generalPreferences.defaultModelingOrientation
        self.zup = up == adsk.core.DefaultModelingOrientations.ZUpModelingOrientation

    # the car's axes to the model's, mm to cm
    def P(self, a):
        v = self.V([q / 10.0 for q in a])
        return self.c.Point3D.create(v.x, v.y, v.z)

    def V(self, a):
        return self.c.Vector3D.create(a[0], a[1], a[2]) if self.zup else self.c.Vector3D.create(a[0], a[2], -a[1])

    def val(self, e):
        return self.c.ValueInput.createByString(e)

    def make_params(self):
        ups = self.design.userParameters
        for name, kind, v, what in params(self.doc):
            if kind == 'deg':
                e, u = '%.6f deg' % v, 'deg'
            else:
                e, u = ('%.6f in' % (v / 25.4), 'in') if self.inch else ('%.5f mm' % v, 'mm')
                what += ' (%.3f in, %.2f mm when made)' % (v / 25.4, v)
            if ups.itemByName(name):
                raise RuntimeError('This design already has a parameter called %s: build in a new design.' % name)
            ups.add(name, self.val(e), u, what)

    def join(self, one, to, expr, name, flip=False):
        js = self.root.joints
        inp = js.createInput(one, to)
        inp.setAsRigidJointMotion()
        inp.isFlipped = flip
        inp.angle = self.val(expr or '0 deg')
        j = js.add(inp)
        j.name = name
        j.isLightBulbOn = False
        return j

    def off(self, part, z, x):
        """how far (radians) the part's own z and x are from these, in the car's axes"""
        _o, a, _b, c = part.occ.transform2.getAsCoordinateSystem()
        return c.angleTo(self.V(z)), a.angleTo(self.V(x))

    def mate(self, part, to, expr, t, d, name):
        """the part's inlet onto the joint origin `to`, turned about the pipe by expr (None: not turned), checked against where the
        page has the pipe's direction (t) and the way it bends (d)"""
        self.join(part.inlet(), to, expr, name)
        a, c = self.off(part, t, _cross(d, t))
        if max(a, c) > 2e-5:
            raise RuntimeError('%s: the joint is not where it should be (direction %.4f, clock %.4f degrees off).' % (name, a / R, c / R))

    # -------- the start: a point set by three offset planes, and a small component that holds the heading and the pitch
    def _offset(self, base, nm, k, s, label):
        """an offset of 0 cannot show its sign: tried 1 cm further out"""
        planes = self.root.constructionPlanes
        e = [s['x'], s['y'], s['z']]
        e[k] += 10.0
        far = self.P(e)
        inp = planes.createInput()
        inp.setByOffset(base, self.val(nm + ' + 10 mm'))
        pl = planes.add(inp)
        off = lambda q: abs(pl.geometry.origin.vectorTo(q).dotProduct(pl.geometry.normal))
        pl.definition.offset.expression = nm if off(far) < 1e-5 else '-(%s)' % nm
        if off(self.P([s['x'], s['y'], s['z']])) > 1e-5:
            raise RuntimeError(nm + ': the plane is not where it should be.')
        pl.name = label
        pl.isLightBulbOn = False
        return pl

    def start(self, s, pre, label):
        c = self.root
        side, floor = (c.xZConstructionPlane, c.xYConstructionPlane) if self.zup else (c.xYConstructionPlane, c.xZConstructionPlane)
        pl = [self._offset(b, '%s_%s' % (pre, 'XYZ'[k]), k, s, '%s %s' % (label, 'XYZ'[k])) for k, b in enumerate((c.yZConstructionPlane, side, floor))]
        inp = c.constructionPoints.createInput()
        inp.setByThreePlanes(*pl)
        pt = c.constructionPoints.add(inp)
        pt.name = label + ' point'
        pt.isLightBulbOn = False
        fl = c.sketches.add(pl[2])
        fl.name = label + ' floor point'
        fl.isVisible = False
        self.sketches.append(fl)
        jo = c.jointOrigins.add(c.jointOrigins.createInput(self.f.JointGeometry.createByPoint(fl.project(pt).item(0))))
        jo.name = label
        jo.isLightBulbOn = False
        y, q = s['yaw'] * R, s['pitch'] * R
        # the heading: a component with z up and x the way the pipe heads
        head = _Part(self, label + ' heading')
        self.trial(head, head.inlet(), jo, label + ' heading', pre + '_Yaw', lambda e: ([0, 0, 1], [math.cos(y + e), math.sin(y + e), 0]))
        # the pitch: a component with z along the pipe and y to its upper side, the clock's zero
        pipe = _Part(self, label + ' pitch')
        way = lambda e: [math.cos(q + e) * math.cos(y), math.cos(q + e) * math.sin(y), math.sin(q + e)]
        up = lambda e: [-math.sin(q + e) * math.cos(y), -math.sin(q + e) * math.sin(y), math.cos(q + e)]
        self.trial(pipe, pipe.side('Swing', pipe.comp.yZConstructionPlane), head.side('Swing', head.comp.xZConstructionPlane), label + ' pitch', pre + '_Pitch',
                   lambda e: (way(e), _cross(up(e), way(e))))
        return {'jo': pipe.port('Pipe', pipe.comp.originConstructionPoint), 'clock_e': None, 'd': up(0.0)}

    def trial(self, part, one, to, name, nm, want):
        """a joint of one onto to, its angle a quarter turn or none plus or minus the parameter nm, and its flip, whichever puts the part where
        want(extra angle) says. Tried with 10 degrees more than nm, since at 0 plus and minus look alike"""
        for flip in (False, True):
            j = self.join(one, to, None, name, flip)
            for base in (0, 90, -90, 180):
                for sign in '+-':
                    e = '%d deg %s %%s' % (base, sign) if base else ('%s' if sign == '+' else '-%s')
                    j.angle.expression = e % ('(%s + 10 deg)' % nm)
                    if max(self.off(part, *want(10 * R))) < 2e-5:
                        j.angle.expression = e % nm
                        if max(self.off(part, *want(0.0))) < 2e-5:
                            return
            j.deleteMe()
        raise RuntimeError('%s: the joint does not turn as it should.' % name)

    # -------- parts
    def add_body(self, body, name):
        body.name = name
        self.bodies.append(body)

    def turned(self, p, st, part):
        secs, outs = section(p, p['od'], self.doc['start']['wall'], st['od_e'], 'Pipe_Wall'), None
        for i, (what, stations, pts) in enumerate(secs):
            nm = part.name + (' ' + what if what else '')
            part.sketch(nm)
            L, e = stations[-1]
            ax = part.axis(L, e)
            part.outline(ax, L, (0, 0), (1, 0), stations, pts)
            self.add_body(part.revolve(ax, nm).bodies.item(0), nm)
            if i == 0:
                outs = [part.outlet('Outlet', ax)]
        return outs, p['n'] + '_OutletOD' if p['type'] == 'reducer' else st['od_e']

    def bend(self, p, st, part):
        n, name, rad, A, od = p['n'], part.name, p['clr'], p['ang'] * R, p['od']
        sk = part.sketch(name + ' path')
        gc = sk.geometricConstraints
        on = lambda th, k=1.0: (k * rad * math.sin(th), rad - k * rad * math.cos(th))
        r0 = part.line(sk.originPoint, (0, rad))
        part.straight(r0)
        part.dim(r0, n + '_CLR', -8, rad / 2.0)
        arc = sk.sketchCurves.sketchArcs.addByThreePoints(part.at(0, 0), part.at(*on(A / 2)), part.at(*on(A)))
        near = lambda q: arc.startSketchPoint.geometry.distanceTo(q) < arc.endSketchPoint.geometry.distanceTo(q)
        s0, s1 = (arc.startSketchPoint, arc.endSketchPoint) if near(part.at(0, 0)) else (arc.endSketchPoint, arc.startSketchPoint)
        gc.addCoincident(arc.centerSketchPoint, r0.endSketchPoint)
        gc.addCoincident(s0, sk.originPoint)
        r1 = part.line(r0.endSketchPoint, s1)
        if p['ang'] < 179.5:
            part.angle(r0, r1, n + '_Angle', *on(A / 2, 0.4))
        else:
            gc.addCollinear(r0, r1)
            self.notes.append(name + ': a 180 degree bend is held straight across by a constraint, so its angle parameter does not drive it.')
        # the straight at its end, square to the radius (Fusion holds a tangent only to about 0.01 degrees). Drawn from behind the
        # end up to it, the way the gas goes
        e = on(A)
        lead = part.line((e[0] - od * math.cos(A), e[1] - od * math.sin(A)), s1)
        part.square(lead, r1)
        part.dim(lead, st['od_e'], e[0] - od / 2 * math.cos(A) + 6 * math.sin(A), e[1] - od / 2 * math.sin(A) - 6 * math.cos(A))
        if p['type'] == 'pie':
            # straight pieces that touch the arc, a half piece at each end: each corner on a ray from the center, at equal angles
            w, arc.isConstruction = p['welds'], True
            a, step, prev, ray, segs = A / (2 * w), '%s_Angle / %d' % (n, 2 * w), sk.originPoint, r0, self.c.ObjectCollection.create()
            for i in range(w):
                th = (2 * i + 1) * a
                sg = part.line(prev, on(th, 1 / math.cos(a)), solid=True)
                nx = part.line(r0.endSketchPoint, sg.endSketchPoint)
                part.angle(ray, nx, step if i == 0 else '2 * ' + step, *on(th - (a / 2 if i == 0 else a), 0.55 + 0.05 * (i % 3)))
                part.dim(nx, '%s_CLR / cos(%s)' % (n, step), *on(th, 0.75))
                segs.add(sg)
                prev, ray = sg.endSketchPoint, nx
            segs.add(part.line(prev, s1, solid=True))
            path = part.comp.features.createPath(segs, False)
        else:
            path = part.comp.features.createPath(arc, False)
        rs = part.sketch(name + ' section', part.comp.xYConstructionPlane)
        for r, ex, k in ((od / 2, st['od_e'], 1.3), (od / 2 - self.doc['start']['wall'], st['od_e'] + ' - 2 * Pipe_Wall', 0.6)):
            ci = rs.sketchCurves.sketchCircles.addByCenterRadius(rs.originPoint, r / 10.0)
            rs.sketchDimensions.addDiameterDimension(ci, self.c.Point3D.create(r / 10.0 * k, 0, 0)).parameter.expression = ex
        prof = [rs.profiles.item(i) for i in range(rs.profiles.count) if rs.profiles.item(i).profileLoops.count == 2][0]
        sw = part.comp.features.sweepFeatures
        ft = sw.add(sw.createInput(prof, path, self.f.FeatureOperations.NewBodyFeatureOperation))
        ft.name = name
        self.add_body(ft.bodies.item(0), name)
        return [part.outlet('Outlet', lead, p['ang'], n + '_Angle', '%s_CLR * sin(%s_Angle)' % (n, n), rad * math.sin(A))], st['od_e']

    def wye(self, p, st, part):
        """a split or a merge: the common pipe with a ball at the meeting point, two legs that end inside the ball, bored through"""
        n, name, wall, mg, a = p['n'], part.name, self.doc['start']['wall'], p['type'] == 'merge', p['ang'] * R
        Fo = self.f.FeatureOperations
        r, r2, Ro, R2 = p['od'] / 2.0, p['od2'] / 2.0, st['od_e'] + ' / 2', n + ('_OutletOD' if mg else '_LegOD') + ' / 2'
        stub, leg = p['L'] * 0.2, p['L'] * 0.8 / math.cos(a)
        Es, El, An = n + '_Length * 0.2', '%s_Length * 0.8 / cos(%s_SideAngle)' % (n, n), n + '_SideAngle'
        sk = part.sketch(name + ' centerlines')
        hub = leg if mg else stub
        c0 = part.axis(hub, El if mg else Es)
        far = lambda deg, L: (hub + L * math.cos(deg), L * math.sin(deg))
        if mg:
            # the inlet is one side; the outlet turns away from it by the angle, the other side comes in at twice that
            out = part.line(c0.endSketchPoint, far(-a, stub))
            back = part.line(c0.endSketchPoint, far(math.pi - a, leg * 0.5))
            sk.geometricConstraints.addCollinear(back, out)
            part.dim(back, El + ' / 2', *far(math.pi - a, leg * 0.3))
            part.angle(c0, back, An, *far(math.pi - a / 2, leg * 0.4))
            other = part.line(c0.endSketchPoint, far(math.pi - 2 * a, leg))
            part.angle(back, other, An, *far(math.pi - 1.5 * a, leg * 0.4))
            part.dim(out, Es, *far(-a, stub / 2))
            part.dim(other, El, *far(math.pi - 2 * a, leg / 2))
            outs = [part.outlet('Outlet', out, -p['ang'], '-' + An, '%s * cos(%s) + %s' % (El, An, Es), leg * math.cos(a) + stub)]
            arms = [('outlet', out, stub, -a, False), ('side A', c0, leg, math.pi, True), ('side B', other, leg, math.pi - 2 * a, True)]
        else:
            com = part.line(c0.endSketchPoint, (hub + leg * 0.5, 0))
            part.straight(com)
            part.dim(com, El + ' / 2', hub + leg * 0.3, 0)
            legs = [part.line(c0.endSketchPoint, far(k * a, leg)) for k in (1, -1)]
            for ln, k in zip(legs, (1, -1)):
                part.angle(com, ln, An, *far(k * a / 2, leg * 0.45))
                part.dim(ln, El, *far(k * a, leg / 2))
            outs = [part.outlet('Outlet ' + q, ln, k * p['ang'], An if k > 0 else '-' + An, '%s * cos(%s) + %s' % (Es, An, El), stub * math.cos(a) + leg) for q, ln, k in zip('AB', legs, (1, -1))]
            arms = [('inlet', c0, stub, math.pi, False), ('side A', legs[0], leg, a, True), ('side B', legs[1], leg, -a, True)]
        body, com_r, com_e = None, r2 if mg else r, R2 if mg else Ro
        # outside, then bore. Each arm is drawn from its open end in to the meeting point. The common pipe ends there in a half ball;
        # a leg is half a millimetre under the ball's size there, so it ends inside it: at the same size the edges and faces only
        # touch, and Fusion cannot join, or for some sizes bore, what only touches
        for op, dr, de in ((None, 0.0, ''), (Fo.CutFeatureOperation, wall, ' - Pipe_Wall')):
            for nm, ln, L, deg, isleg in arms:
                tag = '%s %s %s' % (name, nm, 'bore' if op else 'outside')
                part.sketch(tag)
                o = far(deg, L)
                q = [part.bring(e) for e in (ln.startSketchPoint, ln.endSketchPoint)]
                q.sort(key=lambda e: e.geometry.distanceTo(part.at(*o)))
                ax = part.line(q[0], q[1])
                if isleg:
                    r_o, e_o = (r, Ro) if mg else (r2, R2)
                    st_ = [(0.0, '0 mm'), (L * 0.65, El + ' * 0.65'), (L, El)]
                    pts = [(0, 0, None), (0, r_o - dr, e_o + de), (1, r_o - dr, e_o + de), (2, com_r - 0.5 - dr, com_e + ' - 0.5 mm' + de), (2, 0, None)]
                else:
                    st_, pts = [(0.0, '0 mm'), (L, Es)], [(0, 0, None), (0, com_r - dr, com_e + de), (1, com_r - dr, com_e + de), (1, 0, None)]
                part.outline(ax, L, o, (-math.cos(deg), -math.sin(deg)), st_, pts, cap=0.0 if isleg else com_r - dr)
                ft = part.revolve(ax, tag, op if op else (None if body is None else Fo.JoinFeatureOperation), body)
                body = body or ft.bodies.item(0)
        self.add_body(body, name)
        return outs, n + ('_OutletOD' if mg else '_LegOD')

    # -------- the lot
    def build(self, log):
        tl = self.design.timeline
        self.make_params()
        spans, i0 = [], tl.markerPosition
        states = {('start', 0): dict(self.start(self.doc['start'], 'Start', 'Start'), od_e='Pipe_OD')}
        spans.append((i0, tl.markerPosition, 'Start'))
        for q in sides(self.doc):
            i0 = tl.markerPosition
            states[(q['key'], 0)] = dict(self.start(q, q['pre'], q['label']), od_e=q.get('od_e') or 'Pipe_OD')
            spans.append((i0, tl.markerPosition, q['label']))
        for p in self.doc['parts']:
            name, t, st, i0 = '%s %s' % (p['n'], p['name']), p['type'], states[(p['on'], p['k'])], tl.markerPosition
            log(name)
            part = _Part(self, name)
            outs, od_e = (self.bend if t in ('bend', 'pie', 'turndown') else self.wye if t in ('split', 'merge') else self.turned)(p, st, part)
            F, clock, expr, d = p['F'], st['clock_e'], None, st['d']
            if 'roll' in p:
                a, b = p['roll'] * R, _cross(F['t'], F['u'])
                d = [F['u'][i] * math.cos(a) + b[i] * math.sin(a) for i in range(3)]
                expr = '%s_Clock - %s' % (p['n'], clock) if clock else p['n'] + '_Clock'
                clock = p['n'] + '_Clock'
            self.mate(part, st['jo'], expr, F['t'], d, name)
            for k, o in enumerate(outs):
                q = o['deg'] * R          # the way it bends, carried round to this end
                states[(p['n'], k)] = {'jo': o['jo'], 'clock_e': clock, 'od_e': od_e, 'd': [d[i] * math.cos(q) - F['t'][i] * math.sin(q) for i in range(3)]}
                self.ends.append((p, k, o))
            spans.append((i0, tl.markerPosition, name))
        # groups last, from the end: making one renumbers what follows it
        for a, b, name in reversed(spans):
            if b - a > 1:
                try:
                    tl.timelineGroups.add(a, b - 1).name = name
                except Exception as ex:
                    self.notes.append('The timeline of %s is not grouped (%s).' % (name, ex))
        self.design.computeAll()              # judged as it will be after the first change, not as first drawn
        return self.report()

    def off_by(self, p, k, o):
        """(part, end, mm off) against the page"""
        return p['n'], k, round(o['pt'].worldGeometry.distanceTo(self.P(p['ends'][k]['o'])) * 10.0, 6)

    def report(self):
        """what was checked: sketches fully constrained, bodies solid, ends where the page puts them, nothing in error"""
        loose = [s.name for s in self.sketches if not s.isFullyConstrained]
        bad = [b.name for b in self.bodies if not (b.isValid and b.isSolid and b.volume > 0)]
        worst, err, tl = max([self.off_by(*e)[2] for e in self.ends] or [0.0]), [], self.design.timeline
        for i in range(tl.count):
            it = tl.item(i)
            if not it.isGroup and it.healthState != self.f.FeatureHealthStates.HealthyFeatureHealthState:
                err.append('%s: %s' % (it.name, it.errorOrWarningMessage[:120]))
        return {'parts': len(self.doc['parts']), 'bodies': len(self.bodies), 'sketches': len(self.sketches), 'not_fully_constrained': loose, 'not_solid': bad,
                'worst_end_mm': round(worst, 5), 'timeline_errors': err, 'parameters': len(params(self.doc)), 'notes': self.notes,
                'ok': not loose and not bad and not err and worst < TOL_MM}


def summary(rep):
    """what the report says, in a sentence or two"""
    s = '%d parts built in a new design, each its own component on joints, from %d named parameters (Modify, Change Parameters).' % (rep['parts'], rep['parameters'])
    if rep['ok']:
        s += ' Every sketch is fully constrained and every end is within %.3f mm of the Builder.' % max(0.001, rep['worst_end_mm'])
    for k, w in (('not_fully_constrained', 'Not fully constrained: '), ('not_solid', 'Not solid: '), ('timeline_errors', 'Fusion reports: ')):
        if rep[k]:
            s += ' ' + w + ', '.join(rep[k][:4]) + '.'
    if rep['worst_end_mm'] >= TOL_MM:
        s += ' One end is %.2f mm from where the Builder has it: check it before you use the model.' % rep['worst_end_mm']
    return ' '.join([s + ' Save it when you are happy with it.'] + rep['notes'])


def jig_tubes(shop):
    """The Builder's tubes for jig.plan_fab, cm: every run with the welds between its cut pieces."""
    try:
        from . import jig
    except ImportError:
        import jig
    out = []
    for t in shop.get('tubes') or []:
        cm = lambda p: tuple(float(v) / 10.0 for v in p)
        segs = [{'kind': s['kind'], 'p0': cm(s['p0']), 'p1': cm(s['p1']), 't0': tuple(s['t0']), 'length': s['length'] / 10.0, 'radius': s['radius'] / 10.0 if s.get('radius') else None} for s in t['segs']]
        out.append({'name': str(t['name']), 'elems': jig.segs_to_elems(segs), 'od': t['od'] / 10.0, 'joints': [v / 10.0 for v in t.get('joints') or []]})
    return out


def run(design, doc, log=lambda s: None):
    """Build doc in design (a parametric design). Returns the report; raises with a plain message when it cannot."""
    msg = check(doc)
    if msg:
        raise RuntimeError(msg)
    import adsk.fusion
    if design.designType != adsk.fusion.DesignTypes.ParametricDesignType:
        raise RuntimeError('Turn on Capture Design History first: this model is built as a timeline.')
    rep = _Build(design, design.rootComponent, doc).build(log)
    if sides(doc):
        design.attributes.add('ExhaustTuner', 'system', memo(doc))          # for refit
    return rep


# ------------------------------------------------------------------ the fitted pipes, made to reach again
# Plain Python on the design's own parameters (mm, degrees): the page's layout for a run without splits, and its two-bend route
# (web/builder/sys_core.js, layout and routeTo) kept to the pieces the model already has.
def _rot(v, k, a):
    c, s, d, x = math.cos(a), math.sin(a), sum(p * q for p, q in zip(v, k)) * (1 - math.cos(a)), _cross(k, v)
    return [v[i] * c + x[i] * s + k[i] * d for i in range(3)]


_dot3 = lambda a, b: sum(x * y for x, y in zip(a, b))
_go = lambda F, L: dict(F, o=[F['o'][i] + F['t'][i] * L for i in range(3)])


def _frame0(v, pre):
    y, p = v[pre + '_Yaw'] * R, v[pre + '_Pitch'] * R
    return {'o': [v[pre + '_X'], v[pre + '_Y'], v[pre + '_Z']], 't': [math.cos(p) * math.cos(y), math.cos(p) * math.sin(y), math.sin(p)],
            'u': [-math.sin(p) * math.cos(y), -math.sin(p) * math.sin(y), math.cos(p)]}


def _clock(F, d):
    """the clock that turns an end toward d"""
    return math.atan2(_dot3(d, _cross(F['t'], F['u'])), _dot3(d, F['u'])) / R


def _bent(F, ang, clr, roll):
    b = _cross(F['t'], F['u'])
    d = [F['u'][i] * math.cos(roll * R) + b[i] * math.sin(roll * R) for i in range(3)]
    ax, c = _cross(F['t'], d), [F['o'][i] + d[i] * clr for i in range(3)]
    q = _rot([-x * clr for x in d], ax, ang * R)
    return {'o': [c[i] + q[i] for i in range(3)], 't': _rot(F['t'], ax, ang * R), 'u': _rot(F['u'], ax, ang * R)}


def _after(F, p, v):
    """(the frame at the part's outlet, for a merge also the frame where its side comes in)"""
    n, g = p['n'], lambda k: v[p['n'] + '_' + k]
    if p['type'] in ('bend', 'pie'):
        return _bent(F, g('Angle'), g('CLR'), g('Clock')), None
    if p['type'] == 'merge':
        a, L, b = g('SideAngle') * R, g('Length'), _cross(F['t'], F['u'])
        leg, r = 0.8 * L / math.cos(a), g('Clock') * R
        d = [F['u'][i] * math.cos(r) + b[i] * math.sin(r) for i in range(3)]
        ax, S = _cross(F['t'], d), _go(F, leg)
        tilt = lambda q: {'o': S['o'], 't': _rot(F['t'], ax, q), 'u': _rot(F['u'], ax, q)}
        return _go(tilt(-a), 0.2 * L), _go(tilt(-2 * a), -leg)
    if p['type'] == 'cat':
        return _go(F, g('BrickLength') + 2 * v.get(n + '_Cone', 0.0)), None
    return _go(F, g('Length')), None


def _len(p, v):
    """along the middle of a part, for a merge along one of its legs and its stub"""
    g = lambda k: v[p['n'] + '_' + k]
    if p['type'] in ('bend', 'pie'):
        return g('Angle') * R * g('CLR')
    if p['type'] == 'merge':
        return g('Length') * (0.2 + 0.8 / math.cos(g('SideAngle') * R))
    return g('BrickLength') + 2 * v.get(p['n'] + '_Cone', 0.0) if p['type'] == 'cat' else g('Length')


def _route(F, G, clr, have, want=0.0):
    """two bends of clr from F to G with straights only where have says ([before, between, after]). Returns [s0, bend, s1, bend, s2] as
    lengths and (angle, clock), or None"""
    ang = lambda a, b: math.acos(max(-1.0, min(1.0, _dot3(a, b))))
    def at(x):
        a, b = x
        c1, c2 = _go(F, a)['o'], _go(G, -b)['o']
        w = [c2[i] - c1[i] for i in range(3)]
        D = math.sqrt(_dot3(w, w))
        if D < 1e-9:
            return None
        h = [q / D for q in w]
        q1, q2 = ang(F['t'], h), ang(h, G['t'])
        if q1 > 2.8 or q2 > 2.8:
            return None
        T1, T2 = clr * math.tan(q1 / 2), clr * math.tan(q2 / 2)
        return [a - T1, D - T1 - T2, b - T2], h, q1, q2
    zero = [i for i in range(3) if not have[i]]
    def onto(x):
        """moved, by the least it takes, to where the straights the model does not have are nothing"""
        for _ in range(30):
            e = at(x)
            if e is None:
                return None
            r = [e[0][i] for i in zero]
            if max([abs(q) for q in r] or [0.0]) < 1e-9:
                return x
            J = []
            for k in range(2):
                y = list(x)
                y[k] += 1e-4
                f = at(y)
                if f is None:
                    return None
                J.append([(f[0][i] - q) / 1e-4 for i, q in zip(zero, r)])
            if len(zero) == 1:
                m = J[0][0] ** 2 + J[1][0] ** 2
                if m < 1e-12:
                    return None
                st = [J[0][0] * r[0] / m, J[1][0] * r[0] / m]
            else:
                det = J[0][0] * J[1][1] - J[1][0] * J[0][1]
                if abs(det) < 1e-12:
                    return None
                st = [(r[0] * J[1][1] - J[1][0] * r[1]) / det, (J[0][0] * r[1] - r[0] * J[0][1]) / det]
            x = [x[0] - st[0], x[1] - st[1]]
        return None
    def score(x):
        e = at(x)
        if e is None or min(x) < -1e-6 or any(e[0][i] < 1.0 for i in range(3) if have[i]):
            return None
        run = sum(max(0.0, q) for q in e[0])
        return (30.0 * abs(run + clr * (e[2] + e[3]) - want) if want > 0 else run) + 2.5 * clr * (e[2] + e[3])
    if len(zero) == 3:
        return None
    span = max(math.dist(F['o'], G['o']), want / 2.0) + 4 * clr
    best, N = None, 22
    def offer(x):
        nonlocal best
        x = onto(x)
        c = None if x is None else score(x)
        if c is not None and (best is None or c < best[0] - 1e-12):
            best = (c, x)
            return True
        return False
    for i in range(N + 1):
        for j in range(N + 1):
            offer([span * (i / N) ** 1.6, span * (j / N) ** 1.6])
    if best is None:
        return None
    h = span / N
    while h > 1e-6 and len(zero) < 2:
        if not any([offer([best[1][0] + a * h, best[1][1] + b * h]) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1))]):
            h *= 0.6
    (s, h, q1, q2) = at(best[1])
    f = _go(F, s[0])
    r1 = _clock(f, h)
    f = _go(_bent(f, q1 / R, clr, r1), s[1])
    r2 = _clock(f, G['t'])
    f = _go(_bent(f, q2 / R, clr, r2), s[2])
    if math.dist(f['o'], G['o']) > 0.01 or _dot3(f['t'], G['t']) < 1 - 1e-9:
        return None
    return [s[0], (q1 / R, r1), s[1], (q2 / R, r2), s[2]]


def memo(doc):
    """what refit needs to know later, kept in the design as text: the parts' order and which of them were fitted"""
    return json.dumps({'v': 1, 'parts': [{k: p[k] for k in ('n', 'type', 'on', 'k', 'fitted') if k in p} for p in doc['parts']],
                       'sides': [{'key': q['key'], 'pre': q['pre'], 'merge': q.get('merge'), 'match': bool(q.get('match'))} for q in sides(doc)]})


def refit(note, v):
    """note: memo()'s text; v: {parameter: mm or degrees} as they are now. Returns ({parameter: new value}, [gap in mm of each side before],
    [what could not be done])"""
    d = json.loads(note)
    parts, new, gaps, bad = d['parts'], {}, [], []
    on = {(p['on'], p['k']): p for p in parts}
    F, p, joins, at, far = _frame0(v, 'Start'), on.get(('start', 0)), {}, {}, 0.0
    while p and p['type'] != 'split':
        F, side = _after(F, p, v)
        if side:
            joins[p['n']], at[p['n']] = side, far
        far += _len(p, v)
        p = on.get((p['n'], 0))
    for q in d['sides']:
        G, F, p, fitted = joins.get(q['merge']), _frame0(v, q['pre']), on.get((q['key'], 0)), []
        far = 0.0
        name = 'The side from ' + q['pre']
        while p and not p.get('fitted'):
            F, side = _after(F, p, v)
            if side:                                         # a side's own merge, as in a 4-2-1 header
                joins[p['n']], at[p['n']] = side, far
            far += _len(p, v)
            p = on.get((p['n'], 0))
        f = F
        while p:
            fitted.append(p)
            f = _after(f, p, v)[0]
            p = on.get((p['n'], 0))
        if G is None:
            bad.append(name + ' has no merge to reach.')
            continue
        gaps.append(max(math.dist(f['o'], G['o']), 100.0 * math.acos(max(-1.0, min(1.0, _dot3(f['t'], G['t']))))))
        kinds = ''.join('B' if x['type'] == 'bend' else 's' for x in fitted)
        if kinds.count('B') != 2 or kinds.strip('s') not in ('BB', 'BsB') or kinds.startswith('ss') or kinds.endswith('ss'):
            bad.append(name + ' was fitted without two bends, so it cannot be fitted again here: send the system again from the Builder.')
            continue
        have, bends = [kinds[0] == 's', 'BsB' in kinds, kinds[-1] == 's'], [x for x in fitted if x['type'] == 'bend']
        w = _route(F, G, v[bends[0]['n'] + '_CLR'], have, max(1.0, at[q['merge']] - far) if q.get('match') else 0.0)
        if w is None:
            bad.append(name + ' cannot reach its merge with the same pieces. Move the merge or that start, or send the system again from the Builder.')
            continue
        run = iter(fitted)
        for keep, x in zip((have[0], True, have[1], True, have[2]), w):
            if keep:
                n = next(run)['n']
                if isinstance(x, tuple):
                    new[n + '_Angle'], new[n + '_Clock'], new[n + '_CLR'] = x[0], x[1], v[bends[0]['n'] + '_CLR']
                else:
                    new[n + '_Length'] = x
    return new, gaps, bad
