"""LIVE CHECK: the print-file release check (releasecheck.py, cadtools export and print split; add-in 4.26.0).

HOW TO RUN IT (no programming needed)
  1. Fusion needs every script in a folder of the same name: this file must sit in a folder called
     fusion_live_release. The easy way: run  python3 fusion-addin/tests/layout_live_scripts.py  (or follow
     fusion-addin/FIRST_RUN.md, step 5).
  2. In Fusion: Utilities > Add-Ins > Scripts and Add-Ins, Scripts tab, pick fusion_live_release, press Run. Save your
     work first: the script opens its own throw-away design (set to Hybrid) and closes it without saving.
  3. It takes up to a minute. The lines are printed in the Text Commands window and written to et_live_release.txt in
     your temp folder (on Windows type %TEMP% in the Explorer address bar); the path is printed too. Each line says
     PASS or FAIL; the last says ALL PASS or SOME FAIL. It can be run again at any time.

What it builds, with the add-in's own Pipe helper, along one 100 mm (3.94 in) centreline (a sketch line selected
with each body, so the roundness check slices square to it), 2 in (50.8 mm) OD, 2 mm wall:
  good   one Pipe tube: must PASS and be written as STL and 3MF, with a seam picture per circular seam edge;
  gap    two tubes 0 to 49.9 mm and 50.1 to 100 mm, joined with Combine (the ~0.2 mm axial gap the original parts
         leave): must be REFUSED, by the B-rep facts (two lumps) and the exact slice walk, and no file left;
  step   two tubes, the second 0.1 mm (0.004 in) smaller in OD (a 0.05 mm step in radius), joined: must be REFUSED by
         the walk (a radius jump across the joint);
  split  the print split of a 4 in tube with a bend on a 256 mm bed: every piece must pass the check and be written.
It also reports what Fusion's planeIntersection returned for one slice (edge count, curve types), so the slicing
itself is seen to work."""
import importlib.util
import math
import os
import shutil
import sys
import tempfile
import time
import traceback

import adsk
import adsk.core
import adsk.fusion

NAME = 'et_live_release'
OUT = os.path.join(tempfile.gettempdir(), NAME + '.txt')
_DONE = []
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


