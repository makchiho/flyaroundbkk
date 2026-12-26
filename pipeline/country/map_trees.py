"""Single trees of the larger towns with their height: tops of the canopy height map by Meta and WRI (about 1 m)."""

import cv2
import numpy as np
from scipy.spatial import cKDTree

import map_space as space
from map_base import CELL, TILE

RES = 2
TOWN = 420  # buildings in a cell of 1250 m from which on its trees are counted one by one
MOST = 2600  # trees in a cell


def trees(box, D, L):
    out = []
    n = round((box[2] - box[0]) / CELL)
    c, r = ((D["x"] - box[0]) / CELL).astype(int), ((D["y"] - box[1]) / CELL).astype(int)
    many = np.bincount(np.clip(r, 0, n - 1) * n + np.clip(c, 0, n - 1), minlength=n * n).reshape(n, n) >= TOWN
    for j in range(0, n, 4):
        for i in range(0, n, 4):
            part = many[j : j + 4, i : i + 4]
            if part.sum() < 2:
                continue
            w, s = box[0] + i * CELL, box[1] + j * CELL
            t = tile((w, s, w + TILE, s + TILE), D, L)
            if t is not None:
                k = ((t[:, 1] - s) / CELL).astype(int).clip(0, 3), ((t[:, 0] - w) / CELL).astype(int).clip(0, 3)
                out.append(t[part[k]])
    return np.concatenate(out) if out else np.zeros((0, 3))


def tile(box, D, L):
    tall = space.canopy(box, RES)
    if tall is None:
        return None
    w, s, e, n = box
    rng = np.random.default_rng(int(w * 7 + s * 13) % 2**32)
    shape = tall.shape
    taken = np.zeros(shape, "u1")
    px = lambda p: np.round((p - [w, n]) * [1 / RES, -1 / RES]).astype("i4").reshape(-1, 1, 2)
    m = (D["x"] > w - 60) & (D["x"] < e + 60) & (D["y"] > s - 60) & (D["y"] < n + 60)
    cos, sin, l, b = np.cos(D["a"][m]), np.sin(D["a"][m]), D["l"][m] / 2, D["w"][m] / 2
    corners = [np.column_stack([D["x"][m] + u * l * cos - v * b * sin, D["y"][m] + u * l * sin + v * b * cos]) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for q in np.round((np.stack(corners, 1) - [w, n]) * [1 / RES, -1 / RES]).astype("i4")[:, :, None]:
        cv2.fillConvexPoly(taken, q, 1)
    for r in L:
        p = r[3]
        if p[:, 0].max() > w and p[:, 0].min() < e and p[:, 1].max() > s and p[:, 1].min() < n and not r[2] & 32:
            cv2.polylines(taken, [px(p)], False, 1, max(1, round(r[1] / RES)))
    # what lies further than some 70 m from any building or street is forest or plantation, which the engine plants by itself
    away = cv2.distanceTransform(1 - taken, cv2.DIST_L2, 3) * RES
    tall = np.where((taken > 0) | (away > 45 + 45 * cv2.resize(rng.random((shape[0] // 8 + 1, shape[1] // 8 + 1), dtype="f4"), shape[::-1])), 0, tall).astype("f4")
    v = cv2.GaussianBlur(tall, (5, 5), 0.6) + rng.random(shape, dtype="f4") * 0.05
    top = (v == cv2.dilate(v, np.ones((3, 3)))) & (v > 3.2) & (v < 7.5) | (v == cv2.dilate(v, np.ones((5, 5)))) & (v >= 7.5)
    r, c = np.nonzero(top)
    T = np.column_stack([w + (c + rng.random(len(c))) * RES, n - (r + rng.random(len(r))) * RES, v[r, c] * 1.15 + 0.8])
    # between them the rest of the canopy, on a loose grid
    gx, gy = np.meshgrid(np.arange(w + 3, e - 3, 5.2), np.arange(s + 3, n - 3, 5.2))
    x, y = (gx + rng.uniform(-2.1, 2.1, gx.shape)).ravel(), (gy + rng.uniform(-2.1, 2.1, gy.shape)).ravel()
    h = space.sample(cv2.GaussianBlur(tall, (7, 7), 1), box, RES, x, y)
    ok = (h > 3) & (space.sample(taken, box, RES, x, y) == 0)
    x, y, h = x[ok], y[ok], h[ok]
    if len(T) and len(x):
        d, _ = cKDTree(T[:, :2]).query(np.column_stack([x, y]))
        ok = d > np.clip(h * 0.45, 3.6, 7)
        x, y, h = x[ok], y[ok], h[ok]
    T = np.concatenate([T, np.column_stack([x, y, h * rng.uniform(1, 1.35, len(x)) + 0.8])])
    k = np.floor((T[:, 0] - w) / CELL).astype(int) * 10 + np.floor((T[:, 1] - s) / CELL).astype(int)
    ok = (T[:, 0] > w) & (T[:, 0] < e) & (T[:, 1] > s) & (T[:, 1] < n)
    T, k = T[ok], k[ok]
    if not len(T):
        return None
    return T[rng.random(len(T)) < MOST / np.bincount(k)[k]]
