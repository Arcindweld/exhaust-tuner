"""Keep-outs and route data kept in the design (persist.py, cadtools' attribute glue; docs/ADDIN_RELIABILITY_2026-11-23.md
item 3), offline with a fake attribute store standing in for Fusion's Attributes API:
  - Set keep-outs and Mark hot write an 'ExhaustTuner'/'keepout' attribute on each body (name, hot, revisionId);
    clearing a body from the list takes its mark off;
  - after a "restart" (the add-in's memory emptied) the next action reads them back, hot marks included, and says so;
  - a keep-out whose revisionId moved since it was set is named in the note (its current shape is what is checked) and
    its record updated; an attribute whose body was deleted is dropped;
  - another document's keep-outs are not used: switching documents forgets them and reads the new one's;
  - a changed keep-out is meshed again (the cache is keyed by revisionId);
  - each built tube carries a 'route' record; stale_report says when the tube or a keep-out it was routed past has
    changed, and when the last clearance check is out of date; savedState returns all of it with the last route
    request.
   python3 tests/test_persist.py"""
import json
import os
import sys
import types

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))

FAILS = []


def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond:
        FAILS.append(msg)


adsk = types.ModuleType('adsk')
core = types.ModuleType('adsk.core')
fusion = types.ModuleType('adsk.fusion')
adsk.core, adsk.fusion = core, fusion
for n in ('HTMLEventHandler', 'CommandCreatedEventHandler', 'InputChangedEventHandler', 'CommandEventHandler', 'ApplicationEventHandler', 'CustomEventHandler'):
    setattr(core, n, object)
sys.modules.update({'adsk': adsk, 'adsk.core': core, 'adsk.fusion': fusion})

import cadtools as CT    # noqa: E402
import persist as PST    # noqa: E402


class Store(object):
    """Fusion's attributes, as persist.py sees them: values on entities, found by name across the design."""

    def __init__(self):
        self.vals = {}           # (id(entity), name) -> [entity, value]
        self.alive = set()

    def find(self, name):
        out = []
        for (eid, n), rec in list(self.vals.items()):
            if n == name:
                out.append((rec[0] if eid in self.alive else None, rec[1], (eid, n)))
        return out

    def set(self, ent, name, value):
        self.alive.add(id(ent))
        self.vals[(id(ent), name)] = [ent, value]

    def get(self, ent, name):
        rec = self.vals.get((id(ent), name))
        return rec[1] if rec else None

    def drop(self, h):
        self.vals.pop(h, None)


class Body(object):
    objectType = 'adsk::fusion::BRepBody'

    def __init__(self, name, rev='r1'):
        self.name, self.entityToken, self.revisionId, self.isValid = name, 'tok-' + name, rev, True
        self.assemblyContext = None


STORES = {'Design A': Store(), 'Design B': Store()}
DOC = ['Design A']
CT.STORE = None
CT._store = lambda: STORES[DOC[0]]
CT._app = types.SimpleNamespace(activeDocument=property(lambda s: None))
CT._doc_key = lambda: (DOC[0], None)
ROOT = types.SimpleNamespace(name='root')
CT._root = lambda: ROOT
SEL = []
CT._selected = lambda *a: list(SEL)
CT._bodies_of = lambda ents: list(ents)
CT._resolve = lambda tok, b: b
CT._KO_DOC[0] = None

scan, frame, turbo = Body('Scan'), Body('Frame'), Body('Turbo')
for b in (scan, frame, turbo):
    STORES['Design A'].alive.add(id(b))
SEL[:] = [scan, frame, turbo]
r = CT.dispatch('setKeepouts', '{}')
st = STORES['Design A']
vals = {v[0].name: PST.loads(v[1]) for k, v in st.vals.items() if k[1] == 'keepout'}
ok(r['ok'] and 'kept in the design' in r['msg'] and sorted(vals) == ['Frame', 'Scan', 'Turbo'] and vals['Scan']['rev'] == 'r1',
   'Set keep-outs writes a keepout attribute on each body: %s' % sorted(vals))
