import json, sys, numpy as np
from collections import defaultdict
# ilstat.py IL.json [IL2.json ...]: octave-band medians of the present orders (within 20 dB of each run's strongest) of the
# wave model's insertion loss against the transfer matrices (constant-velocity and anechoic source), the side volumes' gas
# as round two took it (the tip gas: tmVel/tmAn) and as round three's solver holds it (their shell temperature:
# tmVelTw/tmAnTw, when present). "off" is the distance to the nearer source model.
for fn in sys.argv[1:]:
  d=json.load(open(fn)); rows=d['rows']; print('==', fn)
  top=defaultdict(lambda:-1e9)
  for r in rows: top[(r['key'],r['rpm'])]=max(top[(r['key'],r['rpm'])],r['lvl'])
  keys=d.get('keys') or sorted(set(r['key'] for r in rows))
  for key in keys:
    R=[r for r in rows if r['key']==key and r['lvl']>top[(key,r['rpm'])]-20]
    if not R: continue
    edges=[40,80,160,320,640,1280]
    print(key,'orders',len(R),'tip gas %d-%d K'%(min(r['Tg'] for r in R),max(r['Tg'] for r in R)) if 'Tg' in R[0] else '')
    for a,b in zip(edges[:-1],edges[1:]):
      S=[r for r in R if a<=r['f']<b]
      if len(S)<2: continue
      m=lambda k: float(np.median([r[k] for r in S]))
      line='  %4d-%4d Hz n=%2d  wave %6.1f | TM tip gas: vel %6.1f an %6.1f off %4.1f'%(a,b,len(S),m('wave'),m('tmVel'),m('tmAn'),min(abs(m('wave')-m('tmVel')),abs(m('wave')-m('tmAn'))))
      if 'tmVelTw' in S[0]: line+=' | TM shell gas: vel %6.1f an %6.1f off %4.1f'%(m('tmVelTw'),m('tmAnTw'),min(abs(m('wave')-m('tmVelTw')),abs(m('wave')-m('tmAnTw'))))
      print(line)
