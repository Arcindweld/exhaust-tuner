"""Build a Cone Builder design in Fusion: the "Build cone chain" command and the panel action buildCones.

The Cone Builder (web/cone) exports its parts with their frames as JSON (ConeCore.fusionJson, format
"cone-builder-parts", version 1, lengths in mm). This module plans each part as a solid of its wall in plain Python,
so the construction can be checked without Fusion (tools/cone/test_conechain.py checks it against the Cone Builder's
own JS core), and builds that plan in Fusion through a few calls handed in by cadtools (build()).

How each part is made (one body per part, named by its part code, all in one new component per design):
  cone or tube  an exact cone (or cylinder) between the outside radii, run on past both ends far enough for the cut
                planes to cross it everywhere, minus the same between the inside radii (run on a little further, so
                the bore goes clean through), then everything behind the start face and beyond the end face taken
                away with a large box on the far side of each plane. The faces are where the Cone Builder puts them:
                in the part's own axes (Z along the axis, X the side the cuts lean toward) the start face is the plane
                Z = X tan(a1) and the end face Z = len - X tan(a2). These are Fusion's TemporaryBRepManager cones and
                boxes, the add-in's own way for revolved shapes (_cone_shell): exactly round, never a loft between
                circles. Equivalent to a revolve of the wall section followed by two plane cuts.
  mandrel bend  the tube's ring section swept along the centreline arc: an arc of radius clr from the start face
                centre, leaving along the start normal and turning toward the bend's plane direction t through the
                bend angle (more than 180 deg is drawn as two arcs, end to end), with Fusion's Pipe feature (outside
                diameter od, wall), the way the router builds its tubes (_pipe).
Sheet metal: not offered. Fusion's sheet-metal tools (and their API) make flanges and bends from flat faces; a rolled
cone cut at an angle is not a sheet-metal body there, so the flat patterns stay the Cone Builder's (exact, cone_flat).

Lengths: the plan is in mm, as the file; build() converts to Fusion's centimetres."""
import math

FORMAT = 'cone-builder-parts'
TOL_MM = 0.01           # the file's own frames and the plan's must agree this well (the file carries 6 decimals)
TOL_DEG = 0.01


# ---------------------------------------------------------------- small vector helpers (tuples, mm)
def _add(a, b):
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def _sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def _mul(a, s):
    return (a[0] * s, a[1] * s, a[2] * s)


def _dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _norm(a):
    return math.sqrt(_dot(a, a))


def _unit(a):
    n = _norm(a)
    if n < 1e-12:
        raise ValueError('a zero-length direction in the file')
    return (a[0] / n, a[1] / n, a[2] / n)


def _angle_deg(a, b):
    return math.degrees(math.atan2(_norm(_cross(a, b)), _dot(a, b)))


def _vec(v, what):
    try:
        t = tuple(float(x) for x in v)
    except Exception:
        raise ValueError('The file has no %s.' % what)
    if len(t) != 3 or not all(math.isfinite(x) for x in t):
        raise ValueError('The file has no %s.' % what)
    return t


def _in(mm):
    return '%.3f mm (%.4f in)' % (mm, mm / 25.4)


# ---------------------------------------------------------------- reading the file
def read(doc):
    """The parts file as a dict (from a JSON text or an already-parsed dict), checked. Raises ValueError, plainly."""
    if isinstance(doc, (str, bytes)):
        import json
        try:
            doc = json.loads(doc)
        except ValueError:
            raise ValueError('This is not a Cone Builder parts file (it is not JSON).')
    if not isinstance(doc, dict) or doc.get('format') != FORMAT:
        raise ValueError('This is not a Cone Builder parts file: export it from the Cone Builder (format %s).' % FORMAT)
    if int(doc.get('version') or 0) != 1:
        raise ValueError('This Cone Builder parts file is version %s; this add-in reads version 1.' % doc.get('version'))
    if str(doc.get('units') or 'mm') != 'mm':
        raise ValueError('The parts file must be in millimetres.')
    parts = doc.get('parts')
    if not isinstance(parts, list) or not parts:
        raise ValueError('The parts file has no parts.')
    return doc


