# paints what sheet.mjs wrote down. Needs a font with Thai letters (apt-get install fonts-tlwg, or give another as the third argument)
import json,sys,re
from PIL import Image,ImageDraw,ImageFont,ImageColor
import numpy as np
ops=json.load(open(sys.argv[1]));W=2048;im=Image.new('RGB',(W,W),(90,90,90));F={}
def font(z):
    z=max(4,int(round(z)))
    return F.setdefault(z,ImageFont.truetype(sys.argv[3] if len(sys.argv)>3 else '/usr/share/fonts/opentype/tlwg/Loma-Bold.otf',z,layout_engine=ImageFont.Layout.RAQM))
def col(s):
    s=s.strip();g=re.match(r'rgba?\(([^)]*)\)',s)
    if g:
        v=[float(x) for x in re.split(r'[ ,/]+',g[1].strip())];return (*v[:3],v[3] if len(v)>3 else 1)
    g=re.match(r'hsla?\(([^)]*)\)',s)
    if g:
        v=[float(x.strip('%deg')) for x in re.split(r'[ ,/]+',g[1].strip())];return (*ImageColor.getrgb('hsl(%d,%d%%,%d%%)'%(v[0]%360,v[1],v[2])),v[3] if len(v)>3 else 1)
    c=ImageColor.getrgb(s);return (*c[:3],c[3]/255 if len(c)>3 else 1)
def paint(mask,box,i,a):
    x0,y0,x1,y1=box
    if x1<=x0 or y1<=y0:return
    base=np.asarray(im.crop(box)).astype(float);k=np.asarray(mask).astype(float)[...,None]/255*a
    if isinstance(i,dict):
        st=sorted((t,col(c)) for t,c in i['stops'])
        yy,xx=np.mgrid[y0:y1,x0:x1]+.5
        if i['grad']=='l':
            ax,ay,bx,by=i['a'];d=(bx-ax)**2+(by-ay)**2 or 1;t=((xx-ax)*(bx-ax)+(yy-ay)*(by-ay))/d
        else:
            ax,ay,r0,bx,by,r1=i['a'];t=(np.hypot(xx-bx,yy-by)-r0)/((r1-r0) or 1)
        T=[s[0] for s in st];C=np.stack([np.interp(t,T,[s[1][n] for s in st]) for n in range(4)],-1);k=k*C[...,3:];C=C[...,:3]
    else:
        c=col(i);C=np.array(c[:3],float);k=k*c[3]
    im.paste(Image.fromarray(np.clip(base*(1-k)+C*k,0,255).astype('uint8')),box[:2])
Z=3
def shape(polys,line=None):
    pts=[p for q in polys for p in q]
    if not pts:return None
    e=(line or 0)+1;x0=max(0,int(min(p[0] for p in pts)-e));y0=max(0,int(min(p[1] for p in pts)-e));x1=min(W,int(max(p[0] for p in pts)+e)+1);y1=min(W,int(max(p[1] for p in pts)+e)+1)
    if x1<=x0 or y1<=y0:return None
    k=Image.new('L',((x1-x0)*Z,(y1-y0)*Z));d=ImageDraw.Draw(k)
    for q in polys:
        t=[((x-x0)*Z,(y-y0)*Z) for x,y in q]
        if line is None: d.polygon(t,fill=255)
        elif len(t)>1: d.line(t,fill=255,width=max(1,int(round(line*Z))),joint='curve')
    return k.resize((x1-x0,y1-y0),Image.BOX),(x0,y0,x1,y1)
def clipped(mask,box,c):
    if not c:return mask
    r=shape(c)
    full=Image.new('L',(W,W))
    if r: full.paste(r[0],r[1][:2])
    return Image.fromarray((np.asarray(mask).astype(int)*np.asarray(full.crop(box))//255).astype('uint8'))
for o in ops:
    if o['o']=='text':
        m=o['m'];s=(abs(m[0]*m[3]-m[1]*m[2]))**.5;f=font(o['z']*4 if False else o['z']);l,t,r,b=f.getbbox(o['t'],anchor='ls')
        an={'center':-(r+l)/2,'right':-r,'end':-r}.get(o['al'],0);base={'middle':o['z']*.3,'top':o['z']*.8,'bottom':-o['z']*.2}.get(o['bl'],0)
        w,h=r-l+8,b-t+8;k=Image.new('L',(max(1,w),max(1,h)));ImageDraw.Draw(k).text((4-l,4-t),o['t'],font=f,fill=255,anchor='ls')
        ox=o['x']+an+l-4;oy=o['y']+base+t-4
        cs=[(m[0]*(ox+u)+m[2]*(oy+v)+m[4],m[1]*(ox+u)+m[3]*(oy+v)+m[5]) for u,v in ((0,0),(w,0),(w,h),(0,h))]
        x0=max(0,int(min(c[0] for c in cs)));y0=max(0,int(min(c[1] for c in cs)));x1=min(W,int(max(c[0] for c in cs))+1);y1=min(W,int(max(c[1] for c in cs))+1)
        if x1<=x0 or y1<=y0: continue
        d=m[0]*m[3]-m[1]*m[2] or 1;ia,ib,ic,id_=m[3]/d,-m[2]/d,-m[1]/d,m[0]/d
        k=k.transform((x1-x0,y1-y0),Image.AFFINE,(ia,ib,ia*(x0-m[4])+ib*(y0-m[5])-ox,ic,id_,ic*(x0-m[4])+id_*(y0-m[5])-oy),Image.BILINEAR);box=(x0,y0,x1,y1)
    else:
        r=shape(o['s'],o.get('w') if o['o']=='line' else None)
        if not r: continue
        k,box=r
    paint(clipped(k,box,o['c']),box,o['i'],o['a'])
im.save(sys.argv[2])
