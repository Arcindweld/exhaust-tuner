"""LIVE CHECK: keep-outs and route data kept in the design (persist.py; add-in 4.27.0).

HOW TO RUN IT (no programming needed)
  1. Fusion needs every script in a folder of the same name: this file must sit in a folder called
     fusion_live_persist. The easy way: run  python3 fusion-addin/tests/layout_live_scripts.py  (or follow
     fusion-addin/FIRST_RUN.md, step 5).
  2. In Fusion: Utilities > Add-Ins > Scripts and Add-Ins, Scripts tab, pick fusion_live_persist, press Run. Save your
     work first: the script opens its own throw-away design and closes it without saving.
  3. It finishes in a few seconds. The lines are printed in the Text Commands window and written to et_live_persist.txt
     in your temp folder (on Windows type %TEMP% in the Explorer address bar); the path is printed too. Each line says
     PASS or FAIL; the last says ALL PASS or SOME FAIL. It can be run again at any time.

WHAT IT DOES (phase 1, the default), in a throw-away design set to Hybrid: two boxes set as keep-outs, one marked hot,
plus a third box inside a sub-component placed 300 mm (11.81 in) along X (so its own frame is not the design's); a
tube built with the add-in's _build_route. Checks with Fusion's own API: findAttributes finds the keep-outs with the hot
mark; the sub-component's record keeps its occurrence path; a fresh copy of cadtools (empty memory, as after a restart)
reads them back with savedState, and the sub-component box comes back in its occurrence, sitting 300 mm along X where
it was picked, not at the component's origin; the tube carries its route record; moving the hot box changes its
revisionId and the restore note and stale list say so; cutting the tube makes its bend table stale.

Phase 2 (the real restart, by hand): set the environment variable ET_KEEP_DOC=1, run phase 1, save the design, quit
Fusion, set ET_LIVE_PHASE=2, start Fusion, open the saved design, run this script again: the running add-in's savedState
must list the keep-outs and the hot one. (Instead of environment variables you may edit the two os.environ.get lines
below to True.)"""
import importlib.util
import json
import os
import sys
import tempfile
import time
import traceback

import adsk
import adsk.core
import adsk.fusion

NAME = 'et_live_persist'
OUT = os.path.join(tempfile.gettempdir(), NAME + '.txt')
_DONE = []
_DOC = [None]      # the test design while run() works (closed before it returns)
FOUND = {}


# ---------------------------------------------------------------- shared by the three live scripts (copied, not imported:
# each script must stand alone in its own folder)
ADDIN_ID = '6f1c2f0e-3b7a-4c52-9d2e-5a8b1e47c3d9'      # ExhaustTuner.manifest "id"


def addin_folder(app):
    """The folder of the installed Exhaust Tuner add-in, and how it was found: the EXHAUST_TUNER_ADDIN environment
    variable; else Fusion's own list of scripts and add-ins (Application.scripts, a Script's id and folder: October
    2023 API), so a linked add-in is found where it really is; else the documented per-OS add-in folders (under
    ApplicationFolders.userDataPath, September 2024 API, then the AppData / Application Support paths)."""
    tried = []

    def good(p):
        return bool(p) and os.path.isfile(os.path.join(p, 'cadtools.py'))
    env = os.environ.get('EXHAUST_TUNER_ADDIN')
    if env:
        tried.append(env)
        if good(env):
            return env, 'the EXHAUST_TUNER_ADDIN setting'
    try:
        scripts = app.scripts
        for i in range(scripts.count):
            s = scripts.item(i)
            try:
                sid = str(s.id).strip('{}').lower()
            except Exception:
                continue
            if sid == ADDIN_ID:
                tried.append(s.folder)
                if good(s.folder):
                    return s.folder, "Fusion's list of add-ins (by the add-in's id)"
    except Exception:
        pass
    bases = []
    try:
        udp = app.applicationFolders.userDataPath
        bases += [os.path.join(udp, 'API', 'AddIns'), os.path.join(udp, 'AddIns')]
    except Exception:
        pass
    home = os.path.expanduser('~')
    appdata = os.environ.get('APPDATA')
    for prod in ('Autodesk Fusion 360', 'Autodesk Fusion'):
        if appdata:
            bases.append(os.path.join(appdata, 'Autodesk', prod, 'API', 'AddIns'))
        bases.append(os.path.join(home, 'Library', 'Application Support', 'Autodesk', prod, 'API', 'AddIns'))
    if appdata:
        bases.append(os.path.join(appdata, 'Autodesk', 'FusionAddins'))
    bases.append(os.path.join(home, 'Library', 'Application Support', 'Autodesk', 'FusionAddins'))
    for b in bases:
        p = os.path.join(b, 'ExhaustTuner')
        tried.append(p)
        if good(p):
            return p, 'the standard add-in folder'
    raise RuntimeError('The Exhaust Tuner add-in was not found. Install it (FIRST_RUN.md step 1), or set the '
                       'EXHAUST_TUNER_ADDIN environment variable to its folder. Looked in: ' + '; '.join(tried))


