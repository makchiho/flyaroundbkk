# find.py KIND n dist [up] [cells from-to]: eyes that look at the fronts of things of that kind
# needs the dump:  DUMP=$HOME/thai/work/roadside-dump.json node tools/test/roadside.mjs
import json,math,os,sys
d=json.load(open(os.path.join(os.environ.get('THAI',os.path.expanduser('~/thai')),'work/roadside-dump.json')))
kind,n,D=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]); up=float(sys.argv[4]) if len(sys.argv)>4 else 1.7
a,b=map(int,sys.argv[5].split('-')) if len(sys.argv)>5 else (0,47)
out=[]
for c in d[a:b+1]:
    for i,k in enumerate(c['K']):
        if k!=kind: continue
        r=c['rows'][i*16:i*16+16]; x,y,yaw=r[0],-r[2],r[3]
        if abs(x)>560 or abs(y)>560: continue
        g=yaw-math.pi/2 -.45 # its front, seen a little from the side
        ex,ey=x+math.cos(g)*D,y+math.sin(g)*D
        t=math.degrees(math.atan2(x-ex,y-ey))
        out.append(f"{c['mid'][0]+ex:.1f},{c['mid'][1]+ey:.1f},{up},{t:.0f},2,60")
for o in out[::max(1,len(out)//n)][:n]: print(o)