SEL[:] = [turbo]
r = CT.dispatch('setHotKeepouts', '{}')
vals = {v[0].name: PST.loads(v[1]) for k, v in st.vals.items() if k[1] == 'keepout'}
ok(vals['Turbo']['hot'] and not vals['Scan']['hot'], 'Mark hot is written too')

# "restart": the add-in's memory is empty; the design still has the marks
CT._keepouts[:] = []
CT._hot_tokens.clear()
CT._KO_DOC[0] = None
r = CT.dispatch('savedState', '{}')
ok([k['name'] for k in r['keepouts']] and sorted(k['name'] for k in r['keepouts']) == ['Frame', 'Scan', 'Turbo'] and
   [k['name'] for k in r['keepouts'] if k['hot']] == ['Turbo'] and 'read back from the design' in r['msg'],
   'after a restart they are read back with the hot mark: ' + r['msg'][:120])
ok(len(CT._keepouts) == 3 and CT._hot_tokens == {'tok-Turbo'}, 'and are the keep-outs in use')

# a keep-out changed since it was set, one deleted
CT._keepouts[:] = []
CT._hot_tokens.clear()
frame.revisionId = 'r2'
st.alive.discard(id(scan))           # the scan was deleted: its attribute has no parent now
notes = CT._ensure_keepouts()
ok([k[1] for k in CT._keepouts] == ['Frame', 'Turbo'] or sorted(k[1] for k in CT._keepouts) == ['Frame', 'Turbo'],
   'a deleted body is not restored: %s' % [k[1] for k in CT._keepouts])
ok(any('Frame changed since it was set as a keep-out' in n for n in notes), 'the changed one is named: %s' % notes[-1:])
ok(not any(k == (id(scan), 'keepout') for k in st.vals), 'the deleted body\'s attribute is dropped')
ok(PST.loads(st.get(frame, 'keepout'))['rev'] == 'r2', 'and the changed one\'s record now holds its new revision')
notes2 = (CT._keepouts.clear(), CT._ensure_keepouts())[1]
ok(notes2 and not any('changed' in n for n in notes2), 'so the next restore does not say it again')

# another document: its own keep-outs, none of the first one's
DOC[0] = 'Design B'
other = Body('Other scan')
STORES['Design B'].alive.add(id(other))
STORES['Design B'].set(other, 'keepout', PST.keepout_value('Other scan', False, 'r9'))
notes = CT._ensure_keepouts()
ok([k[1] for k in CT._keepouts] == ['Other scan'] and not CT._hot_tokens, 'switching documents: the other design\'s keep-outs only (%s)' % [k[1] for k in CT._keepouts])
DOC[0] = 'Design A'
CT._ensure_keepouts()
ok(sorted(k[1] for k in CT._keepouts) == ['Frame', 'Turbo'], 'and back: the first design\'s again')

# a changed keep-out is meshed again
calls = []


class MeshBody(Body):
    objectType = 'adsk::fusion::MeshBody'

    @property
    def displayMesh(self):
        calls.append(self.revisionId)
        return types.SimpleNamespace(nodeCoordinatesAsDouble=[0, 0, 0, 1, 0, 0, 0, 1, 0], nodeIndices=[0, 1, 2])

    boundingBox = types.SimpleNamespace(minPoint=types.SimpleNamespace(x=0, y=0, z=0), maxPoint=types.SimpleNamespace(x=1, y=1, z=0))


m = MeshBody('Mesh scan')
CT._mesh_cache.clear()
CT._keepout_mesh(m)
CT._keepout_mesh(m)
m.revisionId = 'r2'
CT._keepout_mesh(m)
ok(calls == ['r1', 'r2'], 'the scan is meshed once per revision: %s' % calls)

