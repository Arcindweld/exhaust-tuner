"""LIVE CHECK (add-in 4.27.0). HOW TO RUN IT (no programming needed)
  1. Fusion needs every script in a folder of the same name: this file must sit in a folder called
     fusion_live_chargeroute. The easy way: run  python3 fusion-addin/tests/layout_live_scripts.py  (or follow
     fusion-addin/FIRST_RUN.md, step 5).
  2. In Fusion: Utilities > Add-Ins > Scripts and Add-Ins, Scripts tab, pick fusion_live_chargeroute, press Run. Save your
     work first: the script opens its own throw-away design (set to Hybrid) and closes it without saving.
  3. The lines are printed in the Text Commands window and written to et_live_chargeroute.txt in your temp folder (on Windows
     type %TEMP% in the Explorer address bar); the path is printed too. Each line says PASS or FAIL; the last
     says ALL PASS or SOME FAIL, then FINISHED. It registers no events and everything happens while Run is
     pressed, so it is safe to run twice; a second Run in the same session shows the last result (Stop, then
     Run, to test again).

Live check of "Charge piping from your scan" in Fusion (run it as a Fusion script, or through the Fusion MCP), for the
first run on the owner's PC. NOT RUN in the development container (there is no Fusion there): every Fusion call below
is the same kind the add-in already makes for its other auto-routes, but this file itself has not been run yet.

Makes a throw-away design with a small obstacle scene in centimetres (Fusion's internal unit):
  - a wall at x 28..32 cm, closed except a 12 x 12 cm window centred 15 cm up (y -6..6, z 9..21), as
    tests/test_chargeroute.py 2.: the compressor-to-intercooler leg has to go through the window;
  - a box under the compressor outlet (x 0..20, y -10..10, z -20..-9) standing for the turbine housing, marked hot.
The wall is added as a mesh body when this Fusion takes MeshBodies.addByTriangleMeshData (info_scan_as says which),
else as solid boxes. Markers: sketch lines at (0,0,0) -> +x (compressor outlet), (60,0,0) -> +x (intercooler inlet),
(60,40,0) -> -x (intercooler outlet), (5,40,10) -> -x (throttle body). Then, through cadtools.dispatch as the panel
does: setKeepouts, setHotKeepouts, chargeRoute (2.5 in OD aluminium, 0.065 in wall, the stocked radii given here),
chargeRouteBuild with each leg's lowest-loss route. Checks: both legs fit, routes ranked by loss, two bodies built,
each tube body's smallest distance to each solid keep-out (Fusion's measureMinimumDistance) at least the clearance
(12.7 mm, 50.8 mm from the hot box) less 0.1 mm, and each pipe's volume close to the outside cylinder less the inside
for its centreline length.
Prints JSON (the failing ok_ keys say what broke), closes the design (set ET_KEEP_DOC=1 to keep it)."""
import importlib.util
import time
import tempfile
import json
import math
import os
import sys
import traceback

import adsk
import adsk.core
import adsk.fusion

NAME = 'et_live_chargeroute'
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


def _box(lo, hi):
    x0, y0, z0 = lo
    x1, y1, z1 = hi
    P = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    F = [(0, 2, 1), (0, 3, 2), (4, 5, 6), (4, 6, 7), (0, 1, 5), (0, 5, 4), (3, 6, 2), (3, 7, 6), (0, 4, 7), (0, 7, 3),
         (1, 2, 6), (1, 6, 5)]
    return [c for p in P for c in p], [i for f in F for i in f]


WALL = [((28, -25, -20), (32, 25, 9)), ((28, -25, 21), (32, 25, 40)), ((28, -25, 9), (32, -6, 21)), ((28, 6, 9), (32, 25, 21))]
HOT = ((0, -10, -20), (20, 10, -9))


