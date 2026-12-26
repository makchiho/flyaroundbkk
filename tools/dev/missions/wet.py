# wet.py : all water (sea and big lakes too) around each area, from the downloaded map of the country (read only)
import os,sys
W=os.path.dirname(os.path.abspath(__file__))+'/'; R=os.path.abspath(W+'../../..')+'/'; G=os.path.expanduser('~/thai/work/missions/') # this folder, the checkout, the raw map (not kept)
sys.path.insert(0,R+'pipeline/country')
import sys,pickle,os,numpy as np,shapely,pyarrow.parquet as pq
from map_base import metres
SRC=os.path.expanduser('~/thai/work/land/src/water.parquet') # all water of Thailand from the open map, see pipeline/country
A=[]
for l in open(W+'areas.txt'):
    n,lon,lat,r=l.split(); lon,lat,r=float(lon),float(lat),float(r); d=(r+3000)/111000; e=(r+3000)/106000
    A.append((n,shapely.box(lon-e,lat-d,lon+e,lat+d)))
boxes=np.array([a[1] for a in A]); tree=shapely.STRtree(boxes); out={a[0]:[] for a in A}
f=pq.ParquetFile(SRC); print(f.metadata.num_rows,f.num_row_groups,f.schema_arrow.names)
for b in f.iter_batches(batch_size=4000,columns=['geometry','subtype','class','names']):
    g=shapely.from_wkb(np.array(b.column('geometry').to_pylist(),dtype=object)); q=tree.query(g,predicate='intersects')
    s=b.column('subtype').to_pylist(); c=b.column('class').to_pylist(); nm=b.column('names').to_pylist()
    for i,j in q.T:
        h=g[i]
        if h.geom_type.endswith('Polygon'): h=shapely.make_valid(h).intersection(boxes[j])
        elif h.geom_type=='LineString': h=h.intersection(boxes[j])
        if h.is_empty: continue
        out[A[j][0]].append((s[i],c[i],(nm[i] or {}).get('primary') if isinstance(nm[i],dict) else None,shapely.to_wkb(shapely.transform(h,metres))))
os.makedirs(G+'wet',exist_ok=True)
for n in out: pickle.dump(out[n],open(G+f'wet/{n}.pkl','wb'))
print({n:len(v) for n,v in out.items()})
