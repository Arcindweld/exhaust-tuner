"""The freeze fix (jobs.py, docs/ADDIN_RELIABILITY_2026-11-23.md item 1), offline: a fake event queue stands in for
Fusion's custom event, and a small stand-in for the API records the thread of every call.
  - the runner: the job's own code runs only on the main thread, Compute runs in a worker thread, Steps split the
    main-thread work into one chunk per event, progress arrives in order, an error comes back as the page's answer,
    Stop during a Compute (the worker's next progress line raises) and between Steps both end the job cleanly with
    the job's own clean-up run;
  - cadtools' jobs through hostrun.host_call (the page's hostCall), pumped through cadtools.host_event_notify (what the
    custom event runs): auto-route (single and header modes), the tack jig and the clearance check give the same answer
    as the old synchronous action, every Fusion call they make is on the main thread, each tube or part is built in its
    own chunk, the panel gets hostEvent lines in order and one hostDone, the result comes back through hostChunk, and
    Stop by id removes the half-built component;
  - the pure modules the workers run import nothing from Fusion; _status no longer calls adsk.doEvents;
  - (round three) the stand-in behaves like live Fusion (tests/fusion_facts.py): every build and new component clears
    the selection, so each job must take the markers and bodies it works on from the selection it captured at its
    start; the markers and the clearance tube are read from the selection, not handed in.
   python3 tests/test_jobs.py"""
import json
import os
import re
import sys
import threading
import time
import types

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)
sys.path.insert(0, HERE)

FAILS = []


def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond:
        FAILS.append(msg)


adsk = types.ModuleType('adsk')
core = types.ModuleType('adsk.core')
fusion = types.ModuleType('adsk.fusion')
adsk.core, adsk.fusion = core, fusion
for n in ('HTMLEventHandler', 'CommandCreatedEventHandler', 'InputChangedEventHandler', 'CommandEventHandler', 'ApplicationEventHandler',
          'CustomEventHandler'):
    setattr(core, n, object)
DOEVENTS = []
adsk.doEvents = lambda: DOEVENTS.append(threading.get_ident())
sys.modules.update({'adsk': adsk, 'adsk.core': core, 'adsk.fusion': fusion})

import jobs as JB          # noqa: E402
import cadtools as CT      # noqa: E402
import fusion_facts as FF  # noqa: E402
import hostrun as HR       # noqa: E402
import router as RT        # noqa: E402
from test_chargeroute import box   # noqa: E402

MAIN = threading.get_ident()


# ================================================================ 1. the runner on its own, with a fake event queue
class Queue(object):
    """Fusion's custom event: post() queues a callable, pump() runs them one at a time on this (the main) thread."""

    def __init__(self):
        self.q, self.lock, self.ran = [], threading.Lock(), 0

    def post(self, fn):
        with self.lock:
            self.q.append(fn)

    def pump(self, until, timeout=60.0):
        t_end = time.time() + timeout
        while not until() and time.time() < t_end:
            with self.lock:
                fn = self.q.pop(0) if self.q else None
            if fn is None:
                time.sleep(0.002)
                continue
            self.ran += 1
            fn()
        return until()


def threads_of(rec):
    return set(t for t, _w in rec)


def sample_job(n, rec, cleanup, slow=0.0):
    def gen(ctx):
        rec.append((threading.get_ident(), 'start'))

        def compute(x):
            rec.append((threading.get_ident(), 'compute'))
            for k in range(int(slow * 100)):
                ctx.log('searching %d' % k)
                time.sleep(0.01)
            return [x * i for i in range(n)]
        plan = yield JB.Compute(compute, 3, label='planning')
        rec.append((threading.get_ident(), 'after compute'))
        try:
            for i, v in enumerate(plan):
                rec.append((threading.get_ident(), 'build %d' % i))
                yield JB.Step('built %d' % i, i + 1, n)
        except JB.Cancelled:
            cleanup.append(i)
            raise
        return {'ok': True, 'plan': plan}
    return gen


