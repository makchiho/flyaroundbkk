"""Any rigged person, glTF, GLB or FBX, as one small file for js/th/humans: python3 tools/people/rigged.py IN OUT.bin [settings as json]
settings: tall (metres; the figure is brought to it), turn (degrees round the upright axis, if it does not face +z), names {their bone: ours}, drop [names of meshes],
levels [3000, 700], shapes {ours: [theirs, ...]}, clips {ours: {take: name in the file, file: another file with the same skeleton, fps, loop, most: seconds}}
(they go to OUT-moves.bin; without clips every take of the file). Bones that carry nothing are left out, the hips are always bone 0. Prints what it found and what it could not name."""
import base64, json, os, re, struct, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from fbx import Scene, child, props, quat
from store import File, i16
TABLE = json.load(open(HERE + '/bones.json'))

# ---- names ----
def known():
    out = {}
    for ours, theirs in TABLE['bones'].items():
        for side in ('L', 'R') if '$' in ours else ('',):
            for joint in range(3) if '#' in ours else (None,):
                for word in theirs:
                    for s in TABLE['side'][side] if side else ('',):
                        w = word.replace('$', s)
                        if joint is not None: w = w.replace('0#', '0' + (str(joint) if joint else '')).replace('+', str(joint + 1)); w = re.sub(r'(\d)#', lambda m: m[1] + (str(joint) if joint else ''), w)
                        out.setdefault(w, ours.replace('$', side).replace('#', str(joint) if joint is not None else ''))
    return out
KNOWN = known()
def plain(n):
    n = n.split('|')[-1].lower(); 
    for p in TABLE['prefix']: n = re.sub('^' + p, '', n.strip(' _.-'))
    return re.sub(r'[\s_.\-:]', '', n)
def name_bones(names, given={}):
    """ours for theirs; a name of ours is given out once, to the first bone from the hips outwards; the rest keep their own"""
    out = [];used = set()
    for n in names:
        o = given.get(n) or KNOWN.get(plain(n)); 
        if o in used: o = None
        if o: used.add(o)
        out.append(o or n)
    return out

# ---- reading: both give the same thing ----
class Person:
    """P, N, UV, C (colour), J, W per corner; I triangles; part per triangle; parts [{name, colour, picture}]; names, parent, bind (world, 4x4) of the bones; shapes {name: (dP, dN)}; clips {name: (times, {bone: (T, R 3x3)})}"""
