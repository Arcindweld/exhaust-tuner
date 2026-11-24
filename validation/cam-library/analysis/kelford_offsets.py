#!/usr/bin/env python3
"""Advertised-to-1 mm (OHC) and advertised-to-0.050 in (pushrod) duration offsets from the Kelford Cams 2020 catalogue.

Input: `pdftotext -layout` text of Kelford Cams "Catalogue 2020 global" (not kept in the repo; URL in ../README.md).
Kelford quotes OHC cams as advertised duration at 0.1 mm valve lift and duration at 1 mm valve lift, and pushrod cams
as advertised at 0.006 in cam lift and duration at 0.050 in cam lift (the table headers say so).
For a symmetric lobe the opening point moves by half the duration difference:
    EVO_adv - EVO_1mm = (adv_ex - d1mm_ex) / 2.
Prints per-section and per-basis statistics; optional row dump to a scratch file (not committed).
Usage: python3 -I kelford_offsets.py <k.txt> [rows_out.csv]
"""
import csv, re, statistics, sys

SECTIONS = ['Chevrolet 262-400ci', 'Chevrolet LS Series', 'Chrysler Hemi 245', 'Ford 109E', 'Ford 1.6 & 2.0L SOHC', 'Ford AU Falcon',
            'Ford Barra', 'Ford Cleveland', 'Ford Cosworth BDA', 'Ford Cosworth YB', 'Ford Duratec', 'Ford EcoBoost 3.5 Litre (Gen 1)',
            'Ford 3.5 Litre Ecoboost V6 Generation 2', 'Ford Essex', 'Falcon X/Flow', 'Lotus 4 Cylinder', 'Ford Windsor 221', 'Ford Windsor 351',
            'Ford Zetec', 'Holden 179', 'Holden 253', 'Holden EFI 304', 'Honda B16A/B18C', 'Honda B18A1', 'Honda H22A', 'Honda K20A',
            'Mazda B6', 'Mazda MZR 2.0L', 'Mazda MZR 2.3L', 'Mitsubishi 4G63 VR4 Evo 1-3', 'Mitsubishi 4G63 Evo 4-7', 'Mitsubishi 4G63 Evo 8',
            'Mitsubishi 4G63 Evo 9', 'Mitsubishi 4B11', 'Nissan / Datsun L14', 'Datsun L20-28', 'Nissan KA24', 'Nissan RB20-25DE',
            'Nissan R33 GTS25T', 'Nissan R34 GTT', 'Nissan RB26DETT', 'Nissan SR16-20VE', 'Nissan RB30', 'Nissan SR20-DET GTi-R',
            'Nissan SR20-DET Non-NVCS', 'Nissan SR20-DET NVCS', 'Nissan TB48', 'Nissan VK56DE', 'Nissan VQ35DE Gen 1', 'Nissan VQ35DE REV UP',
            'Nissan VR38DETT', 'Rover 3.5L', 'Subaru EJ20 WRX STi Non-AVCS', 'Subaru EJ20 WRX STI with AVCS', 'Subaru EJ25', 'Subaru EJ257B',
            'Toyota 1FZ', 'Toyota 1JZ', 'Toyota / Lexus 1UZ-FE-3UZ', 'Toyota / Lexus 1UZ-FE 4.0L', 'Toyota Supra Mk 5 B58', 'Toyota 2AZ',
            'Toyota 2JZ', 'Toyota 3RZ', 'Toyota 3S-GE/GTE Gen 2', 'Toyota 3S-GE/GTE Gen 3', 'Toyota 3S-GTE Gen 4', 'Toyota 4A-GE 16V',
            'Toyota 4A-GE 20V']
MM = re.compile(r'(?<!\d)(\d{3})\s+(\d{3})\s+(\d{3})\s+(\d{3})\s+(\d{1,2}\.\d{1,2})\s?mm\s+(\d{1,2}\.\d{1,2})\s?mm')
MM1 = re.compile(r'(?<!\d)(\d{3})\s+(\d{3})\s+(\d{3})\s+(\d{3})\s+(\d{1,2}\.\d{1,2})\s?mm(?!\s+\d{1,2}\.\d)')
IN = re.compile(r'(?<!\d)(\d{3})\s+(\d{3})\s+(\d{3})\s+(\d{3})\s+(0?\.\d{3})"\s+(0?\.\d{3})"')


def parse(path):
    L = open(path, encoding='utf-8', errors='replace').read().split('\n')
    rows, sec, hdr = [], None, ''
    for i, l in enumerate(L):
        s = l.strip()
        if len(s) < 80:
            for n in SECTIONS:
                if s.startswith(n) and not s.startswith('Matching'):
                    sec = n
        if l.lstrip().startswith('Camshaft') or l.lstrip().startswith('Part No'):
            hdr = ' '.join(L[max(0, i - 2):i + 3])   # header block: the lines around 'Camshaft' / 'Part No'
        for rx, unit in ((MM, 'mm'), (IN, 'in')):
            m = rx.search(l)
            if not m:
                continue
            ai, ae, di, de = (int(m.group(k)) for k in (1, 2, 3, 4))
            if unit == 'mm' and '1mm' not in hdr.replace(' ', ''):
                continue
            if unit == 'in' and '.050' not in hdr:
                continue
            if not (10 <= ai - di <= 90 and 10 <= ae - de <= 90):
                continue
            h = hdr.replace(' ', '')
            adv_in = '0.004' if '.004' in h else '0.010' if '.010' in h else '0.006' if '.006' in h else 'not stated'
            adv_mm = '0.1mm' if '0.1mm' in h else 'not stated (Kelford OHC convention 0.1mm)'
            rows.append(dict(section=sec, basis=('adv@%s-valve vs 1mm-valve' % adv_mm) if unit == 'mm' else ('adv@%sin vs 0.050in cam lift' % adv_in),
                             adv_in=ai, adv_ex=ae, d_in=di, d_ex=de, lift_in=m.group(5), lift_ex=m.group(6),
                             off_in=(ai - di) / 2, off_ex=(ae - de) / 2, line=i + 1))
            break
    return rows


def st(v):
    v = sorted(v); n = len(v)
    q = lambda p: v[min(n - 1, max(0, int(round(p * (n - 1)))))]
    return n, statistics.median(v), q(.1), q(.9), v[0], v[-1]


if __name__ == '__main__':
    rows = parse(sys.argv[1])
    if len(sys.argv) > 2:
        with open(sys.argv[2], 'w', newline='') as fh:
            w = csv.DictWriter(fh, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
    w = csv.writer(sys.stdout)
    w.writerow(['maker', 'group', 'basis', 'side', 'n', 'median_deg', 'p10_deg', 'p90_deg', 'min_deg', 'max_deg'])
    for b in sorted({r['basis'] for r in rows}):
        sel = [r for r in rows if r['basis'] == b]
        for side in ('ex', 'in'):
            w.writerow(['Kelford 2020', 'all', b, side, *st([r['off_' + side] for r in sel])])
        for sec in sorted({r['section'] or '?' for r in sel}):
            ss = [r for r in sel if (r['section'] or '?') == sec]
            w.writerow(['Kelford 2020', sec, b, 'ex', *st([r['off_ex'] for r in ss])])
