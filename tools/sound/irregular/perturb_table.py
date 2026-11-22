import json,sys
d=json.load(open(sys.argv[1]))
print(d['which'],d['load'],d['rpm'],'rpm, manifold',d['pIn'],'Pa, base IMEP %.3f bar, pEvo %.3f bar, T_EVO %.0f K, trapped %.3e kg, residual %.3f'%(d['base']['imep']/1e5,d['base']['pEvo']/1e5,d['base']['tEvo'],d['base']['mTrap'],d['base']['resid']))
print('centres',[round(c) for c in d['centres']],'evo',round(d['evo']),'phases',d['phases'])
for r in d['rows']:
    c={q['i']:q for q in r['cyl']}
    tip=r['tip']
    print('%-30s'%r['name'], ' | '.join('c%+d IMEP %s%% pEVO %s%% dT_EVO %s K m %s%% dxb %s xEx %s'%(i,c[i]['imep'],c[i]['pEvo'],c[i]['tEvo'],c[i]['mTrap'],c[i]['resid'],c[i]['xEx']) for i in (0,1,2) if i in c))
    print('%-30s'%'  own pulse','energy %+.1f%% (amplitude %+.1f%%) at %d deg; next 720 deg %+.1f%%'%(r['own'],r['ownAmp'],r['at'],r['next720']))
    if 0: print('%-30s'%'  tip windows', ' '.join('%d:%s%+.1f'%(t['at'],'AB'[t['cylOrder']] if t['cylOrder']<2 else str(t['cylOrder']),t['pct']) for t in tip if abs(t['pct'])>=0.5 or True))
