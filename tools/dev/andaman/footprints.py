# footprints.py plan.json out.json: every building of a plan as [x, z, width, length, turn], as js/th/ko-panyee/houses.js has them
import json, sys, shapely, math
o=json.load(open(sys.argv[1]))
R=[]
for t in o['things']:
    if t['kind']!='building': continue
    p=shapely.Polygon(t['shape'][0]); r=p.minimum_rotated_rectangle
    c=list(r.exterior.coords); e=[(c[i+1][0]-c[i][0],c[i+1][1]-c[i][1]) for i in range(2)]
    L=[math.hypot(*q) for q in e]
    k=0 if L[0]>=L[1] else 1   # long side
    d=e[k]; w=L[1-k]; l=L[k]
    # long side along the model's z: turn a so that +z -> (sin a, cos a)
    a=math.degrees(math.atan2(d[0],d[1]))
    if a<=-90: a+=180
    if a>90: a-=180
    q=p.area/r.area
    R.append([round(r.centroid.x,1),round(r.centroid.y,1),round(w*math.sqrt(q),1),round(l*math.sqrt(q),1),round(a),t.get('num_floors') or 0, t.get('class'), t.get('en') or t.get('name')])
R.sort(key=lambda r:(round(r[1]/50),r[0]))
print(len(R)); print(sorted([ (round(r[2]*r[3]),r[0],r[1],r[2],r[3],r[4],r[6],r[7]) for r in R],reverse=True)[:26]); print([r for r in R if r[5] or r[6] or r[7]])
json.dump([r[:5] for r in R],open(sys.argv[2],'w'))
