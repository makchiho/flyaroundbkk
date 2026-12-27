"""The finished heads as files: python3 tools/people/heads.py [name ...] -> js/th/heads/files/base.bin and NAME.bin (see js/th/heads/README.md).
Every head is the same net of corners in another shape, so what is the same for all (triangles, places in the picture, weights, expressions) is stored once."""
import json, os, sys, struct
import numpy as np, scipy.sparse as sp
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bake import load, target, shape
from wear import fit
from people import PEOPLE, FACES
import dim
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../js/th/heads/files/')
EYE = np.array([0, 1.612, 0.0696])  # where js/play/hero/rig.js has the middle between the eyes, for a person of 1.72 m
U = 'expression/units/asian/'
SHAPES = {
    'blinkL': {U + 'eye-left-closure': 1}, 'blinkR': {U + 'eye-right-closure': 1},
    'open': {U + 'mouth-open': 1}, 'round': {U + 'mouth-pursing': 0.8, U + 'mouth-protusion': 0.4},
    'wide': {U + 'mouth-retraction': 0.7}, 'smile': {U + 'mouth-corner-puller': 1, U + 'eye-left-slit': .25, U + 'eye-right-slit': .25},
    'brow': {U + 'eyebrows-left-up': 1, U + 'eyebrows-right-up': 1}, 'worry': {U + 'eyebrows-left-inner-up': 1, U + 'eyebrows-right-inner-up': 1},
    'frown': {U + 'eyebrows-left-down': 1, U + 'eyebrows-right-down': 1}, 'squint': {U + 'eye-left-slit': 1, U + 'eye-right-slit': 1},
    'wideL': {U + 'eye-left-opened-up': 1}, 'wideR': {U + 'eye-right-opened-up': 1}, 'press': {U + 'mouth-compression': 1},
}
V, T, F = load()
JOINT = {g: sorted({c[0] for h, f in F if h == g for c in f}) for g in {g for g, _ in F} if g.startswith('joint-')}
BODY = [f for g, f in F if g == 'body']
quads = np.array([[c[0] for c in f] for f in BODY])
quads_t = np.array([[c[1] for c in f] for f in BODY])
helper = lambda g: sorted({c[0] for h, f in F if h == g for c in f})
EYEL, EYER = helper('helper-l-eye'), helper('helper-r-eye')

def smoother():
    """where one step of Catmull-Clark puts the corners there are, as a matrix: the model is meant to be seen that way"""
    n = len(V); edge = {}
    for k, q in enumerate(quads):
        for i in range(4): edge.setdefault(tuple(sorted((q[i], q[(i + 1) % 4]))), []).append(k)
    R = [];C = [];D = []; put = lambda r, c, d: (R.append(r), C.append(c), D.append(d))
    val = np.zeros(n); nf = np.zeros(n); rim = {}
    for (a, b), f in edge.items():
        val[a] += 1; val[b] += 1
        if len(f) == 1: rim.setdefault(a, []).append(b); rim.setdefault(b, []).append(a)
    for q in quads: nf[q] += 1
    for q in quads:
        for v in q:
            if v in rim: continue
            for c in q: put(v, c, 1 / (4 * nf[v] * val[v]))
    for a, b in edge:
        for v in (a, b):
            if v in rim: continue
            put(v, a, 1 / val[v] ** 2); put(v, b, 1 / val[v] ** 2)
    for v in range(n):
        if v in rim:
            put(v, v, .75 if len(rim[v]) == 2 else 1)
            if len(rim[v]) == 2: [put(v, c, .125) for c in rim[v]]
        elif nf[v] == 0: put(v, v, 1)
        else: put(v, v, (val[v] - 3) / val[v])
    return sp.csr_matrix((D, (R, C)), shape=(n, n))
SMOOTH = smoother()

def placed(W, tall):
    """the whole net in the figure's resting space, not smoothed, and the matrix's scale"""
    P = shape(V, W); s = .1 * 1.72 / tall
    P = P * s
    mid = (P[EYEL].mean(0) + P[EYER].mean(0)) / 2
    return P - mid + EYE, s
def normals(P, Q):
    N = np.zeros_like(P)
    for i in range(4):  # by the angle at each corner
        a, b, c = P[Q[:, i]], P[Q[:, (i + 1) % 4]], P[Q[:, i - 1]]
        u, w = b - a, c - a; n = np.cross(u, w); l = np.linalg.norm(n, axis=1)
        ang = np.arctan2(l, (u * w).sum(1)); np.add.at(N, Q[:, i], n / (l[:, None] + 1e-15) * ang[:, None])
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-15)

# ---- what belongs to a head: chosen once, on the average of a man and a woman ----
def average():
    a, _ = placed(FACES['man'], 1.72); b, _ = placed(FACES['woman'], 1.62)
    return SMOOTH @ ((a + b) / 2)
MEAN = average()
def chosen():
    c = MEAN[quads].mean(1)
    low = 1.385 + .022 * np.clip((-c[:, 2] + .02) / .06, 0, 1) + .35 * np.clip(np.abs(c[:, 0]) - .085, 0, 1)
    return (c[:, 1] > low) & (np.abs(c[:, 0]) < .125)
