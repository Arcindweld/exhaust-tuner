"""LIVE CHECK: jobs, Stop, the one-undo build command and a document switch (add-in 4.27.0).

HOW TO RUN IT (no programming needed)
  1. Fusion needs every script in a folder of the same name: this file must sit in a folder called fusion_live_jobs.
     The easy way: run  python3 fusion-addin/tests/layout_live_scripts.py  (or follow fusion-addin/FIRST_RUN.md, step
     5, which does it by hand in Fusion's Scripts and Add-Ins dialog).
  2. In Fusion: Utilities > Add-Ins > Scripts and Add-Ins, Scripts tab, pick fusion_live_jobs, press Run. Save your
     work first: the script opens its own throw-away designs.
  3. The script returns after a few seconds and keeps working in the background for a minute or two. Do not click in
     Fusion meanwhile. Then open the result file named in the message (et_live_jobs.txt in your temp folder; on Windows
     type %TEMP% in the Explorer address bar). Each line says PASS or FAIL; the last line says ALL PASS or SOME FAIL.
     Running it again within 10 minutes only shows the last result again; delete the result file to run a new test.
  4. When the result file says FINISHED, stop the script in the Scripts and Add-Ins dialog: Stop closes the test design
     (without saving). The script never closes or opens a design from one of its events: that is what crashed Fusion
     after the 4.26.1 run (a document opened from a custom event about five seconds after the test had closed its own
     designs).

WHAT IT DOES, in a throw-away design set to Hybrid: a box wall as the keep-out, marker lines either side of it, then,
from the installed add-in's own cadtools.py (found through Fusion's list of add-ins by the add-in's id, else in the
standard add-in folders), loaded fresh with the Python router forced so the search takes seconds:
  1. (while Run is pressed) a route as a job, with a second design opened while it reads the scan: the job must end with
     "ended_by: document" and build nothing. The second design is opened from the script's own Run, never from an
     event (opening a document from a custom event is what crashed Fusion), and closed there again;
  2. the old one-shot route (cadtools.act_route), for reference;
  3. the same route as a job (what the panel's hostCall does), its building steps run through a hidden command (the
     round-two one-undo path) from this script's own custom event, while a heartbeat event measures how free Fusion's
     main thread stays;
  4. a two-primary header as a job, stopped right after its first tube was built: that tube must exist before the Stop
     and be gone after it (bodies, components and timeline counted).
Hygiene (round three): every event id carries a token made for this run, so a second run never gets the first run's
events; every event handler checks a "finished" flag first and does nothing once the test has reached its end. The end
of the test is reached inside an event (and probably inside the hidden command), so there only the flag is set, the
heartbeat and jobs stopped and the result written: nothing registered is removed and no document touched from inside
an event or a command. stop() (the main path) removes every handler, unregisters every event, deletes the hidden
command, then closes the test design, and appends one "AFTER STOP: PASS/FAIL" line to the result file (that line
appears only after Stop).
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
S = {}          # state kept while the script stays loaded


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


def _ids(token):
    """This run's own custom event ids and hidden command id: a second run (or a run after Stop) has another token, so
    it can never receive the first run's events, whatever was left registered."""
    return {'job': 'exhaustTunerLiveJobs_' + token, 'beat': 'exhaustTunerLiveBeat_' + token,
            'cmd': 'exhaustTunerLiveBuildStep_' + token}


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
    ct.HOST_EVENT_ID = S['ids']['job']      # this run's own event: the running add-in's handler must not take our chunks
    ct.BUILD_CMD_ID = S['ids']['cmd']       # and its own hidden build command (never the running add-in's)
    return ct


class _Handler(adsk.core.CustomEventHandler):
    """A custom-event handler of this run. First thing: once the test has reached its clean-up (or this handler belongs
    to an earlier run), it does nothing at all."""

    def __init__(self, fn, token):
        super().__init__()
        self.fn, self.token = fn, token

    def notify(self, args):
        if S.get('finished') or self.token != S.get('token'):
            return
        try:
            self.fn(args)
        except Exception:
            S.setdefault('errors', []).append(traceback.format_exc())


def _hook(app, eid, fn):
    """Register this run's custom event eid with a handler running fn; kept so the clean-up can undo it."""
    ev = app.registerCustomEvent(eid)
    h = _Handler(fn, S['token'])
    ev.add(h)
    S['handlers'].append(h)
    S['hooks'].append((eid, ev, h))
    return ev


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
    sw = S.get('switch') or {}
    ok(sw.get('ended_by') == 'document' and S.get('switch_built') == 0,
       'second design opened during a job (from the script\'s own Run, not from an event): ended_by %s, by %s, "%s"; pieces built %s' % (
           sw.get('ended_by'), S.get('switch_how'), (sw.get('msg') or '')[:120], S.get('switch_built')))
    ok(S.get('back_active'), 'the test design was made active again from Run, and the second design closed from Run')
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
    ok(not S.get('doevents'), 'adsk.doEvents was not called by the add-in (%d)' % len(S.get('doevents', [])))
    ok(not S.get('errors'), 'no handler errors%s' % (': ' + S['errors'][0][:300] if S.get('errors') else ''))
    ok('ct' in S and not S['ct'].RUNNER.violations, 'no job chunk ran off the main thread')
    ok(S.get('finished') and S.get('hooks_made'),
       'clean-up from the event path: the finished flag is set (every handler of this run now returns at once), the '
       'heartbeat stopped, no job left, the hidden command no longer used; nothing registered was removed from inside an '
       'event and no design was opened or closed from one. The %d events, their handlers, the hidden command and the '
       'document hooks are removed when you stop the script' % len(S.get('hooks_made', [])))
    if S.get('stopped_early'):
        lines.append('FAIL the script was stopped before the test had finished')
    lines.append('   The test design stays open (unsaved) until you stop this script in the Scripts and Add-Ins dialog; '
                 'Stop closes it without saving.')
    return write_results(lines, S.get('folder_note', ''))