def run(_context=None):
    _DONE[:] = [None]
    app = adsk.core.Application.get()
    ui = app.userInterface
    lines, doc = [], None
    ok = lambda c, m: lines.append(('PASS ' if c else 'FAIL ') + m)
    tmp = tempfile.mkdtemp(prefix='et_live_release_')
    try:
        folder, how = addin_folder(app)
        FOUND['folder'], FOUND['how'] = folder, how
        if folder not in sys.path:
            sys.path.insert(0, folder)
        for mod in ('router', 'templates', 'printsplit', 'jobs', 'releasecheck', 'persist', 'bendfiles', 'roundcheck'):
            sys.modules.pop(mod, None)
        spec = importlib.util.spec_from_file_location('cadtools_live_release', os.path.join(folder, 'cadtools.py'))
        ct = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(ct)
        ct._app, ct._ui = app, ui
        ct.PRINT_DIR = tmp
        doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
        des = adsk.fusion.Design.cast(app.activeProduct)
        intent = set_hybrid(des)
        ok(intent in ('hybrid', 'n/a'), 'the test design is Hybrid (it says: %s)' % intent)
        root = des.rootComponent
        P = adsk.core.Point3D.create
        OD, W = 5.08, 0.2

        def tube_on(z0, z1, od, name, y=0.0):
            sk = root.sketches.add(root.xYConstructionPlane)
            ln = sk.sketchCurves.sketchLines.addByTwoPoints(P(z0, y, 0), P(z1, y, 0))
            path = adsk.fusion.Path.create(ln, adsk.fusion.ChainedCurveOptions.noChainedCurves)
            b = ct._pipe(root, path, od, W).bodies.item(0)
            b.name = name
            return b

        def centre_line(y):
            sk = root.sketches.add(root.xYConstructionPlane)
            sk.name = 'centreline %g' % y
            return sk.sketchCurves.sketchLines.addByTwoPoints(P(0, y, 0), P(10, y, 0))

        def joined(a, b):
            tools = adsk.core.ObjectCollection.create()
            tools.add(b)
            ci = root.features.combineFeatures.createInput(a, tools)
            ci.operation = adsk.fusion.FeatureOperations.JoinFeatureOperation
            root.features.combineFeatures.add(ci)
            return a

        def outside_face(b):
            return max((b.faces.item(i) for i in range(b.faces.count)
                        if b.faces.item(i).geometry.surfaceType == adsk.core.SurfaceTypes.CylinderSurfaceType),
                       key=lambda f: f.geometry.radius)

        def export(body, line, name):
            ui.activeSelections.clear()
            ui.activeSelections.add(outside_face(body))
            ui.activeSelections.add(line)
            return ct.act_export_print({'format': 'both', 'name': name})

        # the slicer itself
        good = tube_on(0.0, 10.0, OD, 'GOOD')
        w = adsk.fusion.TemporaryBRepManager.get().planeIntersection(good, adsk.core.Plane.create(P(5.0, 0, 0), adsk.core.Vector3D.create(1, 0, 0)))
        kinds = sorted(set(w.edges.item(i).geometry.curveType for i in range(w.edges.count))) if w else []
        ok(w is not None and w.edges.count >= 2, 'planeIntersection across the tube: a wire body with %d edges, curve types %s' % (w.edges.count if w else 0, kinds))
        res = export(good, centre_line(0.0), 'GOOD')
        rep = (res.get('release') or {}).get('report', '')
        files = (res.get('release') or {}).get('files') or []
        pngs = [f for f in os.listdir(os.path.join(tmp, doc.name)) if f.endswith('.png')] if os.path.isdir(os.path.join(tmp, doc.name)) else []
        ok(res.get('ok') and len(files) == 2 and all(os.path.isfile(f) for f in files), 'good tube: PASSED, STL and 3MF written: %s' % res.get('msg', '')[:200])
        ok(pngs, 'seam pictures saved: %s' % pngs[:4])
        lines.append('   report:\n      ' + rep.replace('\n', '\n      '))

        a = tube_on(0.0, 4.99, OD, 'GAP', 10.0)
        b = tube_on(5.01, 10.0, OD, 'GAP B', 10.0)
        g = joined(a, b)
        res = export(g, centre_line(10.0), 'GAP')
        rep = (res.get('release') or {}).get('report', '')
        ok(not res.get('ok') and 'separate pieces' in rep and 'gap between the parts' in rep and
           not os.path.isfile(os.path.join(tmp, doc.name, 'GAP.stl')),
           'the 0.2 mm gap: REFUSED (lumps and the slice walk), no file: %s' % res.get('msg', '')[:240])

        a = tube_on(0.0, 5.0, OD, 'STEP', 20.0)
        b = tube_on(5.0, 10.0, OD - 0.01, 'STEP B', 20.0)
        s = joined(a, b)
        res = export(s, centre_line(20.0), 'STEP')
        rep = (res.get('release') or {}).get('report', '')
        ok(not res.get('ok') and ('jumps' in rep or 'steps' in rep) and not os.path.isfile(os.path.join(tmp, doc.name, 'STEP.stl')),
           'the 0.05 mm step: REFUSED by the walk, no file: %s' % res.get('msg', '')[:240])

        # the print split's pieces must all pass
        sk = root.sketches.add(root.xYConstructionPlane)
        L1, R = 30.0, 12.7
        l1 = sk.sketchCurves.sketchLines.addByTwoPoints(P(0, 40, 0), P(L1, 40, 0))
        arc = sk.sketchCurves.sketchArcs.addByCenterStartSweep(P(L1, 40 + R, 0), l1.endSketchPoint, math.pi / 2)
        sk.sketchCurves.sketchLines.addByTwoPoints(arc.endSketchPoint, P(L1 + R, 40 + R + L1, 0))
        path = adsk.fusion.Path.create(l1, adsk.fusion.ChainedCurveOptions.connectedChainedCurves)
        body = ct._pipe(root, path, 10.16, 0.45).bodies.item(0)
        body.name = 'SPLIT'
        ui.activeSelections.clear()
        ui.activeSelections.add(outside_face(body))
        res = ct.act_print_split({'bed_x_mm': 256, 'bed_y_mm': 256, 'bed_z_mm': 256, 'lap_mm': 20, 'clearance_mm': 0.15, 'density': 1.23})
        rel = res.get('release') or {}
        pieces = (res.get('split') or {}).get('pieces') or []
        ok(rel.get('ok') and pieces and all(p.get('written') for p in pieces), 'print split: every piece passed and was written (%d pieces; refused %s)' % (
            len(pieces), rel.get('refused')))
        ok('tongue join' in rel.get('report', ''), 'the tongue joins were walked (declared bore steps)')
        lines.append('   split report:\n      ' + rel.get('report', '').replace('\n', '\n      '))
    except Exception:
        lines.append('FAIL error: ' + traceback.format_exc())
    finally:
        if doc is not None and not os.environ.get('ET_KEEP_DOC'):
            try:
                doc.close(False)
            except Exception:
                pass
        shutil.rmtree(tmp, ignore_errors=True)
    txt, path = write_results(lines, ('Add-in loaded from %s (found through %s).' % (FOUND['folder'], FOUND['how']))
                              if FOUND.get('folder') else '')
    print(txt)
    print('Result file: ' + path)
    _DONE[0] = txt
    return txt
