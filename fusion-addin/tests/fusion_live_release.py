"""LIVE CHECK: the print-file release check (releasecheck.py, cadtools export and print split; add-in 4.27.0).

HOW TO RUN IT (no programming needed)
  1. Fusion needs every script in a folder of the same name: this file must sit in a folder called
     fusion_live_release. The easy way: run  python3 fusion-addin/tests/layout_live_scripts.py  (or follow
     fusion-addin/FIRST_RUN.md, step 5).
  2. In Fusion: Utilities > Add-Ins > Scripts and Add-Ins, Scripts tab, pick fusion_live_release, press Run. Save your
     work first: the script opens its own throw-away design (set to Hybrid) and closes it without saving.
  3. It takes a minute or two. The lines are printed in the Text Commands window and written to et_live_release.txt
     in your temp folder (on Windows type %TEMP% in the Explorer address bar); the path is printed too. Each line says
     PASS or FAIL; the last says ALL PASS or SOME FAIL. It can be run again at any time, and twice in a row: it uses no
     events, everything happens while Run is pressed, and its design is closed before it returns (Stop has nothing
     left to clean up).

What it builds, each piece ONE body made with TemporaryBRepManager booleans (a 100 mm (3.94 in) tube, 2 in (50.8 mm)
OD, 2 mm (0.079 in) wall, along X, with a sketch line on its axis selected with it so the checks slice square to it),
and exports through the add-in's own exportPrint action (cadtools.dispatch, the panel's path):
  good          a sound tube: must PASS and be written as STL and 3MF, with a seam picture per circular seam edge;
  groove mid    a 0.2 mm (0.008 in) wide groove round the outside, 1.5 mm (0.059 in) deep, at mid-length: REFUSED;
  groove 30     the same at 30 % along: REFUSED;
  shallow mid   0.2 mm wide, 0.05 mm (0.002 in) deep, at mid-length: REFUSED;
  narrow 72     0.1 mm (0.004 in) wide, 0.05 mm deep, at 72 % along: REFUSED;
  bore groove   a groove in the bore at mid-length, 0.2 mm wide, 1.0 mm (0.039 in) deep: REFUSED;
  step mid      a 0.05 mm step outside at mid-length: REFUSED;
  every REFUSED piece leaves no file. (Until 4.27.0 this script had a "0.2 mm gap" case made by joining two tubes that
  do not touch; live Fusion leaves those as two bodies, so the piece exported was a sound short tube and nothing was
  tested. The two-body case is now the unjoined-neighbour check below.)
  two bodies    two tubes on one axis 0.2 mm apart, the first exported: REFUSED by the unjoined-neighbour check, which
                names the other body and the gap; the same two 5 mm (0.20 in) apart: PASSED;
  split         the print split of a 4 in tube with a bend on a 256 mm bed: every piece must pass and be written, and
                the report must show each cut's tongue join walked on the exact B-rep and on the mesh with its
                declared bore step.
It also reports what Fusion's planeIntersection returned for one slice (edge count, curve types), so the slicing
itself is seen to work."""
import importlib.util
import math
import os
import re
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

def stop(_context=None):
    """Script.stop(): this script registers no events and keeps nothing open after run() returns; a design left open by
    a run that was interrupted is closed here (main path, never from an event)."""
    _close_doc()


def _close_doc():
    d = _DOC[0] if _DOC else None
    _DOC[:] = [None]
    try:
        if d is not None and d.isValid and not os.environ.get('ET_KEEP_DOC'):
            d.close(False)
    except Exception:
        pass


