"""LIVE CHECK (add-in 4.27.0). HOW TO RUN IT (no programming needed)
  1. Fusion needs every script in a folder of the same name: this file must sit in a folder called
     fusion_live_printsplit. The easy way: run  python3 fusion-addin/tests/layout_live_scripts.py  (or follow
     fusion-addin/FIRST_RUN.md, step 5).
  2. In Fusion: Utilities > Add-Ins > Scripts and Add-Ins, Scripts tab, pick fusion_live_printsplit, press Run. Save your
     work first: the script opens its own throw-away design (set to Hybrid) and closes it without saving.
  3. The lines are printed in the Text Commands window and written to et_live_printsplit.txt in your temp folder (on Windows
     type %TEMP% in the Explorer address bar); the path is printed too. Each line says PASS or FAIL; the last
     says ALL PASS or SOME FAIL, then FINISHED. It registers no events and everything happens while Run is
     pressed, so it is safe to run twice; a second Run in the same session shows the last result (Stop, then
     Run, to test again).

Live check of "Split the selected tube for printing" in Fusion (run it as a Fusion script, or through the Fusion MCP).
Makes a throw-away design: a 4 in x 4.5 mm-wall (101.6 x 0.177 in) tube made with the add-in's own Pipe helper along
300 mm (11.8 in) straight, a 90 degree bend on 127 mm (5 in) radius and 300 mm straight; selects its outside face and
runs cadtools.act_print_split for a 256 mm (10.1 in) bed. Checks, in Fusion's own numbers: the tube came out 4 in, the
split found its bore and outside, more than one piece, the pieces do not overlap, a "Print split" timeline group, every
piece fits the bed standing on its end (its STL's box, its lowest point on the bed), the bore is clear and nothing
sticks out past the outside along the whole tube, the wall is there just inside both, every chamfer was made, the
volume lost is the epoxy gaps plus the tip chamfers less the shoulder fills (within 10%), and the gluing check list has
a row per joint. Prints JSON (the failing ok_ keys say what broke), closes the design (set ET_KEEP_DOC=1 to keep it)."""
import importlib.util
import time
import json
import math
import os
import shutil
import struct
import tempfile
import sys
import traceback

import adsk
import adsk.core
import adsk.fusion

NAME = 'et_live_printsplit'
OUT = os.path.join(tempfile.gettempdir(), NAME + '.txt')
_DOC = [None]      # the test design while run() works
FOUND = {}
_DONE = []


# ---------------------------------------------------------------- shared by the live scripts (copied, not imported:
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


def out_lines(out, prefix=''):
    """The checks this script records (every 'ok_...' value, in every test), as PASS / FAIL lines, the test design's
    type first, any error as a FAIL; then the full record as detail lines."""
    lines = []
    if not prefix:
        it = out.get('intent')
        lines.append(('PASS ' if it in ('hybrid', 'n/a') else 'FAIL ') + 'the test design is Hybrid (it says: %s)' % it)

    def walk(d, path):
        n = 0
        for k, v in d.items():
            if str(k).startswith('info_'):
                continue                # a record kept for the reader, not a check (e.g. runners that are meant to be refused)
            if isinstance(v, dict):
                n += walk(v, path + [str(k)])
            elif isinstance(v, list) and v and all(isinstance(x, dict) for x in v):
                for j, x in enumerate(v):
                    n += walk(x, path + ['%s %s' % (k, x.get('name') or x.get('case') or j + 1)])
            elif str(k).startswith('ok_') and isinstance(v, bool):
                lines.append(('PASS ' if v else 'FAIL ') + '.'.join(path + [str(k)]))
                n += 1
            elif k == 'error' and v:
                lines.append('FAIL %s: %s' % ('.'.join(path) or 'error', str(v)[-600:]))
                n += 1
        if not n and isinstance(d.get('ok'), bool):
            lines.append(('PASS ' if d['ok'] else 'FAIL ') + ('.'.join(path) or 'the check') + ' ok')
            n += 1
        return n
    if not walk(out, []):
        lines.append('FAIL nothing was checked')
    lines.append('   the full record:')
    lines += ['      ' + l for l in json.dumps(out, indent=1, default=str).splitlines()]
    return lines


def stop(_context=None):
    """Script.stop(): this script registers no events and closes its design before run() returns; a design left open by
    an interrupted run is closed here (the main path, never from an event). The next Run tests again."""
    _close_doc()
    del _DONE[:]


def _close_doc():
    d = _DOC[0] if _DOC else None
    _DOC[:] = [None]
    try:
        if d is not None and d.isValid and not os.environ.get('ET_KEEP_DOC'):
            d.close(False)
    except Exception:
        pass


