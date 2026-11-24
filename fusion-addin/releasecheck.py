"""The print-file release check (docs/ADDIN_RELIABILITY_2026-11-23.md item 2): every check a part must pass before the
add-in writes its STL or 3MF, and the plain report of what was checked. A file that fails is NOT written.

Why: a merged-surface seam (a groove or step where two bodies were joined, or the ~0.2 mm axial gap the original parts
leave at their joints) printed straight through a 22-hour print. The owner's standing rule, in order:
  1. every piece is one closed manifold shell;
  2. where bodies were fused, slice across the seam in fine steps looking for grooves, steps and missing contours;
  3. joint fit and keying;
  4. a close-up flat-shaded picture of every seam;
and the report says what was verified. Here:
  solid_check       1: the B-rep facts read from Fusion (BRepBody.isSolid, lumps, shells; BRepShell.isClosed, isVoid)
  walk_check        2: sections every 0.1 mm (0.004 in) for 3 mm (0.12 in) either side of each joint, from the exact
                    B-rep (TemporaryBRepManager.planeIntersection, cadtools) and again from the mesh as written
                    (mesh_walk): loop count, each loop's radius and area against the trend of its own side; a change
                    across the joint only where the joint is declared to change (a lap tongue's bore step)
  sliver_check      2: faces under 1 mm2 (0.0016 in2) and edges under 0.1 mm (0.004 in) within 5 mm of a joint
  mesh_check        the triangles to be written: every edge in exactly two triangles, each way once (consistent
                    winding), no degenerate triangle, positive volume (normals outward), one connected shell
  facet_check       round parts print round: facets round the largest circle against n >= pi / acos(1 - s / r)
                    (roundcheck.facets_for; the brief's table), with the roundness verdict from roundcheck
  fit_check         3: the caller's joint and keying results (printsplit.check_joint, the pieces' clash check)
  section_check     2 (round three): exact sections every 1 mm (0.04 in) along the whole tube: each section's fitted
                    outside and bore radius against the median of all of them, within 0.02 mm (0.0008 in), outside the
                    stretches where a face leaves the wall on purpose (a cone, lettering, a lap). This catches what the
                    seam walk cannot: a defect between seam edges, or one with no circular edge at the wall radius (a
                    blended dip). The walk measures each section against its own neighbours; this, against the tube.
  neighbour_check   2 (round three): another solid on the same axis, with the same outside radius, ending within
                    1.0 mm (0.04 in) of an end of the piece: two parts of one tube that were not joined (live Fusion
                    leaves bodies that do not touch as two bodies after a Join, without a word), unless the caller says
                    the piece is meant to end there
  release           all of them together: (ok, report lines). Pictures (4) are made by cadtools; they are listed in
                    the report but cannot be judged here, so they never pass or fail a file.
Plain Python, no Fusion: tests/test_releasecheck.py feeds it a deliberately broken case of every kind."""
import math

try:
    from . import roundcheck as RND
except ImportError:
    import roundcheck as RND

STEP_MM = 0.1           # slice step across a joint (the brief: 0.1 mm, so a 0.2 mm gap holds at least one slice)
REACH_MM = 3.0          # slice this far either side of a joint
TOL_R_MM = 0.02         # a loop's radius may not jump more than this from its side's trend
TOL_AREA = 0.005        # nor its area by more than 0.5 %
SLIVER_MM2 = 1.0        # faces smaller than this near a joint are listed and refuse the file
SHORT_MM = 0.1          # edges shorter than this near a joint, likewise
NEAR_MM = 5.0           # "near a joint": within this distance along the joint's axis
SAG_MM = RND.SAG_TOL_MM          # facets must hold the chord error to 0.02 mm (0.0008 in)
SECTION_PITCH_MM = 1.0  # section_check: one exact section every 1 mm (0.04 in) along the tube
TOL_SECTION_MM = 0.02   # each section's outside and bore radius within this of the median of all sections
FEATURE_TOL_MM = 0.3    # a face with a sample further than this off the wall is a feature (cone, letter, lap): not measured
NEIGHBOUR_GAP_MM = 1.0  # neighbour_check: another coaxial body ending this close to an end of the piece
NEIGHBOUR_AXIS_MM = 0.05     # same axis: the piece's end centre within this of the other body's axis
NEIGHBOUR_ANGLE_DEG = 0.1    # and the axes within this angle
NEIGHBOUR_RADIUS_MM = 0.05   # same outside radius within this
TARGET_SAG_MM = RND.EXPORT_SAG_MM  # what the mesher is asked for, 0.01 mm (0.0004 in)


