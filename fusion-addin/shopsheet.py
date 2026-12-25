"""The shop sheet for a mandrel tube: one HTML page to print (letter, landscape) or read on a phone, inches and mm throughout.
A picture of the tube with its pieces numbered, the welds with their clocking marks, every piece drawn with its cut lines, and
what to buy. Plain Python (tests/test_shopsheet.py); the numbers come from mandreltube.pieces and bendstock.buy, in cm."""
import html, math

IN = 2.54
INK, SOFT, CUT = '#1b1f24', '#7b838c', '#c62d1f'
FILL = ('#dfe5ea', '#c3ced8')


def u(cm, d=3):
    return '%.*f in (%.1f mm)' % (d, cm / IN, cm * 10)


def weld_rows(pcs, od):
    """[{'a', 'b', 'turn', 'way', 'round'}]: the weld between each piece and the next. turn: degrees the line on the back of the
    next bend sits round from the line carried up from the last one, looking the way the tube runs; round: the same along the
    outside of the tube (cm). None where there is no bend before or after to line up with."""
    out, seen = [], False
    for p, q in zip(pcs, pcs[1:]):
        seen = seen or p['kind'] == 'Bend'
        t = q.get('turn') if q['kind'] == 'Bend' and seen else None
        if t is not None:
            t = (t + 180.0) % 360.0 - 180.0
        out.append({'a': p['no'], 'b': q['no'], 'turn': t, 'way': None if t is None or abs(t) < 0.05 else 'either way' if abs(t) > 179.95 else 'clockwise' if t > 0 else 'counterclockwise',
                    'round': None if t is None else abs(t) / 360.0 * math.pi * od})
    return out


def _path(pts):
    return 'M' + ' L'.join('%.2f %.2f' % p for p in pts)


def _text(x, y, s, size=11, fill=INK, anchor='middle', extra=''):
    return '<text x="%.1f" y="%.1f" font-size="%s" fill="%s" text-anchor="%s"%s>%s</text>' % (x, y, size, fill, anchor, extra, html.escape(s))


def bend_shape(q, od, ghost=0.0):
    """A bend flat on the paper, cm, y up: it comes in along +x and curves toward +y. {'back', 'belly', 'mid': outlines, 'ghost':
    outline of the waste, 'faces': the two end faces, 'tangents': where the curve starts and stops}. ghost: degrees of the bend
    it is cut from that are thrown away or go to another piece, drawn past the end that has no leg"""
    R, A, r = q['clr'], math.radians(q['angle']), od / 2.0
    def at(s, off):
        """the point s along the middle line from the start of the curve, off to the belly side (+) or the back (-)"""
        if s < 0:
            return (s, off)
        a = min(s / R, A)
        x, y = R * math.sin(a), R - R * math.cos(a)
        k = s - R * A if s > R * A else 0.0
        return (x + k * math.cos(a) - off * math.sin(a), y + k * math.sin(a) + off * math.cos(a))
    n = max(6, int(math.degrees(A) / 3))
    run = lambda off: [at(-q['in'], off)] + [at(R * A * i / n, off) for i in range(n + 1)] + ([at(R * A + q['out'], off)] if q['out'] else [])
    g = []
    if ghost > 0.5:
        G, m = math.radians(ghost), max(4, int(ghost / 3))
        first = q['in'] < 1e-6 and q['out'] > 1e-6          # the end with no leg is the one that was cut
        def arc(off):
            for i in range(m + 1):
                a = -G * i / m if first else A + G * i / m
                yield (R * math.sin(a) - off * math.sin(a), R - R * math.cos(a) + off * math.cos(a))
        g = list(arc(-r)) + list(arc(r))[::-1]
    end = R * A + q['out']
    return {'back': run(-r), 'belly': run(r), 'mid': run(0.0), 'ghost': g, 'faces': [(at(-q['in'], -r), at(-q['in'], r)), (at(end, -r), at(end, r))],
            'tangents': [(at(0, -r), at(0, r)), (at(R * A, -r), at(R * A, r))], 'centre': (0.0, R)}


