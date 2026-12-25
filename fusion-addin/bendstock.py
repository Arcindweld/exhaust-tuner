"""Which bends to buy for a mandrel tube, and how to cut the pieces out of them. Plain Python (tests/test_bendstock.py); the
bends on sale are in bendstock_data.py. Lengths in cm like the rest of the add-in, the table itself in inches.

A bend can be used three ways. At its own angle it keeps a leg on both ends. Cut down to a smaller angle, the saw goes through
the curve: that end has no leg at all, so a piece at an angle nobody sells has one leg at most. And what is left over is a
second piece with the other leg, so two small bends can come out of one."""
import math

try:
    from .bendstock_data import ROWS
except ImportError:                    # the tests import it as a plain module
    from bendstock_data import ROWS

IN = 2.54
GENERIC, ORDER = 'Any maker (45, 90 and 180)', 'Bent to order at my angles'
ANGLE_TOL = 0.5         # degrees: a drawn bend this near a sold one is that bend
CLR_TOL = 0.03          # inches: 2.62 and 2.625 are one radius
KERF = 0.0625 * IN      # the saw
SHARE = 1.5             # degrees the saw may take in all from pieces that share a bend (two 45s out of a 90 on a 3 in radius: 1.2)
TRIM = 0.25 * IN        # off a leg that is sold as "about" its length, to square its end


def makers():
    return [GENERIC, ORDER] + sorted(set(r[0] for r in ROWS), key=lambda b: (['JMD Tubes', 'Stainless Bros', 'Vibrant', 'Alucon'].index(b) if b in ('JMD Tubes', 'Stainless Bros', 'Vibrant', 'Alucon') else 9, b))


def materials(maker=None):
    have = set(r[2] for r in ROWS if maker in (None, GENERIC, ORDER) or r[0] == maker)
    return [m for m in ('304 stainless', '321 stainless', 'mild steel', 'aluminum', 'titanium', 'inconel 625') if m in have]


def stock(maker, material, od, wall=0.0):
    """the maker's bends in this tube: [{'pn', 'clr', 'angle', 'a', 'b', 'known', 'wall'}] (cm, a the short leg, trimmed)"""
    out = []
    for r in ROWS:
        if r[0] != maker or r[2] != material or abs(r[3] - od / IN) > 0.011:
            continue
        if wall and r[4] and abs(r[4] - wall / IN) > 0.012:
            continue
        cut = lambda v: max(0.0, v * IN - TRIM) if v > 0 else 0.0
        out.append({'maker': r[0], 'pn': r[1], 'clr': r[5] * IN, 'angle': float(r[6]), 'a': cut(r[7]), 'b': cut(r[8]), 'known': bool(r[9]), 'wall': r[4] * IN})
    return out


def radii(rows):
    out = []
    for v in sorted(q['clr'] for q in rows):
        if not out or v - out[-1] > CLR_TOL * IN:
            out.append(v)
    return out


