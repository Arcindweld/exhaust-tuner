"""Live check of the "Build mandrel tube" action in Fusion, run through Fusion's own script runner. The folder
%TEMP%/et_sysbuild/et_live holds this version's add-in files. Works in a new design, closed again unless KEEP."""
import importlib, json, math, os, sys, time
import adsk.core, adsk.fusion
HERE = os.path.join(os.environ.get('TEMP', '/tmp'), 'et_sysbuild')
KEEP = False


def run(_context: str):
    app = adsk.core.Application.get()
    sys.path.insert(0, HERE)
    for m in [k for k in sys.modules if k.startswith('et_live')]:
        del sys.modules[m]
    ct = importlib.import_module('et_live.cadtools')
    ct._app, ct._ui = app, app.userInterface
    MD = ct.MDT
    doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
    des = adsk.fusion.Design.cast(app.activeProduct)
    des.designType = adsk.fusion.DesignTypes.ParametricDesignType
    root, P = des.rootComponent, adsk.core.Point3D.create
    bad = []

    def ok(c, m):
        print(('PASS ' if c else 'FAIL ') + m)
        if not c:
            bad.append(m)

    def path(comp, pts, clr, name):
        """a 3D sketch of lines through pts with fillets of clr (0: left sharp); returns (sketch, lines)"""
        sk = comp.sketches.add(comp.xYConstructionPlane)
        sk.name = name
        L = sk.sketchCurves.sketchLines
        ln = [L.addByTwoPoints(P(*pts[0]), P(*pts[1]))]
        for q in pts[2:]:
            ln.append(L.addByTwoPoints(ln[-1].endSketchPoint, P(*q)))
        for a, b in zip(ln, ln[1:]):
            if clr:
                sk.sketchCurves.sketchArcs.addFillet(a, a.endSketchPoint.geometry, b, b.startSketchPoint.geometry, clr)
        return sk, ln

    def go(ent, **k):
        ct._SEL[0] = [(ent, None)]
        try:
            t0 = time.time()
            r = ct._dispatch('mandrelTube', json.dumps(dict(dict(od_mm=76.2, wall_mm=1.651, leg_mm=101.6, least_mm=25.4, name='Tube'), **k)))
            r['s'] = round(time.time() - t0, 1)
            return r
        finally:
            ct._SEL[0] = None

    def judge(r, comp, ent, what):
        """the bodies against the path as it is now: solid, volumes, in line end to end, nothing overlapping"""
        if not r.get('ok'):
            return ok(False, '%s: %s' % (what, r.get('msg')))
        t = r['tubes'][0]
        od, wall = (des.userParameters.itemByName(t['name'] + k).value for k in ('_OD', '_Wall'))
        segs = ct._path_segs(ct._path_for(ent))
        bs = [comp.bRepBodies.itemByName(n) for n in t['bodies']]
        total, A = sum(s['length'] for s in segs), math.pi * wall * (od - wall)
        vol = sum(b.volume for b in bs)
        errs = [tl.item(i).name for i in range(tl.count) if not tl.item(i).isGroup and tl.item(i).healthState != adsk.fusion.FeatureHealthStates.HealthyFeatureHealthState]
        clash = [(a.name, b.name) for i, a in enumerate(bs) for b in bs[i + 1:] if overlap(a, b) > 1e-3]
        ok(all(b.isSolid and b.lumps.count == 1 for b in bs) and abs(vol / (A * total) - 1) < 1e-4 and not errs and not clash,
           '%s: %d pieces, the tube is %.5f of its path, timeline %s, overlaps %s (%s s)' % (what, len(bs), vol / (A * total), errs or 'clean', clash or 'none', r.get('s')))
        return bs

    def overlap(a, b):
        t = adsk.fusion.TemporaryBRepManager.get()
        x, y = t.copy(a), t.copy(b)
        try:
            t.booleanOperation(x, y, adsk.fusion.BooleanTypes.IntersectionBooleanType)
            return x.volume
        except Exception:
            return 0.0
    tl = des.timeline
    ups = des.userParameters
    # 1. a U: the plane across one leg would cross the other
    sk, ln = path(root, [(0, 0, 0), (60, 0, 0), (60, 30, 0), (0, 30, 0)], 11.43, 'U')
    n = sk.sketchCurves.sketchArcs.count
    ok(n == 2, 'the U has %d fillets' % n)
    r = go(ln[0])
    judge(r, root, ln[0], 'U with parallel legs')
    print(r.get('msg'), '\n' + '\n'.join(t['text'] for t in r.get('tubes', [])))
    # 2. in three dimensions, bends in different planes, one pair close, a long middle
    sk2, l2 = path(root, [(0, 80, 0), (50, 80, 0), (50, 80, 26), (50, 140, 26), (110, 150, 60), (150, 150, 60)], 7.62, 'Out of plane')
    r2 = go(l2[2])
    judge(r2, root, l2[2], 'five bends out of plane')
    print(r2.get('msg'))
    # 3. sizes changed
    nm = r['tubes'][0]['name']
    ups.itemByName(nm + '_OD').expression = '63.5 mm'
    ups.itemByName(nm + '_Leg').expression = '60 mm'
    judge(r, root, ln[0], 'the U after its size and legs change')
    # 4. the sketch changed: a dimensioned path, its lengths and a fillet changed the way a user does; then an end dragged
    sk4 = root.sketches.add(root.xYConstructionPlane)
    sk4.name = 'Dimensioned'
    L4, D4, A4 = sk4.sketchCurves.sketchLines, sk4.sketchDimensions, adsk.fusion.DimensionOrientations.AlignedDimensionOrientation
    a = L4.addByTwoPoints(P(0, -60, 0), P(50, -60, 0))
    b = L4.addByTwoPoints(a.endSketchPoint, P(50, -110, 0))
    c = L4.addByTwoPoints(b.endSketchPoint, P(100, -110, 0))
    for l in (a, c):
        sk4.geometricConstraints.addHorizontal(l)
    sk4.geometricConstraints.addVertical(b)
    for m, n in ((a, b), (b, c)):
        f = sk4.sketchCurves.sketchArcs.addFillet(m, m.endSketchPoint.geometry, n, n.startSketchPoint.geometry, 11.43)
    dims = [D4.addDistanceDimension(l.startSketchPoint, l.endSketchPoint, A4, P(0, 0, 0)) for l in (a, b, c)]
    r4 = go(b)
    judge(r4, root, b, 'a dimensioned path')
    for d, v in zip(dims, ('600 mm', '330 mm', '410 mm')):
        d.parameter.expression = v
    judge(r4, root, b, 'its three straights changed by their dimensions')
    before = [tl.item(i).errorOrWarningMessage for i in range(tl.count) if not tl.item(i).isGroup and tl.item(i).name == 'Out of plane']
    l2[-1].endSketchPoint.move(adsk.core.Vector3D.create(12, 0, 0))
    des.computeAll()
    e = l2[-1].geometry
    print('dragged: sketch before', before, 'after', [tl.item(i).errorOrWarningMessage[:200] for i in range(tl.count) if not tl.item(i).isGroup and tl.item(i).name == 'Out of plane'],
          'line', [round(v, 3) for v in e.startPoint.asArray() + e.endPoint.asArray()], 'arcs', [round(sk2.sketchCurves.sketchArcs.item(i).radius, 3) for i in range(sk2.sketchCurves.sketchArcs.count)])
    judge(r2, root, l2[2], 'the other after its last line is pulled 120 mm')
    # 5. inside a component that has been moved and turned
    m = adsk.core.Matrix3D.create()
    m.setToRotation(0.7, adsk.core.Vector3D.create(1, 2, 3), P(0, 0, 0))
    m.translation = adsk.core.Vector3D.create(200, 40, 15)
    occ = root.occurrences.addNewComponent(m)
    _s3, l3 = path(occ.component, [(0, 0, 0), (40, 0, 0), (40, 45, 10)], 11.43, 'In a component')
    px = l3[0].createForAssemblyContext(occ)
    judge(go(px, name='Moved'), occ.component, px, 'in a moved component')
    # 6. a single straight, a bend alone
    _s, a = path(root, [(0, 200, 0), (30, 200, 0)], 0, 'Straight')
    judge(go(a[0]), root, a[0], 'one straight')
    # 8. bends from a maker's list: a 37 and a 30 degree corner cut out of one 90, a leg on one end each, and a tack jig
    o8 = root.occurrences.addNewComponent(adsk.core.Matrix3D.create())
    c8 = o8.component
    _s, l8 = path(c8, [(0, 300, 0), (45, 300, 0), (45 + 45 * math.cos(math.radians(37)), 300 + 45 * math.sin(math.radians(37)), 0),
                       (45 + 45 * math.cos(math.radians(37)), 300 + 45 * math.sin(math.radians(37)), 60), (45 + 45 * math.cos(math.radians(37)), 335 + 45 * math.sin(math.radians(37)), 60 + 35 * math.tan(math.radians(60)))], 11.43, 'JMD')
    x8 = l8[1].createForAssemblyContext(o8)          # what a click gives
    n0 = root.occurrences.count
    r8 = go(x8, maker='JMD Tubes', material='304 stainless', jig='base')
    judge(r8, c8, x8, 'bends from JMD')
    print(r8.get('msg'), '\n' + '\n'.join(r8.get('buy') or []), '\n' + '\n'.join(t['text'] for t in r8.get('tubes', [])))
    ok(bool(r8.get('jig')) and root.occurrences.count == n0 + 1, 'the tack jig is built in a component of its own: %s' % (r8.get('jig') or {}).get('kinds'))
    if r8.get('jig'):
        jb = [b for o in root.allOccurrences for b in o.bRepBodies if o.component.name.startswith('Tack jig')]
        hit = max([overlap(b, c8.bRepBodies.itemByName(n)) for b in jb for n in r8['tubes'][0]['bodies']] or [9])
        ok(jb and all(b.isSolid and b.lumps.count == 1 for b in jb) and hit < 1e-3, 'the jig is %d solid(s), touching no tube (%.4f cm3)' % (len(jb), hit))
    q8 = go(x8, maker='Vibrant', material='304 stainless')
    ok(not q8.get('ok') and 'does not list' in str(q8.get('msg')), 'a radius the maker does not list: ' + str(q8.get('msg')))
    ok(len(r8.get('sheet') or '') > 5000, 'the shop sheet is made')
    # 7. refused, leaving nothing behind
    for what, make in (('a sharp corner', lambda: path(root, [(0, 260, 0), (30, 260, 0), (30, 290, 0)], 0, 'Sharp')[1][0]), ('a spline', lambda: spline(root, P))):
        e = make()
        b0, t0, p0 = root.bRepBodies.count, tl.count, ups.count
        q = go(e)
        ok(not q.get('ok') and (root.bRepBodies.count, tl.count, ups.count) == (b0, t0, p0), '%s: refused, nothing left (%s)' % (what, q.get('msg')))
    print('BAD' if bad else 'ALL PASS', bad)
    if KEEP:
        vp = app.activeViewport
        adsk.doEvents(); vp.fit(); adsk.doEvents(); vp.saveAsImageFile(os.path.join(HERE, 'mandrel.png'), 1600, 900)
    else:
        doc.close(False)


def spline(root, P):
    sk = root.sketches.add(root.xYConstructionPlane)
    c = adsk.core.ObjectCollection.create()
    for q in ((0, 320, 0), (20, 330, 0), (40, 320, 0)):
        c.add(P(*q))
    return sk.sketchCurves.sketchFittedSplines.add(c)
