"""LIVE CHECK (add-in 4.27.0). HOW TO RUN IT (no programming needed)
  1. Fusion needs every script in a folder of the same name: this file must sit in a folder called
     fusion_live_chambers. The easy way: run  python3 fusion-addin/tests/layout_live_scripts.py  (or follow
     fusion-addin/FIRST_RUN.md, step 5).
  2. In Fusion: Utilities > Add-Ins > Scripts and Add-Ins, Scripts tab, pick fusion_live_chambers, press Run. Save your
     work first: the script opens its own throw-away design (set to Hybrid) and closes it without saving.
  3. The lines are printed in the Text Commands window and written to et_live_chambers.txt in your temp folder (on Windows
     type %TEMP% in the Explorer address bar); the path is printed too. Each line says PASS or FAIL; the last
     says ALL PASS or SOME FAIL, then FINISHED. It registers no events and everything happens while Run is
     pressed, so it is safe to run twice; a second Run in the same session shows the last result (Stop, then
     Run, to test again).

Live check of the chamber builders in Fusion (run it as a Fusion script, or through the Fusion MCP).
Makes a throw-away design and builds, with a fresh copy of the installed add-in's cadtools.py (so a running older
add-in does not matter), from one sketch-line marker each:
  chamber   an inline expansion chamber on a 2.5 in x 0.065 in pipe: 6 in bore, 10 in long, 2 in and 3 in extended
            tubes, no baffles
  baffled   the same chamber with two baffles with a 1.5 in hole
  rev       a reverse-flow flat-oval case 9 x 4.5 in inside, 12 in long, the two tubes run in 4 in, 3.5 in apart
Each is checked in Fusion's own numbers: the bodies made, each revolved body's volume against the section it was
revolved from (Pappus), the gas the add-in reports against the case's inside less what the tubes and baffles fill,
the tubes clear of each other and the baffles clear of the tubes, the rev case's holes cut through the plate.
Prints JSON (ok per test and the numbers behind it), then closes the design without saving."""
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

NAME = 'et_live_chambers'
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
IN = 25.4                                    # mm per inch


