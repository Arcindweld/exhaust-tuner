#!/usr/bin/env python3
"""putsets.py (round 4) - writes englearn.js's bundled sets ("all") into web/index.html's ENG_SETS line (statistics only).
    python3 tools/sound/round4/putsets.py SETS.json
"""
import json, re, sys
d = json.load(open(sys.argv[1]))
sets = [d[k]['all'] for k in ('rs660', 'outback')]
txt = json.dumps(sets, separators=(',', ':'), ensure_ascii=False)
p = 'web/index.html'; s = open(p, encoding='utf-8').read()
s2, n = re.subn(r'^const ENG_SETS=\[.*\];$', lambda m: 'const ENG_SETS=' + txt + ';', s, flags=re.M)
assert n == 1, n
open(p, 'w', encoding='utf-8').write(s2); print('ENG_SETS', len(txt), 'bytes')