keep = chosen(); Q = quads[keep]; QT = quads_t[keep]

def warp(x, knots):
    a = np.array(knots); 
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(a[:, 0], a[:, 1])(x)
def unwrap(uv):
    """MakeHuman's places in the picture -> ours: the face gets most of it, the scalp (under hair) and the chest little. Returns (s, t), t down"""
    u, v = uv[:, 0], uv[:, 1]; o = np.zeros_like(uv)
    head = (u > .6) & (v > .14); mouth = (u > .6) & ~head; chest = (u > .18) & (u < .6); ear = u < .18
    o[head, 0] = warp(v[head], [(.13, 0), (.30, .115), (.40, .30), (.484, .5), (.568, .70), (.668, .885), (.84, 1)]) * .99 + .005
    o[head, 1] = warp(u[head], [(.62, .0), (.77, .125), (.83, .29), (.88, .46), (.93, .625), (1.0, .79)]) * .99 + .005
    o[chest, 0] = (u[chest] - .19) / .38 * .74 + .005; o[chest, 1] = .995 - (v[chest] - .80) / .185 * .20
    o[mouth, 0] = .76 + (u[mouth] - .75) / .18 * .115; o[mouth, 1] = .995 - v[mouth] / .14 * .19
    o[ear, 0] = .885 + u[ear] / .165 * .11; o[ear, 1] = .995 - (v[ear] - .54) / .1 * .15
    return o

def corners():
    key = {}; vi = []; ti = []; tri = np.zeros((len(Q), 4), int)
    for k in range(len(Q)):
        for i in range(4):
            c = (Q[k, i], QT[k, i])
            if c not in key: key[c] = len(vi); vi.append(c[0]); ti.append(c[1])
            tri[k, i] = key[c]
    return np.array(vi), np.array(ti), tri
VI, TI, QC = corners()  # corner -> point of the model, place in its picture; quads of corners
UV = unwrap(T[TI])
def triangles(P):
    """each quad is cut along its shorter diagonal"""
    a = P[QC]; d1 = np.linalg.norm(a[:, 0] - a[:, 2], axis=1); d2 = np.linalg.norm(a[:, 1] - a[:, 3], axis=1)
    return np.where((d1 <= d2)[:, None], QC[:, [0, 1, 2, 0, 2, 3]], QC[:, [0, 1, 3, 1, 2, 3]]).reshape(-1, 3)
TRI = triangles(MEAN[VI])