q = Queue()
runner = JB.Runner(q.post)
evs, rec, res, clean = [], [], [], []
runner.start('a', sample_job(4, rec, clean), evs.append, res.append)
ok(not res and q.pump(lambda: res), 'the job ends once its events are pumped')
ok(res[0] == {'ok': True, 'plan': [0, 3, 6, 9]}, 'its answer: %s' % res[0])
sync = JB.run_sync(sample_job(4, [], [])(JB.SyncCtx()))
ok(sync == res[0], 'run_sync gives the same answer: %s' % sync)
comp_threads = set(t for t, w in rec if w == 'compute')
main_threads = set(t for t, w in rec if w != 'compute')
ok(main_threads == {MAIN} and comp_threads and MAIN not in comp_threads,
   'the job runs on the main thread only, its Compute in a worker (%d worker thread)' % len(comp_threads))
ok([e.get('step') or e.get('model') for e in evs] == ['planning', 'built 0', 'built 1', 'built 2', 'built 3'],
   'progress in order: %s' % [e.get('step') or e.get('model') for e in evs])
ok([e.get('count') for e in evs[1:]] == [1, 2, 3, 4] and all(e.get('of') == 4 for e in evs[1:]), 'built k of n on each step')
ok(runner.jobs == {} and not runner.violations, 'the runner forgets the finished job; no chunk ran off the main thread')

# an error in the worker comes back as the page's answer, the same words dispatch gives
def bad_job(ctx):
    yield JB.Compute(lambda: (_ for _ in ()).throw(ValueError('Select two marker lines.')))
res2 = []
runner.start('b', bad_job, lambda e: None, res2.append)
q.pump(lambda: res2)
ok(res2 and res2[0] == {'ok': False, 'msg': 'Select two marker lines.'}, 'a ValueError in the worker: %s' % res2)
res3 = []
runner.start('c', lambda ctx: (_ for _ in ()).throw(ValueError('bad input')), lambda e: None, res3.append)
ok(res3 == [{'ok': False, 'msg': 'bad input'}], 'a job that fails before it starts answers at once: %s' % res3)

# Stop during the Compute: the worker's next progress line raises, the job ends 'Stopped.', no build chunk runs
rec4, res4, clean4, evs4 = [], [], [], []
runner.start('d', sample_job(4, rec4, clean4, slow=3.0), evs4.append, res4.append)
t0 = time.time()
q.pump(lambda: any((e.get('step') or '').startswith('searching 2') for e in evs4), timeout=10)
runner.cancel('d')
q.pump(lambda: res4, timeout=10)
ok(res4 and res4[0].get('stopped') and res4[0]['msg'] == 'Stopped.', 'Stop while the worker searches: %s' % res4)
ok(time.time() - t0 < 2.0 and not any(w.startswith('build') for _t, w in rec4),
   'it stopped within %.2f s of being asked (the search would take 3 s), before any build' % (time.time() - t0))

# Stop between builds: the job's clean-up runs where it waited, nothing more is built
rec5, res5, clean5, evs5 = [], [], [], []
runner.start('e', sample_job(6, rec5, clean5), evs5.append, res5.append)
q.pump(lambda: sum(1 for e in evs5 if e.get('event') == 'done') >= 2)
runner.cancel('e')
q.pump(lambda: res5)
built5 = [w for _t, w in rec5 if w.startswith('build')]
ok(res5 and res5[0].get('stopped') and clean5 == [1] and built5 == ['build 0', 'build 1'],
   'Stop after two builds: stopped, clean-up ran at build %s, built %s' % (clean5, built5))
ok(not runner.violations and runner.jobs == {}, 'no violations, no job left behind')


