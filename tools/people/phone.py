"""The 3,000 triangles that a phone draws of whoever stands near, with a face that stays a face: python3 tools/people/phone.py [NAME ...] [--out DIR]
Reads js/th/humans/files/st-NAME.bin (the finest) with its pictures and rewrites the first level of st-NAME-far.bin, NAME-512.webp and its mask NAME-m-512.webp; the two coarse
levels stay. As it was first made the level had a hundred triangles for a face, laid across the seams of the painting: wedges of shade beside nose and mouth. Now the skin is
welded before it is thinned, most is kept in the face, and the picture is painted anew for it, with a larger share for the head. Run it again after stylized.py"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'middle.py')).read().split('a = sys.argv[1:]')[0]; exec(compile(src, 'middle.py', 'exec'))
import stylized as Z
from store import i16
WANT, PX, OVER = 3000, 512, 4
# height of eyes and mouth, how far in front the eyes are, in a body of 1.72 m: MODELS in js/th/folk/model.js
FACES = dict(shirt=(1.5875, 1.525, .065), blossom=(1.5875, 1.5242, .065), office=(1.5925, 1.5268, .1), uncle=(1.6075, 1.54, .08), blouse=(1.571, 1.5035, .09), athlete=(1.5485, 1.4865, .105), granny=(1.49, 1.4208, .108))
def phone(name):
    h, get = read(HERE + f'st-{name}.bin'); f, old = read(HERE + f'st-{name}-far.bin'); assert h['bones'] == f['bones'] and h['unit'] == f['unit']
    P = get('p').reshape(-1, 3) * h['unit']; N = get('n').reshape(-1, 3) / 127.; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; UV = get('uv').reshape(-1, 2) * h['uvs']; B, S = get('bones').reshape(-1, 4), get('shares').reshape(-1, 4)
    I = get('index').astype(int).reshape(-1, 3); shoes = (h.get('shoe') or [0])[0] // 3; body, shoe = I[:len(I) - shoes], I[len(I) - shoes:]; foot = get('foot').astype(int).reshape(-1, 3) if 'foot' in h['at'] else I[:0]
    share = lambda *w: sum((S / 255. * (B == i)).sum(1) for i, n in enumerate(h['bones']) if n.rstrip('LR0123456789') in w)
    head = np.clip(share('head', 'jaw', 'eye'), 0, 1); neck = np.clip(share('neck'), 0, 1); hands = np.clip(share('hand', 'thumb', 'index', 'middle', 'ring', 'little', 'finger'), 0, 1)
    k = h['tall'] / 1.72; ey, my, ez = (q * k for q in FACES[name]); mid = np.array([0, ey * .55 + my * .45, ez]); r = (ey - my) * 1.75
    face = head * np.clip((1.15 - np.hypot(P[:, 0] / (.078 * k), (P[:, 1] - mid[1]) / r)) / .15, 0, 1) * np.clip((P[:, 2] - (ez - .05 * k)) / .02, 0, 1); c = mid - [0, 0, .05]
    big = P + (P - c) * (head * .2 + neck * .1 + face * FACE)[:, None]
    for sg in (1, -1):
        w = hands * (P[:, 0] * sg > 0); m = P[w > .9]; big += (P - (m.mean(0) if len(m) else 0)) * (w[:, None] * 1.1)
    oldshoes, oldfoot = (f.get('shoe') or [0])[0] // 3, len(old('foot')) // 3 if 'foot' in f['at'] else 0; parts = []
    for I_, want in ((body, WANT - oldshoes), (shoe, oldshoes), (foot, oldfoot)):
        if not len(I_): parts.append(None); continue
        first, inv = Z.weld(P); W_ = Z.solid(inv[I_]); u, J = Z.compact(W_); d, e = simplify(J.reshape(-1), big[first][u], N[first][u], [.12] * 3, np.zeros(len(u), 'u1'), want * 3)
        parts.append((first[u], d.reshape(-1, 3).astype(int), I_)); print(name, len(J), '->', len(d) // 3, 'off by', round(e, 4), '| face', int((face[first[u]][parts[-1][1]].mean(1) > .5).sum()))
    # the finest skin has every fold; so few corners would show one as a wedge: in the face they take the mean of a finger's breadth
    from scipy.spatial import cKDTree
    on = np.nonzero(face > .02)[0]; tree = cKDTree(P[on]); near = tree.query_ball_point(P[on], .011); M = np.array([(N[on][q] * (N[on][q] @ N[on[i]] > 0)[:, None]).sum(0) for i, q in enumerate(near)]); M /= np.linalg.norm(M, axis=1, keepdims=True) + 1e-9
    soft = N.copy(); w = np.clip(face[on] * 1.5, 0, 1)[:, None] * .85; soft[on] = N[on] * (1 - w) + M * w; soft /= np.linalg.norm(soft, axis=1, keepdims=True) + 1e-9
    # one picture for all of them: the face three times as large as its skin, the head half as large again
    corner, tris, of = [], [], []; at = 0
    for i, q in enumerate(parts):
        if q is None: continue
        corner.append(q[0]); tris.append(q[1] + at); of += [i] * len(q[1]); at += len(q[0])
    corner = np.concatenate(corner); tris = np.concatenate(tris); of = np.array(of); size = P + (P - c) * (head * .5 + face * 1.6)[:, None]
    vv, F3, uv = Z.xatlas_(size[corner], tris, PX); q = corner[vv]; n = PX * OVER; who, ba = Z.paint(uv[F3].astype('f8'), n); y, x = np.nonzero(who >= 0); t = who[y, x]; b = np.c_[1 - ba[y, x].sum(1), ba[y, x]].astype('f8'); p2 = np.einsum('nk,nkc->nc', b, P[q][F3[t]]); n2 = np.einsum('nk,nkc->nc', b, N[q][F3[t]])
    pic = [np.asarray(Image.open(HERE + f'st-{name}{e}.webp').convert('RGB')).astype('f4') / 255 for e in ('', '-m')]; im = np.zeros((n, n, 6), 'f4')
    for i, part in enumerate(parts):
        if part is None: continue
        w = of[t] == i; fine = Z.Fine(P, N, part[2]); T, W, _ = fine.near(p2[w], n2[w], 14); at_ = np.einsum('nk,nkc->nc', W, UV[part[2][T]]); im[y[w], x[w]] = np.c_[Z.look(pic[0], at_), Z.look(pic[1], at_)]
    e = distance_transform_edt(who < 0, return_distances=False, return_indices=True); im = im[e[0], e[1]][::-1].reshape(PX, OVER, PX, OVER, 6).mean((1, 3)); im = np.round(np.clip(im, 0, 1) * 255).astype('u1')
    Image.fromarray(im[..., :3]).save(OUT_ + f'st-{name}-512.webp', quality=88, method=6); Image.fromarray(im[..., 3:]).save(OUT_ + f'st-{name}-m-512.webp', quality=60, method=6)
    # one list of corners: these, then what the coarse levels use of the old ones
    lists = [old(k).astype(int) for k in ('index1', 'index2')]; keep = np.unique(np.concatenate(lists)); F = File(); mine = dict(p=get('p').reshape(-1, 3)[q], n=np.round(soft[q] * 127), bones=B[q], shares=S[q], uv=i16(uv, 1 / 32767), t=np.round(Z.tangents(P[q], soft[q], uv, F3) * 127), colour=np.full((len(q), 3), 255), mask=np.zeros((len(q), 3)))
    for key, a in mine.items(): was = old(key).reshape(len(old('p')) // 3, -1); F.put(key, np.concatenate([a.astype(was.dtype), was[keep]]))
    kind = lambda i: F3[of == i].reshape(-1).astype('<u2'); index = np.concatenate([kind(0), kind(1)]); F.put('index', index)
    if len(foot): F.put('foot', kind(2))
    for key, a in zip(('index1', 'index2'), lists): F.put(key, (np.searchsorted(keep, a) + len(q)).astype('<u2'))
    for key in ('bone.p', 'bone.q'): F.put(key, old(key))
    more = {a: b for a, b in f.items() if a not in ('at', 'corners', 'triangles', 'levels', 'shoe')}
    if shoes: more['shoe'] = [len(kind(1)), 0, 0]
    F.head.update(more, corners=len(q) + len(keep), triangles=len(index) // 3, levels=[[[0, 0, len(index)]], *f['levels'][1:]]); print('  triangles', len(index) // 3, 'corners', len(q), 'bytes', F.save(OUT_ + f'st-{name}-far.bin'), *[os.path.getsize(OUT_ + f'st-{name}{e}.webp') for e in ('-512', '-m-512')])
a = sys.argv[1:]; FACE = 6.; OUT_ = HERE
if '--out' in a: i = a.index('--out'); OUT_ = a[i + 1] + '/'; del a[i:i + 2]
if '--face' in a: i = a.index('--face'); FACE = float(a[i + 1]); del a[i:i + 2]
for n in a or FACES: phone(n)
