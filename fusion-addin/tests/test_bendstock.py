"""bendstock.py, shopsheet.py and the plan with bends cut down from bigger ones, without Fusion.
   python3 fusion-addin/tests/test_bendstock.py"""
import itertools, math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import bendstock as B, jig as J, mandreltube as M, shopsheet as S
bad, IN = 0, 2.54


def ok(c, m):
    global bad
    print(('PASS ' if c else 'FAIL ') + m)
    bad += not c


cross = lambda a, b: (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
dot = lambda a, b: sum(x * y for x, y in zip(a, b))


def spin(v, k, a):
    c = cross(k, v)
    return tuple(v[i] * math.cos(a) + c[i] * math.sin(a) + k[i] * dot(k, v) * (1 - math.cos(a)) for i in range(3))


def path(spec):
    """('L', cm) and ('B', degrees, radius cm, turn from the last bend) as measured segments, with the turns"""
    p, t, n, segs, turns = (0.0, 0.0, 0.0), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0), [], []
    for s in spec:
        if s[0] == 'L':
            q = tuple(p[i] + t[i] * s[1] for i in range(3))
            segs.append(dict(kind='line', length=s[1], p0=p, p1=q, t0=t, t1=t))
            p = q
        else:
            n, a, R = spin(n, t, math.radians(s[3])), math.radians(s[1]), s[2]
            t2, c = spin(t, n, a), cross(n, t)
            c2 = cross(n, t2)
            q = tuple(p[i] + R * c[i] - R * c2[i] for i in range(3))
            segs.append(dict(kind='arc', length=R * a, radius=R, sweep=s[1], p0=p, p1=q, t0=t, t1=t2))
            turns.append(s[3] if turns else None)
            p, t = q, t2
    return segs, turns


def go(spec, maker='JMD Tubes', material='304 stainless', od=7.62, wall=0.1651, leg=10.16, least=2.54):
    segs, turns = path(spec)
    use, legs, notes = B.match(M.turns(segs), maker, material, od, wall, leg)
    pl = M.choose(segs, od, max([v for v in legs if v] or [leg]), least, legs, [q['cut'] for q in use])
    pcs = M.pieces(pl, turns)
    t = {'name': 'T', 'od': od, 'wall': wall, 'pcs': pcs, 'use': use, 'warn': pl['warn'] + notes}
    text, waste = M.shop([t], maker, material, leg, B)
    return segs, pl, pcs, t, text, waste, legs


def why(*a, **k):
    try:
        go(*a, **k)
    except ValueError as e:
        return str(e)
    return ''


# the table against lines read off JMD's pages
JM = {r[1]: r for r in B.ROWS if r[0] == 'JMD Tubes'}
ok(len(JM) == 343 and all(k in JM for k in ('MB-SS-22522590', 'MB-SS-13825045', 'MB-SS-450675180', 'MB-MS-188600180', 'MB-AL-11320090', 'MB-SS-500800180', 'MB-SS-45067590')),
   'JMD: 343 bends, with the part numbers their pages show')
ok(JM['MB-AL-50075090'][4:9] == (0.12, 7.5, 90, 7.0, 7.0) and JM['MB-SS-30045090'][3:9] == (3.0, 0.065, 4.5, 90, 6.0, 6.0), 'JMD: sizes as listed, the 5 in ones with their own wall and legs')
ok(any(r[1] == '13042' and r[5:9] == (5.0, 90, 6.0, 12.0) for r in B.ROWS) and any(r[1] == '601-07656-1150' and r[5] == 4.5 for r in B.ROWS), 'Vibrant 13042 and Stainless Bros 601-07656-1150 as their pages give them')
ok(all(0.4 * r[3] <= r[5] and 10 <= r[6] <= 180 and r[7] <= r[8] for r in B.ROWS), 'every row is a bend that can exist')

