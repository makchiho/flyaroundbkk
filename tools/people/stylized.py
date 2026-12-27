"""A finely sculpted figure of one mesh and one picture (Grab3D, CC0) as game files: python3 tools/people/stylized.py FILE.glb NAME [settings of rigged.py]
NAME.bin: about 14,000 and 3,000 triangles on one layout, with NAME.webp (colour) and NAME-n.webp (slope, blue: how much it shines), 1024 px
NAME-far.bin: 3,000 on the same layout (pictures NAME-512...) 700 with a picture of its own (NAME-256, NAME-m-256) and 150 with the colour in the corners"""
import io, json, os, sys, time
import numpy as np
import meshoptimizer as mo, numba as nb, xatlas
from PIL import Image
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree
import rigged as r
from store import File, i16
from fbx import quat
OUT = r.HERE + '/../../js/th/humans/files/'
NAMES = {'Spine02': 'spine1', 'Spine01': 'spine2', 'Spine': 'chest'}
def picture(path, what):
    b = open(path, 'rb').read(); n = int.from_bytes(b[12:16], 'little'); g = json.loads(b[20:20 + n]); m = g['materials'][0]; t = m['normalTexture'] if what == 'normal' else m['pbrMetallicRoughness'][what]; v = g['bufferViews'][g['images'][g['textures'][t['index']]['source']]['bufferView']]; o = 28 + n + v.get('byteOffset', 0)
    return np.asarray(Image.open(io.BytesIO(b[o:o + v['byteLength']])).convert('RGB')).astype('f4') / 255
def look(im, uv):
    """a picture at uv (v from below), smoothly"""
    h, w = im.shape[:2]; x = (uv[:, 0] % 1) * w - .5; y = ((1 - uv[:, 1]) % 1) * h - .5; i = np.floor(x).astype(int); j = np.floor(y).astype(int); a = (x - i)[:, None]; b = (y - j)[:, None]; g = lambda j, i: im[j % h, i % w]
    return (g(j, i) * (1 - a) + g(j, i + 1) * a) * (1 - b) + (g(j + 1, i) * (1 - a) + g(j + 1, i + 1) * a) * b
@nb.njit(cache=True)
def paint(T, n):
    """which triangle lies under every point of the picture, and where in it"""
    who = np.full((n, n), -1, np.int32); ba = np.zeros((n, n, 2), np.float32)
    for t in range(len(T)):
        a, b, c = T[t] * n; d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(d) < 1e-9: continue
        for y in range(max(int(min(a[1], b[1], c[1]) - 1), 0), min(int(max(a[1], b[1], c[1]) + 1), n)):
            for x in range(max(int(min(a[0], b[0], c[0]) - 1), 0), min(int(max(a[0], b[0], c[0]) + 1), n)):
                px = x + .5 - a[0]; py = y + .5 - a[1]; u = (px * (c[1] - a[1]) - py * (c[0] - a[0])) / d; v = (py * (b[0] - a[0]) - px * (b[1] - a[1])) / d
                if u > -1e-4 and v > -1e-4 and u + v < 1.0001: who[y, x] = t; ba[y, x, 0] = u; ba[y, x, 1] = v
    return who, ba