def mm_in(v, dp=2):
    return '%.*f mm (%.*f in)' % (dp, v, max(3, dp + 2), v / 25.4)


def stations(step=STEP_MM, reach=REACH_MM):
    """Offsets from the joint plane: +-(step/2 + k step), none on the joint itself (a plane through a seam face is
    degenerate), sorted."""
    n = int(round(reach / step))
    out = [(k + 0.5) * step for k in range(n)]
    return sorted([-s for s in out] + out)


# ------------------------------------------------------------------------------------------------------------ 1

def solid_check(facts, name='part'):
    """facts: {'is_solid', 'lumps', 'shells': [(is_closed, is_void), ...]} read from the B-rep. One lump, one shell,
    closed, not a void."""
    why = []
    if facts.get('is_solid') is False:
        why.append('it is not a solid body (a surface or open body)')
    lumps, shells = facts.get('lumps'), facts.get('shells') or []
    if lumps is None:
        why.append('its lumps could not be read')
    elif lumps != 1:
        why.append('it is %d separate pieces (lumps), not one' % lumps)
    if not shells:
        why.append('its shells could not be read')
    else:
        if len(shells) != 1:
            voids = sum(1 for c, v in shells if v)
            why.append('it has %d shells%s; a printable piece has one' % (
                len(shells), ' (%d an inside void: a hidden pocket)' % voids if voids else ''))
        if any(not c for c, _v in shells):
            why.append('a shell is open (not closed): there is a hole in the surface')
        if len(shells) == 1 and shells[0][1]:
            why.append('its only shell is a void')
    ok = not why
    return {'ok': ok, 'line': '1 One closed shell: %s' % ('one lump, one closed shell, no void shell' if ok else
                                                            'FAILED: ' + '; '.join(why)), 'why': why}


# ------------------------------------------------------------------------------------------------------------ 2

def _sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def _dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def loops_from_polylines(polys, o, n, join=0.01):
    """Closed loops in the plane (o, n), 2-D in roundcheck's basis, from 3-D polylines (the stroked edges of the wire
    body planeIntersection returns): chained end to end where the ends meet within join (mm). Open chains left over
    are returned too: [(closed, [(x, y), ...])]."""
    u, w = RND._basis(n)
    chains = []
    for P in polys:
        if len(P) < 2:
            continue
        Q = [(_dot(_sub(p, o), u), _dot(_sub(p, o), w)) for p in P]
        chains.append(Q)
    j2 = join * join
    close = lambda p, q: (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 <= j2
    out = []
    while chains:
        cur = chains.pop()
        grown = True
        while grown and not close(cur[0], cur[-1]):
            grown = False
            for k, c in enumerate(chains):
                if close(cur[-1], c[0]):
                    cur = cur + c[1:]
                elif close(cur[-1], c[-1]):
                    cur = cur + c[::-1][1:]
                elif close(cur[0], c[-1]):
                    cur = c[:-1] + cur
                elif close(cur[0], c[0]):
                    cur = c[::-1][:-1] + cur
                else:
                    continue
                chains.pop(k)
                grown = True
                break
        closed = len(cur) > 3 and close(cur[0], cur[-1])
        out.append((closed, cur[:-1] if closed else cur))
    return out


def summarise(loops, r_max):
    """One station from its loops: the closed loops that enclose the joint axis (largest first, each with its radius
    and area), and a count of the others within r_max of the axis (crumbs, slivers, open pieces)."""
    enc, other = [], 0
    for closed, P in loops:
        near = any(math.hypot(p[0], p[1]) <= r_max for p in P)
        if not near:
            continue
        if not closed or len(P) < 3:
            other += 1
            continue
        if RND._inside(P, 0.0, 0.0):
            a = RND.analyse_loop(P, 1e9, 1e9)
            if a is not None:
                enc.append({'r': a['r_mm'], 'area': a['area_mm2'], 'facets': a['facets']})
                continue
        other += 1
    enc.sort(key=lambda a: -a['area'])
    return {'loops': enc, 'other': other}


def _fit2(xs, ys):
    """Least-squares quadratic y = a + b x + c x^2 (falls back to a line, then a constant)."""
    m = len(xs)
    if m >= 5:
        S = [sum(x ** k for x in xs) for k in range(5)]
        T = [sum(y * x ** k for x, y in zip(xs, ys)) for k in range(3)]
        A = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]]
        sol = RND._solve3(A, T)
        if sol:
            return lambda x, s=sol: s[0] + s[1] * x + s[2] * x * x
    mean = sum(ys) / float(m) if m else 0.0
    return lambda x: mean


