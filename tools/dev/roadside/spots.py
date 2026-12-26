# spots.py CELL class n : eye positions on the left of roads of that class, "E,N,up,turn,tilt,field"
# needs the dump:  DUMP=$HOME/thai/work/roadside-dump.json node tools/test/roadside.mjs
import json,math,os,sys
d=json.load(open(os.path.join(os.environ.get('THAI',os.path.expanduser('~/thai')),'work/roadside-dump.json')))
c=d[int(sys.argv[1])]; cl=float(sys.argv[2]); n=int(sys.argv[3])
out=[]
for r in c['roads']:
    if abs(r['c']-cl)>.4 or len(r['x'])<2: continue
    L=sum(math.hypot(r['x'][i]-r['x'][i-1],r['y'][i]-r['y'][i-1]) for i in range(1,len(r['x'])))
    if L<90: continue
    i=0
    dx=r['x'][1]-r['x'][0]; dy=r['y'][1]-r['y'][0]; l=math.hypot(dx,dy)
    t=min(l*.5,12)
    x=r['x'][0]+dx/l*t+ -dy/l*r['w']*.2; y=r['y'][0]+dy/l*t+dx/l*r['w']*.2
    if abs(x)<500 and abs(y)<500: out.append((round(c['mid'][0]+x,1),round(c['mid'][1]+y,1),1.6,round(math.degrees(math.atan2(dx,dy))),2,62))
for o in out[::max(1,len(out)//n)][:n]: print(','.join(map(str,o)))
