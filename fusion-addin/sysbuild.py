"""Build a System Builder exhaust in Fusion as a parametric model: the Builder tab's "Fusion model" hand-over.

The page (web/builder/sys_core.js, SysCore.fusionDoc) gives the system as JSON: every part with its sizes, what it is
snapped to, and where its ends come out, in mm and the car's axes (x rearward, y to the car's right, z up). This module
draws it the way a drafter would:

  - every size is a named user parameter (Pipe_OD, Pipe_Wall, Start_X .. Start_Pitch, P03_Length, P04_Angle, P04_Clock ...)
  - the start is made of construction planes offset and turned by those parameters
  - each part has its own sketch, on a plane through the previous part's centreline, its geometry tied to that centreline
    by constraints and driving dimensions; a bend's clock is the angle of its plane, so a change runs down the pipe
  - bodies are Revolve (tubes, cones, cans, joints) and Sweep (bends) features, one timeline group a part

run(design, doc) builds and checks: every sketch fully constrained, every body solid, every end where the page puts it.
Runs inside Fusion only (adsk); plan() is plain Python and is tested without it (tests/test_sysbuild.py)."""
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


FIELDS = {'straight': [('L', 'Length', 'len')], 'tip': [('L', 'Length', 'len')], 'flex': [('L', 'Length', 'len')], 'vband': [('L', 'Length', 'len')],
          'bend': [('ang', 'Angle', 'deg'), ('clr', 'CLR', 'len'), ('roll', 'Clock', 'deg')], 'pie': [('ang', 'Angle', 'deg'), ('clr', 'CLR', 'len'), ('roll', 'Clock', 'deg')],
          'turndown': [('ang', 'Angle', 'deg'), ('clr', 'CLR', 'len'), ('roll', 'Clock', 'deg')],
          'reducer': [('od2', 'OutletOD', 'len'), ('L', 'Length', 'len')], 'cat': [('D', 'BrickDia', 'len'), ('L', 'BrickLength', 'len'), ('cone', 'Cone', 'len')],
          'muffler': [('L', 'Length', 'len'), ('D', 'BodyDia', 'len')],
          'split': [('od2', 'LegOD', 'len'), ('ang', 'SideAngle', 'deg'), ('L', 'Length', 'len'), ('roll', 'Clock', 'deg')],
          'merge': [('od2', 'OutletOD', 'len'), ('ang', 'SideAngle', 'deg'), ('L', 'Length', 'len'), ('roll', 'Clock', 'deg')]}
START = [('x', 'X', 'len', 'rearward'), ('y', 'Y', 'len', "to the car's right"), ('z', 'Z', 'len', 'up from the floor'), ('yaw', 'Yaw', 'deg', 'turned to the right'), ('pitch', 'Pitch', 'deg', 'turned up')]


def params(doc):
    """[(name, 'len' | 'deg', value in mm or degrees, comment)] in the order they are made"""
    s, out = doc['start'], [('Pipe_OD', 'len', doc['start']['od'], 'Outside diameter where the system starts'), ('Pipe_Wall', 'len', doc['start']['wall'], 'Wall, every part')]
    for k, nm, kind, what in START:
        out.append(('Start_' + nm, kind, s[k], 'Start: ' + what))
    if doc.get('two'):
        for k, nm, kind, what in START:
            out.append(('StartB_' + nm, kind, doc['two'][k], 'Second side start: ' + what))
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
        if p['type'] == 'cat' and p['D'] / 2.0 - w < 5:
            return lab + ': the brick is too small.'
    return None


def _cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


