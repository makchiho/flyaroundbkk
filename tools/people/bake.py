# A head from the MakeHuman base mesh and targets (CC0 1.0), written as json for a test page.  python3 bake.py out.json '{"target": weight, ...}'
import numpy as np, json, sys, glob, os
MH=os.environ.get('MH',os.path.expanduser('~/thai/mh'))
D=MH+'/repo/makehuman/data/'
def load():
    V=[];T=[];F=[];g=None
    for l in open(D+'3dobjs/base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': V.append([float(x) for x in p[1:4]])
        elif p[0]=='vt': T.append([float(x) for x in p[1:3]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f': F.append((g,[tuple(int(x)-1 for x in c.split('/')[:2]) for c in p[1:]]))
    return np.array(V),np.array(T),F
def target(name):
    q=glob.glob(D+'targets/'+name+'.target')
    assert q,name
    a=[l.split() for l in open(q[0]) if l[0] not in '#\n']
    return np.array([int(x[0]) for x in a],int),np.array([[float(y) for y in x[1:4]] for x in a]).reshape(-1,3)
def shape(V,W):
    P=V.copy()
    for n,w in W.items():
        names=[n] if not n.startswith('both:') else [n[5:].replace('*','l'),n[5:].replace('*','r')]
        for m in names:
            i,d=target(m);P[i]+=w*d
    return P
def subdivide(P,T,F):
    """one step of Catmull-Clark on quads; F: lists of (position, uv) corners. Positions are smoothed, uv only halved"""
    nP=len(P);faces=[[c[0] for c in f] for f in F]
    fc=np.array([P[f].mean(0) for f in faces]);edge={}
    for k,f in enumerate(faces):
        for i in range(len(f)):
            e=tuple(sorted((f[i],f[(i+1)%len(f)])));edge.setdefault(e,[]).append(k)
    E=list(edge);ei={e:i for i,e in enumerate(E)}
    ep=np.array([(P[a]+P[b]+sum(fc[k] for k in edge[(a,b)]))/(2+len(edge[(a,b)])) if len(edge[(a,b)])==2 else (P[a]+P[b])/2 for a,b in E])
    Q=np.zeros((nP,3));n=np.zeros(nP);R=np.zeros((nP,3));m=np.zeros(nP);B=np.zeros((nP,3));bn=np.zeros(nP)
    for k,f in enumerate(faces):
        for v in f: Q[v]+=fc[k];n[v]+=1
    for (a,b) in E:
        mid=(P[a]+P[b])/2
        for v in(a,b): R[v]+=mid;m[v]+=1
        if len(edge[(a,b)])==1:
            for v in(a,b): B[v]+=mid;bn[v]+=1
    N=P.copy()
    for v in range(nP):
        if bn[v]: N[v]=(B[v]/bn[v]+P[v])/2 if bn[v]==2 else P[v]
        elif n[v]: k=n[v];N[v]=(Q[v]/k+2*R[v]/m[v]+(k-3)*P[v])/k
    P2=np.vstack([N,ep,fc]);T2=list(map(tuple,T));tk={};oe=nP;of=nP+len(E)
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in tk: tk[k]=len(T2);T2.append(tuple((np.array(T[a])+np.array(T[b]))/2))
        return tk[k]
    G=[]
    for k,f in enumerate(F):
        c=len(T2);T2.append(tuple(np.mean([T[q[1]] for q in f],0)));L=len(f)
        for i in range(L):
            a,b,z=f[i],f[(i+1)%L],f[i-1]
            G.append([a,(oe+ei[tuple(sorted((a[0],b[0])))],mid(a[1],b[1])),(of+k,c),(oe+ei[tuple(sorted((z[0],a[0])))],mid(z[1],a[1]))])
    return P2,np.array(T2),G
def out(P,T,F):
    """corners to vertices, triangles, smooth normals over the seams"""
    N=np.zeros_like(P)
    for f in F:
        p=[c[0] for c in f];n=np.cross(P[p[2]]-P[p[0]],P[p[3]]-P[p[1]] if len(p)>3 else P[p[2]]-P[p[1]])
        for v in p: N[v]+=n
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
    key={};p=[];n=[];t=[];ix=[]
    for f in F:
        q=[]
        for c in f:
            if c not in key: key[c]=len(p);p.append(P[c[0]]);n.append(N[c[0]]);t.append(T[c[1]])
            q.append(key[c])
        for i in range(1,len(q)-1): ix+=[q[0],q[i],q[i+1]]
    r=lambda a,k:[round(float(x),k) for x in np.array(a).ravel()]
    return {'p':r(p,5),'n':r(n,3),'t':r(t,5),'i':ix}
def make(W,sub=1,low=None):
    V,T,F=load();P=shape(V,W)
    foot=P[[c[0] for g,f in F if g=='joint-ground' for c in f]].mean(0)[1]
    P=(P-[0,foot,0])*0.1
    chin=P[[c[0] for g,f in F if g=='joint-head' for c in f]].mean(0)
    R={'joint':{g[6:]:[round(float(x),4) for x in P[[c[0] for h,f in F if h==g for c in f]].mean(0)] for g in {g for g,_ in F} if g.startswith('joint-')}}
    cut=(chin[1]-0.16) if low is None else low
    body=[f for g,f in F if g=='body' and min(P[c[0]][1] for c in f)>cut and max(abs(P[c[0]][0]) for c in f)<0.25]
    p,t,f=P,T,body
    for _ in range(sub): p,t,f=subdivide(p,t,f)
    R['skin']=out(p,t,f)
    for s in 'lr':
        R['eye'+s]=out(P,T,[f for g,f in F if g==f'helper-{s}-eye'])
        R['lash'+s]=out(P,T,[f for g,f in F if g.startswith(f'helper-{s}-eyelashes')])
    R['tall']=round(float(P[[c[0] for g,f in F if g=='body' for c in f]][:,1].max()),4)
    return R
if __name__=='__main__':
    W=json.loads(sys.argv[2]);R=make(W);json.dump(R,open(sys.argv[1],'w'))
    print('tall',R['tall'],'skin',len(R['skin']['p'])//3,'points',len(R['skin']['i'])//3,'triangles','head',R['joint']['head'])
