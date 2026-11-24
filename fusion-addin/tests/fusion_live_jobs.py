"""LIVE CHECK: jobs, Stop, the one-undo build command and a document switch (add-in 4.26.0).

HOW TO RUN IT (no programming needed)
  1. Fusion needs every script in a folder of the same name: this file must sit in a folder called fusion_live_jobs.
     The easy way: run  python3 fusion-addin/tests/layout_live_scripts.py  (or follow fusion-addin/FIRST_RUN.md, step
     5, which does it by hand in Fusion's Scripts and Add-Ins dialog).
  2. In Fusion: Utilities > Add-Ins > Scripts and Add-Ins, Scripts tab, pick fusion_live_jobs, press Run. Save your
     work first: the script opens its own throw-away design and closes it without saving.
  3. The script returns at once and keeps working in the background for about a minute or two. Do not click in Fusion
     meanwhile. Then open the result file named in the message (et_live_jobs.txt in your temp folder; on Windows type
     %TEMP% in the Explorer address bar). Each line says PASS or FAIL; the last line says ALL PASS or SOME FAIL.
     Running it again within 10 minutes only shows the last result again; delete the result file to run a new test.
  4. When it has finished, stop it in the Scripts and Add-Ins dialog (it stays loaded so it can report; it does not end
     itself, so a second Run never starts the test over by accident).

WHAT IT DOES, in a throw-away design set to Hybrid: a box wall as the keep-out, marker lines either side of it, then,
from the installed add-in's own cadtools.py (found through Fusion's list of add-ins by the add-in's id, else in the
standard add-in folders), loaded fresh with the Python router forced so the search takes seconds:
  1. the old one-shot route (cadtools.act_route), for reference;
  2. the same route as a job (what the panel's hostCall does), its building steps run through a hidden command (the
     round-two one-undo path) from this script's own custom event, while a heartbeat event measures how free Fusion's
     main thread stays;
  3. a two-primary header as a job, stopped right after its first tube was built: that tube must exist before the Stop
     and be gone after it (bodies, components and timeline counted);
  4. a route as a job, with a second design opened while it searches: the job must end with "ended_by: document" and
     build nothing into either design.
Not checked here: the undo list itself (count Ctrl+Z by hand, FIRST_RUN.md), the panel path, the Rust core, Mac."""
import importlib.util
import json
import os
import re
import sys
import tempfile
import threading
import time
import traceback

import adsk
import adsk.core
import adsk.fusion

NAME = 'et_live_jobs'
OUT = os.path.join(tempfile.gettempdir(), NAME + '.txt')
EV_JOB, EV_BEAT, EV_OPEN = 'exhaustTunerLiveJobs', 'exhaustTunerLiveBeat', 'exhaustTunerLiveOpen'
LIVE_CMD_ID = 'exhaustTunerLiveBuildStep'
S = {}          # state kept while the script stays loaded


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


def _load(app, ui):
    os.environ['EXHAUST_TUNER_PURE_PYTHON'] = '1'
    folder, how = addin_folder(app)
    S['folder_note'] = 'Add-in loaded from %s (found through %s).' % (folder, how)
    if folder not in sys.path:
        sys.path.insert(0, folder)
    for mod in ('native', 'router', 'templates', 'printsplit', 'jobs', 'releasecheck', 'persist', 'bendfiles', 'jig',
                'chargeroute', 'turbomani', 'hostrun', 'roundcheck', 'merge', 'hangers', 'mounts', 'tubecfd', 'foamrun'):
        sys.modules.pop(mod, None)
    spec = importlib.util.spec_from_file_location('cadtools_live_jobs', os.path.join(folder, 'cadtools.py'))
    ct = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ct)
    ct._app, ct._ui, ct._handlers = app, ui, S['handlers']
    ct.HOST_EVENT_ID = EV_JOB          # this script's own event: the running add-in's handler must not take our chunks
    ct.BUILD_CMD_ID = LIVE_CMD_ID      # and its own hidden build command (never the running add-in's)
    return ct


class _Handler(adsk.core.CustomEventHandler):
    def __init__(self, fn):
        super().__init__()
        self.fn = fn

    def notify(self, args):
        try:
            self.fn(args)
        except Exception:
            S.setdefault('errors', []).append(traceback.format_exc())


def _norm(res):
    r = json.loads(json.dumps(res))
    if isinstance(r.get('msg'), str):
        r['msg'] = re.sub(r' \d+ s, ', ' N s, ', r['msg'])
    return r


def _counts(root, des):
    bodies = root.bRepBodies.count
    for i in range(root.allOccurrences.count):
        bodies += root.allOccurrences.item(i).component.bRepBodies.count
    try:
        tl = des.timeline.count
    except Exception:
        tl = None
    return {'components': root.occurrences.count, 'bodies': bodies, 'timeline': tl}