# ------------------------------------------------------------------ Fusion
class _Build(object):
    def __init__(self, design, comp, doc):
        import adsk.core
        import adsk.fusion
        self.c, self.f, self.design, self.comp, self.doc = adsk.core, adsk.fusion, design, comp, doc
        self.inch = doc.get('units') != 'mm'
        self.sketches, self.bodies, self.notes, self.ends, self.drift, self.perps = [], [], [], [], [], 0
        up = adsk.core.Application.get().preferences.generalPreferences.defaultModelingOrientation
        z = comp.zConstructionAxis.geometry.direction                 # always the model's own Z
        self.zup = abs(z.z) > 0.5 and up == adsk.core.DefaultModelingOrientations.ZUpModelingOrientation

    # the car's axes to the model's, mm to cm
    def P(self, a):
        a = [v / 10.0 for v in a]
        return self.c.Point3D.create(a[0], a[1], a[2]) if self.zup else self.c.Point3D.create(a[0], a[2], -a[1])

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
            p = ups.itemByName(name)
            if p:
                raise RuntimeError('This design already has a parameter called %s: build in a new design.' % name)
            ups.add(name, self.val(e), u, what)

    # -------- the start: planes only, so a 0 is as good as any other number
    def _turn(self, axis, base, expr, value, want, name):
        """a plane through axis, turned from base by expr, holding the direction want; the sign that does so is found with
        10 degrees added, since at 0 both signs look right"""
        planes = self.comp.constructionPlanes
        inp = planes.createInput()
        inp.setByAngle(axis, self.val(expr), base)
        pl = planes.add(inp)
        pl.name = name
        pl.isLightBulbOn = False
        return pl

    def _angle(self, axis, base, expr, holds, name):
        """holds(extra degrees): the direction the plane must hold when its angle is extra more than expr"""
        pl = self._turn(axis, base, '(%s) + 10 deg' % expr, 0, None, name)
        d = holds(10.0)
        off = [pl.geometry.normal.dotProduct(d)]
        if abs(off[0]) > 1e-5:
            pl.definition.angle.expression = '-((%s) + 10 deg)' % expr
            off.append(pl.geometry.normal.dotProduct(d))
            if abs(off[1]) > 1e-5:
                ax = axis.worldGeometry if hasattr(axis, 'worldGeometry') else axis.geometry
                v = ax.startPoint.vectorTo(ax.endPoint) if hasattr(ax, 'startPoint') else ax.direction
                v.normalize()
                bn = base.geometry.normal
                raise RuntimeError('%s: the plane does not turn about the pipe as it should (off by sin %.6f and %.6f; axis out of its base plane %.6f; axis to wanted direction %.6f; angle %.4f, %s, base normal to wanted %.6f).' % (
                    name, off[0], off[1], v.dotProduct(bn), v.dotProduct(d), pl.definition.angle.value * 180 / math.pi, pl.definition.angle.expression, bn.dotProduct(d)))
            pl.definition.angle.expression = '-(%s)' % expr
        else:
            pl.definition.angle.expression = expr
        if abs(pl.geometry.normal.dotProduct(holds(0.0))) > 1e-5:
            raise RuntimeError(name + ': the plane is not where it should be.')
        return pl

    def _offset(self, base, expr, point, name):
        planes = self.comp.constructionPlanes
        inp = planes.createInput()
        inp.setByOffset(base, self.val(expr))
        pl = planes.add(inp)
        if abs(pl.geometry.origin.vectorTo(point).dotProduct(pl.geometry.normal)) > 1e-5:
            pl.definition.offset.expression = '-(%s)' % expr
        if abs(pl.geometry.origin.vectorTo(point).dotProduct(pl.geometry.normal)) > 1e-5:
            raise RuntimeError(name + ': the plane is not where it should be.')
        pl.name = name
        pl.isLightBulbOn = False
        return pl

    def _ray(self, plane, pt, at_mm, d, ref, rd, expr, name):
        """a sketched axis on plane from the point pt (at at_mm) in the direction d. expr None: along ref, else that angle from
        it; rd is ref's own direction. Not a construction axis through two planes: Fusion turns those round the first time it
        recomputes, and every plane set at an angle about them goes to the wrong side"""
        sk = self.comp.sketches.add(plane)
        sk.name = name
        self.sketches.append(sk)
        if expr is None:
            # the model's own upright, on a plane that never turns
            q = [e for e in self._project(sk, pt) if e.objectType.endswith('SketchPoint')][0]
            rl = [e for e in self._project(sk, ref) if e.objectType.endswith('SketchLine')][0]
            rl.isConstruction = True
        else:
            rl, (q, _far) = self.bring(sk, ref)
        w = lambda *v: self.at(sk, [at_mm[i] + sum(x[i] * k for x, k in v) for i in range(3)])
        if expr is None:
            n = plane.geometry.normal
            n = [n.x, n.y, n.z] if self.zup else [n.x, -n.z, n.y]
            ln = self.line_on(sk, rl, q, at_mm, d, 50.0, '50 mm', u=_cross(n, d))[0]
        else:
            ln = sk.sketchCurves.sketchLines.addByTwoPoints(q, w((d, 50.0)))
            ln.isConstruction = True
            self.angle(sk, rl, ln, w((d, 12.0), (rd, 12.0)), expr)
            self.dim(sk, ln.startSketchPoint, ln.endSketchPoint, '50 mm', w((d, 25.0)))
        sk.isVisible = False
        return ln

    def start(self, s, pre, label):
        c = self.comp
        across, side, floor = c.yZConstructionPlane, (c.xZConstructionPlane if self.zup else c.xYConstructionPlane), (c.xYConstructionPlane if self.zup else c.xZConstructionPlane)
        o = self.P([s['x'], s['y'], s['z']])

        def off(base, key, k):
            # an offset of 0 cannot show its sign: tried 1 cm further out
            nm = pre + '_' + key
            e = [0, 0, 0]
            e[k] = 10.0
            q = self.P([s['x'] + e[0], s['y'] + e[1], s['z'] + e[2]])
            pl = self._offset(base, '%s + 10 mm' % nm, q, '%s %s' % (label, key))
            ex = pl.definition.offset.expression
            pl.definition.offset.expression = ('-(%s)' % nm) if ex.strip().startswith('-(') else nm
            if abs(pl.geometry.origin.vectorTo(o).dotProduct(pl.geometry.normal)) > 1e-5:
                raise RuntimeError(nm + ': the plane is not where it should be.')
            return pl
        px, py, pz = off(across, 'X', 0), off(side, 'Y', 1), off(floor, 'Z', 2)
        R = math.pi / 180.0
        yaw, pit = s['yaw'], s['pitch']
        head = lambda d: self.V([math.cos((yaw + d) * R), math.sin((yaw + d) * R), 0])
        at = [s['x'], s['y'], s['z']]
        inp = c.constructionPoints.createInput()
        inp.setByThreePlanes(px, py, pz)
        pt = c.constructionPoints.add(inp)
        pt.name = label + ' point'
        pt.isLightBulbOn = False
        Y, Q = yaw * R, pit * R
        up = [0, 0, 1]
        vert = self._ray(px, pt, at, up, c.zConstructionAxis if self.zup else c.yConstructionAxis, up, None, label + ' upright')
        along = self._angle(vert, py, pre + '_Yaw', head, label + ' lengthwise')
        # the pipe's own line, in the lengthwise plane: its pitch is an angle from the upright, 90 degrees when level. It is
        # drawn back from the start, as every centerline handed on lies behind the end it leads to: Fusion takes a line drawn
        # over another as tied to it already
        axis = self._ray(along, pt, at, [-math.cos(Q) * math.cos(Y), -math.cos(Q) * math.sin(Y), -math.sin(Q)], vert, up, '90 deg + %s_Pitch' % pre, label + ' pipe axis')
        return {'plane': along, 'axis': axis, 'pt': pt, 'clock': 0.0, 'clock_e': None}

    # -------- sketches
    def sketch(self, plane, name, st):
        """a sketch on plane with the previous centreline and its end brought in: (sketch, axis line, end point)"""
        sk = self.comp.sketches.add(plane)
        sk.name = name
        self.sketches.append(sk)
        line, pts = self.bring(sk, st['axis'])
        want = st['pt'].geometry if st['pt'].objectType.endswith('ConstructionPoint') else st['pt'].worldGeometry
        return sk, line, min(pts, key=lambda q: q.worldGeometry.distanceTo(want))

    def bring(self, sk, line):
        """another sketch's line, as a line between its two projected ends: (line, (start, end)). Not the projected line itself:
        when a change turns a sketch's plane by more than 90 degrees, Fusion turns the sketch's own frame half round and a projected
        line comes back with its ends swapped, so whatever is drawn from it points backwards. Points stay themselves"""
        pts = self.bring_ends(sk, line)
        ln = sk.sketchCurves.sketchLines.addByTwoPoints(pts[0], pts[1])
        ln.isConstruction = True
        return ln, pts

    def bring_ends(self, sk, line):
        return [[x for x in self._project(sk, e) if x.objectType.endswith('SketchPoint')][0] for e in (line.startSketchPoint, line.endSketchPoint)]

    def _project(self, sk, ent):
        r = sk.project(ent)
        return [r.item(i) for i in range(r.count)]

    def at(self, sk, world_mm):
        p = sk.modelToSketchSpace(self.P(world_mm))
        p.z = 0
        return p

    def dim(self, sk, a, b, expr, near):
        d = sk.sketchDimensions.addDistanceDimension(a, b, self.f.DimensionOrientations.AlignedDimensionOrientation, near)
        d.parameter.expression = expr
        return d

    def square(self, sk, a, b, near):
        """b at 90 degrees from a, as an angle dimension and not a perpendicular constraint. When something upstream changes, the
        sketch is solved from where things were, and "parallel" or "perpendicular" is content with the line turned end for end:
        a short part then points back up the pipe. An angle keeps its sense (tried live, fusion_live_sysbuild.py)"""
        try:
            self.angle(sk, a, b, near, '90 deg')
        except RuntimeError:
            # some lines Fusion will only take as perpendicular ("over constrained" as an angle, with nothing on them): fine from a
            # line that has its own direction already
            sk.geometricConstraints.addPerpendicular(a, b)
            self.perps += 1

    def angle(self, sk, a, b, near, expr):
        sk.sketchDimensions.addAngularDimension(a, b, near).parameter.expression = expr

    def line_on(self, sk, ref, pt, o, t, L, expr, u=None):
        """the part's own centreline: from the previous end (o, in mm), on along it (t), dimensioned. Two right angles from the
        previous one, by way of a short square line. Returns (line, that square line)"""
        lines = sk.sketchCurves.sketchLines
        u = u or self.side({'plane': sk.referencePlane}, t)
        w = lambda x, y: self.at(sk, [o[i] + t[i] * x + u[i] * y for i in range(3)])
        h = lines.addByTwoPoints(pt, w(0, 10))
        # drawn a little off line, then brought true by its angle: drawn dead in line with ref, Fusion ties the two by itself and
        # the angle is one constraint too many
        ln = lines.addByTwoPoints(pt, w(L, L * 0.05))
        h.isConstruction = ln.isConstruction = True
        self.square(sk, ref, h, w(-4, 4))
        self.dim(sk, h.startSketchPoint, h.endSketchPoint, '10 mm', w(-2, 5))
        self.square(sk, h, ln, w(4, 4))
        self.dim(sk, ln.startSketchPoint, ln.endSketchPoint, expr, w(L / 2, 0))
        return ln, h

    def outline(self, sk, axis, foot, pt, o, t, u, stations, pts, end=None, cap=0.0):
        """a closed outline in stations along the axis and radii from it, every corner placed by dimensions. foot: the
        square line at the start (line_on). cap: the last
        corner is on the axis that far past the last station, and a quarter circle about the station's own point runs to it"""
        gc, lines, tip = sk.geometricConstraints, sk.sketchCurves.sketchLines, None
        w = lambda x, r: [o[i] + t[i] * x + u[i] * r for i in range(3)]
        last = max(i for i, _s in enumerate(stations))
        n = len(pts)
        corners = [sk.sketchPoints.add(self.at(sk, w(stations[k][0] + (cap if cap and i == n - 1 else 0), r))) for i, (k, r, _e) in enumerate(pts)]
        for i in range(n):
            if cap and i == n - 2:
                a45, xl = cap * math.sqrt(0.5), stations[last][0]
                arc = sk.sketchCurves.sketchArcs.addByThreePoints(corners[i], self.at(sk, w(xl + a45, a45)), corners[n - 1])
                gc.addCoincident(arc.centerSketchPoint, end)
                tip = lines.addByTwoPoints(end, corners[n - 1])
                tip.isConstruction = True
                continue
            lines.addByTwoPoints(corners[i], corners[(i + 1) % n])
        for k, (x, e) in enumerate(stations):
            here = [i for i, q in enumerate(pts) if q[0] == k]
            if not here:
                continue
            if k == 0:
                q = pt
            elif k == last and end is not None:
                q = end
            else:
                run = lines.addByTwoPoints(pt, self.at(sk, w(x, 0)))
                run.isConstruction = True
                self.square(sk, foot, run, self.at(sk, w(4 + 3 * k, 4 + 3 * k)))
                q = run.endSketchPoint
                self.dim(sk, pt, q, e, self.at(sk, w(x / 2.0, -4.0 * k)))
            on = [i for i in here if pts[i][1] <= 0]
            for i in on:
                if cap and i == n - 1:
                    continue
                gc.addCoincident(corners[i], q)
            up = [i for i in here if pts[i][1] > 0]
            if not up:
                continue
            done = {}
            for i in up:
                same = done.get(round(pts[i][1], 9))
                if same is not None:
                    gc.addCoincident(corners[i], corners[same])
                    continue
                done[round(pts[i][1], 9)] = i
                # its own line square to the axis: a point-on-line constraint here can fail to solve, or land on the other side
                rung = lines.addByTwoPoints(q, corners[i])
                rung.isConstruction = True
                back = -1 if k else 1
                self.square(sk, axis, rung, self.at(sk, w(x + back * (3 + len(done)), 3 + len(done))))
                self.dim(sk, q, corners[i], pts[i][2], self.at(sk, w(x + 5, pts[i][1] / 2.0)))
                if cap and k == last:
                    self.square(sk, rung, tip, self.at(sk, w(x + 5, 5)))

    def revolve(self, sk, axis, name, op=None, body=None):
        if sk.profiles.count != 1:
            raise RuntimeError('%s: %d closed outlines in the sketch, one expected.' % (name, sk.profiles.count))
        F = self.f.FeatureOperations
        rv = self.comp.features.revolveFeatures
        inp = rv.createInput(sk.profiles.item(0), axis, F.NewBodyFeatureOperation if op is None else op)
        inp.setAngleExtent(False, self.val('360 deg'))
        if body is not None:
            inp.participantBodies = [body]
        ft = rv.add(inp)
        ft.name = name
        sk.isVisible = False
        return ft

    def add_body(self, body, name):
        body.name = name
        self.bodies.append(body)

    # -------- parts
    def turned(self, p, st):
        o, t, name = p['F']['o'], p['F']['t'], p['n'] + ' ' + p['name']
        # any side of the axis in the plane will do: across the plane's normal
        u = self.side(st, t)
        W, od_e = 'Pipe_Wall', st['od_e']
        secs, out = section(p, p['od'], self.doc['start']['wall'], od_e, W), None
        for i, (what, stations, pts) in enumerate(secs):
            nm = name + (' ' + what if what else '')
            sk, ref, pt = self.sketch(st['plane'], nm, st)
            L, e = stations[-1]
            ln, foot = self.line_on(sk, ref, pt, o, t, L, e, u)
            self.outline(sk, ln, foot, pt, o, t, u, stations, pts, end=ln.endSketchPoint)
            ft = self.revolve(sk, ln, nm)
            self.add_body(ft.bodies.item(0), nm)
            if i == 0:
                out = ln
        od_e = p['n'] + '_OutletOD' if p['type'] == 'reducer' else od_e
        return [dict(st, axis=out, pt=out.endSketchPoint, od_e=od_e)]

    def side(self, st, t):
        """a unit direction (car's axes) in the state's plane, square to t"""
        n = st['plane'].geometry.normal
        n = [n.x, n.y, n.z] if self.zup else [n.x, -n.z, n.y]
        s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]
        k = math.sqrt(sum(v * v for v in s))
        return [v / k for v in s]

    def clocked(self, p, st, name):
        """the plane of a part with a clock: through the pipe's axis, turned from the last such plane by the change of clock"""
        F, R, e = p['F'], math.pi / 180.0, p['n'] + '_Clock'
        t, a = F['t'], F['u']
        b = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]]
        d = lambda x: self.V([a[i] * math.cos((p['roll'] + x) * R) + b[i] * math.sin((p['roll'] + x) * R) for i in range(3)])
        return self._angle(st['axis'], st['plane'], e if not st['clock_e'] else '%s - %s' % (e, st['clock_e']), d, name + ' plane')

    def bend(self, p, st):
        name, n, F = p['n'] + ' ' + p['name'], p['n'], p['F']
        R, A = p['clr'], p['ang'] * math.pi / 180.0
        pl = self.clocked(p, st, name)
        a = math.pi / 180.0 * p['roll']
        t, u = F['t'], F['u']
        b = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]
        d = [u[i] * math.cos(a) + b[i] * math.sin(a) for i in range(3)]
        C = [F['o'][i] + d[i] * R for i in range(3)]
        on = lambda th, k=1.0: [C[i] + k * R * (-d[i] * math.cos(th) + t[i] * math.sin(th)) for i in range(3)]
        sk, ref, pt = self.sketch(pl, name + ' path', st)
        gc, sd = sk.geometricConstraints, sk.sketchDimensions
        arc = sk.sketchCurves.sketchArcs.addByThreePoints(self.at(sk, on(0)), self.at(sk, on(A / 2)), self.at(sk, on(A)))
        p0 = self.at(sk, on(0))
        s0, s1 = arc.startSketchPoint, arc.endSketchPoint
        if s0.geometry.distanceTo(p0) > s1.geometry.distanceTo(p0):
            s0, s1 = s1, s0
        gc.addCoincident(s0, pt)
        sd.addRadialDimension(arc, self.at(sk, on(A / 2, 1.15))).parameter.expression = n + '_CLR'
        e = p['ends'][0]
        lead = sk.sketchCurves.sketchLines.addByTwoPoints(s1, self.at(sk, [e['o'][i] - e['t'][i] * p['od'] for i in range(3)]))
        lead.isConstruction = True
        self.dim(sk, lead.startSketchPoint, lead.endSketchPoint, st['od_e'], self.at(sk, [e['o'][i] - e['t'][i] * p['od'] / 2 - d[i] * 5 for i in range(3)]))
        ln = sk.sketchCurves.sketchLines
        r0, r1 = ln.addByTwoPoints(arc.centerSketchPoint, s0), ln.addByTwoPoints(arc.centerSketchPoint, s1)
        r0.isConstruction = r1.isConstruction = True
        # square to the radius, not "tangent": Fusion holds a tangent only to about 0.01 degrees, which adds up down a pipe
        mid = lambda a, b, k: [(a[i] + b[i]) * k for i in range(3)]
        self.square(sk, ref, r0, self.at(sk, [F['o'][i] + mid(d, [-v for v in t], 8.0)[i] for i in range(3)]))
        in1 = [(C[i] - e['o'][i]) / R for i in range(3)]
        self.square(sk, r1, lead, self.at(sk, [e['o'][i] + mid(in1, [-v for v in e['t']], 8.0)[i] for i in range(3)]))
        if p['ang'] < 179.5:
            sd.addAngularDimension(r0, r1, self.at(sk, on(A / 2, 0.4))).parameter.expression = n + '_Angle'
        else:
            gc.addCollinear(r0, r1)
            self.notes.append(name + ': a 180 degree bend is held straight across by a constraint, so its angle parameter does not drive it.')
        if p['type'] == 'pie':
            path = self._mitred(p, sk, arc, r0, s0, s1, on, A)
        else:
            path = self.comp.features.createPath(arc, False)
        # the tube's ring at the inlet, square to the path
        planes = self.comp.constructionPlanes
        inp = planes.createInput()
        first = arc if p['type'] != 'pie' else path.item(0).entity
        at0 = first.startSketchPoint.geometry.distanceTo(p0) < 1e-4
        inp.setByDistanceOnPath(first, self.val('0' if at0 else '1'))
        ring_pl = planes.add(inp)
        ring_pl.name = name + ' inlet'
        ring_pl.isLightBulbOn = False
        rs = self.comp.sketches.add(ring_pl)
        rs.name = name + ' section'
        self.sketches.append(rs)
        q = [x for x in self._project(rs, st['pt']) if x.objectType.endswith('SketchPoint')][0]
        for r, ex, k in ((p['od'] / 2, st['od_e'], 1.3), (p['od'] / 2 - self.doc['start']['wall'], st['od_e'] + ' - 2 * Pipe_Wall', 0.6)):
            ci = rs.sketchCurves.sketchCircles.addByCenterRadius(q, r / 10.0)
            m = q.geometry.copy()
            m.x += r / 10.0 * k
            rs.sketchDimensions.addDiameterDimension(ci, m).parameter.expression = ex
        prof = [rs.profiles.item(i) for i in range(rs.profiles.count) if rs.profiles.item(i).profileLoops.count == 2][0]
        sw = self.comp.features.sweepFeatures
        si = sw.createInput(prof, path, self.f.FeatureOperations.NewBodyFeatureOperation)
        ft = sw.add(si)
        ft.name = name
        sk.isVisible = rs.isVisible = False
        self.add_body(ft.bodies.item(0), name)
        return [dict(st, plane=pl, axis=lead, pt=s1, clock=p['roll'], clock_e=n + '_Clock')]

    def _mitred(self, p, sk, arc, r0, s0, s1, on, A):
        """a pie-cut bend's path: straight pieces that touch the arc, a half piece at each end. Each corner is on a ray from
        the bend's center, at an equal step of angle"""
        w, n = p['welds'], p['n']
        a, sd, lines = A / (2 * w), sk.sketchDimensions, sk.sketchCurves.sketchLines
        arc.isConstruction = True
        step, prev, ray, segs = '%s_Angle / %d' % (n, 2 * w), s0, r0, []
        for i in range(w):
            th = (2 * i + 1) * a
            q = self.at(sk, on(th, 1 / math.cos(a)))
            sg = lines.addByTwoPoints(prev, q)
            nx = lines.addByTwoPoints(arc.centerSketchPoint, sg.endSketchPoint)
            nx.isConstruction = True
            sd.addAngularDimension(ray, nx, self.at(sk, on(th - (a / 2 if i == 0 else a), 0.55 + 0.05 * (i % 3)))).parameter.expression = step if i == 0 else '2 * ' + step
            self.dim(sk, nx.startSketchPoint, nx.endSketchPoint, '%s_CLR / cos(%s)' % (n, step), self.at(sk, on(th, 0.75)))
            segs.append(sg)
            prev, ray = sg.endSketchPoint, nx
        segs.append(lines.addByTwoPoints(prev, s1))
        col = self.c.ObjectCollection.create()
        for sg in segs:
            col.add(sg)
        return self.comp.features.createPath(col, False)

    def wye(self, p, st):
        """a split or a merge: three pipes meeting at a ball, joined outside, then bored through"""
        name, n, F, wall, mg = p['n'] + ' ' + p['name'], p['n'], p['F'], self.doc['start']['wall'], p['type'] == 'merge'
        Fo = self.f.FeatureOperations
        pl = self.clocked(p, st, name)
        r, r2, Ro, R2 = p['od'] / 2.0, p['od2'] / 2.0, st['od_e'] + ' / 2', n + ('_OutletOD' if mg else '_LegOD') + ' / 2'
        stub, leg = p['L'] * 0.2, p['L'] * 0.8 / math.cos(p['ang'] * math.pi / 180.0)
        Es, El = n + '_Length * 0.2', '%s_Length * 0.8 / cos(%s_SideAngle)' % (n, n)
        arms = p['arms']                        # [{o: the meeting point, t: away from it, L}] first the one this pipe comes in on
        hub = arms[0]['o']
        # the skeleton: the three centrelines
        sk, ref, pt = self.sketch(pl, name + ' centerlines', st)
        lines = sk.sketchCurves.sketchLines
        c0 = self.line_on(sk, ref, pt, F['o'], F['t'], arms[0]['L'], El if mg else Es)[0]
        far = lambda q, k=1.0: self.at(sk, [q['o'][i] + q['t'][i] * q['L'] * k for i in range(3)])
        cl = [c0]
        for q in arms[1:]:
            ln = lines.addByTwoPoints(c0.endSketchPoint, far(q))
            ln.isConstruction = True
            cl.append(ln)
        for ln in cl:
            ln.isConstruction = True
        # at the meeting point: the common pipe's line, from which both sides turn by the angle, and a line square to it
        ax, neg = p['axis'], [-v for v in p['axis']]
        u = self.side({'plane': pl}, ax)
        mid = lambda x, y, k: self.at(sk, [hub[i] + (x[i] + y[i]) * k for i in range(3)])
        ray = lambda v, k: lines.addByTwoPoints(c0.endSketchPoint, self.at(sk, [hub[i] + v[i] * k for i in range(3)]))
        com, foot = ray(neg if mg else ax, p['od'] * 1.5), ray(u, 10.0)
        com.isConstruction = foot.isConstruction = True
        self.dim(sk, com.startSketchPoint, com.endSketchPoint, st['od_e'] + ' * 1.5', self.at(sk, [hub[i] + (neg if mg else ax)[i] * p['od'] for i in range(3)]))
        self.dim(sk, foot.startSketchPoint, foot.endSketchPoint, '10 mm', mid(u, u, 3.0))
        if mg:
            # legs come from behind: arms 0 and 1 are the sides, 2 the outlet, straight on from between them
            legs = [0, 1]
            self.angle(sk, com, cl[0], mid(neg, arms[0]['t'], p['od'] * 0.6), n + '_SideAngle')
            self.angle(sk, com, cl[1], mid(neg, arms[1]['t'], p['od'] * 0.6), n + '_SideAngle')
            self.square(sk, com, foot, mid(neg, u, 4.0))
            self.square(sk, foot, cl[2], mid(u, ax, 4.0))
        else:
            legs = [1, 2]
            self.square(sk, c0, foot, mid(neg, u, 4.0))
            self.square(sk, foot, com, mid(u, ax, 4.0))
            for i in legs:
                self.angle(sk, com, cl[i], mid(ax, arms[i]['t'], p['od'] * 0.6), n + '_SideAngle')
        self.dim(sk, cl[1].startSketchPoint, cl[1].endSketchPoint, El, far(arms[1], 0.5))
        self.dim(sk, cl[2].startSketchPoint, cl[2].endSketchPoint, Es if mg else El, far(arms[2], 0.5))
        sk.isVisible = False
        self.wye_lines = cl
        body, common = None, 2 if mg else 0
        # outside, then bore. The common pipe comes first and ends in a half ball about the meeting point; each leg is drawn from
        # its open end in to that point, half a millimetre under the ball's size there, so it ends inside the ball. At the same
        # size the edges and faces only touch, and Fusion cannot join (or, for some sizes, bore) what only touches
        for op, dr, de in ((None, 0.0, ''), (Fo.CutFeatureOperation, wall, ' - Pipe_Wall')):
            for i in [common] + legs:
                q = arms[i]
                tag = '%s %s %s' % (name, ('side A', 'side B', 'outlet')[i] if mg else ('inlet', 'side A', 'side B')[i], 'bore' if op else 'outside')
                s2 = self.comp.sketches.add(pl)
                s2.name = tag
                self.sketches.append(s2)
                ends = self.bring_ends(s2, cl[i])
                h, o = sorted(ends, key=lambda e: e.worldGeometry.distanceTo(self.P(hub)))
                far_o = [hub[k] + q['t'][k] * q['L'] for k in range(3)]
                inw = [-v for v in q['t']]
                u = self.side({'plane': pl}, inw)
                islegs = i in legs
                if islegs and mg:
                    st_, pts = [(0.0, '0 mm'), (leg * 0.65, El + ' * 0.65'), (leg, El)], [(0, 0, None), (0, r - dr, Ro + de), (1, r - dr, Ro + de), (2, r2 - 0.5 - dr, R2 + ' - 0.5 mm' + de), (2, 0, None)]
                elif islegs:
                    st_, pts = [(0.0, '0 mm'), (leg * 0.65, El + ' * 0.65'), (leg, El)], [(0, 0, None), (0, r2 - dr, R2 + de), (1, r2 - dr, R2 + de), (2, r - 0.5 - dr, Ro + ' - 0.5 mm' + de), (2, 0, None)]
                else:
                    rr, Re = (r2, R2) if mg else (r, Ro)
                    st_, pts = [(0.0, '0 mm'), (stub, Es)], [(0, 0, None), (0, rr - dr, Re + de), (1, rr - dr, Re + de), (1, 0, None)]
                w = lambda x, y: self.at(s2, [far_o[k] + inw[k] * x + u[k] * y for k in range(3)])
                ax, foot = s2.sketchCurves.sketchLines.addByTwoPoints(o, h), s2.sketchCurves.sketchLines.addByTwoPoints(o, w(0, 10))
                ax.isConstruction = foot.isConstruction = True
                self.square(s2, ax, foot, w(4, 4))
                self.dim(s2, foot.startSketchPoint, foot.endSketchPoint, '10 mm', w(-2, 5))
                self.outline(s2, ax, foot, o, far_o, inw, u, st_, pts, end=h, cap=0.0 if islegs else (r2 if mg else r) - dr)
                ft = self.revolve(s2, ax, tag, op if op else (None if body is None else Fo.JoinFeatureOperation), body)
                if body is None:
                    body = ft.bodies.item(0)
        self.add_body(body, name)
        base_st = dict(st, plane=pl, clock=p['roll'], clock_e=n + '_Clock')
        od_e = n + ('_OutletOD' if mg else '_LegOD')
        outs = [2] if mg else [1, 2]
        return [dict(base_st, axis=cl[i], pt=cl[i].endSketchPoint, od_e=od_e) for i in outs]

    # -------- the lot
    def build(self, log):
        tl = self.design.timeline
        self.make_params()

        def group(i0, name):
            if tl.markerPosition - i0 > 1:
                tl.timelineGroups.add(i0, tl.markerPosition - 1).name = name
        # groups are made last, from the first: making one renumbers what follows it
        spans = []
        i0 = tl.markerPosition
        states = {('start', 0): dict(self.start(self.doc['start'], 'Start', 'Start'), od_e='Pipe_OD')}
        spans.append((i0, tl.markerPosition, 'Start'))
        if self.doc.get('two'):
            i0 = tl.markerPosition
            states[('two', 0)] = dict(self.start(self.doc['two'], 'StartB', 'Second side'), od_e=self.doc['two'].get('od_e') or 'Pipe_OD')
            spans.append((i0, tl.markerPosition, 'Second side start'))
        for p in self.doc['parts']:
            log('%s %s' % (p['n'], p['name']))
            st = states[(p['on'], p['k'])]
            i0 = tl.markerPosition
            t = p['type']
            out = self.bend(p, st) if t in ('bend', 'pie', 'turndown') else self.wye(p, st) if t in ('split', 'merge') else self.turned(p, st)
            for k, s in enumerate(out):
                states[(p['n'], k)] = s
                self.ends.append((p, k, s))
                self.drift.append(self.off_by(p, k, s))
            spans.append((i0, tl.markerPosition, '%s %s' % (p['n'], p['name'])))
        for a, b, name in reversed(spans):
            if b - a > 1:
                try:
                    tl.timelineGroups.add(a, b - 1).name = name
                except Exception as ex:
                    self.notes.append('The timeline of %s is not grouped (%s).' % (name, ex))
        return self.report()

    def off_by(self, p, k, s):
        """(part, end, mm off, direction off in rad, plane off in rad) against the page"""
        e, g = p['ends'][k], s['axis'].worldGeometry
        t = self.V(e['t'])
        v = g.startPoint.vectorTo(g.endPoint)
        v.normalize()
        n = s['plane'].geometry.normal
        return (p['n'], k, round(s['pt'].worldGeometry.distanceTo(self.P(e['o'])) * 10, 7), round(v.crossProduct(t).length, 9), round(n.dotProduct(t), 9))

    def report(self):
        """what was checked: sketches fully constrained, bodies solid, ends where the page puts them, nothing in error"""
        loose = [s.name for s in self.sketches if not s.isFullyConstrained]
        bad = [b.name for b in self.bodies if not (b.isValid and b.isSolid and b.volume > 0)]
        worst = 0.0
        for p, k, s in self.ends:
            want = self.P(p['ends'][k]['o'])
            worst = max(worst, s['pt'].worldGeometry.distanceTo(want) * 10.0)
        err = []
        tl = self.design.timeline
        for i in range(tl.count):
            it = tl.item(i)
            if it.healthState != self.f.FeatureHealthStates.HealthyFeatureHealthState and not it.isGroup:
                err.append(it.name)
        return {'parts': len(self.doc['parts']), 'bodies': len(self.bodies), 'sketches': len(self.sketches), 'not_fully_constrained': loose, 'not_solid': bad,
                'worst_end_mm': round(worst, 5), 'timeline_errors': err, 'parameters': len(params(self.doc)), 'perpendiculars': self.perps, 'notes': self.notes,
                'ok': not loose and not bad and not err and worst < TOL_MM}


def run(design, doc, log=lambda s: None, comp=None):
    """Build doc in design (a parametric design). Returns the report; raises with a plain message when it cannot."""
    msg = check(doc)
    if msg:
        raise RuntimeError(msg)
    import adsk.fusion
    if design.designType != adsk.fusion.DesignTypes.ParametricDesignType:
        raise RuntimeError('Turn on Capture Design History first: this model is built as a timeline.')
    b = _Build(design, comp or design.rootComponent, doc)
    return b.build(log)
