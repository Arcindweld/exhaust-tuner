"""Mandrel tube: a sketched path of straights and fillets built as the pieces it will be welded from. Every fillet becomes one
mandrel bend with its straight legs, and what is left between two bends becomes a cut length of straight tube, each its own
named body.

How it is modelled (build): a bend is a Pipe on the sketch's own arc, its legs are extruded from its two end faces by the
parameter <name>_Leg, and a straight is extruded from one leg's face to the next. Nothing is cut out of a finished tube: a
plane across one leg of a U-bend would cut the other leg too. Everything stays tied to the sketch and to four user
parameters (<name>_OD, _Wall, _Leg), so moving the sketch or changing a size moves the pieces.

plan() and the cut list are plain Python (tests/test_mandreltube.py); build() runs inside Fusion."""
import math

STOCK = (30, 45, 60, 90, 120, 180)     # degrees of bend to look for when buying
WELD_LEG = 1.27                        # cm (0.5 in): less straight than this beside a weld is hard to fit and purge
IN = 2.54


def _ang(a, b):
    d = max(-1.0, min(1.0, sum(x * y for x, y in zip(a, b))))
    return math.degrees(math.acos(d))


def plan(segs, od, leg, least):
    """segs: the path in order, as cadtools._path_segs gives it (cm). leg: the straight on each end of a bend; least: the
    shortest straight worth cutting. Returns {'bends', 'straights', 'length', 'warn'}; raises ValueError with what to change.

    bends: [{'seg', 'angle', 'clr', 'in', 'out'}], in / out = {'len', 'how'} with how
        'param'  the full leg            'mid'   up to a weld half way to the next bend
        'plane'  a shorter leg, up to a weld at 'at' cm from this bend, so that a straight of the least length is left
        'end'    to the end of the path  'none'  no straight there
    straights: [{'first', 'last', 'len', 'from', 'to'}]: segments, and the bend each end is on (None: the path's own end)"""
    if not segs:
        raise ValueError('There is no path in the selection.')
    if any(s['kind'] == 'other' for s in segs):
        raise ValueError('The path has a spline or another free curve in it. A mandrel bend is one radius: draw the path with '
                         'straight lines and a fillet at each corner.')
    for a, b in zip(segs, segs[1:]):
        k = _ang(a['t1'], b['t0'])
        if k > 0.5:
            raise ValueError('There is a sharp corner of %.1f degrees in the path. Put a fillet on it at the centerline radius '
                             'of your bend (Sketch, Modify, Fillet), then try again.' % k)
    warn, bends, runs = [], [], [[]]
    for i, s in enumerate(segs):
        if s['kind'] == 'line':
            runs[-1].append(i)
            continue
        sweep = s.get('sweep') or math.degrees(s['length'] / s['radius'])
        if s['radius'] <= od / 2 + 0.05:
            raise ValueError('The bend of %.1f degrees has a centerline radius of %s, which is inside a %s tube. Make the fillet bigger.' % (
                sweep, both(s['radius']), both(od)))
        bends.append({'seg': i, 'angle': sweep, 'clr': s['radius'], 'in': None, 'out': None})
        runs.append([])
    straights = []
    for k, run in enumerate(runs):
        S = sum(segs[i]['length'] for i in run)
        a, b = (bends[k - 1] if k else None), (bends[k] if k < len(bends) else None)
        n = (a is not None) + (b is not None)

        def give(x, L, how, **kw):
            if a is not None:
                a['out'] = dict(len=L, how=how, **kw)
            if b is not None:
                b['in'] = dict(len=L, how=how, **kw)
        if n == 0:
            straights.append({'first': run[0], 'last': run[-1], 'len': S, 'from': None, 'to': None})
        elif S < 1e-4:
            give(0, 0.0, 'none')
            if n == 2:
                warn.append('Bends %d and %d meet with no straight between them: the weld is right where both start to curve.' % (k, k + 1))
        elif n == 1 and S <= leg + 1e-6:
            give(0, S, 'end')
        elif n == 2 and S <= 2 * leg + 1e-6:
            give(0, S / 2, 'mid')
            if S / 2 < WELD_LEG:
                warn.append('Only %s of straight between bends %d and %d, so %s on each side of the weld.' % (both(S), k, k + 1, both(S / 2)))
        else:
            if S >= n * leg + least - 1e-6:
                give(0, leg, 'param')
                L = leg
            else:
                L = (S - least) / n
                give(0, L, 'plane', at=L)
            straights.append({'first': run[0], 'last': run[-1], 'len': S - n * L, 'from': k - 1 if a is not None else None, 'to': k if b is not None else None})
    for i, q in enumerate(bends):
        if q['angle'] > 180.5:
            warn.append('Bend %d turns %.1f degrees, more than a bend you can buy: split it into two.' % (i + 1, q['angle']))
        if q['clr'] < od * 0.99:
            warn.append('Bend %d has a centerline radius of %s, tighter than the tube is wide (%s): check that it is made.' % (i + 1, both(q['clr']), both(od)))
    r = sorted(set(round(q['clr'], 3) for q in bends))
    if len(r) > 1:
        warn.append('The bends are not all one radius: %s.' % ', '.join(both(v) for v in r))
    return {'bends': bends, 'straights': straights, 'length': sum(s['length'] for s in segs), 'warn': warn}


