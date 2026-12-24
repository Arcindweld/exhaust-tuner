"""Live check of sysbuild.py inside Fusion (run as a script through Fusion's own script runner). HERE is the folder holding
sysbuild.py and the fixtures; it builds each system in a NEW document, then changes parameters and checks that the ends move
to where the page puts them for the changed system. Documents are left open, unsaved, unless CLOSE is set."""
import json, os, sys, importlib, traceback, time
import adsk.core, adsk.fusion
HERE = os.environ.get('ET_SYSBUILD') or os.path.join(os.environ.get('TEMP', '/tmp'), 'et_sysbuild')
WHICH = 'all'
CLOSE = False


def load(n):
    with open(os.path.join(HERE, n)) as f:
        return json.load(f)


def one(app, sb, name, changed=None):
    doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
    des = adsk.fusion.Design.cast(app.activeProduct)
    des.designType = adsk.fusion.DesignTypes.ParametricDesignType
    d, t0, step = load(name), time.time(), ['']
    b = sb._Build(des, des.rootComponent, d)
    try:
        rep = b.build(lambda s: step.__setitem__(0, s))
    except Exception:
        print(name, 'STOPPED at', step[0], traceback.format_exc()[-1500:])
        print('drift', b.drift)
        return doc
    print('drift', b.drift)
    print(name, round(time.time() - t0, 1), 's', json.dumps(rep))
    if changed:
        e, ups, n = load(changed), des.userParameters, 0
        old = {q[0]: q[2] for q in sb.params(d)}
        for nm, kind, v, _w in sb.params(e):
            if abs(old[nm] - v) > 1e-6:
                ups.itemByName(nm).expression = ('%.6f deg' if kind == 'deg' else '%.6f mm') % v
                n += 1
                print(nm, old[nm], '->', v, 'loose:', [q.name for q in b.sketches if not q.isFullyConstrained])
        b.doc = e
        b.ends = [(q, k, s) for (q0, k, s), q in ((x, next(p for p in e['parts'] if p['n'] == x[0]['n'])) for x in b.ends)]
        print('drift', [b.off_by(*q) for q in b.ends])
        print('changed', n, 'parameters:', json.dumps(b.report()))
    return doc


def run(_context: str):
    app = adsk.core.Application.get()
    sys.path.insert(0, HERE)
    import sysbuild
    sb = importlib.reload(sysbuild)
    jobs = [('system_all_parts.json', 'system_all_parts_changed.json'), ('system_merge.json', None)]
    for a, c in jobs:
        if WHICH in ('all', a):
            doc = one(app, sb, a, c)
            if CLOSE:
                doc.close(False)
