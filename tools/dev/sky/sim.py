# python3 sim.py DIR OUT.png [cols] : draws what sim.mjs has written down, with the software rasteriser on one thread
import sys, json, math, os
import numpy as np, moderngl
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS=None
D,OUT=sys.argv[1],sys.argv[2]; COLS=int(sys.argv[3]) if len(sys.argv)>3 else 2
R=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../../..')+'/'  # the checkout; pictures of the land come from its th/
CACHE=os.environ.get('THAI',os.path.expanduser('~/thai'))+'/work/sky/'; os.makedirs(CACHE,exist_ok=True)
J=json.load(open(D+'/sim.json')); W,H=J['W'],J['H']
C=moderngl.create_context(standalone=True,backend='egl',require=330)
HEAD='''#version 330
#define varying in
#define texture2D texture
precision highp float; precision highp sampler3D;
'''
def compile_(vs,fs):
    v=HEAD.replace('varying in','varying out')+'#define attribute in\nin vec3 position;\n'+vs
    f=HEAD+'out vec4 pc;\n#define gl_FragColor pc\n'+fs
    return C.program(vertex_shader=v,fragment_shader=f)
quad=C.buffer(np.array([-1,-1,0,3,-1,0,-1,3,0],'f4').tobytes())
dt={'f1':'f1','f2':'f2','f4':'f4'}
white=C.texture((1,1),4,b'\xff'*16*1,dtype='f4') if 0 else C.texture((1,1),4,b'\xff'*4)
black=C.texture((1,1),4,b'\0'*4)
full=C.depth_texture((1,1),np.array([1.],'f4').tobytes()); full.compare_func='<='
T={}; FB={}
def tex(name):
    if name in T: return T[name]
    t=J['tex'][name]
    if t.get('volume'):
        q=C.texture3d((t['w'],t['h'],t['d']),4,dtype='f1')
        q.filter=(moderngl.LINEAR,moderngl.LINEAR) if not t['near'] else (moderngl.NEAREST,moderngl.NEAREST)
    else:
        q=C.texture((t['w'],t['h']),t['n'],open(D+'/'+t['file'],'rb').read() if 'file' in t else None,dtype=dt[t['kind']])
        q.filter=(moderngl.NEAREST,moderngl.NEAREST) if t['near'] else (moderngl.LINEAR,moderngl.LINEAR)
        q.repeat_x=q.repeat_y=bool(t['rep'])
        if t.get('file') and t['mips']: q.build_mipmaps(); q.filter=(moderngl.LINEAR_MIPMAP_LINEAR,moderngl.LINEAR)
    T[name]=q; return q
P={}
def prog(k):
    if k not in P: P[k]=compile_(*J['progs'][k]) if k in J['progs'] else None
    return P[k]
def setu(p,u):
    unit=0
    for n in p:
        m=p[n]
        if not isinstance(m,moderngl.Uniform): continue
        x=u.get(n)
        shape=m.gl_type
        if shape in (0x8B5E,0x8B5F,0x8B62): # sampler2D, 3D, 2DShadow
            q=None
            if isinstance(x,dict): q=tex(x['t']) if x['t'] in J['tex'] or x['t'] in T else None
            if q is None: q=full if shape==0x8B62 else black
            if shape==0x8B5F and not isinstance(q,moderngl.Texture3D): q=tex('t0')
            q.use(unit); m.value=unit; unit+=1; continue
        if x is None: continue
        a=np.atleast_1d(np.array(x,'f4'))
        need=m.dimension*m.array_length
        if a.size<need: a=np.resize(a,need)
        if shape in (0x1404,0x8B56): m.value=int(a[0])
        else: m.write(a[:need].astype('f4').tobytes())
def target(name,layer=None):
    q=tex(name)
    k=(name,layer)
    if k not in FB: FB[k]=C.framebuffer([q]) if layer is None else None
    return FB[k]
