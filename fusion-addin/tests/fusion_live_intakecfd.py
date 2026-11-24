"""LIVE CHECK (add-in 4.27.0). HOW TO RUN IT (no programming needed)
  1. Fusion needs every script in a folder of the same name: this file must sit in a folder called
     fusion_live_intakecfd. The easy way: run  python3 fusion-addin/tests/layout_live_scripts.py  (or follow
     fusion-addin/FIRST_RUN.md, step 5).
  2. In Fusion: Utilities > Add-Ins > Scripts and Add-Ins, Scripts tab, pick fusion_live_intakecfd, press Run. Save your
     work first: the script opens its own throw-away design (set to Hybrid) and closes it without saving.
  3. The lines are printed in the Text Commands window and written to et_live_intakecfd.txt in your temp folder (on Windows
     type %TEMP% in the Explorer address bar); the path is printed too. Each line says PASS or FAIL; the last
     says ALL PASS or SOME FAIL, then FINISHED. It registers no events and everything happens while Run is
     pressed, so it is safe to run twice; a second Run in the same session shows the last result (Stop, then
     Run, to test again).

Live check of "Test this intake (CFD)" in Fusion (run it as a Fusion script, or through the Fusion MCP), for the first
run on the owner's PC. Makes a throw-away design with the owner's reference CAI tube (92.61 mm / 3.646 in bore, 4.76 mm /
0.187 in wall; a 100 mm / 3.94 in straight, 29.5 degrees on 127 mm / 5 in, 406.7 mm / 16.01 in straight, 84.1 degrees
on 127 mm, 122.1 mm / 4.81 in straight: 880.6 mm / 34.67 in), made with the add-in's own Pipe helper:
  1. laid flat (both bends in one sketch on XY): selects the mouth's end face, runs cadtools.act_cfd_tube with the
     mouth on 'auto' and on 'other' and checks, in Fusion's own numbers, the bore, wall, length, both bends' angles,
     radii and starts from either end, and what Selection.point gave for a selection made by the script (a click in the
     canvas gives the click point; a script's selection may not: info_ keys, not counted);
  2. in 3-D (the second bend on a construction plane at an angle through the middle straight, clocked 139.25 degrees
     round the tube from the first as on the owner's tube; one Pipe along curves of two sketches): bend 2's plane_deg;
  3. the Exhaust Tuner program: found (foamrun.status), its host started from Fusion's Python and answering hostInfo
     with its OpenFOAM;
  4. with ET_RUN_CFD=1 only: the 3-D tube's CFD on the coarse mesh through foamrun.run_openfoam (design.json only, the
     program generates the case), about 5-15 minutes on one core with Fusion busy: the drop at the tract end, K, cells;
     with ET_RUN_CFD_CONE=1 also the cone-ended tube of 5b (its tube_end, throttle_face and tract_end planes);
  5. the bore read from the solid: (a) a straight tube revolved from one section, a 3.5 mm (0.138 in) lip arc at the
     mouth and a 60 mm (2.36 in) cone to a 105 mm (4.134 in) throttle bore past the end of its 400 mm (15.75 in)
     centreline line: the lip from its torus face, the cone found past the line, the planes, the throttle bore for the
     tab; (b) the 3-D tube of 2 with that cone revolved on at its engine end and joined: the cone found past its Pipe
     path, the bends unchanged. info_ keys: the face types Fusion made, probe counts and read times (not counted).
     An arc inside a revolved profile: first run live 2026-11-16 (4.23.0) the arc did not make it into the profile (a
   script defect, `is` on Fusion's API objects; fixed in 4.24.0, which also records the profiles' curve types and each
   face's type by position); this version not yet run.
Prints JSON (the failing ok_ keys say what broke), closes the design (set ET_KEEP_DOC=1 to keep it)."""
import importlib.util
import time
import tempfile
import json
import math
import os
import sys
import threading
import traceback

import adsk
import adsk.core
import adsk.fusion