def walk_check(name, joint, rows, declared=None, tol_r=TOL_R_MM, tol_area=TOL_AREA, source='exact B-rep'):
    """Judge one joint's walk. rows: [(s_mm, summary)] for the stations() offsets, s < 0 on side A. declared: what
    is meant to change across this joint, {loop index: (r_a, r_b)} (a lap tongue's bore steps from the tube bore to
    the tongue), else nothing may change. Each side's loops are fitted (a quadratic over the stations more than
    0.5 mm from the joint, so a bend's slowly drifting oblique section is not a step) and every station must sit on
    its side's fit within tol_r and tol_area; the loop count may not change anywhere; across the joint each loop's two
    fits must meet (or differ by what was declared). Returns {'ok', 'problems': [...], 'gap_mm'}."""
    where = joint.get('label') or 'the joint at %s' % ', '.join('%.1f' % v for v in joint['o'])
    probs = []
    counts = [(s, len(sm['loops']), sm['other']) for s, sm in rows]
    for side in (lambda s: s < 0, lambda s: s > 0):
        if all(c == 0 and o == 0 for s, c, o in counts if side(s)):
            # nothing at all on one side: an end face of the piece, not a seam between two parts
            return {'ok': True, 'problems': [], 'gap_mm': None, 'facets': [], 'base_loops': 0, 'end': True, 'source': source}
    base = max(set((c, o) for _s, c, o in counts), key=lambda k: sum(1 for _s, c, o in counts if (c, o) == k))
    bad_s = [s for s, c, o in counts if (c, o) != base]
    gap = None
    if bad_s:
        lo_s, hi_s = min(bad_s), max(bad_s)
        gap = hi_s - lo_s + STEP_MM
        kinds = sorted(set('%d loop%s%s' % (c, '' if c == 1 else 's', ' and %d crumb%s' % (o, '' if o == 1 else 's') if o else '')
                           for s, c, o in counts if s in bad_s))
        probs.append('%s (%s): the section changes from %d loop%s to %s between %+.2f and %+.2f mm of it, about %s wide: '
                     '%s' % (where, source, base[0], '' if base[0] == 1 else 's', ' / '.join(kinds), lo_s, hi_s, mm_in(gap),
                             'missing material, a gap between the parts: close it (extend the shorter part to touch, then '
                             'join)' if any(c < base[0] for s, c, o in counts if s in bad_s) else
                             'extra pieces in the section: a groove, a sliver or a loose shell at the seam'))
    good = [(s, sm) for s, sm in rows if (len(sm['loops']), sm['other']) == base]
    for side, sel in (('A', lambda s: s < 0), ('B', lambda s: s > 0)):
        pts = [(s, sm) for s, sm in good if sel(s)]
        fit_pts = [(s, sm) for s, sm in pts if abs(s) > 0.5] or pts
        for k in range(base[0]):
            if len(fit_pts) < 2:
                continue
            fr = _fit2([s for s, _ in fit_pts], [sm['loops'][k]['r'] for _, sm in fit_pts])
            fa = _fit2([s for s, _ in fit_pts], [sm['loops'][k]['area'] for _, sm in fit_pts])
            worst_r = max(pts, key=lambda q: abs(q[1]['loops'][k]['r'] - fr(q[0])))
            dr = worst_r[1]['loops'][k]['r'] - fr(worst_r[0])
            worst_a = max(pts, key=lambda q: abs(q[1]['loops'][k]['area'] / fa(q[0]) - 1.0))
            da = worst_a[1]['loops'][k]['area'] / fa(worst_a[0]) - 1.0
            role = 'outside' if k == 0 else ('bore' if k == 1 else 'loop %d' % (k + 1))
            if abs(dr) > tol_r:
                probs.append('%s (%s): the %s radius steps %s at %+.2f mm on side %s (limit %s): a groove or step in '
                             'the surface' % (where, source, role, mm_in(dr, 3), worst_r[0], side, mm_in(tol_r, 2)))
            if abs(da) > tol_area:
                probs.append('%s (%s): the %s section area steps %.2f %% at %+.2f mm on side %s (limit %.1f %%)' % (
                    where, source, role, 100 * da, worst_a[0], side, 100 * tol_area))
            joint.setdefault('_fits', {}).setdefault(k, {})[side] = (fr(0.0), fa(0.0))
    for k, f in (joint.get('_fits') or {}).items():
        if 'A' in f and 'B' in f:
            ra, rb = f['A'][0], f['B'][0]
            want = (declared or {}).get(k)
            role = 'outside' if k == 0 else ('bore' if k == 1 else 'loop %d' % (k + 1))
            if want is None:
                if abs(ra - rb) > tol_r:
                    probs.append('%s (%s): the %s radius jumps %s across the joint (limit %s): the parts do not meet '
                                 'flush' % (where, source, role, mm_in(rb - ra, 3), mm_in(tol_r, 2)))
            elif abs(abs(rb - ra) - abs(want[1] - want[0])) > tol_r:
                probs.append('%s (%s): the %s should step %s across the joint and steps %s' % (
                    where, source, role, mm_in(abs(want[1] - want[0]), 3), mm_in(abs(rb - ra), 3)))
    joint.pop('_fits', None)
    facets = sorted(set(sm['loops'][0]['facets'] for _s, sm in good if sm['loops']))
    # round three: what was walked, for the report (a passing report used to say only how many walks there were, so
    # nobody could tell from it that a lap tongue's declared bore step had been walked)
    dw = ['the %s steps %s to %s as declared' % ('outside' if k == 0 else ('bore' if k == 1 else 'loop %d' % (k + 1)),
                                                 mm_in(min(v), 3), mm_in(max(v), 3)) for k, v in sorted((declared or {}).items())]
    return {'ok': not probs, 'problems': probs, 'gap_mm': gap, 'facets': facets, 'base_loops': base[0], 'source': source,
            'label': where, 'declared_words': dw}


