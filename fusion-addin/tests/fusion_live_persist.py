"""Live check of keep-outs and route data kept in the design (persist.py and cadtools' attribute glue;
docs/ADDIN_RELIABILITY_2026-11-23.md item 3). Run it as a Fusion script (or through the Fusion MCP); it prints PASS/FAIL
lines (also written to et_live_persist.txt in the temp folder).

Phase 1 (default), in a throw-away design: two boxes set as keep-outs, one marked hot; a tube built along a sketch line
with the add-in's _build_route. Checks in Fusion's own API: design.findAttributes('ExhaustTuner', 'keepout') finds both
bodies with the hot mark on one; a second, fresh copy of cadtools (empty memory, as after a restart) reads them back
with savedState; the tube carries an 'ExhaustTuner'/'route' attribute with its revisionId; after the hot box is moved
(a Move feature) its revisionId has changed and both the restore note and stale_report say so; after the tube is
changed (a Combine cut through it) stale_report says its bend table is out of date. The design is closed without saving.

Phase 2 (ET_LIVE_PHASE=2 in the environment, by hand, the real restart): first run phase 1 with ET_KEEP_DOC=1, save
the design, restart Fusion, open it, then run this script again with ET_LIVE_PHASE=2: the running add-in's savedState
must list the two keep-outs and the hot one, with no keep-outs set since the restart."""
import importlib.util
import json
import os
import sys
import tempfile
import traceback

import adsk.core
import adsk.fusion

OUT = os.path.join(tempfile.gettempdir(), 'et_live_persist.txt')
_DONE = []
FOLDER = os.path.join(os.environ.get('APPDATA', ''), 'Autodesk', 'Autodesk Fusion 360', 'API', 'AddIns', 'ExhaustTuner')


def _fresh(app, ui, tag):
    if FOLDER not in sys.path:
        sys.path.insert(0, FOLDER)
    for mod in ('router', 'templates', 'jobs', 'releasecheck', 'persist', 'bendfiles'):
        sys.modules.pop(mod, None)
    spec = importlib.util.spec_from_file_location('cadtools_live_persist_' + tag, os.path.join(FOLDER, 'cadtools.py'))
    ct = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ct)
    ct._app, ct._ui = app, ui
    return ct


