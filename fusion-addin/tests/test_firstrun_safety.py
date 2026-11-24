"""Round two of the add-in (4.26.0): what the first live run needs, tested offline against a stand-in for Fusion that
models the parts that matter here (docs/RESEARCH_FUSION_ADDIN_2026-11-23.md pass 3, risk table):
  - undo: outside a command every model-changing API call is its own undo entry; everything inside a command's
    execute handler is one (Autodesk, "Fusion Commands"). CommandDefinition.execute() starts the command later, from
    Fusion's own queue, as the stand-in does;
  - design intent (Part / Assembly / Hybrid), a timeline, components as occurrences of the root;
  - documents: the active one, documentClosing / documentDeactivating / documentActivated;
  - the custom event, its handler list, unregisterCustomEvent.
Sections, one per item of the round:
  1 one undo step per tube built by a job (and, without the hidden command, one per API call: the old behaviour);
  2 Part design: Stop and an error delete the half-built bodies and features from the root; Assembly design: refused
    up front with a plain message; Hybrid and an older Fusion without designIntent: as before;
  3 a document closing, switched away from, or no longer active ends its job with a message; a late custom event for
    a closed document runs nothing;
  4 a second job while one runs is refused as busy; stop() ends the job, lets its clean-up run and joins its worker
    before removing the handler and unregistering the custom event;
  5 PipeFeatureInput / SweepFeatureInput.creationOccurrence set for a sub-component, not for the root, and skipped on
    an older Fusion;
  6 a keep-out picked inside a moved sub-component comes back in that occurrence after a restart.
   python3 tests/test_firstrun_safety.py"""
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


NS = types.SimpleNamespace
adsk = types.ModuleType('adsk')
core = types.ModuleType('adsk.core')
fusion = types.ModuleType('adsk.fusion')
adsk.core, adsk.fusion = core, fusion
for n in ('HTMLEventHandler', 'CommandCreatedEventHandler', 'CommandEventHandler', 'ApplicationEventHandler',
          'CustomEventHandler', 'DocumentEventHandler'):
    setattr(core, n, object)
core.DocumentEventArgs = NS(cast=lambda a: a)
core.Matrix3D = NS(create=lambda: 'identity')
fusion.Design = NS(cast=lambda p: p)
fusion.DesignIntentTypes = NS(PartDesignIntentType=0, AssemblyDesignIntentType=1, HybridDesignIntentType=2)
adsk.doEvents = lambda: None
sys.modules.update({'adsk': adsk, 'adsk.core': core, 'adsk.fusion': fusion})

import cadtools as CT      # noqa: E402
import hostrun as HR       # noqa: E402
import jobs as JB          # noqa: E402
import persist as PST      # noqa: E402

MAIN = threading.get_ident()
CMD = getattr(CT, '_CMD', None) or {'def': None, 'steps': 0, 'direct': 0, 'pending': None}
BUILD_CMD_ID = getattr(CT, 'BUILD_CMD_ID', 'exhaustTunerBuildStep')


def running():
    return [j for j in list(CT.RUNNER.jobs.values()) if not j.done]


class section(object):
    """One item of the round: an exception inside it is a FAIL of that item, and the next item still runs."""

    def __init__(self, name):
        self.name = name

    def __enter__(self):
        return self

    def __exit__(self, t, v, tb):
        if t is not None and issubclass(t, Exception):
            ok(False, 'item %s crashed: %s: %s' % (self.name, t.__name__, str(v)[:120]))
            return True
        return False


LOG = []                   # the order things happened in Fusion (model deletes, handler removal, unregister)


# ================================================================ the stand-in for Fusion
class Undo(object):
    """Fusion's undo list: one entry per model-changing call outside a command, one per command that changed
    anything."""

    def __init__(self):
        self.entries, self.in_cmd, self.dirty, self.changes = 0, False, False, []

    def change(self, what):
        self.changes.append((what, self.in_cmd))
        if self.in_cmd:
            self.dirty = True
        else:
            self.entries += 1

    def begin(self):
        self.in_cmd, self.dirty = True, False

    def end(self):
        self.in_cmd = False
        if self.dirty:
            self.entries += 1


UNDO = Undo()