# ---------------------------------------------------------------- the plan (pure geometry)
def _cone_extent(r1, k, T):
    """How far (mm, along the axis) a cut plane z = x T reaches either side of its face centre on the surface
    r(z) = r1 + k z: z = r1 c T / (1 - k c T) at c = cos(phi) = +-1 (Cone Builder's closed form)."""
    out = 0.0
    for c in (1.0, -1.0):
        den = 1.0 - k * c * T
        if den <= 1e-9:
            raise ValueError('a cut plane runs along the side of the cone')
        out = max(out, abs(r1 * c * T / den))
    return out


def plan_cone(p):
    """One cone or tube part: the construction and what it makes. Returns a dict:
      axis_o, axis_z, axis_x, axis_y       the part's own axes (unit vectors), mm
      outer, inner                         (point a, radius a, point b, radius b): the two exact cones before the cuts
      cuts                                 two half-spaces taken away: {'point', 'normal' (pointing away from the
                                           part), 'box': {'centre', 'length_dir', 'width_dir', 'length', 'width',
                                           'height'}} (the box's face toward the part lies on the cut plane)
      faces                                what the construction gives: start and end, each {'c': centre, 'n': normal
                                           along the flow, 'd_out', 'd_in'} (diameters square to the axis at c)"""
    i = p.get('i')
    O = _vec(p['axis']['o'], 'axis origin for part %s' % i)
    Z = _unit(_vec(p['axis']['z'], 'axis for part %s' % i))
    X0 = _vec(p['axis']['x'], 'axis x for part %s' % i)
    X = _unit(_sub(X0, _mul(Z, _dot(X0, Z))))
    Y = _cross(Z, X)
    L = float(p['len'])
    if not L > 0:
        raise ValueError('Part %s has no length.' % i)
    a1, a2 = math.radians(float(p.get('a1') or 0)), math.radians(float(p.get('a2') or 0))
    if abs(a1) >= math.radians(89) or abs(a2) >= math.radians(89):
        raise ValueError('Part %s: cut angles must be under 89 degrees.' % i)
    ro1, ro2 = (float(v) for v in p['radii']['outside'])
    ri1, ri2 = (float(v) for v in p['radii']['inside'])
    if not (ro1 > ri1 > 0 and ro2 > ri2 > 0):
        raise ValueError('Part %s: the inside radius must be above 0 and under the outside radius.' % i)
    T1, T2 = math.tan(a1), math.tan(a2)
    ko, ki = (ro2 - ro1) / L, (ri2 - ri1) / L
    # how far each cut reaches along the axis on the outside surface; the cones run past that by a margin
    e1 = _cone_extent(ro1, ko, T1)
    e2 = _cone_extent(ro2, -ko, T2)
    m = 1.0 + 0.05 * max(ro1, ro2)
    s0, s1 = -(e1 + m), L + e2 + m                 # the outer cone's ends, along the axis
    t0, t1 = s0 - 1.0, s1 + 1.0                    # the inner one's, a little further
    ro = lambda z: ro1 + ko * z
    ri = lambda z: ri1 + ki * z
    for z in (s0, s1):
        if ro(z) <= 0:
            raise ValueError('Part %s: the cone closes to a point within the cuts; shorten its angles.' % i)
    ri_a, ri_b = ri(t0), ri(t1)
    if ri_a <= 0 or ri_b <= 0:
        raise ValueError('Part %s: the bore closes to a point within the cuts; shorten its angles.' % i)
    at = lambda z: _add(O, _mul(Z, z))
    outer = (at(s0), ro(s0), at(s1), ro(s1))
    inner = (at(t0), ri_a, at(t1), ri_b)
    # the cut planes from the part's own angles: start Z = X tan(a1), end Z = L - X tan(a2); normals along the flow
    n1 = _unit(_sub(_mul(Z, math.cos(a1)), _mul(X, math.sin(a1))))
    n2 = _unit(_add(_mul(Z, math.cos(a2)), _mul(X, math.sin(a2))))
    P1, P2 = O, at(L)
    big = 4.0 * (max(ro(s0), ro(s1)) + (s1 - s0))
    cuts = []
    for P, n_away in ((P1, _mul(n1, -1.0)), (P2, n2)):
        w = _unit(_cross(n_away, Y)) if _norm(_cross(n_away, Y)) > 1e-9 else X
        cuts.append({'point': P, 'normal': n_away,
                     'box': {'centre': _add(P, _mul(n_away, big / 2.0)), 'length_dir': n_away, 'width_dir': w,
                             'length': big, 'width': big, 'height': big}})
    out = {'i': i, 'kind': 'cone', 'code': _code(p), 'axis_o': O, 'axis_z': Z, 'axis_x': X, 'axis_y': Y,
           'outer': outer, 'inner': inner, 'cuts': cuts}
    out['faces'] = cone_faces(out)
    return out