NAME = 'et_live_intakecfd'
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
OWNER = dict(L1=100.0, A1=29.501, L2=406.69, A2=84.103, L3=122.10, R=127.0, bore=92.61, wall=4.76, phi=139.246)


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
        for mod in ('router', 'templates', 'printsplit', 'tubecfd', 'foamrun', 'hostrun'):
            sys.modules.pop(mod, None)
        spec = importlib.util.spec_from_file_location('cadtools_live_intakecfd', os.path.join(folder, 'cadtools.py'))
        ct = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(ct)
        ct._app, ct._ui = app, ui
        import foamrun as FR
        doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
        _DOC[:] = [doc]
        out['intent'] = set_hybrid(adsk.fusion.Design.cast(app.activeProduct))
        des = adsk.fusion.Design.cast(app.activeProduct)
        root = des.rootComponent
        P = adsk.core.Point3D.create
        o = OWNER
        R, od, wall = o['R'] / 10.0, (o['bore'] + 2 * o['wall']) / 10.0, o['wall'] / 10.0
        a1, a2 = math.radians(o['A1']), math.radians(o['A2'])

        # ---------------------------------------------------------------- 1. the tube laid flat
        sk = root.sketches.add(root.xYConstructionPlane)
        sk.name = 'cai flat'
        lines, arcs = sk.sketchCurves.sketchLines, sk.sketchCurves.sketchArcs
        L1, L2, L3 = o['L1'] / 10.0, o['L2'] / 10.0, o['L3'] / 10.0
        l1 = lines.addByTwoPoints(P(0, 0, 0), P(L1, 0, 0))
        c1 = arcs.addByCenterStartSweep(P(L1, R, 0), l1.endSketchPoint, a1)
        e1 = c1.endSketchPoint.geometry
        d1 = (math.cos(a1), math.sin(a1))
        l2 = lines.addByTwoPoints(c1.endSketchPoint, P(e1.x + L2 * d1[0], e1.y + L2 * d1[1], 0))
        e2 = l2.endSketchPoint.geometry
        c2 = arcs.addByCenterStartSweep(P(e2.x - R * d1[1], e2.y + R * d1[0], 0), l2.endSketchPoint, a2)
        d2 = (math.cos(a1 + a2), math.sin(a1 + a2))
        e3 = c2.endSketchPoint.geometry
        lines.addByTwoPoints(c2.endSketchPoint, P(e3.x + L3 * d2[0], e3.y + L3 * d2[1], 0))
        path = adsk.fusion.Path.create(l1, adsk.fusion.ChainedCurveOptions.connectedChainedCurves)
        body = ct._pipe(root, path, od, wall).bodies.item(0)
        body.name = 'CAI FLAT'
        mouth_face = None
        for i in range(body.faces.count):
            f = body.faces.item(i)
            if f.geometry.surfaceType == adsk.core.SurfaceTypes.PlaneSurfaceType:
                q = f.pointOnFace
                if math.sqrt(q.x ** 2 + q.y ** 2 + q.z ** 2) < od / 2 + 0.1:
                    mouth_face = f
        r['mouth_face_found'] = mouth_face is not None
        ui.activeSelections.clear()
        ui.activeSelections.add(mouth_face)
        try:
            sp = ui.activeSelections.item(0).point
            r['info_selection_point_cm'] = [round(sp.x, 3), round(sp.y, 3), round(sp.z, 3)] if sp else None
        except Exception as e:
            r['info_selection_point_cm'] = 'error: %s' % e
        res_a = ct.dispatch('cfdTube', json.dumps({'mouth': 'auto'}))
        res_o = ct.dispatch('cfdTube', json.dumps({'mouth': 'other'}))
        r['flat_auto_msg'], r['flat_other_msg'] = res_a.get('msg'), res_o.get('msg')
        ta, to = res_a.get('tube') or {}, res_o.get('tube') or {}

        def bends(t):
            return [(b['angle_deg'], b['clr_mm'], b['start_mm']) for b in (t.get('geometry') or {}).get('bend', [])]
        r['flat_auto_bends'], r['flat_other_bends'] = bends(ta), bends(to)
        fwd = [b for b in (bends(ta), bends(to)) if len(b) == 2 and abs(b[0][0] - o['A1']) < 0.1]
        rev = [b for b in (bends(ta), bends(to)) if len(b) == 2 and abs(b[0][0] - o['A2']) < 0.1]
        r['ok_flat_read'] = bool(res_a.get('ok') and res_o.get('ok'))
        r['ok_flat_bore_wall'] = abs(ta.get('bore_mm', 0) - o['bore']) < 0.02 and abs(ta.get('wall_mm', 0) - o['wall']) < 0.02
        Ltot = o['L1'] + o['L2'] + o['L3'] + o['R'] * (a1 + a2)
        r['flat_length_mm'] = ta.get('length_mm')
        r['ok_flat_length'] = abs((ta.get('length_mm') or 0) - Ltot) < 0.2
        r['ok_flat_both_ends'] = bool(fwd and rev)
        if fwd:
            b = fwd[0]
            r['ok_flat_bends'] = (abs(b[0][1] - 127) < 0.05 and abs(b[1][1] - 127) < 0.05 and abs(b[1][0] - o['A2']) < 0.1
                                  and abs(b[0][2] - o['L1']) < 0.3 and abs(b[1][2] - (o['L1'] + o['R'] * a1 + o['L2'])) < 0.3)
        else:
            r['ok_flat_bends'] = False
        r['info_auto_mouth_at_the_clicked_face'] = bool(fwd) and bends(ta) == fwd[0]
        r['ok_flat_plain_mouth'] = (ta.get('geometry') or {}).get('inlet') == {'type': 'plain', 'wall_thickness_mm': round(ta.get('wall_mm', 0), 3)}

        # ---------------------------------------------------------------- 2. the tube in 3-D
        try:
            sk1 = root.sketches.add(root.xYConstructionPlane)
            sk1.name = 'cai 3d a'
            ln, ar = sk1.sketchCurves.sketchLines, sk1.sketchCurves.sketchArcs
            m1 = ln.addByTwoPoints(P(0, 0, 0), P(L1, 0, 0))
            m2 = ar.addByCenterStartSweep(P(L1, R, 0), m1.endSketchPoint, a1)
            s1 = m2.endSketchPoint.geometry
            A2 = (s1.x + L2 * d1[0], s1.y + L2 * d1[1], 0.0)
            m3 = ln.addByTwoPoints(m2.endSketchPoint, P(*A2))
            # the carried frame after bend 1: n1 = bend 1's direction turned with the tube = (-sin a1, cos a1, 0); n2 = z
            phi = math.radians(o['phi'])
            k2 = (-math.sin(a1) * math.cos(phi), math.cos(a1) * math.cos(phi), math.sin(phi))
            # bend 2 leaves the sketch plane: drawn in the same sketch as a 3-D arc through three points (the first live
            # run found a construction plane at an angle through a sketch line is not accepted as a sketch plane)
            C2 = tuple(A2[i] + o['R'] / 10.0 * k2[i] for i in range(3))
            n2v = (d1[1] * k2[2] - 0 * k2[1], 0 * k2[0] - d1[0] * k2[2], d1[0] * k2[1] - d1[1] * k2[0])     # t x k
            rel = tuple(A2[i] - C2[i] for i in range(3))

            def turned(a):
                return tuple(C2[i] + rel[i] * math.cos(a) + (n2v[(i + 1) % 3] * rel[(i + 2) % 3] - n2v[(i + 2) % 3] * rel[(i + 1) % 3]) * math.sin(a) for i in range(3))
            want_end = turned(a2)
            r['ok_3d_plane'] = True
            m5 = ar.addByThreePoints(m3.endSketchPoint, P(*turned(a2 / 2.0)), P(*want_end))
            e5 = m5.endSketchPoint if math.dist(m5.endSketchPoint.geometry.asArray(), want_end) < 1e-4 else m5.startSketchPoint
            r['ok_3d_arc'] = math.dist(e5.geometry.asArray(), want_end) < 1e-4
            t3 = tuple(math.cos(a2) * (d1[0], d1[1], 0)[i] + math.sin(a2) * k2[i] for i in range(3))
            m6 = ln.addByTwoPoints(e5, P(*[want_end[i] + L3 * t3[i] for i in range(3)]))
            m4 = None
            col = adsk.core.ObjectCollection.create()
            for c in (m1, m2, m3, m5, m6):
                col.add(c)
            path3 = adsk.fusion.Path.create(col, adsk.fusion.ChainedCurveOptions.noChainedCurves)
            body3 = ct._pipe(root, path3, od, wall).bodies.item(0)
            body3.name = 'CAI 3D'
            body.isVisible = False
            face3 = None
            for i in range(body3.faces.count):
                f = body3.faces.item(i)
                if f.geometry.surfaceType == adsk.core.SurfaceTypes.PlaneSurfaceType:
                    q = f.pointOnFace
                    if math.sqrt(q.x ** 2 + q.y ** 2 + q.z ** 2) < od / 2 + 0.1:
                        face3 = f
            ui.activeSelections.clear()
            ui.activeSelections.add(face3)
            got = []
            for mouth in ('auto', 'other'):
                rr = ct.dispatch('cfdTube', json.dumps({'mouth': mouth}))
                t = rr.get('tube') or {}
                bl = (t.get('geometry') or {}).get('bend', [])
                got.append((rr.get('ok'), bl, t))
                r['3d_%s_msg' % mouth] = rr.get('msg')
            fwd3 = [g for g in got if g[0] and len(g[1]) == 2 and abs(g[1][0]['angle_deg'] - o['A1']) < 0.1]
            r['3d_bends'] = fwd3[0][1] if fwd3 else [g[1] for g in got]
            r['ok_3d_read'] = bool(fwd3)
            if fwd3:
                b2 = fwd3[0][1][1]
                r['ok_3d_bend2'] = abs(b2['angle_deg'] - o['A2']) < 0.1 and abs(b2['start_mm'] - (o['L1'] + o['R'] * a1 + o['L2'])) < 0.3
                r['ok_3d_plane_deg'] = abs(((b2['plane_deg'] - o['phi'] + 180) % 360) - 180) < 0.2
                tube3 = fwd3[0][2]
            else:
                tube3 = None
        except Exception:
            r['error_3d'] = traceback.format_exc()
            r['ok_3d_read'] = False
            tube3 = None

        # ---------------------------------------------------------------- 5. a cone to the throttle bore, a lipped mouth
        # 5a: a straight tube revolved from one section (a 3.5 mm lip arc at the mouth, 400 mm of bore, a 60 mm cone to
        # 105 mm), not made with Pipe: its centreline is a separate 400 mm sketch line (it stops where the cone starts, so
        # the reader must find the cone past it). Calls: sketch lines and arcs, a revolve of the profile about a
        # construction line, as _revolve_section does (live-proven by fusion_live_chambers.py); the arc in a revolved
        # profile is new here.
        tube_cone = None
        try:
            Rb, w, rc, Lt, Lc, R2 = o['bore'] / 20.0, o['wall'] / 10.0, 0.35, 40.0, 6.0, 5.25
            skc = root.sketches.add(root.xYConstructionPlane)
            skc.name = 'cone tube section'
            ln, ar = skc.sketchCurves.sketchLines, skc.sketchCurves.sketchArcs
            ax = ln.addByTwoPoints(P(-1.0, 0, 0), P(Lt + Lc + 1.0, 0, 0))
            ax.isConstruction = True
            lip_arc = ar.addByCenterStartSweep(P(rc, Rb + rc, 0), P(0, Rb + rc, 0), math.pi / 2.0)
            # which end of the arc is on the bore (y = Rb) and which on the mouth face (x = 0), by position. 4.23.0 used
            # `a_end is lip_arc.endSketchPoint`, which is always False on Fusion's API objects (each property read is a
            # new wrapper): both lines then met the same arc end, the arc dangled and the profile closed with a chord,
            # a 53.7 deg chamfer (atan(4.76 / 3.5)); the reader read that chamfer correctly
            ends_ = [lip_arc.startSketchPoint, lip_arc.endSketchPoint]
            ends_.sort(key=lambda sp_: abs(sp_.geometry.y - Rb))
            a_end, a_beg = ends_[0], ends_[1]
            r['info_lip_arc_ends'] = [[round(e_.geometry.x, 5), round(e_.geometry.y, 5)] for e_ in ends_]
            q1 = ln.addByTwoPoints(a_end, P(Lt, Rb, 0))
            q2 = ln.addByTwoPoints(q1.endSketchPoint, P(Lt + Lc, R2, 0))
            q3 = ln.addByTwoPoints(q2.endSketchPoint, P(Lt + Lc, R2 + w, 0))
            q4 = ln.addByTwoPoints(q3.endSketchPoint, P(Lt, Rb + w, 0))
            q5 = ln.addByTwoPoints(q4.endSketchPoint, P(0, Rb + w, 0))
            ln.addByTwoPoints(q5.endSketchPoint, a_beg)
            prof = None
            profs = []
            for i in range(skc.profiles.count):
                pi_ = skc.profiles.item(i)
                curves_ = []
                for li in range(pi_.profileLoops.count):
                    lp = pi_.profileLoops.item(li)
                    for ci in range(lp.profileCurves.count):
                        gc_ = lp.profileCurves.item(ci).geometry
                        curves_.append(gc_.objectType.split('::')[-1])
                profs.append({'loops': pi_.profileLoops.count, 'curves': curves_})
                if pi_.profileLoops.count == 1:
                    prof = pi_
            # the sketch's profiles and their curve types (want one loop: Arc3D + 7 Line3D); 4.23.0 had no record
            r['info_cone_tube_profiles'] = profs
            r['ok_cone_tube_profile_has_arc'] = any(pr['loops'] == 1 and 'Arc3D' in pr['curves'] for pr in profs)
            rv = root.features.revolveFeatures
            rin = rv.createInput(prof, ax, adsk.fusion.FeatureOperations.NewBodyFeatureOperation)
            rin.setAngleExtent(False, adsk.core.ValueInput.createByString('360 deg'))
            bc = rv.add(rin).bodies.item(0)
            bc.name = 'CONE TUBE'
            kinds = {}
            by_pos = []
            for i in range(bc.faces.count):
                fc_ = bc.faces.item(i)
                st = fc_.geometry.surfaceType
                kinds[st] = kinds.get(st, 0) + 1
                try:
                    pf = fc_.pointOnFace
                    by_pos.append([st, round(pf.x * 10, 2), round(math.hypot(pf.y, pf.z) * 10, 2)])
                except Exception as e:
                    by_pos.append([st, None, str(e)])
            r['info_cone_tube_face_types'] = {str(k): v for k, v in kinds.items()}      # want torus(4) 1, cone(2) 2, cylinder(1) 2, plane(0) 2
            # each face: [SurfaceType, mm along the axis, mm from it] of a point on it (the torus at about 1 mm along)
            r['info_cone_tube_faces_by_position'] = sorted(by_pos, key=lambda e: (e[1] is None, e[1] or 0.0))
            r['ok_cone_tube_has_torus'] = kinds.get(adsk.core.SurfaceTypes.TorusSurfaceType, 0) == 1
            skl = root.sketches.add(root.xYConstructionPlane)
            skl.name = 'cone tube centreline'
            cl = skl.sketchCurves.sketchLines.addByTwoPoints(P(0, 0, 0), P(Lt, 0, 0))
            body.isVisible = False
            outside = None
            for i in range(bc.faces.count):
                f = bc.faces.item(i)
                g = f.geometry
                if g.surfaceType == adsk.core.SurfaceTypes.CylinderSurfaceType and abs(g.radius - (Rb + w)) < 1e-4:
                    outside = f
            ui.activeSelections.clear()
            ui.activeSelections.add(outside)
            ui.activeSelections.add(cl)
            rr = ct.dispatch('cfdTube', json.dumps({'mouth': 'auto'}))
            t = rr.get('tube') or {}
            g = t.get('geometry') or {}
            dcg = g.get('diameter_change') or {}
            r['cone_straight_msg'] = rr.get('msg')
            r['cone_straight_geometry'] = g
            r['cone_straight_probes'], r['cone_straight_read_s'] = t.get('probes'), t.get('read_s')
            # what the reader made the mouth from (4.24.0): the measured section and the faces as it saw them
            r['cone_straight_mouth_section_mm'] = t.get('mouth_section_mm')
            r['cone_straight_face_types'] = t.get('face_types')
            r['cone_straight_mouth'] = t.get('mouth')
            want_ang = math.degrees(math.atan((R2 - Rb) * 10.0 / (Lc * 10.0)))
            r['ok_cone_straight_read'] = bool(rr.get('ok'))
            r['ok_cone_straight_lip'] = g.get('inlet') == {'type': 'radius', 'lip_radius_mm': 3.5}
            r['ok_cone_straight_cone'] = (dcg.get('to_diameter_mm') == 105.0 and abs(dcg.get('start_mm', 0) - 400.0) < 0.1
                                          and abs(dcg.get('cone_half_angle_deg', 0) - want_ang) < 0.02)
            r['ok_cone_straight_planes'] = (abs(g.get('tube_length_mm', 0) - (460.0 + 0.5 * o['bore'])) < 0.1
                                            and set((g.get('planes_mm') or {})) == {'tube_end', 'throttle_face'})
            r['ok_cone_straight_fill'] = (t.get('fill') or {}).get('tb_mm') == 105.0 and (t.get('fill') or {}).get('lip_mm') == 3.5
            r['ok_cone_straight_beyond'] = abs((t.get('body_beyond_path_mm') or [0, 0])[1] - 60.0) < 0.1
            bc.isVisible = False
        except Exception:
            r['error_cone_straight'] = traceback.format_exc()
            r['ok_cone_straight_read'] = False
        # 5b: the 3-D CAI of section 2 with a 60 mm cone to 105 mm revolved on at its engine end and joined to it
        # (_revolve_section as the chambers use it; a combine join as the print split's tongue joins, both live-proven)
        try:
            if tube3 is not None:
                endp = tuple(want_end[i] + L3 * t3[i] for i in range(3))
                Rb, w = o['bore'] / 20.0, o['wall'] / 10.0
                fcone = ct._revolve_section(root, endp, t3, [(Rb, 0.0), (Rb + w, 0.0), (5.25 + w, 6.0), (5.25, 6.0)], 'CAI CONE')
                cone_body = fcone.bodies.item(0)
                tools = adsk.core.ObjectCollection.create()
                tools.add(cone_body)
                ci = root.features.combineFeatures.createInput(body3, tools)
                ci.operation = adsk.fusion.FeatureOperations.JoinFeatureOperation
                root.features.combineFeatures.add(ci)
                r['info_cai_cone_lumps'] = body3.lumps.count
                mouth3 = None              # the join remakes the body's faces: find the mouth's end face again
                for i in range(body3.faces.count):
                    f = body3.faces.item(i)
                    if f.geometry.surfaceType == adsk.core.SurfaceTypes.PlaneSurfaceType:
                        q = f.pointOnFace
                        if math.sqrt(q.x ** 2 + q.y ** 2 + q.z ** 2) < od / 2 + 0.1:
                            mouth3 = f
                ui.activeSelections.clear()
                ui.activeSelections.add(mouth3)
                rr = ct.dispatch('cfdTube', json.dumps({'mouth': 'auto'}))
                t = rr.get('tube') or {}
                g = t.get('geometry') or {}
                dcg = g.get('diameter_change') or {}
                r['cai_cone_msg'] = rr.get('msg')
                r['cai_cone_geometry'] = g
                r['cai_cone_probes'], r['cai_cone_read_s'] = t.get('probes'), t.get('read_s')
                Ltot = o['L1'] + o['L2'] + o['L3'] + o['R'] * (a1 + a2)
                r['ok_cai_cone_read'] = bool(rr.get('ok'))
                r['ok_cai_cone_cone'] = dcg.get('to_diameter_mm') == 105.0 and abs(dcg.get('start_mm', 0) - Ltot) < 0.2
                r['ok_cai_cone_bends'] = [round(b['angle_deg'], 1) for b in g.get('bend', [])] == [round(o['A1'], 1), round(o['A2'], 1)]
                r['ok_cai_cone_planes'] = abs(g.get('tube_length_mm', 0) - (Ltot + 60.0 + 0.5 * o['bore'])) < 0.2
                tube_cone = t if r['ok_cai_cone_read'] else None
        except Exception:
            r['error_cai_cone'] = traceback.format_exc()
            r['ok_cai_cone_read'] = False

        # ---------------------------------------------------------------- 3. the program
        host, why = FR.status()
        r['program'] = host or why
        r['ok_program_found'] = bool(host)
        if host:
            try:
                info = FR.ask_host(host)
                r['program_version'] = info.get('version')
                r['program_engines'] = info.get('engines')
                r['ok_program_answers'] = True
                r['ok_program_openfoam'] = bool((info.get('engines') or {}).get('openfoam'))
            except Exception as e:
                r['program_error'] = str(e)
                r['ok_program_answers'] = False

        # ---------------------------------------------------------------- 4. the CFD itself (ET_RUN_CFD=1)
        if os.environ.get('ET_RUN_CFD') == '1' and host and tube3:
            design = {'name': 'live_intakecfd', 'geometry': tube3['geometry'],
                      'operating_point': {'engine': {'displacement_cc': 6162.0, 'rpm': 6600, 've': 0.92, 'strokes': 4, 'cylinders': 8, 'cylinders_fed': 8}},
                      'ambient': {'p_pa': 101325, 'T_c': 25.0}, 'mesh': {'level': 'coarse'}}
            evs = []
            job = {'cancel': threading.Event(), 'procs': [], 'result': None}
            res = FR.run_openfoam({'name': design['name'], 'files': [{'name': 'design.json', 'text': json.dumps(design, indent=1)}]}, job, evs.append, host=host)
            te = ((res.get('results') or {}).get('planes') or {}).get('tract_end') or {}
            r['cfd'] = {'ok': res.get('ok'), 'dp_total_Pa': te.get('dp_total_Pa'), 'K': te.get('K_total_loss'), 'cells': res.get('cells'),
                        'iterations': res.get('iterations'), 'seconds': res.get('seconds_total'), 'case': res.get('case'),
                        'steps': [e.get('step') for e in evs if e.get('event') == 'step'], 'msg': res.get('msg')}
            r['ok_cfd'] = bool(res.get('ok')) and 300 < (te.get('dp_total_Pa') or 0) < 3000 and (res.get('cells') or 0) > 1000
        if os.environ.get('ET_RUN_CFD_CONE') == '1' and host and tube_cone:
            # the cone-ended CAI (5b) the same way: the loss at the end of the constant tube, the throttle face, the tract end
            design = {'name': 'live_intakecfd_cone', 'geometry': tube_cone['geometry'],
                      'operating_point': {'engine': {'displacement_cc': 6162.0, 'rpm': 6600, 've': 0.92, 'strokes': 4, 'cylinders': 8, 'cylinders_fed': 8}},
                      'ambient': {'p_pa': 101325, 'T_c': 25.0}, 'mesh': {'level': 'coarse'}}
            job = {'cancel': threading.Event(), 'procs': [], 'result': None}
            res = FR.run_openfoam({'name': design['name'], 'files': [{'name': 'design.json', 'text': json.dumps(design, indent=1)}]}, job, lambda e: None, host=host)
            pls = (res.get('results') or {}).get('planes') or {}
            r['cfd_cone'] = {'ok': res.get('ok'), 'cells': res.get('cells'), 'seconds': res.get('seconds_total'), 'msg': res.get('msg'),
                             'dp_total_Pa': {k: (v or {}).get('dp_total_Pa') for k, v in pls.items()}}
            r['ok_cfd_cone'] = bool(res.get('ok')) and all(k in pls for k in ('tract_end', 'tube_end', 'throttle_face'))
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
    out['tests']['intake_cfd'] = r
    _close_doc()
    txt, path = write_results(out_lines(out), ('Add-in loaded from %s (found through %s).' % (FOUND['folder'], FOUND['how']))
                              if FOUND.get('folder') else '')
    print(txt)
    print('Result file: ' + path)
    _DONE[0] = txt
    return txt


if __name__ == '__main__':
    run()
