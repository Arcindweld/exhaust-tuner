"""Tack jig for routed tubes: printable cradle blocks that hold every piece of every tube, so the cut pieces (straights
and bend pieces cut from stock mandrel bends) and the brackets can be tacked in one setup.

The planning here is plain Python (no Fusion), so it is tested on its own (tests/test_jig.py); cadtools.act_jig builds
the blocks. Units are Fusion's: cm.

Each cradle is an upright block standing on a common base level under all the tubes, its long side along the tube as
seen from above, cut by the tube itself (a chain of short cylinders a little bigger than the tube, following the
centreline, arcs included) so the tube lies in an open-top saddle. The block's top is the lowest point of the
centreline over the block's length, so the saddle never wraps past half the tube and the piece drops in from above.
A foot with two bolt holes (M6 clearance) screws it to the table or a base plate. Any other tube passing through the
block cuts it too.

Where: the middle of every element (each straight and each bend piece) long enough to hold, and more along long
straights (spacing), none closer than 1.5 block lengths to the last; none where the tube runs steeper than 60 degrees
from level (a flat cradle cannot hold it). Where another tube (or another part of the same one) runs under the saddle,
which would cut the block in two, the cradle slides along its tube up to three block lengths; failing that it
is left out. Places left out are listed.
"""
import math

try:
    from . import router as RT
except ImportError:            # tests import it as a plain module
    import router as RT


DEFAULTS = {'spacing': 15.0, 'block_len': 2.0, 'side': 0.8, 'clearance': 0.025, 'min_below': 1.0, 'end_margin': 2.5,
            'foot_t': 0.6, 'foot_ext': 2.4, 'hole_d': 0.66, 'max_height': 24.0, 'max_tilt_deg': 60.0, 'chord': 0.4,
            'weld_gap': 0.0}


def _v(a, b, k=1.0):
    return (a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2])


def _dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _unit(a):
    n = math.sqrt(_dot(a, a))
    return (a[0] / n, a[1] / n, a[2] / n) if n > 1e-12 else (0.0, 0.0, 0.0)


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def segs_to_elems(segs):
    """Measured sketch segments (cadtools._curve_seg: kind, p0, p1, t0, length, radius) to router elements."""
    out = []
    for s in segs:
        if s['kind'] == 'arc' and s.get('radius'):
            R, p0, p1, t0 = s['radius'], s['p0'], s['p1'], _unit(s['t0'])
            chord = _v(p1, p0, -1.0)
            perp = _unit(_v(chord, t0, -_dot(chord, t0)))       # toward the centre, in the bend plane
            cen = _v(p0, perp, R)
            u0, u1 = _unit(_v(p0, cen, -1.0)), _unit(_v(p1, cen, -1.0))
            a = s['length'] / R
            out.append(('arc', p0, p1, cen, a, s['length'], u0, u1))
        else:
            out.append(('line', s['p0'], s['p1'], s['length']))
    return out


class _Tube(object):
    def __init__(self, name, elems, od, joints=None):
        self.name, self.elems, self.od = name, list(elems), od
        self.joints = None if joints is None else sorted(joints)        # where the welds are, when it is not every change of element
        self.lens = [RT.elem_len(e) for e in self.elems]
        self.total = sum(self.lens)

    def at(self, s):
        """Point and tangent at arc length s (clamped to the tube)."""
        s = min(max(s, 0.0), self.total)
        for e, L in zip(self.elems, self.lens):
            if s <= L or e is self.elems[-1]:
                f = s / L if L > 0 else 0.0
                return RT.elem_point(e, min(f, 1.0)), RT.elem_tangent(e, min(f, 1.0))
            s -= L
        e = self.elems[-1]
        return RT.elem_point(e, 1.0), RT.elem_tangent(e, 1.0)

    def points(self, s0, s1, chord):
        s0, s1 = max(0.0, s0), min(self.total, s1)
        n = max(1, int(math.ceil((s1 - s0) / chord)))
        return [self.at(s0 + (s1 - s0) * k / n)[0] for k in range(n + 1)]


def _stations(t, o):
    """Arc lengths along a tube where cradles go."""
    lo, hi, Lb = o['end_margin'], t.total - o['end_margin'], o['block_len']
    want = []
    s = 0.0
    if t.joints is not None:                # every piece held: one in its middle, two in a piece longer than the spacing
        ends = [0.0] + t.joints + [t.total]
        for a, b in zip(ends, ends[1:]):
            if b - a >= Lb:
                n = max(1, int(math.ceil((b - a) / o['spacing'] - 1e-9)))
                want += [a + (b - a) * (k + 0.5) / n for k in range(n)]
    for e, L in zip(t.elems, t.lens) if t.joints is None else ():
        if L >= Lb:
            n = max(1, int(math.ceil(L / o['spacing'] - 1e-9))) if e[0] == 'line' else 1
            for k in range(n):
                want.append(s + L * (k + 0.5) / n)
        s += L
    want.sort()
    # keep each block off the weld joints between pieces (weld_gap: the torch's room either side of a joint)
    g = o.get('weld_gap', 0.0)
    if g > 0:
        js = _joints(t)
        moved = []
        for x in want:
            for j in js:
                if abs(x - j) < Lb / 2.0 + g / 2.0:
                    x = j + (1.0 if x >= j else -1.0) * (Lb / 2.0 + g / 2.0 + 1e-3)
            moved.append(x)
        want = sorted(moved)
    out = []
    for x in want:
        x = min(max(x, lo), hi)
        if not out or x - out[-1] >= 1.5 * Lb:
            out.append(x)
    return out


def _top_under(t, s, up, d, half, chord):
    """The lowest centreline height under a block centred on station s and running half either way along the level
    direction d: the saddle stops there, so the tube lifts out. On a slope the block reaches further along the tube than
    its own length (1 / cos of the slope), so the arc sampled is widened to cover the block's whole footprint."""
    p, tan = t.at(s)
    lev = math.sqrt(max(0.0, 1.0 - _dot(tan, up) ** 2))
    span = 1.25 * half / max(lev, 0.2)
    pts = t.points(s - span, s + span, min(chord, half / 4.0))
    al = [_dot(_v(q, p, -1.0), d) for q in pts]
    hs = [_dot(p, up)] + [_dot(q, up) for q, a in zip(pts, al) if abs(a) <= half + 1e-9]
    for i in range(len(pts) - 1):              # where the centreline crosses the block's ends, between two samples
        for e in (-half, half):
            if (al[i] - e) * (al[i + 1] - e) < 0.0:
                f = (e - al[i]) / (al[i + 1] - al[i])
                hs.append(_dot(pts[i], up) + f * (_dot(pts[i + 1], up) - _dot(pts[i], up)))
    return min(hs)


def _cradle(t, s, o, up, base, chains):
    """One cradle at arc length s, or None where the tube runs too steeply for a flat cradle."""
    p, tan = t.at(s)
    if math.asin(min(1.0, abs(_dot(tan, up)))) > math.radians(o['max_tilt_deg']):
        return None
    d = _unit(_v(tan, up, -_dot(tan, up)))
    w = _unit(_cross(up, d))
    half = o['block_len'] / 2.0
    top = _top_under(t, s, up, d, half, o['block_len'] / 8.0)
    H = top - base
    W = t.od + 2.0 * o['side']
    hp = _v(p, up, -_dot(p, up))                    # p dropped onto the plane through the origin
    centre = _v(hp, up, base + H / 2.0)
    r = t.od / 2.0 + o['clearance']
    reach = math.sqrt(half ** 2 + (W / 2.0) ** 2 + (H / 2.0) ** 2)
    cut = []
    for tt, segs in chains:
        rr = tt.od / 2.0 + o['clearance']
        for a, b in segs:
            m = _v(a, b)
            m = (m[0] / 2.0, m[1] / 2.0, m[2] / 2.0)
            dd = _v(m, centre, -1.0)
            if math.sqrt(_dot(dd, dd)) < reach + rr + o['chord']:
                cut.append((a, b, rr))
    fw = W + 2.0 * o['foot_ext']
    foot_c = _v(hp, up, base + o['foot_t'] / 2.0)
    holes = [_v(foot_c, w, k * (W / 2.0 + o['foot_ext'] / 2.0)) for k in (-1.0, 1.0)]
    return {'tube': t.name, 's': s, 'centre': centre, 'd': d, 'w': w, 'up': up, 'length': o['block_len'],
            'width': W, 'height': H, 'top': top, 'r': r, 'cut': cut,
            'foot': {'centre': foot_c, 'width': fw, 'thick': o['foot_t'], 'holes': holes, 'hole_d': o['hole_d']}}


