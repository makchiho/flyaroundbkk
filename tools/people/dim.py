"""How much of the surroundings each corner sees, and depth pictures, both by drawing triangles into small depth maps"""
import numpy as np, numba as nb
@nb.njit(cache=True)
def _draw(T, D, x0, y0, g):
    h, w = D.shape
    for k in range(len(T)):
        ax, ay, az = (T[k, 0, 0] - x0) / g, (T[k, 0, 1] - y0) / g, T[k, 0, 2]
        bx, by, bz = (T[k, 1, 0] - x0) / g, (T[k, 1, 1] - y0) / g, T[k, 1, 2]
        cx, cy, cz = (T[k, 2, 0] - x0) / g, (T[k, 2, 1] - y0) / g, T[k, 2, 2]
        a = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(a) < 1e-9: continue
        for j in range(max(0, int(np.ceil(min(ay, by, cy)))), min(h - 1, int(max(ay, by, cy))) + 1):
            for i in range(max(0, int(np.ceil(min(ax, bx, cx)))), min(w - 1, int(max(ax, bx, cx))) + 1):
                u = ((bx - i) * (cy - j) - (cx - i) * (by - j)) / a; v = ((cx - i) * (ay - j) - (ax - i) * (cy - j)) / a; t = 1 - u - v
                if u < -1e-6 or v < -1e-6 or t < -1e-6: continue
                z = u * az + v * bz + t * cz
                if z > D[j, i]: D[j, i] = z
def depth(T, x0, y0, g, n):
    D = np.full((n, n), -9.); _draw(np.ascontiguousarray(T), D, x0, y0, g); return D
def open_(P, N, T, soft=.03, rays=160, g=.0009):
    """share of the sky over each corner that is free, weighted by the cosine; what is further off counts less"""
    i = np.arange(rays) + .5; z = 1 - 2 * i / rays; a = i * 2.399963; L = np.stack([np.sqrt(1 - z * z) * np.cos(a), z, np.sqrt(1 - z * z) * np.sin(a)], 1)
    s = np.zeros(len(P)); w = np.zeros(len(P)); c = T.reshape(-1, 3).mean(0)
    for l in L:
        u = np.cross(l, [0, 1, 0] if abs(l[1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(l, u); M = np.stack([u, v, l])
        t = (T - c) @ M.T; n = int(.5 / g); D = np.full((n, n), -9.); _draw(np.ascontiguousarray(t), D, -.25, -.25, g)
        k = np.maximum(N @ l, 0); p = (P + N * .0012 - c) @ M.T; j = np.clip(((p[:, :2] + .25) / g + .5).astype(int), 0, n - 1)
        d = D[j[:, 1], j[:, 0]] - p[:, 2]; hid = np.where(d > .0009, 1 / (1 + (np.maximum(d, 0) / (soft * 3)) ** 2), 0)
        s += k * (1 - hid); w += k
    return s / np.maximum(w, 1e-9)