def mesh_walk(V, T, joint, r_max, step=STEP_MM, reach=REACH_MM):
    """The same walk on the mesh as it will be written (V mm, T triangles): rows for walk_check."""
    n = joint['n']
    L = math.sqrt(_dot(n, n)) or 1.0
    n = (n[0] / L, n[1] / L, n[2] / L)
    o = joint['o']
    cand = [t for t, (a, b, c) in enumerate(T)
            if min(_dot(_sub(V[q], o), n) for q in (a, b, c)) <= reach + step and
            max(_dot(_sub(V[q], o), n) for q in (a, b, c)) >= -reach - step]
    rows = []
    for s in stations(step, reach):
        oo = (o[0] + n[0] * s, o[1] + n[1] * s, o[2] + n[2] * s)
        loops = RND.section(V, T, cand, oo, n)
        rows.append((s, summarise([(c, P) for c, P in loops], r_max)))
    return rows


def sliver_check(faces, edges, joints, r_max):
    """faces [(area_mm2, point_mm)], edges [(length_mm, point_mm)] from the B-rep; joints [{'o','n'}]. Small faces and
    short edges within NEAR_MM of a joint (along its axis) and within r_max + NEAR_MM of its centre."""
    def near(p):
        for j in joints:
            n = j['n']
            d = _sub(p, j['o'])
            ax = _dot(d, n)
            rad = math.sqrt(max(0.0, _dot(d, d) - ax * ax))
            if abs(ax) <= NEAR_MM and rad <= r_max + NEAR_MM:
                return j
        return None
    probs = []
    for a, p in faces:
        if a < SLIVER_MM2:
            j = near(p)
            if j is not None:
                probs.append('a sliver face of %.3f mm2 (%.5f in2) at (%s) mm, by %s' % (
                    a, a / 645.16, ', '.join('%.2f' % v for v in p), j.get('label') or 'a joint'))
    for L, p in edges:
        if L < SHORT_MM:
            j = near(p)
            if j is not None:
                probs.append('a short edge of %s at (%s) mm, by %s' % (mm_in(L, 3), ', '.join('%.2f' % v for v in p),
                                                                      j.get('label') or 'a joint'))
    return {'ok': not probs, 'problems': probs}


