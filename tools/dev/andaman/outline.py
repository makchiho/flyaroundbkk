# outline.py plan.json x z tolerance [class]: the shape of the plan (S/tools/plan.py) whose middle is nearest, simplified, ready to paste into place.js
import json, sys, shapely
n,x,y,tol=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]); cls=sys.argv[5] if len(sys.argv)>5 else None
o=json.load(open(n))
best=min((t for t in o['things'] if not cls or t.get('class')==cls or t['kind']==cls), key=lambda t:(t['at'][0]-x)**2+(t['at'][1]-y)**2)
print(best['kind'],best.get('class'),best.get('en'),best['at'],len(best['shape']))
for r in best['shape']:
    if len(r)>3:
        g=shapely.Polygon(r).simplify(tol) if len(r)>2 else shapely.LineString(r); c=list((g.exterior if hasattr(g,'exterior') else g).coords)
        if c[0]==c[-1]: c=c[:-1]
    else: c=r
    print(len(r),'->',len(c), json.dumps([[round(a),round(b)] for a,b in c]))
