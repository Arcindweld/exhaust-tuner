"""Tack-jig joint gap by material (jig.jig_gap, plan_fab, cadtools._jig_opts; docs/ADDIN_RELIABILITY_2026-11-23.md
item 5), from docs/RESEARCH_FABRICATION_2026-11-23.md pass 2: the plastic 15 mm (0.6 in) from each joint for ASA and PC,
12 mm (0.5 in) for the carbon-fibre nylons and PPS-CF, labelled "calculated, confirm with temperature crayons".
   python3 tests/test_jig_gap.py"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import jig as J   # noqa: E402

FAILS = []


def ok(c, m):
    print(('PASS ' if c else 'FAIL ') + m)
    if not c:
        FAILS.append(m)


for name, per in (('ASA', 15), ('asa', 15), ('PC', 15), ('polycarbonate', 15), ('PA6-CF', 12), ('nylon cf', 12), ('PAHT-CF', 12), ('pps-cf', 12)):
    gap, p, g, notes = J.jig_gap(name)
    ok(abs(gap - 2 * per / 10.0) < 1e-12 and abs(p * 10 - per) < 1e-12 and 'calculated, confirm with temperature crayons' in notes[-1],
       '%s -> %s: %d mm each side, %.0f mm gap; "%s"' % (name, g, per, 10 * gap, notes[-1][:90]))
gap, p, g, notes = J.jig_gap(None)
ok(g == 'ASA' and abs(gap - 3.0) < 1e-12, 'no material given: ASA, 30 mm (the page does not send one yet)')
gap, p, g, notes = J.jig_gap('ASA', 2.0)
ok(abs(gap - 3.0) < 1e-12 and 'widened from 20 mm to 30 mm' in notes[0], 'the page\'s 20 mm gap is widened for ASA: ' + notes[0][:100])
gap, p, g, notes = J.jig_gap('PAHT-CF', 2.0)
ok(abs(gap - 2.4) < 1e-12, 'and to 24 mm for PAHT-CF')
gap, p, g, notes = J.jig_gap('PC', 5.0)
ok(abs(gap - 5.0) < 1e-12 and len(notes) == 1, 'a wider gap asked for is kept')
gap, p, g, notes = J.jig_gap('PLA')
ok(abs(gap - 3.0) < 1e-12 and 'not one of the plastics' in notes[0], 'PLA: not covered; the ASA/PC figure, and a note saying so')
R = 6.65
tube = {'name': 'Primary 1', 'od': 4.445, 'elems': [('line', (0.0, 0.0, 10.0), (40.0, 0.0, 10.0), 40.0),
        ('arc', (40.0, 0.0, 10.0), (40.0 + R, R, 10.0), (40.0, R, 10.0), math.pi / 2, R * math.pi / 2, (0.0, -1.0, 0.0), (1.0, 0.0, 0.0))]}
pl = J.plan_fab([tube], opts={'style': 'saddle', 'material': 'PC'})
ok(abs(pl['opts']['weld_gap'] - 3.0) < 1e-12 and pl['opts']['material'] == 'PC' and any('15 mm (0.59 in) each side for PC' in n for n in pl['notes']),
   'plan_fab with a material and no gap: 30 mm, and the note in the jig\'s notes')
pl2 = J.plan_fab([tube], opts={'style': 'saddle', 'weld_gap': 2.0})
ok(abs(pl2['opts']['weld_gap'] - 2.0) < 1e-12, 'a gap given straight to plan_fab without enforce_gap is used as given (the planner tests)')
pl3 = J.plan_fab([tube], opts={'style': 'saddle', 'weld_gap': 2.0, 'enforce_gap': True, 'material': 'PPS-CF'})
ok(abs(pl3['opts']['weld_gap'] - 2.4) < 1e-12, 'with enforce_gap (the add-in\'s own path) it is widened: %.0f mm' % (10 * pl3['opts']['weld_gap']))
print('test_jig_gap: ' + ('%d FAIL' % len(FAILS) if FAILS else 'all pass'))
sys.exit(1 if FAILS else 0)
