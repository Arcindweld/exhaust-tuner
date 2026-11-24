"""LIVE CHECK (add-in 4.27.0). HOW TO RUN IT (no programming needed)
  1. Fusion needs every script in a folder of the same name: this file must sit in a folder called
     fusion_live_mounts. The easy way: run  python3 fusion-addin/tests/layout_live_scripts.py  (or follow
     fusion-addin/FIRST_RUN.md, step 5).
  2. In Fusion: Utilities > Add-Ins > Scripts and Add-Ins, Scripts tab, pick fusion_live_mounts, press Run. Save your
     work first: the script opens its own throw-away design (set to Hybrid) and closes it without saving.
  3. The lines are printed in the Text Commands window and written to et_live_mounts.txt in your temp folder (on Windows
     type %TEMP% in the Explorer address bar); the path is printed too. Each line says PASS or FAIL; the last
     says ALL PASS or SOME FAIL, then FINISHED. It registers no events and everything happens while Run is
     pressed, so it is safe to run twice; a second Run in the same session shows the last result (Stop, then
     Run, to test again).

Live check of the Mounts designer's Fusion actions (mountPlace, mountPick, mountBuild), for the first run on the
owner's PC. NOT RUN in the development container (there is no Fusion there): tests/test_mounts_fusion_fake.py runs the
same glue against a stand-in for Fusion's API, and the plates are built by _hang_plate, the function the hanger build
already uses, but this file itself has not been run yet.

Run it as a Fusion script (or through the Fusion MCP). It makes a throw-away design in centimetres (Fusion's unit):
  - a floor slab (x -40..40, y -40..40, z -2..0) with two small pads on it (2 x 2 mm tops at (-28, -5, 0) and
    (28, -5, 0)): a face picked in code has no click point, so the pad's face stands for the click;
  - a box standing for the turbo (x 34..36, y -8..-2, z 3..8), marked hot;
  - the part: mountPlace's stand-in, 600 x 300 x 100 mm, centred at (0, 0, 25) (Z up);
  - mount points: sketch points on the part's front face at (-28, -5, 12) and (28, -5, 12).
Then, through cadtools.dispatch as the panel does: setKeepouts (floor, pads, turbo), setHotKeepouts (turbo), mountPick,
mountBuild with two 1/8 in mild-steel straps 54 mm wide (the payload test_mounts_fusion_fake.py sends). Checks: the
stand-in's size, each reach 120 mm (within 1 mm: the pad's face point), four plate bodies, each upright's volume against
its outline area x thickness (within 1%), Fusion's measured distance from each bracket body to the turbo box against the
add-in's reported hot gap (within 1.5 mm: the add-in samples points), mount 2 flagged inside the 50.8 mm hot clearance
and mount 1 not.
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

NAME = 'et_live_mounts'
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
    try:
        FOUND['folder'], FOUND['how'] = addin_folder(app)
        folder = FOUND['folder']
        if folder not in sys.path:
            sys.path.insert(0, folder)
        for mod in ('router', 'templates', 'hangers', 'mounts'):
            sys.modules.pop(mod, None)
        spec = importlib.util.spec_from_file_location('cadtools_live_mounts', os.path.join(folder, 'cadtools.py'))
        ct = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(ct)
        ct._app, ct._ui = app, ui
        MNT = ct.MNT
        doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
        _DOC[:] = [doc]
        out['intent'] = set_hybrid(adsk.fusion.Design.cast(app.activeProduct))
        des = adsk.fusion.Design.cast(app.activeProduct)
        root = des.rootComponent
        P = adsk.core.Point3D.create
        tbm = adsk.fusion.TemporaryBRepManager.get()
        r['info_z_up'] = ct._z_up()

        def solid(lo, hi, name):
            c = P((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2)
            obb = adsk.core.OrientedBoundingBox3D.create(c, adsk.core.Vector3D.create(1, 0, 0), adsk.core.Vector3D.create(0, 1, 0),
                                                         hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])
            return ct._add_bodies(root, [(tbm.createBox(obb), name)])[0]

        def top_face(body):
            return max((body.faces.item(i) for i in range(body.faces.count)), key=lambda f: f.pointOnFace.z)

        def select(ents):
            ui.activeSelections.clear()
            for e in ents:
                ui.activeSelections.add(e)
        floor = solid((-40, -40, -2), (40, 40, -0.5), 'Floor')
        pads = [solid((x - 0.1, -5.1, -0.5), (x + 0.1, -4.9, 0.0), 'Pad %d' % (k + 1)) for k, x in enumerate((-28, 28))]
        turbo = solid((34, -8, 3), (36, -2, 8), 'Turbo box')
        select([floor, turbo] + pads)
        r['ok_keepouts'] = bool(ct.dispatch('setKeepouts', '{}').get('ok'))
        select([turbo])
        r['ok_hot'] = bool(ct.dispatch('setHotKeepouts', '{}').get('ok'))
        # the stand-in at a sketch point (0, 0, 25)
        sk = root.sketches.add(root.xYConstructionPlane)
        sk.name = 'Mount points'
        sp = lambda q: sk.sketchPoints.add(sk.modelToSketchSpace(P(*q)))
        c0 = sp((0, 0, 25))
        select([c0])
        res = ct.dispatch('mountPlace', json.dumps({'shape': 'box', 'L_mm': 600, 'H_mm': 300, 'W_mm': 100, 'name': 'Core stand-in'}))
        r['place_msg'] = res.get('msg')
        part = None
        for occ in root.allOccurrences:
            for i in range(occ.bRepBodies.count):
                if occ.bRepBodies.item(i).name == 'Core stand-in':
                    part = occ.bRepBodies.item(i)
        bb = part.boundingBox if part else None
        r['part_box'] = None if bb is None else [[round(bb.minPoint.x, 3), round(bb.minPoint.y, 3), round(bb.minPoint.z, 3)], [round(bb.maxPoint.x, 3), round(bb.maxPoint.y, 3), round(bb.maxPoint.z, 3)]]
        r['ok_place'] = bool(res.get('ok')) and bb is not None and abs(bb.maxPoint.x - bb.minPoint.x - 60) < 1e-3 and abs(bb.maxPoint.z - bb.minPoint.z - 30) < 1e-3 \
            and abs(bb.maxPoint.y - bb.minPoint.y - 10) < 1e-3
        m1, m2 = sp((-28, -5, 12)), sp((28, -5, 12))
        select([part, m1, top_face(pads[0]), m2, top_face(pads[1])])
        pk = ct.dispatch('mountPick', '{}')
        r['pick_msg'] = pk.get('msg')
        ms = pk.get('mounts') or []
        r['ok_pick'] = bool(pk.get('ok')) and len(ms) == 2 and all(abs(m['h_mm'] - 120) < 1.0 and m['dir'] == 'dn' for m in ms)
        br = {'type': 'strap', 't': 3.175, 'b': 54.0, 'hole': 9.0, 'bolt': 8.0, 'R': 3.175, 'K': 0.42, 's': 0.0, 'u': [1, 0, 0],
              'foot': {'nb': 2, 'sb': 27.0, 'hole': 9.0, 'bolt': 8.0, 'a': 13.7, 'L': 27.2}, 'light': [], 'hf': 0, 'hg': 0}
        data = {'brackets': [dict(br, name='Mount %d' % (k + 1), h=ms[k]['h_mm'] if k < len(ms) else 120.0) for k in range(2)],
                'gap_mm': 12.7, 'hot_gap_mm': 50.8, 'socket_r_mm': 12.7, 'tool_mm': 150}
        bres = ct.dispatch('mountBuild', json.dumps(data))
        r['build_msg'] = bres.get('msg')
        reps = bres.get('brackets') or []
        bodies = {}
        for occ in root.allOccurrences:
            for i in range(occ.bRepBodies.count):
                b = occ.bRepBodies.item(i)
                if b.name.startswith('Mount '):
                    bodies[b.name] = b
        r['bodies'] = sorted(bodies)
        r['ok_bodies'] = bool(bres.get('ok')) and len(bodies) == 4
        # the upright's volume: its outline (tab_outline, the arc by fine steps) less the hole, times the thickness
        vol = []
        for k in range(2):
            b = bodies.get('Mount %d upright' % (k + 1))
            if b is None:
                continue
            h = ms[k]['h_mm']
            seg = MNT.tab_outline(54.0, 0.0, 0.0, h, 27.0)
            pts = []
            for s in seg:
                if s['t'] == 'L':
                    pts.append(tuple(s['a']))
                else:
                    sw = (s['a1'] - s['a0']) % (2 * math.pi)
                    pts += [(s['c'][0] + s['r'] * math.cos(s['a0'] + sw * j / 400), s['c'][1] + s['r'] * math.sin(s['a0'] + sw * j / 400)) for j in range(400)]
            area = abs(sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))) / 2 - math.pi * 4.5 ** 2
            want = area * 3.175 / 1000.0
            vol.append((b.name, round(b.volume, 3), round(want, 3)))
        r['upright_volumes_cm3'] = vol
        r['ok_volumes'] = len(vol) == 2 and all(abs(v - w) / w < 0.01 for _n, v, w in vol)
        # the add-in's contract (4.24.0): hot_gap_mm is the distance when a hot keep-out is within its search radius
        # (4 hot clearances + 50 mm); otherwise hot_gap_mm is None and hot_gap_over_mm is that radius ("more than").
        # Fusion's exact distance must then agree within 1.5 mm (the scan's 3 mm sampling) or be beyond the radius.
        gaps = []
        for k in range(2):
            d = min(app.measureManager.measureMinimumDistance(bodies[n], turbo).value for n in bodies if n.startswith('Mount %d ' % (k + 1)))
            rp = reps[k] if k < len(reps) else {}
            gaps.append((k + 1, round(10 * d, 2), rp.get('hot_gap_mm'), rp.get('hot_gap_over_mm')))
        r['hot_gaps_mm_fusion_vs_addin_vs_over'] = gaps
        r['gaps_mm_addin'] = [(rp.get('gap_mm'), rp.get('gap_over_mm')) for rp in reps]

        def agrees(f, a, over):
            if a is not None:
                return over is None and abs(f - a) < 1.5
            return over is not None and f >= over - 1.5
        r['ok_hot_gap'] = len(gaps) == 2 and all(agrees(f, a, o) for _k, f, a, o in gaps)
        r['ok_flags'] = len(reps) == 2 and reps[0]['clear'] and not reps[1]['clear']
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
    out['tests']['mounts'] = r
    _close_doc()
    txt, path = write_results(out_lines(out), ('Add-in loaded from %s (found through %s).' % (FOUND['folder'], FOUND['how']))
                              if FOUND.get('folder') else '')
    print(txt)
    print('Result file: ' + path)
    _DONE[0] = txt
    return txt


if __name__ == '__main__':
    run()
