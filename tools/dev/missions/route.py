import os,sys
W=os.path.dirname(os.path.abspath(__file__))+'/'; R=os.path.abspath(W+'../../..')+'/'; G=os.path.expanduser('~/thai/work/missions/') # this folder, the checkout, the raw map (not kept)
sys.path.insert(0,R+'pipeline/country')
import sys
# route.py : the real way along roads, paths or water for every leg of legs-in.json -> legs.json { key: { m: metres, ways: [[E, N], ...] } }
import json,math,heapq,sys,numpy as np,shapely
from shapely import STRtree,Point,LineString
import place
from place import area,DRIVE,ANY,WALK
P=json.load(open(place.W+'places.json')); L=json.load(open(place.W+'legs-in.json'))
G={}
COST={'motorway':1.3,'trunk':1,'primary':1,'secondary':1,'tertiary':1.02,'residential':1.12,'unclassified':1.08,'living_street':1.2,'service':1.5,'track':1.5,'footway':1.05,'path':1.05,'steps':1.2,'pedestrian':1,'cycleway':1}
def graph(names,kinds):
    key=(tuple(sorted(names)),kinds)
    if key in G: return G[key]
    cls={'road':ANY,'path':WALK,'foot':WALK}[kinds]; lines=[]; seen=set()
    for a in names:
        for s,k,n,g,f in area(a)['ways']:
            if s!='road' or k not in cls: continue
            for h in (g.geoms if hasattr(g,'geoms') else [g]):
                q=(h.coords[0],h.coords[-1],round(h.length))
                if q in seen: continue
                seen.add(q); lines.append((h,k))
    tree=STRtree([l[0] for l in lines]); add=[[] for _ in lines]
    ends={}
    for i,(h,k) in enumerate(lines):
        for c in (h.coords[0],h.coords[-1]): ends.setdefault((round(c[0],1),round(c[1],1)),c)
    pts=list(ends.values()); q=tree.query([Point(c) for c in pts],predicate='dwithin',distance=1.6)
    for j,i in q.T: add[i].append(pts[j])
    adj={}; xy=[]; idx={}
    def node(c):
        k=(round(c[0]),round(c[1]))
        for kk in ((k[0]+dx,k[1]+dy) for dx in(0,-1,1) for dy in(0,-1,1)):
            if kk in idx and math.dist(xy[idx[kk]],c)<1.7: return idx[kk]
        idx[k]=len(xy); xy.append(c); return idx[k]
    for (h,k),A in zip(lines,add):
        co=sorted([(h.project(Point(c)),c) for c in A]+[(h.project(Point(c)),c) for c in h.coords]); last=None
        for s,c in co:
            n=node(c)
            if last is not None and n!=last:
                d=math.dist(xy[n],xy[last]); w=d*COST.get(k,1.3); adj.setdefault(n,[]).append((last,d,w)); adj.setdefault(last,[]).append((n,d,w))
            last=n
    # leave out little islands of the net: only the part most places hang on
    G[key]=(np.array(xy),adj); return G[key]
def road(a,b,kinds):
    xy,adj=graph({a['area'],b['area']},kinds)
    A,B=np.array([a['E'],a['N']]),np.array([b['E'],b['N']])
    da,db=np.hypot(*(xy-A).T),np.hypot(*(xy-B).T)
    S=[i for i in np.argsort(da)[:60] if da[i]<min(da)+60]; T={int(i):db[i] for i in np.argsort(db)[:60] if db[i]<min(db)+60}
    D={}; H=[]; back={}
    for i in S: heapq.heappush(H,(da[i]*1.6,int(i),-1))
    best=None
    while H:
        d,i,p=heapq.heappop(H)
        if i in D: continue
        D[i]=d; back[i]=p
        if best and d>best[0]: break
        if i in T:
            c=d+T[i]*1.6
            if not best or c<best[0]: best=(c,i)
        for j,m,w in adj.get(i,()):
            if j not in D: heapq.heappush(H,(d+w,j,i))
    if not best: return None
    r=[]; i=best[1]
    while i!=-1: r.append(tuple(xy[i])); i=back[i]
    r.reverse(); return [tuple(A)]+r+[tuple(B)]
