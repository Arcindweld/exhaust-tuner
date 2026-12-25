"""The "Build mandrel tube" dialog without Fusion: the maker, material and jig lists, what shows for each maker, and what OK sends.
A stand-in for the few Fusion calls it uses.   python3 fusion-addin/tests/test_mandrel_dialog.py"""
import os, sys, types
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
bad = 0


class Any(type):
    def __getattr__(cls, k):
        if k.startswith('__'):
            raise AttributeError(k)
        return Stub


class Stub(metaclass=Any):
    def __init__(self, *a, **k):
        pass


def module(n):
    m = types.ModuleType(n)
    m.__getattr__ = lambda k: Stub
    sys.modules[n] = m
    return m


adsk = module('adsk')
adsk.core, adsk.fusion, adsk.cam = module('adsk.core'), module('adsk.fusion'), module('adsk.cam')
adsk.core.DialogResults = types.SimpleNamespace(DialogYes=1, DialogNo=2, DialogOK=3)
import cadtools as C


def ok(c, m):
    global bad
    print(('PASS ' if c else 'FAIL ') + m)
    bad += not c


class Item:
    def __init__(self, box, name):
        self.box, self.name = box, name


class Items:
    def __init__(self, box):
        self.box, self.a = box, []

    count = property(lambda s: len(s.a))

    def item(self, i):
        return self.a[i]

    def add(self, name, on, icon=''):
        self.a.append(Item(self.box, name))
        if on:
            self.box.selectedItem = self.a[-1]
        return self.a[-1]

    def clear(self):
        self.a, self.box.selectedItem = [], None


class Input:
    def __init__(self, i, value=None):
        self.id, self.value, self.isVisible, self.selectedItem, self.selectionCount = i, value, True, None, 0
        self.listItems = Items(self)

    def addSelectionFilter(self, _f):
        pass

    def setSelectionLimits(self, _a, _b):
        pass

    def pick(self, name):
        self.selectedItem = next(x for x in self.listItems.a if x.name == name)


class Inputs:
    def __init__(self):
        self.d = {}

    def put(self, i, v=None):
        self.d[i] = Input(i, v)
        return self.d[i]

    itemById = lambda s, i: s.d[i]
    addSelectionInput = lambda s, i, _n, _t: s.put(i)
    addValueInput = lambda s, i, _n, _u, v: s.put(i, v)
    addStringValueInput = lambda s, i, _n, v: s.put(i, v)
    addDropDownCommandInput = lambda s, i, _n, _st: s.put(i)


said, sent = [], []
C._handlers = []                  # the add-in's start gives it this list
C._ui = types.SimpleNamespace(messageBox=lambda *a: said.append(a[0]) or 2)
C._design = lambda: types.SimpleNamespace(unitsManager=types.SimpleNamespace(defaultLengthUnits='in'))
C.adsk.core.ValueInput = types.SimpleNamespace(createByReal=lambda v: v)
ev = lambda: types.SimpleNamespace(add=lambda h: None)
ins = Inputs()
cmd = types.SimpleNamespace(commandInputs=ins, execute=ev(), inputChanged=ev())
C._MandrelCreated().notify(types.SimpleNamespace(command=cmd))
ok(not said, 'the dialog opens' + (': ' + said[0][-300:] if said else ''))
names = lambda i: [x.name for x in ins.d[i].listItems.a]
ok(names('mdMaker')[2:6] == ['JMD Tubes', 'Stainless Bros', 'Vibrant', 'Alucon'] and ins.d['mdMaker'].selectedItem.name == 'JMD Tubes', 'your main suppliers come first')
ok(names('mdMaterial') == ['304 stainless', 'mild steel', 'aluminum'] and not ins.d['md_leg'].isVisible, 'JMD: its materials, and no leg to type')
ch = lambda: C._MandrelChanged().notify(types.SimpleNamespace(input=ins.d['mdMaker'], inputs=ins))
ins.d['mdMaterial'].pick('aluminum')
ins.d['mdMaker'].pick('Vibrant')
ch()
ok(names('mdMaterial') == ['304 stainless', 'aluminum'] and ins.d['mdMaterial'].selectedItem.name == 'aluminum', 'the material stays when the next maker has it')
ins.d['mdMaker'].pick('Ticon Industries')
ch()
ok(ins.d['mdMaterial'].selectedItem.name == 'titanium', 'and changes when it does not')
ins.d['mdMaker'].pick('Alucon')
ch()
ok(names('mdMaterial') == ['aluminum'] and ins.d['md_leg'].isVisible, 'Alucon: aluminum, and the leg is typed, because it does not give one')
ins.d['mdMaker'].pick(C.BST.ORDER)
ch()
ok(ins.d['md_leg'].isVisible, 'made to order: the leg is typed')
ins.d['mdMaker'].pick('JMD Tubes')
ch()
ins.d['mdJig'].pick('Cradles on one frame')
C._dispatch = lambda a, d: sent.append((a, C.json.loads(d))) or {'ok': True, 'msg': 'm', 'buy': ['x'], 'sheet': '', 'tubes': [{'name': 'Tube1', 'text': 't', 'csv': 'c'}]}
a = types.SimpleNamespace(command=cmd, executeFailed=False, executeFailedMessage='')
C._MandrelExecute().notify(a)
ok(not a.executeFailed and sent and sent[0][1]['maker'] == 'JMD Tubes' and sent[0][1]['jig'] == 'base' and abs(sent[0][1]['od_mm'] - 76.2) < 1e-9, 'OK sends the maker, the material and the jig' + a.executeFailedMessage[-300:])
ok(C._MANDREL_PICK['jig'] == 'Cradles on one frame', 'and they are there again next time')
print('ALL PASS' if not bad else 'FAILED %d' % bad)
sys.exit(bool(bad))