# ================================================================ 2. cadtools' jobs through hostCall
class Rec(object):
    """Records the thread of every Fusion-side call the jobs make."""

    def __init__(self):
        self.calls = []

    def hit(self, what):
        self.calls.append((threading.get_ident(), what))

    def off_main(self):
        """Calls made off the main thread, less fireCustomEvent: that one is made for workers (Autodesk's pattern)."""
        return [w for t, w in self.calls if t != MAIN and w != 'app.fireCustomEvent']

    def fired_off_main(self):
        return sum(1 for t, w in self.calls if t != MAIN and w == 'app.fireCustomEvent')


API = Rec()


class Guard(object):
    """A stand-in API object: every attribute read is recorded with its thread."""

    def __init__(self, _name, **attrs):
        object.__setattr__(self, '_n', _name)
        object.__setattr__(self, '_a', attrs)

    def __getattr__(self, k):
        API.hit(self._n + '.' + k)
        a = object.__getattribute__(self, '_a')
        if k in a:
            return a[k]
        raise AttributeError(k)


SENT = []          # what the panel got: (kind, payload)
FIRED = []


class Palette(object):
    isValid = True

    def sendInfoToHTML(self, kind, payload):
        API.hit('sendInfoToHTML')
        SENT.append((kind, payload))


PAL = Palette()
CT._ui = Guard('ui', palettes=Guard('palettes', itemById=lambda i: PAL), activeCommand='SelectCommand',
               activeSelections=FF.Selections())
SEL = CT._ui.activeSelections
CT._app = Guard('app', fireCustomEvent=lambda i, d: FIRED.append(threading.get_ident()), activeProduct=None,
                measureManager=Guard('measure', measureMinimumDistance=lambda a, b: types.SimpleNamespace(value=a.gap_to[b.name])))
HR._post = CT._host_post
HR.FUSION_JOBS.update({a: CT._job_starter(a) for a in CT.JOB_ACTIONS})

BUILT, COMPS, DROPPED = [], [], []


def fake_build(comp, r, name, od, wall, pbase):
    API.hit('build ' + name)
    FF.changed('build ' + name)        # live: the design changed, the selection is gone
    BUILT.append((comp.name, name, round(r.get('length') or 0.0, 9)))
    return {'path': 'sketch', 'param': True, 'body': None}


def fake_comp(name):
    API.hit('new component')
    FF.changed('new component ' + name)
    c = types.SimpleNamespace(name=name)
    COMPS.append(c)
    return c


CT._build_route = fake_build
CT._new_component = fake_comp
CT._drop_component = lambda c: (API.hit('drop'), DROPPED.append(c.name))
CT._merge_collector = lambda comp, col, slots, od, wall, name, notes, lead=None: (API.hit('merge ' + name), BUILT.append((comp.name, name, 0.0)))[-1] or {'param': True}
CT._up_vector = lambda: (0.0, 0.0, 1.0)

wall = [box((20, -15, -15), (24, 15, 15))]
MESHES = [(c, i, 0.0, 'wall', False) for c, i in wall]


def scene_read(notes):
    API.hit('scene read')
    return list(MESHES)


CT._scene_read = scene_read
MKS = []


class MarkerEnt(object):
    """A selected marker line (its route end is MKS[i])."""
    objectType = 'adsk::fusion::SketchLine'

    def __init__(self, i):
        self.i = i


def markers(picks=None):
    """The markers of the selected marker lines (read from the selection the job captured, as the real one)."""
    API.hit('markers')
    return [dict(MKS[e.i]) for e in CT._selected(picks) if isinstance(e, MarkerEnt) and e.i < len(MKS)]


def select_markers():
    SEL.set([MarkerEnt(i) for i in range(len(MKS))])


CT._markers = markers


def pump_host(until, timeout=120.0):
    """Run the custom event the way Fusion would, whenever it was fired, until until() holds."""
    t_end = time.time() + timeout
    while not until() and time.time() < t_end:
        with CT._host_qlock:
            waiting = bool(CT._main_q or CT._host_q)
        if waiting:
            CT.host_event_notify()
        else:
            time.sleep(0.002)
    return until()


