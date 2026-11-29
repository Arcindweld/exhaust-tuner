"""Every live script (tests/fusion_live_*.py: the three first-run ones and, from round three, the other nine), checked
offline with a stand-in for Fusion's API (they cannot run here; this checks the parts that decide whether a
non-programmer gets a true answer, and, round three, that none can leave Fusion in a state that crashes it):
  - each has a plain "HOW TO RUN IT" header that says it must sit in a folder of the same name;
  - no hard-coded add-ins folder: the add-in is found by its manifest id through Application.scripts (a linked add-in
    included), else under ApplicationFolders.userDataPath or the standard per-OS folders, else a plain error naming
    what was tried;
  - the test design is set to Hybrid where the API has design intent, and left alone where it has not;
  - the result file goes to the system temp folder with one PASS/FAIL line per check and a verdict;
  - fusion_live_jobs never calls adsk.terminate() and shows a recent result instead of starting over; its Stop check
    needs a part built before the Stop and gone after;
  - layout_live_scripts.py lays each script out in a folder of its own name with a manifest of the same name;
  - (round three, after Fusion crashed five seconds after fusion_live_jobs had closed its designs: a custom-event
    handler opened a document) every script defines stop(context); importing a script runs nothing; no script opens,
    closes or activates a document anywhere but in its own run / stop / close helpers (never in a nested function, a
    lambda or an event handler); every event handler's first statement returns once the test is finished; the jobs
    script removes nothing registered from inside an event (the end of its test only sets the finished flag, stops the
    heartbeat and the jobs, writes the result and says to stop the script), stop() removes every handler, unregisters
    every event and deletes the hidden command before it closes the designs and then adds an AFTER STOP line, its event
    ids carry a per-run token, and a handler of an earlier run or after the finished flag does nothing;
  - the nine older scripts turn their ok_ values into PASS / FAIL lines in their result file.
   python3 tests/test_live_scripts.py"""
import ast
import glob
import importlib.util
import json
import os
import re
import sys
import tempfile
import types

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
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
core.CustomEventHandler = object
core.Application = NS(get=lambda: APP_[0])
APP_ = [None]
fusion.DesignIntentTypes = NS(PartDesignIntentType=0, AssemblyDesignIntentType=1, HybridDesignIntentType=2)
sys.modules.update({'adsk': adsk, 'adsk.core': core, 'adsk.fusion': fusion})

MANIFEST_ID = json.load(open(os.path.join(ROOT, 'ExhaustTuner.manifest'), encoding='utf-8'))['id']
TMP = tempfile.mkdtemp(prefix='et_live_scripts_test_')
LINKED = os.path.join(TMP, 'somewhere', 'ExhaustTuner')
os.makedirs(LINKED)
open(os.path.join(LINKED, 'cadtools.py'), 'w').close()
UDP = os.path.join(TMP, 'userdata')
os.makedirs(os.path.join(UDP, 'API', 'AddIns', 'ExhaustTuner'))
open(os.path.join(UDP, 'API', 'AddIns', 'ExhaustTuner', 'cadtools.py'), 'w').close()


class Scripts(object):
    def __init__(self, items):
        self.items = items

    @property
    def count(self):
        return len(self.items)

    def item(self, i):
        return self.items[i]


class Des(object):
    def __init__(self, v=0):
        self.designIntent = v


