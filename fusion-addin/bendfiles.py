"""Bend data a bender or a bend shop can take (docs/ADDIN_RELIABILITY_2026-11-23.md item 4): the LRA table with its
conventions printed in its header, a YBC file and an XYZ (intersection point) file, each in millimetres and in inches.

Conventions (the header of every table and file says them):
  L / Y  straight length before the bend, tangent point to tangent point (row 1: from the tube's start; the last row:
         the straight after the last bend)
  R / B  rotation of this bend's plane from the previous bend's plane, degrees, measured on the part, right-hand rule
         about the feed direction: +R is counter-clockwise viewed from the bender front, looking back along the tube as
         it feeds toward you. Blank on the first bend (its plane is the reference). CNC benders do not share a sign:
         right-hand is the American norm, many European and Asian machines are left-hand, and mixing them mirrors the
         part (Cone, Advanced Tubular, 2026, in docs/RESEARCH_FABRICATION_2026-11-23.md). For a left-hand machine
         change the sign of every R.
  A / C  bend angle, degrees, as designed (no springback allowance)
  CLR    centreline radius of that bend
  XYZ    the intersection points: where the straights, extended, meet; the first and last are the tube's ends; each
         inner point has the bend radius used there
Total centreline length = sum L + sum CLR x A (radians); developed (cut) length before springback and elongation
allowances. The conversion (derived, standard geometry; docs/RESEARCH_FUSION_ADDIN_2026-11-23.md 2.1):
  d_i = (P_{i+1} - P_i) / |P_{i+1} - P_i|; A_i = acos(d_{i-1} . d_i); T_i = R tan(A_i / 2) (tangent length);
  L_i = |P_i - P_{i-1}| - T_{i-1} - T_i; n_i = d_{i-1} x d_i / |..|; R_i = signed angle from n_{i-1} to n_i about d_{i-1}.
lra_schedule (router.py) works the rows out from the routed lines and arcs; xyz_points gives the intersection points
of the same route, and lra_from_xyz turns points back into rows, which the tests use to check one against the other
and against the brief's worked examples (R = 3 in: a 90 deg bend takes 3.00 in, 76.2 mm, of each leg and 4.71 in,
119.7 mm, of arc; a 45 deg bend 1.24 in, 31.6 mm, and 2.36 in, 59.8 mm). Plain Python, no Fusion."""
import math

try:
    from . import router as RT
except ImportError:
    import router as RT

IN_MM = 25.4

SIGN = ('+R = counter-clockwise viewed from the bender front, looking back along the tube as it feeds toward you '
        '(right-hand rule about the feed direction). For a left-hand machine (many European and Asian benders) change '
        'the sign of every R. R is the turn of this bend\'s plane from the previous one, measured on the part; run one '
        'part on scrap before a batch.')
COLUMNS = [('L (Y)', 'straight before the bend, tangent point to tangent point; row 1 from the tube start, the last row '
                     'the straight after the last bend'),
           ('R (B)', 'rotation of this bend\'s plane from the previous bend\'s plane, degrees; blank on bend 1 (its '
                     'plane is the reference)'),
           ('A (C)', 'bend angle, degrees, as designed (no springback allowance)'),
           ('CLR', 'centreline radius of the bend')]


def header_lines(name=None, total_mm=None, unit=None):
    """The header every table and file carries: what it is, the sign convention, each column."""
    out = []
    if name:
        out.append('Bend data for %s (Exhaust Tuner)%s' % (name, ', %s' % unit if unit else ''))
    out.append('Rotation sign: ' + SIGN)
    for k, v in COLUMNS:
        out.append('%s: %s' % (k, v))
    if total_mm is not None:
        out.append('Total centreline length %.1f mm (%.3f in) = sum of L + sum of CLR x A (radians), before springback '
                   'and elongation allowances' % (total_mm, total_mm / IN_MM))
    return out


def _v(a, b):
    return (b[0] - a[0], b[1] - a[1], b[2] - a[2])


def _len(a):
    return math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])


def _unit(a):
    L = _len(a)
    return (a[0] / L, a[1] / L, a[2] / L) if L > 0 else (0.0, 0.0, 0.0)


def _dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def xyz_points(elems, tol_deg=0.5):
    """Intersection points of a route of lines and arcs (router elements; any one length unit): [(point, radius or
    None)], the tube's two ends first and last. An arc under tol_deg counts as straight, as in lra_schedule."""
    pts = [(tuple(elems[0][1]), None)]
    for e in elems:
        if e[0] == 'line' or math.degrees(e[4]) < tol_deg:
            continue
        R = e[5] / e[4]
        t = RT.elem_tangent(e, 0.0)
        T = R * math.tan(e[4] / 2.0)
        pts.append((tuple(e[1][k] + t[k] * T for k in range(3)), R))
    pts.append((tuple(elems[-1][2]), None))
    return pts


