# Does the survey from space lie where the map has the islands? landfit.py lon lat radius step plan.json (from S/tools/plan.py)
# -> areas in ha and the shift east and south at which they agree best. Ko Phi Phi Leh: 110 m too far west and 30 ha short.
import sys, os, json, math, numpy as np, shapely
R = os.path.dirname(os.path.abspath(__file__)) + '/../../..'
sys.path[:0] = [R + '/pipeline', R + '/pipeline/country']
from land_sources import DEM, COVER
lon,lat,R,st=float(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4])
k=111320*math.cos(math.radians(lat))
W=(lon-(R+300)/k,lat-(R+300)/110600,lon+(R+300)/k,lat+(R+300)/110600)
h,px,py=DEM.window(*W); q,qx,qy=COVER.window(*W)
o=json.load(open(sys.argv[5]))
isl=[shapely.Polygon(r).buffer(0) for t in o['things'] if t['kind']=='land' and t.get('class') in('land','island','islet','archipelago') for r in t['shape'] if len(r)>3 and isinstance(r[0],list)]
U=shapely.unary_union(isl)
g=np.arange(-R,R+1,10.)
X,Z=np.meshgrid(g,g); LON=lon+X/k; LAT=lat-Z/110600
def smp(a,s,px,py): 
    c=np.round((LON+s.shift)*s.per-px-.5).astype(int); r=np.round((-LAT+s.shift)*s.per-py-.5).astype(int)
    return a[0][np.clip(r,0,a.shape[1]-1),np.clip(c,0,a.shape[2]-1)]
D=smp(h,DEM,px,py)>2; C=smp(q,COVER,qx,qy); L=(C!=80)&(C!=0); O=shapely.contains_xy(U,X,Z)
print('area ha osm',O.sum()/100,'cover',L.sum()/100,'dem',D.sum()/100)
def best(A,B):
    b=(0,0,0)
    for dx in range(-25,26):
        for dy in range(-25,26):
            v=(A&np.roll(np.roll(B,dx,1),dy,0)).sum()/ (A|np.roll(np.roll(B,dx,1),dy,0)).sum()
            if v>b[0]: b=(round(float(v),3),dx*10,dy*10)
    return b
print('shift of dem to osm',best(O,D),'cover to osm',best(O,L),'dem to cover',best(L,D))