def _quiesce():
    """The part of the clean-up that is safe INSIDE an event (the end of the test is reached from a job's done callback,
    inside this run's custom event and very likely inside the hidden build command's own execute handler): set the
    finished flag (every handler of this run now returns at once), stop the heartbeat thread, end any job still running,
    stop the add-in copy from using the hidden command for any further chunk, give adsk.doEvents back. Nothing
    registered is removed here (no handler removed, no event unregistered, no command definition deleted, no document
    hook taken off) and no document is touched: that is _teardown's, on the main path (stop, or run's own error path).
    Safe to call twice."""
    S['finished'] = True
    S['beating'] = False
    t = S.get('beat_thread')
    if t is not None and t is not threading.current_thread():
        t.join(1.0)
    ct = S.get('ct')
    if ct is not None:
        try:
            ct.RUNNER.drain(None, timeout=3.0)
        except Exception:
            pass
        if 'cmd' not in S:
            S['cmd'] = dict(ct._CMD) if hasattr(ct, '_CMD') else {}
        try:
            ct._CMD['def'] = None
            ct._CMD['pending'] = None
        except Exception:
            pass
    if S.get('real_doevents') is not None:
        adsk.doEvents = S['real_doevents']


def _teardown():
    """Remove everything this run registered, ONLY from the main path (stop(), or run()'s own error path), never from
    inside an event or a command: the add-in copy's document hooks, every custom-event handler and its event, the hidden
    command definition. Returns (events unregistered, events made, command gone, document hooks left). Never touches a
    document. Safe to call twice."""
    _quiesce()
    app = adsk.core.Application.get()
    ct = S.get('ct')
    left = 0
    if ct is not None:
        for ev, h in list(getattr(ct, '_doc_hooks', [])):
            try:
                ev.remove(h)
            except Exception:
                pass
        try:
            del ct._doc_hooks[:]
            left = len(ct._doc_hooks)
        except Exception:
            pass
    n = 0
    for eid, ev, h in list(S.get('hooks', [])):
        try:
            ev.remove(h)
        except Exception:
            pass
        try:
            app.unregisterCustomEvent(eid)
            n += 1
        except Exception:
            pass
    S['unhooked'] = S.get('unhooked', 0) + n
    S['hooks'] = []
    gone = True
    try:
        cds = app.userInterface.commandDefinitions
        cd = cds.itemById(S.get('ids', {}).get('cmd', ''))
        if cd:
            cd.deleteMe()
        gone = not cds.itemById(S.get('ids', {}).get('cmd', ''))
    except Exception:
        pass
    return S['unhooked'], len(S.get('hooks_made', [])), gone, left


def _close_docs():
    """Close the test designs without saving. Only from run() and stop() (the main path), never from an event, and
    only after _teardown() has removed every handler."""
    for k in ('doc2', 'doc'):
        d = S.get(k)
        S[k] = None
        try:
            if d is not None and d.isValid:
                d.close(False)
        except Exception:
            pass


def _finish():
    """The last step of the test, reached from a job's done callback, i.e. INSIDE this run's custom event (and very
    likely inside the hidden build command's execute): only _quiesce() (nothing registered is removed, no document is
    touched), then the result file, whose last line tells the owner to stop the script."""
    if S.get('reported'):
        return
    _quiesce()
    S['reported'] = True
    S['txt'], path = _report()
    try:
        with open(OUT, 'a', encoding='utf-8') as fh:
            fh.write('\nNOW STOP THIS SCRIPT (Scripts and Add-Ins dialog, fusion_live_jobs, Stop): Stop removes its events, '
                     'their handlers and its hidden command, closes the test design without saving, and adds one more '
                     'line here saying whether everything was removed.\n')
    except Exception:
        pass
    print(S['txt'])
    print('Result file: ' + path)