def run(_context=None):
    if _DONE:
        return _DONE[0]
    _DONE.append(None)
    app = adsk.core.Application.get()
    ui = app.userInterface
    out = {'tests': {}}
    doc = None
    try:
        FOUND['folder'], FOUND['how'] = addin_folder(app)
        folder = FOUND['folder']
        if folder not in sys.path:
            sys.path.insert(0, folder)
        for mod in ('router', 'templates'):
            sys.modules.pop(mod, None)
        spec = importlib.util.spec_from_file_location('cadtools_live_chambers', os.path.join(folder, 'cadtools.py'))
        ct = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(ct)
        ct._app, ct._ui = app, ui
        TPL = ct.TPL
        out['addin_version'] = getattr(ct, 'VERSION', None)
        doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
        _DOC[:] = [doc]
        out['intent'] = set_hybrid(adsk.fusion.Design.cast(app.activeProduct))
        des = adsk.fusion.Design.cast(app.activeProduct)
        root = des.rootComponent
        tbm = adsk.fusion.TemporaryBRepManager.get()
        P = lambda x, y, z: adsk.core.Point3D.create(x, y, z)

        def marker(p0, p1, name):
            s = root.sketches.add(root.xZConstructionPlane)
            s.name = name
            ln = s.sketchCurves.sketchLines.addByTwoPoints(s.modelToSketchSpace(P(*p0)), s.modelToSketchSpace(P(*p1)))
            ui.activeSelections.clear()
            ui.activeSelections.add(ln)
            return ln

        def comp_bodies(name):
            for i in range(root.occurrences.count):
                occ = root.occurrences.item(i)
                if occ.component.name == name:
                    c = occ.component
                    return {c.bRepBodies.item(k).name: c.bRepBodies.item(k).createForAssemblyContext(occ) for k in range(c.bRepBodies.count)}
            return {}

        def overlap(a, b):
            ca, cb = tbm.copy(a), tbm.copy(b)
            if not tbm.booleanOperation(ca, cb, adsk.fusion.BooleanTypes.IntersectionBooleanType):
                return 0.0
            return ca.volume

        def test(name, fn):
            try:
                r = fn()
                r['ok'] = all(v for k, v in r.items() if k.startswith('ok_'))
            except Exception:
                r = {'ok': False, 'error': traceback.format_exc()}
            out['tests'][name] = r

        pipe_id, wall = 2.5 * IN - 2 * 0.065 * IN, 0.065 * IN
        base = {'pipe_id_mm': pipe_id, 'wall_mm': wall, 'can_id_mm': 6 * IN, 'can_wall_mm': 0.06 * IN,
                'can_len_mm': 10 * IN, 'in_mm': 2 * IN, 'out_mm': 3 * IN, 'stub_mm': 2 * IN}

        def chamber(title, z, extra):
            data = dict(base, title=title, **extra)
            marker((0.0, 0.0, z), (5.0, 0.0, z), title + ' marker')
            res = ct.act_chamber(data)
            b = comp_bodies(title)
            cm = lambda k, d=0.0: (float(data.get(k, d)) / 10.0)
            lay = TPL.ext_chamber(cm('pipe_id_mm'), cm('wall_mm'), cm('can_id_mm'), cm('can_wall_mm'), cm('can_len_mm'),
                                  cm('in_mm'), cm('out_mm'), cm('stub_mm'), int(data.get('baffles', 0)), cm('baffle_hole_mm'), cm('can_wall_mm'))
            r = {'msg': res.get('msg'), 'bodies': sorted(b)}
            want = {title + ' shell': lay['shell'], title + ' inlet tube': lay['inlet'], title + ' outlet tube': lay['outlet']}
            for i, sec in enumerate(lay['baffles']):
                want['%s baffle %d' % (title, i + 1)] = sec
            r['ok_bodies'] = set(want) <= set(b)
            vols = {}
            for n, sec in want.items():
                got, exp = (b[n].volume if n in b else None), TPL.revolved_volume(sec)
                vols[n] = [got, exp]
                r['ok_vol_' + n.replace(title + ' ', '').replace(' ', '_')] = got is not None and abs(got - exp) < 2e-3 * exp
            r['volumes_cm3'] = vols
            tin, tout = b.get(title + ' inlet tube'), b.get(title + ' outlet tube')
            if tin and tout:
                r['tube_overlap'] = overlap(tin, tout)
                r['ok_tubes_apart'] = r['tube_overlap'] < 1e-4
            for i in range(len(lay['baffles'])):
                bf = b.get('%s baffle %d' % (title, i + 1))
                if bf:
                    for t in (tin, tout):
                        if t:
                            r['ok_baffle%d_clear_of_%s' % (i + 1, t.name.split()[-2])] = overlap(bf, t) < 1e-4
                    sh = b.get(title + ' shell')
                    if sh:
                        r['ok_baffle%d_fits_the_bore' % (i + 1)] = overlap(bf, sh) < 1e-4
            # the gas (the cavity round the tubes): the shell's bore, less what the extended tubes take of it over their
            # outside, less each baffle's share of the bore (measured in Fusion: the baffle body against a bore cylinder)
            Rc, Lc = cm('can_id_mm') / 2.0, cm('can_len_mm')
            inside = math.pi * Rc * Rc * Lc
            od = cm('pipe_id_mm') + 2 * cm('wall_mm')
            fill = math.pi / 4 * od ** 2 * (cm('in_mm') + cm('out_mm'))
            for i in range(len(lay['baffles'])):
                bf = b.get('%s baffle %d' % (title, i + 1))
                if bf:
                    bore = tbm.createCylinderOrCone(adsk.core.Point3D.create(cm('can_wall_mm'), 0, z), Rc,
                                                    adsk.core.Point3D.create(cm('can_wall_mm') + Lc, 0, z), Rc)
                    fill += overlap(bf, bore)
            rep = res['items'][0]['chamber']['gas_cm3']
            r['gas_reported'], r['gas_check'] = rep, inside - fill
            r['ok_gas'] = abs(rep - (inside - fill)) < 1e-4 * inside
            r['ok_reported'] = bool(res.get('ok'))
            return r

        test('chamber', lambda: chamber('Chamber A', 0.0, {}))
        test('baffled', lambda: chamber('Chamber B', 40.0, {'baffles': 2, 'baffle_hole_mm': 1.5 * IN}))

        def t_rev():
            title = 'Reverse case'
            data = dict(base, title=title, case_w_mm=9 * IN, case_h_mm=4.5 * IN, can_len_mm=12 * IN, in_mm=4 * IN,
                        spacing_mm=3.5 * IN)
            marker((0.0, 0.0, 80.0), (5.0, 0.0, 80.0), title + ' marker')
            res = ct.act_revchamber(data)
            b = comp_bodies(title)
            r = {'msg': res.get('msg'), 'bodies': sorted(b)}
            case, tin, tout = b.get(title + ' case'), b.get(title + ' inlet tube'), b.get(title + ' outlet tube')
            r['ok_bodies'] = bool(case and tin and tout)
            W, H, cw, L = 9 * 2.54, 4.5 * 2.54, 0.06 * 2.54, 12 * 2.54
            od, pid = 2.5 * 2.54, pipe_id / 10.0
            area = lambda w, h: math.pi * h * h / 4.0 + (w - h) * h
            hole_r = od / 2.0 + 0.025
            shell = area(W + 2 * cw, H + 2 * cw) * (L + 2 * cw) - area(W, H) * L - 2 * math.pi * hole_r ** 2 * cw
            if case:
                r['case_volume'], r['case_volume_want'] = case.volume, shell
                r['ok_case_volume'] = abs(case.volume - shell) < 2e-3 * shell
            tube = math.pi / 4 * (od ** 2 - pid ** 2) * (2 * 2.54 + cw + 4 * 2.54)
            for t in (tin, tout):
                if t:
                    r['ok_vol_' + t.name.split()[-2]] = abs(t.volume - tube) < 2e-3 * tube
                    r[t.name.split()[-2] + '_volume'] = [t.volume, tube]
                    if case:
                        r['ok_%s_through_plate' % t.name.split()[-2]] = overlap(t, case) < 1e-3
            if tin and tout:
                r['ok_tubes_apart'] = overlap(tin, tout) < 1e-4
            gas = area(W, H) * L - 2 * math.pi * (od / 2.0) ** 2 * 4 * 2.54
            r['gas_reported'], r['gas_check'] = res['items'][0]['chamber']['gas_cm3'], gas
            r['ok_gas'] = abs(r['gas_reported'] - gas) < 1e-6 * gas
            r['ok_reported'] = bool(res.get('ok'))
            return r

        test('rev', t_rev)
        try:
            app.activeViewport.fit()
            out['screenshot'] = None
        except Exception:
            pass
        out['ok'] = all(t.get('ok') for t in out['tests'].values())
    except Exception:
        out['error'] = traceback.format_exc()
    finally:
        if doc is not None and not os.environ.get('ET_KEEP_DOC'):
            try:
                doc.close(False)
            except Exception:
                pass
    _close_doc()
    txt, path = write_results(out_lines(out), ('Add-in loaded from %s (found through %s).' % (FOUND['folder'], FOUND['how']))
                              if FOUND.get('folder') else '')
    print(txt)
    print('Result file: ' + path)
    _DONE[0] = txt
    return txt


if __name__ == '__main__':
    run()