def host_job(action, data, jid):
    """The page's FHOST.call: hostCall, then hostEvent lines and hostDone, then the result by hostChunk."""
    del SENT[:]
    r = HR.host_call({'id': jid, 'action': action, 'data': data})
    started = bool(r.get('started'))
    done = lambda: any(k == 'hostDone' and json.loads(p)['id'] == jid for k, p in SENT)
    pump_host(done)
    evs = [json.loads(p)['ev'] for k, p in SENT if k == 'hostEvent' and json.loads(p)['id'] == jid]
    dones = [json.loads(p) for k, p in SENT if k == 'hostDone' and json.loads(p)['id'] == jid]
    text, i = '', 0
    while dones:
        c = HR.host_chunk({'id': jid, 'i': i})
        if not c.get('ok'):
            break
        text += c['text']
        i += 1
        if c['last']:
            break
    return started, evs, dones, (json.loads(text) if text else None)


def norm(res):
    """The answer without the run time (the message says '%.0f s')."""
    r = json.loads(json.dumps(res))
    if isinstance(r.get('msg'), str):
        r['msg'] = re.sub(r' \d+ s, ', ' N s, ', r['msg'])
    return r


# ---- single route around the wall
MKS[:] = [{'p': (0.0, 0.0, 0.0), 'd': (1.0, 0.0, 0.0), 'signed': True, 'name': 'start'},
          {'p': (45.0, 2.0, 0.0), 'd': (1.0, 0.0, 0.0), 'signed': True, 'name': 'end'}]
route_data = {'mode': 'single', 'title': 'Test pipe', 'od_mm': 50.8, 'wall_mm': 1.651, 'clr_mm': 76.2, 'gap_mm': 12.7,
              'time_s': 20}
del BUILT[:], API.calls[:]
t0 = time.time()
select_markers()
sync = CT.dispatch('route', json.dumps(route_data))
t_sync = time.time() - t0
sync_built = list(BUILT)
ok(sync.get('ok') and sync_built, 'the old synchronous route: %s (%.1f s)' % (sync.get('msg', '')[:90], t_sync))
ok(not API.off_main(), 'the synchronous path calls Fusion on the main thread only')
del BUILT[:], API.calls[:]
select_markers()
ok(SEL.count == 2, 'the two markers are selected again for the job (the synchronous route cleared the selection: live behaviour)')
started, evs, dones, res = host_job('route', route_data, 'r1')
ok(started and len(dones) == 1 and dones[0]['ok'], 'hostCall route: started at once, one hostDone')
ok(res is not None and norm(res) == norm(sync), 'the job answers exactly what the synchronous action did')
ok(BUILT == sync_built, 'and built the same tube: %s' % BUILT)
off = API.off_main()
ok(not off and API.fired_off_main() > 0,
   'every Fusion call of the job ran on the main thread but fireCustomEvent, which the worker uses to hand back (%d calls, %d fired from the worker%s)' % (
       len(API.calls), API.fired_off_main(), '; off: %s' % off[:3] if off else ''))
lines = [e.get('step') or e.get('model') for e in evs]
ok(lines[:3] == ['Reading the scan…', 'Indexing the scan', 'Routing…'] and lines[-1] == 'Done.',
   'progress lines in order: %s ... %s' % (lines[:3], lines[-1:]))
status = [p for k, p in SENT if k == 'status']
ok(status and status[0] == 'Reading the scan…' and not status[0].startswith('"'), 'the status line gets them as plain text')
ok(not DOEVENTS, 'adsk.doEvents was never called')

# ---- header: two primaries into a collector, each built in its own chunk
MKS[:] = [{'p': (0.0, 0.0, 0.0), 'd': (1.0, 0.0, 0.0), 'signed': True, 'name': 'p1'},
          {'p': (0.0, 10.0, 0.0), 'd': (1.0, 0.0, 0.0), 'signed': True, 'name': 'p2'},
          {'p': (40.0, 5.0, -30.0), 'd': (0.0, 0.0, -1.0), 'signed': True, 'name': 'col'}]