class Event(object):
    def __init__(self, name):
        self.name, self.handlers = name, []

    def add(self, h):
        self.handlers.append(h)
        return True

    def remove(self, h):
        LOG.append('remove ' + self.name)
        if h in self.handlers:
            self.handlers.remove(h)
        return True


class Coll(object):
    def __init__(self, items):
        self.items = list(items)

    @property
    def count(self):
        return len(self.items)

    def item(self, i):
        return self.items[i]


class TLItem(object):
    def __init__(self, des, comp, name, body=None):
        self.des, self.comp, self.name, self.body = des, comp, name, body
        self.entity = self

    def deleteMe(self):
        UNDO.change('delete ' + self.name)
        LOG.append('delete ' + self.name)
        if self in self.des.tl:
            self.des.tl.remove(self)
        if self.body is not None and self.body in self.comp.bodies:
            self.comp.bodies.remove(self.body)
        return True


class Timeline(object):
    def __init__(self, des):
        self.des = des

    @property
    def count(self):
        return len(self.des.tl)

    def item(self, i):
        return self.des.tl[i]


class Body(object):
    def __init__(self, name, comp=None):
        self.name, self.comp, self.entityToken = name, comp, 'body:' + name
        self.assemblyContext = None


class Comp(object):
    def __init__(self, des, name):
        self.des, self.name, self.bodies, self.sk = des, name, [], []

    @property
    def bRepBodies(self):
        return Coll(self.bodies)

    @property
    def sketches(self):
        return Coll(self.sk)

    def allOccurrencesByComponent(self, comp):
        return Coll([o for o in self.des.occs if o.component is comp])

    @property
    def allOccurrences(self):
        return Coll(self.des.occs)

    @property
    def occurrences(self):
        return NS(addNewComponent=self._add)

    def _add(self, _m):
        if self.des.intent == 0:
            raise RuntimeError('A Part Design holds one component only.')
        UNDO.change('new component')
        c = Comp(self.des, 'Component')
        o = Occ(self.des, c)
        self.des.occs.append(o)
        return o


class Occ(object):
    def __init__(self, des, comp, path=None):
        self.des, self.component = des, comp
        self.fullPathName = path or ('%s:1' % comp.name)
        self.name = self.fullPathName.split('+')[-1]

    def deleteMe(self):
        UNDO.change('delete occurrence')
        LOG.append('delete occurrence ' + self.component.name)
        self.des.occs.remove(self)
        self.des.tl[:] = [t for t in self.des.tl if t.comp is not self.component]
        return True


class Design(object):
    def __init__(self, intent=2):
        self.tl, self.occs = [], []
        if intent is not None:
            self.intent = intent
        else:
            self.intent = None
        self.rootComponent = Comp(self, 'root')
        self.rootComponent.bodies.append(Body('Frame', self.rootComponent))    # there before any job
        self.timeline = Timeline(self)

    def __getattr__(self, k):
        if k == 'designIntent':
            if self.__dict__.get('intent') is None:
                raise AttributeError(k)
            return self.__dict__['intent']
        raise AttributeError(k)

    def bodies_now(self):
        out = [b.name for b in self.rootComponent.bodies]
        for o in self.occs:
            out += [b.name for b in o.component.bodies]
        return out


class OldDesign(Design):
    """A Fusion before January 2026: no designIntent at all (hasattr False)."""


class Doc(object):
    def __init__(self, name, des):
        self.name, self.design, self.isValid, self.creationId = name, des, True, name


class CmdDef(object):
    def __init__(self, ui, cid, name):
        self.ui, self.id, self.name, self.isValid = ui, cid, name, True
        self.commandCreated = Event('commandCreated ' + cid)

    def execute(self):
        FQ.put(('cmd', self))
        return True

    def deleteMe(self):
        LOG.append('delete command ' + self.id)
        self.ui.defs.pop(self.id, None)
        self.isValid = False
        return True


class CmdDefs(object):
    def __init__(self, ui):
        self.ui = ui

    def itemById(self, cid):
        return self.ui.defs.get(cid)

    def addButtonDefinition(self, cid, name, tip, res):
        d = CmdDef(self.ui, cid, name)
        self.ui.defs[cid] = d
        return d


SENT = []


class Palette(object):
    isValid = True

    def sendInfoToHTML(self, kind, payload):
        SENT.append((kind, payload))

    def deleteMe(self):
        LOG.append('delete palette')


PAL = Palette()