def _card(name, q, od, waste, W=470, H=330):
    """one piece as an SVG card"""
    top, svg = 46, []
    t = '%s-%02d  %s' % (name, q['no'], q['kind'])
    if q['kind'] == 'Straight':
        L, box = q['len'], (W - 90.0, 90.0)
        k = min(box[0] / L, box[1] / od)
        w, h = max(L * k, 30.0), od * k
        x, y = (W - w) / 2, 130 - h / 2
        svg += ['<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="%s" stroke="%s" stroke-width="1.6"/>' % (x, y, w, h, FILL[0], INK),
                '<path d="M%.1f %.1f H%.1f" stroke="%s" stroke-dasharray="14 4 3 4"/>' % (x - 12, y + h / 2, x + w + 12, SOFT),
                '<path d="M%.1f %.1f v%.1f M%.1f %.1f v%.1f M%.1f %.1f H%.1f" stroke="%s" marker-start="none"/>' % (x, y + h + 4, 30, x + w, y + h + 4, 30, x, y + h + 26, x + w, INK),
                _text(W / 2, y + h + 46, u(L), 15, INK, 'middle', ' font-weight="700"'), _text(W / 2, y + h + 64, 'square both ends', 11, SOFT)]
        note = ['Cut %s long.' % u(L)]
    else:
        s = bend_shape(q, od, waste)
        pts = s['back'] + s['belly'] + s['ghost']
        x0, x1, y0, y1 = min(p[0] for p in pts), max(p[0] for p in pts), min(p[1] for p in pts), max(p[1] for p in pts)
        k = min((W - 150.0) / (x1 - x0), (H - top - 96.0) / (y1 - y0))
        ox, oy = (W - k * (x1 - x0)) / 2 - k * x0, top + 6 + k * y1
        P = lambda p: (ox + k * p[0], oy - k * p[1])
        poly = lambda a: _path([P(p) for p in a])
        if s['ghost']:
            svg.append('<path d="%s Z" fill="none" stroke="%s" stroke-dasharray="4 4"/>' % (poly(s['ghost']), SOFT))
        svg.append('<path d="%s Z" fill="%s" stroke="%s" stroke-width="1.6" stroke-linejoin="round"/>' % (poly(s['back'] + s['belly'][::-1]), FILL[0], INK))
        svg.append('<path d="%s" fill="none" stroke="%s" stroke-dasharray="14 4 3 4"/>' % (poly(s['mid']), SOFT))
        svg.append('<path d="%s" fill="none" stroke="%s" stroke-width="3.4"/>' % (poly(s['back']), INK))
        for i, (a, b) in enumerate(s['tangents']):
            svg.append('<path d="%s" stroke="%s" stroke-dasharray="3 3"/>' % (poly([a, b]), SOFT))
        cut_end = None if not waste else 0 if (q['in'] < 1e-6 and q['out'] > 1e-6) else 1
        if cut_end is not None:
            a, b = s['faces'][cut_end]
            e = lambda p, o: (p[0] + 0.35 * (p[0] - o[0]), p[1] + 0.35 * (p[1] - o[1]))
            svg.append('<path d="%s" stroke="%s" stroke-width="2.6"/>' % (poly([e(a, b), e(b, a)]), CUT))
        mid = s['mid'][len(s['mid']) // 2]
        svg.append(_text(P(mid)[0], P(mid)[1] + 5, '%.1f\u00b0' % q['angle'], 16, INK, 'middle', ' font-weight="700" stroke="%s" stroke-width="5" paint-order="stroke"' % FILL[0]))
        for side, i in (('in', 0), ('out', 1)):
            a, b = s['faces'][i]
            c = P(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))
            o = P(((s['tangents'][i][0][0] + s['tangents'][i][1][0]) / 2, (s['tangents'][i][0][1] + s['tangents'][i][1][1]) / 2)) if q[side] else c
            d = math.hypot(c[0] - o[0], c[1] - o[1])
            if i == 0:
                svg.append(_text(c[0] - 6, c[1] + 4, 'IN', 11, SOFT, 'end'))
            elif d > 1:
                svg.append(_text(c[0] + 14 * (c[0] - o[0]) / d, c[1] + 14 * (c[1] - o[1]) / d + 4, 'OUT', 11, SOFT))
        note = ['Leg in %s, leg out %s, %s centerline radius.' % (u(q['in']) if q['in'] else 'none', u(q['out']) if q['out'] else 'none', u(q['clr']))]
        if cut_end is not None:
            f = math.radians(q['angle'])
            note.append('Saw at the red line, square to the curve: %s along the back and %s along the belly from where the curve starts at the leg.' % (
                u((q['clr'] + od / 2) * f), u((q['clr'] - od / 2) * f)))
        if q.get('from'):
            note.append('From ' + q['from'] + '.')
    return ('<figure><svg viewBox="0 0 %d %d" role="img" aria-label="%s">%s%s</svg><figcaption>%s</figcaption></figure>' % (
        W, H - 40, html.escape(t), _text(14, 24, t, 16, INK, 'start', ' font-weight="700"'), ''.join(svg), ' '.join(html.escape(n) for n in note)))


