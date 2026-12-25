"""Live check in Fusion of several merges and of "Refit merged exhaust": a three-start system is built, sizes are changed the way a
user does, and the fitted pipes are made to reach their merges again. Judged on the model's own geometry: the last fitted pipe's end
against the merge's side inlet. The folder et_sysbuild/et_live holds this version's add-in files; the new design is closed again."""
import importlib, json, math, os, sys
import adsk.core, adsk.fusion
HERE = os.path.join(os.environ.get('TEMP', '/tmp'), 'et_sysbuild')


def run(_context: str):
    app = adsk.core.Application.get()
    sys.path.insert(0, HERE)
    for m in [k for k in sys.modules if k.startswith('et_live')]:
        del sys.modules[m]
    ct = importlib.import_module('et_live.cadtools')
    ct._app, ct._ui = app, app.userInterface
    bad = []

    def ok(c, m):
        print(('PASS ' if c else 'FAIL ') + m)
        if not c:
            bad.append(m)
    with open(os.path.join(HERE, 'system_merge_three.json'), encoding='utf-8') as f:
        doc = json.load(f)
    n0 = app.documents.count
    r = ct.dispatch('buildSystem', json.dumps({'doc': doc}))
    ok(r.get('ok') and r.get('parts') == len(doc['parts']), 'built: ' + str(r.get('msg'))[:300])
    if app.documents.count == n0:
        return
    fdoc, des = app.activeDocument, adsk.fusion.Design.cast(app.activeProduct)
    ups = des.userParameters

    def gaps():
        """mm from each side's last pipe to the leg it meets: the nearest two of their edges' centres (measured in the assembly)"""
        out = []
        for q in ct.SYB.sides(doc):
            last = [p for p in doc['parts'] if p.get('fitted')]
            on = {p['on']: p for p in doc['parts']}
            p = on[q['key']]
            while p['n'] in on:
                p = on[p['n']]
            def rings(n):
                pts = []
                for o in des.rootComponent.allOccurrences:
                    if o.component.name.startswith(n + ' '):
                        for b in o.bRepBodies:
                            for e in b.edges:
                                if e.geometry.curveType == adsk.core.Curve3DTypes.Circle3DCurveType:
                                    pts.append(e.geometry.center)
                return pts
            out.append(min(a.distanceTo(b) for a in rings(p['n']) for b in rings(q['merge'])) * 10)
        return out
    g = gaps()
    ok(max(g) < 0.05, 'both sides meet their merges as built: %s mm' % [round(x, 4) for x in g])
    r = ct.dispatch('refitSystem', '{}')
    ok(r.get('ok') and r.get('changed') == 0, 'nothing to do: ' + str(r.get('msg')))
    big = next(p['n'] for p in doc['parts'] if p['type'] == 'straight' and not p.get('fitted'))
    for what, ch in (('a longer pipe and a higher start', {big + '_Length': 60.0, 'Start_Z': 15.0}), ('a second start moved', {'StartB_Y': -40.0, 'StartC_X': 25.0})):
        for k, d in ch.items():
            p = ups.itemByName(k)
            p.expression = '%.6f mm' % (p.value * 10 + d)
        des.computeAll()
        g = gaps()
        ok(max(g) > 5, '%s leaves a gap: %s mm' % (what, [round(x, 2) for x in g]))
        r = ct.dispatch('refitSystem', '{}')
        g, tl = gaps(), des.timeline
        err = [tl.item(i).name for i in range(tl.count) if not tl.item(i).isGroup and tl.item(i).healthState != adsk.fusion.FeatureHealthStates.HealthyFeatureHealthState]
        ok(r.get('ok') and max(g) < 0.05 and not err, 'refitted, they meet again: %s mm, timeline %s (%s)' % ([round(x, 4) for x in g], err or 'clean', r.get('msg')))
    print('BAD' if bad else 'ALL PASS', bad)
    fdoc.close(False)