def both(cm):
    return '%.3f in (%.1f mm)' % (cm / IN, cm * 10)


def pieces(pl, clocks=None):
    """The pieces in the order they are welded: [{'no', 'kind', 'ref', ...}], lengths in cm. clocks: degrees each bend is turned
    from the one before it (None for the first)"""
    out = []
    for i in range(len(pl['bends']) + 1):
        for j, s in enumerate(pl['straights']):
            if (s['to'] == i and s['to'] is not None) or (s['to'] is None and i == len(pl['bends'])):
                out.append({'kind': 'Straight', 'ref': j, 'len': s['len']})
        if i < len(pl['bends']):
            q = pl['bends'][i]
            out.append({'kind': 'Bend', 'ref': i, 'angle': q['angle'], 'clr': q['clr'], 'in': q['in']['len'], 'out': q['out']['len'],
                        'turn': clocks[i] if clocks else None, 'len': q['in']['len'] + q['out']['len'] + q['clr'] * math.radians(q['angle']),
                        'stock': next((a for a in STOCK if a >= q['angle'] - 0.05), None)})
    for n, q in enumerate(out):
        q['no'] = n + 1
    return out


def cut_list(name, pcs, od, wall, csv=False):
    """The pieces as text, or as rows for a spreadsheet, both units throughout"""
    if csv:
        rows = ['Piece,Kind,Centerline length in,Centerline length mm,Angle deg,CLR in,CLR mm,Leg in in,Leg in mm,Leg out in,Leg out mm,Turn from last bend deg,Cut from a bend of deg,OD in,OD mm,Wall in,Wall mm']
        for q in pcs:
            u = lambda v: '%.3f,%.1f' % (v / IN, v * 10)
            b = q['kind'] == 'Bend'
            rows.append(','.join(['%s-%02d' % (name, q['no']), q['kind'], u(q['len']), '%.2f' % q['angle'] if b else '', u(q['clr']) if b else ',', u(q['in']) if b else ',',
                                  u(q['out']) if b else ',', '%.2f' % q['turn'] if b and q['turn'] is not None else '', str(q['stock'] or '') if b else '', u(od), '%.4f,%.2f' % (wall / IN, wall * 10)]))
        return '\n'.join(rows) + '\n'
    out = ['%s: %s OD, %s wall, %s along the middle' % (name, both(od), '%.3f in (%.2f mm)' % (wall / IN, wall * 10), both(sum(q['len'] for q in pcs)))]
    for q in pcs:
        if q['kind'] == 'Straight':
            out.append('%02d  Straight  %s' % (q['no'], both(q['len'])))
        else:
            out.append('%02d  Bend  %.1f deg, %s CLR, legs %s and %s%s%s' % (
                q['no'], q['angle'], both(q['clr']), both(q['in']), both(q['out']), '' if q['turn'] is None else ', turned %+.1f deg from the last bend' % q['turn'],
                ', from a %d deg bend' % q['stock'] if q['stock'] else ''))
    return '\n'.join(out)


