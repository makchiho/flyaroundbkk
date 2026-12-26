"""Single trees of the larger towns with their height: tops of the canopy height map by Meta and WRI (about 1 m)."""

from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np
from scipy.spatial import cKDTree

import map_space as space
from map_base import CELL, TILE

FINE = 250  # metres: the grid on which houses are counted
RES = 2
TOWN = 200, 450  # houses in 1.5 square kilometres: from the first number on single trees begin to stand, from the second on all of them
MOST = 3400  # trees in a cell


def trees(box, D, L):
    """Trees on what the land's cover calls town; everywhere else the engine plants by itself. They thin out with the houses, without an edge."""
    n = round((box[2] - box[0]) / FINE)
    count = np.histogram2d(D["y"], D["x"], n, [[box[1], box[3]], [box[0], box[2]]])[0].astype("f4")
    # how close the houses stand, seen over some 500 m; at the edge of the block from this side only
    blur = lambda v: cv2.GaussianBlur(v, (0, 0), 500 / FINE, borderType=cv2.BORDER_CONSTANT)
    close = blur(count) / blur(np.ones_like(count)) * (CELL / FINE) ** 2
    share = np.clip((close - TOWN[0]) / (TOWN[1] - TOWN[0]), 0, 1)
    share = share * share * (3 - 2 * share)
    at = lambda x, y: cv2.remap(share, *(((v - o) / FINE - 0.5).astype("f4")[:, None] for v, o in ((x, box[0]), (y, box[1]))), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[:, 0]
    k = round(TILE / FINE)
    todo = [(box[0] + i * FINE, box[1] + j * FINE) for j in range(0, n, k) for i in range(0, n, k) if share[j : j + k, i : i + k].mean() > 0.05]
    L = [r for r in L if not r[2] & 32]
    edge = np.array([[*r[3].min(0), *r[3].max(0)] for r in L]) if L else np.zeros((0, 4))
    near = lambda b: [L[i] for i in np.nonzero((edge[:, 0] < b[2]) & (edge[:, 2] > b[0]) & (edge[:, 1] < b[3]) & (edge[:, 3] > b[1]))[0]]
    # only tiles with a square kilometre of town or more; most of the time goes into waiting for the pictures: several at once
    with ThreadPoolExecutor(6) as ex:
        out = [t for t in ex.map(lambda b: tile(b, D, near(b), at), [(x, y, x + TILE, y + TILE) for x, y in todo]) if t is not None]
    return np.concatenate(out) if out else np.zeros((0, 3))


def tile(box, D, L, share):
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
        cv2.polylines(taken, [px(r[3])], False, 1, max(1, round(r[1] / RES)))
    tall = np.where(taken > 0, 0, tall).astype("f4")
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
    T = T[(T[:, 0] > w) & (T[:, 0] < e) & (T[:, 1] > s) & (T[:, 1] < n)]
    # in pieces: cv2 looks up no more than 32767 points at a time
    T = np.concatenate([q[rng.random(len(q)) < share(q[:, 0], q[:, 1])] for q in np.array_split(T, len(T) // 30000 + 1)]) if len(T) else T
    T = T[space.in_town(T[:, 0], T[:, 1])] if len(T) else T
    if not len(T):
        return None
    k = np.floor((T[:, 0] - w) / CELL).astype(int) * 10 + np.floor((T[:, 1] - s) / CELL).astype(int)
    return T[rng.random(len(T)) < MOST / np.bincount(k)[k]]
