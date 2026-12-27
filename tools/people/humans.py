"""Whole people out of Microsoft Rocketbox (MIT): python3 tools/people/humans.py [name ...] -> js/th/humans/files/NAME.bin and pictures. See js/th/humans/README.md"""
import json, os, struct, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from fbx import Scene, child, quat
RB = os.path.expanduser(os.environ.get('RB', '~/thai/rb')) + '/repo/Assets/'; OUT = HERE + '/../../js/th/humans/files/'
# name -> folder, pictures' prefix is found there; what may be changed: skin (warmth), hair (how dark), cloth
WHO = json.load(open(HERE + '/humans.json'))
SHAPES = {'blinkL': ['AK_09'], 'blinkR': ['AK_10'], 'open': ['AK_25'], 'aa': ['AA_VI_10'], 'ee': ['AA_VI_11'], 'ih': ['AA_VI_12'], 'oh': ['AA_VI_13'], 'ou': ['AA_VI_14'], 'mm': ['AA_VI_01'], 'ff': ['AA_VI_02'], 'ss': ['AA_VI_07'],
          'smile': ['AK_44', 'AK_45'], 'sad': ['AK_30', 'AK_31'], 'brow': ['AK_03', 'AK_04', 'AK_05'], 'worry': ['AK_03'], 'frown': ['AK_01', 'AK_02'], 'squint': ['AK_19', 'AK_20'], 'stare': ['AK_21', 'AK_22'], 'cheek': ['AK_07', 'AK_08'],
          'down': ['AK_11', 'AK_12'], 'up': ['AK_17', 'AK_18']}
