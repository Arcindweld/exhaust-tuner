"""Live check of the freeze fix (jobs.py; docs/ADDIN_RELIABILITY_2026-11-23.md item 1). Run it as a Fusion script (or
through the Fusion MCP) TWICE: the first run starts the work and returns at once (the work goes on through a custom
event, which cannot fire while a script's run() holds the main thread); the second run prints the PASS/FAIL lines
(also written to et_live_jobs.txt in the temp folder).

In a throw-away design: a box keep-out (a solid wall) and two marker lines either side of it. Then, from the
installed add-in's own cadtools.py, loaded fresh with the Python router forced (EXHAUST_TUNER_PURE_PYTHON, so the
search takes seconds):
  1. the old synchronous route (cadtools.act_route), for reference;
  2. the same route as a job (cadtools.RUNNER.start, what the page's hostCall does), its chunks run from this script's
     own custom event; meanwhile a heartbeat thread fires a second custom event every 100 ms and records how late the
     main thread runs it (a blocked main thread shows up as a late heartbeat);
  3. the same route as a job again, stopped after its first progress line.
PASS when: the job's answer equals the synchronous one (the run time in the message aside); its progress lines came in
order and it finished; no heartbeat was later than 2 s while the worker searched (the main thread was free); Stop
ended the third job 'Stopped.' and left no component behind; adsk.doEvents was never called. The design is closed
without saving."""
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

OUT = os.path.join(tempfile.gettempdir(), 'et_live_jobs.txt')
EV_JOB, EV_BEAT = 'exhaustTunerLiveJobs', 'exhaustTunerLiveBeat'
S = {}          # state kept between the two runs (the script module stays loaded while autoTerminate is off)


def _load(app, ui):
    os.environ['EXHAUST_TUNER_PURE_PYTHON'] = '1'
    folder = os.path.join(os.environ['APPDATA'], 'Autodesk', 'Autodesk Fusion 360', 'API', 'AddIns', 'ExhaustTuner')
    if folder not in sys.path:
        sys.path.insert(0, folder)
    for mod in ('native', 'router', 'templates', 'printsplit', 'jobs', 'releasecheck', 'persist', 'bendfiles', 'jig',
                'chargeroute', 'turbomani', 'hostrun', 'roundcheck'):
        sys.modules.pop(mod, None)
    spec = importlib.util.spec_from_file_location('cadtools_live_jobs', os.path.join(folder, 'cadtools.py'))
    ct = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ct)
    ct._app, ct._ui = app, ui
    ct.HOST_EVENT_ID = EV_JOB          # this script's own event: the running add-in's handler must not take our chunks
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


def _report():
    lines = []
    ok = lambda c, m: lines.append(('PASS ' if c else 'FAIL ') + m)
    sync, job, stop = S.get('sync'), S.get('job'), S.get('stop')
    ok(job is not None and _norm(job) == _norm(sync), 'the job answered exactly what the synchronous route did')
    steps = [e.get('step') or e.get('model') for e in S.get('events', [])]
    ok(steps[:1] == ['Reading the scan…'] and 'Done.' in steps, 'progress lines in order: %s ... %s' % (steps[:3], steps[-2:]))
    beats = S.get('late', [])
    worst = max(beats) if beats else None
    ok(beats and worst < 2.0, 'heartbeats while the job ran: %d, the latest %.2f s late (limit 2 s)' % (len(beats), worst or -1))
    ok(stop is not None and stop.get('stopped') and S.get('comps_after_stop') == S.get('comps_before_stop'),
       'Stop: %s; components before %s, after %s' % ((stop or {}).get('msg'), S.get('comps_before_stop'), S.get('comps_after_stop')))
    ok(not S.get('doevents'), 'adsk.doEvents was not called (%d)' % len(S.get('doevents', [])))
    ok(not S.get('errors'), 'no handler errors%s' % (': ' + S['errors'][0][:300] if S.get('errors') else ''))
    ok(not S['ct'].RUNNER.violations, 'no job chunk ran off the main thread')
    txt = '\n'.join(lines + ['ALL PASS' if all(l.startswith('PASS') for l in lines) else 'SOME FAIL'])
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write(txt)
    return txt


