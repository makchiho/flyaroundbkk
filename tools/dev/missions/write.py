# write.py : places.json + legs.json -> js/play/missions/places.js, ways.js and the lengths for the tests
import os,sys
W=os.path.dirname(os.path.abspath(__file__))+'/'; R=os.path.abspath(W+'../../..')+'/'; G=os.path.expanduser('~/thai/work/missions/') # this folder, the checkout, the raw map (not kept)
sys.path.insert(0,R+'pipeline/country')
import json
D=R
import math
P=json.load(open(W+'places.json')); L=json.load(open(W+'legs.json'))
def off(p,a,b): # how far p lies from the piece a b
    ux,uy=b[0]-a[0],b[1]-a[1]; t=max(0,min(1,((p[0]-a[0])*ux+(p[1]-a[1])*uy)/(ux*ux+uy*uy or 1)))
    return math.hypot(a[0]+ux*t-p[0],a[1]+uy*t-p[1])
def trim(w): # a way that runs past its end to the next crossing and comes back is cut short, or a race would stand still there
    while len(w)>2 and off(w[-1],w[-3],w[-2])<4: w=w[:-2]+w[-1:]
    return w
for v in L.values():
    if v.get('way'):
        n=sum(math.dist(a,b) for a,b in zip(v['way'],v['way'][1:])); v['way']=trim(trim(v['way'])[::-1])[::-1]
        v['m']=round(v['m']-n+sum(math.dist(a,b) for a,b in zip(v['way'],v['way'][1:])))
s="// Where everything is: name: [E, N, kind, heading], country metres and degrees (0 north, clockwise). Put on the real roads, paths, shores and\n// waters of the open map by a script; tools/test/missions.mjs looks after it.\n//   road: a car can stand there   side: beside a road   path: on a path, steps or pier   field: open ground   rail: beside the track\n//   shore, beach: on land, looking at the water   water: a boat can lie there   air, roof: only to fly to or to look at\n// prettier-ignore\nexport default {\n"
last=None
for l in open(W+'places.txt'):
    l=l.strip()
    if l.startswith('# ----'): s+='  // '+l[6:].strip()+'\n'; continue
    n=l.split(' ')[0]
    if n not in P: continue
    p=P[n]; q=[str(round(p['E'],1)).removesuffix('.0'),str(round(p['N'],1)).removesuffix('.0'),"'"+p['kind']+"'"]+([str(round(p['yaw']))] if 'yaw' in p else [])
    s+=f"  '{n}': [{', '.join(q)}],\n" if '-' in n else f"  {n}: [{', '.join(q)}],\n"
open(D+'js/play/missions/places.js','w').write(s+'};\n')
s="// The way of every race and chase from place to place: [E, N, E, N, ...], along the roads or the water of the open map.\n// prettier-ignore\nexport default {\n"
for k,v in sorted(L.items()):
    if v.get('way'): s+=f"  '{k.split('|')[0]}': [{', '.join(str(c) for q in v['way'] for c in q)}],\n"
open(D+'js/play/missions/ways.js','w').write(s+'};\n')
json.dump({k:v['m'] for k,v in sorted(L.items())},open(D+'tools/test/missions-legs.json','w'),indent=0)
