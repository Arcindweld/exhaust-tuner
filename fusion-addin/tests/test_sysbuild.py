"""The Builder to Fusion hand-over without Fusion: sysbuild.py's parameters, sections and checks, and that a chain of rigid
joints turned by the clocks, worked out here from the parameters alone, puts every end where the page has it. The model
itself is tested inside Fusion (bridge_live_sysbuild.py, bridge_live_start.py).   python3 fusion-addin/tests/test_sysbuild.py"""
import copy, json, math, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import sysbuild as SB
fails, D = 0, math.pi / 180


def ok(c, m):
    global fails
    print(('PASS ' if c else 'FAIL ') + m)
    fails += not c


def load(n):
    return json.load(open(os.path.join(HERE, 'fixtures', 'system_%s.json' % n), encoding='utf-8'))


def mul(A, B):
    return [[sum(A[i][k] * B[k][j] for k in range(3)) for j in range(3)] for i in range(3)]


def app(A, v):
    return [sum(A[i][k] * v[k] for k in range(3)) for i in range(3)]


rx = lambda a: [[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]
rz = lambda a: [[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]


def chain(doc):
    """every end, from the parameters: part axes are columns x, y, z; z along the pipe, y the way it bends"""
    V = {n: v for n, _k, v, _c in SB.params(doc)}
    st = {}
    for pre, key in [('Start', 'start')] + [(q['pre'], q['key']) for q in SB.sides(doc)]:
        if True:
            y, q = V[pre + '_Yaw'] * D, V[pre + '_Pitch'] * D
            z = [math.cos(q) * math.cos(y), math.cos(q) * math.sin(y), math.sin(q)]
            u = [-math.sin(q) * math.cos(y), -math.sin(q) * math.sin(y), math.cos(q)]
            x = SB._cross(u, z)
            st[(key, 0)] = ([V[pre + '_X'], V[pre + '_Y'], V[pre + '_Z']], [[x[i], u[i], z[i]] for i in range(3)], 0.0)
    worst = 0.0
    for p in doc['parts']:
        n, t = p['n'], p['type']
        o, M, clock = st[(p['on'], p['k'])]
        g = lambda k: V[n + '_' + k]
        if 'roll' in p:
            M, clock = mul(M, rz((g('Clock') - clock) * D)), g('Clock')
        if t in ('bend', 'pie', 'turndown'):
            a, R = g('Angle') * D, g('CLR')
            outs = [([0, R - R * math.cos(a), R * math.sin(a)], a)]
        elif t in ('split', 'merge'):
            a, L = g('SideAngle') * D, g('Length')
            stub, leg = L * 0.2, L * 0.8 / math.cos(a)
            outs = [([0, k * leg * math.sin(a), stub + leg * math.cos(a)], k * a) for k in (1, -1)] if t == 'split' else [([0, -stub * math.sin(a), leg + stub * math.cos(a)], -a)]
        else:
            L = g('BrickLength') + 2 * V.get(n + '_Cone', 0) if t == 'cat' else g('Length')
            outs = [([0, 0, L], 0.0)]
        for k, (v, a) in enumerate(outs):
            e = app(M, v)
            e = [o[i] + e[i] for i in range(3)]
            worst = max(worst, math.dist(e, p['ends'][k]['o']))
            st[(n, k)] = (e, mul(M, rx(-a)), clock)
    return worst


for n in ('all_parts', 'all_parts_changed', 'all_parts_swung', 'all_parts_far', 'merge', 'merge_changed', 'flanges', 'header421', 'header421_changed'):
    d = load(n)
    w = chain(d)
    ok(SB.check(d) is None and w < 0.001, '%s: the joints put all %d parts where the page has them (%.6f mm)' % (n, len(d['parts']), w))
    P = SB.params(d)
    ok(len({q[0] for q in P}) == len(P) and all(re.match(r'^[A-Za-z][A-Za-z0-9]*_[A-Za-z0-9]+$', q[0]) for q in P), '%s: %d parameters, each its own name Fusion takes' % (n, len(P)))

# every expression in a section is made of parameters that exist, and says the number it stands for
d = load('all_parts')
V = {n: v for n, _k, v, _c in SB.params(d)}


def value(e):
    e = re.sub(r'([0-9.]+) mm', r'\1', e)
    return eval(re.sub(r'[A-Z][A-Za-z0-9]*_[A-Za-z0-9]+', lambda m: repr(V[m.group(0)]), e), {'__builtins__': {}})


seen, off = 0, 0.0
od_e = {}
for p in d['parts']:
    od_e[p['n']] = 'Pipe_OD' if p['on'] == 'start' else od_e[p['on'] + '>']
    od_e[p['n'] + '>'] = p['n'] + '_OutletOD' if p['type'] == 'reducer' else p['n'] + '_LegOD' if p['type'] == 'split' else od_e[p['n']]
    if p['type'] in ('bend', 'pie', 'turndown', 'split', 'merge'):
        continue
    for _w, stations, pts in SB.section(p, p['od'], d['start']['wall'], od_e[p['n']], 'Pipe_Wall'):
        for v, e in stations + [(q[1], q[2]) for q in pts if q[2]]:
            seen, off = seen + 1, max(off, abs(value(e) - v))
ok(seen > 60 and off < 1e-3, 'the %d dimensions of the turned parts are driven by the right parameters (%.6f mm)' % (seen, off))

bad = lambda f: (lambda q: (f(q), SB.check(q))[1])(copy.deepcopy(d))
ok('radius' in bad(lambda q: q['parts'][1].update(clr=30)), 'a bend tighter than its tube is refused, by name')
ok('body' in bad(lambda q: q['parts'][9].update(D=70)), 'a muffler smaller than its pipe is refused')
ok(SB.check({'format': 'x'}) and SB.check({}) and bad(lambda q: q.update(parts=[])), 'another file, or an empty one, is refused')
rep = dict(parts=3, parameters=12, ok=True, worst_end_mm=0.0, not_fully_constrained=[], not_solid=[], timeline_errors=[], notes=[])
ok('fully constrained' in SB.summary(rep) and 'P02' in SB.summary(dict(rep, ok=False, not_fully_constrained=['P02 Straight tube'])), 'the summary says what was checked, and what is wrong')
# the fitted pipes made to reach again, from the parameters alone
def fixture(n):
    return json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures', 'system_%s.json' % n), encoding='utf-8'))


for n in ('merge', 'merge_changed', 'merge_three', 'merge_three_changed', 'header421'):
    d = fixture(n)
    v = {q[0]: q[2] for q in SB.params(d)}
    F, by = {('start', 0): SB._frame0(v, 'Start')}, 0.0
    F.update({(q['key'], 0): SB._frame0(v, q['pre']) for q in SB.sides(d)})
    for p in d['parts']:
        G = F[(p['on'], p['k'])]
        by = max(by, math.dist(G['o'], p['F']['o']), 100 * math.dist(G['t'], p['F']['t']), 100 * math.dist(G['u'], p['F']['u']))
        if p['type'] not in ('tip', 'turndown', 'split'):
            F[(p['n'], 0)] = SB._after(G, p, v)[0]
    ok(by < 1e-3, '%s: every part sits where the page puts it (%.6f mm)' % (n, by))
    new, gaps, bad_ = SB.refit(SB.memo(d), v)
    ok(len(gaps) == len(SB.sides(d)) and max(gaps) < 0.01 and not bad_, '%s: as sent, %d side(s) already reach (%.5f mm)' % (n, len(gaps), max(gaps)))
    w = dict(v)
    first = next(p['n'] for p in d['parts'] if p['on'] == 'start' or p['type'] == 'straight')
    big = next(p['n'] for p in d['parts'] if p['type'] == 'straight' and not p.get('fitted'))
    w[big + '_Length'] += 60.0
    w['Start_Z'] += 15.0
    new, gaps, bad_ = SB.refit(SB.memo(d), w)
    ok(max(gaps) > 5 and not bad_, '%s: a longer pipe and a higher start leave a gap of %.0f mm' % (n, max(gaps)))
    w.update(new)
    _n, gaps, bad_ = SB.refit(SB.memo(d), w)
    ok(max(gaps) < 1e-3 and all(w[p['n'] + '_Length'] > 0.9 for p in d['parts'] if p.get('fitted') and p['type'] == 'straight'), '%s: refitted, they meet again (%.6f mm)' % (n, max(gaps)))
    w['StartB_Y'] = w['StartB_X'] = 9000.0
    ok(SB.refit(SB.memo(d), w)[2] or max(SB.refit(SB.memo(d), w)[1]) > 0, '%s: a start moved out of reach is answered, not a crash' % n)
print('ALL PASS' if not fails else 'FAILED %d' % fails)
sys.exit(1 if fails else 0)