MESHES[:] = []
hdr = {'mode': 'header', 'title': 'Header', 'od_mm': 41.28, 'wall_mm': 1.651, 'clr_mm': 63.5, 'gap_mm': 12.7,
       'target_mm': 700.0, 'collector_len_mm': 100.0, 'collector_out_mm': 63.5, 'time_s': 20}
del BUILT[:]
select_markers()
sync_h = CT.dispatch('route', json.dumps(hdr))
sync_hb = list(BUILT)
del BUILT[:], API.calls[:]
chunks = []
orig_notify = CT.host_event_notify


def counting_notify():
    n0 = len(BUILT)
    orig_notify()
    chunks.append(len(BUILT) - n0)


CT.host_event_notify = counting_notify
select_markers()
started, evs, dones, res_h = host_job('route', hdr, 'r2')
CT.host_event_notify = orig_notify
ok(sync_h.get('ok') and norm(res_h) == norm(sync_h) and BUILT == sync_hb,
   'header job = synchronous header (%d pieces built: %s)' % (len(BUILT), [b[1] for b in BUILT]))
ok(max(chunks) <= 1, 'at most one tube or collector built per custom event (%s)' % [c for c in chunks if c])
ok([e['count'] for e in evs if e.get('event') == 'done'] == [1, 2] and not API.off_main(),
   'built 1 of 3, 2 of 3 reported; Fusion calls on the main thread only')

# ---- Stop by id during the build: the component is removed, the answer says so
del BUILT[:], DROPPED[:], SENT[:]
real_build = CT._build_route


def slow_build(*a):
    out = real_build(*a)
    HR.host_cancel({'id': 'r3'})            # the page's Stop arrives while the first primary is being built
    return out


CT._build_route = slow_build
select_markers()
started, evs, dones, res_s = host_job('route', hdr, 'r3')
CT._build_route = real_build
ok(res_s and res_s.get('stopped') and 'removed' in res_s['msg'] and DROPPED == ['Header'] and len(BUILT) == 1,
   'Stop during the build: %s; component removed %s; %d tube built' % ((res_s or {}).get('msg'), DROPPED, len(BUILT)))
ok(not CT.RUNNER.jobs and not CT.RUNNER.violations, 'no job left running, no chunk off the main thread')

# ---- the tack jig: planned in the worker, one part per chunk, the same answer as the synchronous action
FAB = []


def fake_fab(tbm, q):
    API.hit('fab ' + q['name'])
    FAB.append(q['name'])
    return types.SimpleNamespace(name=q['name'])


def fake_add(comp, named):
    API.hit('add bodies')
    return [types.SimpleNamespace(name=n, lumps=types.SimpleNamespace(count=1)) for _b, n in named]


fusion.TemporaryBRepManager = types.SimpleNamespace(get=lambda: (API.hit('tbm'), 'tbm')[1])
CT.fab_body, CT._add_bodies, CT._z_up = fake_fab, fake_add, lambda: True
R = 6.65
CT._LAST_TUBES[:] = [{'name': 'Primary 1', 'od': 4.445, 'elems': [
    ('line', (0.0, 0.0, 10.0), (40.0, 0.0, 10.0), 40.0),
    ('arc', (40.0, 0.0, 10.0), (40.0 + R, R, 10.0), (40.0, R, 10.0), 1.5707963267948966, R * 1.5707963267948966, (0.0, -1.0, 0.0), (1.0, 0.0, 0.0))]}]