def _report():
    lines = []
    ok = lambda c, m: lines.append(('PASS ' if c else 'FAIL ') + m)
    ok(S.get('intent') in ('hybrid', 'n/a'), 'the test design is Hybrid (it says: %s)' % S.get('intent'))
    sync, job, stop = S.get('sync'), S.get('job'), S.get('stop')
    ok(job is not None and _norm(job) == _norm(sync), 'the job answered exactly what the one-shot route did')
    steps = [e.get('step') or e.get('model') for e in S.get('events', [])]
    ok(steps[:1] == ['Reading the scan…'] and 'Done.' in steps, 'progress lines in order: %s ... %s' % (steps[:3], steps[-2:]))
    beats = S.get('late', [])
    worst = max(beats) if beats else None
    ok(beats and worst < 2.0, 'heartbeats while the job ran: %d, the latest %.2f s late (limit 2 s)' % (len(beats), worst or -1))
    cmd = S.get('cmd') or {}
    ok(cmd.get('steps', 0) > 0 and cmd.get('direct', 1) == 0,
       'building steps ran inside the hidden command: %d, outside it: %d (each command is one undo step)' % (
           cmd.get('steps', 0), cmd.get('direct', -1)))
    b, mid, a = S.get('before_stop'), S.get('mid_stop'), S.get('after_stop')
    ok(b and mid and mid['bodies'] > b['bodies'], 'Stop: a tube was built before the Stop (bodies %s -> %s)' % (
        (b or {}).get('bodies'), (mid or {}).get('bodies')))
    ok(stop is not None and stop.get('stopped') and a == b,
       'Stop: "%s"; after it everything is as before the job (before %s, after %s)' % ((stop or {}).get('msg'), b, a))
    sw = S.get('switch') or {}
    ok(sw.get('ended_by') == 'document' and S.get('switch_built') == 0,
       'second design opened during a job: ended_by %s, "%s"; pieces built %s' % (
           sw.get('ended_by'), (sw.get('msg') or '')[:120], S.get('switch_built')))
    ok(not S.get('doevents'), 'adsk.doEvents was not called (%d)' % len(S.get('doevents', [])))
    ok(not S.get('errors'), 'no handler errors%s' % (': ' + S['errors'][0][:300] if S.get('errors') else ''))
    ok('ct' in S and not S['ct'].RUNNER.violations, 'no job chunk ran off the main thread')
    return write_results(lines, S.get('folder_note', ''))


def _finish():
    if S.get('finished'):
        return
    S['finished'] = True
    app = adsk.core.Application.get()
    S['beating'] = False
    ct = S.get('ct')
    if ct is not None:
        S['cmd'] = dict(ct._CMD) if hasattr(ct, '_CMD') else {}
        try:
            for ev, h in list(getattr(ct, '_doc_hooks', [])):
                ev.remove(h)
        except Exception:
            pass
        try:
            cd = app.userInterface.commandDefinitions.itemById(LIVE_CMD_ID)
            if cd:
                cd.deleteMe()
        except Exception:
            pass
    for ev in (EV_JOB, EV_BEAT, EV_OPEN):
        try:
            app.unregisterCustomEvent(ev)
        except Exception:
            pass
    for d in (S.get('doc2'), S.get('doc')):
        try:
            if d is not None and d.isValid:
                d.close(False)
        except Exception:
            pass
    adsk.doEvents = S.get('real_doevents', adsk.doEvents)
    S['txt'], path = _report()
    print(S['txt'])
    print('Result file: ' + path)
    # no adsk.terminate(): the script stays loaded, so running it again shows this result instead of a new test


