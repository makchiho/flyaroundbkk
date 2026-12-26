# place.py : puts every place of places.txt on the real road, path, shore or water next to its hint -> places.json (E, N, kind, yaw, how far it moved)
import os,sys
W=os.path.dirname(os.path.abspath(__file__))+'/'; R=os.path.abspath(W+'../../..')+'/'; G=os.path.expanduser('~/thai/work/missions/') # this folder, the checkout, the raw map (not kept)
sys.path.insert(0,R+'pipeline/country')
import sys,pickle,json,re,math,os,numpy as np,shapely
from shapely import STRtree,Point,LineString
from shapely.ops import nearest_points
from map_base import metres

DRIVE=['motorway','trunk','primary','secondary','tertiary','residential','unclassified','living_street']
ANY=DRIVE+['service','track']; WALK=ANY+['footway','path','steps','pedestrian','cycleway','track']
cache={}
def area(a):
    if a in cache: return cache[a]
    d=pickle.load(open(G+f'geo/{a}.pkl','rb')); wet=pickle.load(open(G+f'wet/{a}.pkl','rb'))
    ways=[(s,k,n,shapely.from_wkb(g),f) for s,k,n,g,f in d['way'] if s in('road','rail')]
    polys=[]
    for s,k,n,g in wet:
        if s=='physical' : continue
        g=shapely.from_wkb(g)
        if 'Polygon' in g.geom_type: polys.append(g)
        elif g.geom_type.endswith('LineString') and s in('river','canal'): polys.append(g.buffer(7 if s=='river' else 4.5))
        elif g.geom_type=='GeometryCollection':
            polys+= [h for h in g.geoms if 'Polygon' in h.geom_type]
    cache[a]=dict(c=d['c'],place=d['place'],ways=ways,polys=polys,ptree=STRtree(polys),wtree=STRtree([w[3] for w in ways])); return cache[a]
def wet(A,p): return any(A['polys'][i].contains(p) for i in A['ptree'].query(p))
def water(A,p,r):
    i=A['ptree'].query(p.buffer(r)); return shapely.union_all([shapely.make_valid(A['polys'][k]).intersection(p.buffer(r)) for k in i])
def ways(A,p,r,cls,kind='road',rx=None):
    out=[]
    for i in A['wtree'].query(p.buffer(r)):
        s,k,n,g,f=A['ways'][i]
        if s!=kind or (kind=='road' and k not in cls) or (rx and not re.search(rx,n or '')) or 'is_tunnel' in f: continue
        out.append((g.distance(p),i))
    return sorted(out)
def on(g,p):
    L=g if g.geom_type=='LineString' else min(g.geoms,key=lambda h:h.distance(p)); s=L.project(p); q=L.interpolate(s)
    a,b=L.interpolate(max(0,s-4)),L.interpolate(min(L.length,s+4)); return q,math.atan2(b.x-a.x,b.y-a.y)
def main():
    P={}; bad=[]
    for l in open(W+'places.txt'):
        l=l.strip()
        if not l or l[0]=='#': continue
        name,kind,a,rest=l.split(' ',3); A=area(a)
        m=re.match(r'poi/(.*?)/(#\d+)?(?:\s+(.*))?$',rest)
        if m:
            hit=[q for q in A['place'] if re.search(m[1],q[0] or '') or re.search(m[1],q[1] or '')]
            if not hit: bad.append(name+' no poi'); continue
            h=hit[int((m[2] or '#0')[1:])]; ref=(h[3],h[4]); opts=m[3] or ''
        else:
            r,_,opts=rest.partition(' ')
            if r[0]=='@': ref=tuple(metres(np.array([[float(v) for v in r[1:].split(',')]]))[0])
            elif '+' in r: b,_,o=r.partition('+'); dx,dy=map(float,o.split(',')); ref=(P[b]['E']+dx,P[b]['N']+dy)
            else: ref=tuple(map(float,r.split(',')))
        o=dict(q.split('=',1) for q in opts.split()); p=Point(ref); yaw=float(o['yaw']) if 'yaw' in o else None; q=p
        if kind in('road','side','path','track','rail'):
            cls={'any':ANY}.get(o.get('cls'),(o['cls'].split(',') if 'cls' in o else {'road':DRIVE,'side':WALK,'path':WALK,'track':WALK,'rail':[]}[kind]))
            c=[]
            for r in (150,600,2500):
                c=ways(A,p,r,cls,'rail' if kind=='rail' else 'road',o.get('rx'))
                if c: break
            if not c: bad.append(name+' no way'); continue
            w=A['ways'][c[0][1]]; q,y=on(w[3],p); info=f'{w[1]} {w[2] or ""}'
            if kind in('side','rail') : # beside the way: on the side of the hint, out of the traffic
                half={'primary':9,'secondary':8,'tertiary':6,'trunk':12,'motorway':14,'residential':4,'unclassified':4.5,'service':3.5}.get(w[1],2) if kind=='side' else 3.2
                s=1 if (p.x-q.x)*math.cos(y)-(p.y-q.y)*math.sin(y)>=0 else -1
                for d in (s,-s):
                    t=Point(q.x+d*math.cos(y)*half,q.y-d*math.sin(y)*half)
                    if not wet(A,t): break
                q=t; y=y-d*math.pi/2 if kind=='side' else y # looks at the street
            yaw=yaw if yaw is not None else round(math.degrees(y))%360
        elif kind=='water':
            m_=float(o.get('m',12)); info=''; ok=None
            for r in (300,1200,4000):
                g=water(A,p,r).buffer(-m_)
                if not g.is_empty: ok=g; break
            if ok is None: bad.append(name+f' no water {m_}'); continue
            q=p if ok.contains(p) else nearest_points(ok,p)[0]
        elif kind in('shore','beach'):
            info=''; r=1500; g=water(A,p,r)
            if g.is_empty: bad.append(name+' no shore'); continue
            land=p.buffer(r).difference(g.buffer(3 if kind=='shore' else 9)); rim=land.boundary.intersection(p.buffer(r-20))
            if rim.is_empty: bad.append(name+' only land or only water'); continue
            q=nearest_points(rim,p)[0]
            w=nearest_points(g,q)[0]; yaw=yaw if yaw is not None else round(math.degrees(math.atan2(w.x-q.x,w.y-q.y)))%360
        else:
            info='' ; 
            if kind=='field' and wet(A,p): bad.append(name+' is in water')
        off=q.distance(p); P[name]=dict(E=round(q.x,1),N=round(q.y,1),kind=kind,area=a,off=round(off),info=info)
        if yaw is not None: P[name]['yaw']=yaw
        fr=max(abs(q.x-A['c'][0]),abs(q.y-A['c'][1]))
        if kind!='water' and wet(A,q) and kind not in('air','roof'): bad.append(name+' '+kind+' stands in water '+info)
    json.dump(P,open(W+'places.json','w'),ensure_ascii=False,indent=0)
    for n,p in P.items():
        if p['off']>(60 if p['kind']!='water' else 150): print('moved',n,p['off'],p['kind'],p['info'])
    print('BAD',len(bad)); print('\n'.join(bad)); print(len(P))
if __name__=='__main__': main()
