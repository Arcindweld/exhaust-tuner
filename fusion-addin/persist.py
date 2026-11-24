"""Keep-outs and route data kept in the design, so they survive closing Fusion (docs/ADDIN_RELIABILITY_2026-11-23.md
item 3).

Until 4.25.0 the keep-outs (and which are hot) lived in a Python list and were gone after a restart, and nothing told
the user when a body had been changed since it was measured. Now, with Fusion's Attributes API (named string values on
entities, searched with Design.findAttributes; values are strings, so JSON), under the group 'ExhaustTuner':
  keepout     on each keep-out body: {"hot", "rev", "name"}        (set by Set keep-outs / Mark hot)
  route       on each tube the add-in built: {"od_cm", "wall_cm", "clr_cm", "length_cm", "lra", "rev", "keepouts"}
  routeInputs on the design's root component: the page's last route request (what the inputs were)
  clearance   on the design's root component: the last clearance rows with the revisionId of every body involved
"rev" is BRepBody.revisionId (it changes whenever the body is modified, API reference) at the time; a record whose
bodies' revisionIds differ now is reported stale ("changed since it was measured / built"). An attribute can outlive
its entity (parent None): those are dropped.

The Fusion calls are one small adapter in cadtools (an object with find(name) -> [(entity or None, value, handle)],
set(entity, name, value), drop(handle)); everything here is plain Python and is tested with a fake store
(tests/test_persist.py)."""
import json
import time

GROUP = 'ExhaustTuner'


def dumps(d):
    return json.dumps(d, sort_keys=True, separators=(',', ':'))


def loads(s):
    try:
        v = json.loads(s)
        return v if isinstance(v, dict) else None
    except (TypeError, ValueError):
        return None


def keepout_value(name, hot, rev, occ=None):
    """occ (round two): the assembly-context paths (Occurrence.fullPathName, e.g. "Car:1+Scan:1") the body was picked
    in. An attribute lives on the native body, in its component's own frame, so a keep-out inside a moved
    sub-component must be put back in its occurrence to sit where it was picked. Left out for a body in the root (the
    record is then exactly as before)."""
    v = {'name': name, 'hot': bool(hot), 'rev': rev, 'set': time.strftime('%Y-%m-%d %H:%M')}
    if occ:
        v['occ'] = sorted(set(occ))
    return dumps(v)


def route_value(name, od_cm, wall_cm, clr_cm, length_cm, lra, rev, keepout_revs, target_cm=None, gap_cm=None):
    return dumps({'name': name, 'od_cm': od_cm, 'wall_cm': wall_cm, 'clr_cm': clr_cm, 'length_cm': length_cm,
                  'target_cm': target_cm, 'gap_cm': gap_cm, 'lra': lra or [], 'rev': rev, 'keepouts': keepout_revs or {},
                  'built': time.strftime('%Y-%m-%d %H:%M')})


def clearance_value(rows, revs, gap_cm):
    return dumps({'rows': rows, 'revs': revs, 'gap_cm': gap_cm, 'measured': time.strftime('%Y-%m-%d %H:%M')})


def restore_keepouts(found, token_of, name_of, rev_of, place=None, lost=None):
    """found: store.find('keepout'). Returns (keepouts [(token, name, entity)], hot tokens, changed names, orphans
    [handle]): the bodies that still exist, in the order found, those marked hot, those whose revisionId moved since
    they were set (their current shape is what any check uses; the note says so), and attributes left by deleted
    bodies. place(entity, paths) -> [(entity in its assembly context, or None when that occurrence is gone)]: round
    two, a body picked inside sub-components comes back as the proxy in each occurrence it was picked in (the attribute
    hands back the native body); without place, or for a record with no paths, the entity as found. lost: a list that
    gets the names of keep-outs whose occurrence could not be found (they come back as the native body)."""
    keep, hot, changed, orphans, seen = [], set(), [], [], set()
    for ent, value, handle in found:
        v = loads(value)
        if ent is None or v is None:
            orphans.append(handle)
            continue
        paths = v.get('occ') or []
        ents = [ent]
        if paths and place is not None:
            placed = place(ent, paths)
            ents = [e for e in placed if e is not None]
            if len(ents) < len(placed) and lost is not None:
                lost.append(v.get('name') or name_of(ent) or 'body')
            if not ents:
                ents = [ent]
        for e in ents:
            tok = token_of(e)
            if tok in seen:
                continue
            seen.add(tok)
            nm = name_of(e) or v.get('name') or 'body'
            keep.append((tok, nm, e))
            if v.get('hot'):
                hot.add(tok)
            now = rev_of(e)
            if v.get('rev') is not None and now is not None and now != v.get('rev'):
                changed.append(nm)
    return keep, hot, changed, orphans


def stale(revs_then, revs_now):
    """Names whose revisionId differs now (or that are gone: None now). revs_*: {name: rev}."""
    out = []
    for k, r in sorted((revs_then or {}).items()):
        now = revs_now.get(k, None)
        if r is None:
            continue
        if now is None:
            out.append((k, 'is no longer in the design'))
        elif now != r:
            out.append((k, 'has changed'))
    return out


def stale_words(what, items, verb='is'):
    """'The clearance check of 2026-11-23 10:00 is out of date: Frame has changed since.'"""
    if not items:
        return ''
    return '%s %s out of date: %s since.' % (what, verb, '; '.join('%s %s' % (k, why) for k, why in items))