def run(_context=None):
    if S.get('started'):
        if S.get('txt'):
            print(S['txt'])
            return S['txt']
        return 'Still running: wait, then open %s.' % OUT
    last = recent_result()
    if last is not None:
        print(last)
        print('(This is the last result, from %s. Delete that file to run the test again.)' % OUT)
        return last
    S['started'] = True
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write('RUNNING (started %s): wait for this file to end with ALL PASS or SOME FAIL.\n' % time.strftime('%H:%M:%S'))
    app = adsk.core.Application.get()
    ui = app.userInterface
    S['handlers'] = []
    try:
        adsk.autoTerminate(False)
        S['real_doevents'] = adsk.doEvents
        S['doevents'] = []
        adsk.doEvents = lambda: S['doevents'].append(time.time())
        ct = S['ct'] = _load(app, ui)
        S['doc'] = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
        des = adsk.fusion.Design.cast(app.activeProduct)
        S['intent'] = set_hybrid(des)
        root = des.rootComponent
        tbm = adsk.fusion.TemporaryBRepManager.get()
        box = tbm.createBox(adsk.core.OrientedBoundingBox3D.create(adsk.core.Point3D.create(22, 0, 0), adsk.core.Vector3D.create(1, 0, 0),
                                                                   adsk.core.Vector3D.create(0, 1, 0), 4, 30, 30))
        bf = root.features.baseFeatures.add()
        bf.startEdit()
        root.bRepBodies.add(box, bf)
        bf.finishEdit()
        wall = root.bRepBodies.item(root.bRepBodies.count - 1)
        wall.name = 'Wall'
        sk = root.sketches.add(root.xYConstructionPlane)
        P = adsk.core.Point3D.create
        L = sk.sketchCurves.sketchLines
        a = L.addByTwoPoints(P(0, 0, 0), P(2, 0, 0))
        b = L.addByTwoPoints(P(45, 2, 0), P(47, 2, 0))
        # the header for the Stop check: two port markers and a collector marker, clear of the wall
        h1 = L.addByTwoPoints(P(0, 40, 0), P(2, 40, 0))
        h2 = L.addByTwoPoints(P(0, 48, 0), P(2, 48, 0))
        hc = L.addByTwoPoints(P(30, 44, -10), P(30, 44, -12))
        ui.activeSelections.clear()
        ui.activeSelections.add(wall)
        ct.act_set_keepouts({})
        data = {'mode': 'single', 'title': 'Live job pipe', 'od_mm': 50.8, 'wall_mm': 1.651, 'clr_mm': 76.2, 'gap_mm': 12.7, 'time_s': 20}
        hdr = {'mode': 'header', 'title': 'Live stop header', 'od_mm': 41.28, 'wall_mm': 1.651, 'clr_mm': 63.5,
               'gap_mm': 12.7, 'target_mm': 600.0, 'collector_len_mm': 100.0, 'collector_out_mm': 63.5, 'time_s': 20}

        def select(*ents):
            ui.activeSelections.clear()
            for e in ents:
                ui.activeSelections.add(e)
        select(a, b)
        S['sync'] = ct.act_route(dict(data, title='Live sync pipe'))
        # the job's event: run its chunks the way the add-in's own handler does
        ev = app.registerCustomEvent(EV_JOB)
        hj = _Handler(lambda args: ct.host_event_notify())
        ev.add(hj)
        S['handlers'].append(hj)
        evb = app.registerCustomEvent(EV_BEAT)
        hb = _Handler(lambda args: S.setdefault('late', []).append(time.time() - float(args.additionalInfo)) if S.get('beating') else None)
        evb.add(hb)
        S['handlers'].append(hb)
        # the second design is opened from its own event, never from inside a building step (a command)
        evo = app.registerCustomEvent(EV_OPEN)
        ho = _Handler(lambda args: S.__setitem__('doc2', app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)))
        evo.add(ho)
        S['handlers'].append(ho)
        if hasattr(ct, '_make_build_command'):
            ct._make_build_command(ui)          # the one-undo path, under this script's own command id
        if hasattr(ct, '_connect_document_events'):
            ct._connect_document_events(app)

        def beat():
            while S.get('beating'):
                app.fireCustomEvent(EV_BEAT, repr(time.time()))
                time.sleep(0.1)
        S['beating'] = True
        threading.Thread(target=beat, daemon=True).start()
        S['events'] = []

        def start_job(jid, job_data, emit, done):
            doc = app.activeDocument
            guard = (lambda: ct._doc_guard(doc)) if hasattr(ct, '_doc_guard') else None
            ct.RUNNER.start(jid, lambda ctx: ct._route_job(job_data, ctx), emit, done, guard=guard,
                            meta={'doc': doc, 'action': 'route'})

        def after_switch(r):
            S['switch'] = r
            S['switch_built'] = sum(1 for e in S.get('switch_events', []) if e.get('event') == 'done')
            _finish()             # closes the second design too

        def switch_test():
            select(a, b)
            S['switch_events'] = []
            opened = {'done': False}

            def emit(e):
                S['switch_events'].append(e)
                if not opened['done'] and (e.get('step') or '').startswith('Routing'):
                    opened['done'] = True
                    app.fireCustomEvent(EV_OPEN, '')
            start_job('live-switch', dict(data, title='Live switch pipe'), emit, after_switch)

        def after_stop(r):
            S['stop'] = r
            S['after_stop'] = _counts(root, des)
            switch_test()

        def stop_test():
            select(h1, h2, hc)
            S['before_stop'] = _counts(root, des)
            stopped = {'done': False}

            def emit(e):
                if not stopped['done'] and e.get('event') == 'done' and e.get('count') == 1:
                    stopped['done'] = True
                    S['mid_stop'] = _counts(root, des)        # the first primary is built now
                    ct.RUNNER.cancel('live-stop')
            start_job('live-stop', hdr, emit, after_stop)

        def after_job(res):
            S['job'] = _norm(dict(res, msg=res.get('msg', '').replace('live job pipe', 'live sync pipe')))
            S['sync'] = _norm(S['sync'])
            stop_test()
        select(a, b)
        start_job('live-job', dict(data, title='Live sync pipe'), S['events'].append, after_job)
        msg = 'Started. Wait a minute or two without clicking in Fusion, then open %s.' % OUT
        print(msg)
        return msg
    except Exception:
        S.setdefault('errors', []).append(traceback.format_exc())
        _finish()
        return S.get('txt')