# ------------------------------------------------------------------------------------------------------------ mesh

def mesh_check(V, T, weld_mm=1e-4):
    """The triangles to be written, V [(x, y, z)] mm, T [(i, j, k)]. Vertices are welded first (weld_mm: Fusion's
    mesher can repeat a vertex along a face boundary). Every undirected edge in exactly two triangles (no hole, no
    fin), each directed edge once (the two triangles wind opposite ways along it), no degenerate triangle (repeated
    vertex or no area), signed volume > 0 (normals outward), one connected shell."""
    inv = 1.0 / weld_mm
    key_of, idx = {}, []
    W = []
    for p in V:
        k = (round(p[0] * inv), round(p[1] * inv), round(p[2] * inv))
        j = key_of.get(k)
        if j is None:
            j = key_of[k] = len(W)
            W.append(p)
        idx.append(j)
    tris = [(idx[a], idx[b], idx[c]) for a, b, c in T]
    size = 0.0
    if W:
        size = max(max(p[k] for p in W) - min(p[k] for p in W) for k in range(3))
    a_eps = max(1e-12, (1e-7 * size) ** 2)
    degenerate, directed, und = 0, {}, {}
    vol = 0.0
    for t, (a, b, c) in enumerate(tris):
        if a == b or b == c or a == c:
            degenerate += 1
            continue
        A, B, C = W[a], W[b], W[c]
        ab, ac = _sub(B, A), _sub(C, A)
        cr = (ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0])
        if 0.5 * math.sqrt(_dot(cr, cr)) <= a_eps:
            degenerate += 1
        vol += _dot(A, (B[1] * C[2] - B[2] * C[1], B[2] * C[0] - B[0] * C[2], B[0] * C[1] - B[1] * C[0])) / 6.0
        for x, y in ((a, b), (b, c), (c, a)):
            directed[(x, y)] = directed.get((x, y), 0) + 1
            k = (x, y) if x < y else (y, x)
            und.setdefault(k, []).append(t)
    boundary = sum(1 for v in und.values() if len(v) == 1)
    nonmanifold = sum(1 for v in und.values() if len(v) > 2)
    flipped = sum(1 for (x, y), ts in und.items() if len(ts) == 2 and not (directed.get((x, y)) == 1 and directed.get((y, x)) == 1))
    # shells: triangles joined through shared edges
    parent = list(range(len(tris)))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    for ts in und.values():
        for t in ts[1:]:
            ra, rb = find(ts[0]), find(t)
            if ra != rb:
                parent[ra] = rb
    used = set(t for ts in und.values() for t in ts)
    shells = len(set(find(t) for t in used))
    why = []
    if not tris:
        why.append('no triangles')
    if boundary:
        why.append('%d edge%s in only one triangle (a hole: not watertight)' % (boundary, '' if boundary == 1 else 's'))
    if nonmanifold:
        why.append('%d edge%s in more than two triangles (fins or touching shells)' % (nonmanifold, '' if nonmanifold == 1 else 's'))
    if flipped:
        why.append('%d edge%s where the two triangles wind the same way (inconsistent normals)' % (flipped, '' if flipped == 1 else 's'))
    if degenerate:
        why.append('%d degenerate triangle%s (no area)' % (degenerate, '' if degenerate == 1 else 's'))
    if tris and vol <= 0:
        why.append('the volume comes out %s: the normals point inward' % ('zero' if vol == 0 else 'negative'))
    if shells > 1:
        why.append('%d separate shells in one piece' % shells)
    ok = not why
    return {'ok': ok, 'triangles': len(tris), 'vertices': len(W), 'boundary': boundary, 'nonmanifold': nonmanifold,
            'flipped': flipped, 'degenerate': degenerate, 'volume_mm3': vol, 'shells': shells, 'why': why,
            'line': 'Mesh: %s' % ('%d triangles, every edge in exactly two with opposite winding, none degenerate, normals '
                                  'outward (%.0f mm3), one shell' % (len(tris), vol) if ok else 'FAILED: ' + '; '.join(why))}