def _view(name, pcs, line, od, W=640, H=400):
    """the tube seen from above and to one side, its pieces numbered. line: [(s, point)] along the middle (cm, z up)"""
    ca, sa = math.cos(math.radians(35)), math.sin(math.radians(35))
    ce, se = math.cos(math.radians(30)), math.sin(math.radians(30))
    flat = lambda p: (p[0] * ca - p[1] * sa, p[2] * ce + (p[0] * sa + p[1] * ca) * se)
    deep = lambda p: (p[0] * sa + p[1] * ca) * ce - p[2] * se
    pts = [flat(p) for _s, p in line]
    x0, x1, y0, y1 = min(p[0] for p in pts), max(p[0] for p in pts), min(p[1] for p in pts), max(p[1] for p in pts)
    k = min((W - 110.0) / max(x1 - x0 + od, 1e-6), (H - 100.0) / max(y1 - y0 + od, 1e-6))
    ox, oy = W / 2 - k * (x0 + x1) / 2, H / 2 + k * (y0 + y1) / 2
    P = lambda p: (ox + k * flat(p)[0], oy - k * flat(p)[1])
    parts, s = [], 0.0
    for i, q in enumerate(pcs):
        run = [p for v, p in line if s - 1e-6 <= v <= s + q['len'] + 1e-6]
        parts.append((sum(deep(p) for p in run) / len(run), i, run, q))
        s += q['len']
    svg, tags = [], []
    for _d, i, run, q in sorted(parts, key=lambda t: -t[0]):
        a = _path([P(p) for p in run])
        svg.append('<path d="%s" fill="none" stroke="%s" stroke-width="%.1f"/><path d="%s" fill="none" stroke="%s" stroke-width="%.1f"/>' % (
            a, INK, k * od + 2.4, a, FILL[i % 2], k * od - 0.6))
        c = P(run[len(run) // 2])
        tags.append('<circle cx="%.1f" cy="%.1f" r="12" fill="#fff" stroke="%s" stroke-width="1.5"/>' % (c[0], c[1], INK) + _text(c[0], c[1] + 4.5, str(q['no']), 13, INK, 'middle', ' font-weight="700"'))
    a = P(line[0][1])
    tags.append(_text(a[0], a[1] - k * od / 2 - 10, 'START', 11, CUT, 'middle', ' font-weight="700"'))
    return '<svg class="view" viewBox="0 0 %d %d" role="img" aria-label="%s with its pieces numbered">%s%s</svg>' % (W, H, html.escape(name), ''.join(svg), ''.join(tags))


CSS = '''@page{size:letter landscape;margin:.45in}*{box-sizing:border-box}body{font:14px/1.45 system-ui,"Segoe UI",Arial,sans-serif;color:#1b1f24;background:#fff;margin:0 auto;max-width:1080px;padding:16px}
h1{font-size:22px;margin:0}h2{font-size:16px;margin:22px 0 6px}header{display:flex;flex-wrap:wrap;gap:4px 24px;align-items:baseline;border-bottom:2px solid;padding-bottom:6px}
.two{display:grid;grid-template-columns:1.2fr 1fr;gap:18px;align-items:start}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{border-bottom:1px solid #c9ced4;padding:5px 8px 5px 0;text-align:left;vertical-align:top}
.no{white-space:nowrap}svg{width:100%;height:auto;display:block;font-family:inherit}.pieces{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}figure{margin:0;border:1px solid #9aa2ab;padding:4px 8px 8px;break-inside:avoid}figcaption{font-size:13px}
pre{font:13px/1.5 ui-monospace,Consolas,monospace;white-space:pre-wrap;margin:0}.warn{border-left:4px solid #c62d1f;padding-left:10px}section{break-inside:avoid}.scroll{overflow-x:auto}
@media(max-width:700px){.two{grid-template-columns:1fr}}@media print{body{padding:0;max-width:none}.pieces{grid-template-columns:repeat(3,1fr)}.tube+.tube{break-before:page}.sheet2{break-before:page}}'''


def make(tubes, buying, title='Mandrel tube shop sheet', date=''):
    """tubes: [{'name', 'od', 'wall', 'pcs', 'line', 'warn', 'waste': {no: degrees of its bend not in it}}]; buying: the shopping
    list's lines, first the tube. Returns the page."""
    out = []
    for t in tubes:
        rows = []
        for w in weld_rows(t['pcs'], t['od']):
            mark = 'no mark needed' if w['turn'] is None else 'lines meet' if not w['way'] else '%.1f\u00b0 %s = %s round the outside' % (abs(w['turn']), w['way'], u(w['round']))
            rows.append('<tr><td class="no">%d to %d</td><td>%s</td></tr>' % (w['a'], w['b'], html.escape(mark)))
        out.append('<div class="tube"><header><h1>%s</h1><span>%s OD, %s wall</span><span>%d pieces, %s along the middle</span></header><div class="two">%s<div><h2>Welds and clocking</h2>'
                   '<p>Draw a line along the back (the outside of the curve) of every bend, and carry it straight along the tube after it. At each weld into a bend, turn the new piece until its line sits this far '
                   'from the one carried up to it, looking the way the tube runs from START.</p><div class="scroll"><table><thead><tr><th>Weld</th><th>Next line sits</th></tr></thead><tbody>%s</tbody></table></div>%s</div></div>'
                   '<div class="sheet2"><h2>Pieces</h2><p>The heavy edge is the back of the bend. Drawings are not to one scale: work to the numbers.</p><div class="pieces">%s</div></div></div>' % (
                       html.escape(t['name']), u(t['od']), '%.3f in (%.2f mm)' % (t['wall'] / IN, t['wall'] * 10), len(t['pcs']), u(sum(q['len'] for q in t['pcs'])),
                       _view(t['name'], t['pcs'], t['line'], t['od']), ''.join(rows),
                       ''.join('<p class="warn">%s</p>' % html.escape(w) for w in t.get('warn') or []), ''.join(_card(t['name'], q, t['od'], t.get('waste', {}).get(q['no'], 0.0)) for q in t['pcs'])))
    out.append('<section><h2>To buy</h2><pre>%s</pre><p>Sizes are from the makers\u2019 pages and change: check the part number before ordering. Every length is along the middle of the tube, before any gap for weld shrink.</p></section>' % html.escape('\n'.join(buying)))
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>%s</title><style>%s</style></head><body>%s%s</body></html>' % (
        html.escape(title), CSS, ''.join(out), '<p>%s</p>' % html.escape(date) if date else '')
