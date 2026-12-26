#!/usr/bin/env python3
# compare.py BEFORE AFTER: the pictures of two runs of views.sh side by side with their difference (x 4), and how large it is.
# Traffic, clouds and leaves never stand quite the same, so a few per cent are nothing; look for shapes in the third column.
import glob, os, sys
from PIL import Image, ImageChops, ImageStat
shots = os.path.join(os.environ.get('THAI', os.path.expanduser('~/thai')), 'shots')
a, b = sys.argv[1:3]
rows = []
for p in sorted(glob.glob(f'{shots}/{a}.v*.png')):
    q = p.replace(f'{a}.v', f'{b}.v')
    if not os.path.exists(q): print('missing', q); continue
    A, B = (Image.open(f).convert('RGB') for f in (p, q))
    if A.size != B.size: print('other size', q); continue
    D = ImageChops.difference(A, B)
    print(os.path.basename(p), 'differs by', round(sum(ImageStat.Stat(D).mean) / 3 / 2.55, 2), '%')
    rows.append((A, B, D.point(lambda v: min(255, v * 4))))
if not rows: sys.exit('nothing to compare')
w, h = rows[0][0].size
out = Image.new('RGB', (w * 3, h * len(rows)))
for y, r in enumerate(rows):
    for x, im in enumerate(r): out.paste(im, (x * w, y * h))
out.save(f'{shots}/{a}-{b}.png')
print('saved', f'{shots}/{a}-{b}.png')
