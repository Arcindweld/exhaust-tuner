"""Builds ../bendstock_data.py, the mandrel bends "Build mandrel tube" can buy from: the web page's parts catalog
(web/index.html: PARTS and the packed vendor catalogs) and JMD Tubes' own category pages, typed in below.
   python3 -I fusion-addin/tests/make_bendstock.py            write it
   python3 -I fusion-addin/tests/make_bendstock.py --check    fail if the file is not what this would write"""
import base64, gzip, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), 'bendstock_data.py')
PAGE = os.path.join(HERE, '..', '..', 'web', 'index.html')

# JMD Tubes, read 2026-12-24 from jmdtubes.com/90-bends-185 (both pages), /45-bends-170 (page 1 of 2: 48 of its 53),
# /180-bends-92, /90-bends-112, /180-bends-82, /90-bends, /45-bends, /180-bends. "od: radii", inches. Every one is 16 ga
# (0.065 in) with legs of about 6 in, but the 5 in ones. The part number is made of the sizes (JMD's own pattern, checked
# against the numbers listed on those pages in test_bendstock.py).
JMD = {
    ('304 stainless', 'SS', 90): '1:1.5 2 3 4|1.5:2 2.5 3 4|1.25:2|1.125:2|1.75:2 2.5 3 4 6|1.375:2.5|1.625:2 2.5 3 4|1.875:2 3 4 6|2:2 3 4 5 6|2.125:3|2.25:2.25 3 4|2.375:3|'
                                 '2.5:2.5 3 4 6|2.75:2.75 3.5 4|3:3 4 4.5 5 6|3.5:3.5 4.5|4:4 5.5|4.5:6.75|5:7.5|0.75:1.5',
    ('304 stainless', 'SS', 45): '1:1.5 2 3 4|1.5:2 2.5 3 4|1.25:2|1.125:2|1.75:2 2.5 3 4 6|1.375:2.5|1.625:2 2.5 3 4|1.875:2 3 4 6|2:2|2.25:2.25 3 4|2.125:3|2.375:3|2.5:2.5 3 4 6|'
                                 '2.75:2.75 3.5 4|3:3 4 4.5 5 6|3.5:3.5 4.5|0.75:1.5|4:4 5.5|4.5:6.75',
    ('304 stainless', 'SS', 180): '1:1.5 2 3|1.5:2 2.5 3 4|1.25:2|1.125:2|1.75:2 2.5 3 4 6|1.375:2.5|1.625:2 2.5 3 4|1.875:2 3 4 6|2:2 3 4 5 6|2.5:2.5 3 4 6|2.25:2.25 3 4|2.125:3|'
                                  '2.75:3.5 4|2.375:3|3:4 4.5 5 6|3.5:4.5|0.75:1.5|4:5.5|4.5:6.75|5:8',
    ('mild steel', 'MS', 90): '1:1.5 2 3|1.5:2 2.5 3 4|1.25:2|1.125:2|1.75:2 2.5 3 4 6|1.375:2.5|1.625:2 2.5 3 4|1.875:2 3 4 6|2:2 3 4|2.5:2.5 3 4 6|2.25:2.25 3 4|2.125:3|2.375:3|'
                              '3:3 4 4.5 6|3.5:3.5 4.5|0.75:1.5|4:4 5.5|5:7.5',
    ('mild steel', 'MS', 180): '1.5:2 2.5 3 4|1:1.5 2 3 4|1.25:2|1.125:2|1.75:2 2.5 3 4 6|1.375:2.5|1.625:2 2.5 3 4|1.875:2 3 4 6|2:2 3 4|2.5:2.5 3 4 6|2.25:2.25 3 4|2.125:3|2.375:3|'
                               '3:3 4 4.5 6|3.5:4.5|0.75:1.5|4:5.5|5:7.5',
    ('aluminum', 'AL', 90): '1:1.5 2 3|1.5:2 2.5 3|1.25:2|1.125:2|1.75:2 2.5 3|1.375:2.5|1.625:2.5|2:2 3 4|2.25:2.25 3 4|2.5:2.5 3 4 6|2.75:2.75 3.5 4|3:3 4 4.5 6|3.5:3.5 4.5|'
                            '0.75:1.5|4:4 5.5|4.5:6.75|5:7.5',
    ('aluminum', 'AL', 45): '1:1.5 2 3|1.5:2 2.5 3|1.25:2|1.125:2|1.75:2 2.5 3|1.375:2.5|1.625:2.5|2:2 3 4|2.5:2.5 3 4 6|2.25:2.25 3 4|2.75:2.75 3.5 4|3:3 4 4.5 6|3.5:3.5 4.5|'
                            '0.75:1.5|4:4 5.5|4.5:6.75|5:7.5',
    ('aluminum', 'AL', 180): '1:1.5 2 3 4|1.5:2 2.5 3|1.25:2|1.125:2|1.75:2 2.5 3|1.375:2.5|1.625:2.5|2:3 4|2.5:3 4 6|2.25:3 4|2.75:3.5 4|3:4 4.5 6|3.5:4.5|0.75:1.5|4:5.5|4.5:6.75|5:7.5',
}