def run(_context=None):
    if _DONE:
        return _DONE[0]
    _DONE.append(None)
    app = adsk.core.Application.get()
    ui = app.userInterface
    out = {'tests': {}}
    r = {}
    doc = None
    tmp = tempfile.mkdtemp(prefix='et_live_printsplit_')      # the STLs go here, not into the owner's Documents
    try:
        FOUND['folder'], FOUND['how'] = addin_folder(app)
        folder = FOUND['folder']
        if folder not in sys.path:
            sys.path.insert(0, folder)
        for mod in ('router', 'templates', 'printsplit'):
            sys.modules.pop(mod, None)
        spec = importlib.util.spec_from_file_location('cadtools_live_printsplit', os.path.join(folder, 'cadtools.py'))
        ct = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(ct)
        ct._app, ct._ui = app, ui
        ct.PRINT_DIR = tmp
        doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
        _DOC[:] = [doc]
        out['intent'] = set_hybrid(adsk.fusion.Design.cast(app.activeProduct))
        des = adsk.fusion.Design.cast(app.activeProduct)
        root = des.rootComponent
        P = adsk.core.Point3D.create
        sk = root.sketches.add(root.xYConstructionPlane)
        sk.name = 'path'
        L1, R = 30.0, 12.7
        lines = sk.sketchCurves.sketchLines
        l1 = lines.addByTwoPoints(P(0, 0, 0), P(L1, 0, 0))
        # each curve starts on the last one's end SketchPoint, so the path is one connected chain (coincident
        # Point3Ds would make separate, unconnected sketch points)
        arc = sk.sketchCurves.sketchArcs.addByCenterStartSweep(P(L1, R, 0), l1.endSketchPoint, math.pi / 2)
        l2 = lines.addByTwoPoints(arc.endSketchPoint, P(L1 + R, R + L1, 0))
        path = adsk.fusion.Path.create(l1, adsk.fusion.ChainedCurveOptions.connectedChainedCurves)
        r['path_curves'] = path.count
        # the add-in's own Pipe helper: it checks Fusion took the section size as the diameter
        pf = ct._pipe(root, path, 10.16, 0.45)
        body = pf.bodies.item(0)
        body.name = 'TUBE'
        v0 = body.volume
        face = max((body.faces.item(i) for i in range(body.faces.count)
                    if body.faces.item(i).geometry.surfaceType == adsk.core.SurfaceTypes.CylinderSurfaceType),
                   key=lambda f: f.geometry.radius)
        r['od_mm_made'] = round(20.0 * face.geometry.radius, 2)
        ui.activeSelections.clear()
        ui.activeSelections.add(face)
        res = ct.act_print_split({'bed_x_mm': 256, 'bed_y_mm': 256, 'bed_z_mm': 256, 'lap_mm': 20, 'clearance_mm': 0.15, 'density': 1.23})
        r.update({'msg': res.get('msg'), 'ok_reported': bool(res.get('ok'))})
        sp = res.get('split') or {}
        # 4.19.0: every piece's STL meshed to 0.01 mm and measured round (roundcheck.py) by the add-in itself
        r['roundness'] = [(q.get('name'), (q.get('roundness') or {}).get('verdict'), (q.get('roundness') or {}).get('worst_sag_mm'),
                           ((q.get('roundness') or {}).get('largest') or {}).get('facets')) for q in sp.get('pieces') or []]
        r['ok_round'] = bool(res.get('roundness_ok'))
        # act_print_split names the pieces '<body name> PRINT <n>'; the cut tools are open (surface) bodies
        pieces = [root.bRepBodies.item(i) for i in range(root.bRepBodies.count)
                  if root.bRepBodies.item(i).isSolid and root.bRepBodies.item(i).name.startswith('TUBE PRINT ')]
        r['ok_od_made'] = abs(r['od_mm_made'] - 101.6) < 0.01
        r['ok_bore_od_found'] = abs(sp.get('bore_mm', 0) - 92.6) < 0.05 and abs(sp.get('od_mm', 0) - 101.6) < 0.05
        r['pieces'] = [(b.name, round(b.volume, 2)) for b in pieces]
        r['ok_split'] = len(pieces) >= 2
        tbm = adsk.fusion.TemporaryBRepManager.get()
        clash = 0.0
        for i in range(len(pieces)):
            for j in range(i + 1, len(pieces)):
                x = tbm.copy(pieces[i])
                if tbm.booleanOperation(x, tbm.copy(pieces[j]), adsk.fusion.BooleanTypes.IntersectionBooleanType):
                    clash += x.volume
        r['ok_no_overlap'] = clash < 1e-6
        r['ok_split_group'] = any(des.timeline.timelineGroups.item(i).name == 'Print split' for i in range(des.timeline.timelineGroups.count))
        # bore and outside: probe round the centreline every 10 mm, offset so no probe sits on a cut plane (a point on a
        # face is not 'inside' anything); the wall itself must be there just inside the bore and the outside
        r_in, r_out = sp.get('bore_mm', 92.6) / 20.0, sp.get('od_mm', 101.6) / 20.0     # diameter mm -> radius cm
        bad = {'bore': 0, 'out': 0, 'wall_in': 0, 'wall_out': 0}
        ev = []
        for c in (l1, arc, l2):
            g = c.worldGeometry
            ok_, t0, t1 = g.evaluator.getParameterExtents()
            for k in range(0, 30):
                f = t0 + (t1 - t0) * (k + 0.37) / 30.0
                ok_, p = g.evaluator.getPointAtParameter(f)
                ok_, d = g.evaluator.getFirstDerivative(f)
                ev.append((p, d))
        INSIDE = adsk.fusion.PointContainment.PointInsidePointContainment
        for p, d in ev:
            n = math.sqrt(d.x ** 2 + d.y ** 2 + d.z ** 2)
            t = (d.x / n, d.y / n, d.z / n)
            u = (-t[1], t[0], 0.0)
            for a in range(8):
                ca, sa = math.cos(a * math.pi / 4 + 0.2), math.sin(a * math.pi / 4 + 0.2)
                w = (ca * u[0], ca * u[1], sa)
                for rr, kind, want in ((r_in - 0.01, 'bore', False), (r_out + 0.01, 'out', False),
                                       (r_in + 0.05, 'wall_in', True), (r_out - 0.05, 'wall_out', True)):
                    q = P(p.x + rr * w[0], p.y + rr * w[1], p.z + rr * w[2])
                    hit = any(b.pointContainment(q) == INSIDE for b in pieces)
                    if hit != want:
                        bad[kind] += 1
        r['probe_misses'] = bad
        r['ok_bore_clear'] = bad['bore'] == 0
        r['ok_outside_flush'] = bad['out'] == 0
        r['ok_wall_continuous'] = bad['wall_in'] == 0 and bad['wall_out'] == 0
        # the only volume lost: the epoxy gap over each lap, and the tongue tip's chamfer less the shoulder's fill
        # (each a 45 degree ring of side c round its edge: pi c^2 (r + c/3) in cm3)
        lost = v0 - sum(b.volume for b in pieces)
        jr = ct.PS.joint_radii(10.0 * r_in, 10.0 * r_out, 0.15)
        a_, b_, sh, tip, Lc = jr['tongue_in'] / 10, jr['tongue_out'] / 10, jr['shoulder'] / 10, jr['tip'] / 10, 2.0
        per = math.pi * (b_ ** 2 - a_ ** 2) * Lc + math.pi * tip ** 2 * (b_ + tip / 3) - math.pi * sh ** 2 * (a_ + sh / 3)
        want = len(sp.get('cuts') or []) * per
        r['volume_lost_cm3'], r['volume_expected_cm3'] = round(lost, 3), round(want, 3)
        r['ok_volume'] = len(sp.get('cuts') or []) > 0 and abs(lost - want) < 0.1 * want + 0.05
        r['ok_no_notes'] = not sp.get('notes')          # every chamfer made, no warnings for a 4.5 mm wall
        r['ok_assembly'] = len((sp.get('assembly') or {}).get('joints') or []) == len(sp.get('cuts') or []) > 0
        files = [os.path.join(sp.get('folder', ''), b.name + '.stl') for b in pieces]
        r['ok_stls_in_temp'] = bool(sp.get('folder')) and os.path.abspath(sp['folder']).startswith(os.path.abspath(tmp))
        mins = []
        boxes = []
        for f in files:
            if not os.path.isfile(f):
                boxes.append(None)
                continue
            data = open(f, 'rb').read()
            n = struct.unpack('<I', data[80:84])[0]
            mn, mx = [1e9] * 3, [-1e9] * 3
            for t in range(n):
                vals = struct.unpack('<9f', data[84 + 50 * t + 12:84 + 50 * t + 48])
                for k in range(3):
                    for j in range(3):
                        mn[j] = min(mn[j], vals[3 * k + j]); mx[j] = max(mx[j], vals[3 * k + j])
            boxes.append([round(mx[j] - mn[j], 1) for j in range(3)])
            mins.append(round(mn[2], 3))
        r['stl_boxes_mm'] = boxes
        r['ok_stls'] = all(b is not None for b in boxes)
        r['ok_fit_bed'] = bool(boxes) and all(b and b[2] <= 253 and max(b[0], b[1]) <= 250 for b in boxes)
        r['ok_stl_on_bed'] = bool(mins) and all(abs(m) < 0.01 for m in mins)
        r['ok'] = all(v for k, v in r.items() if k.startswith('ok_'))
        out['ok'] = r['ok']
    except Exception:
        out['error'] = traceback.format_exc()
        out['ok'] = False
    finally:
        if doc is not None and not os.environ.get('ET_KEEP_DOC'):
            try:
                doc.close(False)
            except Exception:
                pass
        r['info_stl_folder_under_temp'] = os.path.commonpath([os.path.abspath(tmp), os.path.abspath(tempfile.gettempdir())]) == os.path.abspath(tempfile.gettempdir())
        if not os.environ.get('ET_KEEP_DOC'):
            shutil.rmtree(tmp, ignore_errors=True)
        r['info_stl_folder_removed'] = not os.path.exists(tmp)
    out['tests']['print_split'] = r
    _close_doc()
    txt, path = write_results(out_lines(out), ('Add-in loaded from %s (found through %s).' % (FOUND['folder'], FOUND['how']))
                              if FOUND.get('folder') else '')
    print(txt)
    print('Result file: ' + path)
    _DONE[0] = txt
    return txt


if __name__ == '__main__':
    run()