def match(bends, maker, material, od, wall, leg):
    """How each drawn bend [(angle, clr)] is got. Returns (use, leg, warn): use[i] = {'cut': True when it has to be cut down
    from a bigger bend, 'rows': the bends it can come from}, leg [the straight an end of each bend can count on] (cm)."""
    warn = []
    if maker == ORDER:
        return [{'cut': False, 'rows': []} for _ in bends], [leg] * len(bends), warn
    rows = [] if maker == GENERIC else stock(maker, material, od, wall)
    if maker != GENERIC and not rows:
        raise ValueError('%s has no %s bends listed in %s tube with this wall. Pick another maker, or "%s".' % (maker, material, both(od), GENERIC))
    use, legs = [], []
    for i, (ang, clr) in enumerate(bends):
        if maker == GENERIC:
            near = [{'maker': '', 'pn': '', 'clr': clr, 'angle': a, 'a': leg, 'b': leg, 'known': False, 'wall': wall} for a in (45.0, 90.0, 180.0)]
        else:
            near = [q for q in rows if abs(q['clr'] - clr) <= CLR_TOL * IN]
            if not near:
                raise ValueError('Bend %d is drawn at a centerline radius of %s, which %s does not list in this tube. It lists %s. Change the fillet to one of '
                                 'those, or pick another maker.' % (i + 1, both(clr), maker, ', '.join(both(v) for v in radii(rows))))
        own = [q for q in near if abs(q['angle'] - ang) <= ANGLE_TOL]
        big = [q for q in near if q['angle'] > ang + ANGLE_TOL]
        if own:
            # of the ones at this angle, the longest legs: an elbow without legs is only used where there is nothing else
            top = max(own, key=lambda q: (q['a'] if q['known'] else leg, q['b']))
            use.append({'cut': False, 'rows': [top] + [q for q in own if q is not top], 'big': big})
        elif big:
            top = max(big, key=lambda q: (q['a'] if q['known'] else leg, -q['angle']))
            use.append({'cut': True, 'rows': sorted([q for q in big if (q['a'] if q['known'] else leg) >= (top['a'] if top['known'] else leg) - 0.1], key=lambda q: q['angle']), 'big': big})
        else:
            raise ValueError('Bend %d turns %.1f degrees. The biggest bend %s at that radius is %.0f degrees: split it into two bends.' % (
                i + 1, ang, 'to count on' if maker == GENERIC else maker + ' lists', max(q['angle'] for q in near)))
        q = use[-1]['rows'][0]
        legs.append(q['a'] if q['known'] else leg)
        if maker != GENERIC and not q['known']:
            warn.append('%s does not give the legs of %s: %s is counted on. Check it before you order.' % (maker, q['pn'], both(leg)))
    return use, legs, list(dict.fromkeys(warn))


def both(cm):
    return '%.3f in (%.1f mm)' % (cm / IN, cm * 10)


def _fits(q, group, leg_free):
    """can the pieces in group be cut out of the bend q? Returns the degrees each comes out short, or None. A piece: {'angle',
    'in', 'out'}; only the two ends of a bend have legs, so two pieces with a leg at most, and none with two."""
    legs = sorted((max(p['in'], p['out']) for p in group if max(p['in'], p['out']) > 1e-6), reverse=True)
    have = sorted((leg_free, leg_free) if not q['known'] else (q['a'], q['b']), reverse=True)
    if len(legs) > 2 or any(l > h + 1e-6 for l, h in zip(legs, have)):
        return None
    over = sum(p['angle'] for p in group) + math.degrees(KERF / q['clr']) * (len(group) - 1) - q['angle']
    if over > (ANGLE_TOL if len(group) == 1 else SHARE):
        return None
    return max(0.0, over) / len(group) if len(group) > 1 else 0.0