class Fine:
    """the sculpted mesh: ask it for the nearest point of its surface that faces the same way"""
    def __init__(s, P, N, I): s.P, s.N, s.I = P, N, I; s.A = P[I[:, 0]]; s.E = P[I[:, 1]] - s.A; s.F = P[I[:, 2]] - s.A; n = np.cross(s.E, s.F); s.n = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-15); s.tree = cKDTree(s.A + (s.E + s.F) / 3)
    def near(s, p, n, k=10):
        t = s.tree.query(p, k, workers=-1)[1]; best = np.full(len(p), 1e9); T = t[:, 0].copy(); B = np.zeros((len(p), 2))
        for j in range(k):
            q = t[:, j]; E, F, d = s.E[q], s.F[q], p - s.A[q]; ee, ef, ff, de, df = [(a * b).sum(1) for a, b in ((E, E), (E, F), (F, F), (d, E), (d, F))]; D = np.maximum(ee * ff - ef * ef, 1e-18); u = np.clip((ff * de - ef * df) / D, 0, 1); v = np.clip((ee * df - ef * de) / D, 0, 1); z = np.maximum(u + v, 1); u /= z; v /= z
            far = np.linalg.norm(d - E * u[:, None] - F * v[:, None], axis=1) + .02 * ((s.n[q] * n).sum(1) < .1); w = far < best; best[w] = far[w]; T[w] = q[w]; B[w] = np.c_[u, v][w]
        return T, np.c_[1 - B.sum(1), B], best
def weld(P):
    _, first, inv = np.unique(np.round(P * 5e4).astype(np.int64), axis=0, return_index=True, return_inverse=True); return first, inv.reshape(-1)
def solid(I): return I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]
def thin(I, P, want, opt=0):
    d = np.zeros(I.size, 'u4'); e = np.zeros(1, 'f4'); n = mo.simplify(d, I.reshape(-1).astype('u4'), P.astype('f4'), target_index_count=want * 3, target_error=1., options=opt, result_error=e); return d[:n].reshape(-1, 3).astype(int), float(e[0])
def compact(I): u, i = np.unique(I.reshape(-1), return_inverse=True); return u, i.reshape(-1, 3)
def smooth(P, I): N = np.zeros_like(P); n = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); [np.add.at(N, I[:, k], n) for k in range(3)]; return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-15)
def sound(A, B): return np.where(np.linalg.norm(A, axis=1, keepdims=True) > .5, A, B)  # where a fold lies flat its two sides cancel: ask the original
def tangents(P, N, UV, I):
    a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]; u = UV[I[:, 1]] - UV[I[:, 0]]; v = UV[I[:, 2]] - UV[I[:, 0]]; d = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]; d = np.where(np.abs(d) < 1e-14, 1e-14, d)[:, None]; t = ((b - a) * v[:, 1:] - (c - a) * u[:, 1:]) / d; s = ((c - a) * u[:, :1] - (b - a) * v[:, :1]) / d; area = np.linalg.norm(np.cross(b - a, c - a), axis=1)[:, None]
    T = np.zeros_like(P); S = np.zeros_like(P); [(np.add.at(T, I[:, k], t * area), np.add.at(S, I[:, k], s * area)) for k in range(3)]; T -= N * (T * N).sum(1, keepdims=True); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-15; return np.c_[T, np.where((np.cross(N, T) * S).sum(1) < 0, -1., 1.)]
def store(o, names, path, P, N, W, J, groups, more, extra):
    F = File(); b8 = np.round(W / W.sum(1, keepdims=True) * 255).astype(int); b8[:, 0] += 255 - b8.sum(1); F.put('p', i16(P, 1e-4)); F.put('n', np.round(N * 127).astype('i1')); F.put('bones', (J * (b8 > 0)).astype('u1')); F.put('shares', b8.astype('u1'))
    for k, v in more.items(): F.put(k, v)
    for l, I in enumerate(groups): F.put('index' + (str(l) if l else ''), I.reshape(-1).astype('<u2' if len(P) < 65536 else '<u4'))
    F.put('bone.p', o.L2[:, :3, 3].astype('<f4')); F.put('bone.q', np.array([quat(m[:3, :3]) for m in o.L2]).astype('<f4'))
    F.head.update(corners=len(P), triangles=len(groups[0]), unit=1e-4, fine=1e-5, uvs=1 / 32767, bones=names, parent=o.parents, shapes={}, tall=round(float(P[:, 1].max()), 3), levels=[[[0, 0, int(I.size)]] for I in groups], **extra); return F.save(path)