def plan(tubes, up=(0.0, 0.0, 1.0), opts=None):
    """tubes: [{'name', 'elems', 'od'}] in cm. Returns {'base', 'cradles': [...], 'skipped': [...], 'notes': [...]}."""
    o = dict(DEFAULTS)
    o.update({k: v for k, v in (opts or {}).items() if v is not None})
    up = _unit(up)
    T = [_Tube(t['name'], t['elems'], t['od'], t.get('joints')) for t in tubes if t.get('elems')]
    if not T:
        raise ValueError('No tubes to build a jig for.')
    # the base level: under the lowest tube surface by min_below
    low = min(min(_dot(p, up) for p in t.points(0.0, t.total, 1.0)) - t.od / 2.0 for t in T)
    base = low - o['min_below']
    # every tube as short cylinders, for cutting the saddles (each block takes the ones that pass through it)
    chains = []
    for t in T:
        pts = t.points(0.0, t.total, o['chord'])
        chains.append((t, [(a, b) for a, b in zip(pts, pts[1:])]))
    cradles, skipped, notes = [], [], []
    def blocked(t, s, c):
        """Another tube (or another part of this one) passing under the saddle, between the held tube and the foot,
        would cut the block apart; one beside it only notches a side wall (the cradle then holds both)."""
        half, rh, H = o['block_len'] / 2.0, t.od / 2.0 + o['clearance'], c['height']
        for tt, segs in chains:
            rr = tt.od / 2.0 + o['clearance']
            n = len(segs)
            for k, (a, b) in enumerate(segs):
                if tt is t and abs(tt.total * (k + 0.5) / n - s) < half + tt.od + o['chord']:
                    continue                                 # the tube this cradle holds
                for q in (a, _v(a, _v(b, a, -1.0), 0.5), b):
                    r = _v(q, c['centre'], -1.0)
                    x, y, z = abs(_dot(r, c['d'])), abs(_dot(r, c['w'])), _dot(r, up)
                    if x < half + rr and y < t.od / 2.0 + rr and -H / 2.0 + o['foot_t'] - rr < z < H / 2.0 - rh + rr:
                        return tt.name
        return None

    for t in T:
        for s0 in _stations(t, o):
            # where another tube runs through the block, slide the cradle along this tube (up to three block lengths)
            # where another tube runs through the block, slide the cradle along this tube (up to three block lengths);
            # a slid position that is too steep is passed over, not taken as the answer (seen live: a cradle slid off a
            # 16 deg run onto a 68 deg one was reported as too steep at 16 deg)
            c, was_blocked = None, False
            for shift in (0.0, 1.0, -1.0, 2.0, -2.0, 3.0, -3.0):
                s = min(max(s0 + shift * o['block_len'], o['end_margin']), t.total - o['end_margin'])
                cc = _cradle(t, s, o, up, base, chains)
                if cc is None:
                    if shift == 0.0:
                        break                                # steep where it belongs: no cradle here
                    continue
                if blocked(t, s, cc):
                    was_blocked = True
                    continue
                c = cc
                break
            if c is None:
                if was_blocked:
                    skipped.append({'tube': t.name, 's': s0, 'why': 'another tube runs under it here'})
                else:
                    tan = t.at(s0)[1]
                    skipped.append({'tube': t.name, 's': s0, 'why': 'runs %.0f deg from level here' % math.degrees(math.asin(min(1.0, abs(_dot(tan, up)))))})
                continue
            if cradles and cradles[-1]['tube'] == t.name and abs(cradles[-1]['s'] - c['s']) < 1.5 * o['block_len']:
                continue                                     # slid onto the one before
            cradles.append(c)
    tall = [c for c in cradles if c['height'] > o['max_height']]
    if tall:
        notes.append('%d cradle%s stand%s taller than %.0f cm (%.0f cm at most): print %s lying down, or raise the base '
                     'on a block.' % (len(tall), '' if len(tall) == 1 else 's', 's' if len(tall) == 1 else '',
                                      o['max_height'], max(c['height'] for c in tall), 'it' if len(tall) == 1 else 'them'))
    if skipped:
        notes.append('No cradle at %s: hold those pieces by the ones next to them, or clamp them.' % '; '.join(
            '%s %.0f mm along (%s)' % (k['tube'], 10 * k['s'], k['why']) for k in skipped))
    return {'base': base, 'cradles': cradles, 'skipped': skipped, 'notes': notes, 'opts': o}


def summary(p):
    """Plain numbers for the page."""
    cs = p['cradles']
    per = {}
    for c in cs:
        per[c['tube']] = per.get(c['tube'], 0) + 1
    return {'count': len(cs), 'per_tube': per, 'tallest': max([c['height'] for c in cs] or [0.0]),
            'base': p['base'], 'notes': p['notes']}


# ================================================================================================ fabrication jigs
# plan_fab: the jig generator behind the page's "Fabrication jig" options. Styles (the owner's reference photos):
#   'cradles'  separate cradles (plan() above), feet sized to stand on their own or tabbed to a fixture table;
#   'base'     the same cradles tied together by ribs at base level (a minimum spanning tree over their feet), one frame;
#   'saddle'   a continuous saddle block along each tube where it runs level enough, broken at the weld joints between
#              the cut pieces (torch access) and split to fit the print bed.
# Options for every style: flange locators at the tube ends (a plate square to the tube with its bore and the flange's
# bolt holes on its PCD, on two legs), and the mount: 'free' (wide feet, optional M6 holes) or 'table' (bolt holes on
# the fixture table's grid, System 16 = 50 mm pitch / 16 mm holes, System 28 = 100 mm / 28 mm, or any pitch, with
# tabs out to the nearest grid holes where a part has too few under it). Every part is returned as primitives to add
# and to cut, all in world cm, so the add-in builds them with one routine; plain Python, tested in tests/test_jig.py.

# weld_gap 3.0 cm: 15 mm (0.59 in) of plastic kept off each side of a joint, the tack figure for ASA and PC (corrections
# 2026-11-23, item 6; validation/parts-data/jig_heat_distance_pass2_derived.csv: a 5 mm tack on 16 ga 300-series puts ASA's
# limit 11 to 16 mm out at 100 to 200 J/mm net). CF nylons (PAHT-CF, PA6-CF, PPS-CF): 2.4 cm (12 mm a side). Calculated, not
# measured: confirm with temperature crayons. Tack only in a printed jig; a full girth weld needs 50 to 100 mm.
FAB_DEFAULTS = {'style': 'cradles', 'mount': 'free', 'layout': 'model', 'beam_h': 3.0, 'free_end': 16.0, 'grid_pitch': 5.0, 'grid_hole': 1.65, 'grid_origin': (0.0, 0.0),
                'grid_angle_deg': 0.0, 'free_holes': True, 'weld_gap': 3.0, 'bed': 25.6, 'saddle_step': 1.5,
                'rib_w': 3.0, 'flange_ends': 'none', 'flange_size': 0.0, 'flange_thick': 1.0, 'flange_n': 0,
                'flange_pcd': 0.0, 'flange_hole': 0.0, 'flange_angle_deg': 0.0, 'tab_rim': 1.0, 'min_holes': 2,
                'flange_shape': 'square', 'flange_w': 0.0, 'flange_h': 0.0, 'flange_holes': None, 'flange_bore': 0.0,
                'flange_seat': None, 'flange_spigot': None, 'gussets': 'auto', 'gusset_min_h': 6.0, 'gusset_t': 1.0,
                'table_feet': 'tabs',
                'leg': 2.0, 'split': False, 'lap': 4.0}


def _frame(up):
    """Base-plane axes: u along world X projected (or Z when up is X), v = up x u."""
    ref = (1.0, 0.0, 0.0) if abs(up[0]) < 0.9 else (0.0, 0.0, 1.0)
    u = _unit(_v(ref, up, -_dot(ref, up)))
    return u, _unit(_cross(up, u))


def _box(c, d, w, L, W, H):
    return {'k': 'box', 'c': tuple(c), 'd': tuple(d), 'w': tuple(w), 'L': L, 'W': W, 'H': H}


def _rect(c2, d2, L, W, flat=True):
    """A footprint rectangle in the base plane (2-D centre, unit direction, length along it, width across)."""
    return {'c': c2, 'd': d2, 'L': L, 'W': W, 'flat': flat}


def _in_rect(r, p, m):
    dx, dy = p[0] - r['c'][0], p[1] - r['c'][1]
    a = dx * r['d'][0] + dy * r['d'][1]
    b = -dx * r['d'][1] + dy * r['d'][0]
    return abs(a) <= r['L'] / 2.0 - m and abs(b) <= r['W'] / 2.0 - m