def draw(p,u,fb,sc=None):
    setu(p,u); fb.use(); fb.scissor=sc
    C.vertex_array(p,[(quad,'3f','position')]).render(moderngl.TRIANGLES,3)
    fb.scissor=None
def vol(ops):
    # slices are drawn flat and copied into the volume
    t=J['tex'][ops[0]['t']]; n=t['w']; q=tex(ops[0]['t']); f=C.simple_framebuffer((n,n),4)
    src=J['progs'][ops[0]['p']][1]
    import hashlib; h=hashlib.md5(src.encode()).hexdigest()[:8]; key=CACHE+'vol%d_%s.npy'%(n,h)
    if os.path.exists(key): q.write(np.load(key).tobytes()); return
    out=[]
    for o in ops: draw(prog(o['p']),o['u'],f); out.append(np.frombuffer(f.read(components=4),'u1').copy())
    a=np.stack(out); np.save(key,a); q.write(a.tobytes())
vol([o for o in J['boot'] if o['layer'] is not None])
FVS='varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
SCENE=J['common']+'''
varying vec2 vUv;
uniform vec3 uR,uU,uF; uniform vec2 uNF; uniform float uSea; uniform vec4 uL; uniform sampler2D tH0,tH1,tA0,tA1;
float hz(vec2 p){ vec2 q=(p-uL.xy); vec2 a=q/(768.*12.)+.5,b=q/(768.*120.)+.5; float k=smoothstep(.46,.5,max(abs(a.x-.5),abs(a.y-.5)));
  float h1=textureLod(tH1,b,0.).r; return k>=1.?h1:mix(textureLod(tH0,a,0.).r,h1,k); }
vec3 alb(vec2 p,out float wat){ vec2 q=(p-uL.xy); vec2 b=q/(768.*120.)+.5; vec3 c=textureLod(tA1,b,0.).rgb; vec2 a=q/20000.+.5; if(max(abs(a.x-.5),abs(a.y-.5))<.5) c=textureLod(tA0,a,0.).rgb; wat=0.; return c; }
float bush(vec2 p){ return textureLod(tNoise,p*.0117,0.).r*.6+textureLod(tNoise,p*.047,0.).g*.4; }
float H(vec2 p,float d){ float h=hz(p); if(h>.6) h+= 8.*smoothstep(.36,.80,bush(p))*smoothstep(15.,160.,length(p-uCam.xz)); return h; }
layout(location=1) out vec4 dep;
void main(){
  vec3 v=uF+uR*(vUv.x*2.-1.)+uU*(vUv.y*2.-1.), D=normalize(v); float cz=1./length(v);
  float t=uNF.x*1.2, lt=t; bool hit=false;
  for(int i=0;i<420;i++){ vec3 P=uCam+D*t; float g=P.y-H(P.xz,t); if(g<0.){hit=true;break;} lt=t; t+=clamp(g*.55,.03+t*.0025,2500.); if(t>85000.||(D.y>0.&&P.y>2700.)) break; }
  if(!hit){ pc=vec4(0.); dep=vec4(1.); return; }
  float a=lt,b=t; for(int i=0;i<12;i++){ float m=(a+b)*.5; vec3 P=uCam+D*m; if(P.y<H(P.xz,m)) b=m; else a=m; }
  vec3 P=uCam+D*b; float e=max(1.2,b*.004);
  vec3 N=normalize(vec3(H(P.xz-vec2(e,0.),b)-H(P.xz+vec2(e,0.),b),2.*e,H(P.xz-vec2(0.,e),b)-H(P.xz+vec2(0.,e),b)));
  float w; vec3 A=alb(P.xz,w); float bu=bush(P.xz);
  // a road straight ahead from the eye, so that there is something plain at the feet
  bool sea=P.y<.35&&uSea>.5;
  float ao=1.;
  if(sea){ N=normalize(vec3((textureLod(tNoise,P.xz*.013,b*.002).rg-.5)*.10*exp(-b/4000.),1.).xzy); A=vec3(.012,.05,.06); }
  else { A*=.75+.5*textureLod(tNoise,P.xz*.21,max(log2(b*.0012*.21*512.),0.)).g; ao=mix(.55,1.,smoothstep(.40,.62,bu)); }
  // shade of the hills and the trees
  float sh=1.; if(uSun.y>0.){ float s=2.+b*.004; for(int i=0;i<40;i++){ vec3 Q=P+N*.4+uSun*s; float g=Q.y-H(Q.xz,b); if(g<0.){sh=0.;break;} s+=max(g*.8,s*.12+.6); if(s>14000.) break; } }
  gVis=sh;
  pc=vec4(lit(A,N,P,sea?.12:.85,0.,sea?.02:.04,ao),1.);
  float z=b*cz; float n=uNF.x,f=uNF.y; dep=vec4((f-n*f/z)/(f-n));
}'''
scene=compile_(FVS,SCENE)
AOF=compile_(FVS,'varying vec2 vUv;uniform sampler2D tD;uniform vec2 uNF;void main(){float z=textureLod(tD,vUv,0.).r;pc=vec4(1.,uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)),0.,1.);}')
i0=J['plain'].index('vec3 curve'); i1=J['plain'].index('uniform sampler2D tC;')
OUTP=compile_(FVS,'varying vec2 vUv;\n'+J['plain'][i0:i1]+'''uniform sampler2D tC; uniform float uEx,uCon,uPow,uSat;
void main(){ vec3 c=textureLod(tC,vUv,0.).rgb*uEx; c=pow(film(c,uCon),vec3(uPow)); float l=dot(c,vec3(.2126,.7152,.0722)); pc=vec4(l+(c-l)*uSat,1.);} ''')
def rtex(w,h,n=4,k='f2'): q=C.texture((w,h),n,dtype=k); q.filter=(moderngl.LINEAR,moderngl.LINEAR); q.repeat_x=q.repeat_y=False; return q
T['scene']=rtex(W,H); T['depth']=rtex(W,H,1,'f4'); T['depth'].filter=(moderngl.NEAREST,)*2; T['ao']=rtex(W,H); T['fog']=rtex(W,H)
fbS=C.framebuffer([T['scene'],T['depth']]); fbA=C.framebuffer([T['ao']]); fbF=C.framebuffer([T['fog']]); fbO=C.simple_framebuffer((W,H),4)
def photo(V):
    # true colours of the ground from the pictures of the land; linear light
    out=[]
    for n,step,kind,side in ((1024,20000/1024,'c',20000),(768,120,'mc',80000)):
        half=n*step/2; a=np.zeros((n,n,3),'f4')+np.array([.07,.10,.045],'f4')
        e=V['E']+(np.arange(n)-n/2+.5)*step; no=V['N']-(np.arange(n)-n/2+.5)*step
        A=np.floor((e+25500)/side).astype(int); B=np.floor((no+30000)/side).astype(int)
        for aa in np.unique(A):
            for bb in np.unique(B):
                f=R+'th/land/%s/%d_%d.webp'%(kind,aa,bb)
                if not os.path.exists(f): continue
                im=np.asarray(Image.open(f).convert('RGB')); m=im.shape[0]
                xi=np.nonzero(A==aa)[0]; yi=np.nonzero(B==bb)[0]
                px=np.clip(((e[xi]+25500)/side-aa)*m,0,m-1).astype(int); py=np.clip((1-((no[yi]+30000)/side-bb))*m,0,m-1).astype(int)
                a[np.ix_(yi,xi)]=(im[np.ix_(py,px)]/255.)**2.2
        q=C.texture((n,n),3,a.astype('f4').tobytes(),dtype='f4'); q.filter=(moderngl.LINEAR,)*2; q.repeat_x=q.repeat_y=False; out.append(q)
    return out