def buy(items, leg):
    """The fewest bends that give all the pieces. items: [{'name', 'angle', 'clr', 'in', 'out', 'rows'}] (rows: what each can
    come from; none: made to order). Returns [{'row', 'parts': [name], 'short', 'left'}] in the order the pieces come."""
    order = [q for q in items if not q['rows']]
    todo = [q for q in items if q['rows']]
    both_ends = lambda q: q['in'] > 1e-6 and q['out'] > 1e-6
    fixed = [q for q in todo if both_ends(q)]
    loose = [q for q in todo if not both_ends(q)]
    out = [{'row': None, 'parts': [q['name']], 'short': 0.0, 'left': 0.0, 'item': q} for q in order]

    def pick(group):
        best = None
        for r in group[0]['all']:
            if any(abs(r['clr'] - g['clr']) > CLR_TOL * IN for g in group):
                continue
            s = _fits(r, group, leg)
            if s is not None and (best is None or (r['angle'], r['a'] + r['b']) < (best[0]['angle'], best[0]['a'] + best[0]['b'])):
                best = (r, s)
        return best
    for q in fixed:
        need = lambda r: _legs(r, q, leg)
        r = next((r for r in q['rows'] if need(r)), q['rows'][0])
        out.append({'row': r, 'parts': [q['name']], 'short': 0.0, 'left': 0.0})
    for q in loose:
        q['all'] = q['rows'] + [r for r in q.get('big', []) if r not in q['rows']]
    loose.sort(key=lambda q: -q['angle'])
    best = [None, None]

    def cost(groups):
        got = [pick(g) for g in groups]
        return (len(groups), sum(r['angle'] for r, _ in got), sum(s for _, s in got)), got

    def place(i, groups):
        if best[0] is not None and len(groups) > best[0][0]:
            return
        if i == len(loose):
            c, got = cost(groups)
            if best[0] is None or c < best[0]:
                best[0], best[1] = c, [(list(g), h) for g, h in zip(groups, got)]
            return
        for g in groups:
            g.append(loose[i])
            if pick(g):
                place(i + 1, groups)
            g.pop()
            if best[1] is not None and len(loose) > 9:
                break                                             # a long list: the first that fits, not every way
        if pick([loose[i]]) is None:
            loose[i]['all'] = loose[i]['all'][:1]
            raise ValueError('%s cannot be cut from the bends listed.' % loose[i]['name'])
        groups.append([loose[i]])
        place(i + 1, groups)
        groups.pop()
    if loose:
        place(0, [])
        for g, (r, s) in best[1]:
            left = r['angle'] - sum(q['angle'] for q in g)
            out.append({'row': r, 'parts': [q['name'] for q in g], 'short': s, 'left': left if left > 5 else 0.0})
    rank = {q['name']: i for i, q in enumerate(items)}
    for o in out:
        o.pop('item', None)
        o['parts'].sort(key=rank.get)
    return sorted(out, key=lambda o: rank[o['parts'][0]])


def _legs(r, q, leg):
    have = sorted((r['a'], r['b']) if r['known'] else (leg, leg))
    want = sorted((q['in'], q['out']))
    return want[0] <= have[0] + 1e-6 and want[1] <= have[1] + 1e-6


def bars(lengths, bar=48 * IN, cut=0.125 * IN):
    """Straight pieces [(name, cm)] out of lengths of bar, longest first, cut allowed for each. Returns ([[name]], total cm)"""
    out = []
    for n, L in sorted(lengths, key=lambda t: -t[1]):
        need = L + cut
        home = next((b for b in out if b[0] >= need), None)
        if home is None:
            home = [max(bar, need), []]
            out.append(home)
        home[0] -= need
        home[1].append(n)
    return [b[1] for b in out], sum(L + cut for _n, L in lengths)


def lines(bought, straights, material, od, wall, bar=48 * IN):
    """the shopping list as text"""
    out, count = [], {}
    for o in bought:
        r = o['row']
        if r is None:
            k = ('Bent to order', o['parts'][0])
        else:
            k = ((r['maker'] + ' ' + r['pn']).strip() or 'Any maker', '%.0f deg, %s CLR%s' % (
                r['angle'], both(r['clr']), (', legs about %s and %s' % (both(r['a'] + TRIM), both(r['b'] + TRIM)) if r['a'] or r['b'] else ', no legs') if r['known'] else ''))
        count.setdefault(k, []).append(o)
    for k, os_ in count.items():
        out.append('%d x %s: %s' % (len(os_), k[0], k[1]))
        for o in os_:
            note = []
            if len(o['parts']) > 1:
                note.append('cut into ' + ' and '.join(o['parts']))
            else:
                note.append('for ' + o['parts'][0])
            if o['short'] > 0.05:
                note.append('the saw takes about %.1f deg from each' % o['short'])
            if o['left']:
                note.append('%.0f deg left over' % o['left'])
            out.append('     ' + ', '.join(note))
    if straights:
        b, total = bars(straights, bar)
        out.append('%d x straight tube, %s long (%s needed with the cuts): %s' % (len(b), both(bar), both(total), '; '.join(' + '.join(x) for x in b)))
    return ['%s, %s OD, %s wall' % (material, both(od), '%.3f in (%.2f mm)' % (wall / IN, wall * 10))] + out
