"""The add-in's cone-chain construction (fusion-addin/conechain.py) against the Cone Builder's own JS core, without
Fusion.   python3 tools/cone/test_conechain.py

Three designs from the Cone Builder templates (tools/cone/conechain_designs.js exports them with ConeCore.fusionJson
and the JS core's placement at full precision beside): Blair's two-stage chamber bent after the template, a pie-cut
bend from a tilted start frame, and a mandrel-bend chain with a 200 deg bend. For every part the faces the Python
construction makes (each cut plane crossed with the cone's axis, the cones' radii there; a bend's arcs) must match the
JS core's joints to 0.001 mm (centres, diameters) and 1e-6 rad (normals); each bend's end frame (point, tangent, the
normal toward its centre) the JS end frame; each part's end the next one's start. The construction itself: every
generator of both cones crosses each cut plane inside the cone (the cones run far enough past the faces), each cut
box lies wholly beyond its plane, and the bend arcs have the bend's radius. A file that disagrees with its own frames,
or of another format or version, is refused. Then the add-in's glue (cadtools buildCones) against the stand-in for
Fusion's API of fusion-addin/tests/test_chargeroute_fusion_fake.py: the calls in centimetres, one body per part named
by its part code, an Assembly design refused, a half-built chain taken out again."""
import copy
import json
import math
import os
import shutil
import subprocess
import sys
import types

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
ADDIN = os.path.join(ROOT, 'fusion-addin')
sys.path.insert(0, ADDIN)
sys.path.insert(0, os.path.join(ADDIN, 'tests'))
import conechain as CCH    # noqa: E402

fails = []
count = [0]


def ok(c, m):
    count[0] += 1
    print(('PASS ' if c else 'FAIL ') + m)
    if not c:
        fails.append(m)


def dist(a, b):
    return math.sqrt(sum((a[k] - b[k]) ** 2 for k in range(3)))


def ang(a, b):
    return CCH._angle_deg(a, b) * math.pi / 180.0


def designs():
    node = shutil.which('node')
    if not node:
        print('TEST SKIPPED: node is not installed (the JS core is the reference)')
        sys.exit(0)
    out = subprocess.run([node, os.path.join(HERE, 'conechain_designs.js')], capture_output=True, text=True, check=True)
    return json.loads(out.stdout)['designs']


