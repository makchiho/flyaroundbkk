"""A step between the finest and the second of the stylised people, for phones: python3 tools/people/middle.py [NAME ...] [--want 6500]
Reads js/th/humans/files/st-NAME.bin, writes st-NAME-mid.bin: only a list of triangles on the corners of that very file ('index', the shoes last, head.shoe
numbers of them as there), so face, painting, bones and relief stay what they are"""
import json, struct, sys, glob, os
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from store import File
HERE = os.path.join(os.path.dirname(__file__), '../../js/th/humans/files/')
def read(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); return h, lambda k: np.frombuffer(b, '<' + h['at'][k][2], h['at'][k][1], 8 + n + h['at'][k][0])
def simplify(I, P, A, weights, lock, want):
    """by hand: the wrapper of the Python package forgets an argument"""
    from ctypes import POINTER, c_float, c_size_t, c_ubyte, c_uint, byref
    from meshoptimizer._loader import lib
    ptr = lambda a, t: a.ctypes.data_as(POINTER(t)); I = np.ascontiguousarray(I, 'u4'); P = np.ascontiguousarray(P, 'f4'); A = np.ascontiguousarray(A, 'f4'); W = np.array(weights, 'f4'); d = np.zeros(len(I), 'u4'); e = c_float()
    f = lib.meshopt_simplifyWithAttributes; f.restype = c_size_t; f.argtypes = [POINTER(c_uint), POINTER(c_uint), c_size_t, POINTER(c_float), c_size_t, c_size_t, POINTER(c_float), c_size_t, POINTER(c_float), c_size_t, POINTER(c_ubyte), c_size_t, c_float, c_uint, POINTER(c_float)]
    n = f(ptr(d, c_uint), ptr(I, c_uint), len(I), ptr(P, c_float), len(P), 12, ptr(A, c_float), 4 * A.shape[1], ptr(W, c_float), len(W), ptr(lock, c_ubyte), want, 1., 0, byref(e)); return d[:n], e.value
def middle(name, want):
    h, get = read(HERE + f'st-{name}.bin'); I = get('index').astype('u4'); P = get('p').reshape(-1, 3) * h['unit']; N = get('n').reshape(-1, 3) / 127.; UV = get('uv').reshape(-1, 2) * h['uvs']
    B, S = get('bones').reshape(-1, 4), get('shares').reshape(-1, 4) / 255.; share = lambda *w: sum((S * (B == i)).sum(1) for i, n in enumerate(h['bones']) if n.rstrip('LR0123456789') in w)
    # head and hands count for more than their size, as when the finest step was made
    face = np.clip(share('head', 'jaw', 'neck', 'eye') * 1.2, 0, 1); c = P[face > .9].mean(0); hands = np.clip(share('hand', 'thumb', 'index', 'middle', 'ring', 'little', 'finger'), 0, 1)
    Q = P + (P - c) * face[:, None] * .7
    for sg in (1, -1):
        w = hands * (P[:, 0] * sg > 0); m = P[w > .9]; Q += (P - (m.mean(0) if len(m) else 0)) * (w[:, None] * .5)
    cut = len(I) - (h.get('shoe') or [0])[0]; parts = [I[:cut], I[cut:]]; at = [np.isin(np.arange(len(P)), p) for p in parts]; lock = (at[0] & at[1]).astype('u1'); out = []  # where trousers and shoes meet no corner moves
    for p in parts:
        if not len(p): out.append(p); continue
        d, e = simplify(p, Q, np.c_[N, UV], [.25, .25, .25, .6, .6], lock, int(want * len(p) / len(I)) * 3); n = len(d); out.append(d[:n]); print(name, len(p) // 3, '->', n // 3, 'off by', round(e, 4))
    F = File(); F.put('index', np.concatenate(out).astype('<u2')); F.head.update(corners=len(P), shoe=len(out[1])); print('  bytes', F.save(HERE + f'st-{name}-mid.bin'))
a = sys.argv[1:]; want = 6500
if '--want' in a: i = a.index('--want'); want = int(a[i + 1]); del a[i:i + 2]
for n in a or sorted(os.path.basename(f)[3:-4] for f in glob.glob(HERE + 'st-*.bin') if not f.endswith(('-raw.bin', '-far.bin', '-mid.bin'))): middle(n, want)
