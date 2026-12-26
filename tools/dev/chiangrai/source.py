# python3 source.py LON LAT RADIUS: where the outlines of the houses in the open map come from (drawn by people or found by a machine) and how sure they are
import sys,os,math
S=os.environ.get('THAI', os.path.expanduser('~/thai')) # the workshop
os.environ.setdefault("COUNTRY_WORK", S+"/work/map"); sys.path[:0]=[os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../../pipeline/country")]
import numpy as np, shapely
from map_base import metres
from map_fetch import batches
lon,lat,R=map(float,sys.argv[1:4])
x0,y0=metres(np.array([[lon,lat]]))[0]; k=111320*math.cos(math.radians(lat)); by=R+60
for t in batches('buildings','building',(lon-by/k,lat-by/110600,lon+R/k,lat+R/110600),['geometry','sources','names','class','height'],threads=3):
    for r in t.to_pylist():
        g=shapely.transform(shapely.from_wkb(r['geometry']),lambda p:metres(p)-(x0,y0))
        c=g.centroid
        if math.hypot(c.x,c.y)<R: print(round(c.x,1),round(-c.y,1),round(g.area),[(s.get('dataset'),s.get('confidence'),s.get('record_id')) for s in r['sources']])