def jmd():
    code = lambda v, n: ('%d' % int(v * 100 + 0.5)).zfill(n)                 # 2.375 -> 238, 6.75 -> 675
    for (mat, m, ang), rows in JMD.items():
        for r in rows.split('|'):
            od, clrs = r.split(':')
            od = float(od)
            for c in clrs.split():
                c = float(c)
                leg = 7.0 if od == 5 and c == 7.5 else 6.0
                wall = 0.12 if od == 5 and m == 'AL' else 0.065
                yield ('JMD Tubes', 'MB-%s-%s%s%s' % (m, code(od, 3), code(c, 3), ang), mat, od, wall, c, ang, leg, leg, 1)


def material(t):
    t = str(t).lower()
    if '304' in t: return '304 stainless'
    if '321' in t: return '321 stainless'
    if '316' in t or 'cast' in t: return None                                  # printed and cast elbows are not mandrel bends
    if 'mild' in t: return 'mild steel'
    if 'alum' in t or '6061' in t or '6063' in t: return 'aluminum'
    if 'ti' in t.split() or 'titan' in t: return 'titanium'
    if 'inc' in t: return 'inconel 625'
    return None


def catalog():
    s = open(PAGE, encoding='utf-8').read()
    rows = json.loads(gzip.decompress(base64.b64decode(re.search(r"const CATALOG_B64='([^']+)'", s).group(1))))
    for q in rows:
        if q.get('kind') == 'bend':
            yield q
    for ln in s.split('\n'):                                                   # the parts typed into the page, one a line
        if ln.startswith('{brand:') and "kind:'bend'" in ln:
            g = lambda k: (re.search(r"[,{]%s:('(?:[^'\\]|\\.)*'|\[[^\]]*\]|[^,}]+)" % k, ln) or [None, 'null'])[1]
            v = lambda k: g(k)[1:-1] if g(k)[:1] == "'" else json.loads(g(k))
            yield {k: v(k) for k in ('brand', 'pn', 'type', 'mat', 'od', 'wall', 'clr', 'angle', 'leg')}