def _finish():
    app = adsk.core.Application.get()
    S['beating'] = False
    for ev in (EV_JOB, EV_BEAT):
        try:
            app.unregisterCustomEvent(ev)
        except Exception:
            pass
    try:
        S['doc'].close(False)
    except Exception:
        pass
    adsk.doEvents = S.get('real_doevents', adsk.doEvents)
    S['txt'] = _report()
    adsk.terminate()


def run(_context=None):
    if S.get('started'):
        if S.get('txt'):
            print(S['txt'])
            return S['txt']
        return 'Still running: run the script again in a few seconds.'
    S['started'] = True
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
        root = des.rootComponent
        tbm = adsk.fusion.TemporaryBRepManager.get()
        box = tbm.createBox(adsk.core.OrientedBoundingBox3D.create(adsk.core.Point3D.create(22, 0, 0), adsk.core.Vector3D.create(1, 0, 0),
                                                                   adsk.core.Vector3D.create(0, 1, 0), 4, 30, 30))
        bf = root.features.baseFeatures.add()
        bf.startEdit()
        wall = root.bRepBodies.add(box, bf)
        bf.finishEdit()
        wall = root.bRepBodies.item(root.bRepBodies.count - 1)
        wall.name = 'Wall'
        sk = root.sketches.add(root.xYConstructionPlane)
        P = adsk.core.Point3D.create
        a = sk.sketchCurves.sketchLines.addByTwoPoints(P(0, 0, 0), P(2, 0, 0))
        b = sk.sketchCurves.sketchLines.addByTwoPoints(P(45, 2, 0), P(47, 2, 0))
        ui.activeSelections.clear()
        ui.activeSelections.add(wall)
        ct.act_set_keepouts({})
        data = {'mode': 'single', 'title': 'Live job pipe', 'od_mm': 50.8, 'wall_mm': 1.651, 'clr_mm': 76.2, 'gap_mm': 12.7, 'time_s': 20}

        def select_markers():
            ui.activeSelections.clear()
            ui.activeSelections.add(a)
            ui.activeSelections.add(b)
        select_markers()
        S['sync'] = ct.act_route(dict(data, title='Live sync pipe'))
        # the job's event: run its chunks the way the add-in's own handler does
        ev = app.registerCustomEvent(EV_JOB)
        hj = _Handler(lambda args: ct.host_event_notify())
        ev.add(hj)
        S['handlers'] = [hj]
        evb = app.registerCustomEvent(EV_BEAT)
        hb = _Handler(lambda args: S.setdefault('late', []).append(time.time() - float(args.additionalInfo)) if S.get('beating') else None)
        evb.add(hb)
        S['handlers'].append(hb)

        def beat():
            while S.get('beating'):
                app.fireCustomEvent(EV_BEAT, repr(time.time()))
                time.sleep(0.1)
        S['beating'] = True
        threading.Thread(target=beat, daemon=True).start()
        S['events'] = []

        def after_job(res):
            S['job'] = _norm(dict(res, msg=res.get('msg', '').replace('live job pipe', 'live sync pipe')))
            S['sync'] = _norm(S['sync'])
            # the third run: started, then stopped at its first line
            select_markers()
            S['comps_before_stop'] = root.occurrences.count
            stopped = {'done': False}

            def emit(e):
                if not stopped['done']:
                    stopped['done'] = True
                    ct.RUNNER.cancel('live-stop')

            def after_stop(r):
                S['stop'] = r
                S['comps_after_stop'] = root.occurrences.count
                _finish()
            ct.RUNNER.start('live-stop', lambda ctx: ct._route_job(dict(data, title='Live stop pipe'), ctx), emit, after_stop)
        select_markers()
        ct.RUNNER.start('live-job', lambda ctx: ct._route_job(dict(data, title='Live sync pipe'), ctx), S['events'].append, after_job)
        return 'Started: run the script again in about a minute to read the result (also in %s).' % OUT
    except Exception:
        S['errors'] = [traceback.format_exc()]
        _finish()
        print(S.get('txt'))
        return S.get('txt')