def water(a,b):
    A={**area(a['area'])}; x0,x1=sorted((a['E'],b['E'])); y0,y1=sorted((a['N'],b['N'])); pad=600+0.35*max(x1-x0,y1-y0)
    box=shapely.box(x0-pad,y0-pad,x1+pad,y1+pad); polys=[]
    for n in {a['area'],b['area']}: B=area(n); polys+=[B['polys'][i].intersection(box) for i in B['ptree'].query(box)]
    W=shapely.union_all([shapely.make_valid(p) for p in polys]); s=max(6,math.sqrt((x1-x0+2*pad)*(y1-y0+2*pad)/160000)); nx,ny=int((x1-x0+2*pad)/s)+1,int((y1-y0+2*pad)/s)+1
    gx,gy=np.meshgrid(x0-pad+np.arange(nx)*s,y0-pad+np.arange(ny)*s); shapely.prepare(W)
    from scipy.ndimage import distance_transform_edt as edt
    free=shapely.contains_xy(W,gx,gy); dist=edt(free)*s
    st=lambda p:(int(round((p['N']-y0+pad)/s)),int(round((p['E']-x0+pad)/s)))
    a_,b_=st(a),st(b); H=[(0,0,a_,None)]; D={}; bk={}
    while H:
        f,d,u,p=heapq.heappop(H)
        if u in bk: continue
        bk[u]=p
        if u==b_: break
        for dy in(-1,0,1):
            for dx in(-1,0,1):
                if not(dx or dy): continue
                v=(u[0]+dy,u[1]+dx)
                if not(0<=v[0]<ny and 0<=v[1]<nx) or not(free[v] or v==b_) or v in bk: continue
                g=d+math.hypot(dx,dy)*s*(1+2.2*max(0,1-dist[v]/60))
                if g<D.get(v,1e18): D[v]=g; heapq.heappush(H,(g+math.hypot(v[0]-b_[0],v[1]-b_[1])*s,g,v,u))
    if b_ not in bk: return None
    r=[]; u=b_
    while u: r.append((gx[u],gy[u])); u=bk[u]
    r=r[::-1]; r[0]=(a['E'],a['N']); r[-1]=(b['E'],b['N'])
    # pull the string tight where the water allows it
    safe=W.buffer(-min(8,s)); out=[r[0]]; i=0
    while i<len(r)-1:
        j=min(len(r)-1,i+220)
        while j>i+1 and not (LineString([r[i],r[j]]).within(safe) and (j==len(r)-1 or i==0 or True)): j-=max(1,(j-i)//6)
        out.append(r[j]); i=j
    return out
if __name__!="__main__": L=[]
res={}; bad=[]
# only what is new or has moved is asked again; route.py SECONDS stops after so long and says what is left
import time
try: old=json.load(open(place.W+'legs.json'))
except Exception: old={}
t0=time.time(); most=float(sys.argv[1]) if len(sys.argv)>1 and __name__=="__main__" else 1e9; left=0
todo=[]
for l in L:
    a,b=P[l['from']],P[l['to']]; k=l['from']+'>'+l['to']+'|'+l['m']; o=old.get(k); far=math.hypot(a['E']-b['E'],a['N']-b['N'])
    if o and abs(o['far']-far)<1.5 and (not l['line'] or 'way' in o): o['who']=l['who'][0]; res[k]=o
    else: todo.append(l)
print(len(todo),'to ask')
for l in sorted(todo,key=lambda l:P[l['from']]['area']):
    if time.time()-t0>most: left+=1; continue
    a,b=P[l['from']],P[l['to']]; k=l['from']+'>'+l['to']; far=math.hypot(a['E']-b['E'],a['N']-b['N']); r=None
    try: r=water(a,b) if l['m']=='water' else road(a,b,l['m']) if far>12 and l['m'] in('road','path','foot') else [(a['E'],a['N']),(b['E'],b['N'])]
    except Exception as x: bad.append((k,l['m'],repr(x)[:80],l['who'][0])); continue
    if not r: bad.append((k,l['m'],'no way',round(far),l['who'][0])); continue
    n=sum(math.dist(r[i],r[i+1]) for i in range(len(r)-1)); res[k+'|'+l['m']]=dict(m=round(n),far=round(far),who=l['who'][0],line=l['line'])
    if l['line']: g=LineString(r).simplify(2.5 if l['m']!='water' else 4); res[k+'|'+l['m']]['way']=[[round(x),round(y)] for x,y in g.coords]
    if n>far*2.6+80: bad.append((k,l['m'],'roundabout',round(n),round(far),l['who'][0]))
if __name__=="__main__": json.dump(res,open(place.W+'legs.json','w'))
print(len(res),'ok',left,'left'); [print(b) for b in bad]
