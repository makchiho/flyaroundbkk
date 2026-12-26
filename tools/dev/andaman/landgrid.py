# Heights of the survey round a place, for sketch.mjs --land 1 and to read: landgrid.py PLACE lon lat x0 z0 x1 z1 [step 30]
# (metres of the place, z to the south) -> land/PLACE.json and the numbers on the screen
import sys, os, math, json
R = os.path.dirname(os.path.abspath(__file__)) + '/../../..'
sys.path[:0] = [R + '/pipeline', R + '/pipeline/country']
from land_sources import DEM
n = sys.argv[1]
lon, lat, x0, z0, x1, z1 = map(float, sys.argv[2:8])
st = float(sys.argv[8]) if len(sys.argv) > 8 else 30
k = 111320 * math.cos(math.radians(lat))
r = max(map(abs, (x0, z0, x1, z1))) + 300
h, px, py = DEM.window(lon - r / k, lat - r / 110600, lon + r / k, lat + r / 110600)
A = h[0]
def at(x, z):
    c = (lon + x / k + DEM.shift) * DEM.per - px - 0.5
    d = (-(lat - z / 110600) + DEM.shift) * DEM.per - py - 0.5
    i, j = int(c), int(d)
    a, b = c - i, d - j
    return float((A[j, i] * (1 - a) + A[j, i + 1] * a) * (1 - b) + (A[j + 1, i] * (1 - a) + A[j + 1, i + 1] * a) * b)
W, H = int((x1 - x0) / st) + 1, int((z1 - z0) / st) + 1
rows = [[round(at(x0 + i * st, z0 + j * st)) for i in range(W)] for j in range(H)]
print('       ' + ' '.join('%4d' % (x0 + i * st) for i in range(W)))
for j, row in enumerate(rows): print('%6d ' % (z0 + j * st) + ' '.join('%4d' % v for v in row))
json.dump({'x': x0, 'z': z0, 'step': st, 'n': W, 'm': H, 'h': sum(rows, [])}, open(os.path.dirname(os.path.abspath(__file__)) + f'/land/{n}.json', 'w'))
