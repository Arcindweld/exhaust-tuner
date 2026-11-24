"""The three first-run live scripts (fusion_live_release, fusion_live_persist, fusion_live_jobs), checked offline with a
stand-in for Fusion's API (they cannot run here; this checks the parts that decide whether a non-programmer gets a true
answer):
  - each has a plain "HOW TO RUN IT" header that says it must sit in a folder of the same name;
  - no hard-coded add-ins folder: the add-in is found by its manifest id through Application.scripts (a linked add-in
    included), else under ApplicationFolders.userDataPath or the standard per-OS folders, else a plain error naming
    what was tried;
  - the test design is set to Hybrid where the API has design intent, and left alone where it has not;
  - the result file goes to the system temp folder with one PASS/FAIL line per check and a verdict;
  - fusion_live_jobs never calls adsk.terminate() and shows a recent result instead of starting over; its Stop check
    needs a part built before the Stop and gone after;
  - layout_live_scripts.py lays each script out in a folder of its own name with a manifest of the same name.
   python3 tests/test_live_scripts.py"""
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


for name in ('fusion_live_release', 'fusion_live_persist', 'fusion_live_jobs'):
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
    spec.loader.exec_module(m)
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
    ok('= set_hybrid(des)' in code and code.index('documents.add') < code.index('= set_hybrid(des)'),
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
