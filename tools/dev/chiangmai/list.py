# What tools/dev/plan.py found, as lines with numbers to type into a place: list.py out.json [radius] [kinds,...] [x] [z]
import json,sys
f=sys.argv[1]; R=float(sys.argv[2]) if len(sys.argv)>2 else 1e9; kinds=sys.argv[3].split(',') if len(sys.argv)>3 else ['building','infrastructure','water','segment','land_use']
cx=float(sys.argv[4]) if len(sys.argv)>4 else 0; cz=float(sys.argv[5]) if len(sys.argv)>5 else 0
D=json.load(open(f))
import math
for t in D['things']:
    if t['kind'] not in kinds: continue
    if not t['at'] or math.hypot(t['at'][0]-cx,t['at'][1]-cz)>R: continue
    s=t['shape']; 
    ss=json.dumps(s,separators=(',',':')) if len(json.dumps(s))<700 else 'bbox '+str([min(p[0] for p in s[0]),min(p[1] for p in s[0]),max(p[0] for p in s[0]),max(p[1] for p in s[0])])+' n'+str(len(s[0]))
    print(t['kind'][:5],t.get('class',''),t.get('en') or t.get('name') or '',t.get('height',''),t['at'],ss)