def run(_context=None):
    _DONE[:] = [None]
    _close_doc()                        # a design left by an interrupted earlier run (safe to run twice)
    app = adsk.core.Application.get()
    ui = app.userInterface
    lines = []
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
        _DOC[:] = [doc]
        des = adsk.fusion.Design.cast(app.activeProduct)
        intent = set_hybrid(des)
        ok(intent in ('hybrid', 'n/a'), 'the test design is Hybrid (it says: %s)' % intent)
        root = des.rootComponent
        P = adsk.core.Point3D.create
        tbm = adsk.fusion.TemporaryBRepManager.get()
        RO, RI = 2.54, 2.34                   # cm: 2 in (50.8 mm) OD, 2 mm (0.079 in) wall

        def cyl(x0, x1, r, y):
            return tbm.createCylinderOrCone(P(x0, y, 0), r, P(x1, y, 0), r)

        def add_body(tb, name):
            """One temporary body into the design through a base feature (live: this clears the selection)."""
            bf = root.features.baseFeatures.add()
            bf.startEdit()
            root.bRepBodies.add(tb, bf)
            bf.finishEdit()
            b = root.bRepBodies.item(root.bRepBodies.count - 1)
            b.name = name
            return b

        def tube(name, y, x0=0.0, x1=10.0, outer=None, bore=None):
            """A tube from x0 to x1 cm on the line y: outer(tb) / bore(tb) change the solid before / the bore before it
            is taken away. Every boolean is TemporaryBRepManager's, so the result is ONE body."""
            t = cyl(x0, x1, RO, y)
            if outer:
                outer(t, y)
            b = cyl(x0 - 0.1, x1 + 0.1, RI, y)
            if bore:
                bore(b, y)
            tbm.booleanOperation(t, b, adsk.fusion.BooleanTypes.DifferenceBooleanType)
            return add_body(t, name)

        def groove_out(xc, w_mm, d_mm):
            def f(t, y):
                ring = cyl(xc - w_mm / 20.0, xc + w_mm / 20.0, RO + 0.1, y)
                tbm.booleanOperation(ring, cyl(xc - w_mm / 10.0, xc + w_mm / 10.0, RO - d_mm / 10.0, y), adsk.fusion.BooleanTypes.DifferenceBooleanType)
                tbm.booleanOperation(t, ring, adsk.fusion.BooleanTypes.DifferenceBooleanType)
            return f

        def groove_bore(xc, w_mm, d_mm):
            def f(b, y):        # the bore cutter grows by the groove: more is taken out of the wall there
                tbm.booleanOperation(b, cyl(xc - w_mm / 20.0, xc + w_mm / 20.0, RI + d_mm / 10.0, y), adsk.fusion.BooleanTypes.UnionBooleanType)
            return f

        def step_out(xs, d_mm):
            def f(t, y):
                ring = cyl(xs, 10.1, RO + 0.1, y)
                tbm.booleanOperation(ring, cyl(xs - 0.1, 10.2, RO - d_mm / 10.0, y), adsk.fusion.BooleanTypes.DifferenceBooleanType)
                tbm.booleanOperation(t, ring, adsk.fusion.BooleanTypes.DifferenceBooleanType)
            return f

        def centre_line(y, x0=0.0, x1=10.0):
            sk = root.sketches.add(root.xYConstructionPlane)
            sk.name = 'centreline %g' % y
            return sk.sketchCurves.sketchLines.addByTwoPoints(P(x0, y, 0), P(x1, y, 0))

        def outside_face(b):
            return max((b.faces.item(i) for i in range(b.faces.count)
                        if b.faces.item(i).geometry.surfaceType == adsk.core.SurfaceTypes.CylinderSurfaceType),
                       key=lambda f: f.geometry.radius)

        def export(body, line, name, **extra):
            """The panel's path: select the tube's outside face and its centreline, then the exportPrint action through
            dispatch (it takes the selection first, before anything changes the design)."""
            ui.activeSelections.clear()
            ui.activeSelections.add(outside_face(body))
            ui.activeSelections.add(line)
            data = dict({'format': 'both', 'name': name}, **extra)
            return ct.dispatch('exportPrint', __import__('json').dumps(data))

        def files_of(name):
            return [f for f in (os.path.join(tmp, doc.name, name + '.stl'), os.path.join(tmp, doc.name, name + '.3mf')) if os.path.isfile(f)]

        def head(rep, what):
            return next((l.strip() for l in rep.splitlines() if l.strip().startswith(what)), '')

        # the slicer itself
        good = tube('GOOD', 0.0)
        line0 = centre_line(0.0)
        try:
            w = tbm.planeIntersection(good, adsk.core.Plane.create(P(5.0, 0, 0), adsk.core.Vector3D.create(1, 0, 0)))
        except Exception as ex:
            w = None
            lines.append('   planeIntersection raised: %s' % ex)
        kinds = sorted(set(w.edges.item(i).geometry.curveType for i in range(w.edges.count))) if w else []
        ok(w is not None and w.edges.count >= 2, 'planeIntersection across the tube: a wire body with %d edges, curve types %s' % (w.edges.count if w else 0, kinds))
        ok(good.lumps.count == 1, 'the test tube is one body with one lump (TemporaryBRepManager booleans)')
        res = export(good, line0, 'GOOD')
        rep = (res.get('release') or {}).get('report', '')
        files = (res.get('release') or {}).get('files') or []
        pngs = [f for f in os.listdir(os.path.join(tmp, doc.name)) if f.endswith('.png')] if os.path.isdir(os.path.join(tmp, doc.name)) else []
        ok(res.get('ok') and len(files) == 2 and all(os.path.isfile(f) for f in files), 'good tube: PASSED, STL and 3MF written: %s' % res.get('msg', '')[:200])
        ok(head(rep, '2 Sections along the tube').startswith('2 Sections along the tube:') and 'FAILED' not in head(rep, '2 Sections'),
           'good tube: %s' % head(rep, '2 Sections along the tube')[:200])
        ok(pngs, 'seam pictures saved: %s' % pngs[:4])
        lines.append('   report:\n      ' + rep.replace('\n', '\n      '))

        # the defects the coordinator proved live after the 4.26.1 fix, each ONE body
        cases = [('GROOVE MID', 'a 0.2 mm (0.008 in) wide groove round the outside, 1.5 mm (0.059 in) deep, at mid-length', groove_out(5.0, 0.2, 1.5), None),
                 ('GROOVE 30', 'the same groove at 30 %% along', groove_out(3.0, 0.2, 1.5), None),
                 ('SHALLOW MID', '0.2 mm wide, 0.05 mm (0.002 in) deep, at mid-length', groove_out(5.0, 0.2, 0.05), None),
                 ('NARROW 72', '0.1 mm (0.004 in) wide, 0.05 mm deep, at 72 %% along', groove_out(7.2, 0.1, 0.05), None),
                 ('BORE GROOVE', 'a groove in the bore at mid-length, 0.2 mm wide, 1.0 mm (0.039 in) deep', None, groove_bore(5.0, 0.2, 1.0)),
                 ('STEP MID', 'a 0.05 mm (0.002 in) step outside at mid-length', step_out(5.0, 0.05), None)]
        for k, (name, what, outer, bore) in enumerate(cases, 1):
            y = 10.0 * k
            b = tube(name, y, outer=outer, bore=bore)
            res = export(b, centre_line(y), name)
            rep = (res.get('release') or {}).get('report', '')
            why = [l.strip() for l in rep.splitlines() if 'FAILED' in l or 'NOT CHECKED' in l]
            ok(b.lumps.count == 1 and not res.get('ok') and not files_of(name),
               '%s (%s): REFUSED, no file: %s' % (name, what, ' | '.join(x[:160] for x in why) or res.get('msg', '')[:200]))

        # two parts of one tube that were not joined (live: a Join of bodies that do not touch leaves two bodies)
        y = 80.0
        ga = tube('GAP A', y, 0.0, 4.99)
        tube('GAP B', y, 5.01, 10.0)
        res = export(ga, centre_line(y, 0.0, 4.99), 'GAP A')
        nb = head((res.get('release') or {}).get('report', ''), '2 Unjoined neighbours')
        ok(not res.get('ok') and 'GAP B' in nb and '0.20 mm' in nb and not files_of('GAP A'),
           'two bodies on one axis 0.2 mm (0.008 in) apart: REFUSED, no file: %s' % nb[:240])
        y = 90.0
        fa = tube('APART A', y, 0.0, 4.75)
        tube('APART B', y, 5.25, 10.0)
        res = export(fa, centre_line(y, 0.0, 4.75), 'APART A')
        nb = head((res.get('release') or {}).get('report', ''), '2 Unjoined neighbours')
        ok(res.get('ok') and files_of('APART A') and 'no other body' in nb,
           'two bodies on one axis 5 mm (0.20 in) apart: PASSED, written: %s' % (nb or res.get('msg', ''))[:200])

        # the print split's pieces must all pass, and each tongue join must be walked with its declared bore step
        sk = root.sketches.add(root.xYConstructionPlane)
        L1, R = 30.0, 12.7
        l1 = sk.sketchCurves.sketchLines.addByTwoPoints(P(0, 140, 0), P(L1, 140, 0))
        arc = sk.sketchCurves.sketchArcs.addByCenterStartSweep(P(L1, 140 + R, 0), l1.endSketchPoint, math.pi / 2)
        sk.sketchCurves.sketchLines.addByTwoPoints(arc.endSketchPoint, P(L1 + R, 140 + R + L1, 0))
        path = adsk.fusion.Path.create(l1, adsk.fusion.ChainedCurveOptions.connectedChainedCurves)
        body = ct._pipe(root, path, 10.16, 0.45).bodies.item(0)
        body.name = 'SPLIT'
        ui.activeSelections.clear()
        ui.activeSelections.add(outside_face(body))
        res = ct.dispatch('printSplit', __import__('json').dumps({'bed_x_mm': 256, 'bed_y_mm': 256, 'bed_z_mm': 256, 'lap_mm': 20,
                                                                  'clearance_mm': 0.15, 'density': 1.23}))
        rel = res.get('release') or {}
        pieces = (res.get('split') or {}).get('pieces') or []
        cuts = (res.get('split') or {}).get('cuts') or []
        ok(rel.get('ok') and pieces and all(p.get('written') for p in pieces), 'print split: every piece passed and was written (%d pieces; refused %s)' % (
            len(pieces), rel.get('refused')))
        # what a passing report says for a tongue joint (4.27.0): "walked: the tongue join at cut N (exact B-rep and
        # mesh; the bore steps A to B as declared)" on the piece that grows the tongue. Before 4.27.0 a passing report
        # only counted its walks ("1 joint walk on the exact B-rep and 1 on the mesh"), so this line could not pass.
        report = rel.get('report', '')
        walked = [n for n in range(1, len(cuts) + 1)
                  if re.search(r'the tongue join at cut %d \(exact B-rep and mesh; the bore steps [^)]* as declared\)' % n, report)]
        ok(cuts and walked == list(range(1, len(cuts) + 1)),
           'each cut\'s tongue join was walked on the exact B-rep and on the mesh with its declared bore step (cuts %d, walked %s)' % (
               len(cuts), walked))
        lines.append('   split report:\n      ' + report.replace('\n', '\n      '))
    except Exception:
        lines.append('FAIL error: ' + traceback.format_exc())
    finally:
        _close_doc()
        shutil.rmtree(tmp, ignore_errors=True)
    txt, path = write_results(lines, ('Add-in loaded from %s (found through %s).' % (FOUND['folder'], FOUND['how']))
                              if FOUND.get('folder') else '')
    print(txt)
    print('Result file: ' + path)
    _DONE[0] = txt
    return txt