def _line_plane(a, b, P, n):
    """Where the line through a and b crosses the plane through P with normal n: (point, fraction along a->b)."""
    d = _sub(b, a)
    den = _dot(d, n)
    if abs(den) < 1e-12:
        raise ValueError('the axis runs along a cut plane')
    f = _dot(_sub(P, a), n) / den
    return _add(a, _mul(d, f)), f


def cone_faces(pl):
    """The two end faces of a planned cone, from the construction itself: each cut plane crossed with the axis of the
    outer cone gives the face centre; the plane's normal (turned to point along the flow) the face normal; the two
    cones' radii at that point the diameters square to the axis."""
    pa, ra, pb, rb = pl['outer']
    qa, sa, qb, sb = pl['inner']
    out = {}
    for name, cut, sign in (('start', pl['cuts'][0], -1.0), ('end', pl['cuts'][1], 1.0)):
        c, f = _line_plane(pa, pb, cut['point'], cut['normal'])
        _c2, g = _line_plane(qa, qb, cut['point'], cut['normal'])
        out[name] = {'c': c, 'n': _mul(cut['normal'], sign), 'd_out': 2.0 * (ra + (rb - ra) * f),
                     'd_in': 2.0 * (sa + (sb - sa) * g)}
    return out


def plan_bend(p):
    """One mandrel bend: the centreline arc and the ring section. Returns a dict with 'centre', 'axis' (the bend
    plane's normal w), 'clr', 'angle' (deg), 'arcs' (one or two, each (start, middle, end) points), 'od', 'wall', and
    'faces' as plan_cone's, plus 'end_u' (the arc's end normal toward its centre)."""
    i = p.get('i')
    S = _vec(p['start']['o'], 'start point for part %s' % i)
    n = _unit(_vec(p['start']['n'], 'start normal for part %s' % i))
    W0 = _vec(p['axis']['y'], 'bend plane for part %s' % i)
    W = _unit(_sub(W0, _mul(n, _dot(W0, n))))            # w = n x t, square to the start normal
    t = _cross(W, n)                                     # the direction the bend turns toward (w x n = t)
    R, A = float(p.get('clr') or 0), float(p.get('angle') or 0)
    od, wall = float(p.get('od') or 0), float(p.get('wall') or 0)
    if not (R > 0 and 0 < A <= 360):
        raise ValueError('Part %s: a bend needs a centreline radius above 0 and an angle of 1 to 360 degrees.' % i)
    if not (od > 0 and 0 < wall < od / 2.0):
        raise ValueError('Part %s: a bend needs an outside diameter and a wall under half of it.' % i)
    if R <= od / 2.0:
        raise ValueError('Part %s: the centreline radius %s is not over half the tube (%s).' % (i, _in(R), _in(od / 2.0)))
    C = _add(S, _mul(t, R))

    def at(th):
        return _add(S, _add(_mul(n, R * math.sin(th)), _mul(t, R * (1.0 - math.cos(th)))))
    Ar = math.radians(A)
    k = 2 if A > 180.0 else 1
    arcs = []
    for j in range(k):
        a0, a1 = Ar * j / k, Ar * (j + 1) / k
        arcs.append((at(a0), at((a0 + a1) / 2.0), at(a1)))
    out = {'i': i, 'kind': 'bend', 'code': _code(p), 'centre': C, 'axis': W, 'clr': R, 'angle': A, 'od': od, 'wall': wall,
           'start_t': t, 'arcs': arcs}
    out['faces'] = bend_faces(out, S, n)
    return out