def check_design(d):
    pj, ref = d['parts_json'], d['ref']
    pl = CCH.plan(pj)
    n = len(pl['parts'])
    ok(n == len(ref) and all(not r['errs'] for r in ref), '%s: %d parts, every one valid in the JS core' % (d['id'], n))
    worst = {'c': 0.0, 'n': 0.0, 'd': 0.0, 'u': 0.0}
    for p, r in zip(pl['parts'], ref):
        for k, name in ((0, 'start'), (1, 'end')):
            f, j = p['faces'][name], r[name]
            worst['c'] = max(worst['c'], dist(f['c'], j['o']))
            worst['n'] = max(worst['n'], ang(f['n'], j['n']))
            worst['d'] = max(worst['d'], abs(f['d_out'] - r['d_out'][k]), abs(f['d_in'] - r['d_in'][k]))
    ok(worst['c'] <= 1e-3 and worst['n'] <= 1e-6 and worst['d'] <= 1e-3,
       '%s: every face from the construction on the JS core\'s joint: centres within %.2e mm, normals within %.2e rad, '
       'outside and inside diameters within %.2e mm (asked: 0.001 mm)' % (d['id'], worst['c'], worst['n'], worst['d']))
    bends = [(p, r) for p, r in zip(pl['parts'], ref) if p['kind'] == 'bend']
    for p, r in bends:
        e = p['faces']['end']
        dc, dn, du = dist(e['c'], r['end']['o']), ang(e['n'], r['end']['n']), ang(e['u'], r['end']['u'])
        rad = p['faces']['radius']
        ok(dc <= 1e-3 and dn <= 1e-6 and du <= 1e-6 and all(abs(x - p['clr']) <= 1e-6 for x in rad),
           '%s part %s (%s, %.0f deg on %.1f mm CLR, %d arc%s): the arc\'s end frame on the JS end frame: point %.2e mm, '
           'tangent %.2e rad, normal to the centre %.2e rad; the arcs\' radius %s mm' % (
               d['id'], p['i'], p['code'], p['angle'], p['clr'], len(p['arcs']), 's' if len(p['arcs']) > 1 else '', dc, dn, du,
               ', '.join('%.6f' % x for x in rad)))
        arc_len = p['clr'] * math.radians(p['angle'])
        ok(abs(arc_len - r['centreLen']) <= 1e-6, '%s part %s: centreline length %.4f mm (%.4f in), as the JS core\'s' % (d['id'], p['i'], arc_len, arc_len / 25.4))
    gap = max([g[0] for g in pl['joints']] or [0.0])
    tw = max([g[1] for g in pl['joints']] or [0.0])
    ok(gap <= 1e-3 and tw <= 1e-4, '%s: every part starts where the last one ends (largest gap %.2e mm, %.2e deg)' % (d['id'], gap, tw))
    # the construction: the cones run far enough past both faces, the boxes stay beyond their planes
    bad = []
    for p in pl['parts']:
        if p['kind'] != 'cone':
            continue
        Z, X, Y = p['axis_z'], p['axis_x'], p['axis_y']
        for which in ('outer', 'inner'):
            pa, ra, pb, rb = p[which]
            for cut, rim_c, rim_r, other_c, other_r in ((p['cuts'][0], pa, ra, pb, rb), (p['cuts'][1], pb, rb, pa, ra)):
                P, nn = cut['point'], cut['normal']
                # a rim point's height over the plane, most toward the part, then most away from it at the far rim
                s_perp = math.sqrt(max(0.0, 1.0 - CCH._dot(nn, Z) ** 2))
                near = CCH._dot(CCH._sub(rim_c, P), nn) - rim_r * s_perp
                far = CCH._dot(CCH._sub(other_c, P), nn) + other_r * s_perp
                if not (near > 0.5 and far < -0.5):
                    bad.append('%s %s %s (%.3f, %.3f)' % (p['code'], which, 'start' if cut is p['cuts'][0] else 'end', near, far))
        for cut in p['cuts']:
            bx = cut['box']
            back = CCH._dot(CCH._sub(bx['centre'], cut['point']), cut['normal']) - bx['length'] / 2.0
            square = abs(CCH._dot(bx['length_dir'], bx['width_dir']))
            for name in ('start', 'end'):
                if CCH._dot(CCH._sub(p['faces'][name]['c'], cut['point']), cut['normal']) > 1e-9:
                    bad.append('%s face %s inside a cut box' % (p['code'], name))
            if abs(back) > 1e-9 or square > 1e-12 or ang(bx['length_dir'], cut['normal']) > 1e-12:
                bad.append('%s box not on its plane (%.2e)' % (p['code'], back))
    ok(not bad, '%s: both cones of every part cross each cut plane all the way round (their rims at least 0.5 mm '
                'beyond it), and each cut box lies on the far side of its plane, square to it%s' % (d['id'], ': ' + '; '.join(bad) if bad else ''))
    return pl


def refusals(d):
    pj = d['parts_json']
    bad = copy.deepcopy(pj)
    bad['parts'][3]['end']['o'][0] += 0.5
    try:
        CCH.plan(bad)
        ok(False, 'a file whose part 4 ends 0.5 mm from where its own axis and angles put it is refused')
    except ValueError as e:
        ok('Part 4' in str(e) and 'end face' in str(e), 'a file whose part 4 ends 0.5 mm off is refused: ' + str(e)[:140])
    bad = copy.deepcopy(pj)
    bad['parts'][2]['a2'] = -bad['parts'][2]['a2']
    try:
        CCH.plan(bad)
        ok(False, 'a cut tilted the wrong way is refused')
    except ValueError as e:
        ok('Part 3' in str(e), 'a cut tilted the wrong way (part 3, a2 -6 deg) is refused: ' + str(e)[:100])
    for what, doc, word in (('another format', dict(pj, format='something-else'), 'not a Cone Builder parts file'),
                            ('version 2', dict(pj, version=2), 'version 2'), ('no parts', dict(pj, parts=[]), 'no parts'),
                            ('not JSON', '{nope', 'not JSON')):
        try:
            CCH.plan(doc)
            ok(False, what + ' is refused')
        except ValueError as e:
            ok(word in str(e), '%s is refused: %s' % (what, e))