def set_hybrid(des):
    """A new design follows the user's default design type (January 2026): make it Hybrid, where the add-in can make
    components and features. Returns what the design says it is now ('hybrid', 'part', 'assembly', or 'n/a' on a
    Fusion without design intent)."""
    if not hasattr(des, 'designIntent'):
        return 'n/a'
    try:
        des.designIntent = adsk.fusion.DesignIntentTypes.HybridDesignIntentType
    except Exception:
        pass
    try:
        v = des.designIntent
        T = adsk.fusion.DesignIntentTypes
        return {T.PartDesignIntentType: 'part', T.AssemblyDesignIntentType: 'assembly',
                T.HybridDesignIntentType: 'hybrid'}.get(v, str(v))
    except Exception:
        return 'unknown'


def write_results(lines, folder_note=''):
    """One PASS or FAIL line per check, then ALL PASS or SOME FAIL, into the temp folder. Returns (text, path)."""
    checks = [l for l in lines if l.startswith(('PASS', 'FAIL'))]
    verdict = 'ALL PASS' if checks and all(l.startswith('PASS') for l in checks) else 'SOME FAIL'
    head = ['Exhaust Tuner live check %s, %s' % (NAME, time.strftime('%Y-%m-%d %H:%M:%S'))]
    if folder_note:
        head.append(folder_note)
    txt = '\n'.join(head + lines + [verdict, 'FINISHED'])
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write(txt)
    return txt, OUT


def recent_result(max_age_s=600):
    """The last result file if it was written in the last max_age_s seconds (a second Run shows it instead of starting
    the test again), else None."""
    try:
        if time.time() - os.path.getmtime(OUT) < max_age_s:
            with open(OUT, 'r', encoding='utf-8') as fh:
                return fh.read()
    except Exception:
        pass
    return None
# ---------------------------------------------------------------- end of the shared part


def _fresh(app, ui, tag):
    if 'folder' not in FOUND:
        FOUND['folder'], FOUND['how'] = addin_folder(app)
    folder = FOUND['folder']
    if folder not in sys.path:
        sys.path.insert(0, folder)
    for mod in ('router', 'templates', 'jobs', 'releasecheck', 'persist', 'bendfiles'):
        sys.modules.pop(mod, None)
    spec = importlib.util.spec_from_file_location('cadtools_live_persist_' + tag, os.path.join(folder, 'cadtools.py'))
    ct = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ct)
    ct._app, ct._ui = app, ui
    return ct


def stop(_context=None):
    """Script.stop(): this script registers no events and closes its design before run() returns; a design left open by
    an interrupted run is closed here (the main path, never from an event)."""
    d = _DOC[0] if _DOC else None
    _DOC[:] = [None]
    try:
        if d is not None and d.isValid and not os.environ.get('ET_KEEP_DOC'):
            d.close(False)
    except Exception:
        pass