def from_fbx(path):
    S = Scene(path); o = Person(); order = []; bones = {b for i, n in S.obj.items() if n[0] == 'Deformer' and n[1][2] == 'Cluster' for b in S.kids(i, 'Model')}
    top = set()
    for b in bones:
        while S.parent(b) is not None and S.obj[S.parent(b)][1][2] in ('LimbNode', 'Root', 'Limb'): b = S.parent(b)
        top.add(b)
    def walk(i): order.append(i); [walk(k) for k in S.kids(i, 'Model') if S.obj[k][1][2] != 'Mesh']
    [walk(i) for i in S.models if i in top]; at = {b: k for k, b in enumerate(order)}; bind = {}; A = [[] for _ in range(8)]; o.parts = []; o.shapes = {}; seen = 0
    for gi, g in [(i, n) for i, n in S.obj.items() if n[0] == 'Geometry' and n[1][2] == 'Mesh']:
        mi = next((b for b, _ in S.up.get(gi, []) if b in S.models), None)
        if mi is None: continue
        V = child(g, 'Vertices')[1][0].reshape(-1, 3); ix = child(g, 'PolygonVertexIndex')[1][0]; ends = np.nonzero(ix < 0)[0]; ix = np.where(ix < 0, ~ix, ix); st = np.r_[0, ends[:-1] + 1]
        def layer(kind, val, idx, w):
            e = child(g, kind)
            if not e: return None
            v = child(e, val)[1][0].reshape(-1, w); k = child(e, idx); k = k[1][0] if k and child(e, 'ReferenceInformationType')[1][0] == 'IndexToDirect' else None; v = v[k] if k is not None else v
            return v if child(e, 'MappingInformationType')[1][0] == 'ByPolygonVertex' else v[ix] if 'ByVert' in child(e, 'MappingInformationType')[1][0] else np.repeat(v[:1], len(ix), 0)
        N = layer('LayerElementNormal', 'Normals', 'NormalsIndex', 3); U = layer('LayerElementUV', 'UV', 'UVIndex', 2); C = layer('LayerElementColor', 'Colors', 'ColorIndex', 4)
        e = child(g, 'LayerElementMaterial'); v = child(e, 'Materials')[1][0] if e else np.zeros(1, int); m = np.repeat(v, len(ends)) if len(v) == 1 else v; mats = S.kids(mi, 'Material'); first = len(o.parts)
        for a in mats or [None]:
            p = props(S.obj[a]) if a else {}; t = [S.obj[k] for k, w in S.down.get(a, []) if w and 'Diffuse' in w and S.obj.get(k, [0])[0] == 'Texture'] if a else []; f = child(t[0], 'RelativeFilename') if t else None
            o.parts.append(dict(name=S.name.get(a, 'part'), mesh=S.name[mi], colour=[float(x) for x in p.get('DiffuseColor', p.get('Diffuse', [1, 1, 1]))[:3]], picture=re.split(r'[\\/]', f[1][0])[-1] if f else None))
        W = np.zeros((len(V), len(order))); geo = None
        for s in S.kids(gi, 'Deformer', 'Skin'):
            for c in S.kids(s, 'Deformer', 'Cluster'):
                b = S.kids(c, 'Model')[0]; L = child(S.obj[c], 'TransformLink')[1][0].reshape(4, 4).T; bind[b] = L; geo = L @ child(S.obj[c], 'Transform')[1][0].reshape(4, 4).T if geo is None else geo
                if child(S.obj[c], 'Indexes'): W[child(S.obj[c], 'Indexes')[1][0], at[b]] += child(S.obj[c], 'Weights')[1][0]
        rigid = geo is None; geo = S.world(mi) if rigid else geo
        if rigid:  # a thing that hangs on one bone
            b = S.parent(mi)
            while b is not None and b not in at: b = S.parent(b)
            W[:, at.get(b, 0)] = 1
        G = np.linalg.inv(geo[:3, :3]).T; P = V @ geo[:3, :3].T + geo[:3, 3]; tri = np.array([[a, i, i + 1, p] for p, (a, b) in enumerate(zip(st, ends)) for i in range(a + 1, b)])
        N = N if N is not None else flat(P[ix], tri[:, :3]); wd = np.argsort(-W, 1)[:, :4]
        for k, v in enumerate((P[ix], N @ G.T, U if U is not None else np.zeros((len(ix), 2)), C if C is not None else np.ones((len(ix), 4)), wd[ix], np.take_along_axis(W, wd, 1)[ix], tri[:, :3] + seen, m[tri[:, 3]] + first)): A[k].append(v)
        for d in S.kids(gi, 'Deformer', 'BlendShape'):
            for c in S.kids(d, 'Deformer', 'BlendShapeChannel'):
                for q in S.kids(c, 'Geometry', 'Shape'):
                    j = child(S.obj[q], 'Indexes')[1][0]; D = np.zeros((len(V), 3)); E = np.zeros((len(V), 3)); D[j] = child(S.obj[q], 'Vertices')[1][0].reshape(-1, 3)
                    if child(S.obj[q], 'Normals'): E[j] = child(S.obj[q], 'Normals')[1][0].reshape(-1, 3)
                    o.shapes.setdefault(S.name[q], []).append((seen, (D @ geo[:3, :3].T)[ix], (E @ G.T)[ix]))
        seen += len(ix)
    gather(o, A); o.names = [S.name[i] for i in order]; o.parent = [at.get(S.parent(i), -1) for i in order]
    o.bind = np.array([bind.get(i, S.world(i)) for i in order]); o.above = {k: S.world(S.parent(i)) if S.parent(i) is not None else np.eye(4) for k, i in enumerate(order) if o.parent[k] < 0}
    o.clips = {}
    if any(n[0] == 'AnimationCurve' and len(child(n, 'KeyTime')[1][0]) > 1 for n in S.obj.values()): M = S.moves(30); o.clips['take'] = {k: M[S.name[i]] for k, i in enumerate(order)}
    o.upright = {1: np.eye(3), 2: np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]])}.get(int(S.axes.get('UpAxis', [1])[0]), np.eye(3)); return o
def gather(o, A):
    if A[0]: o.P, o.N, o.UV, o.C, o.J, o.W, o.I, o.part = [np.concatenate(a) for a in A]
def flat(P, I):
    N = np.zeros_like(P); n = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); [np.add.at(N, I[:, k], n) for k in range(3)]; return N
def turn(q):
    x, y, z, w = np.moveaxis(np.asarray(q, float) / np.linalg.norm(q, axis=-1, keepdims=True), -1, 0)
    return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(np.shape(x) + (3, 3))