def lra_from_xyz(points):
    """Rows {L, R, A, CLR} from [(point, radius)] (as xyz_points gives), by the brief's conversion; the last row is the
    final straight, as lra_schedule's."""
    P = [p for p, _r in points]
    rad = [r for _p, r in points]
    d = [_unit(_v(P[i], P[i + 1])) for i in range(len(P) - 1)]
    A = [None] + [math.acos(max(-1.0, min(1.0, _dot(d[i - 1], d[i])))) for i in range(1, len(d))]
    T = [0.0] + [(rad[i] or 0.0) * math.tan(A[i] / 2.0) for i in range(1, len(P) - 1)] + [0.0]
    rows, prev_n = [], None
    for i in range(1, len(P) - 1):
        L = _len(_v(P[i - 1], P[i])) - T[i - 1] - T[i]
        n = _unit(_cross(d[i - 1], d[i]))
        r = None
        if prev_n is not None:
            r = math.degrees(math.atan2(_dot(_cross(prev_n, n), d[i - 1]), _dot(prev_n, n)))
        rows.append({'L': L, 'R': r, 'A': math.degrees(A[i]), 'CLR': rad[i]})
        prev_n = n
    rows.append({'L': _len(_v(P[-2], P[-1])) - T[-2], 'R': None, 'A': None, 'CLR': None})
    return rows


def total_length(rows):
    return sum(r['L'] for r in rows) + sum(r['CLR'] * math.radians(r['A']) for r in rows if r['A'] is not None and r['CLR'])


def _f(v, dp):
    return '' if v is None else '%.*f' % (dp, v)


def lra_table(name, rows_cm):
    """The LRA table for people (both units): rows from router.lra_schedule (cm)."""
    rows = [{k: (r[k] * 10.0 if k in ('L', 'CLR') and r[k] is not None else r[k]) for k in r} for r in rows_cm]
    tot = total_length(rows)
    out = ['# ' + l for l in header_lines(name, tot, 'millimetres with inches in brackets')]
    out.append('%-4s %-22s %-9s %-9s %-22s' % ('#', 'L (Y) mm [in]', 'R (B) deg', 'A (C) deg', 'CLR mm [in]'))
    for i, r in enumerate(rows, 1):
        out.append('%-4d %-22s %-9s %-9s %-22s' % (
            i, '%.1f [%.3f]' % (r['L'], r['L'] / IN_MM), _f(r['R'], 1), _f(r['A'], 1),
            '%.1f [%.3f]' % (r['CLR'], r['CLR'] / IN_MM) if r['CLR'] else ''))
    return '\n'.join(out) + '\n'


def ybc_text(name, rows_cm, unit='mm'):
    """A YBC file in one unit: '#' header lines, then one row per bend 'Y B C CLR' and a last row with the final
    straight; numbers only, tab separated."""
    s = 10.0 if unit == 'mm' else 10.0 / IN_MM
    rows = [{k: (r[k] * s if k in ('L', 'CLR') and r[k] is not None else r[k]) for k in r} for r in rows_cm]
    tot = total_length(rows)
    dp = 2 if unit == 'mm' else 4
    out = ['# ' + l for l in header_lines(name, tot * (1.0 if unit == 'mm' else IN_MM), 'YBC, lengths in ' + ('millimetres' if unit == 'mm' else 'inches'))]
    out.append('# In this file B of bend 1 is written 0 (a bender needs a number there).')
    out.append('# Y\tB\tC\tCLR')
    for r in rows:
        out.append('\t'.join([_f(r['L'], dp), _f(r['R'] if r['R'] is not None else (0.0 if r['A'] is not None else None), 2),
                              _f(r['A'], 2), _f(r['CLR'], dp)]).rstrip('\t'))
    return '\n'.join(out) + '\n'


def xyz_text(name, elems_cm, unit='mm'):
    """An XYZ file in one unit: '#' header lines, then 'X Y Z R' per intersection point (no R on the two ends)."""
    s = 10.0 if unit == 'mm' else 10.0 / IN_MM
    pts = xyz_points(elems_cm)
    rows = lra_from_xyz(pts)
    tot = total_length(rows) * 10.0
    dp = 3 if unit == 'mm' else 4
    out = ['# ' + l for l in header_lines(name, tot, 'XYZ intersection points, ' + ('millimetres' if unit == 'mm' else 'inches'))[:1]]
    out.append('# Each line: X Y Z of a point where the straights meet, then the bend radius used there (none at the '
               'two ends). Total centreline length %.1f mm (%.3f in).' % (tot, tot / IN_MM))
    out.append('# Rotation sign for any LRA made from these points: ' + SIGN)
    out.append('# X\tY\tZ\tR')
    for p, r in pts:
        out.append('\t'.join(['%.*f' % (dp, v * s) for v in p] + ([_f(r * s, dp)] if r else [])))
    return '\n'.join(out) + '\n'


def files_for(name, elems_cm):
    """The page's save-file entries for one tube: the LRA table (both units), YBC and XYZ in mm and in inches."""
    rows = RT.lra_schedule(elems_cm)
    safe = ''.join(ch if ch.isalnum() or ch in ' -_()' else '_' for ch in name).strip() or 'tube'
    return [{'name': safe + ' LRA.txt', 'text': lra_table(name, rows), 'what': 'bend table (LRA), mm and inches, with its sign convention'},
            {'name': safe + ' YBC mm.txt', 'text': ybc_text(name, rows, 'mm'), 'what': 'YBC bend file, millimetres'},
            {'name': safe + ' YBC in.txt', 'text': ybc_text(name, rows, 'in'), 'what': 'YBC bend file, inches'},
            {'name': safe + ' XYZ mm.txt', 'text': xyz_text(name, elems_cm, 'mm'), 'what': 'XYZ intersection points, millimetres'},
            {'name': safe + ' XYZ in.txt', 'text': xyz_text(name, elems_cm, 'in'), 'what': 'XYZ intersection points, inches'}]
