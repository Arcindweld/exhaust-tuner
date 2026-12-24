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


def one(app, sb, name, changed=()):
    doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
    des = adsk.fusion.Design.cast(app.activeProduct)
    des.designType = adsk.fusion.DesignTypes.ParametricDesignType
    d, t0, step = load(name), time.time(), ['']
    b = sb._Build(des, des.rootComponent, d)
    try:
        rep = b.build(lambda s: step.__setitem__(0, s))
    except Exception:
        print(name, 'STOPPED at', step[0], traceback.format_exc()[-2500:])
        print('ports', b.ports)
        return doc
    print('ports', b.ports)
    print(name, round(time.time() - t0, 1), 's', json.dumps(rep))
    now = {q[0]: q[2] for q in sb.params(d)}
    for c in changed:
        # all at once, the way the numbers of a changed design arrive, then back to the page's ends for that design
        e, ups, n = load(c), des.userParameters, 0
        for nm, kind, v, _w in sb.params(e):
            if abs(now[nm] - v) > 1e-6:
                ups.itemByName(nm).expression = ('%.6f deg' if kind == 'deg' else '%.6f mm') % v
                now[nm] = v
                n += 1
        b.doc = e
        b.ends = [(next(p for p in e['parts'] if p['n'] == x[0]['n']), x[1], x[2]) for x in b.ends]
        r = b.report()
        print(c, 'changed', n, json.dumps(r))
        if not r['ok']:
            print('drift', [q for q in (b.off_by(*q) for q in b.ends) if q[2] > 0.02])
    return doc


def run(_context: str):
    app = adsk.core.Application.get()
    sys.path.insert(0, HERE)
    import sysbuild
    sb = importlib.reload(sysbuild)
    jobs = [('system_all_parts.json', ('system_all_parts_changed.json', 'system_all_parts_swung.json', 'system_all_parts.json')), ('system_merge.json', ('system_merge_changed.json',))]
    for a, c in jobs:
        if WHICH in ('all', a):
            doc = one(app, sb, a, c)
            if CLOSE:
                doc.close(False)