def run(_context=None):
    _DONE[:] = [None]
    app = adsk.core.Application.get()
    ui = app.userInterface
    lines, doc = [], None
    ok = lambda c, m: lines.append(('PASS ' if c else 'FAIL ') + m)
    try:
        if os.environ.get('ET_LIVE_PHASE') == '2':
            ct = _fresh(app, ui, 'phase2')
            r = ct.act_saved_state({})
            names = sorted(k['name'] for k in r['keepouts'])
            ok(len(names) == 3 and [k['name'] for k in r['keepouts'] if k['hot']], 'after a restart: %s (hot: %s); %s' % (
                names, [k['name'] for k in r['keepouts'] if k['hot']], r['msg'][:160]))
        else:
            ct = _fresh(app, ui, 'phase1')
            doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
            _DOC[:] = [doc]
            des = adsk.fusion.Design.cast(app.activeProduct)
            intent = set_hybrid(des)
            ok(intent in ('hybrid', 'n/a'), 'the test design is Hybrid (it says: %s)' % intent)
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
            # a keep-out inside a sub-component placed 30 cm (300 mm, 11.81 in) along X: its own frame is not the design's
            mv = adsk.core.Matrix3D.create()
            mv.translation = V(30.0, 0.0, 0.0)
            hocc = root.occurrences.addNewComponent(mv)
            hocc.component.name = 'Scan holder'
            hc = hocc.component
            bf3 = hc.features.baseFeatures.add()
            bf3.startEdit()
            hc.bRepBodies.add(tbm.createBox(adsk.core.OrientedBoundingBox3D.create(P(0, 0, 0), V(1, 0, 0), V(0, 1, 0), 2, 2, 2)), bf3)
            bf3.finishEdit()
            hc.bRepBodies.item(0).name = 'Held scan'
            held = hocc.bRepBodies.item(0)              # the proxy: what a click in the model gives
            ok(abs(held.boundingBox.minPoint.x - 29.0) < 0.01,
               'the held box sits 300 mm (11.81 in) along X in the design (its box starts at %.2f cm)' % held.boundingBox.minPoint.x)
            ui.activeSelections.clear()
            ui.activeSelections.add(frame)
            ui.activeSelections.add(turbo)
            ui.activeSelections.add(held)
            ct.dispatch('setKeepouts', '{}')
            # read the record the way the add-in does (Design.findAttributes). Measured live (4.26.1 run): an attribute
            # written through the occurrence proxy is found by findAttributes but NOT by the native body's
            # attributes.itemByName, so reading it from the native body (as this check did) said None while the
            # restore worked. The add-in never reads a keep-out from a body's own attributes collection.
            hv = {}
            for a in des.findAttributes('ExhaustTuner', 'keepout'):
                try:
                    if a.parent is not None and a.parent.name == 'Held scan':
                        hv = json.loads(a.value)
                except Exception:
                    pass
            ok(hv.get('occ') == [hocc.fullPathName], 'the sub-component keep-out keeps its occurrence path: %s' % hv.get('occ'))
            na = hc.bRepBodies.item(0).attributes.itemByName('ExhaustTuner', 'keepout')
            lines.append('   (for the record: the native body\'s own attributes.itemByName gives %s for it)' % ('a value' if na else 'nothing'))
            ui.activeSelections.clear()
            ui.activeSelections.add(turbo)
            ct.dispatch('setHotKeepouts', '{}')
            found = des.findAttributes('ExhaustTuner', 'keepout')
            vals = {a.parent.name: json.loads(a.value) for a in found if a.parent}
            ok(sorted(vals) == ['Frame', 'Held scan', 'Turbo'] and vals['Turbo']['hot'] and not vals['Frame']['hot'] and vals['Frame'].get('rev'),
               'findAttributes finds the three keep-outs, Turbo hot, each with its revisionId: %s' % vals)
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
            ok(sorted(k['name'] for k in r['keepouts']) == sorted(['Frame', 'Turbo', ct2._bname(held)]) and
               [k['name'] for k in r['keepouts'] if k['hot']] == ['Turbo'], 'a fresh copy reads them back: %s' % r['msg'][:160])
            hb = [e for _t, _n, e in ct2._keepouts if 'Held scan' in _n]
            ctx = hb[0].assemblyContext if hb else None
            x0 = hb[0].boundingBox.minPoint.x if hb else None
            ok(hb and ctx is not None and ctx.fullPathName == hocc.fullPathName and x0 is not None and abs(x0 - 29.0) < 0.01,
               'after the restart the held box comes back in its occurrence (%s), still 300 mm (11.81 in) along X (box at %s cm)'
               % (ctx.fullPathName if ctx else None, ('%.2f' % x0) if x0 is not None else None))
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
        _DOC[:] = [None]
    txt, path = write_results(lines, ('Add-in loaded from %s (found through %s).' % (FOUND['folder'], FOUND['how']))
                              if FOUND.get('folder') else '')
    print(txt)
    print('Result file: ' + path)
    _DONE[0] = txt
    return txt