class Controls(object):
    def __init__(self):
        self.c = {}

    def itemById(self, i):
        return self.c.get(i)

    def addCommand(self, d):
        ctl = NS(deleteMe=lambda: self.c.pop(d.id, None))
        self.c[d.id] = ctl
        return ctl


class UI(object):
    def __init__(self):
        self.defs = {}
        self.commandDefinitions = CmdDefs(self)
        self.palettes = NS(itemById=lambda i: PAL)
        self.activeCommand = 'SelectCommand'
        self.activeSelections = NS(count=0)
        panel = NS(controls=Controls())
        self.allToolbarPanels = NS(itemById=lambda i: panel)


class App(object):
    def __init__(self):
        self.custom = {}
        self.documentClosing = Event('documentClosing')
        self.documentDeactivating = Event('documentDeactivating')
        self.documentActivated = Event('documentActivated')
        self.activeDocument = None

    @property
    def activeProduct(self):
        return self.activeDocument.design if self.activeDocument is not None else None

    def registerCustomEvent(self, eid):
        ev = Event('custom ' + eid)
        self.custom[eid] = ev
        return ev

    def unregisterCustomEvent(self, eid):
        LOG.append('unregister ' + eid)
        self.custom.pop(eid, None)
        return True

    def fireCustomEvent(self, eid, info=''):
        if eid in self.custom:
            FQ.put(('custom', eid))
        return True


class FusionQueue(object):
    """Fusion's main-thread queue: custom events and commands started with execute(), run when 'idle' (pump)."""

    def __init__(self):
        self.q, self.lock = [], threading.Lock()

    def put(self, x):
        with self.lock:
            self.q.append(x)

    def pump(self, until, timeout=30.0):
        t_end = time.time() + timeout
        while not until() and time.time() < t_end:
            with self.lock:
                x = self.q.pop(0) if self.q else None
            if x is None:
                time.sleep(0.002)
                if CMD.get('pending') is not None:      # let the 10 s watchdog path be seen if ever needed
                    with CT._host_qlock:
                        pass
                continue
            if x[0] == 'custom':
                ev = APP.custom.get(x[1])
                for h in list(ev.handlers if ev else []):
                    h.notify(None)
            else:
                run_command(x[1])
        return until()


def run_command(cd):
    if not cd.isValid:
        return
    cmd = NS(execute=Event('execute'), destroy=Event('destroy'), isAutoExecute=False, isRepeatable=True)
    for h in list(cd.commandCreated.handlers):
        h.notify(NS(command=cmd))
    if cmd.isAutoExecute:
        UNDO.begin()
        for h in list(cmd.execute.handlers):
            h.notify(NS())
        UNDO.end()
    for h in list(cmd.destroy.handlers):
        h.notify(NS())


FQ = FusionQueue()
APP = App()
UI_ = UI()
core.Application = NS(get=lambda: APP)
HANDLERS = []


def fresh(intent=2, old=False, name='Test design'):
    des = OldDesign(None) if old else Design(intent)
    doc = Doc(name, des)
    APP.activeDocument = doc
    return des, doc


DES, DOC = fresh()
CT.start(APP, UI_, HANDLERS, 'SolidCreatePanel', lambda *a: None, lambda *a: None)
ok(CMD['def'] is not None and BUILD_CMD_ID in UI_.defs, 'start() made the hidden build command definition')
ok(all(len(getattr(APP, e).handlers) == 1 for e in ('documentClosing', 'documentDeactivating', 'documentActivated')),
   'start() connected documentClosing, documentDeactivating and documentActivated')

# ---- the job: a header of three primaries; the router stubbed (fast), the build stubbed (a sketch, a pipe, a name)
SLOW = {'s': 0.0}
BUILD_FAIL = {'at': None}
BUILT = []


def fake_route_header(scene, ports, col, hs, log=None):
    t_end = time.time() + SLOW['s']
    while time.time() < t_end:
        if log:
            log('searching')            # raises Cancelled in the worker once the job is cancelled
        time.sleep(0.01)
    prim = []
    for i, (p, _d) in enumerate(ports):
        q = (p[0] + 20.0, p[1], p[2])
        prim.append({'elems': [('line', p, q, 20.0)], 'length': 20.0, 'ok': True, 'msg': '', 'lra': None})
    return {'primaries': prim, 'collector': None, 'slots': [], 'ok': True}