ALL = sorted(os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(HERE, 'fusion_live_*.py')))
ok(len(ALL) == 13, 'thirteen live scripts: %s' % ALL)
MODS = {}
for name in ALL:
    path = os.path.join(HERE, name + '.py')
    src = open(path, encoding='utf-8').read()
    doc = src[:src.index('"""', 3)]
    ok('HOW TO RUN IT' in doc and ('folder called %s' % name) in doc.replace('\n     ', ' ') and 'layout_live_scripts.py' in doc,
       '%s: the header says how to run it and that it must sit in a folder called %s' % (name, name))
    code = re.sub(r'#.*', '', src)
    ok("os.environ['APPDATA']" not in code and 'os.environ["APPDATA"]' not in code,
       '%s: no hard-coded add-ins folder (no os.environ[\'APPDATA\'])' % name)
    ok(not re.search(r'adsk\.terminate\(\)', code), '%s: never ends itself with adsk.terminate()' % name)
    spec = importlib.util.spec_from_file_location('live_' + name, path)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)                       # importing it must not run the test (Fusion calls run itself)
    MODS[name] = m
    ok(callable(getattr(m, 'stop', None)) and callable(getattr(m, 'run', None)),
       '%s: defines run(context) and stop(context), so Script.stop() can undo what it did' % name)
    ok(m.ADDIN_ID == MANIFEST_ID, '%s: looks for the add-in by the manifest id %s' % (name, MANIFEST_ID))
    # found through Fusion's list of add-ins (a linked add-in sits anywhere)
    os.environ.pop('EXHAUST_TUNER_ADDIN', None)
    app = NS(scripts=Scripts([NS(id='{other}', folder='/nowhere'), NS(id='{%s}' % MANIFEST_ID.upper(), folder=LINKED)]),
             applicationFolders=NS(userDataPath=UDP))
    f, how = m.addin_folder(app)
    ok(f == LINKED and 'list of add-ins' in how, '%s: a linked add-in is found by its id: %s' % (name, how))
    app2 = NS(scripts=Scripts([]), applicationFolders=NS(userDataPath=UDP))
    f2, how2 = m.addin_folder(app2)
    ok(f2 == os.path.join(UDP, 'API', 'AddIns', 'ExhaustTuner'), '%s: else under ApplicationFolders.userDataPath' % name)
    app3 = NS(scripts=Scripts([]), applicationFolders=NS(userDataPath=os.path.join(TMP, 'empty')))
    saved = os.environ.get('APPDATA')
    os.environ['APPDATA'] = os.path.join(TMP, 'noappdata')
    home = os.environ.get('HOME')
    os.environ['HOME'] = os.path.join(TMP, 'nohome')
    try:
        m.addin_folder(app3)
        ok(False, '%s: nothing found raises a plain error' % name)
    except RuntimeError as e:
        ok('EXHAUST_TUNER_ADDIN' in str(e) and 'FIRST_RUN.md' in str(e) and 'Looked in' in str(e),
           '%s: nothing found: a plain error that says what to do and where it looked' % name)
    finally:
        if saved is None:
            os.environ.pop('APPDATA', None)
        else:
            os.environ['APPDATA'] = saved
        if home is not None:
            os.environ['HOME'] = home
    os.environ['EXHAUST_TUNER_ADDIN'] = LINKED
    ok(m.addin_folder(NS())[0] == LINKED, '%s: the EXHAUST_TUNER_ADDIN setting wins' % name)
    os.environ.pop('EXHAUST_TUNER_ADDIN', None)
    # Hybrid
    d = Des(0)
    ok(m.set_hybrid(d) == 'hybrid' and d.designIntent == 2, '%s: a Part design is set to Hybrid' % name)
    ok(m.set_hybrid(NS()) == 'n/a', '%s: a Fusion without design intent is left alone' % name)
    ok('set_hybrid(' in code and code.index('documents.add') < code.index('= set_hybrid('),
       '%s: sets Hybrid right after making its test design' % name)
    # result file
    m.OUT = os.path.join(TMP, name + '.txt')
    txt, p = m.write_results(['PASS a', 'FAIL b', '   detail'], 'Add-in loaded from X.')
    body = open(p, encoding='utf-8').read()
    ok(p == m.OUT and 'PASS a' in body and 'FAIL b' in body and body.rstrip().endswith('FINISHED') and 'SOME FAIL' in body,
       '%s: the result file has a PASS/FAIL line per check and a verdict' % name)
    ok(os.path.dirname(os.path.join(tempfile.gettempdir(), 'x')) == tempfile.gettempdir() and "tempfile.gettempdir()" in code,
       '%s: the result file is in the system temp folder' % name)
    ok("print('Result file: ' + path)" in code, '%s: prints where the result file is' % name)
    if name == 'fusion_live_jobs':
        ok(m.recent_result() and 'SOME FAIL' in m.recent_result(), 'fusion_live_jobs: a second Run shows a recent result')
        ok("mid['bodies'] > b['bodies']" in code and 'a == b' in code,
           'fusion_live_jobs: Stop passes only if a tube existed before the Stop and the counts are back after it')
        ok("ended_by') == 'document'" in code, 'fusion_live_jobs: the document switch must end the job')

    # ---- round three: document and event hygiene, read from the code itself
    tree = ast.parse(src)
    top = {f.name: f for f in tree.body if isinstance(f, ast.FunctionDef)}
    allowed = {'run', 'stop', '_close_doc', '_close_docs'}

    def calls_in(node, attr):
        return [c for c in ast.walk(node) if isinstance(c, ast.Call) and isinstance(c.func, ast.Attribute) and c.func.attr == attr]

    def doc_call(c):
        """documents.add(...), <a document>.close(False) (Document.close(saveChanges)), <a document>.activate()."""
        t = ast.unparse(c.func)
        return ('documents.add' in t or t.endswith('.activate') or
                (t.endswith('.close') and len(c.args) == 1 and isinstance(c.args[0], ast.Constant) and c.args[0].value is False))
    bad = []
    for fname, fn in top.items():
        for inner in ast.walk(fn):
            if inner is fn:
                continue
            if isinstance(inner, (ast.FunctionDef, ast.Lambda, ast.ClassDef)):
                for c in calls_in(inner, 'add') + calls_in(inner, 'close') + calls_in(inner, 'activate'):
                    if doc_call(c):
                        bad.append('%s > %s: %s' % (fname, getattr(inner, 'name', 'lambda'), ast.unparse(c.func)))
        if fname not in allowed:
            for c in calls_in(fn, 'add') + calls_in(fn, 'close') + calls_in(fn, 'activate'):
                if doc_call(c):
                    bad.append('%s: %s' % (fname, ast.unparse(c.func)))
    for cls in [n for n in ast.walk(tree) if isinstance(n, ast.ClassDef)]:
        for f in cls.body:
            if isinstance(f, ast.FunctionDef) and f.name == 'notify':
                bad.append('a handler outside the allowed shape: %s.notify' % cls.name) if not (
                    f.body and isinstance(f.body[0], ast.If) and 'finished' in ast.unparse(f.body[0].test) and
                    isinstance(f.body[0].body[0], ast.Return)) else None
    ok(not bad, '%s: a design is opened, closed or activated only in run / stop / the close helper, and every event '
                'handler returns at once when the test is finished%s' % (name, ': ' + '; '.join(bad) if bad else ''))
    inside = []
    for node in ast.walk(tree):
        # in a handler class: nothing registered may be removed; in a nested function or lambda: no event unregistered
        # (a test's own model clean-up, body.deleteMe() inside run(), is the main path and allowed)
        names = ('unregisterCustomEvent', 'deleteMe', 'remove') if isinstance(node, ast.ClassDef) else ('unregisterCustomEvent',)
        if isinstance(node, (ast.ClassDef, ast.Lambda)) or (isinstance(node, ast.FunctionDef) and node not in tree.body):
            for c in ast.walk(node):
                if isinstance(c, ast.Call) and isinstance(c.func, ast.Attribute) and c.func.attr in names:
                    inside.append(ast.unparse(c.func))
    ok(not inside, '%s: no event handler, nested function or lambda unregisters an event or deletes a definition%s' % (
        name, ': ' + ', '.join(inside) if inside else ''))
    regs = calls_in(tree, 'registerCustomEvent')
    ok(all(not isinstance(c.args[0], ast.Constant) for c in regs),
       '%s: no custom event registered under a fixed id (%d registered; each id carries a per-run token)' % (name, len(regs)))

