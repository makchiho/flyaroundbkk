# trim.py : stdin lines "from to by metres which name kind": the point so many metres from `which` end (a: from the start, b: before the end) of the real way -> E,N
import sys,math
import route
from route import road,water,P
for l in sys.stdin:
    l=l.split()
    if not l: continue
    f,t,by,m,w=l[:5]; m=float(m); a,b=P[f],P[t]
    r=water(a,b) if by=='water' else road(a,b,by)
    if not r: print(l,'NO WAY'); continue
    n=sum(math.dist(r[i],r[i+1]) for i in range(len(r)-1)); q=r if w=='a' else r[::-1]; s=0
    for i in range(len(q)-1):
        d=math.dist(q[i],q[i+1])
        if s+d>=m: k=(m-s)/d; print(' '.join(l),'->',f'{q[i][0]+(q[i+1][0]-q[i][0])*k:.0f},{q[i][1]+(q[i+1][1]-q[i][1])*k:.0f}','of',round(n)); break
        s+=d
    else: print(l,'only',round(n))