def fake_build(comp, r, name, od, wall, pbase):
    if BUILD_FAIL['at'] == name:
        raise ValueError('%s could not be built: two of its bends overlap.' % name)
    des = comp.des
    UNDO.change('sketch ' + name)
    sk = TLItem(des, comp, name + ' centreline')
    des.tl.append(sk)
    UNDO.change('pipe ' + name)
    b = Body(name, comp)
    comp.bodies.append(b)
    des.tl.append(TLItem(des, comp, name + ' pipe', b))
    UNDO.change('rename ' + name)
    BUILT.append(name)
    return {'path': 'sketch', 'param': True, 'body': None}


CT.RT.route_header = fake_route_header
CT._build_route = fake_build
CT._scene_read = lambda notes: []
CT._up_vector = lambda: (0.0, 0.0, 1.0)
MKS = [{'p': (0.0, 0.0, 0.0), 'd': (1.0, 0.0, 0.0), 'signed': True, 'name': 'p1'},
       {'p': (0.0, 10.0, 0.0), 'd': (1.0, 0.0, 0.0), 'signed': True, 'name': 'p2'},
       {'p': (0.0, 20.0, 0.0), 'd': (1.0, 0.0, 0.0), 'signed': True, 'name': 'p3'},
       {'p': (40.0, 10.0, -30.0), 'd': (0.0, 0.0, -1.0), 'signed': True, 'name': 'col'}]
CT._markers = lambda: [dict(m) for m in MKS]
HDR = {'mode': 'header', 'title': 'Header', 'od_mm': 41.28, 'wall_mm': 1.651, 'clr_mm': 63.5, 'gap_mm': 12.7,
       'target_mm': 700.0, 'collector_len_mm': 100.0, 'collector_out_mm': 63.5, 'time_s': 20}
STOP_AT = {'n': None, 'do': None}
real_fake_build = fake_build


def build_hook(*a):
    out = real_fake_build(*a)
    if STOP_AT['n'] is not None and len(BUILT) == STOP_AT['n'] and STOP_AT['do']:
        f, STOP_AT['do'] = STOP_AT['do'], None
        f()
    return out


CT._build_route = build_hook


def answers(jid):
    return [json.loads(p) for k, p in SENT if k == 'hostDone' and json.loads(p)['id'] == jid]


def result(jid):
    text, i = '', 0
    while True:
        c = HR.host_chunk({'id': jid, 'i': i})
        if not c.get('ok'):
            return None
        text += c['text']
        i += 1
        if c['last']:
            return json.loads(text)


def run_job(jid, data=None, action='route', until=None, timeout=30.0):
    del SENT[:], BUILT[:]
    r = HR.host_call({'id': jid, 'action': action, 'data': data or HDR})
    if not r.get('started'):
        return r, None
    FQ.pump(until or (lambda: answers(jid)), timeout)
    return r, (result(jid) if answers(jid) else None)


def reset(intent=2, old=False):
    global DES, DOC
    DES, DOC = fresh(intent, old)
    UNDO.__init__()
    del LOG[:]
    STOP_AT['n'], STOP_AT['do'] = None, None
    SLOW['s'] = 0.0
    BUILD_FAIL['at'] = None


