"""What live Fusion does that the offline stand-ins must do too (measured on the first live run, Fusion 2706.1.17,
Python 3.14, Windows; docs/ADDIN_LIVE_RUN_2026-11-24.md). The offline tests passed while the add-in failed live in
exactly these four ways, so every stand-in of the API parts below takes its behaviour from here:
  (a) ANY change to the design clears the active selection: root.attributes.add(...) took activeSelections.count from 2
      to 0; an attribute write on a selected sketch line did the same; so did adding a body through a base feature.
      Selections() is a ui.activeSelections that empties whenever changed() is called, and logs every read, so a test
      can say whether an action read the selection after the design had changed (the order fault of 4.26.0).
  (b) TemporaryBRepManager.planeIntersection(body, plane) returns a wire body when the plane cuts the body (exactly at
      an end face too) and RAISES RuntimeError("2 : InternalValidationError : result") when the plane misses it (0.1 mm
      past either end of a 100 mm tube). plane_misses() raises that error.
  (c) combineFeatures.add with Join on two bodies that do not touch succeeds (health 0) and leaves TWO bodies in the
      component, named "X" and "X (1)", each one lump; not one body with two lumps. join_names() says what is left.
  (d) Attributes written through an occurrence proxy of a body are found by design.findAttributes but are NOT returned
      by nativeBody.attributes.itemByName(group, name) on the native body. AttrStore keeps them that way.
Nothing here imports Fusion."""
import types

LIVE_MISS_ERROR = '2 : InternalValidationError : result'
_SELECTIONS = []        # every Selections made (changed() empties them all: there is one UI)
CHANGES = []            # what changed the design, in order


class Selections(object):
    """ui.activeSelections: count, item(i) (with .entity and .point), add, clear. Empties on changed() (fact a)."""

    def __init__(self, ents=()):
        self.items = []
        self.log = []           # ('read', count, n changes so far) / ('change', what)
        for e in ents:
            self.add(e)
        _SELECTIONS.append(self)

    def set(self, ents, points=None):
        self.items = [types.SimpleNamespace(entity=e, point=(points[i] if points else None)) for i, e in enumerate(ents)]

    def add(self, e, point=None):
        self.items.append(types.SimpleNamespace(entity=e, point=point))
        return True

    def clear(self):
        self.items = []
        return True

    @property
    def count(self):
        self.log.append(('read', len(self.items), len(CHANGES)))
        return len(self.items)

    def item(self, i):
        return self.items[i]

    def _changed(self, what):
        self.log.append(('change', what))
        self.items = []

    def reads_after_change(self):
        """Reads of the selection made after the design had changed (each one would find it empty live)."""
        seen, out = False, []
        for x in self.log:
            if x[0] == 'change':
                seen = True
            elif seen:
                out.append(x)
        return out

    def forget(self):
        self.log = []


def changed(what='a change'):
    """The design changed (an attribute write, a feature, a body, a delete): every selection is cleared (fact a)."""
    CHANGES.append(what)
    for s in _SELECTIONS:
        s._changed(what)


def plane_misses():
    """planeIntersection with a plane that does not cut the body (fact b)."""
    raise RuntimeError(LIVE_MISS_ERROR)


def spans_touch(a, b, tol=1e-6):
    """Two closed intervals (lo, hi) touch or overlap."""
    return a[0] <= b[1] + tol and b[0] <= a[1] + tol


def join_names(target_name, tool_touches):
    """Names left in the component after a Join of a target with tools (fact c): one body when every tool touches the
    target (or a tool that touches), else the target plus 'X (1)', 'X (2)' ... for each tool that touches nothing."""
    names, k = [target_name], 0
    for t in tool_touches:
        if not t:
            k += 1
            names.append('%s (%d)' % (target_name, k))
    return names


class AttrStore(object):
    """cadtools' attribute store (find / set / get / drop) with fact (d): a write through an occurrence proxy is kept
    with the proxy; find (findAttributes) hands back that proxy as the parent; get on the native body does not see it.
    A write on a native body (no assemblyContext) behaves as before. Every write and drop is a change (fact a)."""

    def __init__(self):
        self.recs = []          # [entity written on (the proxy for a proxy write), name, value]

    def _rec(self, ent, name):
        for r in self.recs:
            if r[0] is ent and r[1] == name:
                return r
        return None

    def records(self):
        return [(e, n, v) for e, n, v in self.recs]

    def put(self, ent, name, value):
        """Store a record without counting it as a change (a test setting up what an earlier session left)."""
        r = self._rec(ent, name)
        if r is None:
            self.recs.append([ent, name, value])
        else:
            r[2] = value

    def find(self, name):
        return [(e, v, (e, n)) for e, n, v in self.recs if n == name]

    def set(self, ent, name, value):
        changed('attribute write ' + name)
        self.put(ent, name, value)

    def get(self, ent, name):
        r = self._rec(ent, name)            # the native body does not see what was written through a proxy
        return r[2] if r else None

    def drop(self, h):
        changed('attribute drop')
        self.recs = [r for r in self.recs if not (r[0] is h[0] and r[1] == h[1])]