# ---- the jobs script's end and Stop, run against a stand-in app (conductor's rule, round three: nothing registered is
# removed from inside an event or a command; Stop, on the main path, removes it all, then closes the designs)
J = MODS['fusion_live_jobs']
LOGJ = []


class JEvent(object):
    def __init__(self, eid):
        self.eid, self.handlers = eid, []

    def add(self, h):
        self.handlers.append(h)

    def remove(self, h):
        LOGJ.append('remove handler ' + self.eid)
        self.handlers.remove(h)


class JCmdDef(object):
    def __init__(self, defs, cid):
        self.defs, self.cid = defs, cid

    def deleteMe(self):
        LOGJ.append('delete command ' + self.cid)
        self.defs.pop(self.cid, None)


class JApp(object):
    def __init__(self):
        self.events, self.defs, self.in_event = {}, {}, []
        self.userInterface = NS(commandDefinitions=NS(itemById=lambda i: self.defs.get(i)))

    def registerCustomEvent(self, eid):
        self.events[eid] = JEvent(eid)
        return self.events[eid]

    def unregisterCustomEvent(self, eid):
        LOGJ.append('unregister ' + eid + (' INSIDE AN EVENT' if self.in_event else ''))
        self.events.pop(eid, None)

    def fire(self, eid):
        self.in_event.append(eid)
        try:
            for h in list(self.events.get(eid, JEvent(eid)).handlers):
                h.notify(NS(additionalInfo='0'))
        finally:
            self.in_event.pop()


