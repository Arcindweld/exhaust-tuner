#!/usr/bin/env python3
"""lobes.py - the tip pulse's energy against crank angle (24 bins of 30 degrees, mean 1), the model's averaged idle and its
sequence run, beside the RS 660 recording's order-part envelope kept in its bundled set (oEnv): how alike the twin's two
firings are.   python3 tools/sound/irregular/lobes.py CACHE.json"""
import json, sys, base64, numpy as np, re, os
C = json.load(open(sys.argv[1]))
dec = lambda s, t: np.frombuffer(base64.b64decode(s), dtype=t)
def env(ang, time, mdots):
    d = np.zeros(len(time))
    for m in mdots: d[1:] += np.diff(m) / np.diff(time)
    e = np.zeros(24); n = np.zeros(24); b = (np.mod(ang, 720) // 30).astype(int)
    np.add.at(e, b[1:], (d[1:] ** 2) * np.diff(time)); np.add.at(n, b[1:], np.diff(time))
    v = e / np.maximum(n, 1e-12); return v / v.mean()
R = C['idle']['rec']; a = dec(R['angle'], np.float64); t = dec(R['time'], np.float64)
E0 = env(a, t, [dec(o['mdot'], np.float32).astype(float) for o in R['outs']])
Q = C['seq']; g = dec(Q['raw']['g'], np.float64); tq = dec(Q['raw']['t'], np.float64)
E1 = env(g - Q['G0'], tq, [dec(o['mdot'], np.float32).astype(float) for o in Q['raw']['outs']])
html = open(os.path.join(os.path.dirname(__file__), '..', '..', '..', 'web', 'index.html'), encoding='utf-8').read()
sets = json.loads(re.search(r'const ENG_SETS=(\[.*?\]);\n', html).group(1)); rec = np.array(sets[0]['st'][0]['oEnv']); rec = rec / rec.mean()
def two(v):
    i = np.argsort(v)[::-1]; p = i[0]; q = next(j for j in i[1:] if min(abs(j - p), 24 - abs(j - p)) >= 4)
    return (int(p * 30), round(float(v[p]), 2)), (int(q * 30), round(float(v[q]), 2)), round(float(min(v[p], v[q]) / max(v[p], v[q])), 2), int((q - p) % 24 * 30)
for k, v in (('model averaged idle', E0), ('model sequence run', E1), ('recording order part (oEnv)', rec)):
    print('%-30s' % k, ' '.join('%.2f' % x for x in v), '| two lobes', two(v))