def run(path, name, s):
    t0 = time.time(); say = lambda *a: print(name, *a, f'{time.time() - t0:.1f}s', flush=True); o = r.ours(r.read(path), s.get('tall'), s.get('turn', 0)); names = r.common(o, r.prune(o, r.name_bones(o.names, {**NAMES, **s.get('names', {})})))
    col, nor, rou = [picture(path, w) for w in ('baseColorTexture', 'normal', 'metallicRoughnessTexture')]; ex = dict(sex=s.get('sex', 'm'), source='Grab3D, CC0 1.0', common=1, look=dict(s.get('look', {})))
    if s.get('raw'):  # the untouched original, only to compare
        store(o, names, OUT + name + '-raw.bin', o.P, o.N, o.W, o.J, [o.I], dict(uv=i16(o.UV, 1 / 32767), t=np.round(tangents(o.P, o.N, o.UV, o.I) * 127).astype('i1')), ex); Image.fromarray((col * 255).astype('u1')).save(OUT + name + '-raw.webp', quality=95); Image.fromarray((np.dstack([nor[..., :2], 1 - rou[..., 1]]) * 255).round().astype('u1')).save(OUT + name + '-raw-n.webp', quality=95); return
    first, inv = weld(o.P); I = solid(inv[o.I]); P = o.P[first]; N = np.zeros_like(P); np.add.at(N, inv, o.N); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-15; J, W = o.J[first], o.W[first]; say('read', len(I), 'triangles', len(P), 'points, bones', len(names), 'hands rolled by', o.roll)
    # the head counts more than its size: for the thinning and for its share of the picture
    h = P[names.index('head')] if 0 else o.B2[names.index('head'), :3, 3]; k = np.clip((P[:, 1] - h[1] + .06) / .10, 0, 1)[:, None]; k = k * k * (3 - 2 * k); Q = P + (P - h) * k * s.get('head', .6)
    m = o.B[o.names.index('headfront')][:3, 3] if 'headfront' in o.names else h + [0, .08, .1] + [0, .06, 0]; f = P[np.argmin(np.linalg.norm(P - m, axis=1))]; f0 = f; d = P - f; bump = d * np.exp(-(d ** 2).sum(1, keepdims=True) / (2 * s.get('face', .075) ** 2)); L = P + (P - h) * k * .35 + bump * .5; Q = Q + bump * 1.5; say('head', h.round(3), 'face', m.round(3))
    I0, e0 = thin(I, Q, s.get('near', 14000)); u, I0 = compact(I0); say('thin', len(I0), 'off by', e0)
    v, I1, UV = xatlas_(L[u], I0); say('layout', len(v), 'corners'); src = u[v]; p, n = P[src], N[src]; T = tangents(p, n, UV, I1)
    fine = Fine(o.P, o.N, o.I); size = 2048; who, ba = paint(UV[I1].astype('f8'), size); y, x = np.nonzero(who >= 0); t = who[y, x]; b = np.c_[1 - ba[y, x].sum(1), ba[y, x]].astype('f8'); mix = lambda A: np.einsum('nk,nkc->nc', b, A[I1[t]]); pp, nn, tt = mix(p), mix(n), mix(T); nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    f, fb, off = fine.near(pp, nn); say('looked up', len(pp), 'points, off by mm', (np.percentile(off, [50, 99]) * 1000).round(1)); get = lambda A: np.einsum('nk,nkc->nc', fb, A[o.I[f]]); uv = get(o.UV); C = look(col, uv); R = look(rou, uv)[:, 1:2]; TF = tangents(o.P, o.N, o.UV, o.I) if not hasattr(o, 'T') else o.T
    fn = get(o.N); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-15; ft = get(TF); m = look(nor, uv) * 2 - 1; q = ft[:, :3] - fn * (ft[:, :3] * fn).sum(1, keepdims=True); q /= np.linalg.norm(q, axis=1, keepdims=True) + 1e-15; m = q * m[:, :1] + np.cross(fn, q) * np.sign(ft[:, 3:]) * m[:, 1:2] + fn * m[:, 2:]; m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-15
    a = tt[:, :3] - nn * (tt[:, :3] * nn).sum(1, keepdims=True); a /= np.linalg.norm(a, axis=1, keepdims=True) + 1e-15; c = np.cross(nn, a) * np.sign(tt[:, 3:]); g = np.c_[(m * a).sum(1), (m * c).sum(1)]; g = np.where((m * nn).sum(1, keepdims=True) < .15, 0, g)
    bone = J[src][I1[t, b.argmax(1)], 0]; M, tones = regions(pp, C, bone, names, f0); say('tones', tones, 'shares', M.mean(0).round(3)); im = np.zeros((size, size, 9), 'f4'); im[y, x] = np.c_[C, g * .5 + .5, 1 - R, packed(M)]; near_ = distance_transform_edt(who < 0, return_distances=False, return_indices=True); im = im[near_[0], near_[1]][::-1]; total = 0
    for px, tag in ((1024, ''), (512, '-512')):
        z = im.reshape(px, size // px, px, size // px, 9).mean((1, 3)); z = np.clip(np.round(z * 255), 0, 255).astype('u1')
        for a_, f_, q_ in ((z[..., :3], '', 88 if px > 600 else 76), (z[..., 3:6], '-n', 82 if px > 600 else 45)): Image.fromarray(a_).save(OUT + name + f_ + tag + '.webp', quality=q_, method=6)
        if px == 512: Image.fromarray(z[..., 6:]).save(OUT + name + '-m.webp', quality=45, method=6)  # the masks: 512 for both
    I2, e2 = thin(I1, Q[src], s.get('mid', 3000)); say('second level', len(I2), 'off by', e2); q8 = lambda a: np.round(np.clip(a, 0, 1) * 255).astype('u1'); i8 = lambda a: np.round(a * 127).astype('i1')
    ex = dict(sex=s.get('sex', 'm'), source='Grab3D, CC0 1.0', common=1); ex['tones'] = tones; A = store(o, names, OUT + name + '.bin', p, n, W[src], J[src], [I1, I2], dict(uv=i16(UV, 1 / 32767), t=i8(T)), ex)
    # far: the second level by itself, then whole shapes of their own with colour in the corners, all in one list of points
    u2, F2 = compact(I2); parts = [(src[u2], F2, UV[u2], T[u2], np.ones((len(u2), 3)))]
    full_m, _ = regions(P, look(col, o.UV[first]), J[:, 0], names, f0); mm = [np.zeros((len(u2), 3))]; SP, SI = shell(spread(P, I)); edges = np.sort(np.r_[SI[:, :2], SI[:, 1:], SI[:, ::2]], 1); say('skin', len(SI), 'triangles, open edges', int((np.unique(edges, axis=0, return_counts=True)[1] == 1).sum())); near_p = cKDTree(P); full = look(col, o.UV[first]); sq = SP + (SP - h) * np.clip((SP[:, 1:2] - h[1] + .06) / .10, 0, 1) * .5; count = []; all_ = [[p[u2]], [n[u2]], [W[src[u2]]], [J[src[u2]]]]
    for want in (700, 150):
        ds_ = SP - f0; swell = ds_ * np.exp(-(ds_ ** 2).sum(1, keepdims=True) / (2 * .085 ** 2)); g_, e = thin(SI, sq + swell * (1.2 if want == 700 else 0), want, 8); u3, F3 = compact(g_); count.append((len(F3), round(e, 4))); q = SP[u3]; uq = np.zeros((len(u3), 2))
        if want == 700:  # a small picture of its own, half of it the face: at 15 m one still sees eyes, brows and mouth
            vv, F3, uq = xatlas_((SP + swell * 2.1 + (SP - h) * np.clip((SP[:, 1:2] - h[1] + .06) / .10, 0, 1) * .5)[u3], F3, 256); q = q[vv]; nq = sound(smooth(SP[u3], compact(g_)[1]), np.zeros((len(u3), 3)) + [0, 0, 1])[vv]; who2, ba2 = paint(uq[F3].astype('f8'), 1024); y2, x2 = np.nonzero(who2 >= 0); t2 = who2[y2, x2]; b2 = np.c_[1 - ba2[y2, x2].sum(1), ba2[y2, x2]].astype('f8'); p2 = np.einsum('nk,nkc->nc', b2, q[F3[t2]]); n2 = np.einsum('nk,nkc->nc', b2, nq[F3[t2]])
            f2, w2, _ = fine.near(p2, n2, 14); c2 = look(col, np.einsum('nk,nkc->nc', w2, o.UV[o.I[f2]])); m2, _ = regions(np.einsum('nk,nkc->nc', w2, o.P[o.I[f2]]), c2, o.J[o.I[f2][np.arange(len(f2)), w2.argmax(1)], 0], names, f0); im2 = np.zeros((1024, 1024, 6), 'f4'); im2[y2, x2] = np.c_[c2, packed(m2)]; e2_ = distance_transform_edt(who2 < 0, return_distances=False, return_indices=True); im2 = im2[e2_[0], e2_[1]][::-1].reshape(256, 4, 256, 4, 6).mean((1, 3)); im2 = np.round(np.clip(im2, 0, 1) * 255).astype('u1')
            Image.fromarray(im2[..., :3]).save(OUT + name + '-256.webp', quality=88, method=6); Image.fromarray(im2[..., 3:]).save(OUT + name + '-m-256.webp', quality=50, method=6)
        k9 = near_p.query(q, workers=-1)[1]; own_ = cKDTree(q).query(P, workers=-1)[1]
        # the colour that most of the surface round a corner has, not a mixture of jacket and trousers
        cc = np.array([np.median(full[own_ == i], 0) if (own_ == i).any() else full[k9[i]] for i in range(len(q))]); full5 = np.c_[full_m, np.maximum(1 - full_m.sum(1), 0)]; mm.append(packed(np.eye(5)[[int((full5[own_ == i].mean(0) if (own_ == i).any() else full5[k9[i]]).argmax()) for i in range(len(q))]][:, :4])); nn_ = nq if want == 700 else smooth(q, F3); parts.append((q, F3, uq, np.tile([1., 0, 0, 1], (len(q), 1)), cc)); [x.append(y) for x, y in zip(all_, (q, sound(nn_, N[k9]), W[k9], J[k9]))]
    st = np.cumsum([0] + [len(q[0]) for q in parts]); ids = np.zeros(st[-1]); pf, nf, wf, jf = [np.concatenate(x) for x in all_]
    B = store(o, names, OUT + name + '-far.bin', pf, nf, wf, jf, [q[1] + a for q, a in zip(parts, st)], dict(uv=i16(np.concatenate([q[2] for q in parts]), 1 / 32767), t=i8(np.concatenate([q[3] for q in parts])), colour=q8(np.concatenate([q[4] for q in parts])), mask=q8(np.concatenate(mm))), dict(ex, pictures=['-512', '-256', None]))
    size_ = lambda *f: sum(os.path.getsize(OUT + x) for x in f); say('done', dict(near=A + size_(name + '.webp', name + '-n.webp', name + '-m.webp'), far=B + size_(name + '-512.webp', name + '-n-512.webp', name + '-m.webp', name + '-256.webp', name + '-m-256.webp'), levels=[len(I1), len(I2)] + count, corners=[len(p), len(ids)], tall=o.P[:, 1].max().round(3), low=o.P[:, 1].min().round(3))); return o, names
def spread(P, I, n=1500000):
    """points all over the surface, evenly"""
    g = np.random.default_rng(1); a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]; w = np.linalg.norm(np.cross(b - a, c - a), axis=1); t = g.choice(len(I), n, p=w / w.sum()); u, v = g.random((2, n, 1)); f = u + v > 1; u = np.where(f, 1 - u, u); v = np.where(f, 1 - v, v); return np.r_[P, a[t] + (b[t] - a[t]) * u + (c[t] - a[t]) * v]
