"""Live probe: the start (planes only) while its position and angles go through zero and change sign."""
import json, os, sys, importlib, math
import adsk.core, adsk.fusion
HERE = os.path.join(os.environ.get('TEMP', '/tmp'), 'et_sysbuild')


def run(_context: str):
    app = adsk.core.Application.get()
    sys.path.insert(0, HERE)
    import sysbuild
    sb = importlib.reload(sysbuild)
    with open(os.path.join(HERE, 'system_all_parts.json')) as f:
        d = json.load(f)
    d['parts'] = d['parts'][:1]
    doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
    des = adsk.fusion.Design.cast(app.activeProduct)
    b = sb._Build(des, des.rootComponent, d)
    b.build(lambda s: None)
    s, ups = dict(d['start']), des.userParameters
    vec = lambda v: '(%.3f %.3f %.3f)' % (v.x, v.y, v.z)
    bad = 0
    for k, v in (('y', 0), ('y', 90), ('yaw', 0), ('yaw', -20), ('pitch', 0), ('pitch', 15), ('x', 0), ('x', -40), ('z', 0), ('z', 300), ('yaw', 100), ('yaw', 180), ('pitch', -60)):
        s[k] = v
        nm = 'Start_' + (k.upper() if len(k) == 1 else k.capitalize())
        ups.itemByName(nm).expression = '%g %s' % (v, 'deg' if k in ('yaw', 'pitch') else 'mm')
        y, p = math.radians(s['yaw']), math.radians(s['pitch'])
        t = [math.cos(p) * math.cos(y), math.cos(p) * math.sin(y), math.sin(p)]
        L = d['parts'][0]['L']
        P, k0, st = b.ends[0]
        q = dict(P, ends=[{'o': [s['x'] + t[0] * L, s['y'] + t[1] * L, s['z'] + t[2] * L], 't': t}])
        r = b.off_by(q, 0, st)
        ok = r[2] < 0.02 and r[3] < 1e-5
        bad += not ok
        sp = b.start_planes
        print(nm, v, 'ok' if ok else 'WRONG', r[2:], '' if ok else ' '.join(n + vec(x.geometry.normal if hasattr(x.geometry, 'normal') else x.geometry.direction) for n, x in sp.items()))
    print('wrong:', bad)
    doc.close(False)