# ---------------------------------------------------------------- the add-in's glue, against a stand-in for Fusion
def glue(ds):
    import test_chargeroute_fusion_fake as F      # stubs adsk, imports cadtools
    CT = F.CT
    rec = {'cones': [], 'boxes': [], 'bool': [], 'bodies': [], 'arcs': [], 'pipes': [], 'dropped': 0, 'fail_at': None}

    class Body(object):
        def __init__(self, what):
            self.what = what

    class TBM(object):
        def createCylinderOrCone(self, a, ra, b, rb):
            rec['cones'].append(((a.x, a.y, a.z), ra, (b.x, b.y, b.z), rb))
            return Body('cone')

        def createBox(self, obb):
            rec['boxes'].append(obb)
            return Body('box')

        def booleanOperation(self, target, tool, how):
            rec['bool'].append((target.what, tool.what, how))
            return rec['fail_at'] is None or len(rec['bool']) < rec['fail_at']
    F.adsk.fusion.TemporaryBRepManager = types.SimpleNamespace(get=lambda: TBM())
    F.adsk.fusion.BooleanTypes = types.SimpleNamespace(DifferenceBooleanType='diff', UnionBooleanType='union')
    F.adsk.core.OrientedBoundingBox3D = types.SimpleNamespace(create=lambda c, l, w, L, W, H: types.SimpleNamespace(c=(c.x, c.y, c.z), l=l, w=w, L=L, W=W, H=H))
    F.adsk.core.Point3D = types.SimpleNamespace(create=lambda x, y, z: F.P3(x, y, z))
    F.adsk.core.Vector3D = types.SimpleNamespace(create=lambda x, y, z: (x, y, z))
    comp = types.SimpleNamespace(name='')
    CT._new_component = lambda name: (setattr(comp, 'name', name), comp)[1]
    CT._drop_component = lambda c: rec.__setitem__('dropped', rec['dropped'] + 1)
    CT._add_bodies = lambda c, named: rec['bodies'].extend(n for _b, n in named) or [types.SimpleNamespace(name=n) for _b, n in named]
    CT._cone_arc_path = lambda c, arcs, name, r: (rec['arcs'].append((name, arcs, r)), 'path')[1]
    feat = types.SimpleNamespace(bodies=None)
    CT._pipe = lambda c, path, od, wall: (rec['pipes'].append((path, od, wall)), feat)[1]
    CT._cone_name_body = lambda f, name: rec['bodies'].append(name)
    CT._app = types.SimpleNamespace(activeProduct=None)
    F.select([])
    for d in ds:
        for k in ('cones', 'boxes', 'bool', 'bodies', 'arcs', 'pipes'):
            del rec[k][:]
        pj = d['parts_json']
        r = F.call('buildCones', pj)
        codes = [p['code'] for p in pj['parts']]
        ncone = sum(1 for p in pj['parts'] if p['kind'] == 'cone')
        nbend = len(codes) - ncone
        ok(r.get('ok') and r.get('bodies') == codes and rec['bodies'] == codes and len(set(codes)) == len(codes),
           '%s: buildCones builds one body per part, in order, each named by its part code (%s ... %s)' % (d['id'], codes[0], codes[-1]))
        ok(comp.name == 'Cone chain ' + pj['name'] and 'mm (' in r.get('msg', '') and ' in)' in r.get('msg', ''),
           '%s: in a new component "%s"; the message gives lengths in mm and inches: %s' % (d['id'], comp.name, r.get('msg', '')[:200]))
        pl = CCH.plan(pj)
        cones = [p for p in pl['parts'] if p['kind'] == 'cone']
        want = []
        for p in cones:
            for c in (p['outer'], p['inner']):
                want.append((tuple(x / 10.0 for x in c[0]), c[1] / 10.0, tuple(x / 10.0 for x in c[2]), c[3] / 10.0))
        same = len(rec['cones']) == len(want) and all(dist(a[0], b[0]) < 1e-12 and abs(a[1] - b[1]) < 1e-12 and dist(a[2], b[2]) < 1e-12 and abs(a[3] - b[3]) < 1e-12 for a, b in zip(rec['cones'], want))
        ok(same and len(rec['boxes']) == 2 * ncone and rec['bool'].count(('cone', 'cone', 'diff')) == ncone and rec['bool'].count(('cone', 'box', 'diff')) == 2 * ncone,
           '%s: each of the %d cones and tubes is two exact cones in cm (outer minus bore) and two cut boxes, all differences' % (d['id'], ncone))
        bends = [p for p in pl['parts'] if p['kind'] == 'bend']
        ok(len(rec['arcs']) == nbend and len(rec['pipes']) == nbend and all(abs(od - p['od'] / 10.0) < 1e-12 and abs(w - p['wall'] / 10.0) < 1e-12 for (_x, od, w), p in zip(rec['pipes'], bends))
           and all(abs(r_ - p['clr'] / 10.0) < 1e-12 and len(a) == len(p['arcs']) for (_n, a, r_), p in zip(rec['arcs'], bends)),
           '%s: each of the %d bends is a pipe (OD and wall in cm) along its arcs (radius in cm)' % (d['id'], nbend))
    # an Assembly design is refused before anything is built
    des = types.SimpleNamespace(designIntent=1)
    F.adsk.fusion.Design = types.SimpleNamespace(cast=lambda x: x)
    F.adsk.fusion.DesignIntentTypes = types.SimpleNamespace(PartDesignIntentType=0, AssemblyDesignIntentType=1, HybridDesignIntentType=2)
    CT._app = types.SimpleNamespace(activeProduct=des)
    n0 = len(rec['cones'])
    r = F.call('buildCones', ds[0]['parts_json'])
    ok(not r.get('ok') and r.get('design_intent') == 'assembly' and len(rec['cones']) == n0, 'an Assembly design: refused, nothing built')
    CT._app = types.SimpleNamespace(activeProduct=None)
    # Fusion refuses a cut part way: what was made is taken out again, and the message names the part
    rec['fail_at'] = 8
    rec['dropped'] = 0
    del rec['bool'][:]
    r = F.call('buildCones', ds[0]['parts_json'])
    ok(not r.get('ok') and rec['dropped'] == 1 and 'part 3 (CB2A-03)' in (r.get('msg') or ''),
       'Fusion refusing a cut of part 3: the half-built component is removed and the message says which part: ' + str(r.get('msg'))[:120])
    rec['fail_at'] = None
    r = F.call('buildCones', {'json': '{"format": "cone-builder-parts", "version": 1, "parts": []}'})
    ok(not r.get('ok') and 'no parts' in (r.get('msg') or ''), 'an empty parts file sent as text: ' + str(r.get('msg')))
    ok('buildCones' in CT.BUILD_ACTIONS and CT.ACTIONS.get('buildCones') is CT.act_build_cones, 'buildCones is a build action (refused in an Assembly design, one job at a time)')


def live_copy(ds):
    """fusion-addin/tests/fusion_live_conechain.py carries its own copy of the three designs (a live script must stand
    alone in its folder): the same as a fresh export."""
    import ast
    src = open(os.path.join(ADDIN, 'tests', 'fusion_live_conechain.py'), encoding='utf-8').read()
    node = [n for n in ast.parse(src).body if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'DESIGNS'][0]
    text = ''.join(c.value for c in ast.walk(node.value) if isinstance(c, ast.Constant) and isinstance(c.value, str))
    live = json.loads(text)
    ok([x['parts_json'] for x in live] == [d['parts_json'] for d in ds],
       'the live Fusion check (fusion_live_conechain.py) builds the same three designs as a fresh export')


def main():
    ds = designs()
    ok([d['id'] for d in ds] == ['two', 'pie', 'mandrel'], 'three designs from the Cone Builder templates: ' + ', '.join(d['what'] for d in ds))
    for d in ds:
        check_design(d)
    refusals(ds[0])
    glue(ds)
    live_copy(ds)
    print('%s %d checks, %d failed' % ('ALL PASS' if not fails else 'FAILED', count[0], len(fails)))
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main())
