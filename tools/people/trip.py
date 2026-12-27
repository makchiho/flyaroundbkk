"""Does the converter read glTF as it reads FBX? python3 tools/people/trip.py FIGURE FOLDER: writes the figure as a GLB with a scaled node above it,
centimetres and its joints in another order, reads that again and compares. All differences have to be next to nothing"""
import sys,json,struct,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import rigged as r
from fbx import quat
def load(p):
    b=open(p,'rb').read();n=struct.unpack_from('<I',b,4)[0];h=json.loads(b[8:8+n]);d=b[8+n:]
    return h,{k:np.frombuffer(d,t,c,o) for k,(o,c,t) in h['at'].items()}
src=sys.argv[1]; S=sys.argv[2]
o=r.ours(r.read(src)); r.write(o,S+'/a.bin',{})
# the same person as a GLB with odd bone names, in centimetres under a node with a scale, joints in another order
blob=b'';V=[];A=[]
def put(a,ty):
    global blob
    blob+=b'\0'*(-len(blob)%4);V.append(dict(buffer=0,byteOffset=len(blob),byteLength=a.nbytes));ct={'f4':5126,'u4':5125,'u1':5121}[a.dtype.str[1:]];A.append(dict(bufferView=len(V)-1,componentType=ct,count=len(a),type=ty));blob+=a.tobytes();return len(A)-1
n=len(o.names);perm=np.random.default_rng(1).permutation(n);inv=np.argsort(perm)
nodes=[dict(name='mixamorig:'+x if not x.startswith('Bip01') else x,translation=(o.L[i,:3,3]*100).tolist(),rotation=[float(v) for v in quat(o.L[i,:3,:3])],children=[k for k,p in enumerate(o.parent) if p==i]) for i,x in enumerate(o.names)]
for q in nodes:
    if not q['children']: del q['children']
root=[i for i,p in enumerate(o.parent) if p<0]
nodes.append(dict(name='Armature',scale=[.01]*3,children=root));sc=np.diag([.01,.01,.01,1])
ibm=np.array([np.linalg.inv(o.B[j]@sc) for j in perm]).transpose(0,2,1).reshape(n,16).astype('<f4')
prs=[]
at=dict(POSITION=put(o.P.astype('<f4'),'VEC3'),NORMAL=put(o.N.astype('<f4'),'VEC3'),TEXCOORD_0=put(np.c_[o.UV[:,0],1-o.UV[:,1]].astype('<f4'),'VEC2'),JOINTS_0=put(inv[o.J].astype('u1'),'VEC4'),WEIGHTS_0=put((o.W/o.W.sum(1,keepdims=True)).astype('<f4'),'VEC4'))
sh=list(o.shapes);T=[]
for s in sh:
    d=np.zeros((len(o.P),3),'<f4');e=d.copy()
    for a,x,y in o.shapes[s]: d[a:a+len(x)]+=x;e[a:a+len(y)]+=y
    T.append(dict(POSITION=put(d,'VEC3'),NORMAL=put(e,'VEC3')))
for p in np.unique(o.part): prs.append(dict(attributes=at,indices=put(o.I[o.part==p].reshape(-1).astype('<u4'),'SCALAR'),material=int(p),targets=T))
nodes.append(dict(name='body',mesh=0,skin=0))
g=dict(asset=dict(version='2.0'),scenes=[dict(nodes=[n,n+1])],nodes=nodes,meshes=[dict(primitives=prs,extras=dict(targetNames=sh))],skins=[dict(joints=[int(j) for j in perm],inverseBindMatrices=put(ibm,'MAT4'))],materials=[dict(name=p['name']) for p in o.parts],accessors=A,bufferViews=V,buffers=[dict(byteLength=len(blob))])
j=json.dumps(g).encode();j+=b' '*(-len(j)%4);blob+=b'\0'*(-len(blob)%4)
open(S+'/t.glb','wb').write(struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(blob),len(j),0x4E4F534A)+j+struct.pack('<II',len(blob),0x4E4942)+blob)
q=r.ours(r.read(S+'/t.glb'));print({k:v for k,v in r.write(q,S+'/b.bin',{}).items() if k in('triangles','missing','bones','corners')})
(ha,a),(hb,b)=load(S+'/a.bin'),load(S+'/b.bin')
print('names same',ha['bones']==hb['bones'],'parents',ha['parent']==hb['parent'],'corners',ha['corners'],hb['corners'],'shapes',len(ha['shapes']),len(hb['shapes']))
for c in(0,1):
  # world bind of each file, skinned points must equal the rest pose
  h,d=[(ha,a),(hb,b)][c];P=d['p'].reshape(-1,3)*h['unit'];print('box',P.min(0).round(3),P.max(0).round(3),'shares',d['shares'].reshape(-1,4).sum(1).min())
print('bones off by',abs(q.B2-o.B2).max())
same=ha['bones']==hb['bones'] and ha['parent']==hb['parent'] and ha['corners']==hb['corners'] and abs(q.B2-o.B2).max()<1e-5
print('PASS' if same else 'FAIL');sys.exit(not same)