# ================================================================ 1. one undo step per tube
with section('1 undo'):
    reset()
    r, res = run_job('u1')
    ok(r.get('started') and res and res.get('ok'), 'header job ran through hostCall: %s' % ((res or {}).get('msg', '')[:80]))
    n_tubes = len(BUILT)
    api_changes = len(UNDO.changes)
    ok(n_tubes == 3 and UNDO.entries == n_tubes,
       'one undo step per tube: %d tubes, %d undo steps (%d model-changing API calls)' % (n_tubes, UNDO.entries, api_changes))
    ok(all(in_cmd for _w, in_cmd in UNDO.changes), 'every model change of the build happened inside the hidden command')
    ok(CMD['steps'] >= 3 and CMD['direct'] == 0, 'chunks run by the command: %d, directly: %d' % (CMD['steps'], CMD['direct']))

    # without the command (it could not be made): the chunks run directly, one undo per API call, as before round two
    saved_def = CMD['def']
    CMD['def'] = None
    reset()
    r, res = run_job('u2')
    ok(res and res.get('ok') and UNDO.entries == len(UNDO.changes) == 3 * 3 + 1,
       'no command: the old behaviour (%d undo steps for %d API calls): the stand-in models undo per call' % (UNDO.entries, len(UNDO.changes)))
    CMD['def'] = saved_def

    # a command Fusion ends before its execute (destroy only): the chunk still runs, the job finishes
    real_run_command = run_command


    def run_command_no_exec(cd):
        cmd = NS(execute=Event('execute'), destroy=Event('destroy'), isAutoExecute=False, isRepeatable=True)
        for h in list(cd.commandCreated.handlers):
            h.notify(NS(command=cmd))
        for h in list(cmd.destroy.handlers):
            h.notify(NS())


    run_command = run_command_no_exec
    reset()
    d0 = CMD['direct']
    r, res = run_job('u3')
    run_command = real_run_command
    ok(res and res.get('ok') and len(BUILT) == 3 and CMD['direct'] > d0,
       'a command ended before its execute: its chunk ran from destroy, the job still finished (%d direct)' % (CMD['direct'] - d0))

    # a command Fusion never starts at all (neither execute nor destroy): after CMD_WAIT_S the chunk runs directly
    real_exec = CmdDef.execute
    CmdDef.execute = lambda self: True
    wait0 = getattr(CT, 'CMD_WAIT_S', None)
    CT.CMD_WAIT_S = 0.05
    reset()
    d0 = CMD['direct']
    r, res = run_job('u4', timeout=20)
    CmdDef.execute = real_exec
    CT.CMD_WAIT_S = wait0
    CMD['pending'] = None
    ok(res and res.get('ok') and len(BUILT) == 3 and CMD['direct'] > d0,
       'a command that never starts: each chunk is run directly after the wait, the job finishes (no hang)')
    ok(CMD.get('gave_up', 0) >= getattr(CT, 'CMD_GIVE_UP_AFTER', 99) and CMD['direct'] - d0 > CMD['gave_up'],
       'after %s commands that never ran, the rest of the chunks went straight to the direct path (%d direct)' % (
           CMD.get('gave_up'), CMD['direct'] - d0))
    CMD['gave_up'] = 0                      # the rest of the test uses the command again

# ================================================================ 2. design intent
with section('2 design intent'):
    # Hybrid: Stop after the first tube removes the component
    reset(2)
    STOP_AT['n'], STOP_AT['do'] = 1, lambda: HR.host_cancel({'id': 'h1'})
    r, res = run_job('h1')
    ok(res and res.get('stopped') and DES.bodies_now() == ['Frame'] and not DES.occs,
       'Hybrid, Stop after one tube: component removed, only the frame left (%s)' % DES.bodies_now())

    # Part: everything goes into the root; Stop deletes the bodies and features the job made, keeps what was there
    reset(0)
    STOP_AT['n'], STOP_AT['do'] = 2, lambda: HR.host_cancel({'id': 'p1'})
    r, res = run_job('p1')
    ok(res and res.get('stopped') and len(BUILT) == 2, 'Part design, Stop after two tubes: %s' % (res or {}).get('msg'))
    ok(DES.bodies_now() == ['Frame'] and DES.tl == [],
       'Part design: the half-built bodies and their sketches and pipes are gone, the frame stays (bodies %s, timeline %d)' % (
           DES.bodies_now(), len(DES.tl)))

    # Part: an error on the third tube deletes the first two
    reset(0)
    BUILD_FAIL['at'] = 'Primary 3'
    r, res = run_job('p2')
    ok(res and not res.get('ok') and 'removed' in res.get('msg', '') and DES.bodies_now() == ['Frame'] and DES.tl == [],
       'Part design, an error half way: %s; bodies left %s' % ((res or {}).get('msg', '')[:90], DES.bodies_now()))

    # Part: a finished job keeps its tubes
    reset(0)
    r, res = run_job('p3')
    ok(res and res.get('ok') and sorted(DES.bodies_now()) == ['Frame', 'Primary 1', 'Primary 2', 'Primary 3'],
       'Part design, a finished job keeps its tubes in the root: %s' % DES.bodies_now())

    # Assembly: refused before anything happens, with what to switch
    reset(1)
    r, res = run_job('a1')
    ok(r.get('ok') is False and r.get('design_intent') == 'assembly' and 'Hybrid' in r.get('msg', '') and not BUILT and
       not UNDO.changes, 'Assembly design: hostCall refused up front: "%s..."' % r.get('msg', '')[:100])
    sync = CT.dispatch('route', json.dumps(HDR))
    ok(sync.get('ok') is False and sync.get('design_intent') == 'assembly', 'the direct route call is refused the same way')
    ok(hasattr(CT, 'assembly_refusal') and CT.assembly_refusal('measure') is None and CT.assembly_refusal('clearance') is None,
       'measuring and checking are still allowed in an Assembly design')
    ok(not HR._jobs, 'a refused job leaves no run behind in hostrun')

    # Fusion without designIntent: a component, as before
    reset(old=True)
    r, res = run_job('o1')
    ok(res and res.get('ok') and len(DES.occs) == 1 and getattr(CT, 'design_intent', lambda d: 'n/a')(DES) is None,
       'older Fusion (no designIntent): built in a new component, as before')

