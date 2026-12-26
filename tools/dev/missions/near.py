# near.py: stdin "place kinds metres": points reachable on real ways so many metres away, spread around; prints E,N, street and straight distance
import sys,math,heapq,numpy as np
from route import graph,P
for l in sys.stdin:
    q=l.split()
    if not q: continue
    n,k,m=q[0],q[1],float(q[2]); a=P[n]; xy,adj=graph({a['area']},k); d=np.hypot(xy[:,0]-a['E'],xy[:,1]-a['N']); s=int(d.argmin()); D={}; H=[(0,s)]
    while H:
        c,i=heapq.heappop(H)
        if i in D: continue
        D[i]=c
        for j,ln,w in adj.get(i,()):
            if j not in D and c+ln<m*1.04: heapq.heappush(H,(c+ln,j))
    far=[(math.dist(xy[i],(a['E'],a['N'])),c,xy[i]) for i,c in D.items() if c>m*.92]; far.sort(key=lambda t:-t[0]); out=[]
    for f in far:
        if all(math.dist(f[2],o[2])>m*.35 for o in out): out.append(f)
        if len(out)>=4: break
    print(n,k,int(m),'start',round(d.min()),'reached',len(D)); [print('   %d,%d'%tuple(o[2]),'way',round(o[1]),'straight',round(o[0]),'dir',round(math.degrees(math.atan2(o[2][0]-a['E'],o[2][1]-a['N'])))%360) for o in out]