MM = 1e-5
class File:
    def __init__(s): s.head = {}; s.data = b''; s.at = {}
    def put(s, name, a): s.data += b'\0' * (-len(s.data) % 4); s.at[name] = [len(s.data), int(a.size), a.dtype.str[1:]]; s.data += a.tobytes()
    def save(s, path):
        h = json.dumps({**s.head, 'at': s.at}, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
        open(path, 'wb').write(b'HMAN' + struct.pack('<I', len(h)) + h + s.data); return os.path.getsize(path)
small = lambda n: n.replace('Bip01 ', '').replace(' ', '') if n != 'Bip01' else 'root'
def layer(g, kind, val, idx):
    e = child(g, kind); v = child(e, val)[1][0]; r = child(e, 'ReferenceInformationType')[1][0]; m = child(e, 'MappingInformationType')[1][0]
    return v, (child(e, idx)[1][0] if r == 'IndexToDirect' and child(e, idx) else None), m
def mesh(S):
    gi = next(i for i, n in S.obj.items() if n[0] == 'Geometry' and n[1][2] == 'Mesh'); g = S.obj[gi]; mi = next(b for b, _ in S.up[gi] if b in S.models)
    V = child(g, 'Vertices')[1][0].reshape(-1, 3); ix = child(g, 'PolygonVertexIndex')[1][0]; ends = np.nonzero(ix < 0)[0]; ix = np.where(ix < 0, ~ix, ix); st = np.concatenate([[0], ends[:-1] + 1])
    v, k, m = layer(g, 'LayerElementNormal', 'Normals', 'NormalsIndex'); N = v.reshape(-1, 3); N = N[k] if k is not None else N; N = N if m == 'ByPolygonVertex' else N[ix]
    v, k, m = layer(g, 'LayerElementUV', 'UV', 'UVIndex'); U = v.reshape(-1, 2); U = U[k] if k is not None else U
    v = child(child(g, 'LayerElementMaterial'), 'Materials')[1][0]; mats = np.broadcast_to(v, len(ends)) if len(v) == 1 else v
    names = [S.name[a] for a in S.kids(mi, 'Material')]
    tri = [];mt = []
    for p, (a, b) in enumerate(zip(st, ends)):
        for i in range(a + 1, b): tri.append([a, i, i + 1]); mt.append(mats[p])
    return gi, mi, V, ix, N, U, np.array(tri), np.array(mt), names
def person(name):
    o = WHO[name]; d = RB + 'Avatars/' + o['from']; base = d.split('/')[-1]; S = Scene(f'{d}/Export/{base}_facial.fbx')
    gi, mi, V, ix, N, U, tri, mt, mats = mesh(S); skin = S.kids(gi, 'Deformer', 'Skin')[0]
    order = []; walk = lambda i: (order.append(i), [walk(k) for k in S.kids(i, 'Model') if S.obj[k][1][2] != 'Mesh']); [walk(i) for i in S.models if S.parent(i) is None and S.obj[i][1][2] != 'Mesh']
    at = {i: k for k, i in enumerate(order)}; W = np.zeros((len(V), len(order))); bind = {}; geo = None
    for c in S.kids(skin, 'Deformer', 'Cluster'):
        n = S.obj[c]; b = S.kids(c, 'Model')[0]; link = child(n, 'TransformLink')[1][0].reshape(4, 4).T; bind[b] = link
        if geo is None: geo = link @ child(n, 'Transform')[1][0].reshape(4, 4).T
        if child(n, 'Indexes'): W[child(n, 'Indexes')[1][0], at[b]] = child(n, 'Weights')[1][0]
    cm = .01 * S.unit; X = np.eye(4); X[:3, :3] *= cm
    B = np.array([(bind[i] if i in bind else S.world(i)) for i in order]); off = max(np.abs(B[at[i]] - S.world(i)).max() for i in order); print(name, 'bones', len(order), 'greatest difference of the binding from the pose', round(float(off), 3), 'scale', np.linalg.norm(geo[:3, 0]).round(3))
    P = (V @ geo[:3, :3].T + geo[:3, 3]) * cm; G = np.linalg.inv(geo[:3, :3]).T; NN = N @ G.T; NN /= np.linalg.norm(NN, axis=1, keepdims=True) + 1e-12
    B[:, :3, 3] *= cm; parent = [at.get(S.parent(i), -1) for i in order]
    loc = [B[k] if p < 0 else np.linalg.inv(B[p]) @ B[k] for k, p in enumerate(parent)]
    # corners: a point with its place in the picture and its normal
    kind = np.array([0 if 'body' in mats[m] else 1 if 'head' in mats[m] else 2 for m in mt]); c = tri.reshape(-1); km = np.repeat(kind, 3)
    key = np.concatenate([ix[c][:, None], np.round(U[c] * 65536).astype(int), np.round(NN[c] * 200).astype(int), km[:, None]], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    I = inv.reshape(-1, 3); s = np.argsort(kind, kind='stable'); I = I[s]; kind = kind[s]; rank = np.full(len(first), -1); o2 = []
    for q in I.reshape(-1):
        if rank[q] < 0: rank[q] = len(o2); o2.append(q)
    I = rank[I]; f0 = first[np.array(o2)]; src = c[f0]; pt = ix[src]; pos = P[pt]; nrm = NN[src]; uv = U[src]
    # tangents
    e1, e2 = pos[I[:, 1]] - pos[I[:, 0]], pos[I[:, 2]] - pos[I[:, 0]]; u1, u2 = uv[I[:, 1]] - uv[I[:, 0]], uv[I[:, 2]] - uv[I[:, 0]]; r = u1[:, 0] * u2[:, 1] - u2[:, 0] * u1[:, 1]; r = np.where(np.abs(r) < 1e-12, 1e-12, r)
    t = (e1 * u2[:, 1:2] - e2 * u1[:, 1:2]) * np.sign(r)[:, None]; t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-15; T = np.zeros_like(pos); H = np.zeros(len(pos))
    for k in range(3): np.add.at(T, I[:, k], t); np.add.at(H, I[:, k], np.sign(r))
    T -= nrm * (T * nrm).sum(1, keepdims=True); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12
    F = File(); w = W[pt]; top = np.argsort(-w, 1)[:, :4]; sh = np.take_along_axis(w, top, 1); sh /= sh.sum(1, keepdims=True) + 1e-12; b8 = np.round(sh * 255).astype(int); b8[:, 0] += 255 - b8.sum(1)
    lost = 1 - np.take_along_axis(w, top, 1).sum(1) / np.maximum(w.sum(1), 1e-9)
    F.put('p', np.round(pos / MM / 10).astype('<i2')); F.put('n', np.round(nrm * 127).astype('i1')); F.put('t', np.round(np.c_[T * 127, np.where(H < 0, -127, 127)]).astype('i1')); assert uv.min() > -.5 and uv.max() < 1.5, (uv.min(0), uv.max(0))
    F.put('uv', np.round(uv * 32767 / 2 * 1).astype('<i2')); F.put('bones', top.astype('u1')); F.put('shares', b8.astype('u1'))
    groups = [[int(k), int(np.nonzero(kind == k)[0][0] * 3), int((kind == k).sum() * 3)] for k in np.unique(kind)]; F.put('index', I.astype('<u2'))
    # shapes
    bs = {S.name[i].split('\0')[0]: n for i, n in S.obj.items() if n[0] == 'Geometry' and n[1][2] == 'Shape'}; have = {}
    for nm, parts in SHAPES.items():
        D = np.zeros((len(V), 3)); DN = np.zeros((len(V), 3))
        for p in parts:
            g = next((bs[q] for q in bs if q.startswith(p)), None)
            if g is None: print('  no', p); continue
            j = child(g, 'Indexes')[1][0]; D[j] += child(g, 'Vertices')[1][0].reshape(-1, 3)
            if child(g, 'Normals'): DN[j] += child(g, 'Normals')[1][0].reshape(-1, 3)
        dp = (D @ geo[:3, :3].T * cm)[pt]; dn = (DN @ G.T)[pt]; j = np.nonzero(np.abs(dp).max(1) > 3e-5)[0]; have[nm] = [len(j), round(float(np.linalg.norm(dp, axis=1).max() * 1000), 1)]
        F.put(nm + '.i', j.astype('<u2')); F.put(nm + '.p', np.clip(np.round(dp[j] / MM), -32767, 32767).astype('<i2')); F.put(nm + '.n', np.clip(np.round(dn[j] * 63), -127, 127).astype('i1'))
    # coarser levels: fewer triangles on the same corners
    try:
        import meshoptimizer as mo
        lv = []
        for l, want in enumerate((3000, 700)):
            J = []; gg = []
            for k, a, n in groups:
                q = I.reshape(-1)[a:a + n].astype('u4'); goal = max(int(want * 3 * n / I.size) // 3 * 3, 36); dst = np.zeros(len(q), 'u4'); err = np.zeros(1, 'f4')
                m = mo.simplify(dst, q, pos.astype('f4'), target_index_count=goal, target_error=.2, result_error=err) if l == 0 or k < 2 else mo.simplify(dst, q, pos.astype('f4'), target_index_count=goal, target_error=.5, result_error=err)
                gg.append([k, len(J), int(m)]); J += dst[:m].tolist()
            F.put(f'index{l + 1}', np.array(J).astype('<u2')); lv.append(gg)
        F.head['levels'] = [groups] + lv
    except ImportError: F.head['levels'] = [groups]
    F.put('bone.p', np.array([m[:3, 3] for m in loc]).astype('<f4')); F.put('bone.q', np.array([quat(m[:3, :3]) for m in loc]).astype('<f4'))
    F.head.update(name=name, sex=o['sex'], look=o.get('look', {}), corners=len(pos), triangles=len(I), unit=MM * 10, fine=MM, uvs=2 / 32767, bones=[small(S.name[i]) for i in order], parent=parent, shapes=have, tall=round(float(pos[:, 1].max()), 3))
    print('  size', F.save(OUT + name + '.bin'), 'corners', len(pos), 'triangles', [sum(g[2] for g in l) // 3 for l in F.head['levels']], 'lost weight', lost.max().round(3), 'box', pos.min(0).round(2), pos.max(0).round(2)); print('  ', have)
def pictures(name, body=1024, head=1024):
    o = WHO[name]; d = RB + 'Avatars/' + o['from'] + '/Textures/'; L = os.listdir(d); find = lambda k: next((d + f for f in sorted(L) if f.endswith(k + '.tga')), None); total = 0
    for part, n in (('head', head), ('body', body)):
        c = Image.open(find(part + '_color')).convert('RGB').resize((n, n), Image.LANCZOS)
        if part == 'head' and o.get('brows'):  # [left, top, right, bottom, how much more the hairs stand out from the skin], 0..1 of the picture
            from scipy import ndimage as nd
            a = np.array(c).astype(float); x0, y0, x1, y1, k = o['brows']; m = np.zeros((n, n)); m[int(y0 * n):int(y1 * n), int(x0 * n):int(x1 * n)] = 1; m = nd.gaussian_filter(m, n * .004)[..., None]
            G = np.log(a + 4); dark = np.minimum(G - nd.gaussian_filter(G, (n * .018, n * .018, 0)), 0); c = Image.fromarray(np.clip(np.exp(G + dark * m * k) - 4, 0, 255).astype('u1'))
        p = OUT + f'{name}-{part}.webp'; c.save(p, quality=o.get('q', 84), method=6); total += os.path.getsize(p)
        m = np.array(Image.open(find(part + '_normal')).convert('RGB').resize((n, n), Image.BOX)); s = np.array(Image.open(find(part + '_specular')).convert('L').resize((n, n), Image.BOX)); m[..., 2] = s
        p = OUT + f'{name}-{part}-n.webp'; Image.fromarray(m).save(p, quality=80, method=6); total += os.path.getsize(p)
    if find('opacity_color'):
        c = Image.open(find('opacity_color')).convert('RGBA'); a = np.array(c); p = OUT + f'{name}-hair.webp'; c.resize((1024, 1024), Image.BOX).save(p, quality=80, alpha_quality=80, method=6); total += os.path.getsize(p); print('  hair covers', (a[..., 3] > 128).mean().round(3))
    print('  pictures', total)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for n in sys.argv[1:] or WHO: person(n); pictures(n)