def facet_table(ods_mm=(25.4, 50.8, 76.2, 101.6, 152.4), sags=(0.01, 0.02, 0.05)):
    """Facets needed round each outside diameter for each chord error: the brief's table (n >= pi/acos(1 - s/r))."""
    return [(od, [RND.facets_for(od / 2.0, s) for s in sags]) for od in ods_mm]


def facet_check(r_mm, facets, roundness=None):
    """Facets round the largest circle (from the walk or the roundness report) against the table, and roundcheck's
    verdict (round = deviation <= 0.05 mm and chord error <= 0.02 mm at every section)."""
    need, target = RND.facets_for(r_mm, SAG_MM), RND.facets_for(r_mm, TARGET_SAG_MM)
    why = []
    if facets is not None and facets < need:
        why.append('%d facets round the %s outside; %d are needed for a %s chord error' % (facets, mm_in(2 * r_mm, 1), need, mm_in(SAG_MM, 2)))
    if roundness is not None and roundness.get('verdict') != 'round':
        why.append('roundness: %s' % (roundness.get('summary') or roundness.get('verdict')))
    ok = not why
    return {'ok': ok, 'need': need, 'target': target, 'why': why,
            'line': 'Round: %s' % (('%s facets round the %s outside (the table asks %d for 0.02 mm, %d for the 0.01 mm the '
                                    'mesher is set to)%s' % (facets if facets is not None else 'every section', mm_in(2 * r_mm, 1), need, target,
                                                             '; ' + roundness['summary'] if roundness and roundness.get('summary') else ''))
                                   if ok else 'FAILED: ' + '; '.join(why))}


def _stretches(ss, step):
    """Contiguous runs of positions (sorted), a run broken where two are more than 1.5 steps apart: [(s0, s1)]."""
    out = []
    for x in sorted(ss):
        if out and x - out[-1][1] <= 1.5 * step:
            out[-1][1] = x
        else:
            out.append([x, x])
    return [tuple(r) for r in out]


