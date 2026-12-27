"""A finely sculpted figure of one mesh and one picture (Grab3D, CC0) as game files: python3 tools/people/stylized.py FILE.glb NAME [settings of rigged.py]
NAME.bin: about 14,000 and 3,000 triangles on one layout, with NAME.webp (colour) and NAME-n.webp (slope, blue: how much it shines), 1024 px
NAME-far.bin: 3,000 on the same layout (pictures NAME-512...) 700 with a picture of its own (NAME-256, NAME-m-256) and 150 with the colour in the corners"""
import io, json, os, sys, time
import numpy as np
import meshoptimizer as mo, numba as nb, xatlas
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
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
    t0 = time.time(); say = lambda *a: print(name, *a, f'{time.time() - t0:.1f}s', flush=True); o = r.ours(r.read(path), s.get('tall'), s.get('turn', 0))
    if 'LeftHandIndex1' not in o.names: fingers(o)
    names = r.common(o, r.prune(o, r.name_bones(o.names, {**NAMES, **s.get('names', {})})))
    col, nor, rou = [picture(path, w) for w in ('baseColorTexture', 'normal', 'metallicRoughnessTexture')]; ex = dict(sex=s.get('sex', 'm'), source='Grab3D, CC0 1.0', common=1, look=dict(s.get('look', {})))
    if s.get('shave'): m = o.B[o.names.index('headfront')][:3, 3]; col, nor, rou = shave(o, names, col, nor, rou, o.P[np.argmin(np.linalg.norm(o.P - m, axis=1))])
    if s.get('clear'): col, nor, rou = clear(o, col, nor, rou, s['clear'])
    if s.get('uncle'): col, nor, rou = uncle(o, names, col, nor, rou)
    if s.get('shirt'): mend(o)
    if s.get('shirt'): col, nor, rou = shirt(o, names, col, nor, rou, s['shirt'])
    if s.get('lens'):  # spectacles whose glass is a blind white disc become sunglasses: [x, y, radius] of each
        n_ = col.shape[0]; w_, b_ = paint(o.UV[o.I].astype('f8') % 1.0000001, n_); yy, xx = np.nonzero(w_ >= 0); tt_ = o.I[w_[yy, xx]]; bb_ = np.c_[1 - b_[yy, xx].sum(1), b_[yy, xx]]; pp_ = np.einsum('nk,nkc->nc', bb_, o.P[tt_]); nn_ = np.einsum('nk,nkc->nc', bb_, o.N[tt_]); row_ = n_ - 1 - yy; cc_ = lab(col[row_, xx]); col = col.copy(); nor = nor.copy(); rou = rou.copy()
        for x_, y_, r_ in s['lens']:
            d_ = np.hypot(pp_[:, 0] - x_, pp_[:, 1] - y_)
            in_ = np.nonzero((d_ < r_ * .99) & (pp_[:, 2] > .05) & ((np.abs(pp_[:, 0]) > np.where(pp_[:, 1] < y_ - .008, .031, .021)) | (np.hypot(cc_[:, 1], cc_[:, 2]) < 24)))[0]; cell = np.round((pp_[in_, 0] - x_ + .06) / .004).astype(int) * 64 + np.round((pp_[in_, 1] - y_ + .06) / .004).astype(int); front = np.full(4096, -9.); np.maximum.at(front, cell, pp_[in_, 2]); on_ = in_[pp_[in_, 2] > front[cell] - .014]; print('  lens', len(on_)); g_ = np.clip((pp_[on_, 1] - y_) / r_ * .5 + .5, 0, 1)[:, None]; col[row_[on_], xx[on_]] = np.array([.20, .15, .12]) * (1 - g_) + np.array([.09, .07, .065]) * g_; nor[row_[on_], xx[on_]] = [.5, .5, 1]; rou[row_[on_], xx[on_]] = [0, .22, 0]
        away_, nxt_ = distance_transform_edt(w_[::-1] < 0, return_indices=True); rim_ = (away_ > 0) & (away_ < 7)
        for im_ in (col, nor, rou): im_[rim_] = im_[nxt_[0][rim_], nxt_[1][rim_]]
    for x_, y_, z_, r_ in s.get('cover', []):  # a small thing painted over with what is round it: place in metres and how far
        q_ = np.linalg.norm(o.P - [x_, y_, z_], axis=1); n_ = col.shape[0]; w_, b_ = paint(o.UV[o.I].astype('f8') % 1.0000001, n_); yy, xx = np.nonzero(w_ >= 0); tt_ = o.I[w_[yy, xx]]; d_ = np.linalg.norm(np.einsum('nk,nkc->nc', np.c_[1 - b_[yy, xx].sum(1), b_[yy, xx]], o.P[tt_]) - [x_, y_, z_], axis=1); ring = (d_ > r_ * 1.15) & (d_ < r_ * 1.6); inn = np.nonzero(d_ < r_ * 1.15)[0]; rr = np.nonzero(ring)[0]; pick = np.random.default_rng(3).choice(rr, len(inn)); k_ = np.clip((r_ * 1.15 - d_[inn]) / (r_ * .1), 0, 1)[:, None]; col = col.copy(); col[n_ - 1 - yy[inn], xx[inn]] = col[n_ - 1 - yy[inn], xx[inn]] * (1 - k_) + (col[n_ - 1 - yy[pick], xx[pick]] * .35 + .65 * np.median(col[n_ - 1 - yy[rr], xx[rr]], 0)) * k_; print('  covered', len(inn))
    if s.get('raw'):  # the untouched original, only to compare
        store(o, names, OUT + name + '-raw.bin', o.P, o.N, o.W, o.J, [o.I], dict(uv=i16(o.UV, 1 / 32767), t=np.round(tangents(o.P, o.N, o.UV, o.I) * 127).astype('i1')), ex); Image.fromarray((col * 255).astype('u1')).save(OUT + name + '-raw.webp', quality=95); Image.fromarray((np.dstack([nor[..., :2], 1 - rou[..., 1]]) * 255).round().astype('u1')).save(OUT + name + '-raw-n.webp', quality=95); return
    first, inv = weld(o.P); I = solid(inv[o.I]); P = o.P[first]; N = np.zeros_like(P); np.add.at(N, inv, o.N); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-15; J, W = o.J[first], o.W[first]; say('read', len(I), 'triangles', len(P), 'points, bones', len(names), 'hands rolled by', o.roll)
    # the head counts more than its size: for the thinning and for its share of the picture
    h = P[names.index('head')] if 0 else o.B2[names.index('head'), :3, 3]; k = np.clip((P[:, 1] - h[1] + .06) / .10, 0, 1)[:, None]; k = k * k * (3 - 2 * k); Q = P + (P - h) * k * s.get('head', .6)
    m = o.B[o.names.index('headfront')][:3, 3] if 'headfront' in o.names else h + [0, .08, .1] + [0, .06, 0]; f = P[np.argmin(np.linalg.norm(P - m, axis=1))]; f0 = f; d = P - f; bump = d * np.exp(-(d ** 2).sum(1, keepdims=True) / (2 * s.get('face', .075) ** 2)); L = P + (P - h) * k * .35 + bump * .5; Q = Q + bump * 1.5; say('head', h.round(3), 'face', m.round(3))
    if hasattr(o, 'push'): Q = Q + o.push[first]  # the edge of a sleeve stands out further while thinning, so that it stays one clean ring
    I0, e0 = thin(I, Q, s.get('near', 14000)); u, I0 = compact(I0); say('thin', len(I0), 'off by', e0)
    v, I1, UV = xatlas_(L[u], I0); say('layout', len(v), 'corners'); src = u[v]; p, n = P[src], N[src]; T = tangents(p, n, UV, I1)
    fine = Fine(o.P, o.N, o.I); size = 2048; who, ba = paint(UV[I1].astype('f8'), size); y, x = np.nonzero(who >= 0); t = who[y, x]; b = np.c_[1 - ba[y, x].sum(1), ba[y, x]].astype('f8'); mix = lambda A: np.einsum('nk,nkc->nc', b, A[I1[t]]); pp, nn, tt = mix(p), mix(n), mix(T); nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    f, fb, off = fine.near(pp, nn); say('looked up', len(pp), 'points, off by mm', (np.percentile(off, [50, 99]) * 1000).round(1)); get = lambda A: np.einsum('nk,nkc->nc', fb, A[o.I[f]]); uv = get(o.UV); C = look(col, uv); R = look(rou, uv)[:, 1:2]; TF = tangents(o.P, o.N, o.UV, o.I) if not hasattr(o, 'T') else o.T
    fn = get(o.N); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-15; ft = get(TF); m = look(nor, uv) * 2 - 1; q = ft[:, :3] - fn * (ft[:, :3] * fn).sum(1, keepdims=True); q /= np.linalg.norm(q, axis=1, keepdims=True) + 1e-15; m = q * m[:, :1] + np.cross(fn, q) * np.sign(ft[:, 3:]) * m[:, 1:2] + fn * m[:, 2:]; m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-15
    a = tt[:, :3] - nn * (tt[:, :3] * nn).sum(1, keepdims=True); a /= np.linalg.norm(a, axis=1, keepdims=True) + 1e-15; c = np.cross(nn, a) * np.sign(tt[:, 3:]); g = np.c_[(m * a).sum(1), (m * c).sum(1)]; g = np.where((m * nn).sum(1, keepdims=True) < .15, 0, g)
    bone = J[src][I1[t, b.argmax(1)], 0]; M, tones = regions(pp, C, bone, names, f0); say('tones', tones, 'shares', M.mean(0).round(3)); im = np.zeros((size, size, 9), 'f4'); im[y, x] = np.c_[C, g * .5 + .5, 1 - R, packed(M)]; near_ = distance_transform_edt(who < 0, return_distances=False, return_indices=True); im = im[near_[0], near_[1]][::-1]; total = 0
    if s.get('seam'): im = seam(im)
    for px, tag in ((1024, ''), (512, '-512')):
        z = im.reshape(px, size // px, px, size // px, 9).mean((1, 3)); z = np.clip(np.round(z * 255), 0, 255).astype('u1')
        for a_, f_, q_ in ((z[..., :3], '', 88 if px > 600 else s.get('q', 76)), (z[..., 3:6], '-n', 82 if px > 600 else s.get('q', 76) - 31)): Image.fromarray(a_).save(OUT + name + f_ + tag + '.webp', quality=q_, method=6)
        if px == 512: Image.fromarray(z[..., 6:]).save(OUT + name + '-m.webp', quality=45, method=6)  # the masks: 512 for both
    I2, e2 = thin(I1, Q[src], s.get('mid', 3000)); say('second level', len(I2), 'off by', e2); q8 = lambda a: np.round(np.clip(a, 0, 1) * 255).astype('u1'); i8 = lambda a: np.round(a * 127).astype('i1')
    ex = dict(sex=s.get('sex', 'm'), source='Grab3D, CC0 1.0', common=1); ex['tones'] = tones; bare = s.get('bare'); ft_ = None
    if bare: (Ia, Ib), cuts, (ft_, fc_) = barefoot(o, names, im, UV, p, n, T, W[src], J[src], [I1, I2], bare[0], bare[1], bare[2:4], s.get('toes', [430, 120])); cat = lambda a, b: np.concatenate([a, b]); say('bare feet', cuts, len(ft_['p']), len(fc_['p'])); A = store(o, names, OUT + name + '.bin', cat(p, ft_['p']), cat(n, ft_['n']), cat(W[src], ft_['W']), cat(J[src], ft_['J']), [Ia, Ib], dict(uv=i16(cat(UV, ft_['uv']), 1 / 32767), t=i8(cat(T, ft_['t'])), foot=(ft_['I'] + len(p)).reshape(-1).astype('<u2')), dict(ex, shoe=cuts)); I2 = Ib
    else: A = store(o, names, OUT + name + '.bin', p, n, W[src], J[src], [I1, I2], dict(uv=i16(UV, 1 / 32767), t=i8(T)), ex)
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
    more_ = {}
    if bare: parts.append((fc_['p'], fc_['I'][:0], fc_['uv'], fc_['t'], np.ones((len(fc_['p']), 3)))); mm.append(np.zeros((len(fc_['p']), 3))); more_ = dict(foot=(fc_['I'] + st[-1]).reshape(-1).astype('<u2')); pf, nf, wf, jf = [np.concatenate([a_, fc_[k_]]) for a_, k_ in ((pf, 'p'), (nf, 'n'), (wf, 'W'), (jf, 'J'))]; ex = dict(ex, shoe=[cuts[1], 0, 0])
    B = store(o, names, OUT + name + '-far.bin', pf, nf, wf, jf, [q[1] + a for q, a in zip(parts[:3], st)], dict(more_, uv=i16(np.concatenate([q[2] for q in parts]), 1 / 32767), t=i8(np.concatenate([q[3] for q in parts])), colour=q8(np.concatenate([q[4] for q in parts])), mask=q8(np.concatenate(mm))), dict(ex, pictures=['-512', '-256', None]))
    size_ = lambda *f: sum(os.path.getsize(OUT + x) for x in f); say('done', dict(near=A + size_(name + '.webp', name + '-n.webp', name + '-m.webp'), far=B + size_(name + '-512.webp', name + '-n-512.webp', name + '-m.webp', name + '-256.webp', name + '-m-256.webp'), levels=[len(I1), len(I2)] + count, corners=[len(p), len(ids)], tall=o.P[:, 1].max().round(3), low=o.P[:, 1].min().round(3))); return o, names
def foot(size, leg, top, step):
    """one left bare foot as a surface: x outwards, y up, z forward from the ankle; toes in one simple form"""
    from skimage.measure import marching_cubes
    s = size / .2445; lo = np.array([-.07, -.012, -.085]); n = np.ceil((np.array([.075, .275, .215]) - lo) / step).astype(int); g = np.stack(np.meshgrid(*[lo[e] + np.arange(n[e]) * step for e in range(3)], indexing='ij'), -1).reshape(-1, 3); q = g / [s, 1, s]
    def cone(a, b, ra, rb): a, b = np.array(a), np.array(b); d = b - a; k = np.clip(((q - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(q - a - k[:, None] * d, axis=1) - (ra + (rb - ra) * k)
    def join(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
    r_ = leg / s; f = join(cone((0, .13, 0), (0, .27, 0), r_, r_ * 1.12), cone((0, .13, 0), (0, .085, .004), r_, .031), .02); f = join(f, cone((0, .088, -.004), (0, .032, -.027), .030, .031), .02); f = join(f, cone((-.004, .080, .012), (-.010, .034, .110), .031, .022), .03); f = join(f, cone((.010, .024, -.012), (.026, .018, .098), .023, .018), .022); f = join(f, cone((-.012, .030, .02), (-.024, .023, .122), .022, .0225), .022); f = join(f, cone((-.024, .021, .124), (.026, .016, .102), .020, .0155), .014)
    toes = [((-.026, .019, .132), (-.026, .0135, .1715), .0140, .0135), ((-.004, .017, .130), (-.0035, .0105, .1735), .0098, .0095), ((.0115, .016, .124), (.013, .010, .1655), .0092, .0088), ((.0245, .015, .115), (.0275, .0095, .1540), .0088, .0084), ((.0350, .014, .103), (.0400, .009, .1390), .0086, .0082)]; t = None
    for a, b, ra, rb in toes: c = cone(a, b, ra, rb); t = c if t is None else join(t, c, .0018)
    f = join(f, t, .009); f = -join(-f, q[:, 1], .004); f = np.maximum(f, q[:, 1] - top); V, F, N, _ = marching_cubes(f.reshape(n), 0, spacing=(step,) * 3); V += lo; F = F[:, ::-1] if (np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) * (V[F].mean(1) - [0, .05, .03])).sum() < 0 else F; return V, F, smooth(V, F)
def barefoot(o, names, im, UV, p, n0, T0, W, J, levels, size, leg, hem, wants):
    """bare feet beside the shoes in one list of corners. Gives the lists again with the shoes at their end, how many corners of them are shoe, and the feet"""
    near = im.reshape(1024, 2, 1024, 2, 9).mean((1, 3)); sk = near[..., 7]; flat = gaussian_filter(near[..., :5], (3, 3, 0)); vary = gaussian_filter(((near[..., :5] - flat) ** 2).sum(-1), 4); deep = distance_transform_edt(sk > .9); pure = deep > 9; mid = np.median(near[pure][:, :3], 0); cost = np.abs(flat[..., :3] - mid).sum(-1) + np.abs(flat[..., 3:5] - .5).sum(-1) + np.sqrt(vary) * 3 + (~pure) * 9 - np.minimum(deep, 40) * .003; yy, xx = np.unravel_index(cost.argmin(), cost.shape); uv = np.array([(xx + .5) / 1024, 1 - (yy + .5) / 1024]); print('  skin for the feet', near[yy, xx, :3].round(2), 'of', mid.round(2), 'mask', look(near[..., 6:], uv[None]).round(2))
    out, cuts, extra = [], [], []; ank = [[o.B2[names.index(x + e)][:3, 3] for x in ('foot', 'shin')] for e in 'LR']
    for I in levels:
        s3 = np.concatenate([UV[I], UV[I].mean(1, keepdims=True), UV[I] * .7 + UV[I].mean(1, keepdims=True) * .3], 1); m = look(im[..., 6:], s3.reshape(-1, 2)).reshape(len(I), 7, 3); skin = (m[..., 1] > .5).mean(1); y = p[I][..., 1]
        if hem[1] is None: axis = [a + (b - a) * np.clip((p[:, 1:2] - a[1]) / (b[1] - a[1]), 0, 1) for a, b in ank]; close = np.minimum(*[np.hypot(p[:, 0] - a[:, 0], p[:, 2] - a[:, 2]) for a in axis])[I].max(1) < .05; shoe = (y.max(1) < hem[0]) | (y.min(1) < hem[0] - .03) | (((y.max(1) < .34) & close) | ((y.max(1) < .55) & (skin > .3))); cross = np.zeros(len(I), bool)
        else: over = (p[:, 1] - hem[0] - hem[1] * p[:, 2])[I]; pale = lab(look(im[..., :3], s3.reshape(-1, 2))).reshape(len(I), 7, 3); pale = ((pale[..., 0] > 42) & (np.abs(pale[..., 1]) < 9) & (pale[..., 2] > -9)).mean(1) > .4; shoe = ((over < 0).any(1) | (pale & (y.max(1) < .19))) & (y.max(1) < .4); cross = shoe & (over > 0).any(1) & (over < 0).any(1) & ~pale
        put_ = []
        for tri, h in zip(I[cross], over[cross] if cross.any() else []):  # a triangle on the line of the hem: its upper piece stays with the trousers
            ring = []
            for k in range(3):
                i, j = tri[k], tri[(k + 1) % 3]; hi, hj = h[k], h[(k + 1) % 3]
                if hi >= 0: ring.append((i, i, 0.))
                if (hi >= 0) != (hj >= 0): ring.append((i, j, hi / (hi - hj)))
            put_ += [(ring[0], ring[k], ring[k + 1]) for k in range(1, len(ring) - 1)]
        if put_:
            keys = {}; F_ = np.array([[keys.setdefault((min(c[:2]), max(c[:2]), round(c[2] if c[0] < c[1] else 1 - c[2], 6)), len(keys)) for c in t] for t in put_]); ks = np.array(list(keys)); i, j, k = ks[:, 0].astype(int), ks[:, 1].astype(int), ks[:, 2:]; mix = lambda A: A[i] * (1 - k) + A[j] * k; nn = mix(n0); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9; who_ = np.where(k > .5, j[:, None], i[:, None])[:, 0]; extra.append(dict(p=mix(p), n=nn, J=J[who_], W=W[who_], I=F_, uv=mix(UV), t=T0[who_]))
        else: extra.append(None)
        out.append(np.r_[I[~shoe], I[shoe]]); cuts.append(int(shoe.sum()) * 3)
    V, F, _ = foot(size, leg, .245 if hem[1] is None else .152, .0022); made = []
    for want in wants:
        keep, _ = thin(F, V, want); u, K = compact(keep); u = u.astype(int); made.append((V[u], K, smooth(V, F)[u]))
    def both(k):
        v, f, n = made[k]; Ps, Ns, Js, Ws, Is, at = [], [], [], [], [], 0
        for side, sg in (('L', 1), ('R', -1)):
            a, b = [o.B2[names.index(x + side)][:3, 3] for x in ('foot', 'toe')]; d = (b - a) * [1, 0, 1]; d /= np.linalg.norm(d); out_ = np.array([d[2], 0, -d[0]]) * sg; turn = np.stack([out_, [0, 1, 0], d]); q = v @ turn + a * [1, 0, 1]; shin = o.B2[names.index('shin' + side)][:3, 3]; up = np.clip((v[:, 1] - a[1]) / (shin[1] - a[1]), 0, 1)[:, None]; q += (shin - a) * [1, 0, 1] * up; ease = lambda x, lo, hi: (lambda t: t * t * (3 - 2 * t))(np.clip((x - lo) / (hi - lo), 0, 1)); toe = ease(v[:, 2], (b - a) @ d - .022, (b - a) @ d + .022); sh = ease(v[:, 1], a[1] - .035, a[1] + .045); w = np.zeros((len(v), 4)); w[:, 0] = (1 - sh) * (1 - toe); w[:, 1] = sh; w[:, 2] = (1 - sh) * toe
            Ps.append(q); Ns.append(n @ turn); Js.append(np.tile([names.index(x + side) for x in ('foot', 'shin', 'toe')] + [0], (len(v), 1))); Ws.append(w); Is.append((f if sg > 0 else f[:, ::-1]) + at); at += len(v)
        q, m = np.concatenate(Ps), np.concatenate(Ns); q[:, 1] = np.maximum(q[:, 1], 0); t = np.cross(m, [0, 0, 1.]); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; return dict(p=q, n=m, J=np.concatenate(Js), W=np.concatenate(Ws), I=np.concatenate(Is), uv=np.tile(uv, (len(q), 1)), t=np.c_[t, np.ones(len(q))])
    made = [both(k) for k in range(len(wants))]
    for k, e in enumerate(extra):
        if e: made[k] = {key: np.concatenate([made[k][key], e[key] + (len(made[k]['p']) if key == 'I' else 0)]) for key in made[k]}
    return out, cuts, made
def fingers(o):
    """bones for a hand that has none: the five tips are farthest along the skin from the wrist, a finger goes from its tip to where it meets its neighbours"""
    from scipy.sparse import csr_matrix
    from scipy.sparse.csgraph import dijkstra
    raw = {n: i for i, n in enumerate(o.names)}; first, inv = weld(o.P); I = solid(inv[o.I]); P = o.P[first]; J, W = o.J[first], o.W[first]; new_ = {}; o.made = 1
    for side, word in (('L', 'LeftHand'), ('R', 'RightHand')):
        hand = raw[word]; h = o.B[hand]; mine = (W * (J == hand)).sum(1) > .5; ids = np.nonzero(mine)[0]; at = np.full(len(P), -1); at[ids] = range(len(ids)); T = at[I]; T = T[(T >= 0).all(1)]; q = P[ids]; e = np.unique(np.sort(np.r_[T[:, :2], T[:, 1:], T[:, ::2]], 1), axis=0); l = np.linalg.norm(q[e[:, 0]] - q[e[:, 1]], axis=1); G = csr_matrix((np.r_[l, l], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(q),) * 2)
        wrist = np.linalg.norm(q - h[:3, 3], axis=1) < .045; far = dijkstra(G, indices=np.nonzero(wrist)[0], min_only=True); far[~np.isfinite(far)] = 0; tips = []; D = []
        for near_ in (.02, .013, .009):
            rest = far.copy(); tips = []; D = []
            while len(tips) < 5 and rest.max() > .05:
                t = int(rest.argmax()); d = dijkstra(G, indices=t); top = far[d < near_].max() <= far[t] + 1e-6; rest[d < (near_ * 1.5 if top else .004)] = 0
                if top: tips.append(t); D.append(d)
            if len(tips) == 5: break
        print('  tips', len(tips), 'within', near_, 'reached', round(float((far > 0).mean()), 2))
        assert len(tips) == 5, 'no five fingers'
        D = np.array(D); who = D.argmin(0); size = np.ptp(q @ h[:3, :3], 0).max() / .19
        web = []  # how far from the tip the first neighbour of another finger is
        for k in range(5): m = (who[e[:, 0]] == k) != (who[e[:, 1]] == k); w = e[m]; web.append(min(np.where(who[w[:, 0]] == k, D[k][w[:, 0]], D[k][w[:, 1]]).min(), .1 * size))
        # the thumb stands apart: its tip is nearest to the wrist or points away most; the others follow each other
        tp = q[tips]; mid = tp.mean(0); lone = [np.delete(np.linalg.norm(tp - tp[k], axis=1), k).min() + .8 * (far[tips].max() - far[tips[k]]) for k in range(5)]; th = int(np.argmax(lone)); others = [k for k in range(5) if k != th]; others.sort(key=lambda k: np.linalg.norm(tp[k] - tp[th])); order = dict(zip(['thumb', 'index', 'middle', 'ring', 'little'], [th] + others)); print('  fingers', side, {n: round(web[k] * 1000) for n, k in order.items()}, 'mm to the web')
        if np.median(web) < .025 * size: print('  fingers grown together: none made'); o.names = o.names[:len(raw)]; del o.made; return
        share = np.zeros((len(ids), 16)); share[:, 0] = 1; places = []
        for f, k in enumerate(order.values()):
            base = web[k] + (.006 if f else 0) * size; cut = [base, base * .53, base * .27] if f else [base * 1.0, base * .62, base * .31]; on = who == k; d = D[k]
            for j, c in enumerate(cut):
                ring = on & (np.abs(d - c) < .004 * size); places.append(q[ring].mean(0)); s_ = np.clip((c - d) / (.007 * size) * .5 + .5, 0, 1) * on; s_ = (s_ * s_ * (3 - 2 * s_))[:, None]; i = 1 + f * 3 + j; share *= 1 - s_; share[:, i] += s_[:, 0]
        base_ = len(o.names); o.names = list(o.names) + [f"{word}{dict(little='Pinky').get(f, f.title())}{j + 1}" for f in order for j in range(3)]; o.parent = list(o.parent) + [hand if j == 0 else base_ + f * 3 + j - 1 for f in range(5) for j in range(3)]; B = np.repeat(h[None], 15, 0); B[:, :3, 3] = places; o.B = np.r_[o.B, B]; o.bind = np.r_[o.bind, np.repeat(o.bind[hand][None], 15, 0)]
        own = (W[ids] * (J[ids] == hand)); part = own.sum(1); jj = np.c_[np.where(J[ids] == hand, 0, J[ids]), np.tile(np.r_[hand, base_ + np.arange(15)], (len(ids), 1))]; ww = np.c_[W[ids] - own, share * part[:, None]]; best = np.argsort(-ww, 1)[:, :4]; new_[side] = (ids, np.take_along_axis(jj, best, 1), np.take_along_axis(ww, best, 1))
    J, W = J.copy(), W.copy()
    for ids, j, w in new_.values(): J[ids] = j; W[ids] = w / w.sum(1, keepdims=True)
    o.J, o.W = J[inv], W[inv]; o.L = np.array([o.B[i] if p < 0 else np.linalg.inv(o.B[p]) @ o.B[i] for i, p in enumerate(o.parent)])
def points(o, n):
    """every painted point of the picture: which triangle, where in it, its row and column"""
    who, ba = paint(o.UV[o.I].astype('f8') % 1.0000001, n); y, x = np.nonzero(who >= 0); return who, o.I[who[y, x]], np.c_[1 - ba[y, x].sum(1), ba[y, x]], n - 1 - y, x
def bleed(who, *ims):
    away, nxt = distance_transform_edt(who[::-1] < 0, return_indices=True); rim = (away > 0) & (away < 7)
    for im in ims: im[rim] = im[nxt[0][rim], nxt[1][rim]]
def clear(o, col, nor, rou, box):
    """spectacles pushed up into the hair, their glass a blind white: it takes the colour of the hair behind and a thin glint. box: [y from, y to, z from]"""
    col, nor, rou = col.copy(), nor.copy(), rou.copy(); who, t, b, row, x = points(o, col.shape[0]); p = np.einsum('nk,nkc->nc', b, o.P[t]); q = lab(col[row, x]); near = (p[:, 1] > box[0] - .03) & (p[:, 1] < box[1] + .03) & (p[:, 2] > box[2] - .02) & (np.abs(p[:, 0]) < .1); i = np.nonzero(near)[0]; glass = (q[i, 2] < 3) & (q[i, 0] > 52) & (p[i, 1] > box[0]) & (p[i, 1] < box[1]) & (p[i, 2] > box[2]); vote = glass[cKDTree(p[i]).query(p[i], 25, workers=-1)[1]].mean(1); on = i[(vote > .4) & ((q[i, 0] > 48) | (vote > .75))]
    hair = np.median(col[row[i], x[i]][(q[i, 2] > 6) & (q[i, 0] > 55)], 0); m = p[on]; side = np.where(m[:, 0] > 0, 1, -1); c0 = np.array([m[side == k].mean(0) if (side == k).any() else [0, 0, 0] for k in (-1, 1)])[(side > 0).astype(int)]; d = (m[:, 0] - c0[:, 0]) * .55 + (m[:, 1] - c0[:, 1]); glint = np.clip(1 - np.abs(d - .003) / .0014, 0, 1)[:, None] * .5 + np.clip(1 - np.abs(d + .001) / .0007, 0, 1)[:, None] * .3; col[row[on], x[on]] = hair * .86 * (1 - glint) + np.array([.96, .97, .98]) * glint; nor[row[on], x[on]] = [.5, .5, 1]; rou[row[on], x[on]] = [0, .3, 0]; bleed(who, col, nor, rou); print('  glass', len(on), 'hair', hair.round(2)); return col, nor, rou
def uncle(o, names, col, nor, rou):
    """the mechanic without his apron: apron, straps, belt and shirt become one light shirt worn over the trousers, its hem lifted to the hips; hair, brows and moustache go grey, the brows less stern"""
    col, nor, rou = col.copy(), nor.copy(), rou.copy(); soft = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1)); nm = np.array(names)[o.J[np.arange(len(o.P)), o.W.argmax(1)]]; first, inv = weld(o.P); I = solid(inv[o.I]); P = o.P[first].copy(); bone = nm[first]; q0 = lab(look(col, o.UV[first])); limb = np.isin(np.array([x[:4] for x in bone]), ['hand', 'fore', 'thum', 'inde', 'midd', 'ring', 'litt', 'armL', 'armR']); body = ~limb & (P[:, 1] < 1.45)
    ang = np.arctan2(P[:, 0], P[:, 2]); hem = lambda a: .653 + .042 * soft(np.abs(a), .5, 2.2)
    seam_ = body & (P[:, 1] > .63) & (P[:, 1] < .72) & (q0[:, 0] > 29) & (np.hypot(P[:, 0], P[:, 2]) > .13); g = np.linspace(-np.pi, np.pi, 49); low = np.array([np.percentile(P[seam_ & (np.abs(np.angle(np.exp(1j * (ang - a)))) < .1), 1], 6) if (seam_ & (np.abs(np.angle(np.exp(1j * (ang - a)))) < .1)).sum() > 6 else np.nan for a in g]); ok = np.isfinite(low); low = np.interp(g, g[ok], low[ok]); low = gaussian_filter(low, 1, mode='wrap'); hem = lambda a: np.interp(a, g, low); print('  hem', low[::6].round(3))
    def lift(y, a): h = hem(a) - .003; return np.where(y > 1.0, y, np.where(y > h, .80 + (y - h) / (1.0 - h) * .20, np.where(y > .30, .30 + (y - .30) / (h - .30) * .50, y)))
    old = P.copy(); P[body, 1] = lift(P[body, 1], ang[body]); rad = np.hypot(P[:, 0], P[:, 2]); cloth = body & (old[:, 1] > hem(ang) - .004)
    ys = np.arange(.79, 1.27, .02); T = np.array([[np.percentile(rad[k], 93) if (k := cloth & (np.abs(P[:, 1] - y) < .014) & (np.abs(np.angle(np.exp(1j * (ang - a)))) < .14)).sum() > 4 else np.nan for a in g] for y in ys])
    for c in range(T.shape[1]): k = np.isfinite(T[:, c]); T[:, c] = np.interp(ys, ys[k], T[k, c])
    T = gaussian_filter(T, (1, 1.2), mode=('nearest', 'wrap')); topR, hemR = T[-3], T[0] * .955; want = np.maximum(T * .985, topR + (hemR - topR) * ((ys[-3] - ys) / (ys[-3] - ys[0]))[:, None]); want[0:4] = np.minimum(want[0:4], hemR * 1.0); fy = np.clip((P[:, 1] - ys[0]) / .02, 0, len(ys) - 1.001); fa = (ang + np.pi) / (g[1] - g[0]); a0, b0 = fy.astype(int), np.minimum(fa.astype(int), 47); u, v = fy - a0, fa - b0; at = lambda M: (M[a0, b0] * (1 - v) + M[a0, b0 + 1] * v) * (1 - u) + (M[a0 + 1, b0] * (1 - v) + M[a0 + 1, b0 + 1] * v) * u; ratio = at(want) / at(T); ratio = 1 + (ratio - 1) * soft(P[:, 1], .70, .80) * (1 - soft(P[:, 1], 1.17, 1.24)) * body; P[:, 0] *= ratio; P[:, 2] *= ratio
    E = np.unique(np.sort(np.r_[I[:, :2], I[:, 1:], I[:, ::2]], 1), axis=0); part = cloth[E].all(1) | ~cloth[E].any(1); E = E[part]; deg = np.bincount(E.ravel(), minlength=len(P))[:, None]; hold = (cloth & (deg[:, 0] > 0))[:, None] * (soft(P[:, 1], .80, .83) * (1 - soft(P[:, 1], 1.37, 1.41)))[:, None]
    for k in range(60): Q = np.zeros_like(P); np.add.at(Q, E[:, 0], P[E[:, 1]]); np.add.at(Q, E[:, 1], P[E[:, 0]]); P += (Q / np.maximum(deg, 1) - P) * hold * .5
    brow = (bone == 'head') & (P[:, 2] > .04); P[:, 1] += brow * .0055 * np.exp(-((np.abs(P[:, 0]) - .018) / .017) ** 2) * np.exp(-((P[:, 1] - 1.611) / .011) ** 2)
    way_ = np.abs(P - old).sum(1) > 1e-5; N = smooth(P, I)[inv]; o.N = np.where(way_[inv][:, None], sound(N, o.N), o.N); o.P = P[inv]
    who, t, b, row, x = points(o, col.shape[0]); mix = lambda A: np.einsum('nk,nkc->nc', b, A[t]); p, po = mix(o.P), mix(old[inv]); c = col[row, x]; q = lab(c); bn = nm[t[:, 0]]; bo = np.array([z[:4] for z in names])[o.J[t[:, 0], o.W[t[:, 0]].argmax(1)]]; arm = np.isin(bo, ['fore', 'armL', 'armR']); hand = np.isin(bo, ['hand', 'thum', 'inde', 'midd', 'ring', 'litt']); a_ = np.arctan2(po[:, 0], po[:, 2]); flesh = (q[:, 1] > 8) & (q[:, 2] > 9) & (q[:, 0] > 40); neck_r = np.hypot(p[:, 0], p[:, 2] + .025)
    collar = ~arm & ~hand & (p[:, 1] > 1.36) & (p[:, 1] < 1.492) & ((q[:, 2] < -3) | ((q[:, 0] < 33) & (p[:, 1] < 1.482)) | ((p[:, 2] < -.075) & (p[:, 1] < 1.462))); is_ = collar | np.where(arm, q[:, 2] < 2, ~hand & (bo != 'head') & (p[:, 1] < 1.49) & (po[:, 1] > hem(a_) - .003) & ~(flesh & (po[:, 1] > 1.30) & (neck_r < .085)) & ~((q[:, 0] > 32) & (np.abs(p[:, 0]) < .05) & (po[:, 1] > 1.29) & (p[:, 2] > .02))); s_ = np.nonzero(is_)[0]; some = np.random.default_rng(5).choice(len(p), 160000, replace=False); far_leg = np.nonzero(~hand & (p[:, 1] < 1.495))[0]; vote = is_[some][cKDTree(p[some]).query(p[far_leg], 9, workers=-1)[1]].mean(1); up = po[far_leg, 1] > .75; navy = np.nonzero(~arm & ~hand & (p[:, 1] > 1.36) & (p[:, 1] < 1.53) & (q[:, 2] < -1) & (q[:, 0] < 45))[0]; ring3 = np.nonzero(~arm & ~hand & (p[:, 1] > 1.36) & (p[:, 1] < 1.53) & (np.hypot(q[:, 1], q[:, 2]) < 13) & (q[:, 0] < 40))[0]; ring3 = ring3[cKDTree(p[navy]).query(p[ring3], workers=-1)[0] < .004]; s_ = np.unique(np.r_[far_leg[up & (vote > .5)], np.nonzero(is_ & (po[:, 1] <= .75) & ~arm)[0], navy, ring3])
    l_ = linear(c) @ [.2126, .7152, .0722]; shade = np.where(arm[s_] | (po[s_, 1] > 1.40), np.clip(l_[s_] / np.median(l_[s_][arm[s_]]), .55, 1.4) ** .3, 1)[:, None]; base = np.array([.80, .84, .86]); paint_ = np.repeat(base[None], len(s_), 0) * shade; ps = p[s_]; front = (ps[:, 2] > .03) & (po[s_, 1] < 1.33); up_h = po[s_, 1] - hem(a_[s_]); line = np.clip(1 - np.abs(up_h * .57 - .014) / .0009, 0, 1) * ~arm[s_] * (po[s_, 1] < .8) + np.clip(1 - np.abs(np.abs(ps[:, 0]) - .015) / .0009, 0, 1) * front; paint_ *= 1 - .28 * np.clip(line, 0, 1)[:, None]; made = 0
    for y in np.arange(1.27, .84, -.085): d = np.where(front, np.hypot(ps[:, 0], ps[:, 1] - y), 1); paint_ *= 1 - .4 * np.clip((.0072 - d) / .0008, 0, 1)[:, None]; k = np.clip((.0056 - d) / .0008, 0, 1)[:, None]; paint_ = paint_ * (1 - k) + np.array([.62, .60, .55]) * k; made += 1
    keep = np.where(arm[s_] | (po[s_, 1] > 1.40), .5, 0)[:, None]; col[row[s_], x[s_]] = np.clip(paint_, 0, 1); nor[row[s_], x[s_]] = nor[row[s_], x[s_]] * keep + np.array([.5, .5, 1]) * (1 - keep); rou[row[s_], x[s_]] = [0, .85, 0]
    hd = (bo == 'head') & (np.hypot(q[:, 1], q[:, 2]) < 15); eye = (p[:, 2] > .03) & (np.abs(p[:, 0]) < .06) & (p[:, 1] > 1.56) & (p[:, 1] < 1.606); w = hd * ~eye * np.clip((44 - q[:, 0]) / 10, 0, 1); w[s_] = 0; m = np.median(l_[w > .5]); rel = np.clip(l_ / m, .3, 2.6)[:, None] ** .55; col[row, x] = col[row, x] * (1 - w[:, None]) + np.clip(np.array([.60, .59, .57]) * rel, 0, .93) * w[:, None]; bleed(who, col, nor, rou); print('  shirt', len(s_), 'buttons', made, 'hair', int((w > .5).sum())); return col, nor, rou
def mend(o):
    """small holes of the mesh are closed: a fan over each open loop, in the colour of its first point"""
    first, inv = weld(o.P); J = inv[o.I]; ok = (J[:, 0] != J[:, 1]) & (J[:, 1] != J[:, 2]) & (J[:, 0] != J[:, 2]); J = J[ok]; d = np.r_[J[:, :2], J[:, 1:], J[:, [2, 0]]]; have = set(map(tuple, d)); nxt = {}
    for a, b in d:
        if (b, a) not in have: nxt.setdefault(b, []).append(a)  # round the hole the other way
    made = []; closed = 0
    while nxt:
        a = next(iter(nxt)); loop = [a]
        while loop[-1] in nxt:
            q = nxt[loop[-1]].pop()
            if not nxt[loop[-1]]: del nxt[loop[-1]]
            if q in loop: loop = loop[loop.index(q):]; break
            loop.append(q)
        else: continue
        p = o.P[first[loop]]
        if 3 <= len(loop) <= 60 and np.ptp(p, 0).max() < .05: made += [(loop[0], loop[i], loop[i + 1]) for i in range(1, len(loop) - 1)]; closed += 1
    if not made: return
    t = np.array(made); v = first[t].reshape(-1); n0 = len(o.P); uv = np.repeat(o.UV[first[t[:, 0]]], 3, 0); P = o.P[v]; f = np.cross(P[1::3] - P[::3], P[2::3] - P[::3]); f = np.repeat(f / (np.linalg.norm(f, axis=1, keepdims=True) + 1e-12), 3, 0); o.P = np.r_[o.P, P]; o.N = np.r_[o.N, f.astype(o.N.dtype)]; o.UV = np.r_[o.UV, uv]; o.J = np.r_[o.J, o.J[v]]; o.W = np.r_[o.W, o.W[v]]; o.I = np.r_[o.I, n0 + np.arange(len(v)).reshape(-1, 3)]; print('  holes closed', closed, 'triangles', len(t))
def shirt(o, names, col, nor, rou, how):
    """an open jacket over a jumper becomes an open short-sleeved shirt over a T-shirt: the sleeves end above the elbow, below them an arm; no zips, no ribs. how: 'plain' or 'pattern'"""
    col, nor, rou = col.copy(), nor.copy(), rou.copy(); nm = np.array(names)[o.J[np.arange(len(o.P)), o.W.argmax(1)]]; place = {n: o.B2[i, :3, 3] for i, n in enumerate(names)}; ramp = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1); soft = lambda x, a, b: ramp(x, a, b) ** 2 * (3 - 2 * ramp(x, a, b))
    first, inv = weld(o.P); I = solid(inv[o.I]); P = o.P[first].copy(); bone = nm[first]; way = np.full(len(P), -1.); outward = np.zeros_like(P); q0 = lab(look(col, o.UV[first]))  # way: 0 shoulder, 1 elbow, 2 wrist
    for side in 'LR':
        A, E, H = place['arm' + side], place['fore' + side], place['hand' + side]; ids = np.nonzero(np.isin(bone, ['arm' + side, 'fore' + side, 'hand' + side]))[0]; p = P[ids]; u1, l1 = (E - A) / np.linalg.norm(E - A), np.linalg.norm(E - A); u2, l2 = (H - E) / np.linalg.norm(H - E), np.linalg.norm(H - E)
        t1 = (p - A) @ u1 / l1; t2 = (p - E) @ u2 / l2; low = (p - E) @ (u1 + u2) > 0; t = np.where(low, 1 + np.maximum(t2, 0), np.minimum(t1, 1)); axis = np.where(low[:, None], E + u2 * (t2 * l2)[:, None], A + u1 * (t1 * l1)[:, None]); cloth = (np.linalg.norm(p - axis, axis=1) < .115) & (np.abs(p[:, 0]) > abs(A[0]) * .5) & (t > .3) & ((t < 1.9) | ((q0[ids, 1] > 33) & (q0[ids, 0] < 60) if how == 'blouse' else q0[ids, 1] < 8))
        ids, p, t, axis = ids[cloth], p[cloth], t[cloth], axis[cloth]; steps = np.arange(.3, 2.12, .04); mid = np.array([(lambda w: (p[w].max(0) + p[w].min(0)) / 2 - axis[w].mean(0) if w.sum() > 8 else np.full(3, np.nan))(np.abs(t - s_) < .035) for s_ in steps]); ok = np.isfinite(mid[:, 0]); mid = np.stack([np.convolve(np.pad(np.interp(steps, steps[ok], mid[ok, e]), 2, 'edge'), np.ones(5) / 5, 'valid') for e in range(3)], 1); c = axis + np.stack([np.interp(t, steps, mid[:, e]) for e in range(3)], 1)
        way[ids] = t; u = np.where((t > 1)[:, None], u2, u1); d = p - c; d -= u * (d * u).sum(1, keepdims=True); r_ = np.linalg.norm(d, axis=1); d /= r_[:, None] + 1e-9; k = .80 if how == 'blouse' else 1; want = np.interp(t, [.6, .8, 1, 1.2, 1.45, 1.75, 1.95, 2.1], np.array([.046, .044, .0405, .043, .0395, .031, .0265, .022]) * k)
        Z = o.B2[names.index('hand' + side), :3, 2]; Z = Z - u * (u @ Z)[:, None] if 0 else np.broadcast_to(Z, d.shape); flat = ramp(t, 1.6, 1.95); want = want * (1 + flat * (.30 * (d * Z).sum(1) ** 2 - .06)); X_ = np.cross(u, [0, 0, 1.]); X_ /= np.linalg.norm(X_, axis=1, keepdims=True); an = np.arctan2((d * np.cross(u, X_)).sum(1), (d * X_).sum(1)); under = t > CUT
        fit = (t > .34) & (t < 1); T_ = np.stack([(t - .7) ** a_ * f_ for a_ in range(3) for f_ in (np.ones(len(t)), np.cos(an), np.sin(an), np.cos(2 * an), np.sin(2 * an))], 1); good = fit.copy()
        for _ in range(5): k_ = np.linalg.lstsq(T_[good], r_[good], rcond=None)[0]; off = r_ - T_ @ k_; good = fit & (np.abs(off) < 1.5 * np.abs(off[good]).mean())
        ease = soft(t, .36, .5); even = r_ * (1 - ease) + (T_ @ k_ + np.clip(off * .5, -.002, .002)) * ease  # a pocket on the sleeve goes flat, small folds stay
        flare = soft(t, .3, CUT) * .10; new = np.where(under[:, None], c + (p - c - d * r_[:, None]) + d * (want * (1 - soft(t, 1.76, 1.92)) + np.minimum(want, r_) * soft(t, 1.76, 1.92) if how == 'blouse' else np.minimum(want, r_))[:, None], p + d * (even * (1 + flare) - r_)[:, None]); full = np.full(len(P), -1.); full[ids] = t; ea = np.r_[I[:, :2], I[:, 1:], I[:, ::2]]; cross = (full[ea] >= 0).all(1) & ((full[ea[:, 0]] > CUT) != (full[ea[:, 1]] > CUT)); near = np.isin(ids, ea[cross]) & (np.abs(t - CUT) < np.where(under | (how == 'blouse'), .06, .16)); new[near] -= (u * ((t - CUT) * l1)[:, None])[near]; way[ids[near]] = np.where(under[near], CUT + .02, CUT); P[ids] = new; outward[ids] = d
    arm = way > CUT; e = np.unique(np.sort(np.r_[I[:, :2], I[:, 1:], I[:, ::2]], 1), axis=0); sleeve = (way > .3) & ~arm; e = e[arm[e].all(1) | sleeve[e].all(1)]; deg = np.bincount(e.ravel(), minlength=len(P))[:, None]; hold = np.where(arm, np.clip((way - CUT - .02) / .06, 0, 1), sleeve * np.clip((way - .3) / .15, 0, 1) * np.clip((CUT - way) / .04, 0, 1)) * (deg[:, 0] > 0); deg = np.maximum(deg, 1)
    for k_ in range(24): Q = np.zeros_like(P); np.add.at(Q, e[:, 0], P[e[:, 1]]); np.add.at(Q, e[:, 1], P[e[:, 0]]); P += (Q / deg - P) * hold[:, None] * (-.53 if k_ % 2 else .5)
    o.push = (outward * (.035 * np.clip((way - CUT + .3) / .3, 0, 1) ** 2 * (way <= CUT))[:, None])[inv]; N = smooth(P, I)[inv]; near_arm = (way > .3)[inv][:, None]; o.N = np.where(near_arm, sound(N, o.N), o.N); P0 = o.P; o.P = P[inv]; way_ = way; way = way[inv]
    n = col.shape[0]; who, ba = paint(o.UV[o.I].astype('f8') % 1.0000001, n); y, x = np.nonzero(who >= 0); t = o.I[who[y, x]]; b = np.c_[1 - ba[y, x].sum(1), ba[y, x]]; mix = lambda A: np.einsum('nk,nkc->nc', b, A[t]); p, p0 = mix(o.P), mix(P0); w = mix(way[:, None])[:, 0]; w = np.where((way[t] < 0).any(1), -1, w); w = np.where((w > CUT) & (w < CUT + .019) & (how != 'blouse'), CUT, w); row = n - 1 - y; c = col[row, x]; q = lab(c); bn = nm[t[:, 0]]
    if how == 'blouse': rn = (soft(way, .4, .52) * (1 - soft(way, 1.7, 1.85)) * (way > .3))[:, None]; on_o = outward[inv]; nn = o.N * (1 - rn) + on_o * rn; o.N = nn / (np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9)
    if how == 'blouse':  # a woman's blazer becomes a light blouse with short sleeves, open over her top; her hair lies on it and stays
        cloth = (((q[:, 1] > 27) & (q[:, 2] > 24) & (q[:, 0] > 27) & (q[:, 0] < 63)) | ((q[:, 1] > 13) & (q[:, 2] > 6) & (q[:, 0] < 60) & (p[:, 1] < 1.24) & (np.abs(p[:, 0]) > .025))) & np.isin(bn, ['chest', 'spine1', 'spine2', 'clavL', 'clavR', 'armL', 'armR', 'hips', 'thighL', 'thighR', 'neck']) & (p[:, 1] < 1.45); hair = (q[:, 0] < 27) & (p[:, 1] > 1.24); some = np.random.default_rng(4).choice(len(c), 90000, replace=False); w0 = np.nonzero((w <= CUT) & np.isin(bn, ['chest', 'spine1', 'spine2', 'clavL', 'clavR', 'armL', 'armR', 'hips', 'thighL', 'thighR', 'neck']) & (p[:, 1] < 1.46) & ~hair)[0]; vote = cloth[some][cKDTree(p0[some]).query(p0[w0], 9, workers=-1)[1]].mean(1); on_ = w0[(vote > .5) | (w[w0] > .3) | ((q[w0, 1] > 29) & (q[w0, 0] < 62) & (vote > .1))]; l_ = linear(c) @ [.2126, .7152, .0722]; shade = np.clip(l_[on_] / np.median(l_[on_]), .55, 1.35)[:, None] ** .4; hem = np.clip((.007 - np.where(w[on_] > .4, (CUT - w[on_]) * .25, 1)) / .001, 0, 1)[:, None]
        col[row[on_], x[on_]] = np.clip(np.array([.58, .73, .72]) * shade * (1 - hem * .25) * (1 - .78 * np.clip((31 - q[on_, 0]) / 6, 0, 1) * (w[on_] < .3))[:, None], 0, 1); nor[row[on_], x[on_]] = nor[row[on_], x[on_]] * .4 + np.array([.5, .5, 1]) * .6; rou[row[on_], x[on_]] = [0, .8, 0]; hand = np.isin(bn, ['handL', 'handR']) & (w < 0) & (q[:, 0] > 62); skin = np.median(c[hand], 0); arms = np.nonzero((w > CUT) | (np.isin(bn, ['handL', 'handR', 'foreL', 'foreR']) & (w <= CUT) & (q[:, 1] > 33) & (q[:, 0] < 58)))[0]; col[row[arms], x[arms]] = skin; nor[row[arms], x[arms]] = [.5, .5, 1]; rou[row[arms], x[arms]] = [0, .6, 0]; print('  blouse', len(on_), 'arms', len(arms), 'skin', skin.round(2))
        for im in (col, nor, rou): away_, nxt = distance_transform_edt(who[::-1] < 0, return_indices=True); rim = (away_ > 0) & (away_ < 6); im[rim] = im[nxt[0][rim], nxt[1][rim]]
        return col, nor, rou
    trunk = np.isin(bn, ['chest', 'spine1', 'spine2', 'clavL', 'clavR', 'armL', 'armR', 'hips', 'neck']) & (p[:, 1] < 1.53) & ((p[:, 1] < 1.485) | (p[:, 2] < .03)); like = trunk & (p[:, 1] > .925) & ((p[:, 1] > .975) | (q[:, 2] > 4)) & (q[:, 0] < 60) & (q[:, 1] < 8) & (q[:, 2] > -3); g = np.random.default_rng(4); some = g.choice(np.nonzero(trunk)[0], 80000, replace=False); w0 = np.nonzero(trunk & (w <= CUT))[0]; vote = like[some][cKDTree(p0[some]).query(p0[w0], 21, workers=-1)[1]].mean(1); jacket = w0[vote > .5]; tee = w0[(vote <= .5) & (q[w0, 1] < 9) & (q[w0, 0] > 45) & (p[w0, 1] > .93)]
    tag = np.nonzero(trunk & (p[:, 1] > .925) & (p[:, 1] <= .985) & (np.abs(q[:, 2]) < 7) & (q[:, 0] < 62))[0]; tag = np.setdiff1d(tag, jacket); tag = tag[cKDTree(p0[jacket]).query(p0[tag], distance_upper_bound=.012)[0] < .012]; rest = np.ones(len(c), bool); rest[jacket] = rest[tee] = rest[tag] = False; rest &= trunk & (w <= CUT) & (q[:, 1] < 12) & (p[:, 1] > .975) & (p[:, 1] < 1.53); up_ = p[:, 1] > 1.43
    # what is shirt (0), T-shirt (1) or neither (2) is told on the mesh and evened out there: borders are lines, not crumbs
    kind = np.full(len(c), 2); kind[jacket] = kind[tag] = 0; kind[rest & up_] = 0; kind[tee] = 1; kind[rest & ~up_] = 1; W0 = np.nonzero(w <= CUT)[0]; W0 = W0[::3]; V0 = np.zeros((len(P), 3)); V0[inv] = P0; vote = kind[W0][cKDTree(p0[W0]).query(V0, 25, workers=-1)[1]]; F = np.stack([(vote == k_).mean(1) for k_ in range(3)], 1); F[(way_ > .3) & ~arm] = [1, 0, 0]; free = ~arm
    E_ = np.unique(np.sort(np.r_[I[:, :2], I[:, 1:], I[:, ::2]], 1), axis=0); E_ = E_[free[E_].all(1)]; dg = np.maximum(np.bincount(E_.ravel(), minlength=len(P)), 1)[:, None]
    def even_(A, times, hold, back=None):
        for k_ in range(times): Q = np.zeros_like(A); np.add.at(Q, E_[:, 0], A[E_[:, 1]]); np.add.at(Q, E_[:, 1], A[E_[:, 0]]); lone = np.bincount(E_.ravel(), minlength=len(P))[:, None] == 0; A = A + np.where(lone, 0, Q / dg - A) * hold * (back if back and k_ % 2 else 1)
        return A
    F = even_(F, 40, .6); inner = np.clip((F[:, 0] - .8) / .2, 0, 1)[:, None]
    # the band at the waist held the jacket in: the shirt falls straight from above it
    ang = np.arctan2(P[:, 0], P[:, 2] + .02); rad = np.hypot(P[:, 0], P[:, 2] + .02); body = (F[:, 0] > .5) & (way_ < 0) & np.isin(bone, ['hips', 'spine1', 'spine2']) & (P[:, 1] < 1.16); ref = body & (P[:, 1] > 1.055) & (P[:, 1] < 1.10); turn = np.linspace(-np.pi, np.pi, 73); R0 = np.array([np.percentile(rad[ref & (np.abs(np.angle(np.exp(1j * (ang - a_)))) < .16)], 70) if (ref & (np.abs(np.angle(np.exp(1j * (ang - a_)))) < .16)).sum() > 4 else np.nan for a_ in turn]); ok = np.isfinite(R0); R0 = np.interp(turn, turn[ok], R0[ok]); R0 = np.convolve(np.pad(R0[:-1], 4, 'wrap'), np.ones(7) / 7, 'same')[4:-4]; R0 = np.r_[R0, R0[0]]
    out = body & (rad > np.interp(ang, turn, R0) - .034); pull = soft(1.075 - P[:, 1], 0, .055) * out * np.clip((F[:, 0] - .5) / .25, 0, 1) * soft(np.abs(ang), .65, 1.05); grow = (np.interp(ang, turn, R0) + .002 - rad) * pull; P[:, 0] += np.sin(ang) * grow; P[:, 2] += np.cos(ang) * grow
    inner = inner * np.where(way_ > .3, np.clip((CUT - way_ - .03) / .08, 0, 1), 1)[:, None]; P = even_(P, 30, inner * .5, -1.06); face_ = lambda X: np.cross(X[I[:, 1]] - X[I[:, 0]], X[I[:, 2]] - X[I[:, 0]]); f0_ = face_(P0[first]); may = (F[:, 0] > .75) & ~arm
    for _ in range(25):  # triangles that were folded over by all this lie down again
        over = ((face_(P) * f0_).sum(1) < 0) & may[I].all(1)
        if not over.any(): break
        v_ = np.zeros(len(P)); v_[np.unique(I[over])] = 1; ring2 = np.zeros(len(P)); np.maximum.at(ring2, E_[:, 0], v_[E_[:, 1]]); np.maximum.at(ring2, E_[:, 1], v_[E_[:, 0]]); P = even_(P, 1, (np.maximum(v_, ring2 * .6) * may)[:, None])
    print('  folded over', int(over.sum())); N = smooth(P, I); on_s = (way_ > .3) & (way_ <= CUT); round_ = (soft(way_, .4, .52) * on_s)[:, None]; N = N * (1 - round_) + outward * round_; N = (N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9))[inv]; o.N = np.where((F[inv][:, :1] > .3) | near_arm, sound(N, o.N), o.N); o.N = np.where(round_[inv] > .5, N, o.N); o.P = P[inv]; p = mix(o.P)
    f_ = mix(F[inv]); kind2 = f_.argmax(1); kind2[w > CUT] = 3; jacket = np.nonzero(kind2 == 0)[0]; tee = np.nonzero((kind2 == 1) & (p[:, 1] < 1.53))[0]; hit = []; top_ = F.argmax(1); top_[arm] = 3; Ea = np.unique(np.sort(np.r_[I[:, :2], I[:, 1:], I[:, ::2]], 1), axis=0); a_, b_ = Ea.T; cr = (top_[a_] != top_[b_]) & ((top_[a_] == 0) | (top_[b_] == 0)); a_, b_ = a_[cr], b_[cr]; m_ = lambda v: F[v, 0] - F[v, 1:].max(1); k_ = np.where(arm[a_] | arm[b_], .5, np.clip(m_(a_) / (m_(a_) - m_(b_) + 1e-9), 0, 1))[:, None]; line = P[a_] * (1 - k_) + P[b_] * k_; line = np.r_[line, (line[:, None] + (P[b_] - P[a_])[:, None] * 0).reshape(-1, 3)]; pair = np.maximum(top_[a_], top_[b_]); line = line[:len(pair)]
    # the borders one sees are smooth curves laid through those points: front edges x(y), neckline y(x), collar y(angle)
    def curve(u_, v_, lo, hi, step, wide):
        g_ = np.arange(lo, hi + step / 2, step); m_ = np.array([np.median(v_[np.abs(u_ - a) < step]) if (np.abs(u_ - a) < step).sum() > 1 else np.nan for a in g_]); ok = np.isfinite(m_); m_ = np.interp(g_, g_[ok], m_[ok]); m_ = gaussian_filter(m_, wide / step, mode='nearest'); return lambda a: np.interp(a, g_, m_)
    nk = place['neck']; fr = (pair == 1) & (line[:, 2] > .02); xl, xr = [curve(line[k_, 1], line[k_, 0], .96, 1.44, .01, .028) for k_ in (fr & (line[:, 0] > 0), fr & (line[:, 0] < 0))]
    around = lambda v: np.arctan2(v[:, 0], v[:, 2] - nk[2]); co = (pair == 2) & (line[:, 1] > 1.42); co_a = around(line[co]); high = curve(np.r_[co_a, co_a - 2 * np.pi, co_a + 2 * np.pi], np.tile(line[co, 1], 3), -4, 4, .08, .22); out_ = lambda v: np.hypot(v[:, 0], v[:, 2] - nk[2]); cb = (pair < 3) & (line[:, 1] > 1.42) & (out_(line) < .12); cb_a = around(line[cb]); ring_ = curve(np.r_[cb_a, cb_a - 2 * np.pi, cb_a + 2 * np.pi], np.tile(out_(line[cb]), 3), -4, 4, .08, .16); tn = (kind == 1) & (p[:, 1] > 1.38) & (p[:, 2] > .02) & (np.abs(p[:, 0]) < .06); xs = np.arange(-.06, .0601, .006); ys = np.array([np.percentile(p[tn & (np.abs(p[:, 0] - a) < .004), 1], 96) if (tn & (np.abs(p[:, 0] - a) < .004)).sum() > 20 else np.nan for a in xs]); ok = np.isfinite(ys); cn_ = np.polyfit(xs[ok], ys[ok], 2); neckline = lambda a: np.polyval(cn_, a); print('  neckline', cn_.round(3), 'collar', ring_(np.array([0, .8, 1.6, 3.1])).round(3), 'front', xl(np.array([1, 1.2, 1.4])).round(3), xr(np.array([1, 1.2, 1.4])).round(3))
    kind2[(np.abs(p[:, 0]) < .08) & (p[:, 1] > .98) & (p[:, 1] < 1.41) & (p[:, 2] > .02) & np.isin(kind2, [2, 3])] = 1; area = np.isin(kind2, [0, 1]) | ((kind2 == 2) & trunk & (p[:, 1] > .975)); inside = area & (p[:, 2] > .02) & (p[:, 0] < xl(p[:, 1])) & (p[:, 0] > xr(p[:, 1])) & (p[:, 1] > .955); an_ = around(p); neck_z = np.isin(bn, ['neck', 'head', 'chest', 'clavL', 'clavR', 'spine2']) & (np.hypot(p[:, 0], p[:, 2] - nk[2]) < .105)
    core = neck_z & (p[:, 1] > 1.405) & ((out_(p) < ring_(an_) + .0015) | (p[:, 1] > high(an_) + .04)); flesh = np.where((p[:, 1] < neckline(np.clip(p[:, 0], -.055, .055))) & (p[:, 2] > nk[2]), 1, 2)
    kind2 = np.where(area & (kind2 != 3) & (p[:, 1] > .975), np.where((inside & (p[:, 1] < 1.42)) | core, flesh, 0), kind2); kind2[(kind2 == 2) & (kind == 1) & (p[:, 1] < 1.1)] = 1
    scrap = lambda v: (v[:, 0] > -.068) & (v[:, 0] < -.026) & (v[:, 1] > 1.232) & (v[:, 1] < 1.302) & (v[:, 2] > .06) & (v[:, 2] < .0775)  # a bit of the jacket folded onto the T-shirt
    kind2[scrap(p)] = 1; behind = [np.nonzero(scrap(p))[0]]; o.N = np.where(scrap(o.P)[:, None], np.array([-.1, 0, .995]), o.N)
    for xe, sg in ((xl, 1), (xr, -1)):  # the T-shirt lies behind the front edge: where the edge is bent back one sees it
        by = sg * (p[:, 0] - xe(p[:, 1])); fw = mix(o.N)[:, 2]; zone = (by > -.03) & (by < .03) & (p[:, 2] > .02) & (p[:, 1] > .97) & (p[:, 1] < 1.42); e0 = zone & (kind == 0) & (by > .004) & (fw > .6); bins = np.arange(.97, 1.43, .015); top_z = np.array([np.percentile(p[k, 2], 80) if (k := e0 & (np.abs(p[:, 1] - b_) < .012)).sum() > 20 else np.nan for b_ in bins]); ok_ = np.isfinite(top_z); hid = zone & (p[:, 2] < np.interp(p[:, 1], bins[ok_], top_z[ok_]) - .010) & (w <= CUT) & (fw > .4); kind2[hid & (kind2 != 3)] = 1; behind.append(np.nonzero(hid & ((kind != 1) | (q[:, 0] < 72)))[0])
    jacket = np.nonzero(kind2 == 0)[0]; tee = np.nonzero(kind2 == 1)[0]; pj = p[jacket]; low_ = (line[:, 1] < 1.0) & (pair > 0) & (pair < 3); gap = np.minimum(cKDTree(line[low_]).query(pj, workers=-1)[0], np.where(pj[:, 2] > .02, np.minimum(np.abs(pj[:, 0] - xl(pj[:, 1])), np.abs(pj[:, 0] - xr(pj[:, 1]))), 1)); gap = np.minimum(gap, np.where(neck_z[jacket] & (pj[:, 1] > 1.41), np.abs(out_(pj) - ring_(an_[jacket])) * 1.5, 1)); gap = np.minimum(gap, np.where(w[jacket] > .4, (CUT - w[jacket]) * .263, 1)); placket = (pj[:, 2] > .02) & (pj[:, 0] < xr(pj[:, 1])) & (pj[:, 0] > xr(pj[:, 1]) - .026) & (pj[:, 1] < 1.44)
    lum = lambda c_: linear(c_) @ [.2126, .7152, .0722]; Lv = np.zeros(len(P)); l_ = lum(look(col, o.UV[first])); Lv = even_(np.clip(l_ / np.median(l_[F[:, 0] > .9]), .6, 1.3)[:, None], 14, .6)[inv]; shade = np.clip(mix(Lv)[jacket], .8, 1.25) ** .5; shade = shade + (1 - shade) * np.maximum(soft(1.11 - p[jacket, 1], 0, .04), soft(w[jacket], .4, .5))[:, None]; base = np.array(dict(plain=[.50, .66, .66], pattern=[.17, .36, .40])[how])
    paint_ = np.repeat(base[None], len(jacket), 0)
    if how == 'pattern':  # small pale blossoms, in rows that are shifted against each other, round the body and round the arms
        pj, nj = p[jacket], mix(o.N)[jacket]; order = g.permutation(len(pj))[:9000]; kept = []; tree = cKDTree(pj[order]); free = np.ones(len(order), bool)
        for k_ in range(len(order)):
            if free[k_]: kept.append(order[k_]); free[tree.query_ball_point(pj[order[k_]], .036)] = False
        near_ = cKDTree(pj[kept]).query(pj, workers=-1)[1]; ce, cn = pj[kept][near_], nj[kept][near_]; X = np.cross(cn, [.3, .2, .93]); X /= np.linalg.norm(X, axis=1, keepdims=True); d = pj - ce; a_, b_ = (d * X).sum(1), (d * np.cross(cn, X)).sum(1); r_ = np.linalg.norm(d, axis=1); th = np.arctan2(b_, a_) + g.random(len(kept))[near_] * 6.3; same = (((cn * nj).sum(1) > .3) & ~placket)[:, None]
        petal = ramp(.0125 * (.55 + .45 * np.abs(np.cos(2.5 * th))) - r_, -.0006, .0006)[:, None] * same; heart = ramp(.003 - r_, -.0005, .0005)[:, None] * same; paint_ = paint_ * (1 - petal) + np.array([.84, .82, .72]) * petal; paint_ = paint_ * (1 - heart) + np.array([.80, .56, .30]) * heart
    put = lambda idx, colour, relief, rough: (col.__setitem__((row[idx], x[idx]), np.clip(colour, 0, 1)), nor.__setitem__((row[idx], x[idx]), nor[row[idx], x[idx]] * relief + np.array([.5, .5, 1]) * (1 - relief)), rou.__setitem__((row[idx], x[idx]), rou[row[idx], x[idx]] * 0 + [0, rough, 0]))
    hem = ramp(.0078 - gap, 0, .0010)[:, None]; paint_ = paint_ * (1 - hem * .30); nj = mix(o.N)[jacket]; made = 0; paint_ = paint_ * (1 - (np.abs(pj[:, 0] - xr(pj[:, 1]) + .026) < .0008)[:, None] * ((pj[:, 2] > .02) & (pj[:, 1] < 1.44))[:, None] * .25)
    for y_ in np.arange(1.345, .97, -.072):  # small buttons down one front edge
        can = np.nonzero((np.abs(pj[:, 1] - y_) < .002) & (np.abs(pj[:, 0] - xr(pj[:, 1]) + .0145) < .002) & (nj[:, 2] > .2) & (pj[:, 2] > .02))[0]
        if not len(can): continue
        mid_ = np.median(pj[can], 0); d = np.linalg.norm(pj - mid_, axis=1); disc = ramp(.0062 - d, 0, .0008)[:, None]; edge = ramp(.0076 - d, 0, .0008)[:, None]; holes = np.zeros(len(pj))
        for h_ in ((-.0014, -.0014), (.0014, -.0014), (-.0014, .0014), (.0014, .0014)): holes = np.maximum(holes, ramp(.0009 - np.hypot(pj[:, 0] - mid_[0] - h_[0], pj[:, 1] - mid_[1] - h_[1]), 0, .0004) * (d < .006))
        paint_ = paint_ * (1 - edge * .45); paint_ = paint_ * (1 - disc) + np.array([.88, .85, .76]) * disc; paint_ = paint_ * (1 - holes[:, None] * .6); made += 1
    was = kind != 2; m = np.median(c[tee], 0); white = np.array([.93, .92, .90]); neck = np.isin(bn, ['neck', 'head', 'chest', 'clavL', 'clavR']) & (p[:, 1] > 1.4); skin_n = np.median(c[(kind == 2) & neck & (q[:, 1] > 12) & (q[:, 0] > 55)], 0)
    put(jacket, paint_ * shade, .12, .85); sl = jacket[(w[jacket] > .4) | (p[jacket, 1] < 1.08)]; nor[row[sl], x[sl]] = [.5, .5, 1]; own = kind[tee] == 1; put(tee, np.where(own[:, None], m * .4 + np.clip(c[tee] - m, -.12, .1) * .4 + white * .6, m * .4 + white * .6), .25, .9)
    lost = np.nonzero((kind2 == 2) & trunk & (p[:, 1] > 1.3) & (was | ((q[:, 1] < 9) & (p[:, 1] > 1.42)) | (q[:, 0] < 55)))[0]; put(lost, np.repeat(skin_n[None], len(lost), 0), 0, .6); print('  buttons', made, 'neck', skin_n.round(2))
    cuff = np.isin(bn, ['handL', 'handR', 'foreL', 'foreR']) & (w <= CUT) & ((q[:, 1] < 14) | (q[:, 0] < 50)) & (np.minimum(*[np.linalg.norm(p - place['hand' + k], axis=1) for k in 'LR']) < .07); arms = np.nonzero((w > CUT) | cuff)[0]; hand = np.isin(bn, ['handL', 'handR']) & (w < 0) & (q[:, 0] > 60) & (q[:, 1] > 12); far = np.minimum(*[np.linalg.norm(p - place['hand' + k], axis=1) for k in 'LR']); hand &= far < .06; skin = np.median(c[hand], 0); put(arms, np.repeat(skin[None], len(arms), 0), 0, .6); behind = np.concatenate(behind); put(behind, np.repeat(np.median(c[tee], 0)[None] * .93, len(behind), 0), 0, .85); print('  shirt', len(jacket), 'tee', len(tee), 'arms', len(arms), 'skin', skin.round(2))
    done = np.zeros((n, n), bool); done[row, x] = True; away_, nxt = distance_transform_edt(~done, return_indices=True); rim = (~done) & (away_ < 6); a_, b_ = nxt[0][rim], nxt[1][rim]
    for im in (col, nor, rou): im[rim] = im[a_, b_]
    return col, nor, rou