def bend_faces(pl, S, n):
    """The bend's two end faces from its arcs: the first arc's start and the last arc's end, the tangent there worked
    out from the circle through the arc's three points (its centre and plane), and the end normal toward the centre."""
    first, last = pl['arcs'][0], pl['arcs'][-1]

    def circle(p1, p2, p3):
        a, b = _sub(p2, p1), _sub(p3, p1)
        nn = _cross(a, b)
        q = _dot(nn, nn)
        c = _add(p1, _mul(_add(_mul(_cross(nn, a), _dot(b, b)), _mul(_cross(b, nn), _dot(a, a))), 1.0 / (2.0 * q)))
        return c, _unit(nn)
    c0, w0 = circle(*first)
    c1, w1 = circle(*last)
    t_start = _unit(_cross(w0, _sub(first[0], c0)))
    t_end = _unit(_cross(w1, _sub(last[2], c1)))
    d_out, d_in = pl['od'], pl['od'] - 2.0 * pl['wall']
    return {'start': {'c': first[0], 'n': t_start, 'd_out': d_out, 'd_in': d_in},
            'end': {'c': last[2], 'n': t_end, 'd_out': d_out, 'd_in': d_in, 'u': _unit(_sub(c1, last[2]))},
            'radius': [_norm(_sub(first[0], c0)), _norm(_sub(last[2], c1))]}


def _code(p):
    c = str(p.get('code') or '').strip()
    return c or ('Part %02d' % int(p.get('i') or 0))


def plan(doc):
    """The whole design: {'name', 'parts': [plan_cone / plan_bend results], 'checks': [...]}. Each part's planned
    faces are compared with the file's own frames (a file changed by hand, or from a newer Cone Builder with other
    conventions, is refused rather than built wrong), and each part's end with the next one's start."""
    doc = read(doc)
    parts = []
    for p in doc['parts']:
        kind = p.get('kind')
        if kind == 'bend':
            pl = plan_bend(p)
        elif kind == 'cone':
            pl = plan_cone(p)
        else:
            raise ValueError('Part %s is of a kind this add-in does not build (%s).' % (p.get('i'), kind))
        for name in ('start', 'end'):
            fo = _vec(p[name]['o'], name + ' point'), _unit(_vec(p[name]['n'], name + ' normal'))
            got = pl['faces'][name]
            dc, dn = _norm(_sub(got['c'], fo[0])), _angle_deg(got['n'], fo[1])
            if dc > TOL_MM or dn > TOL_DEG:
                raise ValueError('Part %s (%s): its %s face is %.4f mm and %.4f deg from where the file puts it. The '
                                 'file does not follow the Cone Builder\'s conventions; export it again.' % (
                                     p.get('i'), pl['code'], name, dc, dn))
        parts.append(pl)
    gaps = []
    for a, b in zip(parts, parts[1:]):
        ea, sb = a['faces']['end'], b['faces']['start']
        gaps.append((_norm(_sub(ea['c'], sb['c'])), _angle_deg(ea['n'], sb['n'])))
    return {'name': str(doc.get('name') or 'Cone chain'), 'sizes': doc.get('sizes'), 'sheet': doc.get('sheet'),
            'parts': parts, 'joints': gaps}