# ================================================================ 3. the document changes while a job runs
with section('3 document change'):
    # switched away (deactivating) during the build: the design is still active then, so the job's clean-up runs there
    reset()
    STOP_AT['n'], STOP_AT['do'] = 1, lambda: [h.notify(NS(document=DOC)) for h in APP.documentDeactivating.handlers]
    r, res = run_job('d1')
    ok(res and res.get('ended_by') == 'document' and 'switched away' in res.get('msg', '') and 'removed' in res.get('msg', ''),
       'deactivating: %s' % (res or {}).get('msg'))
    ok(len(BUILT) == 1 and not DES.occs and DES.bodies_now() == ['Frame'], 'nothing more built, the half-built component removed')
    ok(not running(), 'no job left running')

    # closing while the worker searches: the job ends at once, the design is not touched, the late hand-back runs nothing
    reset()
    SLOW['s'] = 3.0
    del SENT[:], BUILT[:]
    r = HR.host_call({'id': 'd2', 'action': 'route', 'data': HDR})
    FQ.pump(lambda: any(k == 'hostEvent' and 'searching' in p for k, p in SENT), 10)
    job = CT.RUNNER.jobs.get('d2')
    n_changes = len(UNDO.changes)
    for h in APP.documentClosing.handlers:
        h.notify(NS(document=DOC))
    DOC.isValid = False
    chunks_at_close = job.chunks if job else -1
    t0 = time.time()
    FQ.pump(lambda: answers('d2'), 10)
    res = result('d2')
    ok(res and res.get('ended_by') == 'document' and 'closed' in res.get('msg', ''), 'closing: %s' % (res or {}).get('msg'))
    alive = [t for t in (job.threads if job else []) if t.is_alive()]
    for t in (job.threads if job else []):
        t.join(5)
    FQ.pump(lambda: False, 0.3)                 # the worker's late custom event, if any, is handled here
    ok(job is not None and job.chunks == chunks_at_close and len(UNDO.changes) == n_changes and not BUILT,
       'after the close: no chunk ran, no Fusion model call was made (the late event was dropped)')
    ok(not running() and not CT.RUNNER.violations, 'no job left, nothing off the main thread')

    # activated: another design became active and the deactivating event was missed: ended, the old design untouched
    reset()
    other = Doc('Other design', Design(2))
    STOP_AT['n'] = 1


    def switch():
        APP.activeDocument = other
        for h in APP.documentActivated.handlers:
            h.notify(NS(document=other))


    STOP_AT['do'] = switch
    r, res = run_job('d3')
    ok(res and res.get('ended_by') == 'document' and 'no longer the active design' in res.get('msg', ''),
       'activated (switch missed): %s' % (res or {}).get('msg', '')[:110])
    ok(len(BUILT) == 1 and len(DES.occs) == 1 and not other.design.occs,
       'the first design keeps its one tube (not touched while inactive); nothing was built into the other design')

    # no event at all: the guard before each chunk sees the active design changed
    reset()
    STOP_AT['n'], STOP_AT['do'] = 1, lambda: setattr(APP, 'activeDocument', Doc('Third', Design(2)))
    r, res = run_job('d4')
    ok(res and res.get('ended_by') == 'document' and len(BUILT) == 1,
       'no event, the active design changed between chunks: ended by the guard before the next chunk')