class JDoc(object):
    isValid = True

    def __init__(self, n):
        self.n = n

    def close(self, save):
        LOGJ.append('close ' + self.n + (' INSIDE AN EVENT' if APP_[0].in_event else ''))


APP_[0] = JApp()
J.OUT = os.path.join(TMP, 'et_live_jobs_stop.txt')
J.S.clear()
J.S.update({'started': True, 'token': 'aa', 'hooks': [], 'handlers': [], 'doc': JDoc('test design'), 'doc2': None})
J.S['ids'] = J._ids('aa')
APP_[0].defs[J.S['ids']['cmd']] = JCmdDef(APP_[0].defs, J.S['ids']['cmd'])
hits = []
fake_ct = NS(RUNNER=NS(drain=lambda e, timeout=0: (0, 0), violations=[]), _CMD={'def': 'the command', 'pending': None},
             _doc_hooks=[(JEvent('documentActivated'), 'doc handler')])
J.S['ct'] = fake_ct
J._hook(APP_[0], J.S['ids']['job'], lambda a: (hits.append('job'), J._finish()))      # the test's end, from an event
J._hook(APP_[0], J.S['ids']['beat'], lambda a: hits.append('beat'))
J.S['hooks_made'] = [x[0] for x in J.S['hooks']]
old = J._Handler(lambda a: hits.append('old run'), 'an earlier token')
old.notify(NS())
import contextlib  # noqa: E402
import io  # noqa: E402
with contextlib.redirect_stdout(io.StringIO()):     # its own report (of a test that never ran here) is not ours
    APP_[0].fire(J.S['ids']['job'])
ok(hits == ['job'] and all(J.S['token'] in i for i in J.S['ids'].values()),
   'fusion_live_jobs: a handler of this run acts, one of an earlier run does not; every id carries the run token %s' % J.S['ids'])
ok(not LOGJ and len(APP_[0].events) == 2 and J.S['ids']['cmd'] in APP_[0].defs and fake_ct._doc_hooks and
   fake_ct._CMD['def'] is None and J.S.get('finished'),
   'fusion_live_jobs: the end of the test, reached inside an event, removes nothing registered, deletes no command, '
   'touches no design; it only sets the finished flag and stops the add-in copy using the hidden command (log %s)' % LOGJ)
body = open(J.OUT, encoding='utf-8').read()
ok('NOW STOP THIS SCRIPT' in body.splitlines()[-1] and 'AFTER STOP' not in body,
   'fusion_live_jobs: the result file\'s last line tells the owner to stop the script')
hits[:] = []
APP_[0].fire(J.S['ids']['beat'])
ok(not hits, 'fusion_live_jobs: after the finished flag its handlers do nothing, although still registered until Stop')
J.stop()
ok(not APP_[0].events and not APP_[0].defs and not fake_ct._doc_hooks and LOGJ and LOGJ[-1] == 'close test design' and
   not any('INSIDE AN EVENT' in x for x in LOGJ) and
   all(LOGJ.index(x) < LOGJ.index('close test design') for x in LOGJ if x.startswith(('remove', 'unregister', 'delete'))) and
   sum(1 for x in LOGJ if x.startswith('unregister')) == 2,
   'fusion_live_jobs: stop() (the main path) removes both handlers, unregisters both events and deletes the hidden '
   'command BEFORE it closes the test design: %s' % LOGJ)
body = open(J.OUT, encoding='utf-8').read()
ok(body.rstrip().splitlines()[-1].startswith('AFTER STOP: PASS 2 of 2 events unregistered'),
   'fusion_live_jobs: after Stop one line says everything was removed: %s' % body.rstrip().splitlines()[-1])
J.S.clear()
J.S.update({'started': True, 'token': 'bb', 'hooks': [], 'handlers': [], 'doc': None, 'doc2': None, 'ids': J._ids('bb')})
J._hook(APP_[0], J.S['ids']['job'], lambda a: None)
J.S['hooks_made'] = [x[0] for x in J.S['hooks']]
with contextlib.redirect_stdout(io.StringIO()):
    J.stop()
