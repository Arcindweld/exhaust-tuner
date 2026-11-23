"""Source audit pass 2 (2026-11-23): statistics the repo's verified preset data already holds, for the Quick defaults.

Reads validation/preset-data/presets_verified.json and writes, next to this script:
  pass2_torque_ratio.csv  torque-peak RPM / peak-power RPM per engine (first rating of each record)
  pass2_bmep.csv          brake mean effective pressure at peak power, bar (4-stroke: P * 2 * 60 / (Vd * rpm))
and prints the distribution by class. Class is from the record id (boosted / bike / rotary keyword lists below):
a judgement, listed in the CSV so it can be checked. Duplicate records (-p2, -p3) are counted once.
Run: python3 -I validation/source-audit/pass2_stats.py
"""
import csv, json, os, re, statistics as st, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'preset-data', 'presets_verified.json')
BOOST = re.compile(r'ecoboost|n54|n55|s55|s58|b58|gte|lt4|62-sc|9a2|fa20dit|fa24f|ej257|ej255|vr38|sr20det|l15b7|g16e|tfsi|ea888|evora|ls9|1jz')
BIKE = re.compile(r'aprilia|duc-|kaw-|yam-|crf|ktm-|r1250|s1000rr|tri-|re-650|hd-|suz-|cbr|cbx')
ROT = re.compile(r'renesis|13b')


def nums(x):
    if isinstance(x, dict):
        x = x.get('v')
    if isinstance(x, (int, float)):
        return [float(x)]
    if isinstance(x, str):
        return [float(s.replace(',', '')) for s in re.findall(r'\d[\d,]*(?:\.\d+)?', x)]
    return []


def cls_of(i):
    return 'bike' if BIKE.search(i) else 'rotary' if ROT.search(i) else ('car-boosted' if BOOST.search(i) else 'car-NA')


def first_rating(e):
    R = e.get('rated')
    if not R:
        return None
    if isinstance(R, dict):
        R = R.get('v', R)
    if isinstance(R, dict):
        R = [R]
    r = R[0]
    if isinstance(r, dict) and isinstance(r.get('v'), dict):
        r = r['v']
    return r if isinstance(r, dict) else None


def summary(rows, key):
    out = {}
    for c in ('car-NA', 'car-boosted', 'bike', 'rotary'):
        v = sorted(r[key] for r in rows if r['class'] == c)
        if v:
            q = lambda p: v[int(round(p * (len(v) - 1)))]
            out[c] = (len(v), st.median(v), q(0.1), q(0.9), v[0], v[-1])
    return out


def main():
    d = json.load(open(SRC))
    tr, bm, seen_t, seen_b = [], [], set(), set()
    for e in d['engines']:
        base = re.sub(r'-p\d$', '', e['id'])
        r = first_rating(e)
        if not r:
            continue
        c = cls_of(e['id'])
        hp_rpm = [x for x in nums(r.get('hp_rpm') or r.get('ps_rpm') or r.get('kw_rpm')) if x > 1000]
        tq_rpm = [x for x in nums(r.get('lbft_rpm') or r.get('nm_rpm')) if x > 500]
        if hp_rpm and tq_rpm and base not in seen_t:
            seen_t.add(base)
            P, lo, hi = max(hp_rpm), min(tq_rpm), max(tq_rpm)
            tr.append({'id': base, 'class': c, 'power_rpm': P, 'torque_rpm_lo': lo, 'torque_rpm_hi': hi,
                       'plateau': int(hi > lo), 'ratio_lo': round(lo / P, 3), 'ratio_mid': round((lo + hi) / 2 / P, 3)})
        g = e.get('geometry', {})
        cc = (nums(g.get('cc_stated')) or nums(g.get('cc_geometric')) or [None])[0]
        hp = (nums(r.get('hp')) or [None])[0]
        if hp is None and nums(r.get('ps')):
            hp = nums(r.get('ps'))[0] * 0.98632
        if hp is None and nums(r.get('kw')):
            hp = nums(r.get('kw'))[0] / 0.7457
        if cc and hp and hp_rpm and base not in seen_b and c != 'rotary':
            seen_b.add(base)
            bmep = hp * 745.7 * 2 * 60 / (cc * 1e-6 * max(hp_rpm)) / 1e5
            bm.append({'id': base, 'class': c, 'hp': round(hp, 1), 'hp_rpm': max(hp_rpm), 'cc': cc, 'bmep_bar': round(bmep, 2)})
    for name, rows in (('pass2_torque_ratio.csv', tr), ('pass2_bmep.csv', bm)):
        with open(os.path.join(HERE, name), 'w', newline='') as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0].keys()), lineterminator='\n')
            w.writeheader()
            w.writerows(rows)
    for key, rows in (('ratio_mid', tr), ('ratio_lo', tr), ('bmep_bar', bm)):
        for c, s in summary(rows, key).items():
            print('%-10s %-12s n=%2d median %.3f p10 %.3f p90 %.3f min %.3f max %.3f' % ((key, c) + s))


if __name__ == '__main__':
    sys.exit(main())