def summary(pl):
    """A plain message for the panel, every length in mm and inches."""
    cones = sum(1 for p in pl['parts'] if p['kind'] == 'cone')
    bends = len(pl['parts']) - cones
    worst = max([g[0] for g in pl['joints']] or [0.0])
    first, last = pl['parts'][0]['faces']['start']['c'], pl['parts'][-1]['faces']['end']['c']
    pt = lambda q: '(%.2f, %.2f, %.2f) mm [(%.3f, %.3f, %.3f) in]' % (tuple(q) + tuple(x / 25.4 for x in q))
    return ('Built %s as %d bodies (%d cones and tubes, %d mandrel bends) in a new component, each named by its part '
            'code. Start face centre %s, end %s; start to end %s. Every joint meets the next part within %s.' % (
                pl['name'], len(pl['parts']), cones, bends, pt(first), pt(last), _in(_norm(_sub(last, first))), _in(worst)))


# ---------------------------------------------------------------- the Fusion half
def build(comp, pl, api):
    """Build the plan in comp. api (cadtools hands it in, so this module needs no adsk import and the tests can
    record the calls) has:
      tbm                 adsk.fusion.TemporaryBRepManager.get()
      P3(p), V3(v)        Point3D / Vector3D from a tuple in cm
      OBB(c, ldir, wdir, l, w, h)  OrientedBoundingBox3D.create
      DIFF                BooleanTypes.DifferenceBooleanType
      add_bodies(comp, [(body, name)])   cadtools._add_bodies (a base feature in a parametric design)
      arc_path(comp, arcs, name, r)      a sketch of the arcs (each three points, cm; each checked to have radius r
                                         cm) and a Path through them
      pipe(comp, path, od, wall)         cadtools._pipe (od and wall in cm); returns the feature
      name_bodies(feature, name)         names the feature's body
    Returns [(part code, 'cone' | 'bend')] in order. Raises RuntimeError naming the part Fusion refused."""
    cm = lambda p: (p[0] / 10.0, p[1] / 10.0, p[2] / 10.0)
    tbm = api.tbm
    made = []
    pending = []
    for p in pl['parts']:
        if p['kind'] == 'cone':
            pa, ra, pb, rb = p['outer']
            qa, sa, qb, sb = p['inner']
            body = tbm.createCylinderOrCone(api.P3(cm(pa)), ra / 10.0, api.P3(cm(pb)), rb / 10.0)
            bore = tbm.createCylinderOrCone(api.P3(cm(qa)), sa / 10.0, api.P3(cm(qb)), sb / 10.0)
            if body is None or bore is None or not tbm.booleanOperation(body, bore, api.DIFF):
                raise RuntimeError('Fusion could not make the wall of part %s (%s).' % (p['i'], p['code']))
            for cut in p['cuts']:
                bx = cut['box']
                box = tbm.createBox(api.OBB(api.P3(cm(bx['centre'])), api.V3(bx['length_dir']), api.V3(bx['width_dir']),
                                            bx['length'] / 10.0, bx['width'] / 10.0, bx['height'] / 10.0))
                if box is None or not tbm.booleanOperation(body, box, api.DIFF):
                    raise RuntimeError('Fusion could not cut the end of part %s (%s).' % (p['i'], p['code']))
            pending.append((body, p['code']))
            made.append((p['code'], 'cone'))
        else:
            if pending:
                api.add_bodies(comp, pending)
                pending = []
            path = api.arc_path(comp, [tuple(cm(q) for q in a) for a in p['arcs']], p['code'] + ' centreline', p['clr'] / 10.0)
            feat = api.pipe(comp, path, p['od'] / 10.0, p['wall'] / 10.0)
            if feat is None:
                raise RuntimeError('Fusion could not sweep the bend, part %s (%s).' % (p['i'], p['code']))
            api.name_bodies(feat, p['code'])
            made.append((p['code'], 'bend'))
    if pending:
        api.add_bodies(comp, pending)
    return made