def shell(P, cell=.008):
    """one closed skin round everything: what lies inside is gone, so it can be thinned down to almost nothing"""
    from scipy.ndimage import binary_closing, binary_fill_holes, gaussian_filter
    from skimage.measure import marching_cubes
    low = P.min(0) - 6 * cell; g = np.zeros(np.ceil((P.max(0) - low) / cell).astype(int) + 7, bool); g[tuple(np.round((P - low) / cell).astype(int).T)] = True
    g = binary_fill_holes(binary_closing(g, iterations=2)); v, f, _, _ = marching_cubes(gaussian_filter(g.astype('f4'), .8), .5); f = f[:, ::-1] if np.einsum('ij,ij', v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])) < 0 else f; return v * cell + low, f.astype(int)
def lab(c):
    c = np.asarray(c, float); l = np.where(c > .04045, ((np.maximum(c, 0) + .055) / 1.055) ** 2.4, c / 12.92); x = l @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / [.9505, 1, 1.089]; f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116); return np.c_[116 * f[:, 1] - 16, 500 * (f[:, 0] - f[:, 1]), 200 * (f[:, 1] - f[:, 2])]
def linear(c): return np.where(c > .04045, ((np.maximum(c, 0) + .055) / 1.055) ** 2.4, c / 12.92)
HINT = {}  # 'one': 1 and 'keep': 1 see below; 'hat': 1 when something covers the top of the head: hair is then the dark of the head beside and behind the face
def regions(p, c, bone, names, face):
    """what is hair, skin, top, trousers at places p with colours c, 0..1 each, and the mean colour of each: told by colour, and by the bone it hangs on"""
    q = lab(c); n = np.array([x.rstrip('LR') if x[-1] in 'LR' else x for x in names])[bone]; on = lambda *w: np.isin(n, w); d = p - face; r = np.linalg.norm(d, axis=1); head = on('head', 'neck'); hand = on('hand') | np.char.startswith(n.astype(str), ('thumb')) | np.char.startswith(n.astype(str), ('index')) | np.char.startswith(n.astype(str), ('middle')) | np.char.startswith(n.astype(str), ('ring')) | np.char.startswith(n.astype(str), ('little'))
    soft = lambda x, a, b: np.clip((b - x) / (b - a), 0, 1); mid = lambda w: np.median(q[w], 0) if w.any() else np.array([50., 0, 0]); far = lambda m, k=.45: np.sqrt((k * (q[:, 0] - m[0])) ** 2 + (q[:, 1] - m[1]) ** 2 + (q[:, 2] - m[2]) ** 2)
    near = head & (r < .055); bright = near & (q[:, 0] > np.percentile(q[near, 0], 45)); s = mid(bright); hue = np.degrees(np.arctan2(q[:, 2], q[:, 1])); top_ = head & (p[:, 1] > np.percentile(p[head, 1], 99.9) - .05); h = mid(top_)
    if HINT.get('hat'): h = mid(head & (p[:, 1] < face[1] + .05) & (p[:, 1] > face[1] - .08) & (p[:, 2] < face[2] - .06) & (q[:, 0] < 38))
    chroma = np.hypot(q[:, 1], q[:, 2]); body = on('clav', 'chest', 'spine2', 'spine1', 'arm', 'neck'); ds, dh = far(s, .3), far(h, .5); a = mid(on('arm', 'fore') & (np.minimum(ds, dh) > 12)); b = mid(on('shin') & (ds > 12) & (p[:, 1] > .2)); da, db = far(a, .5), far(b, .5); low = on('thigh', 'shin', 'hips'); same = np.linalg.norm(a - b) < 14
    # the head has no clothes: what is not hair and has colour is skin, lips too; elsewhere a place belongs to what its colour is nearest to
    hair = np.where(on('head'), np.clip((ds - dh * .75) / 5, 0, 1) * soft(dh, 34, 44) * (q[:, 0] < s[0] - 8), (body & (dh < da * .9) & (dh < ds)) * soft(dh, 14, 24)) * (p[:, 1] > face[1] - .42) * ~hand
    lips = on('head') & (np.linalg.norm(p - face + [0, .06, 0], axis=1) < .075) & (q[:, 0] > h[0] + 7) & (q[:, 1] > 17) & (q[:, 1] > q[:, 2] * 1.02) & (hue < np.degrees(np.arctan2(s[2], s[1])) - 2); hair = hair * ~lips
    skin = np.where(lips, 1, np.where(on('head'), soft(ds, 26, 38) * (q[:, 0] > h[0] + 14), np.where(hand | on('neck'), soft(ds, 20, 28), soft(ds, 15, 22)) * (ds < np.minimum(da, db)) * (hand | body | on('fore', 'shin', 'foot', 'toe')))) * (chroma > 9) * (1 - hair)
    cloth = (1 - np.maximum(skin, hair)) * ~hand * ~on('head') * (np.minimum(da, db) < np.minimum(ds, dh))
    top = cloth * soft(da, 16, 24) * np.where(same, ~low, da < db) * ~on('foot', 'toe'); legs = cloth * soft(db, 16, 24) * np.where(same, low, (da >= db) & on('thigh', 'shin', 'hips', 'spine1')) * ~(on('foot', 'toe') & (p[:, 1] < .09))
    if HINT.get('hat'):  # neither a white nor a straw hat is skin
        off = on('head') & ((p[:, 1] > face[1] + .075) | (np.hypot(d[:, 0], d[:, 2] + .09) > .135)); skin = skin * ~off; hair = hair * ~(off & (q[:, 0] > 45))
    if HINT.get('braid'): x, y = HINT['braid']; hair = np.where(on('head'), hair, hair * (p[:, 0] > x) * (p[:, 1] > y) * soft(dh, 26, 40))  # a red braid beside a red shirt: only where the braid hangs
    if HINT.get('one'): legs = cloth * soft(db, 16, 24) * (db <= da); top = cloth * soft(da, 16, 24) * (da < db) * ~on('foot', 'toe')  # top and trousers of one colour, sleeves of another
    if HINT.get('keep'): top = legs = top * 0  # aprons, checks: clothes stay as painted
    M = np.c_[hair, skin, top, legs]; L = linear(c); return M, {k: [round(float(x), 4) for x in (L * M[:, i:i + 1]).sum(0) / max(M[:, i].sum(), 1e-6)] for i, k in enumerate(('hair', 'skin', 'top', 'legs'))}
def packed(M): return np.c_[np.maximum(M[:, 0], M[:, 3]), M[:, 1], np.maximum(M[:, 2], M[:, 3])]  # three rows for four things: trousers are where hair and top both are
def xatlas_(P, I, px=1024):
    a = xatlas.Atlas(); a.add_mesh(P.astype('f4'), I.astype('u4')); c = xatlas.ChartOptions(); c.max_iterations = 2; k = xatlas.PackOptions(); k.resolution = px; k.padding = 3 if px > 600 else 2; k.bilinear = True; k.create_image = False; a.generate(c, k); v, i, uv = a[0]; print('  charts', a.chart_count, 'used', round(float(a.utilization), 2) if np.isscalar(a.utilization) else a.utilization); return v.astype(int), i.astype(int), uv.astype(float)
if __name__ == '__main__': HINT.update(json.loads(sys.argv[3]) if len(sys.argv) > 3 else {}); run(sys.argv[1], sys.argv[2], json.loads(sys.argv[3]) if len(sys.argv) > 3 else {})