R = 4.5 * IN
segs, pl, pcs, t, text, waste, legs = go([('L', 30), ('B', 37, R, 0), ('L', 22), ('B', 90, R, 90), ('L', 35), ('B', 45, R, -60), ('L', 12), ('B', 30, R, 180), ('L', 25)])
bends = [q for q in pcs if q['kind'] == 'Bend']
ok([min(q['in'], q['out']) > 0 for q in bends] == [False, True, True, False], 'a bend cut down from a bigger one has a leg on one end only, a bend sold at its angle on both')
ok(abs(sum(q['len'] for q in pcs) - sum(s['length'] for s in segs)) < 1e-9, 'the pieces add up to the path')
ok('2 x JMD Tubes MB-SS-30045090' in '\n'.join(text) and 'cut into T-02 and T-06' in '\n'.join(text) and '1 x JMD Tubes MB-SS-30045045' in '\n'.join(text), 'two small bends share one 90')
ok(waste == {('T', 2): 53.0, ('T', 6): 60.0}, 'what is left of each bend is known')
ok('does not' not in why([('L', 30), ('B', 90, R, 0), ('L', 30)]) and 'It lists 3.000 in (76.2 mm), 4.000 in' in why([('L', 30), ('B', 90, 10.8, 0), ('L', 30)]), 'a radius the maker does not list is refused, with the ones it does')
ok('no 304 stainless bends listed' in why([('L', 30), ('B', 90, 5 * IN, 0), ('L', 30)], od=6.6), 'a tube the maker does not sell is refused')
q = go([('L', 30), ('B', 90, 4 * IN, 0), ('L', 30)], maker='SPD')
ok(any('Check it before you order' in w for w in q[3]['warn']) and not t['warn'], 'legs the maker does not give are said to be a guess')
AL = [r for r in B.ROWS if r[0] == 'Alucon']
q = go([('L', 30), ('B', 90, 4.5 * IN, 0), ('L', 30)], maker='Alucon', material='aluminum', wall=0.071 * IN)
ok(len(AL) == 31 and '1 x Alucon 301-07657-8150' in '\n'.join(q[4]) and any('Check it before you order' in w for w in q[3]['warn']), 'Alucon: 31 bends at 1.5D, its legs said to be a guess')
q = go([('L', 30), ('B', 45, 3 * IN, 0), ('L', 40), ('B', 45, 3 * IN, 0), ('L', 30)], maker=B.ORDER)
ok(all(x['in'] == 10.16 and x['out'] == 10.16 for x in q[2] if x['kind'] == 'Bend') and 'Bent to order' in '\n'.join(q[4]), 'bends made to order keep both legs at any angle')
q = go([('B', 44.6, 3 * IN, 0), ('L', 9), ('B', 44.6, 3 * IN, 0)], maker=B.GENERIC)
ok('1 x Any maker: 90 deg' in '\n'.join(q[4]) and 'the saw takes' in '\n'.join(q[4]), 'two 45s with one leg each come out of a 90, and what the saw takes is said')

# many random paths: nothing longer than its bend, every piece in one bend, never more bends than pieces
rnd, fine, worst = random.Random(7), True, 0
for _ in range(300):
    spec = []
    for _k in range(rnd.randint(1, 6)):
        spec += [('L', rnd.choice([0.0, rnd.uniform(0.5, 60)])), ('B', rnd.choice([90.0, 45.0, rnd.uniform(8, 170)]), R, rnd.uniform(-180, 180))]
    spec = [s for s in spec + [('L', rnd.uniform(0.5, 40))] if s[1] > 0]
    segs, pl, pcs, t, text, waste, legs = go(spec)
    items = [q for q in pcs if q['kind'] == 'Bend']
    fine &= abs(sum(q['len'] for q in pcs) - sum(s['length'] for s in segs)) < 1e-6 and all(q['len'] > 0 for q in pcs)
    fine &= all(max(q['in'], q['out']) <= l + 1e-6 for q, l in zip(items, legs)) and all(q['in'] == 0 or q['out'] == 0 for q, w in zip(items, t['use']) if w['cut'])
    got = B.buy([dict(name=str(i), angle=q['angle'], clr=q['clr'], rows=w['rows'], big=w.get('big'), **{'in': q['in'], 'out': q['out']}) for i, (q, w) in enumerate(zip(items, t['use']))], 10.16)
    fine &= sorted(n for o in got for n in o['parts']) == sorted(str(i) for i in range(len(items)))
    fine &= all(sum(items[int(n)]['angle'] for n in o['parts']) <= o['row']['angle'] + B.SHARE for o in got)
    worst = max(worst, len(got) - len(items))