# ------------------------------------------------------------------ Fusion
def build(api, comp, path, segs, pl, base, od, wall, leg, note=lambda s: None):
    """Build the pieces in comp. api: cadtools' helpers (cadtools._mandrel_api). path: the Fusion path the segments came from, item
    for item. Returns [body] in the order of pieces(); every feature it makes is in the timeline after the call."""
    import adsk.core
    import adsk.fusion
    F, V = adsk.fusion, adsk.core.ValueInput
    fr = api.frame(comp, path.item(0).entity)
    P = lambda p: api.xp(fr, p) if fr else p
    D = lambda d: api.xd(fr, d) if fr else d
    pod, pw, pl_ = base + '_OD', base + '_Wall', base + '_Leg'
    ex, planes = comp.features.extrudeFeatures, comp.constructionPlanes
    add = lambda p, d, k: tuple(p[i] + d[i] * k for i in range(3))
    neg = lambda d: tuple(-v for v in d)

    def ent(i):
        e = path.item(i).entity
        return e.nativeObject or e

    def face(body, at, out):
        """the flat end of body at the point at (cm, the component's own), looking along out"""
        best = None
        for i in range(body.faces.count):
            f = body.faces.item(i)
            if f.geometry.objectType != adsk.core.Plane.classType():
                continue
            _ok, n = f.evaluator.getNormalAtPoint(f.pointOnFace)
            c = f.boundingBox
            mid = [(c.minPoint.x + c.maxPoint.x) / 2, (c.minPoint.y + c.maxPoint.y) / 2, (c.minPoint.z + c.maxPoint.z) / 2]
            q = math.dist(mid, at)
            if n.x * out[0] + n.y * out[1] + n.z * out[2] > 0.999 and (best is None or q < best[0]):
                best = (q, f)
        if best is None or best[0] > 0.02:
            raise RuntimeError('an end face of %s was not found' % body.name)
        return best[1]

    def plane(i, s, name):
        """across the line segment i, s cm along it from where the path enters it"""
        g, L = api.seg(path.item(i)), segs[i]['length']
        r = s / L if math.dist(g['p0'], segs[i]['p0']) < math.dist(g['p1'], segs[i]['p0']) else 1 - s / L
        inp = planes.createInput()
        inp.setByDistanceOnPath(ent(i), V.createByReal(max(0.0, min(1.0, r))))
        p = planes.add(inp)
        p.name, p.isLightBulbOn = name, False
        return p

    def grow(f, to, name, body=None):
        """f extruded outward: to a length expression, a plane or a face; onto body, or as a new one"""
        inp = ex.createInput(f, F.FeatureOperations.NewBodyFeatureOperation if body is None else F.FeatureOperations.JoinFeatureOperation)
        ext = F.DistanceExtentDefinition.create(V.createByString(to)) if isinstance(to, str) else F.ToEntityExtentDefinition.create(to, False)
        inp.setOneSideExtent(ext, F.ExtentDirections.PositiveExtentDirection)
        if body is not None:
            inp.participantBodies = [body]
        ft = ex.add(inp)
        ft.name = name
        return ft

    def run_plane(run, s, name):
        """across the straight made of the segments run, s cm from its start"""
        for i in run:
            if s <= segs[i]['length'] + 1e-6:
                return plane(i, s, name)
            s -= segs[i]['length']
        return plane(run[-1], segs[run[-1]]['length'], name)

    lines = [[]]
    for i, s in enumerate(segs):
        if s['kind'] == 'line':
            lines[-1].append(i)
        else:
            lines.append([])
    order = pieces(pl)
    label = {(q['kind'], q['ref']): '%s-%02d %s' % (base, q['no'], q['kind']) for q in order}
    made, mids = {}, {}
    if not pl['bends']:
        made[('Straight', 0)] = api.pipe(comp, api.path(comp, [path.item(i).entity for i in lines[0]]), pod, pw, od).bodies.item(0)
    for k, q in enumerate(pl['bends']):
        nm = label[('Bend', k)]
        note(nm)
        s = segs[q['seg']]
        ft = api.pipe(comp, api.path(comp, [path.item(q['seg']).entity]), pod, pw, od)
        ft.name = nm
        body = ft.bodies.item(0)
        body.name = nm
        for side, at, out, run in (('in', P(s['p0']), neg(D(s['t0'])), lines[k]), ('out', P(s['p1']), D(s['t1']), lines[k + 1])):
            g = q[side]
            if g['how'] == 'none':
                continue
            total = sum(segs[i]['length'] for i in run)
            w = k if side == 'in' else k + 1                    # the straight's own number
            if g['how'] == 'param':
                to = pl_
            elif g['how'] == 'end':
                to = run_plane(run, 0.0 if side == 'in' else total, nm + ' end')
            elif g['how'] == 'mid':
                if w not in mids:
                    mids[w] = run_plane(run, total / 2, '%s weld %d' % (base, w))
                to = mids[w]
            else:
                to = run_plane(run, total - g['at'] if side == 'in' else g['at'], '%s weld %s' % (nm, side))
            body = grow(face(body, at, out), to, '%s leg %s' % (nm, side), body).bodies.item(0)
        body.name = nm
        made[('Bend', k)] = body
    for j, st in enumerate(pl['straights']):
        if st['from'] is None and st['to'] is None:
            continue
        nm = label[('Straight', j)]
        note(nm)
        run = list(range(st['first'], st['last'] + 1))
        tip = lambda k, side: (made[('Bend', k)], add(P(segs[pl['bends'][k]['seg']]['p0' if side == 'in' else 'p1']), D(segs[pl['bends'][k]['seg']]['t0' if side == 'in' else 't1']),
                                                      (-1 if side == 'in' else 1) * pl['bends'][k][side]['len']))
        if st['from'] is not None:
            b, at = tip(st['from'], 'out')
            d = D(segs[run[0]]['t0'])
            f = face(b, at, d)
            if st['to'] is not None:
                b2, at2 = tip(st['to'], 'in')
                to = face(b2, at2, neg(D(segs[run[-1]]['t1'])))
            else:
                to = run_plane(run, sum(segs[i]['length'] for i in run), nm + ' end')
        else:
            b, at = tip(st['to'], 'in')
            f, to = face(b, at, neg(D(segs[run[-1]]['t1']))), run_plane(run, 0.0, nm + ' end')
        made[('Straight', j)] = grow(f, to, nm).bodies.item(0)
    out = []
    for q in order:
        b = made[(q['kind'], q['ref'])]
        b.name = label[(q['kind'], q['ref'])]
        out.append(b)
    return out


def check(bodies, pcs, od, wall):
    """what is wrong with the built pieces, as text, or ''. A piece's volume is its wall's area times its middle length (true of
    a bend too)"""
    A, bad = math.pi * wall * (od - wall), []
    for b, q in zip(bodies, pcs):
        if not (b.isValid and b.isSolid):
            bad.append('%s is not a solid' % b.name)
        elif abs(b.volume - A * q['len']) > 2e-3 * A * q['len'] + 1e-4:
            bad.append('%s is %.2f %% off its length' % (b.name, 100 * (b.volume / (A * q['len']) - 1)))
    return ', '.join(bad)