def run(_context=None):
    if _DONE:
        return _DONE[0]
    _DONE.append(None)
    app = adsk.core.Application.get()
    ui = app.userInterface
    lines, doc = [], None
    ok = lambda c, m: lines.append(('PASS ' if c else 'FAIL ') + m)
    try:
        if os.environ.get('ET_LIVE_PHASE') == '2':
            ct = _fresh(app, ui, 'phase2')
            r = ct.act_saved_state({})
            names = sorted(k['name'] for k in r['keepouts'])
            ok(len(names) == 2 and [k['name'] for k in r['keepouts'] if k['hot']], 'after a restart: %s (hot: %s); %s' % (
                names, [k['name'] for k in r['keepouts'] if k['hot']], r['msg'][:160]))
        else:
            ct = _fresh(app, ui, 'phase1')
            doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
            des = adsk.fusion.Design.cast(app.activeProduct)
            root = des.rootComponent
            P, V = adsk.core.Point3D.create, adsk.core.Vector3D.create
            tbm = adsk.fusion.TemporaryBRepManager.get()
            bf = root.features.baseFeatures.add()
            bf.startEdit()
            for c in ((20, 0, 0), (-20, 0, 0)):
                root.bRepBodies.add(tbm.createBox(adsk.core.OrientedBoundingBox3D.create(P(*c), V(1, 0, 0), V(0, 1, 0), 4, 4, 4)), bf)
            bf.finishEdit()
            frame, turbo = root.bRepBodies.item(0), root.bRepBodies.item(1)
            frame.name, turbo.name = 'Frame', 'Turbo'
            ui.activeSelections.clear()
            ui.activeSelections.add(frame)
            ui.activeSelections.add(turbo)
            ct.dispatch('setKeepouts', '{}')
            ui.activeSelections.clear()
            ui.activeSelections.add(turbo)
            ct.dispatch('setHotKeepouts', '{}')
            found = des.findAttributes('ExhaustTuner', 'keepout')
            vals = {a.parent.name: json.loads(a.value) for a in found if a.parent}
            ok(sorted(vals) == ['Frame', 'Turbo'] and vals['Turbo']['hot'] and not vals['Frame']['hot'] and vals['Frame'].get('rev'),
               'findAttributes finds both keep-outs, Turbo hot, each with its revisionId: %s' % vals)
            # a tube, built the add-in's way
            el = [('line', (0.0, 10.0, 0.0), (15.0, 10.0, 0.0), 15.0)]
            occ = root.occurrences.addNewComponent(adsk.core.Matrix3D.create())
            occ.component.name = 'Tube'
            b = ct._build_route(occ.component, {'elems': el, 'length': 15.0, 'lra': ct.RT.lra_schedule(el)}, 'Primary 1', 4.445, 0.1651, 'live_p')
            tube = b.get('body')
            ra = tube.attributes.itemByName('ExhaustTuner', 'route') if tube else None
            rv = json.loads(ra.value) if ra else {}
            ok(rv.get('rev') == tube.revisionId and rv.get('od_cm') == 4.445 and rv.get('keepouts', {}).get('Turbo'),
               'the tube carries its route record, revisionId %s' % rv.get('rev'))
            # restart: a fresh module, nothing in memory
            ct2 = _fresh(app, ui, 'phase1b')
            r = ct2.act_saved_state({})
            ok(sorted(k['name'] for k in r['keepouts']) == ['Frame', 'Turbo'] and [k['name'] for k in r['keepouts'] if k['hot']] == ['Turbo'],
               'a fresh copy reads them back: %s' % r['msg'][:160])
            # move the hot box: its revisionId changes
            rev0 = turbo.revisionId
            ents = adsk.core.ObjectCollection.create()
            ents.add(turbo)
            mi = root.features.moveFeatures.createInput2(ents)
            mi.defineAsTranslateXYZ(adsk.core.ValueInput.createByReal(1.0), adsk.core.ValueInput.createByReal(0.0), adsk.core.ValueInput.createByReal(0.0), True)
            root.features.moveFeatures.add(mi)
            ok(turbo.revisionId != rev0, 'moving Turbo changed its revisionId (%s -> %s)' % (rev0, turbo.revisionId))
            ct3 = _fresh(app, ui, 'phase1c')
            r3 = ct3.act_saved_state({})
            ok('Turbo changed since it was set as a keep-out' in r3['msg'] and any('Turbo has changed' in x for x in r3['stale']),
               'the restore says Turbo changed, and the tube\'s clearances are stale: %s' % r3['stale'])
            # cut the tube: its bend data is stale
            tools = adsk.core.ObjectCollection.create()
            cutter = tbm.createBox(adsk.core.OrientedBoundingBox3D.create(P(7.5, 10.0, 2.0), V(1, 0, 0), V(0, 1, 0), 1, 1, 2))
            bf2 = occ.component.features.baseFeatures.add()
            bf2.startEdit()
            occ.component.bRepBodies.add(cutter, bf2)
            bf2.finishEdit()
            tools.add(occ.component.bRepBodies.item(occ.component.bRepBodies.count - 1))
            ci = occ.component.features.combineFeatures.createInput(tube, tools)
            ci.operation = adsk.fusion.FeatureOperations.CutFeatureOperation
            occ.component.features.combineFeatures.add(ci)
            st = ct3.stale_report()
            ok(any('Primary 1 has changed since the add-in built it' in x for x in st), 'after cutting the tube: %s' % st)
    except Exception:
        lines.append('FAIL error: ' + traceback.format_exc())
    finally:
        if doc is not None and not os.environ.get('ET_KEEP_DOC'):
            try:
                doc.close(False)
            except Exception:
                pass
    head = [l for l in lines if l.startswith(('PASS', 'FAIL'))]
    txt = '\n'.join(lines + ['ALL PASS' if head and all(l.startswith('PASS') for l in head) else 'SOME FAIL'])
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write(txt)
    print(txt)
    _DONE[0] = txt
    return txt