def rows():
    out, seen = [], set()
    def add(r):
        k = (r[0], r[1], r[2], r[4])
        if k not in seen:
            seen.add(k)
            out.append(r)
    for r in jmd():
        add(r)
    for q in catalog():
        b = q['brand']
        if b == 'Ticon Industries' and re.match(r'301-\d{5}-8150$', str(q.get('pn'))) and not q.get('clr'):
            # Alucon, Ticon's aluminum line. Its pages give size and wall but no radius and no legs; the shops that sell the same part
            # numbers list every angle as 1.5D (tuningsupply.com, dynamicraceworks.com, vividracing.com, read 2026-12-24). Legs: not given
            add(('Alucon', str(q['pn']), 'aluminum', float(q['od']), float(q['wall']), 1.5 * q['od'], q['angle'], 0.0, 0.0, 0))
            continue
        if b.startswith('JMD') or not q.get('od') or not q.get('clr') or not isinstance(q.get('angle'), (int, float)) or not 10 <= q['angle'] <= 180:
            continue
        if any(w in str(q.get('type')).lower() for w in ('oval', 'donut', 'cast', 'pie', 'merge', 'weld', 'turbo')) or q['clr'] < 0.4 * q['od']:
            continue
        leg = q.get('legs') if q.get('legs') is not None else q.get('leg')
        if isinstance(leg, (int, float)):
            leg = [leg, leg]
        if 'no leg' in str(q.get('type')).lower():
            leg = [0, 0]
        known = 1 if isinstance(leg, list) and len(leg) == 2 and all(isinstance(v, (int, float)) for v in leg) else 0
        if not known and b == 'Stainless Bros' and q.get('type') == 'elbow w/ leg' and '304' in str(q['mat']):
            leg, known = [2, 2], 1             # its page does not say; the maker's own store listing gives a 2 in leg for the 304 elbows
        a, z = sorted(leg) if known else (0, 0)
        b = {'SPD Exhaust (Specialty Products Design)': 'SPD', 'Stainless Headers Mfg (RaceMufflers.com)': 'RaceMufflers', 'Stainless Headers Mfg': 'Stainless Headers',
             'HPS Performance': 'HPS'}.get(b, b)
        wall = 0 if isinstance(q.get('wall'), list) else q.get('wall') or 0     # SPD: one number, several walls to pick from
        for m in (q['mat'] if isinstance(q['mat'], list) else [q['mat']]):
            if material(m):
                add((b, str(q['pn']), material(m), float(q['od']), float(wall), float(q['clr']), q['angle'], float(a), float(z), known))
    return sorted(out, key=lambda r: (r[0] != 'JMD Tubes', r[0], r[2], r[3], r[5], r[6], r[1], r[4]))


def text():
    R = rows()
    return ('"""Mandrel bends on sale, for "Build mandrel tube". Made by tests/make_bendstock.py from the makers\' pages: do not edit.\n'
            '(maker, part number, material, OD, wall (0: not given), centerline radius, degrees, short leg, long leg, 1 if the legs are given), inches.\n'
            'Sizes change and sell out: check the maker\'s page before ordering."""\nROWS = [\n' + ''.join('    %r,\n' % (r,) for r in R) + ']\n')


JS = os.path.join(HERE, '..', '..', 'web', 'builder', 'bend_stock.js')


def js():
    """the same rows for the Builder tab, packed: makers and materials by number, "part number,OD,wall,radius,degrees,legs" as text"""
    R = rows()
    mk, mt = sorted(set(r[0] for r in R)), sorted(set(r[2] for r in R))
    g = lambda v: '%g' % v
    line = lambda r: ','.join([str(mk.index(r[0])), str(mt.index(r[2])), r[1].replace(',', ' '), g(r[3]), g(r[4]), g(r[5]), g(r[6])] + ([g(r[7]), g(r[8])] if r[9] else []))
    return ('/* Mandrel bends on sale, for the Builder: made by fusion-addin/tests/make_bendstock.py from the makers\' pages, the same rows as the\n'
            '   add-in\'s bendstock_data.py. maker, material, part number, OD, wall, centerline radius, degrees, short and long leg (inches; none: not given) */\n'
            '(function(root){const M=%s,T=%s,R=`%s`;root.SysBends={makers:M,rows:R.split("\\n").map(l=>{const c=l.split(",");return{maker:M[+c[0]],mat:T[+c[1]],pn:c[2],od:+c[3],wall:+c[4],clr:+c[5],angle:+c[6],a:+(c[7]||0),b:+(c[8]||0),known:c.length>7}})};if(typeof module!=="undefined"&&module.exports)module.exports=root.SysBends;})(typeof window!=="undefined"?window:globalThis);\n'
            % (json.dumps(mk), json.dumps(mt), '\n'.join(line(r) for r in R)))


if __name__ == '__main__':
    bad = False
    for out, t in ((OUT, text()), (JS, js())):
        if '--check' in sys.argv:
            same = os.path.exists(out) and open(out, encoding='utf-8').read() == t
            print(('PASS %s is up to date' if same else 'FAIL %s: run make_bendstock.py') % os.path.basename(out))
            bad |= not same
        else:
            open(out, 'w', encoding='utf-8', newline='\n').write(t)
            print(os.path.basename(out), len(t), 'bytes')
    sys.exit(bad)
