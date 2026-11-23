"""Pass 3 and pass 4 of the preset research (docs/RESEARCH_PRESETS_2026-11-23.md) as a fixed list of corrections for
apply_corrections.js (workshop round 2026-11-24). Read-only on the page: reads the exported preset lines
(tools/validation/presets/worklist.json, from export.js) and validation/preset-data/presets_verified.json, and writes
tools/validation/presets/p34_corrections.json. The list is frozen once made, so applying it stays idempotent.

Rule (the same as apply_corrections.js, CORRECTIONS item 1): a value is filled only where the preset has none; a
high-confidence value is applied; a medium-confidence one only when the record gives two or more sources, and its note
says "medium confidence"; low and unverified values are not applied. A value that differs from the preset's own is
not changed here: it is listed under "differ" for the owner.   python3 -I tools/validation/presets/make_p34.py"""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
# the base: the preset lines as they were before this list was applied (windows-app at 269cf13, exported with
#   git show 269cf13:web/index.html > base.html; PRESET_PAGE=base.html PRESET_OUT=worklist_base.json node export.js)
# so that rerunning this script after the list went in gives the same list
W = json.load(open(os.path.join(HERE, 'worklist_base.json')))['items']
V = json.load(open(os.path.join(ROOT, 'validation', 'preset-data', 'presets_verified.json')))
SKIP = {'ford-62-boss', 'ford-62-boss-p4'}      # handled by hand in apply_corrections.js (firing-order conflict)
# lines that carry more than one engine version, where the record gives one version's figure (pass 4: "the Golf R and
# S3 on the same line differ, not checked")
SKIP_LINES = {'EA113 2.0 TFSI (Mk5 GTI, Mk6 Golf R, S3 8P, Audi A4 B7)'}


def idle_value(x):
    """A warm idle as a number: 850, '1,200 +/- 100' (1200) or '1,100-1,300' (the middle)."""
    v = x.get('v')
    if isinstance(v, (int, float)):
        return int(v)
    if isinstance(v, str):
        t = v.replace(',', '')
        m = re.fullmatch(r'\s*(\d+)\s*-\s*(\d+)\s*', t)
        if m:
            return (int(m.group(1)) + int(m.group(2))) // 2
        m = re.match(r'\s*(\d+)', t)
        if m:
            return int(m.group(1))
    return None


def usable(x):
    if not isinstance(x, dict) or x.get('tag') not in ('verified',) or not isinstance(x.get('v'), (int, float)):
        return None
    if x.get('conf') == 'high':
        return 'high'
    if x.get('conf') == 'medium' and len(set(x.get('src') or [])) >= 2:
        return 'medium'
    return None


def title(ids):
    t = []
    for i in ids or []:
        s = V['sources'].get(i)
        if s:
            t.append('%s, %s' % (s['by'], s['title']))
    return '; '.join(t[:2])


fixes, differ, seen = {}, [], set()
for e in V['engines']:
    if e['id'] in SKIP:
        continue
    rx = re.compile(e['match'])
    g = e.get('geometry') or {}
    for p in W:
        if not rx.search(p['name']) or p['name'] in SKIP_LINES:
            continue
        f = fixes.setdefault(p['name'], {'set': {}, 'fix': [], 'src': [], 'medium': False, 'idle': None})

        def add(k, val, x, txt):
            if k in f['set']:
                return
            q = usable(x)
            if not q:
                return
            f['set'][k] = val
            f['src'] += [s for s in x.get('src') or [] if s not in f['src']]
            f['fix'].append(txt + ' (' + title(x.get('src')) + ')' + (' (medium confidence)' if q == 'medium' else ''))
        rv = e.get('rev_limit_rpm')
        if isinstance(rv, dict) and isinstance(rv.get('v'), (int, float)):
            if p.get('red') is None:
                add('red', int(rv['v']), rv, 'rev limit %s RPM added' % format(int(rv['v']), ','))
            elif abs(p['red'] - rv['v']) >= 50:
                differ.append([p['name'], 'red', p['red'], rv['v'], rv.get('conf'), len(rv.get('src') or [])])
        b, s = g.get('bore_mm'), g.get('stroke_mm')
        if isinstance(b, dict) and isinstance(s, dict) and not p.get('bore') and usable(b) and usable(s):
            add('bore', b['v'], b, 'bore and stroke %s × %s mm (%.3f × %.3f in) added' % (b['v'], s['v'], b['v'] / 25.4, s['v'] / 25.4))
            if 'bore' in f['set']:
                f['set']['stroke'] = s['v']
                f['bs'] = (b.get('src') or [None])[0]
        cr = e.get('cr')
        if isinstance(cr, dict) and isinstance(cr.get('v'), (int, float)):
            if not p.get('cr'):
                add('cr', cr['v'], cr, 'compression %s:1 added' % cr['v'])
            elif abs(p['cr'] - cr['v']) >= 0.05:
                differ.append([p['name'], 'cr', p['cr'], cr['v'], cr.get('conf'), len(cr.get('src') or [])])
        # stock exhaust and intake as the record states them: the preset format has no fields for these (exStock, kd), so
        # they go to the note as text (verified values only, high or medium confidence)
        for part in ('exhaust', 'intake'):
            for k, x in (e.get(part) or {}).items():
                if isinstance(x, dict) and x.get('tag') == 'verified' and x.get('conf') in ('high', 'medium') and x.get('v') not in (None, ''):
                    t = '%s %s: %s' % (part, k.replace('_', ' '), x['v'] if not isinstance(x['v'], dict) else ', '.join('%s %s' % kv for kv in x['v'].items()))
                    st = f.setdefault('stock', [])
                    if t not in st:
                        st.append(t)
                        f['src'] += [q for q in x.get('src') or [] if q not in f['src']]
        il = e.get('idle_rpm')
        if isinstance(il, dict) and idle_value(il) and not p.get('idle') and f['idle'] is None:
            q = usable(dict(il, v=idle_value(il)))
            if q:
                f['idle'] = [idle_value(il), (il.get('src') or [None])[0], q, str(il['v']) + ('; ' + il['note'] if il.get('note') else '')]
out = [{'name': n, **{k: v for k, v in f.items() if v not in (None, [], {}, False) or k == 'set'}} for n, f in sorted(fixes.items())
       if f['set'] or f['idle'] or f.get('stock')]
json.dump({'about': 'made by make_p34.py from worklist.json and presets_verified.json (%d records); applied by apply_corrections.js'
           % len(V['engines']), 'fixes': out, 'differ': differ}, open(os.path.join(HERE, 'p34_corrections.json'), 'w'), indent=1, ensure_ascii=False)
print('%d preset lines get a value; %d values differ (listed, not changed)' % (len(out), len(differ)))
for k in ('red', 'bore', 'cr'):
    print(' ', k, sum(1 for o in out if k in o['set']))
print('  idle', sum(1 for o in out if o.get('idle')))
