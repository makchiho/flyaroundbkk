# the outlines in which the map's houses give way to the ones built by hand, checked against their middles
import os, json, numpy as np
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union
d=json.load(open(os.path.join(os.environ.get('THAI',os.path.expanduser('~/thai')),'shots/phuket-plan-old.json')))
B=[Polygon(t['shape'][0]) for t in d['things'] if t['kind']=='building']
J=json.load(open('old.json')); mine={}
out=[]
allm=[]
for k,R in J.items():
    F=[];C=[]
    for r in R:
        p=np.array(r[:8]).reshape(4,2); allm.append(Polygon(p))
        v=((p[3]-p[0])/np.hypot(*(p[3]-p[0]))+(p[2]-p[1])/np.hypot(*(p[2]-p[1])))/2
        F.append(p[0]-v*.3);F.append(p[1]-v*.3)
        c=p.mean(0)+v*3
        C.append(c)
    P=Polygon(F+[F[-1]+(C[-1]-(F[-1]+F[-2])/2)]+C[::-1]+[F[0]+(C[0]-(F[0]+F[1])/2)]).buffer(0)
    out.append(P)
extra=[Polygon([[175.3,128.6],[153.8,128.4],[153.0,148.7],[168.6,149.3],[172.5,148.3],[174.8,146.3]]).buffer(-.5),Polygon([[164.0,161.1],[164.2,175.3],[177.1,175.2],[177.1,168.2],[169.5,161.1]]).buffer(-.5)]
M=unary_union(allm+extra)
res=[]
for P in out+extra:
    if P.geom_type!='Polygon': P=max(P.geoms,key=lambda g:g.area)
    P=P.simplify(0.8); res.append([[round(x,1),round(z,1)] for x,z in list(P.exterior.coords)[:-1]])
S=unary_union([Polygon(p) for p in res])
miss=[i for i,b in enumerate(B) if b.intersection(M).area>0.5*b.area and not S.contains(b.centroid)]
wrong=[i for i,b in enumerate(B) if b.intersection(M).area<0.3*b.area and S.contains(b.centroid)]
print('missed',miss,'wrong',wrong,[len(p) for p in res])
print(json.dumps(res))