def section_check(rows, step=SECTION_PITCH_MM, tol=TOL_SECTION_MM, skipped=()):
    """rows: [(s_mm, summary)] for sections square to the centreline, s along the tube, summary from summarise() of the
    exact section (None for a section inside a declared feature stretch: not judged). Leading and trailing sections
    with nothing in them are past the piece's ends. Every other section must have the tube's loop count and each loop's
    fitted radius within tol of the median of that loop over all sections. skipped: [(s0, s1)] feature stretches, for
    the words. Returns {'ok', 'problems', 'line', 'n'}."""
    judged = [(s, sm) for s, sm in rows if sm is not None]
    while judged and not judged[0][1]['loops'] and not judged[0][1]['other']:
        judged.pop(0)
    while judged and not judged[-1][1]['loops'] and not judged[-1][1]['other']:
        judged.pop()
    sk = ('; not measured where a face leaves the wall on purpose: %s mm along' % ', '.join(
        '%.1f to %.1f' % (a, b) for a, b in skipped)) if skipped else ''
    if len(judged) < 3:
        return {'ok': False, 'n': len(judged), 'problems': ['too few sections to compare (%d)' % len(judged)],
                'line': '2 Sections along the tube: NOT CHECKED (%d sections), so the file is refused' % len(judged)}
    counts = {}
    for _s, sm in judged:
        counts[len(sm['loops'])] = counts.get(len(sm['loops']), 0) + 1
    base = max(counts, key=lambda c: (counts[c], c))
    probs = []
    odd = [s for s, sm in judged if len(sm['loops']) != base or sm['other']]
    for a, b in _stretches(odd, step):
        probs.append('from %.1f to %.1f mm (%.2f to %.2f in) along the tube the section is not the tube\'s %d loop%s: '
                     'missing material, a hole or a loose piece' % (a, b, a / 25.4, b / 25.4, base, '' if base == 1 else 's'))
    good = [(s, sm) for s, sm in judged if len(sm['loops']) == base and not sm['other']]
    meds = []
    for k in range(base):
        rs = sorted(sm['loops'][k]['r'] for _s, sm in good)
        med = rs[len(rs) // 2] if rs else None
        meds.append(med)
        if med is None:
            continue
        role = 'outside' if k == 0 else ('bore' if k == 1 else 'loop %d' % (k + 1))
        off = [(s, sm['loops'][k]['r'] - med) for s, sm in good if abs(sm['loops'][k]['r'] - med) > tol]
        for a, b in _stretches([s for s, _d in off], step):
            worst = max((q for q in off if a <= q[0] <= b), key=lambda q: abs(q[1]))
            probs.append('the %s radius is %s %s the median %s from %.1f to %.1f mm (%.2f to %.2f in) along the tube, worst '
                         'at %.1f mm (limit %s): a groove, dip or step in the wall' % (
                             role, mm_in(abs(worst[1]), 3), 'over' if worst[1] > 0 else 'under', mm_in(med, 3), a, b,
                             a / 25.4, b / 25.4, worst[0], mm_in(tol, 2)))
    ok = not probs
    what = ' and '.join('%s %s' % ('outside radius' if k == 0 else ('bore' if k == 1 else 'loop %d' % (k + 1)), mm_in(m, 3))
                        for k, m in enumerate(meds) if m is not None)
    line = ('2 Sections along the tube: %d exact sections every %s, %s, each within %s of the median%s' % (
        len(judged), mm_in(step, 1), what, mm_in(tol, 2), sk) if ok else
        '2 Sections along the tube: FAILED: ' + '; '.join(probs) + sk)
    return {'ok': ok, 'problems': probs, 'line': line, 'n': len(judged)}


def neighbour_check(found, intended=False):
    """found: [{'name', 'end', 'gap_mm'}]: other solids on the same axis with the same outside radius whose end lies
    within NEIGHBOUR_GAP_MM of an end of the piece (gap_mm < 0: they overlap without being joined). intended: the caller
    says the piece is meant to end there (export option meant_to_end)."""
    if not found:
        return {'ok': True, 'problems': [], 'line': '2 Unjoined neighbours: no other body on this tube\'s axis within %s of '
                                                  'its ends' % mm_in(NEIGHBOUR_GAP_MM, 1)}
    words = ['%s lies on the same axis with the same outside diameter, %s %s %s: these look like two parts of one tube that '
             'were not joined (a Join of parts that do not touch leaves them separate without a word). Close the gap and '
             'join them, then export the joined tube' % (
                 f['name'], mm_in(abs(f['gap_mm']), 2), 'past' if f['gap_mm'] >= 0 else 'into', f['end'])
             for f in found]
    if intended:
        return {'ok': True, 'problems': [], 'line': '2 Unjoined neighbours: %s; you said this piece is meant to end there, so '
                                                  'it is not refused' % '; '.join(words)}
    return {'ok': False, 'problems': words, 'line': '2 Unjoined neighbours: FAILED: ' + '; '.join(words) +
            ' (if the piece is meant to end there, export it with "meant to end here" set)'}


def fit_check(items):
    """items [(ok, text)] from the caller (printsplit.check_joint, the clash check between pieces)."""
    bad = [t for k, t in items if not k]
    return {'ok': not bad, 'line': '3 Joint fit and keying: %s' % ('; '.join(t for _k, t in items) if not bad else 'FAILED: ' + '; '.join(bad)) if items
            else '3 Joint fit and keying: no joint between pieces in this file', 'why': bad}


def release(name, solid=None, walks=(), slivers=None, mesh=None, facets=None, fit=None, pictures=None, sections=None,
            neighbours=None):
    """Put it together: (ok, lines). Every part given must pass. A check not given (None) is reported as NOT CHECKED
    and refuses the file, except pictures (4), which are reported and never refuse, and the two round-three checks
    (sections, neighbours), which a direct caller may leave out (cadtools always gives both)."""
    lines, ok = [], True

    def add(res, label):
        nonlocal ok
        if res is None:
            lines.append('%s: NOT CHECKED, so the file is refused' % label)
            ok = False
        else:
            lines.append(res['line'])
            ok = ok and res['ok']
    add(solid, '1 One closed shell')
    if walks is None:
        lines.append('2 Seams: NOT CHECKED, so the file is refused')
        ok = False
    else:
        walks = list(walks)
        bad = [p for w in walks for p in w['problems']]
        n_ex = sum(1 for w in walks if w.get('source') != 'mesh')
        n_me = sum(1 for w in walks if w.get('source') == 'mesh')
        if not walks:
            lines.append('2 Seams: no fused joint or seam edge in this piece, nothing to walk')
        elif not bad:
            fac = sorted(set(f for w in walks if w.get('source') == 'mesh' for f in (w.get('facets') or [])))
            names = []
            for w in walks:
                lab = w.get('label')
                if lab and lab not in [n[0] for n in names]:
                    srcs = sorted(set(x.get('source') for x in walks if x.get('label') == lab))
                    names.append((lab, srcs, w.get('declared_words') or []))
            walked = '; walked: ' + ', '.join('%s (%s%s)' % (lab, ' and '.join('exact B-rep' if x != 'mesh' else 'mesh' for x in srcs),
                                                           ('; ' + ', '.join(dw)) if dw else '') for lab, srcs, dw in names) if names else ''
            lines.append('2 Seams: %d joint walk%s on the exact B-rep and %d on the mesh, sliced every %s for %s either side: '
                         'no gap, groove, step or missing contour%s%s' % (
                             n_ex, '' if n_ex == 1 else 's', n_me, mm_in(STEP_MM, 1), mm_in(REACH_MM, 1),
                             ('; mesh facets round the outside at the seams: %s%s' % (', '.join(str(f) for f in fac),
                              ' (they differ from side to side: the new wall is not tessellated like its neighbour)' if len(fac) > 1 else ''))
                             if fac else '', walked))
        else:
            lines.append('2 Seams: FAILED: ' + ' | '.join(bad))
            ok = False
    if slivers is not None:
        add(slivers and {'ok': slivers['ok'], 'line': '2 Slivers near joints: %s' % (
            'none (faces under %.0f mm2, edges under %s, within %s of a joint)' % (SLIVER_MM2, mm_in(SHORT_MM, 1), mm_in(NEAR_MM, 0))
            if slivers['ok'] else 'FAILED: ' + '; '.join(slivers['problems']))}, '2 Slivers near joints')
    else:
        add(None, '2 Slivers near joints')
    if sections is not None:
        add(sections, '2 Sections along the tube')
    if neighbours is not None:
        add(neighbours, '2 Unjoined neighbours')
    add(fit, '3 Joint fit and keying')
    add(mesh, 'Mesh')
    add(facets, 'Round')
    if pictures is None:
        lines.append('4 Seam pictures: not made (not available here); look at every seam close up before printing')
    else:
        lines.append('4 Seam pictures: %s' % pictures)
    head = 'RELEASE CHECK %s: %s' % (name, 'PASSED, file written' if ok else 'REFUSED, no file written')
    return ok, [head] + ['  ' + l for l in lines]


# ------------------------------------------------------------------------------------------------------------ 3MF

def write_3mf(path, name, V, T, meta=None):
    """A 3MF file (3MF Core Specification: a zip holding [Content_Types].xml, _rels/.rels and 3D/3dmodel.model),
    unit millimetre, one object built once, with Title and Application metadata and any extra meta {name: text}.
    Unlike STL it carries its unit, so it cannot be read 10x or 25.4x off."""
    import zipfile
    from xml.sax.saxutils import escape, quoteattr
    md = dict({'Title': name, 'Application': 'Exhaust Tuner Fusion add-in'}, **(meta or {}))
    verts = ''.join('<vertex x="%.5f" y="%.5f" z="%.5f"/>' % (p[0], p[1], p[2]) for p in V)
    tris = ''.join('<triangle v1="%d" v2="%d" v3="%d"/>' % (a, b, c) for a, b, c in T)
    model = ('<?xml version="1.0" encoding="UTF-8"?>\n'
             '<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">'
             + ''.join('<metadata name=%s>%s</metadata>' % (quoteattr(k), escape(str(v))) for k, v in md.items())
             + '<resources><object id="1" type="model" name=%s><mesh><vertices>%s</vertices><triangles>%s</triangles>'
               '</mesh></object></resources><build><item objectid="1"/></build></model>' % (quoteattr(name), verts, tris))
    ctypes = ('<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
              '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
              '<Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>')
    rels = ('<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Target="/3D/3dmodel.model" Id="rel0" '
            'Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>')
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml', ctypes)
        z.writestr('_rels/.rels', rels)
        z.writestr('3D/3dmodel.model', model)
