# several pictures on one sheet: sheet.py out.jpg across width picture ...
import sys
from PIL import Image
o,n,w,*F=sys.argv[1:];n=int(n);w=int(w)
I=[Image.open(f).convert('RGB') for f in F];h=round(w*I[0].height/I[0].width)
c=Image.new('RGB',(w*n,h*-(-len(I)//n)))
for i,q in enumerate(I):c.paste(q.resize((w,h),Image.LANCZOS),(i%n*w,i//n*h))
c.save(o,quality=88)