def stop(_context=None):
    """Script.stop(), on the main path: the result if the test had not finished, then _teardown() (every handler
    removed, every event unregistered, the hidden command deleted, the document hooks taken off), then the test designs
    closed. After that it appends ONE line to the result file, "AFTER STOP: PASS ..." or "AFTER STOP: FAIL ...", saying
    whether everything was removed; that line appears only after Stop."""
    if S.get('started') and not S.get('reported'):
        S['stopped_early'] = True
        try:
            _finish()
        except Exception:
            pass
    n, made, gone, left = _teardown()
    _close_docs()
    if S.get('started') and not S.get('stop_line'):
        S['stop_line'] = True
        good = n == made and made > 0 and gone and not left
        try:
            with open(OUT, 'a', encoding='utf-8') as fh:
                fh.write('AFTER STOP: %s %d of %d events unregistered with their handlers, hidden command %s, %d document '
                         'hooks left, test design closed\n' % ('PASS' if good else 'FAIL', n, made,
                                                               'deleted' if gone else 'STILL THERE', left))
        except Exception:
            pass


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
    S.clear()
    S['started'] = True
    S['token'] = '%x%04x' % (int(time.time() * 1000), os.getpid() & 0xffff)
    S['ids'] = _ids(S['token'])
    S['hooks'], S['hooks_made'], S['handlers'] = [], [], []
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write('RUNNING (started %s): wait for this file to end with ALL PASS or SOME FAIL.\n' % time.strftime('%H:%M:%S'))
    app = adsk.core.Application.get()
    ui = app.userInterface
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

        def select(*ents):
            ui.activeSelections.clear()
            for e in ents:
                ui.activeSelections.add(e)
        select(wall)
        ct.act_set_keepouts({})
        data = {'mode': 'single', 'title': 'Live job pipe', 'od_mm': 50.8, 'wall_mm': 1.651, 'clr_mm': 76.2, 'gap_mm': 12.7, 'time_s': 20}
        hdr = {'mode': 'header', 'title': 'Live stop header', 'od_mm': 41.28, 'wall_mm': 1.651, 'clr_mm': 63.5,
               'gap_mm': 12.7, 'target_mm': 600.0, 'collector_len_mm': 100.0, 'collector_out_mm': 63.5, 'time_s': 20}
        # the job's event: run its chunks the way the add-in's own handler does
        _hook(app, S['ids']['job'], lambda args: ct.host_event_notify())
        _hook(app, S['ids']['beat'], lambda args: S.setdefault('late', []).append(time.time() - float(args.additionalInfo))
              if S.get('beating') else None)
        S['hooks_made'] = [x[0] for x in S['hooks']]
        if hasattr(ct, '_connect_document_events'):
            ct._connect_document_events(app)

        def start_job(jid, job_data, emit, done):
            doc = app.activeDocument
            guard = (lambda: ct._doc_guard(doc)) if hasattr(ct, '_doc_guard') else None
            ct.RUNNER.start(jid, lambda ctx: ct._route_job(job_data, ctx), emit, done, guard=guard,
                            meta={'doc': doc, 'action': 'route'})

        # 1. the second design during a job, all from Run (the main path), BEFORE the hidden build command exists, so
        # the job's next chunk can be run here directly if Fusion's document events did not end it already
        select(a, b)
        S['switch_events'] = []
        start_job('live-switch', dict(data, title='Live switch pipe'), S['switch_events'].append,
                  lambda r: S.__setitem__('switch', r))
        S['doc2'] = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
        if S.get('switch') is not None:
            S['switch_how'] = "Fusion's document events while the second design opened"
        else:
            ct.host_event_notify()            # the job's next chunk: its guard sees another design active and ends it
            S['switch_how'] = 'the job\'s guard at its next chunk' if S.get('switch') is not None else 'nothing (it went on)'
        S['switch_built'] = sum(1 for e in S['switch_events'] if e.get('event') == 'done')
        d2 = S.get('doc2')
        S['doc2'] = None
        try:
            d2.close(False)
        except Exception:
            pass
        try:
            if app.activeDocument != S['doc']:
                S['doc'].activate()
        except Exception:
            pass
        S['back_active'] = app.activeDocument == S['doc']

        # 2. the one-shot route, for reference
        select(a, b)
        S['sync'] = ct.act_route(dict(data, title='Live sync pipe'))
        if hasattr(ct, '_make_build_command'):
            ct._make_build_command(ui)          # the one-undo path, under this run's own command id

        def beat():
            while S.get('beating') and not S.get('finished'):
                try:
                    app.fireCustomEvent(S['ids']['beat'], repr(time.time()))
                except Exception:
                    break
                time.sleep(0.1)
        S['beating'] = True
        S['beat_thread'] = threading.Thread(target=beat, daemon=True)
        S['beat_thread'].start()
        S['events'] = []

        def after_stop(r):
            S['stop'] = r
            S['after_stop'] = _counts(root, des)
            _finish()                         # cleans up and writes the result; no document is touched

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
        # 3. the same route as a job, then 4. the Stop check, from this run's own events
        select(a, b)
        start_job('live-job', dict(data, title='Live sync pipe'), S['events'].append, after_job)
        msg = 'Started. Wait a minute or two without clicking in Fusion, then open %s. When it says FINISHED, stop this script.' % OUT
        print(msg)
        return msg
    except Exception:
        S.setdefault('errors', []).append(traceback.format_exc())
        _finish()
        _teardown()                          # on the main path (run's own error path): remove what was registered
        _close_docs()                        # then close the test designs
        return S.get('txt')
