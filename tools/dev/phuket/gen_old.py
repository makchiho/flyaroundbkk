# old.json (rows of quadrilaterals, front corners first) from the outlines rows.py finds; the numbers went into js/th/phuket-old-town/plan.js
import sys, io, contextlib, numpy as np, json
sys.path.insert(0,'.')
import rows as R
from shapely.geometry import LineString, Point
B=R.B
def pick(line,side):
    with contextlib.redirect_stdout(io.StringIO()): return R.row('',line,side)
N=[i for i in pick(R.T,1)]; S_=[i for i in pick(R.T,-1)]
W=[130,131,132,135,136,137,138,139]; E=[51,47,46,49]
def quad(i,line):
    P=np.array(B[i].exterior.coords)[:-1]; L=LineString(line); n=len(P); best=None
    for k in range(n):
        a,b=P[k],P[(k+1)%n]; m=(a+b)/2
        if np.hypot(*(b-a))<2.5: continue
        s=L.project(Point(*m)); q=L.interpolate(s); r=L.interpolate(min(L.length,s+.5)); r0=L.interpolate(max(0,s-.5))
        t=np.array([r.x-r0.x,r.y-r0.y]); t/=np.hypot(*t); al=abs(np.dot((b-a)/np.hypot(*(b-a)),t))
        if al<0.9: continue
        d=L.distance(Point(*m))
        if best is None or d<best[0]: best=(d,k,t,m,np.array([q.x,q.y]))
    d,k,t,m,q=best; a,b=P[k],P[(k+1)%n]; out=(q-m)/np.hypot(*(q-m))
    # right as seen from the street, looking at the house: view dir = -out; right = (-(-out)z ...)
    v=-out; right=np.array([-v[1],v[0]])  # x east, z south: right of north (0,-1) is (1,0)
    if np.dot(b-a,right)<0: a,b=b,a
    rest=[p for j,p in enumerate(P) if j not in(k,(k+1)%n)]
    u=(b-a)/np.hypot(*(b-a)); far=max(np.dot(p-a,v) for p in rest)
    back=[p for p in rest if np.dot(p-a,v)>0.75*far] if len(rest)>2 else rest
    bl=min(back,key=lambda p:np.dot(p-a,u)); br=max(back,key=lambda p:np.dot(p-a,u))
    return [a.copy(),b.copy(),br.copy(),bl.copy()]
def make(name,ids,line,order):
    Q=[quad(i,line) for i in ids]
    # left to right as seen from the street
    c=[(q[0]+q[1])/2 for q in Q]; u=Q[0][1]-Q[0][0]; key=[np.dot(x,u) for x in c]; o=np.argsort(key); Q=[Q[j] for j in o]; ids=[ids[j] for j in o]
    gaps=[]
    for a,b in zip(Q,Q[1:]):
        g=np.hypot(*(b[0]-a[1])); along=np.dot(b[0]-a[1],a[1]-a[0])/np.hypot(*(a[1]-a[0]))
        gaps.append(along)
        if along<3.0:
            ua=(a[1]-a[0])/np.hypot(*(a[1]-a[0])); a[1]=a[1]+ua*along/2; ub=(b[1]-b[0])/np.hypot(*(b[1]-b[0])); b[0]=b[0]-ub*along/2
            gb=np.dot(b[3]-a[2],ua)
            if -2.5<gb<5: a[2]=a[2]+ua*gb/2; b[3]=b[3]-ub*gb/2
    out=[]
    for k,(i,q) in enumerate(zip(ids,Q)):
        w=np.hypot(*(q[1]-q[0])); n=1 if w<9.3 else 2 if w<14.2 else 3 if w<19 else round(w/5)
        ol=k==0 or gaps[k-1]>=3.0; or_=k==len(Q)-1 or gaps[k]>=3.0
        for j in range(n):
            f=lambda a,b,t:a+(b-a)*t
            r=[f(q[0],q[1],j/n),f(q[0],q[1],(j+1)/n),f(q[3],q[2],(j+1)/n),f(q[3],q[2],j/n)]
            out.append((i,r,int(ol and j==0)+2*int(or_ and j==n-1),w/n))
    print('//',name,len(out),'gaps',[round(float(g),1) for g in gaps if g>1.2],file=sys.stderr)
    return name,out
rows=[make('north',N,R.T,1),make('south',S_,R.T,-1),make('west',W,R.R,1),make('east',E,R.R,-1)]
J={}
for name,out in rows:
    J[name]=[[round(float(v),1) for p in r for v in p]+[o] for i,r,o,w in out]
    print(name,[ (i,round(w,1)) for i,r,o,w in out],file=sys.stderr)
print('// Outlines of the real houses (open map, June 2025 and later): front left, front right, back right, back left as seen from the street, x z each,')
json.dump(J,open('old.json','w'))
