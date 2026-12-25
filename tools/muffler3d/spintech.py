#!/usr/bin/env python3
"""spintech.py - a first look at a Spintech-style muffler in 3-D, still gas (docs/MUFFLER_3D_1_2026-12-25.md). Needs gmsh and the built
program. NOT a model of the real part: see the comment on the sizes."""
# Spintech 3331 trial: 4 x 8.5 x 13 in case, 2.5 in pipes on the centre line, spiral traps full height. EVERY inside size is an estimate:
# trap 3 in across, sheet bent a little over a turn, entrance slot and vents as read off the cutaway in November.
import json, math, os, subprocess, tempfile
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'rust', 'et_fem', 'target', 'release', 'exhaust-tuner-fem')
TMP = tempfile.TemporaryDirectory()
T = lambda n: os.path.join(TMP.name, n)
W,H,L,dp,lp=.2159,.1016,.3302,.0603,.06
def geo(rows,R=.036,slot=.0544,sheet=.0015,vent=0.0,h=.02,zs=(.075,.165,.255),off=None,face=1):
    off=off if off is not None else W/2-R-.008
    g=f'''SetFactory("OpenCASCADE");
Box(1)={{-{W/2},-{H/2},0,{W},{H},{L}}};
Cylinder(2)={{0,0,-{lp},0,0,{lp},{dp/2}}}; Cylinder(3)={{0,0,{L},0,0,{lp},{dp/2}}};
'''
    n=10;t=[]
    gap=2*math.asin(min(.99,slot/2/R))           # the slot's opening angle
    for r in range(rows):
        sx=1 if r==0 else -1
        for z in zs:
            # a C of sheet, full height, its slot turned to the stream (towards the centre line, a little upstream)
            c=math.atan2(-.5*face,-sx)            # direction of the slot from the trap's centre, in x-z
            a0,a1=c+gap/2,c+2*math.pi-gap/2
            # vents: a second opening of the stated width in the back, to the case wall side
            arcs=[(a0,a1)]
            if vent>0:
                v=2*math.asin(min(.99,vent/2/R)); b=c+math.pi; arcs=[(a0,b-v/2),(b+v/2,a1)]
            for (p,q) in arcs:
                pts=[]
                N=max(4,int((q-p)/.35))
                def P(rad,a): return f'{sx*off+rad*math.cos(a)},{-H/2},{z+rad*math.sin(a)}'
                b=1000*n;
                g+=f'Point({b})={{{sx*off},{-H/2},{z}}};\n'
                ids=[]
                m=(p+q)/2
                for k,(rad,a) in enumerate([(R,p),(R,m),(R,q),(R-sheet,q),(R-sheet,m),(R-sheet,p)]): g+=f'Point({b+1+k})={{{P(rad,a)}}};\n'
                # arcs under half a turn each are split at a quarter
                def arc(i,A,Bp,rad,x,y):
                    k=max(1,math.ceil(abs(y-x)/2.6)); out=[];last=A
                    for j in range(1,k+1):
                        if j==k: nx=Bp
                        else:
                            nx=b+20+10*i+j; ang=x+(y-x)*j/k; out.append(f'Point({nx})={{{P(rad,ang)}}};')
                        out.append(f'Circle({b+20+10*i+j})={{{last},{b},{nx}}};'); last=nx
                    return out,[b+20+10*i+j for j in range(1,k+1)]
                ls=[]
                for i,(A,Bp,rad,x,y) in enumerate([(b+1,b+2,R,p,m),(b+2,b+3,R,m,q),(b+4,b+5,R-sheet,q,m),(b+5,b+6,R-sheet,m,p)]):
                    o,l=arc(i,A,Bp,rad,x,y); g+='\n'.join(o)+'\n'; ls.append(l)
                g+=f'Line({b+70})={{{b+3},{b+4}}}; Line({b+71})={{{b+6},{b+1}}};\n'
                loop=ls[0]+ls[1]+[b+70]+ls[2]+ls[3]+[b+71]
                g+=f'Curve Loop({b})={{{",".join(map(str,loop))}}}; Plane Surface({b})={{{b}}};\ne{n}()=Extrude{{0,{H},0}}{{Surface{{{b}}};}};\n'
                t.append(f'e{n}(1)'); n+=1
    if t: g+=f'c()=BooleanDifference{{Volume{{1}};Delete;}}{{Volume{{{",".join(t)}}};Delete;}};\n'
    else: g+='c()={1};\n'
    g+=f'''v()=BooleanFragments{{Volume{{c()}};Delete;}}{{Volume{{2,3}};Delete;}};
Printf("volumes %g",#v());
Physical Volume("case")={{c()}}; Physical Volume("in")={{2}}; Physical Volume("out")={{3}};
e=1e-5; Physical Surface("port1")=Surface In BoundingBox{{-1,-1,-{lp}-e,1,1,-{lp}+e}}; Physical Surface("port2")=Surface In BoundingBox{{-1,-1,{L+lp}-e,1,1,{L+lp}+e}};
Mesh.MeshSizeMax={h}; Mesh.MeshSizeFromCurvature=10; Mesh.ElementOrder=2; Mesh.HighOrderOptimize=1; Mesh.MshFileVersion=2.2;
'''
    return g
def solve(name,f,c=495.,**k):
    open(T('sp.geo'),'w').write(geo(**k)); o=subprocess.run(['gmsh','-3',T('sp.geo'),'-o',T('sp.msh'),'-v','2'],capture_output=True,text=True).stdout
    if 'Error' in o: print(name,o[-400:]); return None
    rho=.348*1000/ (c*c/(1.4*287))
    json.dump(dict(gas=dict(c=c,rho=rho),open=[['case','in'],['case','out']],ports=[dict(name='port1',pipe=lp),dict(name='port2',pipe=lp)],freqs=f),open(T('sp.json'),'w'))
    r=subprocess.run([B,T('sp.json'),'--mesh',T('sp.msh')],capture_output=True,text=True)
    if r.returncode: print(name,r.stderr[-300:]); return None
    r=json.loads(r.stdout); return r
if __name__=='__main__':
    f=list(range(50,3001,50))
    def band(r,a,b): v=[10**(-p['tl']/10) for p in r['points'] if a<=p['f']<b]; return -10*math.log10(sum(v)/len(v))
    bands=[(88,177),(177,354),(354,707),(707,1414),(1414,2828)]
    print('gas c 495 m/s (about 330 C); octave TL dB at 125 250 500 1k 2k')
    for n,k in [('empty',dict(rows=0)),('3 traps, one row',dict(rows=1)),('6 traps, two rows',dict(rows=2)),('6 traps, finer mesh',dict(rows=2,h=.013)),('6 + vents 45 mm',dict(rows=2,vent=.045)),('6, slots facing back',dict(rows=2,face=-1)),('6, slot 35 mm',dict(rows=2,slot=.035))]:
        r=solve(n,f,**k)
        if r: print('%-22s'%n,r['unknowns'],'case L %.2f'%(r['volumes_m3']['case']*1000),[round(band(r,*b),1) for b in bands],r['notes'][:1],flush=True)
