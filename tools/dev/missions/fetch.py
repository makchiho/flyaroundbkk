# fetch.py : open map data around each area of areas.txt, small and kept: roads, rail, water, named places
import os,sys
W=os.path.dirname(os.path.abspath(__file__))+'/'; R=os.path.abspath(W+'../../..')+'/'; G=os.path.expanduser('~/thai/work/missions/') # this folder, the checkout, the raw map (not kept)
sys.path.insert(0,R+'pipeline/country')
import os, sys, pickle, time, gc

import numpy as np, shapely
from map_fetch import batches
from map_base import metres
for l in open(W+'areas.txt'):
    name,lon,lat,r=l.split(); lon,lat,r=float(lon),float(lat),float(r)
    f=G+f'geo/{name}.pkl'
    if os.path.exists(f): continue
    t0=time.time()
    c=metres(np.array([[lon,lat]]))[0]; d=r/111000; e=r/108000
    grow=0.03
    box=(lon-e-grow,lat-d-grow,lon+e,lat+d)
    frame=shapely.box(c[0]-r,c[1]-r,c[0]+r,c[1]+r)
    out={'c':c,'r':r,'way':[],'water':[],'place':[]}
    try:
        for t in batches('transportation','segment',box,['subtype','class','names','geometry','road_flags','rail_flags'],threads=3):
            for s,k,n,g,fl in zip(*(t[q].to_pylist() for q in ('subtype','class','names','geometry','road_flags'))):
                if s=='water': continue
                g=shapely.transform(shapely.from_wkb(g),metres)
                if not g.intersects(frame): continue
                fl=[v for q in (fl or []) for v in q['values']]
                out['way'].append((s,k,(n or {}).get('primary'),shapely.to_wkb(g.simplify(1)),fl))
        for t in batches('base','water',(box[0]-0.15,box[1]-0.15,box[2],box[3]),['subtype','class','names','geometry'],threads=3):
            for s,k,n,g in zip(*(t[q].to_pylist() for q in ('subtype','class','names','geometry'))):
                g=shapely.transform(shapely.from_wkb(g),metres)
                if not g.intersects(frame): continue
                if g.geom_type.endswith('Polygon'):
                    g=shapely.make_valid(g).intersection(frame.buffer(500))
                out['water'].append((s,k,(n or {}).get('primary'),shapely.to_wkb(g.simplify(2))))
        for t in batches('places','place',(lon-e,lat-d,lon+e,lat+d),['names','basic_category','confidence','geometry'],threads=3):
            for n,k,q,g in zip(*(t[q].to_pylist() for q in ('names','basic_category','confidence','geometry'))):
                if (q or 0)<0.35: continue
                p=metres(np.array([shapely.get_coordinates(shapely.from_wkb(g))[0]]))[0]
                n=n or {}
                out['place'].append((n.get('primary'),dict(n.get('common') or {}).get('en'),k,round(float(p[0]),1),round(float(p[1]),1)))
    except Exception as x:
        print(name,'FAIL',repr(x)[:200],flush=True); continue
    pickle.dump(out,open(f+'.part','wb')); os.rename(f+'.part',f)
    print(name,{k:len(v) for k,v in out.items() if isinstance(v,list)},f'{time.time()-t0:.0f}s',flush=True); gc.collect()