body = open(J.OUT, encoding='utf-8').read()
ok('FAIL the script was stopped before the test had finished' in body and 'AFTER STOP: PASS 1 of 1' in body,
   'fusion_live_jobs: Stop before the end still writes a result that says so, and the after-Stop line')
jsrc = open(os.path.join(HERE, 'fusion_live_jobs.py'), encoding='utf-8').read()
jt = ast.parse(jsrc)
fns = {f.name: f for f in jt.body if isinstance(f, ast.FunctionDef)}


def called(fn):
    """The names of everything fn calls (f(...) or x.f(...)), from the code, not from its words."""
    out = set()
    for c in ast.walk(fn):
        if isinstance(c, ast.Call):
            out.add(c.func.attr if isinstance(c.func, ast.Attribute) else getattr(c.func, 'id', ''))
    return out


ev_path = called(fns['_finish']) | called(fns['_quiesce'])
ok(not (ev_path & {'remove', 'unregisterCustomEvent', 'deleteMe', 'close', 'activate', 'add', '_teardown', '_close_docs'}),
   'fusion_live_jobs: what runs on the event path (_finish, _quiesce) removes, unregisters, deletes and closes nothing')
td = ast.unparse(fns['_teardown'])
st_ = ast.unparse(fns['stop'])
rsrc = ast.unparse(fns['run'])
ok('.remove(' in td and 'unregisterCustomEvent' in td and 'deleteMe' in td and '.close(' not in td and
   st_.index('_teardown()') < st_.index('_close_docs()') and rsrc.index('_teardown()') < rsrc.rindex('_close_docs()'),
   'fusion_live_jobs: _teardown (removes, unregisters, deletes, closes no design) runs only from stop() and run()\'s own '
   'error path, before the designs are closed')
callers = [f for f, n in fns.items() if '_teardown' in called(n)]
ok(sorted(callers) == ['run', 'stop'], 'fusion_live_jobs: _teardown is called from run and stop only: %s' % callers)
ok(rsrc.index('documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)', rsrc.index("'live-switch'")) > 0 and
   "d2.close(False)" in rsrc and rsrc.index("d2.close(False)") < rsrc.index("act_route("),
   'fusion_live_jobs: the second design is opened and closed from Run itself, before the event-driven part starts')

# the nine older scripts: their ok_ values become PASS / FAIL lines
m = MODS['fusion_live_mounts']
ls = m.out_lines({'intent': 'hybrid', 'tests': {'mounts': {'ok_place': True, 'ok_pick': False, 'info_x': 3, 'ok': False}}})
ok(ls[0].startswith('PASS the test design is Hybrid') and 'PASS tests.mounts.ok_place' in ls and 'FAIL tests.mounts.ok_pick' in ls,
   'an older script\'s record becomes PASS / FAIL lines: %s' % ls[:3])
ls = MODS['fusion_live_merge'].out_lines({'intent': 'part', 'cases': [{'name': 'A', 'ok': True}, {'name': 'B', 'ok': False}], 'ok': False})
ok(ls[0].startswith('FAIL the test design is Hybrid') and 'PASS cases A ok' in ls and 'FAIL cases B ok' in ls,
   'a list of cases is one line each, and a design that is not Hybrid fails: %s' % ls[:3])
ls = MODS['fusion_live_cfd_stl'].out_lines({'intent': 'hybrid', 'error': 'Traceback: boom'})
ok(any(l.startswith('FAIL error') for l in ls), 'an error is a FAIL line')

# the layout helper
spec = importlib.util.spec_from_file_location('layout', os.path.join(HERE, 'layout_live_scripts.py'))
L = importlib.util.module_from_spec(spec)
spec.loader.exec_module(L)
dest = os.path.join(TMP, 'Scripts')
made = L.lay_out(dest, L.FIRST)
good = all(os.path.isfile(os.path.join(dest, n, n + '.py')) and
           json.load(open(os.path.join(dest, n, n + '.manifest')))['type'] == 'script' for n in L.FIRST)
ok(len(made) == 3 and good, 'layout_live_scripts: each script in a folder of its own name with a manifest of that name')

print('test_live_scripts: ' + ('%d FAIL' % len(FAILS) if FAILS else 'all pass'))
sys.exit(1 if FAILS else 0)