CUT = .74  # where a short sleeve ends, from the shoulder to the elbow
def shave(o, names, col, nor, rou, f0):
    """takes the beard off the original itself: skin from the cheeks and the neck over it, its relief smoothed; lips and what lies between them stay"""
    col, nor, rou = col.copy(), nor.copy(), rou.copy(); hb = o.J[np.arange(len(o.P)), o.W.argmax(1)]; on = np.isin(np.array(names)[hb], ['head', 'neck']); ramp = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
    where = lambda d: ramp(d[:, 1] - .024 * ramp(np.abs(d[:, 0]), .042, .056) - .008 * ramp(np.abs(d[:, 0]), .010, .015) - .002, -.009, -.013) * ramp(d[:, 1], -.112, -.098) * ramp(d[:, 2], -.125, -.105)  # under the nose, before the ears
    n = col.shape[0]; who, ba = paint(o.UV[o.I].astype('f8') % 1.0000001, n); y, x = np.nonzero(who >= 0); t = o.I[who[y, x]]; ok = on[t].all(1); y, x, t = y[ok], x[ok], t[ok]; b = np.c_[1 - ba[y, x].sum(1), ba[y, x]]; p = np.einsum('nk,nkc->nc', b, o.P[t]); row = n - 1 - y; c = col[row, x]; q = lab(c); d = p - f0
    cheek = (np.abs(d[:, 1] + .008) < .012) & (d[:, 2] > -.06) & (np.abs(d[:, 0]) > .02); s0 = np.median(q[cheek], 0); far = np.sqrt((.6 * (q[:, 0] - s0[0])) ** 2 + (q[:, 1] - s0[1]) ** 2 + (q[:, 2] - s0[2]) ** 2)
    box = (np.abs(d[:, 0]) < .034) & (d[:, 1] < -.024) & (d[:, 1] > -.047) & (d[:, 2] > -.05); lips = box & (q[:, 1] > q[:, 2] * .95) & (q[:, 0] > 55) & (q[:, 1] > s0[1] + 3) & ((d[:, 0] / .027) ** 2 + ((d[:, 1] + .030) / .009) ** 2 < 1); print('  cheek', s0.round(1), 'lips', int(lips.sum()), 'y', np.percentile(d[lips, 1], [2, 98]).round(3) if lips.any() else '-', 'x', np.percentile(d[lips, 0], [2, 98]).round(3) if lips.any() else '-')
    keep = np.zeros(len(p)); g = where(d) * ((q[:, 1] > 7) | (d[:, 1] > -.07) & (d[:, 2] > -.09))  # not the collar
    if lips.sum() > 50: near = cKDTree(p[lips]).query(p, distance_upper_bound=.02)[0]; keep = 1 - ramp(near, .0005, .0018)
    good = (far < 9) & ~lips & ((g < .999) | (far < 6)) & (d[:, 1] < .03) & (d[:, 1] > -.16); k = np.random.default_rng(2).choice(np.nonzero(good)[0], min(int(good.sum()), 30000), replace=False); w0 = np.nonzero(g > 0)[0]; dist, i = cKDTree(p[k]).query(p[w0], 700, workers=-1); w = 1 / (dist + .006) ** 2; fill = (c[k][i] * w[..., None]).sum(1) / w.sum(1)[:, None]
    m = (g[w0] * (1 - keep[w0]))[:, None]; col[row[w0], x[w0]] = c[w0] * (1 - m) + fill * m; nor[row[w0], x[w0]] = nor[row[w0], x[w0]] * (1 - m) + np.array([.5, .5, 1]) * m; r0 = np.median(rou[row[cheek], x[cheek]], 0); rou[row[w0], x[w0]] = rou[row[w0], x[w0]] * (1 - m) + r0 * m
    done = np.zeros((n, n), bool); done[row, x] = True; away_, nxt = distance_transform_edt(~done, return_indices=True); rim = (~done) & (away_ < 6) & (who[::-1] < 0); a_, b_ = nxt[0][rim], nxt[1][rim]
    for im in (col, nor, rou): im[rim] = im[a_, b_]  # what the seams borrow from outside
    first, inv = weld(o.P); I = solid(inv[o.I]); P = o.P[first].copy(); gv = where(P - f0) * on[first]; 
    if lips.any(): gv *= ramp(cKDTree(p[lips]).query(P)[0], .001, .008)
    e = np.unique(np.sort(np.r_[I[:, :2], I[:, 1:], I[:, ::2]], 1), axis=0); deg = np.maximum(np.bincount(e.ravel(), minlength=len(P)), 1)[:, None]; was = P.copy()
    for k_ in range(60): A = np.zeros_like(P); np.add.at(A, e[:, 0], P[e[:, 1]]); np.add.at(A, e[:, 1], P[e[:, 0]]); P += (A / deg - P) * gv[:, None] * (-.53 if k_ % 2 else .5)  # there and back, or the chin would shrink
    print('  smoothed by mm', (np.linalg.norm(P - was, axis=1)[gv > .5].mean() * 1000).round(1)); N = smooth(P, I)[inv]; g2 = gv[inv][:, None]; N = N * g2 + o.N * (1 - g2); o.P = P[inv]; o.N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-15); return col, nor, rou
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
def seam(im):
    """where the jacket meets zip, collar and jumper: small holes of its mask are closed, its edge gets soft, and there it has the jacket's own colour with only the shade of what was painted"""
    r_, b_ = im[..., 6], im[..., 8]; top = np.clip(b_ - np.minimum(r_, b_), 0, 1); on = top > .5; free = (im[..., 7] < .3) & (r_ < .3); shut = distance_transform_edt(distance_transform_edt(~on) < 7) > 6.5; full = (on | (shut & free)); deep = distance_transform_edt(full) > 9; deep &= on; ring = full & ~deep; at = distance_transform_edt(~deep, return_distances=False, return_indices=True); L = lambda c: c @ np.array([.25, .6, .15]); im = im.copy(); c = im[..., :3]; smooth_ = np.stack([gaussian_filter(np.where(deep, c[..., k], 0), 4) / np.maximum(gaussian_filter(deep.astype('f4'), 4), 1e-3) for k in range(3)], -1); own = smooth_[at[0], at[1]]; shade = np.clip(L(c) / np.maximum(L(own), .02), .72, 1.12)[..., None]
    im[..., :3] = np.where(ring[..., None], own * shade, c); soft_ = gaussian_filter(full.astype('f4'), 2.0); im[..., 8] = np.where(free | on, np.maximum(np.minimum(r_, b_), soft_), b_); return im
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
    if b[2] < -12: legs = np.maximum(legs, (on('thigh', 'shin', 'hips') & (q[:, 2] < -7)) * (skin < .3) * (top < .3) * (p[:, 1] > .1))  # blue trousers, their lit side too
    if HINT.get('grey'):  # white hair: told by how little colour it has; cap: [height over the brow, how it falls to the sides]
        cap = HINT.get('cap'); off = (p[:, 1] > cap[0] - cap[1] * p[:, 0] ** 2) if cap else np.zeros(len(p), bool); hair = on('head') * soft(chroma, 17, 25) * (q[:, 0] > 45) * ~off; warm = (hue > 15) & (hue < 78); skin = np.where(on('head', 'neck'), (1 - soft(chroma, 17, 25)) * (q[:, 0] > 40) * warm * ~off * (1 - hair), skin * (chroma > 16))
        for x_, y_, r_ in HINT.get('lens', []): skin = skin * ~((np.hypot(p[:, 0] - x_, p[:, 1] - y_) < r_ * 1.05) & (q[:, 0] < 40))
        if HINT.get('cuff'): legs = np.maximum(legs, on('shin', 'foot') * (p[:, 1] > .085) * soft(db, 26, 38) * (skin < .3) * (chroma > 16))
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