ok(fine and worst <= 0, '300 random paths: lengths add up, no leg longer than its bend, every piece comes out of one bend')
b, total = B.bars([('a', 100), ('b', 30), ('c', 15)])
ok(b == [['a', 'c'], ['b']] and abs(total - 145 - 3 * 0.125 * IN) < 1e-9 and B.bars([('x', 200)])[0] == [['x']], 'straight pieces are laid out in 4 ft lengths')

# the clocking marks against the tube itself: the back of each bend as a direction, turned about the way the tube runs
spec = [('L', 30), ('B', 37, R, 0), ('L', 22), ('B', 90, R, 90), ('L', 35), ('B', 45, R, -60), ('L', 12), ('B', 30, R, 180), ('L', 25)]
segs, turns = path(spec)
arcs = [s for s in segs if s['kind'] == 'arc']
true = []
for a, b in zip(arcs, arcs[1:]):
    na, nb = cross(a['t0'], a['t1']), cross(b['t0'], b['t1'])
    ba, bb, d = cross(a['t1'], na), cross(b['t0'], nb), b['t0']                 # t x n points away from the centre of the curve
    right = cross(d, ba)                                                       # looking along d with ba up, right is d x up
    true.append(math.degrees(math.atan2(dot(bb, right), dot(bb, ba) * math.dist(d, (0, 0, 0)))))
marks = [w for w in S.weld_rows(M.pieces(M.plan(segs, 7.62, 10.16, 2.54), turns), 7.62) if w['turn'] is not None]
ok(len(marks) == 3 and all(abs((m['turn'] - v + 180) % 360 - 180) < 1e-6 for m, v in zip(marks, true)) and [m['way'] for m in marks] == ['clockwise', 'counterclockwise', 'either way'],
   'the clocking marks agree with where the backs of the bends really are')
ok(abs(marks[0]['round'] - math.pi * 7.62 / 4) < 1e-9, 'a quarter turn is a quarter of the way round')
s = S.bend_shape({'clr': R, 'angle': 90.0, 'in': 5.0, 'out': 7.0}, 7.62)
ok(math.dist(s['faces'][0][0], s['faces'][0][1]) - 7.62 < 1e-9 and math.dist(s['mid'][-1], (R, R + 7.0)) < 1e-9 and math.dist(s['mid'][0], (-5.0, 0)) < 1e-9, 'a bend is drawn to its sizes')

# the jig holds every piece that is long enough, clear of the welds
segs, pl, pcs, t, text, waste, legs = go(spec)
tube = J._Tube('T', J.segs_to_elems(segs), 7.62)
cuts = [0.0]
for q in pcs:
    cuts.append(cuts[-1] + q['len'])
j = J.plan_fab([{'name': 'T', 'elems': tube.elems, 'od': 7.62, 'joints': cuts[1:-1]}], opts={'style': 'cradles', 'layout': 'flat', 'enforce_gap': True})
at = [q['s'] for q in j['parts'] if q['kind'] == 'cradle']
clear = min(abs(s - c) for s in at for c in cuts[1:-1])
held = [any(a < s < b for s in at) for a, b in zip(cuts, cuts[1:])]
ok(clear >= 1.0 + 1.5 - 1e-6 and all(h or b - a < 6 for h, a, b in zip(held, cuts, cuts[1:])), 'the tack jig holds the pieces, its plastic 15 mm (0.59 in) clear of every weld')
page = S.make([dict(t, line=[(s, tube.at(s)[0]) for s in sorted(set([tube.total * i / 200 for i in range(201)] + cuts))], waste={k[1]: v for k, v in waste.items()})], text)
ok(page.count('<figure>') == len(pcs) and 'NaN' not in page and 'nan' not in page and ' in (' in page and '<script' not in page, 'the sheet draws every piece, in inches and mm')
print('ALL PASS' if not bad else 'FAILED %d' % bad)
sys.exit(bool(bad))