def _tube_cuts(chains, centre, reach, o):
    out = []
    for tt, segs in chains:
        rr = tt.od / 2.0 + o['clearance']
        for a, b in segs:
            m = ((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0, (a[2] + b[2]) / 2.0)
            dd = _v(m, centre, -1.0)
            if math.sqrt(_dot(dd, dd)) < reach + rr + o['chord']:
                out.append((a, b, rr))
    return out


def _cuts_prims(cuts):
    """Tube cuts as short cylinders with a ball at each joint (soft: the builder may retry them a hair larger)."""
    prims, seen = [], set()
    for a, b, r in cuts:
        prims.append({'k': 'cyl', 'a': a, 'b': b, 'r': r, 'soft': True})
        for q in (a, b):
            key = tuple(round(x, 5) for x in q) + (round(r, 5),)
            if key not in seen:
                seen.add(key)
                prims.append({'k': 'sph', 'p': q, 'r': r, 'soft': True})
    return prims


def _joints(t):
    if t.joints is not None:
        return list(t.joints)
    out, s = [], 0.0
    for L in t.lens[:-1]:
        s += L
        out.append(s)
    return out


# How far the plastic must stay from a tack, per side of the joint, by material (generic names). Derived in
# docs/RESEARCH_FABRICATION_2026-11-23.md, pass 2 item 1 (16 ga 300-series tube, a 5 mm tack at up to 200 J/mm, the
# plastic judged at its heat deflection temperature under 1.8 MPa load, or its glass transition): 15 mm (0.6 in) for
# ASA and PC, 12 mm (0.5 in) for the carbon-fibre nylons and PPS-CF. A calculation, not a measurement: confirm it
# with temperature crayons at 10, 15 and 25 mm from a tack on scrap before trusting a jig. Printed jigs are for
# tacking only; finish the welds off the jig.
GAP_LABEL = 'calculated, confirm with temperature crayons'
JIG_MATERIALS = {
    'ASA': {'per_side': 1.5, 'basis': 'glass transition 98 C, HDT at 1.8 MPa 100 C'},
    'PC': {'per_side': 1.5, 'basis': 'HDT at 1.8 MPa 107 C'},
    'PA6-CF': {'per_side': 1.2, 'basis': 'HDT at 1.8 MPa 173 C'},
    'PAHT-CF': {'per_side': 1.2, 'basis': 'HDT at 1.8 MPa 170 C'},
    'PPS-CF': {'per_side': 1.2, 'basis': 'HDT at 1.8 MPa 133 C'},
}
_ALIASES = {'asa': 'ASA', 'pc': 'PC', 'polycarbonate': 'PC', 'pa6-cf': 'PA6-CF', 'pa6cf': 'PA6-CF', 'pa-cf': 'PA6-CF',
            'nylon-cf': 'PA6-CF', 'nylon cf': 'PA6-CF', 'paht-cf': 'PAHT-CF', 'pahtcf': 'PAHT-CF', 'pa12-cf': 'PAHT-CF',
            'pps-cf': 'PPS-CF', 'ppscf': 'PPS-CF'}
DEFAULT_MATERIAL = 'ASA'


def jig_material(name):
    """(generic name, entry or None) for a material named loosely ('asa', 'PAHT-CF', 'nylon cf'...)."""
    key = str(name or DEFAULT_MATERIAL).strip()
    g = _ALIASES.get(key.lower(), key.upper() if key.upper() in JIG_MATERIALS else None)
    return (g, JIG_MATERIALS[g]) if g else (key, None)


def jig_gap(material=None, weld_gap=None):
    """The weld gap (cm, the whole width: the plastic stays half of it each side of a joint) for a material, and notes.
    A gap asked for that is narrower than the material needs is widened to it, and the note says so; wider is kept. A
    material the calculation does not cover gets the ASA/PC figure and a note."""
    g, m = jig_material(material)
    notes = []
    if m is None:
        per = JIG_MATERIALS['ASA']['per_side']
        notes.append('%s is not one of the plastics the jig heat calculation covers (ASA, PC, PA6-CF, PAHT-CF, PPS-CF): '
                     'the ASA/PC figure, %.0f mm (%.2f in) each side of a joint, is used and may not be enough. Print '
                     'tack jigs in one of those.' % (g, 10 * per, per / 2.54))
    else:
        per = m['per_side']
    need = 2.0 * per
    if weld_gap is None:
        gap = need
    elif weld_gap < need - 1e-9:
        gap = need
        notes.append('The weld gap was widened from %.0f mm to %.0f mm (%.2f in): %s needs the plastic %.0f mm (%.2f in) '
                     'from each joint (%s).' % (10 * weld_gap, 10 * gap, gap / 2.54, g, 10 * per, per / 2.54, GAP_LABEL))
    else:
        gap = weld_gap
    notes.append('Joint gap %.0f mm (%.2f in) each side for %s (%s%s). Tack only in the jig; finish the welds off it.' % (
        10 * gap / 2.0, gap / 2.0 / 2.54, g, GAP_LABEL, ('; ' + m['basis']) if m else ''))
    return gap, per, g, notes


def plan_fab(tubes, up=(0.0, 0.0, 1.0), opts=None):
    """tubes [{'name','elems','od'}] cm -> {'base','parts':[{'name','add','cut','foot','holes','kind'}],'notes','skipped'}.
    opts['material'] (a generic plastic name) sets the weld gap when none is given; with opts['enforce_gap'] a given
    gap narrower than the material needs is widened (jig_gap)."""
    o = dict(DEFAULTS)
    o.update(FAB_DEFAULTS)
    o.update({k: v for k, v in (opts or {}).items() if v is not None})
    gap_notes = []
    if (opts or {}).get('weld_gap') is None or o.get('enforce_gap'):
        o['weld_gap'], o['gap_per_side'], o['material'], gap_notes = jig_gap(o.get('material'), (opts or {}).get('weld_gap'))
        o['gap_label'] = GAP_LABEL
    up = _unit(up)
    T = [_Tube(t['name'], t['elems'], t['od'], t.get('joints')) for t in tubes if t.get('elems')]
    if not T:
        raise ValueError('No tubes to build a jig for.')
    if o['layout'] == 'flat':
        up = lay_flat_up(T, up)
    elif o['layout'] != 'model':
        raise ValueError('Unknown layout %r.' % o['layout'])
    u, vv = _frame(up)
    to2 = lambda p: (_dot(p, u), _dot(p, vv))
    style, mount = o['style'], o['mount']
    if style == 'frame':
        o['flange_ends'] = 'both'
    if style not in ('cradles', 'base', 'plate', 'saddle', 'frame'):
        raise ValueError('Unknown jig style %r.' % style)
    if mount not in ('free', 'table'):
        raise ValueError('Unknown mount %r.' % mount)
    chains = []
    for t in T:
        pts = t.points(0.0, t.total, o['chord'])
        chains.append((t, [(a, b) for a, b in zip(pts, pts[1:])]))
    low = min(min(_dot(p, up) for p in t.points(0.0, t.total, 1.0)) - t.od / 2.0 for t in T)
    base = low - o['min_below']
    fe = o['flange_ends']

    def plate_wh(sz):
        # (width along the level axis a2, height along a1): a rectangle from flange_w x flange_h, else a square of sz;
        # a round plate stands on the square round it
        if o['flange_shape'] == 'rect' and o['flange_w'] > 0 and o['flange_h'] > 0:
            return o['flange_w'], o['flange_h']
        return sz, sz

    def flange_frame(t, end):
        p0, tan = t.at(0.0 if end == 'start' else t.total)
        tin = tan if end == 'start' else _v((0.0, 0.0, 0.0), tan, -1.0)
        a1 = _v(up, tin, -_dot(up, tin))
        a1 = _unit(a1) if math.sqrt(_dot(a1, a1)) > 0.2 else _unit(_cross(tin, u if abs(_dot(u, tin)) < 0.9 else vv))
        a2 = _unit(_cross(tin, a1))
        sz = o['flange_size'] if o['flange_size'] > 0 else t.od + 6.0
        pc = _v(p0, tin, -o['flange_thick'] / 2.0)
        pw, ph = plate_wh(sz)
        if o['flange_shape'] == 'round':
            # a round plate has no corners: the legs stand on its rim at 45 deg either side of the bottom, inset by half a
            # leg so each leg overlaps the disc (on the square's corners they would float clear of it)
            k = max(sz / 2.0 - o['leg'] / 2.0, 0.1) / math.sqrt(2.0)
            corners = [_v(_v(pc, a1, i * k), a2, j * k) for i in (-1.0, 1.0) for j in (-1.0, 1.0)]
        else:
            corners = [_v(_v(pc, a1, i * ph / 2.0), a2, j * pw / 2.0) for i in (-1.0, 1.0) for j in (-1.0, 1.0)]
        return p0, tin, a1, a2, sz, pc, corners
    ends = [(t, e) for t in T for e in (('start', 'end') if fe == 'both' else ('start',) if fe == 'start' else ())]
    if fe == 'both' and len(T) > 1:
        # only free ends: a start with no other tube's end near it (a Y merge or a step in between), an end with no other
        # tube's start near it; a header's primaries end in their Y merges, its secondaries start out of them
        def near(p, which):
            return any(math.sqrt(_dot(*(2 * [_v(p, x.at(0.0 if which == 'start' else x.total)[0], -1.0)]))) < o['free_end']
                       for x in T if x.at(0.0 if which == 'start' else x.total)[0] is not p)
        ends = [(t, e) for t, e in ends if not near(t.at(0.0 if e == 'start' else t.total)[0], 'end' if e == 'start' else 'start')]
    if ends:
        # a flange plate is wider than its tube and can reach below it: the base goes under the plates too
        plow = min(min(_dot(q, up) for q in flange_frame(t, e)[6]) for t, e in ends) - o['leg'] / 2.0
        if plow < base:
            o['min_below'] += base - plow
            base = plow
    ft = o['foot_t']
    def lift(p2, z):
        return (u[0] * p2[0] + vv[0] * p2[1] + up[0] * z, u[1] * p2[0] + vv[1] * p2[1] + up[1] * z,
                u[2] * p2[0] + vv[2] * p2[1] + up[2] * z)
    parts, notes, skipped = [], [], []

    # ---- cradles (and the base frame built on them)
    if style in ('cradles', 'base', 'plate'):
        p = plan(tubes, up, {k: o[k] for k in DEFAULTS})
        skipped = p['skipped']
        notes.extend(n for n in p['notes'] if not n.startswith('No cradle') and ' taller than ' not in n)       # what the printer takes is said below, from the bed
        gap = o['weld_gap']
        def cradle_part(n, c, kw=1.0, kd=1.0):
            """kw, kd: how much of its foot it keeps past the block, across the tube and along it"""
            t = next(x for x in T if x.name == c['tube'])
            near = min([abs(c['s'] - j) for j in _joints(t)] or [1e9])
            if near < c['length'] / 2.0 + gap / 2.0:
                c['on_joint'] = True
            H = c['height']
            fl = c['length'] if mount == 'table' else max(c['length'], 0.5 * H)       # free-standing: a cross foot
            fw = c['foot']['width'] if mount == 'table' else max(c['foot']['width'], 0.6 * H)
            fc = c['foot']['centre']
            # gussets (the campsite.precision towers): diagonal struts from the foot up to the block's sides, across the
            # tube on every tall cradle, along it too on the tallest; the feet grow to take them
            gus = o['gussets'] == 'on' or (o['gussets'] == 'auto' and H >= o['gusset_min_h'])
            reach_w = min(0.45 * H, 8.0) if gus else 0.0
            reach_d = min(0.35 * H, 6.0) if gus and H >= 2.0 * o['gusset_min_h'] else 0.0
            if gus:
                fw = max(fw, c['width'] + 2.0 * reach_w + 1.0)
                fl = max(fl, c['length'] + 2.0 * reach_d + 1.0) if reach_d else fl
            fw, fl, reach_w, reach_d = c['width'] + kw * (fw - c['width']), c['length'] + kd * (fl - c['length']), kw * reach_w, kd * reach_d
            add = [_box(c['centre'], c['d'], c['w'], c['length'], c['width'], H),
                   _box(fc, c['d'], c['w'], c['length'], fw, ft)]
            if fl > c['length'] + 1e-9:
                add.append(_box(fc, c['d'], c['w'], fl, c['width'], ft))
            gcut = []
            if gus:
                tg = o['gusset_t']
                for axis, half, reach, thick_dir in ((c['w'], c['width'] / 2.0, reach_w, c['d']), (c['d'], c['length'] / 2.0, reach_d, c['w'])):
                    if reach <= 0:
                        continue
                    if reach < 0.8:
                        continue                                 # cut back to nothing
                    hg = min(0.6 * H, reach / math.tan(math.radians(35.0)))
                    for sgn in (-1.0, 1.0):
                        A = _v(_v(fc, axis, sgn * (half + reach)), up, ft / 2.0)
                        Bp = _v(_v(fc, axis, sgn * half * 0.5), up, ft / 2.0 + hg)
                        dd = _v(Bp, A, -1.0)
                        Ls = math.sqrt(_dot(dd, dd))
                        dd = _unit(dd)
                        mid = _v(A, dd, Ls / 2.0)
                        add.append(_box(mid, dd, thick_dir, Ls + 1.0, min(tg, c['length'] if thick_dir is c['d'] else c['width']), 1.4))
                gcut.append(_box(_v(fc, up, -50.0 - ft / 2.0), c['d'], c['w'], 400.0, 400.0, 100.0))   # nothing below the base
            d2, c2 = _unit2(to2(c['d'])), to2(c['centre'])
            foot = [_rect(c2, d2, c['length'], fw), _rect(c2, d2, fl, c['width']), _rect(c2, d2, c['length'], c['width'], False)]
            cut = _cuts_prims(c['cut']) + gcut
            holes = []
            if mount == 'free' and o['free_holes'] and fw - c['width'] >= 3.6 - 1e-9:
                holes = [to2(q) for q in c['foot']['holes']] if abs(fw - c['foot']['width']) < 1e-9 else \
                    [(c2[0] + k * (-d2[1]) * (fw / 2.0 - 1.2), c2[1] + k * d2[0] * (fw / 2.0 - 1.2)) for k in (-1.0, 1.0)]
            return {'name': 'Cradle %d (%s at %.0f mm)' % (n, c['tube'], 10 * c['s']), 'kind': 'cradle', 'add': add,
                          'cut': cut, 'foot': foot, 'holes': holes, 'hole_d': o['hole_d'], 'height': H, 'tube': c['tube'], 's': c['s']}
        keep = [[1.0, 1.0] for _c in p['cradles']]
        parts = [cradle_part(n, c) for n, c in enumerate(p['cradles'], 1)]
        on_j = [q['name'] for q, c in zip(parts, p['cradles']) if c.get('on_joint')]
        if on_j:
            notes.append('%d cradle%s sit%s over a weld joint between pieces (%s): tack beside %s, or move %s.' % (
                len(on_j), '' if len(on_j) == 1 else 's', 's' if len(on_j) == 1 else '', ', '.join(on_j),
                'it' if len(on_j) == 1 else 'them', 'it' if len(on_j) == 1 else 'them'))
        def frame_feet():
            cs = [to2(c['foot']['centre']) for c in p['cradles']]
            return [r for q in parts for r in q['foot']] + [_rect(((cs[a][0] + cs[b][0]) / 2.0, (cs[a][1] + cs[b][1]) / 2.0), _unit2((cs[b][0] - cs[a][0], cs[b][1] - cs[a][1])),
                                                                 math.hypot(cs[b][0] - cs[a][0], cs[b][1] - cs[a][1]), o['rib_w']) for a, b in _tree(cs)]
        if len(parts) > 1 and (style == 'cradles' or (style == 'base' and o['split'] and not _fits(frame_feet(), o['bed']))):
            # printed apart, so no foot may lie where another part stands: feet that meet are cut back, a step at a time, the step that
            # clears the most first; blocks that still meet (two tubes side by side) are printed as one part holding both
            flat = lambda q: [r for r in q['foot'] if r['flat']]
            touch = lambda a, b: max([0.0] + [_overlap(x, y, 0.1) for x in flat(a) for y in flat(b)])
            for _ in range(8 * len(parts)):
                worst = max(((touch(parts[a], parts[b]), a, b) for a in range(len(parts)) for b in range(a + 1, len(parts))
                             if any(k > 0 for k in keep[a] + keep[b])), default=(0.0, 0, 0))
                if worst[0] <= 1e-6:
                    break
                best = None
                for q, other in ((worst[1], worst[2]), (worst[2], worst[1])):
                    for ax in (0, 1):
                        if keep[q][ax] <= 0:
                            continue
                        k = list(keep[q])
                        k[ax] = max(0.0, k[ax] - 0.25)
                        m = cradle_part(q + 1, p['cradles'][q], *k)
                        v = (touch(m, parts[other]), -keep[q][ax])
                        if best is None or v < best[0]:
                            best = (v, q, k, m)
                _v2, q, keep[q], parts[q] = best
            cut_back = sum(1 for k in keep if min(k) < 0.75)
            if cut_back:
                notes.append('%d cradle%s stand%s too close to the next for a full foot, and got a smaller one: screw or clamp %s down before you load the jig.' % (
                    cut_back, '' if cut_back == 1 else 's', 's' if cut_back == 1 else '', 'it' if cut_back == 1 else 'them'))
        if style == 'cradles' and len(parts) > 1:
            parts, joined = _join_touching(parts)
            if joined:
                notes.append('%d part%s hold%s tubes too close together for a cradle each: %s.' % (len(joined), '' if len(joined) == 1 else 's', 's' if len(joined) == 1 else '', '; '.join(joined)))
        if style == 'base' and len(parts) > 1:
            # minimum spanning tree over the foot centres (Prim), ribs along its edges
            cs = [to2(c['foot']['centre']) for c in p['cradles']]
            inside, edges = {0}, []
            best = {j: (math.hypot(cs[j][0] - cs[0][0], cs[j][1] - cs[0][1]), 0) for j in range(1, len(cs))}
            while best:
                j = min(best, key=lambda k: best[k][0])
                dist, i = best.pop(j)
                inside.add(j)
                edges.append((i, j, dist))
                for k in best:
                    dk = math.hypot(cs[k][0] - cs[j][0], cs[k][1] - cs[j][1])
                    if dk < best[k][0]:
                        best[k] = (dk, j)
            frame = {'name': 'Base frame', 'kind': 'base', 'add': [], 'cut': [], 'foot': [], 'holes': [], 'hole_d': o['hole_d'],
                     'height': max(q['height'] for q in parts)}
            for q in parts:
                frame['add'] += q['add']; frame['cut'] += q['cut']; frame['foot'] += q['foot']; frame['holes'] += q['holes']
            for i, j, dist in edges:
                a2, b2 = cs[i], cs[j]
                d2 = _unit2((b2[0] - a2[0], b2[1] - a2[1]))
                m2 = ((a2[0] + b2[0]) / 2.0, (a2[1] + b2[1]) / 2.0)
                frame['add'].append(_box(lift(m2, base + ft / 2.0), lift(d2, 0.0), _cross(up, lift(d2, 0.0)), dist, o['rib_w'], ft))
                frame['foot'].append(_rect(m2, d2, dist, o['rib_w']))
            whole = o['split'] and not _fits(frame['foot'], o['bed'])
            parts, more = split_frame(parts, [(i, j, cs[i], cs[j]) for i, j, _d in edges], ft, 'base', o, base, lift, up) if whole else ([frame], [])
            notes.append('The cradles stand on one frame: %d ribs along the shortest tree between their feet.' % len(edges))
            notes.extend(more)
        if style == 'plate' and parts:
            # one printed plate under the tubes: a strip along each tube's footprint, cradles standing on it, strips of
            # different tubes joined where the shortest tree between the cradles crosses from one tube to another
            plate = {'name': 'Plate', 'kind': 'plate', 'add': [], 'cut': [], 'foot': [], 'holes': [], 'hole_d': o['hole_d'],
                     'height': max(q['height'] for q in parts)}
            for q in parts:
                plate['add'] += q['add']; plate['cut'] += q['cut']; plate['foot'] += q['foot']; plate['holes'] += q['holes']
            for t in T:
                W = t.od + 2.0 * o['side'] + 2.0 * o['foot_ext']
                pts = [to2(x) for x in t.points(0.0, t.total, 2.0)]
                for a2_, b2_ in zip(pts, pts[1:]):
                    dist = math.hypot(b2_[0] - a2_[0], b2_[1] - a2_[1])
                    if dist < 0.2:
                        continue
                    d2 = _unit2((b2_[0] - a2_[0], b2_[1] - a2_[1]))
                    m2 = ((a2_[0] + b2_[0]) / 2.0, (a2_[1] + b2_[1]) / 2.0)
                    plate['add'].append(_box(lift(m2, base + ft / 2.0), lift(d2, 0.0), _cross(up, lift(d2, 0.0)), dist + W * 0.3, W, ft))
                    plate['foot'].append(_rect(m2, d2, dist + W * 0.3, W))
            cs = [to2(c['foot']['centre']) for c in p['cradles']]
            tid = [c['tube'] for c in p['cradles']]
            inside, best = {0}, {j: (math.hypot(cs[j][0] - cs[0][0], cs[j][1] - cs[0][1]), 0) for j in range(1, len(cs))}
            links = 0
            while best:
                j = min(best, key=lambda k: best[k][0])
                dist, i = best.pop(j)
                if tid[i] != tid[j]:
                    a2_, b2_ = cs[i], cs[j]
                    d2 = _unit2((b2_[0] - a2_[0], b2_[1] - a2_[1]))
                    m2 = ((a2_[0] + b2_[0]) / 2.0, (a2_[1] + b2_[1]) / 2.0)
                    plate['add'].append(_box(lift(m2, base + ft / 2.0), lift(d2, 0.0), _cross(up, lift(d2, 0.0)), dist, o['rib_w'], ft))
                    plate['foot'].append(_rect(m2, d2, dist, o['rib_w']))
                    links += 1
                for k in best:
                    dk = math.hypot(cs[k][0] - cs[j][0], cs[k][1] - cs[j][1])
                    if dk < best[k][0]:
                        best[k] = (dk, j)
            parts = [plate]
            notes.append('One plate under the tubes, a strip along each with its cradles on it%s.' % (
                ', %d bridge%s between the tubes' % (links, '' if links == 1 else 's') if links else ''))

    # ---- continuous saddles
    if style == 'saddle':
        step, gap, half = o['saddle_step'], o['weld_gap'], None
        for t in T:
            js = _joints(t)
            lo, hi = o['end_margin'] * 0.4, t.total - o['end_margin'] * 0.4
            ss, s = [], lo
            while s + step <= hi + 1e-9:
                ss.append(s + step / 2.0)
                s += step
            runs, cur = [], []
            for s in ss:
                pt, tan = t.at(s)
                steep = math.asin(min(1.0, abs(_dot(tan, up)))) > math.radians(o['max_tilt_deg'])
                atj = any(abs(s - j) < gap / 2.0 + step / 2.0 for j in js)
                if steep or atj:
                    if cur:
                        runs.append(cur); cur = []
                    if steep:
                        skipped.append({'tube': t.name, 's': s, 'why': 'runs %.0f deg from level here' % math.degrees(math.asin(min(1.0, abs(_dot(tan, up)))))})
                    continue
                cur.append(s)
                # split to the print bed: the run's footprint extent
                p2 = [to2(t.at(x)[0]) for x in (cur[0], cur[-1])]
                if len(cur) > 1 and math.hypot(p2[1][0] - p2[0][0], p2[1][1] - p2[0][1]) + step > o['bed'] - o['side'] * 2:
                    runs.append(cur[:-1]); cur = [s]
            if cur:
                runs.append(cur)
            for k, run in enumerate(runs, 1):
                add, foot, hmax = [], [], 0.0
                W = t.od + 2.0 * o['side']
                for s in run:
                    pt, tan = t.at(s)
                    d = _unit(_v(tan, up, -_dot(tan, up)))
                    w = _unit(_cross(up, d))
                    top = _top_under(t, s, up, d, step * 1.04 / 2.0, step / 4.0)
                    H = top - base
                    hmax = max(hmax, H)
                    hp = _v(pt, up, -_dot(pt, up))
                    add.append(_box(_v(hp, up, base + H / 2.0), d, w, step * 1.04, W, H))
                    add.append(_box(_v(hp, up, base + ft / 2.0), d, w, step * 1.04, W + 2.0 * o['foot_ext'], ft))
                    d2, c2 = _unit2(to2(d)), to2(hp)
                    foot.append(_rect(c2, d2, step * 1.04, W + 2.0 * o['foot_ext']))
                    foot.append(_rect(c2, d2, step * 1.04, W, False))
                mid = t.at(run[len(run) // 2])[0]
                reach = 0.5 * math.hypot(*[a - b for a, b in zip(to2(t.at(run[0])[0]), to2(t.at(run[-1])[0]))]) + step + W + hmax
                cut = _cuts_prims(_tube_cuts(chains, _v(_v(mid, up, -_dot(mid, up)), up, base + hmax / 2.0), reach, o))
                parts.append({'name': 'Saddle %s %d (%.0f to %.0f mm)' % (t.name, k, 10 * (run[0] - step / 2), 10 * (run[-1] + step / 2)),
                              'kind': 'saddle', 'add': add, 'cut': cut, 'foot': foot, 'holes': [], 'hole_d': o['hole_d'],
                              'height': hmax, 'tube': t.name, 's': run[0]})
        if not parts:
            raise ValueError('No stretch of these tubes is level enough for a saddle. Use cradles, or lay the part flatter.')
        notes.append('Continuous saddles, broken %.0f mm wide at every weld joint between the cut pieces so the torch can '
                     'reach, and split to the %.0f mm print bed.' % (10 * o['weld_gap'], 10 * o['bed']))

    # ---- flange locators
    if ends:
        for t, end in ends:
                p0, tin, a1, a2, sz, pc, corners = flange_frame(t, end)   # tin points into the tube; a2 level
                th = o['flange_thick']
                pw, ph = plate_wh(sz)
                if o['flange_shape'] == 'round':
                    add = [{'k': 'cyl', 'a': _v(p0, tin, -th), 'b': p0, 'r': sz / 2.0}]
                else:
                    add = [_box(pc, tin, a2, th, pw, ph)]
                seat = o['flange_seat'] or {}
                boss_r = seat.get('d', 0.0) / 2.0 if seat.get('kind') == 'boss' else 0.0
                bore = (o['flange_bore'] if o['flange_bore'] > 0 else t.od) / 2.0 + o['clearance']
                if boss_r > 0:
                    bore = min(bore, boss_r - 0.3)
                cut = [{'k': 'cyl', 'a': _v(p0, tin, -th - 0.2), 'b': _v(p0, tin, 0.2 + max(seat.get('depth', 0.0), 0.0) + 0.1), 'r': bore}]
                # seats for clamp flanges: a pocket the male V-band (or Wiggins ferrule) spigot drops into, or a boss
                # that fills a female V-band's recess, so the flange centres itself on the plate
                if seat.get('kind') == 'pocket' and seat.get('d', 0) > 0 and seat.get('depth', 0) > 0:
                    cut.append({'k': 'cyl', 'a': _v(p0, tin, -seat['depth']), 'b': _v(p0, tin, 0.2), 'r': seat['d'] / 2.0 + o['clearance']})
                elif boss_r > 0 and seat.get('depth', 0) > 0:
                    add.append({'k': 'cyl', 'a': _v(p0, tin, -0.05), 'b': _v(p0, tin, seat['depth']), 'r': boss_r - o['clearance']})
                sp = o['flange_spigot'] or {}
                if sp.get('d', 0) > 0 and sp.get('len', 0) > 0:
                    # a plug into the port or the tube end: locates a flangeless end or a head port
                    add.append({'k': 'cyl', 'a': _v(p0, tin, -0.05), 'b': _v(p0, tin, sp['len']), 'r': sp['d'] / 2.0 - o['clearance']})
                    cut[0]['r'] = min(cut[0]['r'], sp['d'] / 2.0 - o['clearance'] - 0.3)
                ang0 = math.radians(o['flange_angle_deg'])
                def hole_at(x, y):
                    xr, yr = x * math.cos(ang0) - y * math.sin(ang0), x * math.sin(ang0) + y * math.cos(ang0)
                    return _v(_v(p0, a2, xr), a1, yr)
                holes_l = o['flange_holes']
                if holes_l:
                    # any pattern: (x, y, d) round holes or (x, y, d, length, angle_deg) slots, x level, y up, from the tube centre
                    for hh in holes_l:
                        q = hole_at(hh[0], hh[1])
                        if len(hh) >= 5 and hh[3] > 0:
                            ga = math.radians(hh[4]) + ang0
                            e = _v(_v((0.0, 0.0, 0.0), a2, math.cos(ga) * hh[3] / 2.0), a1, math.sin(ga) * hh[3] / 2.0)
                            qa, qb = _v(q, e, -1.0), _v(q, e, 1.0)
                            for qq in (qa, qb):
                                cut.append({'k': 'cyl', 'a': _v(qq, tin, -th - 0.2), 'b': _v(qq, tin, 0.2), 'r': hh[2] / 2.0})
                            ed = _unit(e)
                            cut.append(_box(_v(q, tin, -th / 2.0), tin, ed, th + 0.4, hh[3], hh[2]))
                        else:
                            cut.append({'k': 'cyl', 'a': _v(q, tin, -th - 0.2), 'b': _v(q, tin, 0.2), 'r': hh[2] / 2.0})
                elif o['flange_n'] > 0 and o['flange_pcd'] > 0 and o['flange_hole'] > 0:
                    for i in range(int(o['flange_n'])):
                        ang = 2.0 * math.pi * i / int(o['flange_n'])
                        q = hole_at(0.5 * o['flange_pcd'] * math.sin(ang), 0.5 * o['flange_pcd'] * math.cos(ang))
                        cut.append({'k': 'cyl', 'a': _v(q, tin, -th - 0.2), 'b': _v(q, tin, 0.2), 'r': o['flange_hole'] / 2.0})
                # two legs from the plate's two lowest corners to the base, each with a pad
                corners.sort(key=lambda q: _dot(q, up))
                legs, foot = corners[:2], []
                leg = o['leg']
                for q in legs:
                    q = _v(q, tin, -leg / 2.0)                 # legs behind the plate, clear of the tube in front
                    z0, z1 = base, _dot(q, up) + leg / 2.0
                    hq = _v(q, up, -_dot(q, up))
                    dl = _unit(_v(tin, up, -_dot(tin, up))) if abs(_dot(tin, up)) < 0.95 else a2
                    wl = _unit(_cross(up, dl))
                    add.append(_box(_v(hq, up, (z0 + z1) / 2.0), dl, wl, leg, leg, max(0.5, z1 - z0)))
                    pad = max(leg + 2.0 * o['foot_ext'], 0.6 * (z1 - z0)) if mount == 'free' else leg + 2.0 * o['foot_ext']
                    add.append(_box(_v(hq, up, base + ft / 2.0), dl, wl, pad, pad, ft))
                    c2, d2 = to2(hq), _unit2(to2(dl))
                    foot += [_rect(c2, d2, pad, pad), _rect(c2, d2, leg, leg, False)]
                reach = sz + _dot(p0, up) - base
                cut += _cuts_prims(_tube_cuts([ch for ch in chains if ch[0] is not t], pc, reach, o))
                parts.append({'name': 'Flange locator, %s %s' % (t.name, end), 'kind': 'flange', 'add': add, 'cut': cut,
                              'foot': foot, 'holes': [], 'hole_d': o['hole_d'], 'height': _dot(p0, up) - base + sz / 2.0, 'tube': t.name})

    if style == 'frame':
        locs = [q for q in parts if q['kind'] == 'flange']
        if not locs:
            raise ValueError('A flange frame needs free tube ends to hold. These tubes have none.')
        frame = {'name': 'Flange frame', 'kind': 'frame', 'add': [], 'cut': [], 'foot': [], 'holes': [], 'hole_d': o['hole_d'],
                 'height': max(q['height'] for q in locs)}
        for q in locs:
            frame['add'] += q['add']; frame['cut'] += q['cut']; frame['foot'] += q['foot']
        pads = [r['c'] for r in frame['foot'] if r['flat']]
        owner = [k for k, q in enumerate(locs) for r in q['foot'] if r['flat']]
        links = []
        best = {j: (math.hypot(pads[j][0] - pads[0][0], pads[j][1] - pads[0][1]), 0) for j in range(1, len(pads))}
        nb = 0
        while best:
            j = min(best, key=lambda k: best[k][0])
            dist, i = best.pop(j)
            a2_, b2_ = pads[i], pads[j]
            d2 = _unit2((b2_[0] - a2_[0], b2_[1] - a2_[1]))
            m2 = ((a2_[0] + b2_[0]) / 2.0, (a2_[1] + b2_[1]) / 2.0)
            frame['add'].append(_box(lift(m2, base + o['beam_h'] / 2.0), lift(d2, 0.0), _cross(up, lift(d2, 0.0)), dist + o['rib_w'], o['rib_w'], o['beam_h']))
            frame['foot'].append(_rect(m2, d2, dist + o['rib_w'], o['rib_w']))
            nb += 1
            links.append((owner[i], owner[j], a2_, b2_))
            for k in best:
                dk = math.hypot(pads[k][0] - pads[j][0], pads[k][1] - pads[j][1])
                if dk < best[k][0]:
                    best[k] = (dk, j)
        own = _cuts_prims(_tube_cuts(chains, lift(pads[0], base), 1e6, o))
        frame['cut'] += own
        made, more = [frame], []
        if o['split'] and not _fits(frame['foot'], o['bed']):
            made, more = split_frame([dict(q, cut=q['cut'] + own) for q in locs], links, o['beam_h'], 'frame', o, base, lift, up)
        parts = [q for q in parts if q['kind'] != 'flange'] + made
        notes.extend(more)
        notes.append('A flange frame: %d locator%s joined by %d beams %.0f mm deep at base level; the tube is held by its '
                     'flanges only.' % (len(locs), '' if len(locs) == 1 else 's', nb, 10 * o['beam_h']))

    # ---- fixture-table bolt holes and tabs
    if mount == 'table':
        pitch, hd = o['grid_pitch'], o['grid_hole']
        ga = math.radians(o['grid_angle_deg'])
        gu, gv = (math.cos(ga), math.sin(ga)), (-math.sin(ga), math.cos(ga))
        g0 = o['grid_origin']
        def grid_near(p2, radius):
            rel = (p2[0] - g0[0], p2[1] - g0[1])
            a, b = rel[0] * gu[0] + rel[1] * gu[1], rel[0] * gv[0] + rel[1] * gv[1]
            n = int(radius / pitch) + 2
            out = []
            for i in range(int(math.floor(a / pitch)) - n, int(math.floor(a / pitch)) + n + 2):
                for j in range(int(math.floor(b / pitch)) - n, int(math.floor(b / pitch)) + n + 2):
                    q = (g0[0] + i * pitch * gu[0] + j * pitch * gv[0], g0[1] + i * pitch * gu[1] + j * pitch * gv[1])
                    if math.hypot(q[0] - p2[0], q[1] - p2[1]) <= radius:
                        out.append(q)
            return out
        head = 0.75 * hd + 0.3                          # bolt head clearance from a tall block
        for q in parts:
            if q['kind'] == 'bar':
                continue
            flats = [r for r in q['foot'] if r['flat']]
            talls = [r for r in q['foot'] if not r['flat']]
            ctr = (sum(r['c'][0] for r in flats) / len(flats), sum(r['c'][1] for r in flats) / len(flats))
            ext = max(math.hypot(r['c'][0] - ctr[0], r['c'][1] - ctr[1]) + max(r['L'], r['W']) for r in flats)
            ok_pts = [g for g in grid_near(ctr, ext) if any(_in_rect(r, g, hd / 2.0 + 0.4) for r in flats)
                      and not any(_in_rect(dict(r, L=r['L'] + 2 * head, W=r['W'] + 2 * head), g, 0.0) for r in talls)]
            # keep holes spread out: at least a pitch apart (all of them are), at most 6 per part
            ok_pts.sort(key=lambda g: -math.hypot(g[0] - ctr[0], g[1] - ctr[1]))
            holes = ok_pts[:6]
            if o['table_feet'] == 'pads' and q['kind'] in ('cradle', 'flange', 'saddle') and len(holes) < 2:
                # a pad square to the table grid under the part, spanning two grid holes either side of its blocks
                tall_all = [dict(r, L=r['L'] + 2 * head, W=r['W'] + 2 * head) for r in talls]
                best_pad = None
                for ax, ay in ((gu, gv), (gv, gu)):
                    for g in grid_near(ctr, ext + 2 * pitch):
                        if any(_in_rect(r, g, 0.0) for r in tall_all):
                            continue
                        for n in range(1, 6):
                            h2 = (g[0] + n * pitch * ax[0], g[1] + n * pitch * ax[1])
                            if any(_in_rect(r, h2, 0.0) for r in tall_all):
                                continue
                            m2 = ((g[0] + h2[0]) / 2.0, (g[1] + h2[1]) / 2.0)
                            off = math.hypot(m2[0] - ctr[0], m2[1] - ctr[1])
                            score = off + 0.3 * n * pitch
                            if best_pad is None or score < best_pad[0]:
                                best_pad = (score, g, h2, m2, ax, ay, n)
                            break
                if best_pad:
                    _, g1, g2, m2, ax, ay, n = best_pad
                    Lp = n * pitch + hd + 2.0 * o['tab_rim']
                    # wide enough across to reach the part's own feet
                    across = max([abs((r['c'][0] - m2[0]) * ay[0] + (r['c'][1] - m2[1]) * ay[1]) + max(r['L'], r['W']) / 2.0 for r in flats] + [hd / 2.0 + o['tab_rim']])
                    Wp = 2.0 * across
                    q['add'].append(_box(lift(m2, base + ft / 2.0), lift(ax, 0.0), _cross(up, lift(ax, 0.0)), Lp, Wp, ft))
                    q['foot'].append(_rect(m2, ax, Lp, Wp))
                    holes = [g1, g2]
                    q['pad'] = True
            need = max(int(o['min_holes']), 3 if q['kind'] == 'base' else 2) - len(holes)
            if need > 0:
                cand = [g for g in grid_near(ctr, ext + 3 * pitch) if g not in holes
                        and not any(_in_rect(dict(r, L=r['L'] + 2 * head, W=r['W'] + 2 * head), g, 0.0) for r in talls)]
                cand.sort(key=lambda g: min(math.hypot(g[0] - r['c'][0], g[1] - r['c'][1]) for r in flats))
                picked = []
                for g in cand:
                    if all(math.hypot(g[0] - h[0], g[1] - h[1]) > 1.5 * pitch for h in picked + holes):
                        picked.append(g)
                    if len(picked) >= need:
                        break
                for g in picked:
                    r0 = min(flats, key=lambda r: math.hypot(g[0] - r['c'][0], g[1] - r['c'][1]))
                    dx, dy = g[0] - r0['c'][0], g[1] - r0['c'][1]
                    dist = math.hypot(dx, dy)
                    d2 = (dx / dist, dy / dist) if dist > 1e-9 else (1.0, 0.0)
                    L = dist + hd / 2.0 + o['tab_rim']
                    m2 = (r0['c'][0] + d2[0] * L / 2.0, r0['c'][1] + d2[1] * L / 2.0)
                    Wt = hd + 2.0 * o['tab_rim']
                    q['add'].append(_box(lift(m2, base + ft / 2.0), lift(d2, 0.0), _cross(up, lift(d2, 0.0)), L, Wt, ft))
                    q['foot'].append(_rect(m2, d2, L, Wt))
                    holes.append(g)
                q['tabs'] = len(picked)
            q['holes'] = holes
            q['hole_d'] = hd
        notes.append(('Fixture-table mount: bolt holes %.0f mm on the table’s %.0f mm grid (origin %.0f, %.0f mm, %.0f deg), ' % (
            10 * hd, 10 * pitch, 10 * g0[0], 10 * g0[1], o['grid_angle_deg'])) +
            ('each part on a pad square to the grid across two of its holes (tabs where no pad fits).' if o['table_feet'] == 'pads'
             else 'tabs out to the nearest holes where a part had too few under it.'))
    for q in parts:
        q['hole_cuts'] = [{'k': 'cyl', 'a': lift(h, base - 0.2), 'b': lift(h, base + ft + 0.2), 'r': q['hole_d'] / 2.0} for h in q['holes']]
    # ---- print bed
    big, high = [], []
    for q in parts:
        pts = []
        for b in q['add']:
            if b['k'] != 'box':
                continue
            hdir = _cross(b['d'], b['w'])
            for i in (-0.5, 0.5):
                for j in (-0.5, 0.5):
                    for k in (-0.5, 0.5):
                        pts.append(_v(_v(_v(b['c'], b['d'], i * b['L']), b['w'], j * b['W']), hdir, k * b['H']))
        ext3 = sorted([max(_dot(p_, ax) for p_ in pts) - min(_dot(p_, ax) for p_ in pts) for ax in (u, vv, up)])
        q['size'] = ext3
        if ext3[1] > o['bed'] + 1e-6 and not _fits(q['foot'], o['bed']):
            big.append('%s (%.0f x %.0f x %.0f mm)' % (q['name'], 10 * ext3[2], 10 * ext3[1], 10 * ext3[0]))
        elif q['height'] > o['bed'] + 1e-6:
            high.append('%s (%.0f mm, %.1f in)' % (q['name'], 10 * q['height'], q['height'] / 2.54))
    if high:
        notes.append('Taller than the %.0f mm (%.1f in) the printer takes, standing or lying: %s. Cut %s level in the slicer, with its connectors in the cut, and print the halves.' % (
            10 * o['bed'], o['bed'] / 2.54, '; '.join(high), 'it' if len(high) == 1 else 'them'))
    if big:
        notes.append('Larger than the %.0f mm print bed even lying down: %s. Print in pieces (cut where a rib or a weld '
                     'gap leaves room) or use separate cradles.' % (10 * o['bed'], '; '.join(big)))
    if skipped:
        notes.append('Nothing under %s: hold those pieces by the parts next to them, or clamp them.' % '; '.join(
            '%s %.0f mm along (%s)' % (k['tube'], 10 * k['s'], k['why']) for k in skipped[:12]))
    if o['layout'] == 'flat':
        notes.insert(0, 'Laid flat: the jig is built under the part’s widest side (the best-fit plane through its centrelines), not as it sits in the model; print it, set the part in it on its side.')
    notes[:0] = gap_notes
    return {'base': base, 'parts': parts, 'notes': notes, 'skipped': skipped, 'opts': o, 'frame': (u, vv, up), 'up': up}


def _overlap(p, q, gap=0.0):
    """How far two footprint rectangles run into each other, counting a gap wanted between them (0: they do not)."""
    if math.hypot(p['c'][0] - q['c'][0], p['c'][1] - q['c'][1]) > (math.hypot(p['L'], p['W']) + math.hypot(q['L'], q['W'])) / 2.0 + gap:
        return 0.0
    best = 1e9
    for ux, uy in (p['d'], (-p['d'][1], p['d'][0]), q['d'], (-q['d'][1], q['d'][0])):
        half = lambda r: r['L'] / 2.0 * abs(ux * r['d'][0] + uy * r['d'][1]) + r['W'] / 2.0 * abs(-ux * r['d'][1] + uy * r['d'][0])
        best = min(best, half(p) + half(q) + gap - abs((p['c'][0] - q['c'][0]) * ux + (p['c'][1] - q['c'][1]) * uy))
        if best <= 0:
            return 0.0
    return best


def _tree(cs):
    """The shortest tree over points (Prim): [(i, j)]."""
    best, out = {j: (math.hypot(cs[j][0] - cs[0][0], cs[j][1] - cs[0][1]), 0) for j in range(1, len(cs))}, []
    while best:
        j = min(best, key=lambda k: best[k][0])
        out.append((best.pop(j)[1], j))
        for k in best:
            d = math.hypot(cs[k][0] - cs[j][0], cs[k][1] - cs[j][1])
            if d < best[k][0]:
                best[k] = (d, j)
    return out


def _join_touching(parts):
    """Parts whose footprints still run into each other, made into one. Returns (parts, [what was joined])."""
    out, names = [], []
    left = list(parts)
    while left:
        grp, k = [left.pop(0)], 0
        while k < len(grp):
            near = [q for q in left if any(_overlap(x, y) > 0.01 for x in grp[k]['foot'] for y in q['foot'] if x['flat'] and y['flat'])]
            grp += near
            left = [q for q in left if not any(q is z for z in near)]
            k += 1
        if len(grp) == 1:
            out.append(grp[0])
            continue
        q = dict(grp[0], name=' + '.join(g['name'].split(' (')[0] for g in grp), height=max(g['height'] for g in grp))
        for key in ('add', 'cut', 'foot', 'holes'):
            q[key] = [x for g in grp for x in g[key]]
        out.append(q)
        names.append(q['name'])
    return out, names


def _fits(rects, bed, step=5):
    """Whether footprint rectangles, turned as one, fit a square bed at some angle."""
    pts = []
    for r in rects:
        (cx, cy), (dx, dy), a, b = r['c'], r['d'], r['L'] / 2.0, r['W'] / 2.0
        pts += [(cx + i * a * dx - j * b * dy, cy + i * a * dy + j * b * dx) for i in (-1, 1) for j in (-1, 1)]
    for k in range(0, 90, step):
        c, s = math.cos(math.radians(k)), math.sin(math.radians(k))
        x, y = [p[0] * c + p[1] * s for p in pts], [-p[0] * s + p[1] * c for p in pts]
        if max(x) - min(x) <= bed + 1e-6 and max(y) - min(y) <= bed + 1e-6:
            return True
    return False


def split_frame(nodes, links, h, kind, o, base, lift, up):
    """A frame too big for the bed, as pieces that bolt together. nodes: the parts it ties, each with add, cut, foot, holes and
    height; links: its ribs [(i, j, from, to)] in the base plane, h thick. Neighbours stay one piece while they fit the bed. A
    rib between two pieces becomes a bar: each piece keeps a tongue of the rib's lower half, the bar lies on both tongues with
    its upper half, two M6 bolts through each lap, so the pieces print feet down and the bar upside down, all without supports.
    Returns (parts, notes)."""
    w, lap, bed, c = o['rib_w'], o['lap'], o['bed'], 0.01
    group = list(range(len(nodes)))
    members = lambda g: [i for i in range(len(nodes)) if group[i] == g]
    inner = lambda g: [(a, b) for i, j, a, b in links if group[i] == g and group[j] == g]
    def rect(a, b, more=0.0):
        d = _unit2((b[0] - a[0], b[1] - a[1]))
        return _rect(((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0), d, math.hypot(b[0] - a[0], b[1] - a[1]) + more, w)
    def feet(g):
        return [r for i in members(g) for r in nodes[i]['foot']] + [rect(a, b, w if h > o['foot_t'] else 0.0) for a, b in inner(g)]
    length = lambda q: math.hypot(q[3][0] - q[2][0], q[3][1] - q[2][1])
    for q in sorted(links, key=length):
        a, b = group[q[0]], group[q[1]]
        if a == b:
            continue
        if q[0] == q[1] or _fits(feet(a) + feet(b) + [rect(q[2], q[3])], bed - lap):
            for i in members(b):
                group[i] = a
    for a in range(len(nodes)):                              # what still meets has to be one piece, whatever its size
        for b in range(a + 1, len(nodes)):
            if group[a] != group[b] and any(_overlap(x, y, 0.0) > 0.01 for x in nodes[a]['foot'] for y in nodes[b]['foot'] if x['flat'] and y['flat']):
                was = group[b]
                group = [group[a] if g == was else g for g in group]
    ids, notes = sorted(set(group)), []
    def box(a, b, z0, z1, wide=w):
        d3 = lift(_unit2((b[0] - a[0], b[1] - a[1])), 0.0)
        return _box(lift(((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0), base + (z0 + z1) / 2.0), d3, _cross(up, d3), math.hypot(b[0] - a[0], b[1] - a[1]), wide, z1 - z0)
    parts = {}
    for n, g in enumerate(ids, 1):
        q = {'name': '%s %d' % ('Flange frame' if kind == 'frame' else 'Base frame', n), 'kind': kind, 'add': [], 'cut': [], 'foot': feet(g), 'holes': [], 'hole_d': o['hole_d'],
             'height': max(nodes[i]['height'] for i in members(g))}
        for i in members(g):
            q['add'] += nodes[i]['add']
            q['cut'] += nodes[i]['cut']
            q['holes'] += nodes[i]['holes']
        for a, b in inner(g):
            d = _unit2((b[0] - a[0], b[1] - a[1]))
            e = w / 2.0 if h > o['foot_t'] else 0.0
            q['add'].append(box((a[0] - e * d[0], a[1] - e * d[1]), (b[0] + e * d[0], b[1] + e * d[1]), 0.0, h))
        parts[g] = q
    bars, loose = [], 0
    for i, j, a, b in links:
        if group[i] == group[j]:
            continue
        D, d = math.hypot(b[0] - a[0], b[1] - a[1]), _unit2((b[0] - a[0], b[1] - a[1]))
        at = lambda s, side=0.0: (a[0] + s * d[0] - side * d[1], a[1] + s * d[1] + side * d[0])
        everything = [r for q in parts.values() for r in q['foot']]
        hit = lambda s: any(_in_rect(r, at(s, k * w / 2.0), -0.15) for r in everything for k in (-1.0, -0.5, 0.0, 0.5, 1.0))
        # the longest stretch of the rib clear of every foot, where the bolts and their nuts are in the open
        best, run = (0.0, 0.0), None
        n = int(D / 0.1)
        for k in range(n + 1):
            s = k * 0.1
            if hit(s):
                run = None
                continue
            run = s if run is None else run
            if s - run > best[1] - best[0]:
                best = (run, s)
        s0, s1 = best
        holes = lambda s: [{'k': 'cyl', 'a': lift(at(s + k), base - 0.2), 'b': lift(at(s + k), base + h + 0.2), 'r': o['hole_d'] / 2.0} for k in (-lap / 4.0, lap / 4.0)]
        A, B = parts[group[i]], parts[group[j]]
        if s1 - s0 < lap + 0.2:
            loose += 1
            continue
        if s1 - s0 < 2.0 * lap + 1.0:                       # no room for a bar: one lap, half and half
            m = (s0 + s1) / 2.0
            A['add'] += [box(a, at(m - lap / 2.0), 0.0, h), box(a, at(m + lap / 2.0 - c), 0.0, h / 2.0 - c)]
            B['add'] += [box(at(m + lap / 2.0 + c), b, 0.0, h), box(at(m - lap / 2.0 + c), b, h / 2.0 + c, h)]
            for q in (A, B):
                q['cut'] += holes(m)
                q.setdefault('laps', []).append(at(m))
            continue
        x0, x1 = s0 + lap / 2.0 + 0.2, s1 - lap / 2.0 - 0.2
        k = 1
        while (x1 - x0) / k + lap > bed - 0.5:
            k += 2                                           # odd, so both ends lie on top of a tongue
        A['add'] += [box(a, at(x0 - lap / 2.0), 0.0, h), box(a, at(x0 + lap / 2.0 - c), 0.0, h / 2.0 - c)]
        B['add'] += [box(at(x1 + lap / 2.0), b, 0.0, h), box(at(x1 - lap / 2.0 + c), b, 0.0, h / 2.0 - c)]
        A['cut'] += holes(x0)
        B['cut'] += holes(x1)
        A.setdefault('laps', []).append(at(x0))
        B.setdefault('laps', []).append(at(x1))
        A['foot'].append(rect(at(s0), at(x0 + lap / 2.0)))
        B['foot'].append(rect(at(x1 - lap / 2.0), at(s1)))
        for m in range(k):
            p, r = x0 + (x1 - x0) * m / k, x0 + (x1 - x0) * (m + 1) / k
            z = (h / 2.0 + c, h) if m % 2 == 0 else (0.0, h / 2.0 - c)
            bars.append({'name': 'Joining bar %d' % (len(bars) + 1), 'kind': 'bar', 'hole_d': o['hole_d'], 'holes': [], 'height': h, 'laps': [at(p), at(r)],
                         'add': [box(at(p + lap / 2.0 + c), at(r - lap / 2.0 - c), 0.0, h), box(at(p - lap / 2.0 + c), at(r + lap / 2.0 - c), *z)],
                         'cut': holes(p) + holes(r) + (nodes[i]['cut'] if kind == 'frame' else []), 'foot': [rect(at(p - lap / 2.0), at(r + lap / 2.0))]})
    out = [parts[g] for g in ids] + bars
    notes.append('Split to the %.0f mm (%.1f in) print bed: %d frame pieces and %d joining bar%s, two M6 bolts at every lap. Print the bars upside down; nothing needs supports.' % (
        10 * bed, bed / 2.54, len(ids), len(bars), '' if len(bars) == 1 else 's'))
    if loose:
        notes.append('%d of the ribs had no clear length for a lap and %s left out: screw those pieces to the table where the tube puts them.' % (loose, 'was' if loose == 1 else 'were'))
    return out, notes


def _unit2(a):
    n = math.hypot(a[0], a[1])
    return (a[0] / n, a[1] / n) if n > 1e-12 else (1.0, 0.0)


def fab_summary(p):
    kinds = {}
    for q in p['parts']:
        kinds[q['kind']] = kinds.get(q['kind'], 0) + 1
    return {'count': len(p['parts']), 'kinds': kinds, 'holes': sum(len(q['holes']) for q in p['parts']),
            'tallest': max([q['height'] for q in p['parts']] or [0.0]), 'notes': p['notes']}


def lay_flat_up(T, up0):
    """'Up' for laying the part on its widest side: the normal of the best-fit plane through the centrelines (the
    smallest principal axis, 3x3 Jacobi), pointing to the side where the jig comes out lower."""
    pts = [p for t in T for p in t.points(0.0, t.total, 1.0)]
    n = len(pts)
    c = [sum(p[k] for p in pts) / n for k in range(3)]
    A = [[sum((p[i] - c[i]) * (p[j] - c[j]) for p in pts) / n for j in range(3)] for i in range(3)]
    V = [[1.0 if i == j else 0.0 for j in range(3)] for i in range(3)]
    for _ in range(50):
        off = [(abs(A[i][j]), i, j) for i in range(3) for j in range(i + 1, 3)]
        m, i, j = max(off)
        if m < 1e-12:
            break
        th = 0.5 * math.atan2(2 * A[i][j], A[j][j] - A[i][i])
        cs, sn = math.cos(th), math.sin(th)
        for k in range(3):
            aik, ajk = A[i][k], A[j][k]
            A[i][k], A[j][k] = cs * aik - sn * ajk, sn * aik + cs * ajk
        for k in range(3):
            aki, akj = A[k][i], A[k][j]
            A[k][i], A[k][j] = cs * aki - sn * akj, sn * aki + cs * akj
        for k in range(3):
            vki, vkj = V[k][i], V[k][j]
            V[k][i], V[k][j] = cs * vki - sn * vkj, sn * vki + cs * vkj
    k = min(range(3), key=lambda q: A[q][q])
    nrm = _unit((V[0][k], V[1][k], V[2][k]))
    # the side where the centreline mass sits lower over its lowest point gives the shorter cradles
    def tall(nv):
        h = [_dot(p, nv) for p in pts]
        return sum(x - min(h) for x in h)
    if tall(_v((0.0, 0.0, 0.0), nrm, -1.0)) < tall(nrm):
        nrm = _v((0.0, 0.0, 0.0), nrm, -1.0)
    return nrm
