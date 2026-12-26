# houses along Thalang Road and Soi Romanee, met by rays from the street, from the plan of the old town
import os, json, numpy as np, shapely, sys
from shapely.geometry import Polygon, LineString
d=json.load(open(os.path.join(os.environ.get('THAI',os.path.expanduser('~/thai')),'shots/phuket-plan-old.json')))
B=[Polygon(t['shape'][0]) for t in d['things'] if t['kind']=='building']
def interp(line,t): return LineString(line).interpolate(t)
def row(name,line,side,reach=16):
    L=LineString(line); seen={}; order=[]
    for s in np.arange(0,L.length,0.5):
        p=L.interpolate(s); q=L.interpolate(min(L.length,s+0.1)); 
        if s+0.1>L.length: break
        dx,dz=(q.x-p.x)/0.1,(q.y-p.y)/0.1
        n=(dz*side,-dx*side)
        ray=LineString([(p.x,p.y),(p.x+n[0]*reach,p.y+n[1]*reach)])
        best=None
        for i,b in enumerate(B):
            g=ray.intersection(b)
            if g.is_empty: continue
            dist=shapely.distance(shapely.Point(p.x,p.y),g)
            if best is None or dist<best[1]: best=(i,dist)
        if best:
            if best[0] not in seen: seen[best[0]]=[s,s,best[1],best[1]]; order.append(best[0])
            e=seen[best[0]]; e[1]=s; e[2]=min(e[2],best[1]); e[3]=max(e[3],best[1])
    print('##',name,len(order))
    for i in order:
        e=seen[i]; b=B[i]
        print(i,'s %.0f-%.0f'%(e[0],e[1]),'w %.1f'%(e[1]-e[0]+.5),'d %.1f-%.1f'%(e[2],e[3]),'area %.0f'%b.area,[list(np.round(c,1)) for c in list(b.exterior.coords)[:-1]])
    return order
T=[[-191.3,13.7],[-180.7,14.1],[-7,24.6],[61.3,29.5],[169,37.1],[177.7,37.7]]
R=[[-6.9,22.1],[-2.2,-104.4],[-2.1,-107.2]]
if __name__=='__main__':
    row('north',T,1); row('south',T,-1); row('rom west',R,1); row('rom east',R,-1)