# ---- the file ----
class File:
    def __init__(s): s.head = {}; s.data = b''; s.at = {}
    def put(s, name, a):
        s.data += b'\0' * (-len(s.data) % 4); s.at[name] = [len(s.data), a.size, a.dtype.str[1:]]; s.data += a.tobytes()
    def save(s, path):
        h = json.dumps({**s.head, 'at': s.at}, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
        open(path, 'wb').write(b'HEAD' + struct.pack('<I', len(h)) + h + s.data); print(os.path.basename(path), os.path.getsize(path))
i16 = lambda a, unit: np.clip(np.round(a / unit), -32767, 32767).astype('<i2')
MM = 1e-5  # places are kept in hundredths of a millimetre, from the point EYE

CARDS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cards.json')))  # which piece of brows.webp a card shows
def cards(P, name):
    q, t, f = fit(P, name); k = {}; pos = []; uv = []; tri = []
    for c in f:
        r = []
        for x in c:
            if x not in k: k[x] = len(pos); pos.append(x[0]); uv.append(t[x[1]])
            r.append(k[x])
        for i in range(1, len(r) - 1): tri.append([r[0], r[i], r[i + 1]])
    return q[pos], np.array(uv), np.array(tri)
def points(P, name): return fit(P, name)[0]

def lids(P, eye, r):
    """how high the upper and the lower lid stand, as angles on the ball over angles to the side: what is seen of the ball from in front"""
    import numba
    g = .00012; n = 300; x0, y0 = eye[0] - n / 2 * g, eye[1] - n / 2 * g
    near = P[VI][TRI]; m = (np.abs(near - eye).max((1, 2)) < .03); tr = near[m]
    D = dim.depth(tr, x0, y0, g, n)
    yy, xx = np.mgrid[0:n, 0:n]; X = xx * g + x0 - eye[0]; Y = yy * g + y0 - eye[1]; rr = r * r - X * X - Y * Y
    ball = np.where(rr > 0, eye[2] + np.sqrt(np.maximum(rr, 0)), -9); see = ball > D
    out = []
    for i in range(n):
        j = np.nonzero(see[:, i])[0]
        if len(j) > 3: out.append([np.arctan2(X[0, i], np.sqrt(max(r * r - X[0, i] ** 2, 1e-9))), np.arcsin(np.clip(Y[j[-1], 0] / r, -1, 1)), np.arcsin(np.clip(Y[j[0], 0] / r, -1, 1))])
    return np.array(out)

def base():
    f = File(); vals = {}
    f.put('uv', np.round(UV * 65535).astype('<u2')); f.put('index', TRI.astype('<u2'))
    P = MEAN[VI]
    # weights: the hero's own rule for heads (weigher in js/play/hero/rig.js), chest, neck and head
    y = P[:, 1] + np.maximum(0, P[:, 2]) * .55; S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    h = S(1.507, 1.557, y); nk = (1 - h) * S(1.437, 1.487, y); f.put('hold', np.round(np.stack([1 - h - nk, nk, h], 1) * 255).astype('u1'))
    # which points are one (seams of the picture), for normals after a change of shape
    f.put('same', VI.argsort(kind='stable').astype('<u2')) if False else None
    a, s = placed(FACES['man'], 1.72)
    for n, W in SHAPES.items():
        d = shape(np.zeros_like(V), W) * s; d = SMOOTH @ d
        N0 = normals(MEAN, Q); N1 = normals(MEAN + d, Q); dn = (N1 - N0)[VI]; dp = d[VI]
        i = np.nonzero(np.abs(dp).max(1) > 2e-5)[0]
        f.put(n + '.i', i.astype('<u2')); f.put(n + '.p', i16(dp[i], MM)); f.put(n + '.n', np.clip(np.round(dn[i] * 63), -127, 127).astype('i1')); vals[n] = len(i)
    f.head = {'corners': len(VI), 'triangles': len(TRI), 'unit': MM, 'eye': EYE.tolist(), 'shapes': vals}
    f.save(OUT + 'base.bin'); return f

def head(name):
    o = PEOPLE[name]; W = FACES[o['face']]; tall = 1.62 if o['sex'] == 'f' else 1.72
    R, s = placed(W, tall); P = SMOOTH @ R; N = normals(P, Q); f = File(); H = f.head
    H['name'] = name; H.update({k: o[k] for k in ('sex', 'age', 'tone', 'hair', 'eyes', 'lip') if k in o})
    e = P[EYEL]; mid = R[EYEL].mean(0); front = R[EYEL][:, 2].max(); r = (R[EYEL][:, 0].max() - R[EYEL][:, 0].min()) / 2
    L = lids(P, mid, r); H['ball'] = [round(float(x), 5) for x in (*mid, r)]
    if len(L):
        up = np.polyfit(L[:, 0], L[:, 1], 3); lo = np.polyfit(L[:, 0], L[:, 2], 3); H['lid'] = [[round(float(x), 4) for x in q] for q in (up, lo, [L[:, 0].min(), L[:, 0].max(), 0, 0])]
    f.put('p', i16(P[VI] - EYE, MM)); f.put('n', np.round(N[VI] * 127).astype('i1'))
    f.put('ao', np.round(dim.open_(P[VI], N[VI], P[VI][TRI], .035) * 255).astype('u1'))
    parts = {}
    for kind, nm in (('brows', 'eyebrows/' + o['brows']), ('lashes', 'eyelashes/' + o['lashes'])):
        q, uv, tri = cards(R, nm); box = CARDS[nm]; w = np.clip((uv - [box[0], box[1]]) / [box[2] - box[0], box[3] - box[1]], -1, 2) * [box[6] - box[4], box[7] - box[5]] + [box[4], box[5]]
        f.put(kind + '.p', i16(q - EYE, MM)); f.put(kind + '.uv', np.round(np.clip(w, 0, 1) * 65535).astype('<u2')); f.put(kind + '.index', tri.astype('<u2'))
        for n, WW in SHAPES.items():
            d = points(R + shape(np.zeros_like(V), WW) * s, nm) - points(R, nm)
            if np.abs(d).max() > 5e-5: 
                fq, t, ff = fit(R, nm); k = {}; [k.setdefault(x, len(k)) for c in ff for x in c]; f.put(f'{kind}.{n}', i16(d[[x[0] for x in k]], MM))
        parts[kind] = len(tri)
    for g in ('upper', 'lower'):
        fs = [c for h, c in F if h == f'helper-{g}-teeth']; ids = sorted({x[0] for c in fs for x in c}); at = {v: i for i, v in enumerate(ids)}
        tri = [[at[c[0][0]], at[c[i][0]], at[c[i + 1][0]]] for c in fs for i in (1, 2)]
        qq = np.array([[at[x[0]] for x in c] for c in fs]); pp = R[ids]
        f.put(g + '.p', i16(pp - EYE, MM)); f.put(g + '.n', np.round(normals(pp, qq) * 127).astype('i1')); f.put(g + '.index', np.array(tri).astype('<u2'))
        d = (shape(np.zeros_like(V), SHAPES['open']) * s)[ids]; f.put(g + '.open', i16(d, MM)); parts[g] = len(tri)
    H['parts'] = parts; f.save(OUT + name + '.bin'); return H
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); base(); print('corners', len(VI), 'triangles', len(TRI))
    for n in sys.argv[1:] or PEOPLE: print(json.dumps(head(n)))
