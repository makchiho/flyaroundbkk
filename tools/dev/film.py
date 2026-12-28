# for film= in play.js: film.py raw w h : what jumps from one picture to the next. Mean light, and squares that flash: |2b-a-c| large while a and c agree
import sys,numpy as np
from PIL import Image
f,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
A=np.fromfile(f,np.uint8).reshape(-1,h,w,3).astype(np.float32)
if len(A)<2:sys.exit()
L=A@np.array([.25,.6,.15],np.float32);m=L.mean((1,2));d=np.diff(m)
print("  light %.1f .. %.1f, largest step %.2f at %d; steps over .8: %s"%(m.min(),m.max(),np.abs(d).max(),np.abs(d).argmax()+1,[(i+1,round(float(q),1)) for i,q in enumerate(d) if abs(q)>.8][:14]))
if len(L)>4:
  a,b,c=L[:-2],L[1:-1],L[2:]
  fl=np.maximum(np.abs(2*b-a-c)/2-np.abs(a-c),0) # goes there and back at once
  s=fl.mean(0);print("  flicker: mean %.3f, share of dots over 3: %.2f %%"%(s.mean(),100*(s>3).mean()))
  # sudden changes: how much changes in one step against the steps around
  D=np.abs(np.diff(L,axis=0)).mean((1,2));md=np.median(D);print("  change a step: median %.2f, max %.2f at %d; spikes %s"%(md,D.max(),D.argmax()+1,[(i+1,round(float(q),1)) for i,q in enumerate(D) if q>md*1.8+.6][:14]))
  Image.fromarray(np.clip(s*20,0,255).astype(np.uint8)).save(f.replace('.rgb','_fl.png'))
n=len(A);k=min(12,n);I=[Image.fromarray(A[round(i*(n-1)/max(k-1,1))].astype(np.uint8)) for i in range(k)]
c=Image.new('RGB',(w*4,h*-(-k//4)));[c.paste(q,(i%4*w,i//4*h)) for i,q in enumerate(I)];c.save(f.replace('.rgb','.jpg'),quality=88)