# ================================================================ 4. one job at a time; stop() order
with section('4 single job and stop order'):
    reset()
    SLOW['s'] = 3.0
    del SENT[:]
    r1 = HR.host_call({'id': 's1', 'action': 'route', 'data': HDR})
    FQ.pump(lambda: any(k == 'hostEvent' and 'searching' in p for k, p in SENT), 10)
    r2 = HR.host_call({'id': 's2', 'action': 'jig', 'data': {}})
    ok(r1.get('started') and r2.get('ok') is False and r2.get('busy') and r2.get('running') == 'route' and r2.get('running_id') == 's1',
       'a second job while one runs is refused as busy: %s' % {k: r2.get(k) for k in ('busy', 'running', 'running_id')})
    ok(not re.search(r'stop|cancel', r2.get('msg', ''), re.I) and 'auto-route' in r2.get('msg', ''),
       'its words name the running job and avoid "stop" (the page reads those as a Stop): "%s"' % r2.get('msg'))
    sync = CT.dispatch('pipe', '{}')
    ok(sync.get('busy') and 's2' not in HR._jobs, 'a direct build call is refused as busy too; the refused run is forgotten')
    ok(CT.dispatch('savedState', '{}').get('busy') is None, 'reading the saved state is not refused')

    # stop() during the search: the job ends and its worker is joined before the handler goes and the event is unregistered
    job = CT.RUNNER.jobs.get('s1')
    CT.stop(UI_, 'SolidCreatePanel')
    ok(getattr(CT, 'STOP_LOG', [])[:2] == ['cancel', 'drain 1 0'], 'stop(): cancelled, the job ended and its worker joined (none left): %s' % getattr(CT, 'STOP_LOG', []))
    ok(LOG.index('remove custom exhaustTunerHostEvent') < LOG.index('unregister exhaustTunerHostEvent'),
       'the custom event handler was removed before the event was unregistered: %s' % [x for x in LOG if 'custom' in x or 'unregister' in x])
    ok(job is not None and job.done and job.result.get('ended_by') == 'stopped', 'the job answered "%s"' % (job.result or {}).get('msg'))
    ok(BUILD_CMD_ID not in UI_.defs and not APP.documentClosing.handlers and not running(),
       'the hidden command and the document handlers are gone')

    # stop() during a build: the clean-up deletes the half-built component before the event is unregistered
    CT.start(APP, UI_, HANDLERS, 'SolidCreatePanel', lambda *a: None, lambda *a: None)
    reset()
    STOP_AT['n'], STOP_AT['do'] = 1, lambda: None
    del SENT[:], BUILT[:]
    r = HR.host_call({'id': 's3', 'action': 'route', 'data': HDR})
    FQ.pump(lambda: len(BUILT) >= 1, 10)
    job = CT.RUNNER.jobs.get('s3')
    CT.stop(UI_, 'SolidCreatePanel')
    dels = [i for i, x in enumerate(LOG) if x.startswith('delete occurrence')]
    ok(job is not None and job.done and dels and dels[0] < LOG.index('unregister exhaustTunerHostEvent') and not DES.occs,
       'stop() after one tube: the component was deleted (log %d) before unregistering (log %d)' % (
           dels[0] if dels else -1, LOG.index('unregister exhaustTunerHostEvent')))
    ok(len(BUILT) == 1, 'and nothing more was built')
    CT.start(APP, UI_, HANDLERS, 'SolidCreatePanel', lambda *a: None, lambda *a: None)


# ================================================================ 5. creationOccurrence
with section('5 creationOccurrence'):
    class PipeInp(object):
        def __init__(self, path, op, has=True):
            self.path = path
            if has:
                self.creationOccurrence = None


    class Feats(object):
        def __init__(self, has=True):
            self.inputs, self.has = [], has

        def createInput(self, *a):
            i = PipeInp(a[0], a[-1], self.has)
            self.inputs.append(i)
            return i

        def add(self, inp):
            return NS(bodies=Coll([]), deleteMe=lambda: None)


    core.ValueInput = NS(createByReal=lambda v: v, createByString=lambda s: s)
    fusion.FeatureOperations = NS(NewBodyFeatureOperation=0)
    reset()
    root = DES.rootComponent
    occ = root._add(None)
    sub = occ.component
    for comp, has, want, what in ((sub, True, occ, 'a sub-component: set to its occurrence'),
                                  (root, True, None, 'the root: left unset'),
                                  (sub, False, 'skip', 'an older Fusion without the property: nothing set, no error')):
        f = Feats(has)
        comp.features = NS(pipeFeatures=f)
        CT._pipe(comp, 'path', 4.0, 0.16)
        i = f.inputs[0]
        got = getattr(i, 'creationOccurrence', 'skip')
        ok(got is want, 'Pipe in %s' % what)
    f = Feats(True)
    sub.features = NS(pipeFeatures=f)
    CT._user_param = lambda name, cm, comment='': name
    CT._pipe_param(sub, 'path', 4.0, 0.16, 'T')
    ok(f.inputs and f.inputs[0].creationOccurrence is occ, 'the parametric pipe (_pipe_param) sets it too')


