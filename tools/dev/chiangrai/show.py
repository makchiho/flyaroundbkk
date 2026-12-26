# python3 show.py PLAN.json RADIUS building,segment,wall,water,...: the things of a plan.py file as text, in metres of the place
import json,sys
d=json.load(open(sys.argv[1])); r=float(sys.argv[2]); kinds=sys.argv[3].split(',')
for t in d['things']:
    if t['kind'] in kinds and t['at'] and abs(t['at'][0])<r and abs(t['at'][1])<r:
        s=t['shape'][0]
        print(t['kind'][:5],t.get('class',''),t.get('name',''),t.get('height',''),t.get('num_floors',''),t['at'],str(s if len(s)<24 else [len(s)]+s[:26]).replace(' ',''))