jig_data = {'title': 'Tack jig'}
sync_j = CT.dispatch('jig', json.dumps(jig_data))
fab_sync = list(FAB)
del FAB[:], API.calls[:]
started, evs, dones, res_j = host_job('jig', jig_data, 'j1')
ok(sync_j.get('ok') and res_j == sync_j and FAB == fab_sync and len(FAB) >= 2,
   'jig job = synchronous jig (%d parts: %s)' % (len(FAB), FAB[:3]))
ok(sum(1 for e in evs if e.get('event') == 'done') == len(FAB) and not API.off_main(), 'one chunk per part, all on the main thread')

# ---- clearance: a scan mesh measured in the worker, a solid by Fusion's measure on the main thread
co, ix = box((0, 0, 0), (1, 1, 1))
tube = Guard('tube', objectType='adsk::fusion::BRepBody', name='Tube', entityToken='tube', isValid=True, gap_to={'Frame': 2.5},
             meshManager=Guard('mm', createMeshCalculator=lambda: Guard('calc', surfaceTolerance=0.01,
                                                                        calculate=lambda: Guard('tm', nodeCoordinatesAsDouble=co, nodeIndices=ix))),
             boundingBox=types.SimpleNamespace(minPoint=types.SimpleNamespace(x=0, y=0, z=0), maxPoint=types.SimpleNamespace(x=1, y=1, z=1)),
             assemblyContext=None)
sc, si = box((3, 0, 0), (4, 1, 1))
scan = Guard('scan', objectType='adsk::fusion::MeshBody', name='Scan', entityToken='scan', isValid=True,
             displayMesh=Guard('dm', nodeCoordinatesAsDouble=sc, nodeIndices=si), assemblyContext=None,
             boundingBox=types.SimpleNamespace(minPoint=types.SimpleNamespace(x=3, y=0, z=0), maxPoint=types.SimpleNamespace(x=4, y=1, z=1)))
frame = Guard('frame', objectType='adsk::fusion::BRepBody', name='Frame', entityToken='frame', isValid=True)
CT._keepouts[:] = [('scan', 'Scan', scan), ('frame', 'Frame', frame)]
CT._mesh_cache.clear()
CT._resolve = lambda tok, b: b
CT._bodies_of = lambda ents: list(ents)
SEL.set([tube])
sync_c = CT.dispatch('clearance', json.dumps({'gap_cm': 1.27}))
CT._mesh_cache.clear()
del API.calls[:]
SEL.set([tube])
started, evs, dones, res_c = host_job('clearance', {'gap_cm': 1.27}, 'c1')
d_scan = [r['d'] for r in res_c['rows'] if r['b'] == 'Scan']
ok(sync_c.get('ok') and res_c == sync_c and d_scan and 1.5 <= d_scan[0] <= 2.01,
   'clearance job = synchronous clearance: scan %.3f cm (true gap 2 cm, never read high), frame %.1f cm' % (d_scan[0], [r['d'] for r in res_c['rows'] if r['b'] == 'Frame'][0]))
ok(not API.off_main(), 'the mesh distance ran in the worker; every Fusion read stayed on the main thread')

# ================================================================ 3. static checks
for mod in ('jobs', 'router', 'templates', 'chargeroute', 'turbomani', 'jig', 'printsplit', 'roundcheck'):
    src = open(os.path.join(ROOT, mod + '.py'), encoding='utf-8').read()
    ok(not re.search(r'^\s*(import adsk|from adsk)', src, re.M), '%s.py (run in workers) imports nothing from Fusion' % mod)
src = open(os.path.join(ROOT, 'cadtools.py'), encoding='utf-8').read()
ok(not re.search(r'^\s*adsk\.doEvents\(\)', src, re.M), 'cadtools.py no longer calls adsk.doEvents')
ok(sorted(HR.host_info().get('jobs') or []) == sorted(CT.JOB_ACTIONS), 'hostInfo lists the actions that run as jobs: %s' % HR.host_info().get('jobs'))

print('test_jobs: ' + ('%d FAIL' % len(FAILS) if FAILS else 'all pass'))
sys.exit(1 if FAILS else 0)
