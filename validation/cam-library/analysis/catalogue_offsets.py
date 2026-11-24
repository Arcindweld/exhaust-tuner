#!/usr/bin/env python3
"""Seat-to-0.050 in duration offsets by cam type, from a maker catalogue's spec tables.

Input: the text of a cam catalogue made with `pdftotext -layout` (the catalogue itself is NOT kept in the repo;
see ../README.md for which catalogue and where it was downloaded). Output: per-type statistics on stdout as CSV,
and optionally the parsed rows to a scratch file (never committed: that would copy the maker's table).

For each cam row the catalogue gives advertised (seat) duration and duration at 0.050 in tappet lift, intake and
exhaust. With a symmetric lobe the opening event moves by half the duration difference:
    EVO_seat - EVO_050 = (adv_ex - dur050_ex) / 2        (crank degrees)
The same holds for IVO, IVC and EVC on their own lobe. Asymmetric lobes put more of the difference on one flank;
check_asymmetry.py measures that from cards that give the events on both bases.

Usage: python3 -I catalogue_offsets.py <catalogue.txt> <maker-label> [rows_out.csv]
"""
import csv, re, statistics, sys

ROW = re.compile(r'(Hyd|\.\d{3}"?)\s+(Hyd|\.\d{3}"?)\s+(\.\d{3})\s+(\.\d{3})\s+(\d{3})\s+(\d{3})\s+(\d{3})\s+(\d{3})\s+(\d{3}(?:\.\d)?)\s*$')
TYPE = re.compile(r'^\s+(HYDRAULIC FLAT TAPPET|HYDRAULIC ROLLER FOLLOWER|HYDRAULIC ROLLER|HYDRAULIC FOLLOWER|'
                  r'MECHANICAL FLAT TAPPET|MECHANICAL ROLLER FOLLOWER|MECHANICAL ROLLER|MECHANICAL FOLLOWER)\s*$')
FAMILY = re.compile(r'^\s{2,}([A-Z][A-Z0-9 /&.,\'()-]{6,}?\s(?:19|20)\d\d-?\d*[^a-z]*)$')
TYPE_KEY = {'HYDRAULIC FLAT TAPPET': 'hydraulic flat tappet', 'HYDRAULIC ROLLER': 'hydraulic roller',
            'MECHANICAL FLAT TAPPET': 'solid flat tappet', 'MECHANICAL ROLLER': 'solid roller',
            'HYDRAULIC FOLLOWER': 'OHC hydraulic follower', 'HYDRAULIC ROLLER FOLLOWER': 'OHC hydraulic roller follower',
            'MECHANICAL FOLLOWER': 'OHC solid follower', 'MECHANICAL ROLLER FOLLOWER': 'OHC solid roller follower'}


PART = re.compile(r'(?<![\d.-])(\d{6,9})(?![\d.-])')
RPM = re.compile(r'(?<![\d.])(\d{3,4})-(\d{4})(?![\d.])')


def near(lines, i, rx, back, fwd, lo=0, hi=None):
    for d in sorted(range(-back, fwd + 1), key=abs):
        j = i + d
        if 0 <= j < len(lines):
            seg = lines[j][lo:hi]
            m = rx.search(seg)
            if m:
                return m
    return None


def parse(path):
    rows, typ, fam = [], None, None
    lines = open(path, encoding='utf-8', errors='replace').read().split('\n')
    for i, line in enumerate(lines):
        m = TYPE.match(line)
        if m:
            typ = TYPE_KEY[m.group(1)]
            continue
        f = FAMILY.match(line)
        if f and not ROW.search(line):
            fam = re.sub(r'\s{2,}', ' ', f.group(1)).strip()
        r = ROW.search(line)
        if r and typ:
            ai, ae, d5i, d5e = (int(r.group(i)) for i in (5, 6, 7, 8))
            # sanity: advertised must exceed 0.050 in duration by a plausible margin
            if not (20 <= ai - d5i <= 110 and 20 <= ae - d5e <= 110):
                continue
            # the valve-setting column overrides a section header that the layout put out of order
            t = typ
            if r.group(1) != 'Hyd' and t.startswith('hydraulic'):
                t = 'solid' + t[len('hydraulic'):]
            elif r.group(1) == 'Hyd' and t.startswith('solid'):
                t = 'hydraulic' + t[len('solid'):]
            elif r.group(1) != 'Hyd' and t.startswith('OHC hydraulic'):
                t = t.replace('hydraulic', 'solid')
            pm = near(lines, i, PART, 2, 0, 80, 130)
            rm = near(lines, i, RPM, 2, 2, 0, 60)
            rows.append(dict(family=fam, type=t, part=pm.group(1) if pm else '',
                             rpm=(rm.group(1) + '-' + rm.group(2)) if rm else '', set_in=r.group(1), set_ex=r.group(2), lift_in=float(r.group(3)),
                             lift_ex=float(r.group(4)), adv_in=ai, adv_ex=ae, d050_in=d5i, d050_ex=d5e,
                             lsa=float(r.group(9)), off_in=(ai - d5i) / 2, off_ex=(ae - d5e) / 2))
    return rows


def stats(vals):
    v = sorted(vals)
    n = len(v)
    q = lambda p: v[min(n - 1, max(0, int(round(p * (n - 1)))))]
    return n, statistics.median(v), q(0.10), q(0.90), v[0], v[-1]


def main():
    path, maker = sys.argv[1], sys.argv[2]
    rows = parse(path)
    if len(sys.argv) > 3:
        with open(sys.argv[3], 'w', newline='') as fh:
            w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
            w.writeheader(); w.writerows(rows)
    w = csv.writer(sys.stdout)
    w.writerow(['maker', 'cam_type', 'side', 'n', 'median_deg', 'p10_deg', 'p90_deg', 'min_deg', 'max_deg'])
    types = sorted({r['type'] for r in rows})
    for t in types + ['all']:
        sel = [r for r in rows if t == 'all' or r['type'] == t]
        for side in ('ex', 'in'):
            n, med, p10, p90, lo, hi = stats([r['off_' + side] for r in sel])
            w.writerow([maker, t, side, n, med, p10, p90, lo, hi])


if __name__ == '__main__':
    main()
