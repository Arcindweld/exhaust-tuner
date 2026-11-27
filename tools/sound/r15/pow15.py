# pow15.py (round fifteen, item 2) - the 660 twin's power at full throttle, through its played line against its open 2-into-1, after the
# collector node's choke. Open: twin15.js (results/twin15_20.json, 20 mm cells, the mean IMEP of the last 10 cycles, 659 cc) at
# 8,500 to 9,500 RPM; above 9,500 round thirteen's open runs (tools/sound/r13/results/twin13_choke.json), which never reach the
# choked branch (twin15: none at 9,500; guard15: the open 2-into-1 at 10,000 RPM bit-identical). Through the line: round thirteen's
# (guard15 lists whether those runs moved).   python3 tools/sound/r15/pow15.py > tools/sound/r15/results/pow15.txt
import json, os
H = os.path.dirname(os.path.abspath(__file__))
t15 = {r['rpm']: r for r in json.load(open(os.path.join(H, 'results', 'twin15_20.json')))['rows']}
t13 = json.load(open(os.path.join(H, '..', 'r13', 'results', 'twin13_choke.json')))['rows']
line = {r['rpm']: r for r in t13 if r['spec'] == 'specSys'}; open13 = {r['rpm']: r for r in t13 if r['spec'] == 'spec'}
print('RPM | through the line kW (hp), round 13 | open 2-into-1 now kW (hp), IMEP spread | open, round 13 kW (spread)')
for rpm in sorted(set(line) | set(t15)):
    L = line.get(rpm); o = t15.get(rpm); p = open13.get(rpm)
    if o:
        last = o['imep_bar'][-10:]; mu = sum(last) / len(last); kw = mu * 1e5 * 659e-6 * rpm / 120 / 1000; now = '%.1f (%.1f), %.2f %%' % (kw, kw / 0.7457, o['spread10_pct'])
    elif p: now = '%.1f (%.1f), not rerun (no choked node)' % (p['kW_last10'], p['kW_last10'] / 0.7457)
    else: now = '-'
    print('%d | %s | %s | %s' % (rpm, '%.1f (%.1f)' % (L['kW_last10'], L['kW_last10'] / 0.7457) if L else '-', now, '%.1f (%.1f %%)' % (p['kW_last10'], p['imepSpread_pct']) if p else '-'))
