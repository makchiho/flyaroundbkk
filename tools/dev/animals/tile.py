# tile.py out.png a.png b.png ...: pictures of one size, four to a row
import sys
from PIL import Image
I = [Image.open(f).convert('RGB') for f in sys.argv[2:]]
w, h = I[0].size
n = min(4, len(I))
c = Image.new('RGB', (w * n, h * ((len(I) + n - 1) // n)))
for i, p in enumerate(I):
    c.paste(p, (i % n * w, i // n * h))
c.save(sys.argv[1])
