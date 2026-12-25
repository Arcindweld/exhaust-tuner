"""Live check of Builder designs in Fusion through the add-in's own action (buildSystem): the design named in NAME, from
%TEMP%/et_sysbuild/system_NAME.json, with the add-in files in et_live. The new design is closed again unless KEEP."""
import importlib, json, os, sys, time, traceback
import adsk.core, adsk.fusion
HERE = os.path.join(os.environ.get('TEMP', '/tmp'), 'et_sysbuild')
NAME, KEEP = 'flanges', False


def run(_context: str):
    app = adsk.core.Application.get()
    sys.path.insert(0, HERE)
    for m in [k for k in sys.modules if k.startswith('et_live')]:
        del sys.modules[m]
    ct = importlib.import_module('et_live.cadtools')
    ct._app, ct._ui, ct._handlers = app, app.userInterface, []
    doc = json.load(open(os.path.join(HERE, 'system_%s.json' % NAME), encoding='utf-8'))
    n, t0 = app.documents.count, time.time()
    out = open(os.path.join(HERE, 'live_%s.txt' % NAME), 'w', encoding='utf-8')
    say = lambda *a: (print(*a), out.write(' '.join(str(x) for x in a) + '\n'), out.flush())
    try:
        r = ct._dispatch('buildSystem', json.dumps({'doc': doc}))
        say('%.0f s' % (time.time() - t0), {k: v for k, v in r.items() if k != 'jig'})
        d = adsk.fusion.Design.cast(app.activeProduct)
        for o in d.rootComponent.occurrences:
            b = o.component.bRepBodies
            say(o.name, b.count, 'bodies', 'solid' if all(x.isSolid and x.lumps.count == 1 for x in b) else 'NOT ONE SOLID EACH')
            if 'jig' in o.name.lower():
                for x in b:
                    q = x.boundingBox
                    say('  ', x.name, [round(10 * (getattr(q.maxPoint, k) - getattr(q.minPoint, k)), 1) for k in 'xyz'])
        say('timeline trouble', [(d.timeline.item(i).name, d.timeline.item(i).healthState) for i in range(d.timeline.count) if d.timeline.item(i).healthState in (1, 2)])
    except Exception:
        say(traceback.format_exc())
    finally:
        out.close()
        if not KEEP and app.documents.count > n:
            app.activeDocument.close(False)