looks=J['looks']; cells=[]
import time
for i,V in enumerate(J['views']):
    t0=time.time()
    for k,f in (('tH0','n0'),('tH1','n1')):
        q=C.texture((768,768),1,open(D+'/'+V[f],'rb').read(),dtype='f4'); q.filter=(moderngl.LINEAR,)*2; q.repeat_x=q.repeat_y=False; T[k]=q
    T['tA0'],T['tA1']=photo(V)
    last={(o['t'],tuple(o.get('sc') or ())):j for j,o in enumerate(V['ops']) if o.get('name')=='sky'}
    los=[o['t'] for o in V['ops'] if o.get('name')=='sky' and not o.get('sc')]
    lo=los[-1] if los else None; begun=set()
    def bigmip(name):
        q=tex(name); q.build_mipmaps(); q.filter=(moderngl.LINEAR_MIPMAP_LINEAR,moderngl.LINEAR)
    for j,o in enumerate(V['ops']):
        if o.get('scene'):
            C.finish(); g=dict(V['g']); g.update(uR=V['uR'],uU=V['uU'],uF=V['uF'],uNF=V['nf'],uL=[V['cam'][0],V['cam'][2],0,0],uSea=0 if V['old'] else 1,tH0={'t':'tH0'},tH1={'t':'tH1'},tA0={'t':'tA0'},tA1={'t':'tA1'},uTime=0,uCover=[0,0,.005,0])
            draw(scene,g,fbS); draw(AOF,{'tD':{'t':'depth'},'uNF':V['nf']},fbA); continue
        if o['name']=='sky':
            if last[(o['t'],tuple(o.get('sc') or ()))]!=j: continue
            fb=target(o['t'])
            if o.get('sc') and o['t'] not in begun and lo:
                begun.add(o['t']); cp=P.setdefault('cp',compile_(FVS,'varying vec2 vUv;uniform sampler2D tC;void main(){pc=textureLod(tC,vUv,0.);}')); draw(cp,{'tC':{'t':lo}},fb)
            draw(prog(o['p']),o['u'],fb,tuple(int(x) for x in o['sc']) if o.get('sc') else None)
            if o['mips']: bigmip(o['t'])
            continue
        if 'points' in o:
            p=prog(o['p']); setu(p,o['u']); fbF.use(); C.enable(moderngl.BLEND|moderngl.PROGRAM_POINT_SIZE); C.blend_func=moderngl.ONE,moderngl.ONE
            C.vertex_array(p,[(C.buffer(open(D+'/'+f,'rb').read()),'%df'%n,k) for k,(n,f) in o['attrs'].items()]).render(moderngl.POINTS,o['points']); C.disable(moderngl.BLEND); continue
        draw(prog(o['p']),o['u'],fbF if o['t']=='fog' else target(o['t']))
    night=V['g']['uNight']; sun=V['g']['uSun'][1]
    L=looks['night'] if night>.8 else looks['blue'] if night>.45 else looks['golden'] if sun<.35 else looks['noon']
    draw(OUTP,{'tC':{'t':'fog'},'uEx':V['ex']*2**L.get('ev',0),'uCon':L['con'],'uPow':L['pow'],'uSat':L['sat']},fbO)
    im=Image.frombytes('RGB',(W,H),fbO.read(components=3)).transpose(Image.FLIP_TOP_BOTTOM)
    lab=Image.new('RGB',(W,34),(20,20,20)); d=ImageDraw.Draw(lab); d.text((4,2),V['name'],fill=(255,255,255)); d.text((4,17),V['say'].replace('"','')[:int(W/6)],fill=(170,170,170))
    c=Image.new('RGB',(W,H+34)); c.paste(im,(0,0)); c.paste(lab,(0,H)); cells.append(c)
    a=np.asarray(im).astype('f4').mean((0,1)); print(V['name'],'%.0fs'%(time.time()-t0),'mean',a.round(),flush=True)
    rows=math.ceil(len(cells)/COLS); sheet=Image.new('RGB',(W*min(COLS,len(cells)),(H+34)*rows))
    for k,c in enumerate(cells): sheet.paste(c,((k%COLS)*W,(k//COLS)*(H+34)))
    sheet.save(OUT)
