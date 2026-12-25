"""mandreltube.py without Fusion: where the welds go, what is refused, and the cut list.
   python3 fusion-addin/tests/test_mandreltube.py"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import mandreltube as M
bad, X = 0, (1.0, 0.0, 0.0)


def ok(c, m):
    global bad
    print(('PASS ' if c else 'FAIL ') + m)
    bad += not c


def line(L):
    return {'kind': 'line', 'length': L, 't0': X, 't1': X, 'p0': X, 'p1': X}


def arc(a, r=11.43):
    return {'kind': 'arc', 'length': r * math.radians(a), 'radius': r, 'sweep': a, 't0': X, 't1': X, 'p0': X, 'p1': X}


def go(*s, leg=10.0, least=2.5, od=7.62):
    return M.plan(list(s), od, leg, least)


def why(*s, **k):
    try:
        go(*s, **k)
    except ValueError as e:
        return str(e)
    return ''


p = go(line(40), arc(90), line(30), arc(45), line(6))
q = M.pieces(p)
ok([x['kind'] for x in q] == ['Straight', 'Bend', 'Straight', 'Bend'], 'long straights are cut pieces, a short end stays on its bend')
ok(abs(q[0]['len'] - 30) < 1e-9 and abs(q[2]['len'] - 10) < 1e-9 and q[3]['out'] == 6, 'their lengths leave the legs on the bends')
ok(abs(sum(x['len'] for x in q) - p['length']) < 1e-9, 'the pieces add up to the path')
p = go(arc(90), line(16), arc(90))
ok(p['straights'] == [] and p['bends'][0]['out'] == {'len': 8.0, 'how': 'mid'} and p['bends'][1]['in']['how'] == 'mid', 'bends closer than two legs: one weld, half way')
p = go(arc(90), line(21), arc(90))
ok(abs(p['bends'][0]['out']['len'] - 9.25) < 1e-9 and abs(p['straights'][0]['len'] - 2.5) < 1e-9, 'no sliver: the legs are trimmed to leave the shortest straight')
ok(max(b[s]['len'] for L in [x / 7 for x in range(1, 400)] for b in go(line(L), arc(30), line(L), arc(30), line(L))['bends'] for s in ('in', 'out')) <= 10 + 1e-6, 'no leg is ever longer than the bend has')
ok(min([s['len'] for L in [x / 7 for x in range(1, 400)] for s in go(line(L), arc(30), line(L), arc(30), line(L))['straights']]) >= 2.5 - 1e-6, 'no straight is ever shorter than the shortest')
ok('no straight between' in ' '.join(go(arc(90), arc(90))['warn']), 'bends that touch are built, with a warning')
ok('one side of the weld' in ' '.join(go(arc(90), line(1), arc(90))['warn']), 'too little straight for a weld is said')
ok('tighter' in ' '.join(go(arc(90, 6))['warn']) and 'not all one radius' in ' '.join(go(arc(90), line(30), arc(90, 15))['warn']), 'a tight bend and mixed radii are said')
ok('spline' in why({'kind': 'other'}) and 'inside' in why(arc(90, 3)), 'a spline, and a fillet smaller than the tube, are refused')
s = [line(10), dict(line(10), t0=(0.0, 1.0, 0.0), t1=(0.0, 1.0, 0.0))]
ok('sharp corner of 90.0' in why(*s), 'a corner without a fillet is refused, with what to do')
ok(len(go(line(10), line(12))['straights']) == 1 and M.pieces(go(line(10), line(12)))[0]['len'] == 22, 'a straight drawn in two lines is one piece')
q = M.pieces(go(line(40), arc(88), line(30), arc(45), line(6)), [None, 90.0])
q[1]['from'] = 'a 90 deg bend (JMD Tubes MB-SS-30045090), shared with Tube1-04'
t, c = M.cut_list('Tube1', q, 7.62, 0.1651), M.cut_list('Tube1', q, 7.62, 0.1651, csv=True).strip().split('\n')
ok('3.000 in (76.2 mm) OD' in t and '4.500 in (114.3 mm) CLR' in t and 'from a 90 deg bend' in t and 'turned +90.0 deg' in t, 'the cut list has inches and mm, the turn and the bend to cut it from')
import csv
ok(len(c) == 5 and len(set(len(r) for r in csv.reader(c))) == 1, 'the spreadsheet rows all have the same columns')
print('ALL PASS' if not bad else 'FAILED %d' % bad)
sys.exit(bool(bad))