# ================================================================ 6. keep-outs inside a moved sub-component
with section('6 keep-out position'):
    class Store(object):
        """Attributes live on the native body: a write through a proxy lands there; find hands back the native body."""

        def __init__(self):
            self.a = {}

        def find(self, name):
            return [(ent, v, (ent, name)) for (ent, n), v in list(self.a.items()) if n == name]

        def set(self, ent, name, value):
            self.a[(getattr(ent, 'nativeObject', None) or ent, name)] = value

        def get(self, ent, name):
            return self.a.get((ent, name))

        def drop(self, h):
            self.a.pop(h, None)


    class Proxy(object):
        def __init__(self, nat, occ):
            self.nativeObject, self.assemblyContext = nat, occ
            self.name, self.entityToken = nat.name, 'proxy:%s@%s' % (nat.name, occ.fullPathName)
            self.revisionId = nat.revisionId


    reset()
    car = Comp(DES, 'Car')
    scanc = Comp(DES, 'Scan')
    moved = Occ(DES, scanc, 'Car:1+Scan:1')
    moved.transform2 = 'moved 300 mm (11.81 in) back'
    DES.occs.append(Occ(DES, car, 'Car:1'))
    DES.occs.append(moved)
    scan = Body('Scan mesh', scanc)
    scan.revisionId = 'r1'
    scan.createForAssemblyContext = lambda o: Proxy(scan, o)
    frame = DES.rootComponent.bodies[0]
    frame.revisionId = 'f1'
    picked = Proxy(scan, moved)
    CT.STORE = Store()
    CT._keepouts[:] = [(picked.entityToken, 'Scan:1 / Scan mesh', picked), (frame.entityToken, 'Frame', frame)]
    CT._hot_tokens.clear()
    CT._hot_tokens.add(picked.entityToken)
    CT._save_keepouts()
    vals = {getattr(e, 'name', '?'): PST.loads(v) for (e, n), v in CT.STORE.a.items() if n == 'keepout'}
    ok(vals.get('Scan mesh', {}).get('occ') == ['Car:1+Scan:1'] and 'occ' not in vals.get('Frame', {}),
       'the record of a keep-out in a sub-component keeps its assembly path; a root body\'s record is as before')
    # restart: memory empty, the add-in reads the attributes back
    CT._keepouts[:] = []
    CT._hot_tokens.clear()
    CT._KO_DOC[0] = None
    notes = CT._ensure_keepouts()
    back = {k[1]: k[2] for k in CT._keepouts}
    sb = [e for e in back.values() if getattr(e, 'nativeObject', None) is scan]
    ok(len(sb) == 1 and sb[0].assemblyContext is moved and getattr(sb[0].assemblyContext, 'transform2', None) == moved.transform2,
       'after a restart the scan comes back in the moved occurrence it was picked in, so it sits where it was')
    ok(any(e is frame for e in back.values()) and sb and sb[0].entityToken in CT._hot_tokens,
       'the root body comes back as itself; the hot mark is kept on the placed keep-out')
    # the occurrence is gone: the native body is used, and the note says so
    DES.occs.remove(moved)
    CT._keepouts[:] = []
    CT._KO_DOC[0] = None
    notes = CT._ensure_keepouts()
    ok(any('Could not find the sub-component' in n and 'Scan' in n for n in notes),
       'with that occurrence deleted the note asks for the keep-out to be set again: %s' % [n[:70] for n in notes])
    CT.STORE = None

print('test_firstrun_safety: ' + ('%d FAIL' % len(FAILS) if FAILS else 'all pass'))
sys.exit(1 if FAILS else 0)
