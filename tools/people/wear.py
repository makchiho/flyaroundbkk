# Things that hang on the base mesh (hair, brows, lashes, eyes, teeth): python3 wear.py out.json 'targets as json' kind/name ...
import sys, json, glob, numpy as np
from bake import MH, load, shape, out, make
P0=MH+'/pack/'
def obj(p):
    V=[];T=[];F=[]
    for l in open(p):
        q=l.split()
        if not q: continue
        if q[0]=='v': V.append([float(x) for x in q[1:4]])
        elif q[0]=='vt': T.append([float(x) for x in q[1:3]])
        elif q[0]=='f': F.append([tuple(int(x)-1 for x in c.split('/')[:2]) for c in q[1:]])
    return np.array(V),np.array(T),F
def fit(P,name):
    f=glob.glob(P0+name+'/*.mhclo')[0];sc=[1,1,1];R=[];on=False;ob=None
    for l in open(f):
        q=l.split()
        if not q or q[0][0]=='#': continue
        if q[0] in('x_scale','y_scale','z_scale'):
            k='xyz'.index(q[0][0]);sc[k]=abs(P[int(q[1])][k]-P[int(q[2])][k])/float(q[3])
        elif q[0]=='obj_file': ob=q[1]
        elif q[0]=='verts': on=True
        elif q[0].isalpha() or '_' in q[0]: on=on and q[0] in('material',)
        elif on and (len(q)==1 or len(q)==9):
            if len(q)==1: R.append(P[int(q[0])])
            else:
                a=[int(x) for x in q[:3]];w=[float(x) for x in q[3:6]];d=np.array([float(x) for x in q[6:9]])*sc
                R.append(P[a[0]]*w[0]+P[a[1]]*w[1]+P[a[2]]*w[2]+d)
    V,T,F=obj(f.rsplit('/',1)[0]+'/'+ob);assert len(V)==len(R),(name,len(V),len(R))
    return np.array(R),T,F
if __name__=='__main__':
    W=json.loads(sys.argv[2]);R=make(W);V,T,F=load();P=shape(V,W);foot=P[[c[0] for g,f in F if g=='joint-ground' for c in f]].mean(0)[1]
    R['wear']={}
    for n in sys.argv[3:]:
        q,t,f=fit(P,n);R['wear'][n.split('/')[0]]=o=out((q-[0,foot,0])*0.1,t,f);print(n,len(o['i'])//3)
    json.dump(R,open(sys.argv[1],'w'));print('tall',R['tall'])