def run(_context=None):
    if _DONE:
        return _DONE[0]
    _DONE.append(None)
    app = adsk.core.Application.get()
    ui = app.userInterface
    out = {'tests': {}}
    r = {}
    doc = None
    try:
        FOUND['folder'], FOUND['how'] = addin_folder(app)
        folder = FOUND['folder']
        if folder not in sys.path:
            sys.path.insert(0, folder)
        for mod in ('router', 'templates', 'chargeroute'):
            sys.modules.pop(mod, None)
        spec = importlib.util.spec_from_file_location('cadtools_live_chargeroute', os.path.join(folder, 'cadtools.py'))
        ct = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(ct)
        ct._app, ct._ui = app, ui
        doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
        _DOC[:] = [doc]
        out['intent'] = set_hybrid(adsk.fusion.Design.cast(app.activeProduct))
        des = adsk.fusion.Design.cast(app.activeProduct)
        root = des.rootComponent
        P = adsk.core.Point3D.create
        tbm = adsk.fusion.TemporaryBRepManager.get()

        def solid(lo, hi, name):
            c = P((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2)
            obb = adsk.core.OrientedBoundingBox3D.create(c, adsk.core.Vector3D.create(1, 0, 0), adsk.core.Vector3D.create(0, 1, 0),
                                                         hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])
            return ct._add_bodies(root, [(tbm.createBox(obb), name)])[0]

        # ---- the scan: a mesh body if this Fusion makes one from triangles, else solids
        keep, solids = [], []
        try:
            coords, idx = [], []
            for lo, hi in WALL:
                c, i = _box(lo, hi)
                base = len(coords) // 3
                coords += c
                idx += [base + k for k in i]
            mb = root.meshBodies.addByTriangleMeshData(coords, idx, [], [])
            mb = mb if hasattr(mb, 'displayMesh') else mb.item(0)
            mb.name = 'Scan (wall with a window)'
            keep.append(mb)
            r['info_scan_as'] = 'mesh body'
        except Exception as e:
            r['info_scan_as'] = 'solids (mesh body refused: %s)' % e
            for k, (lo, hi) in enumerate(WALL):
                b = solid(lo, hi, 'Wall %d' % (k + 1))
                keep.append(b)
                solids.append((b, 1.27))
        hot = solid(HOT[0], HOT[1], 'Turbine box')
        keep.append(hot)
        solids.append((hot, 5.08))
        # ---- markers
        sk = root.sketches.add(root.xYConstructionPlane)
        sk.name = 'Charge pipe markers'
        L = sk.sketchCurves.sketchLines
        mk = [L.addByTwoPoints(sk.modelToSketchSpace(P(*a)), sk.modelToSketchSpace(P(*b))) for a, b in
              (((0, 0, 0), (2, 0, 0)), ((60, 0, 0), (62, 0, 0)), ((60, 40, 0), (58, 40, 0)), ((5, 40, 10), (3, 40, 10)))]
        r['info_marker_starts'] = [[round(v, 3) for v in ct._t(m.startSketchPoint.worldGeometry)] for m in mk]

        def select(ents):
            ui.activeSelections.clear()
            for e in ents:
                ui.activeSelections.add(e)
        select(keep)
        res = ct.dispatch('setKeepouts', '{}')
        r['ok_keepouts'] = bool(res.get('ok'))
        select([hot])
        res = ct.dispatch('setHotKeepouts', '{}')
        r['ok_hot'] = bool(res.get('ok')) and res.get('hot') == ['Turbine box']
        stock = [{'clr_mm': 63.5, 'angles': [90]}, {'clr_mm': 95.25, 'angles': [45, 90]}, {'clr_mm': 101.6, 'angles': [90]}]
        flow = {'m_kg_s': 0.25, 'T_C': 120.0, 'p_Pa': 202650.0, 'rho_amb': 1.184}
        data = {'legs': [{'kind': 'hot', 'name': 'Compressor outlet to intercooler inlet', 'id_mm': 60.198, 'wall_mm': 1.651, 'gap_mm': 12.7, 'stock': stock, 'flow': flow},
                         {'kind': 'cold', 'name': 'Intercooler outlet to throttle body', 'id_mm': 60.198, 'wall_mm': 1.651, 'gap_mm': 12.7, 'stock': stock,
                          'flow': dict(flow, T_C=45.0)}],
                'hot_gap_mm': 50.8, 'coupler_mm': 76.2, 'joints': 'weld', 'min_straight_mm': 0, 'time_s': 30, 'max_radii': 3}
        select(mk[:3])
        res = ct.dispatch('chargeRoute', json.dumps(data))
        r['missing_marker_msg'] = res.get('msg')
        r['ok_missing_marker'] = (not res.get('ok')) and 'Missing: the end marker of Intercooler outlet to throttle body' in (res.get('msg') or '')
        select(mk)
        rec = ct.dispatch('chargeRoute', json.dumps(data))
        r['route_msg'] = rec.get('msg')
        legs = (rec.get('plan') or {}).get('legs') or []
        r['ok_route'] = bool(rec.get('ok')) and len(legs) == 2 and all(x['ok'] for x in legs)
        r['candidates'] = [[(c['label'], round(c.get('dp_Pa', 0)), round(c.get('length_mm', 0), 1), c.get('min_gap_mm')) for c in x['candidates']] for x in legs]
        r['ok_ranked'] = all([c['dp_Pa'] for c in x['candidates'] if c['ok']] == sorted(c['dp_Pa'] for c in x['candidates'] if c['ok']) for x in legs)
        n0 = sum(1 for _ in root.allOccurrences)
        bres = ct.dispatch('chargeRouteBuild', json.dumps({'choice': [x['candidates'][x['best']]['id'] if x['best'] is not None else None for x in legs]}))
        r['build_msg'] = bres.get('msg')
        r['ok_build'] = bool(bres.get('ok'))
        tubes = []
        for occ in root.allOccurrences:
            for i in range(occ.bRepBodies.count):
                b = occ.bRepBodies.item(i)
                if b.name in ('Compressor outlet to intercooler inlet', 'Intercooler outlet to throttle body'):
                    tubes.append(b)
        r['info_new_occurrences'] = sum(1 for _ in root.allOccurrences) - n0
        r['ok_two_tubes'] = len(tubes) == 2
        gaps = []
        for t in tubes:
            for b, need in solids:
                d = app.measureManager.measureMinimumDistance(t, b).value
                gaps.append((t.name, b.name, round(d * 10, 2), need * 10))
        r['gaps_mm'] = gaps
        r['ok_gaps'] = bool(gaps) and all(d >= need - 0.1 for _t, _b, d, need in gaps)
        vols = []
        items = {q['name']: q for q in (bres.get('items') or [])}
        for t in tubes:
            if t.name not in items:
                continue
            od, idd, Lc = (60.198 + 2 * 1.651) / 10.0, 60.198 / 10.0, items[t.name]['length']
            want = math.pi / 4 * (od * od - idd * idd) * Lc
            vols.append((t.name, round(t.volume, 2), round(want, 2)))
        r['volumes_cm3'] = vols
        r['ok_volumes'] = bool(vols) and all(abs(v - w) / w < 0.01 for _n, v, w in vols)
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
    out['tests']['charge_route'] = r
    _close_doc()
    txt, path = write_results(out_lines(out), ('Add-in loaded from %s (found through %s).' % (FOUND['folder'], FOUND['how']))
                              if FOUND.get('folder') else '')
    print(txt)
    print('Result file: ' + path)
    _DONE[0] = txt
    return txt


if __name__ == '__main__':
    run()
