import json,sys,re,numpy as np,matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.path import Path
from matplotlib.patches import PathPatch
def col(c):
    m=re.match(r'rgba\(([^)]+)\)',c)
    if m:
        a=[float(v) for v in m[1].split(',')]; return (a[0]/255,a[1]/255,a[2]/255,a[3])
    return c
d=sys.argv[1]
for n in sys.argv[2:]:
    J=json.load(open(f'{d}/{n}.json')); w,h=J['w'],J['h']
    f=plt.figure(figsize=(w/100,h/100),dpi=100); a=f.add_axes([0,0,1,1]); a.set_xlim(0,w); a.set_ylim(h,0); a.axis('off')
    for z,o in enumerate(J['ops']):
        if o[0]=='all': a.add_patch(plt.Rectangle((0,0),w,h,color=col(o[1]),zorder=z))
        elif o[0]=='pic':
            _,i,pw,ph,x,y,q,s=o; im=np.fromfile(f'{d}/pic{i}.rgba',np.uint8).reshape(ph,pw,4)
            a.imshow(im,extent=(x,x+q,y+s,y),zorder=z,interpolation='antialiased',aspect='auto'); a.set_xlim(0,w); a.set_ylim(h,0)
        else:
            V=[];C=[]
            for p in o[2]:
                if p[0]<2: V.append(p[1:]);C.append(Path.MOVETO if p[0]==0 else Path.LINETO)
                elif p[0]==2: V.append((0,0));C.append(Path.CLOSEPOLY)
                elif p[0]==3:
                    t=np.linspace(0,2*np.pi,24); V+=[(p[1]+p[3]*np.cos(q),p[2]+p[3]*np.sin(q)) for q in t]; C+=[1]+[2]*23
            P=Path(V,C)
            if o[0]=='fill': a.add_patch(PathPatch(P,fc=col(o[1]),ec='none',zorder=z))
            else:
                ls='-' if not o[4] else (0,[v*72/100/(o[3]*72/100) for v in o[4]])
                a.add_patch(PathPatch(P,fc='none',ec=col(o[1]),lw=o[3]*.72,ls=ls,zorder=z,capstyle='round' if o[5]=='round' else 'butt',joinstyle='round'))
    f.savefig(f'{d}/{n}.png',dpi=100); plt.close(f)