def from_gltf(path):
    b = open(path, 'rb').read(); blob = None
    if b[:4] == b'glTF':
        n = struct.unpack_from('<I', b, 12)[0]; g = json.loads(b[20:20 + n]); blob = b[28 + n:] if len(b) > 28 + n else None
    else: g = json.loads(b)
    here = os.path.dirname(os.path.abspath(path)); bufs = []
    for q in g.get('buffers', []):
        u = q.get('uri')
        if u and not u.startswith('data:'):
            p = os.path.abspath(os.path.join(here, u)); assert p.startswith(here + os.sep), 'a file outside the folder: ' + u; bufs.append(open(p, 'rb').read())
        else: bufs.append(blob if u is None else base64.b64decode(u.split(',', 1)[1]))
    TY = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; WD = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)
    def acc(i):
        a = g['accessors'][i]; t = np.dtype(TY[a['componentType']]); w = WD[a['type']]; o = np.zeros((a['count'], w), t)
        def view(v, off, n, t, w): v = g['bufferViews'][v]; s = v.get('byteStride') or t.itemsize * w; return np.ndarray((n, w), t, bufs[v['buffer']], v.get('byteOffset', 0) + off, (s, t.itemsize)).copy()
        if 'bufferView' in a: o = view(a['bufferView'], a.get('byteOffset', 0), a['count'], t, w)
        if 'sparse' in a: s = a['sparse']; j = view(s['indices']['bufferView'], s['indices'].get('byteOffset', 0), s['count'], np.dtype(TY[s['indices']['componentType']]), 1)[:, 0]; o[j] = view(s['values']['bufferView'], s['values'].get('byteOffset', 0), s['count'], t, w)
        return o.astype(float) / np.iinfo(t).max if a.get('normalized') else o
    nodes = g['nodes']; up = {c: i for i, n in enumerate(nodes) for c in n.get('children', [])}
    def local(n):
        if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
        M = np.eye(4); M[:3, :3] = turn(n.get('rotation', [0, 0, 0, 1])) * np.array(n.get('scale', [1, 1, 1])); M[:3, 3] = n.get('translation', [0, 0, 0]); return M
    world = lambda i: local(nodes[i]) if i not in up else world(up[i]) @ local(nodes[i])
    skins = g.get('skins', []); joints = {j for s in skins for j in s['joints']} or {c['target'].get('node') for a in g.get('animations', []) for c in a['channels']}; assert joints, 'no skeleton in it'; order = []
    for j in list(joints):  # what lies between two joints belongs to them
        way = []; k = j
        while k in up and k not in joints - {j}: k = up[k]; way.append(k)
        if way and way[-1] in joints: joints |= set(way)
    def walk(i): order.append(i) if i in joints else None; [walk(c) for c in nodes[i].get('children', [])]
    [walk(i) for i in range(len(nodes)) if i not in up]; at = {j: k for k, j in enumerate(order)}; o = Person(); bind = {}; A = [[] for _ in range(8)]; o.shapes = {}; seen = 0; o.parts = []
    for s in skins:
        inv = acc(s['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1) if 'inverseBindMatrices' in s else None
        for k, j in enumerate(s['joints']): bind.setdefault(j, np.linalg.inv(inv[k]) if inv is not None else world(j))
    for m in g.get('materials', []) + [{}]:
        p = m.get('pbrMetallicRoughness', {}); t = p.get('baseColorTexture'); c = p.get('baseColorFactor', [1, 1, 1, 1]); im = g['images'][g['textures'][t['index']]['source']] if t else None
        o.parts.append(dict(name=m.get('name', 'part'), colour=[round(x, 4) for x in c[:3]], rough=p.get('roughnessFactor', 1), picture=(im.get('uri') if im and not im.get('uri', 'data:').startswith('data:') else im.get('name', 'inside')) if im else None))
    for i, n in enumerate(nodes):
        if 'mesh' not in n: continue
        me = g['meshes'][n['mesh']]; sk = skins[n['skin']] if 'skin' in n else None; X = np.eye(4) if sk else world(i)
        for pr in me['primitives']:
            a = pr['attributes']; P = acc(a['POSITION']) @ X[:3, :3].T + X[:3, 3]; c = len(P); I = (acc(pr['indices'])[:, 0].astype(int) if 'indices' in pr else np.arange(c)).reshape(-1, 3); assert pr.get('mode', 4) == 4
            N = acc(a['NORMAL']) @ np.linalg.inv(X[:3, :3]) if 'NORMAL' in a else flat(P, I); J = np.zeros((c, 4), int); W = np.zeros((c, 4)); W[:, 0] = 1
            if sk:
                J = np.concatenate([np.array([at[j] for j in sk['joints']])[acc(a[f'JOINTS_{k}']).astype(int)] for k in range(3) if f'JOINTS_{k}' in a], 1); W = np.concatenate([acc(a[f'WEIGHTS_{k}']).astype(float) for k in range(3) if f'WEIGHTS_{k}' in a], 1); s = np.argsort(-W, 1)[:, :4]; J = np.take_along_axis(J, s, 1); W = np.take_along_axis(W, s, 1)
            else:
                k = i
                while k in up and k not in at: k = up[k]
                J[:, 0] = at.get(k, 0)
            uv = acc(a['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in a else np.zeros((c, 2)); C = acc(a['COLOR_0']).astype(float) if 'COLOR_0' in a else np.ones((c, 4)); C = np.c_[C, np.ones(c)] if C.shape[1] == 3 else C
            for k, v in enumerate((P, N, np.c_[uv[:, 0], 1 - uv[:, 1]], C, J, W, I + seen, np.full(len(I), pr.get('material', len(o.parts) - 1)))): A[k].append(v)
            for k, t in enumerate(pr.get('targets', [])):
                nm = me.get('extras', {}).get('targetNames', [])
                o.shapes.setdefault(nm[k] if k < len(nm) else f'shape{k}', []).append((seen, acc(t['POSITION']) @ X[:3, :3].T, acc(t['NORMAL']) @ np.linalg.inv(X[:3, :3]) if 'NORMAL' in t else np.zeros((c, 3))))
            seen += c
    gather(o, A); o.names = [nodes[j].get('name', f'bone{j}') for j in order]; near = lambda j: next((at[k] for k in iter_up(j, up) if k in at), -1)
    o.parent = [near(j) for j in order]; o.bind = np.array([bind.get(j, world(j)) for j in order]); o.above = {k: world(up[j]) if j in up else np.eye(4) for k, j in enumerate(order) if o.parent[k] < 0}; o.clips = {}; o.upright = np.eye(3)
    for an in g.get('animations', []):
        ch = {}; T = [acc(s['input'])[:, 0] for s in an['samplers']]; end = max(t.max() for t in T); t = np.arange(int(round(end * 30)) + 1) / 30
        for c in an['channels']:
            j = c['target'].get('node'); s = an['samplers'][c['sampler']]
            if j not in at or c['target']['path'] not in ('rotation', 'translation'): continue
            v = acc(s['output']).astype(float); x = acc(s['input'])[:, 0]; v = v[1::3] if s.get('interpolation') == 'CUBICSPLINE' else v
            if c['target']['path'] == 'rotation':
                for k in range(1, len(v)): v[k] *= 1 if (v[k] * v[k - 1]).sum() >= 0 else -1
            f = np.clip(np.searchsorted(x, t, 'right') - 1, 0, max(len(x) - 2, 0)); w = np.clip((t - x[f]) / np.maximum((x[np.minimum(f + 1, len(x) - 1)] - x[f]), 1e-9), 0, 1)[:, None] * (s.get('interpolation') != 'STEP'); ch[(at[j], c['target']['path'])] = v[f] * (1 - w) + v[np.minimum(f + 1, len(x) - 1)] * w
        R = {}
        for k, j in enumerate(order):
            L = local(nodes[j]); q = ch.get((k, 'rotation')); R[k] = (ch.get((k, 'translation'), np.repeat(L[None, :3, 3], len(t), 0)), turn(q) if q is not None else np.repeat((L[:3, :3] / np.linalg.norm(L[:3, :3], axis=0))[None], len(t), 0))
        o.clips[an.get('name', f'clip{len(o.clips)}')] = R
    return o
def iter_up(j, up):
    while j in up: j = up[j]; yield j

# ---- into our figure: metres, y up, facing z, soles at 0; no bone carries a scale ----
def ours(o, tall=None, turned=0):
    a = turned * np.pi / 180; R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]) @ o.upright; P = o.P @ R.T; k = (tall or 1.7) / (P[:, 1].max() - P[:, 1].min()) if tall else (1 if .8 < np.ptp(P[:, 1]) < 2.6 else .01)
    low = P[:, 1].min() * k; o.P = P * k - [0, low, 0]; N = o.N @ R.T; o.N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12); o.shapes = {n: [(s, d @ R.T * k, e @ R.T) for s, d, e in L] for n, L in o.shapes.items()}
    B = np.repeat(np.eye(4)[None], len(o.names), 0); o.size = np.linalg.norm(o.bind[:, :3, :3], axis=1).mean(1)
    for i, M in enumerate(o.bind): B[i, :3, :3] = R @ (M[:3, :3] / np.linalg.norm(M[:3, :3], axis=0)); B[i, :3, 3] = R @ M[:3, 3] * k - [0, low, 0]
    o.k = k; o.R = R; o.low = low; o.B = B; o.L = np.array([B[i] if p < 0 else np.linalg.inv(B[p]) @ B[i] for i, p in enumerate(o.parent)]); return o
def prune(o, names):
    """the hips become the first bone: what is above them and bones that carry nothing (helpers, ends) go; whoever hung there hangs on the next one that stays"""
    n = len(names); hip = names.index('hips') if 'hips' in names else 0; way = lambda i: [i] + (way(o.parent[i]) if o.parent[i] >= 0 else []); above = set(way(hip)[1:]); known = set(KNOWN.values()); need = set()
    used = {i for i in np.unique(o.J[o.W > 1e-4]).tolist() if names[i] not in ('headfront', 'head_end')}  # some faces hang a little on such ends: they go to the head
    for i in range(n):
        if i in used or (names[i] in known and i not in above): need |= set(way(i))
    keep = [hip] + [i for i in range(n) if i in need and i not in above and i != hip]; to = {}
    for i in range(n): to[i] = next((q for q in way(i) if q in keep), hip)
    order = [];walk = lambda i: (order.append(i), [walk(k) for k in keep if k != hip and to[o.parent[k]] == i]) ; walk(hip); assert len(order) == len(keep); at = {i: k for k, i in enumerate(order)}
    o.J = np.array([at[to[i]] for i in range(n)])[o.J]; o.order = order; o.parents = [-1] + [at[to[o.parent[i]]] for i in order[1:]]; o.B2 = o.B[order]; o.L2 = local(o.B2, o.parents); return [names[i] for i in order]
# ---- one way of holding the bones for all: a turn is told against one common pose (arms straight out, legs straight down), so a movement fits every figure ----
CHAIN = {'spine1': 'hips', 'spine2': 'spine1', 'chest': 'spine2', 'neck': 'chest', 'head': 'neck', 'jaw': 'head'}
for _s in 'LR':
    CHAIN.update({'clav' + _s: 'chest', 'arm' + _s: 'clav' + _s, 'fore' + _s: 'arm' + _s, 'hand' + _s: 'fore' + _s, 'thigh' + _s: 'hips', 'shin' + _s: 'thigh' + _s, 'foot' + _s: 'shin' + _s, 'toe' + _s: 'foot' + _s, 'eye' + _s: 'head', 'lid' + _s: 'head'})
    CHAIN.update({f'{f}{j}{_s}': f'{f}{j - 1}{_s}' if j else 'hand' + _s for f in ('thumb', 'index', 'middle', 'ring', 'little') for j in range(3)})
def swing(a, b):
    """the shortest turn that takes direction a into direction b"""
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def palm(o, at, A, side):
    """by how much the hand has to roll round the arm for the thumb to point to the front: out of the finger bones, else out of the shape of the hand"""
    h = at.get('hand' + side)
    if h is None: return None
    P = o.B2[:, :3, 3]
    if 'index0' + side in at and 'little0' + side in at: w = P[at['index0' + side]] - P[at['little0' + side]]
    else:
        if not hasattr(o, 'P'): return None
        q = (o.P[(o.W * (o.J == h)).sum(1) > .6] - P[h]) @ A[h].T; q = np.unique(np.round(q, 4), axis=0)[:, 1:]; q = q - np.median(q, 0); w = np.linalg.eigh(q.T @ q)[1][:, -1]; w = A[h].T @ np.r_[0, w * (1 if w[1] > 0 else -1)]  # the broad side of the hand; of its two ends the one that asks for the smaller roll
    w = A[h] @ w; return float((np.pi / 2 - np.arctan2(w[2], w[1]) + np.pi) % (2 * np.pi) - np.pi)
def common(o, names):
    """after prune(): new parents by CHAIN, new axes; o.axes is what a recorded turn is multiplied with"""
    at = {n: i for i, n in enumerate(names)}; up = [-1] + [at.get(CHAIN.get(n), o.parents[i]) for i, n in enumerate(names)][1:]; order = []; walk = lambda i: (order.append(i), [walk(k) for k in range(len(names)) if up[k] == i]); walk(0); assert len(order) == len(names); new = {i: k for k, i in enumerate(order)}
    names = [names[i] for i in order]; o.order = [o.order[i] for i in order]; o.parents = [-1] + [new[up[i]] for i in order[1:]]; o.J = np.array([new[i] for i in range(len(order))])[o.J]; o.B2 = o.B2[order]; at = {n: i for i, n in enumerate(names)}; P = o.B2[:, :3, 3]; A = [np.eye(3) for _ in names]
    for i, n in enumerate(names):
        side = 1 if n[-1] == 'L' else -1; kid = {'clav': 'arm', 'arm': 'fore', 'fore': 'hand', 'thigh': 'shin', 'shin': 'foot'}.get(n[:-1]); f = n[:-2] in ('index', 'middle', 'ring', 'little')
        if kid and kid + n[-1] in at: A[i] = swing(P[at[kid + n[-1]]] - P[i], np.array([side, 0., 0]) if kid in ('arm', 'fore', 'hand') else np.array([0., -1, 0]))
        elif n[:-1] in ('hand',) or n[:-2] == 'thumb' or f: A[i] = A[o.parents[i]]
        elif n[:-1] in ('foot',) and 'toe' + n[-1] in at: d = P[at['toe' + n[-1]]] - P[i]; A[i] = swing(np.array([d[0], 0, d[2]]), np.array([0, 0, 1.]))
        elif n[:-1] == 'toe': A[i] = A[o.parents[i]]
        elif n not in CHAIN and i: A[i] = A[o.parents[i]]
    # hands: some are modelled with the palm to the front, some with the palm down. In the common pose it looks down and the thumb to the front
    o.roll = {}
    for side in 'LR':
        a = palm(o, at, A, side)
        if a is None: continue
        o.roll[side] = round(float(np.degrees(a))); s = 1 if side == 'L' else -1; X = lambda f: np.array([[1, 0, 0], [0, np.cos(a * f), -np.sin(a * f)], [0, np.sin(a * f), np.cos(a * f)]])
        for i, n in enumerate(names):
            f = {'arm': .15, 'fore': .6}.get(n[:-1], 1 if n[:-1] == 'hand' or n[:-2] in ('thumb', 'index', 'middle', 'ring', 'little') else 0)
            if f and n[-1] == side: A[i] = X(f) @ A[i]
    if getattr(o, 'made', None):  # fingers found in a spread hand: at rest they lie nearly side by side
        for f in ('index', 'middle', 'ring', 'little'):
            for side in 'LR':
                b = [at.get(f'{f}{j}{side}') for j in range(3)]
                if None in b: continue
                d = A[b[0]] @ (P[b[2]] - P[b[0]]); w = -np.arctan2(-d[2], abs(d[0])) * (1 if side == 'L' else -1) * .8; Y = np.array([[np.cos(w), 0, np.sin(w)], [0, 1, 0], [-np.sin(w), 0, np.cos(w)]])
                for i in b: A[i] = Y @ A[i]
    o.axes = np.array([o.B2[i, :3, :3].T @ A[i].T for i in range(len(names))]); o.B2 = o.B2.copy(); o.B2[:, :3, :3] = o.B2[:, :3, :3] @ o.axes; o.L2 = local(o.B2, o.parents); return names
def local(B, parent): return np.array([B[i] if p < 0 else np.linalg.inv(B[p]) @ B[i] for i, p in enumerate(parent)])
def quats(R):
    """turns as x y z w, the short way round from picture to picture"""
    Q = np.array([quat(r) for r in R])
    for i in range(1, len(Q)): Q[i] *= 1 if (Q[i] * Q[i - 1]).sum() >= 0 else -1
    return Q
def world(o, take):
    """where the bones that stay are in every picture of a take, in our measure: places, turns; the take may come from another file with the same bones"""
    n = len(next(iter(take.values()))[0]); P = {}; R = {}
    for i, p in enumerate(o.parent):
        T, Q = take[i]; A = o.above.get(i, np.eye(4)); a = np.linalg.norm(A[:3, :3], axis=0)
        P[i], R[i] = (T @ A[:3, :3].T + A[:3, 3], (A[:3, :3] / a) @ Q) if p < 0 else (P[p] + np.einsum('nij,nj->ni', R[p], T * o.size[p]), R[p] @ Q)
    return np.array([P[i] @ o.R.T * o.k - [0, o.low, 0] for i in o.order]), np.array([o.R @ R[i] @ (o.axes[k] if hasattr(o, 'axes') else np.eye(3)) for k, i in enumerate(o.order)])
def stride(P, names):
    """metres a second the ground has to pass under whoever moves on the spot (or does cover the way), told by the foot that stands"""
    f = [names.index(b) for b in ('toeL', 'toeR') if b in names] or [names.index(b) for b in ('footL', 'footR') if b in names]
    if not f or P.shape[1] < 4: return 0.
    A = P[f]; v = (A[:, 1:] - A[:, :-1])[..., 2] * 30; low = A[:, 1:, 1] < A[..., 1].min() + .025; go = (P[0, -1, 2] - P[0, 0, 2]) / (P.shape[1] - 1) * 30; q = float(go - np.median(v[low])); return q if q > .15 else 0.
def moves(o, names, path, want, sex='m', shared=False):
    """shared: for every figure in the common pose; then no bone moves away from where it hangs"""
    F = File(); C = {}; rest = o.L2[:, :3, 3]; files = {}
    for c, s in (want or {re.sub(r'\W', '', k.split('|')[-1]).lower(): dict(take=k) for k in o.clips}).items():
        q, qn = s.get('of', (o, names)); takes = q.clips
        if s.get('file'):
            f = s['file']
            if f not in files:
                files[f] = {}
                for t, v in recorded(f).items(): assert set(q.names) <= set(v), 'other bones in ' + f; files[f][t] = {i: v[a] for i, a in enumerate(q.names)}
            takes = files[f]
        if not takes: print('no movement for', c); continue
        P, R = world(q, takes[s.get('take') or next(iter(takes))])
        if q is not o: k = [qn.index(n) for n in names]; P = P[k] * (rest[0, 1] / q.L2[0, 1, 3]); R = R[k]  # another figure's movement, only for the common pose
        if s.get('pose'): P, R = s['pose'](names, P.copy(), R.copy())
        N = P.shape[1]; fps = s.get('fps', 20); secs = min((N - 1) / 30, s.get('most', 1e9)); k = max(int(round(secs * fps)), 1); fps = k / secs if secs else fps
        way = stride(P, names) * (secs if s.get('loop', 1) else 0)
        T = [P[0]]; Q = [quats(R[0])]
        for b, p in list(enumerate(o.parents))[1:]: B = R[p].transpose(0, 2, 1); T.append(np.einsum('nij,nj->ni', B, P[b] - P[p])); Q.append(quats(B @ R[b]))
        T = np.array(T); Q = np.array(Q); x = np.arange(k + 1) * secs / k * 30; m = int(.6 * fps)
        def at(A, x): i = np.minimum(x.astype(int), max(N - 2, 0)); w = np.clip(x - i, 0, 1)[None, :, None]; return A[:, i] * (1 - w) + A[:, np.minimum(i + 1, N - 1)] * w
        T1, Q1 = at(T, x), at(Q, x)
        if s.get('loop') and secs < (N - 1) / 30 - .65:  # what follows the cut runs into the beginning again
            y = x[-1] + np.arange(m) * 30 / fps; w = np.linspace(1, 0, m); w = (w * w * (3 - 2 * w))[None, :, None]; e = at(Q, y); e *= np.where((e * Q1[:, :m]).sum(-1, keepdims=True) < 0, -1, 1); Q1[:, :m] = Q1[:, :m] * (1 - w) + e * w; T1[:, :m] = T1[:, :m] * (1 - w) + at(T, y) * w
        T = T1; Q = Q1 / np.linalg.norm(Q1, axis=-1, keepdims=True)
        for i in range(1, k + 1): Q[:, i] *= np.where((Q[:, i] * Q[:, i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
        far = 1 - np.abs((Q[1:, 0] * Q[1:, -1]).sum(1)).min(initial=1); loop = int(s.get('loop', far < .004)); go = (T[0, -1] - T[0, 0]) * loop; go[1] = 0;
        if np.abs(T[0]).max() > 3.2: T[0] -= T[0, :1] * [1, 0, 1] + np.linspace(0, 1, k + 1)[:, None] * go; go = go * 0  # too far for two bytes: on the spot
        D = T - rest[:, None]
        turns = [b for b in range(len(names)) if np.abs(Q[b] - Q[b, :1]).max() > 2e-3]; shifts = [b for b in range(1, len(names)) if not shared and np.abs(D[b]).max() > 6e-4]; still = [b for b in range(len(names)) if b not in turns]; q16 = lambda a: np.round(a * 32767).astype('<i2')
        F.put(c + '.q', q16(Q[turns].transpose(1, 0, 2))); F.put(c + '.s', q16(Q[still, 0])); F.put(c + '.t', i16(D[shifts].transpose(1, 0, 2), 1e-4)); F.put(c + '.r', i16(T[0], 1e-4))
        C[c] = dict(n=k + 1, fps=round(fps, 4), loop=loop, turns=turns, still=still, shifts=shifts, secs=round(secs, 3), stride=round(way, 3) if loop else 0, go=[round(float(x), 3) for x in go])
    if not C: return None
    F.head.update(sex=sex, shared=shared, bones=names, hip=round(float(rest[0, 1]), 4), clips=C); return dict(size=F.save(path), clips={c: [v['secs'], v['loop'], v['stride'], v['go'], len(v['turns']), len(v['shifts'])] for c, v in C.items()})
def simplify(I, P, want):
    import meshoptimizer as mo
    d = np.zeros(I.size, 'u4'); n = mo.simplify(d, I.reshape(-1).astype('u4'), P.astype('f4'), target_index_count=max(want * 3, 12), target_error=.5, result_error=np.zeros(1, 'f4')); return d[:n]
def write(o, path, s):
    all_ = name_bones(o.names, s.get('names', {})); names = prune(o, all_); drop = s.get('drop', []); hold = np.array([o.parts[p].get('mesh') not in drop and o.parts[p]['name'] not in drop for p in range(len(o.parts))]); I = o.I[hold[o.part]]; part = o.part[hold[o.part]]; s4 = o.W / np.maximum(o.W.sum(1, keepdims=True), 1e-9); b8 = np.round(s4 * 255).astype(int); b8[:, 0] += 255 - b8.sum(1)
    assert len(names) < 256; U = np.abs(o.UV).max() if len(o.UV) else 1; U = max(U, 1)
    key = np.c_[np.round(o.P * 2e4), np.round(o.N * 100), np.round(o.UV * 16384), np.round(o.C * 255), o.J * (b8 > 0), b8]; mark = np.zeros((len(o.P), 1))
    for L in o.shapes.values():
        for a, d, _ in L: mark[a:a + len(d), 0] += np.round(d * 1e5) @ [1, 97, 9973]
    kind = np.zeros((len(o.P), 1)); kind[I.reshape(-1), 0] = np.repeat(part, 3); _, first, inv = np.unique(np.c_[key, mark, kind].astype(np.int64), axis=0, return_index=True, return_inverse=True); I = inv.reshape(-1)[I]; order = np.argsort(part, kind='stable'); I = I[order]; part = part[order]
    rank = {}; [rank.setdefault(q, len(rank)) for q in I.reshape(-1).tolist()]; I = np.array([rank[q] for q in I.reshape(-1).tolist()]).reshape(-1, 3); src = first[np.array(list(rank))]; P = o.P[src]; F = File(); n = len(src); assert n < 65536
    F.put('p', i16(P, 1e-4)); F.put('n', np.round(o.N[src] * 127).astype('i1')); F.put('uv', i16(o.UV[src], U / 32767)); F.put('bones', (o.J * (b8 > 0))[src].astype('u1')); F.put('shares', b8[src].astype('u1')); F.put('index', I.astype('<u2'))
    if o.C.min() < .999: F.put('colour', np.round(np.clip(o.C[src], 0, 1) * 255).astype('u1'))
    groups = [[int(k), int(np.nonzero(part == k)[0][0] * 3), int((part == k).sum() * 3)] for k in np.unique(part)]; L = [groups]
    for l, want in enumerate(s.get('levels', [3000, 700])):
        J = []; gg = []
        for k, a, c in groups: d = simplify(I[a // 3:(a + c) // 3], P, want * c // I.size) if I.size // 3 > want else I[a // 3:(a + c) // 3].reshape(-1); gg.append([k, len(J), len(d)]); J += d.tolist()
        F.put(f'index{l + 1}', np.array(J).astype('<u2')); L.append(gg)
    want = s.get('shapes') or {re.sub(r'\W', '', q): [q] for q in o.shapes}; have = {}
    for nm, theirs in want.items():
        d = np.zeros_like(o.P); e = np.zeros_like(o.P)
        for t in theirs:
            for a, x, y in o.shapes.get(t, []): d[a:a + len(x)] += x; e[a:a + len(y)] += y
        d, e = d[src], e[src]; j = np.nonzero(np.abs(d).max(1) > 3e-5)[0]
        if len(j): have[nm] = [len(j), round(float(np.linalg.norm(d, axis=1).max() * 1000), 1)]; F.put(nm + '.i', j.astype('<u2')); F.put(nm + '.p', i16(d[j], 1e-5)); F.put(nm + '.n', np.clip(np.round(e[j] * 63), -127, 127).astype('i1'))
    F.put('bone.p', o.L2[:, :3, 3].astype('<f4')); F.put('bone.q', np.array([quat(m[:3, :3]) for m in o.L2]).astype('<f4'))
    F.head.update(sex=s.get('sex', 'm'), corners=n, triangles=len(I), unit=1e-4, fine=1e-5, uvs=U / 32767, bones=names, parent=o.parents, shapes=have, levels=L, parts=o.parts, tall=round(float(P[:, 1].max()), 3)); size = F.save(path)
    return dict(size=size, corners=n, triangles=[sum(g[2] for g in l) // 3 for l in L], parts=[p['name'] for p, h in zip(o.parts, hold) if h], bones=len(names), gone=len(all_) - len(names), unnamed=[b for i, b in zip(o.order, names) if o.names[i] == b and b not in KNOWN.values()], missing=[b for b in ('hips', 'spine1', 'chest', 'head', 'armL', 'foreL', 'handL', 'thighL', 'shinL', 'footL', 'armR', 'thighR') if b not in names], shapes=len(have), moves=moves(o, names, path.replace('.bin', '-moves.bin'), s.get('clips'), s.get('sex', 'm')))
def recorded(path):
    """the movements of a file that may hold nothing but a skeleton: {take: {bone: (places, turns)}}"""
    if path.lower().endswith('.fbx'): return {'take': Scene(path).moves(30)}
    o = from_gltf(path); return {t: {o.names[i]: v for i, v in c.items()} for t, c in o.clips.items()}
def read(path): return from_gltf(path) if path.lower().endswith(('.glb', '.gltf')) else from_fbx(path)
if __name__ == '__main__':
    s = json.loads(sys.argv[3]) if len(sys.argv) > 3 else {}; o = ours(read(sys.argv[1]), s.get('tall'), s.get('turn', 0)); print(json.dumps(write(o, sys.argv[2], s), indent=1))