# route records and stale data
tube = Body('Primary 1', rev='t1')
st.alive.add(id(tube))
CT._record_route(tube, 'Primary 1', 4.445, 0.1651, [('line', (0, 0, 0), (10, 0, 0), 10.0)], {'length': 10.0, 'lra': [{'L': 10.0, 'R': None, 'A': None, 'CLR': None}]})
rec = PST.loads(st.get(tube, 'route'))
ok(rec and rec['od_cm'] == 4.445 and rec['rev'] == 't1' and rec['keepouts'] == {'Frame': 'r2', 'Turbo': 'r1'} and rec['lra'][0]['L'] == 10.0,
   'a built tube records its size, bend table, revision and the keep-outs\' revisions')
ok(CT.stale_report() == [], 'nothing changed: nothing stale')
tube.revisionId = 't2'
turbo.revisionId = 'r5'
rep = CT.stale_report()
ok(any('Primary 1 has changed since the add-in built it' in x for x in rep) and any('Turbo has changed' in x for x in rep),
   'the tube and a keep-out changed: %s' % rep)
st.set(ROOT, 'clearance', PST.clearance_value([{'a': 'Primary 1', 'b': 'Frame', 'd': 2.0}], {'Primary 1': 't2', 'Frame': 'r2', 'Turbo': 'r5'}, 1.27))
CT._bodies_by_name = lambda names: [b for b in (tube, frame, turbo) if b.name in names]
ok(not any('clearance check' in x for x in CT.stale_report()), 'a clearance check made on the current revisions is not stale')
frame.revisionId = 'r3'
ok(any('The clearance check of' in x and 'Frame has changed' in x for x in CT.stale_report()), 'once the frame changes, it is: %s' % [x for x in CT.stale_report() if 'clearance check' in x])
st.set(ROOT, 'routeInputs', PST.dumps({'mode': 'header', 'od_mm': 44.45}))
r = CT.dispatch('savedState', '{}')
ok(r['route_inputs'] == {'mode': 'header', 'od_mm': 44.45} and r['stale'] and 'out of date' in r['msg'], 'savedState: the last route request and the stale list')
ok(PST.stale({'a': 1, 'b': 2}, {'a': 1}) == [('b', 'is no longer in the design')] and PST.loads('not json') is None,
   'a body gone is stale; a bad value reads as nothing')

# round three, live fact (d): an attribute written through an occurrence proxy is found by findAttributes, not by the
# native body's attributes.itemByName. The add-in must read keep-outs and route records with find, never get.
import re as _re                                    # noqa: E402
src = open(os.path.join(os.path.dirname(HERE), 'cadtools.py'), encoding='utf-8').read()
gets = _re.findall(r"\b(st_?)\.get\(([^,]+),\s*'(\w+)'", src)
ok(gets and all(arg.strip() in ('r', 'r_', 'root', '_root()') and name in ('routeInputs', 'clearance') for _v, arg, name in gets),
   'cadtools reads a record with get() only on the root component (routeInputs, clearance): %s' % gets)


class ProxyStore(Store):
    """Live fact (d): a write through a proxy stays with the proxy; the native body's get does not see it."""


held_nat = Body('Held scan')
held = Body('Held scan')
held.nativeObject, held.assemblyContext, held.entityToken = held_nat, types.SimpleNamespace(fullPathName='Holder:1', name='Holder:1'), 'tok-proxy-held'
pst = ProxyStore()
pst.alive.update([id(held), id(held_nat)])
STORES['Design C'] = pst
DOC[0] = 'Design C'
CT._KO_DOC[0] = None
CT._keepouts[:] = []
SEL[:] = [held]
CT.dispatch('setKeepouts', '{}')
ok(pst.get(held_nat, 'keepout') is None and any(e is held for e, _v, _h in pst.find('keepout')),
   'stand-in: written through the proxy, findAttributes finds it and the native body\'s itemByName does not')
CT._keepouts[:] = []
CT._KO_DOC[0] = None
CT._place_keepout = lambda ent, paths: [ent]
CT._ensure_keepouts()
ok([k[2] for k in CT._keepouts] == [held], 'after a restart the add-in reads it back (through find): %s' % [k[1] for k in CT._keepouts])

print('test_persist: ' + ('%d FAIL' % len(FAILS) if FAILS else 'all pass'))
sys.exit(1 if FAILS else 0)
