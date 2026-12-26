# draws cells of roadside-dump.json as a plan: python3 map.py INDEX out.png [zoom] [cx cy half]
# needs the dump:  DUMP=$HOME/thai/work/roadside-dump.json node tools/test/roadside.mjs
import json,os,sys
from PIL import Image,ImageDraw
import math
d=json.load(open(os.path.join(os.environ.get('THAI',os.path.expanduser('~/thai')),'work/roadside-dump.json')))
i=int(sys.argv[1]);out=sys.argv[2];Z=float(sys.argv[3]) if len(sys.argv)>3 else 1.4
cx,cy,H=[float(v) for v in sys.argv[4:7]] if len(sys.argv)>6 else (0,0,625)
c=d[i];N=int(2*H*Z)
im=Image.new('RGB',(N,N),(236,234,226));g=ImageDraw.Draw(im)
P=lambda x,y:((x-cx+H)*Z,(H-(y-cy))*Z)
for l in c['roads']:
    p=[P(x,y) for x,y in zip(l['x'],l['y'])]
    col=(120,120,124) if not l['f']&128 else (150,150,130)
    if l['h']: col=(170,140,190)
    if l['f']&64: col=(190,160,120)
    g.line(p,fill=col,width=max(1,int(l['w']*Z)),joint='curve')
b=c['boxes']
for k in range(0,len(b),7):
    x,y,L,W,a=b[k:k+5];q=[]
    for u,v in((-1,-1),(1,-1),(1,1),(-1,1)):
        q.append(P(x+u*L/2*math.cos(a)-v*W/2*math.sin(a),y+u*L/2*math.sin(a)+v*W/2*math.cos(a)))
    g.polygon(q,fill=(205,190,170))
for w in c['wires']:
    p=w['pts'];g.line([P(p[k],p[k+1]) for k in range(0,len(p),2)],fill=(60,60,90),width=1)
C={'cart':(220,40,30),'stand':(230,90,0),'scoot':(20,90,200),'sign':(200,160,0),'chev':(200,160,0),'board':(0,120,60),'gantry':(0,120,60),'village':(0,120,60),'soi':(0,60,160),'stone':(0,120,60),'bougain':(220,30,130),'hedge':(40,130,50),'topiary':(40,130,50),'pole':(0,0,0),'lamp':(120,0,160),'rail':(100,100,220),'guide':(255,255,255),'tent':(240,150,30),'kerb':(180,40,40)}
R=c['rows']
for k,n in enumerate(c['K']):
    x,z,a=R[k*16],R[k*16+2],R[k*16+3]
    if n in('drain','manhole','tubeLight','lowLight'):continue
    col=next((v for q,v in C.items() if n.startswith(q) or q in n.lower()),(110,60,20))
    X,Y=P(x,-z);r=max(1,.55*Z)
    g.ellipse((X-r,Y-r,X+r,Y+r),fill=col)
    if Z>3: g.line((X,Y,X+1.6*Z*math.sin(a),Y+1.6*Z*math.cos(a)),fill=col,width=1)
im.save(out)
from collections import Counter
print(c['mid'],Counter(c['K']).most_common(12))
