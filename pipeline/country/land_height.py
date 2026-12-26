"""Bare earth from the Copernicus surface model: towns, trees and the noise of the radar taken off, ridges and cliffs left as they are.

The model shows roofs and treetops. Three things bring the ground out: the height of the woods (GLAD) is taken off where trees stand; what
rises above its open surroundings counts for little; and every place is smoothed as widely as its own shape allows, from 25 m on a cliff to
600 m on a plain. Every filter works on a grid that lies the same for the whole country, so neighbouring tiles meet exactly."""

import cv2
import numpy as np

STEP = 20000 / 1024  # metres between the points this works on
CELL = 32  # the grid begins at a multiple of so many points, so that the halved grids lie the same everywhere
SCALES = (2, 4, 8, 16, 32)  # points: 39 m, 78 m, 156 m, 312 m, 625 m


def blur(a, s):
    """Gaussian blur; wide ones on a smaller copy, brought back to full size in steps that leave no trace of the coarse grid."""
    k = 1
    while s / (k * 2) >= 2.6 and k < CELL:
        k *= 2
    if k == 1:
        return cv2.GaussianBlur(a, (0, 0), s, borderType=cv2.BORDER_REPLICATE)
    rows, cols = a.shape
    small = cv2.resize(a, (cols // k, rows // k), interpolation=cv2.INTER_AREA)
    small = cv2.GaussianBlur(small, (0, 0), (s * s / (k * k) - 1.1) ** 0.5, borderType=cv2.BORDER_REPLICATE)
    while k > 1:
        k //= 2
        small = cv2.resize(small, (cols // k, rows // k), interpolation=cv2.INTER_LINEAR)
        small = cv2.GaussianBlur(small, (0, 0), 1.3, borderType=cv2.BORDER_REPLICATE)
    return small


def mean(d, w, s, prior=None, pull=1e-3):
    """Weighted mean around every point; where nothing has weight, the prior."""
    b = blur(w, s)
    if prior is None:
        return blur(d * w, s) / np.maximum(b, 1e-9), b
    return prior + blur((d - prior) * w, s) / (b + pull), b


def step(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bare(dsm, trees, built, canopy, land):
    """dsm: metres; trees, built: shares 0..1 of each point's surroundings; canopy: metres; land: 1 on land, 0 on water."""
    canopy = np.where(canopy < 3, 0, canopy)
    # how tall the woods are seen by the radar, which reaches a third of the way into the crowns
    wood = np.clip(blur((canopy * (trees > 0.35)).astype("f4"), 1.1), 0, 40)
    d = dsm - 0.62 * wood
    # but no deeper than the open ground close by: the two sources do not always agree on where the trees stand, least of all at the foot of cliffs
    clear = (blur(trees + built, 1.1) < 0.25) & (wood < 1.5) & (land > 0)
    lowest = np.where(clear, blur(dsm.astype("f4"), 0.9), 9999).astype("f4")
    lowest = blur(cv2.erode(lowest, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))).clip(None, 9999), 1.5)
    d = np.maximum(d, np.minimum(dsm, lowest))
    # slope of the wide shape: on hillsides the rule "what stands out is a tree" does not hold
    rough, _ = mean(d, np.maximum(land, 1e-3), 6)
    gy, gx = np.gradient(rough, STEP)
    steep = step(np.hypot(gx, gy), 0.03, 0.14)
    del gx, gy
    near_trees, near_built = blur(trees, 1.2), blur(built, 1.6)
    w = land * (0.02 + (1 - near_trees) ** 2 * (1 - np.clip(near_built * 1.2, 0, 1)) ** 2)
    w = np.maximum(w, land * steep * 0.35).astype("f4")
    # whatever rises above the smooth lie of the land in the plain is a roof, a row of trees, a dyke
    prior, _ = mean(d, np.maximum(w, 1e-6), 48)
    prior, _ = mean(d, w, 24, prior)
    for scale, over in ((14, 1.6), (9, 0.9), (6, 0.6), (6, 0.5)):
        g, _ = mean(d, w, scale, prior)
        r = d - g
        high, low = step(r, over * 0.4, over * 1.8), step(-r, 1.2, 3.5)
        flat = 1 - steep
        w2 = w * (1 - flat * 0.97 * high) * (1 - flat * 0.8 * low)
        # in woods and towns the lowest places are the ground
        w2 = np.maximum(w2, land * flat * 0.25 * step(-r, 0.3, 1.2) * (1 - low) * np.maximum(near_trees, near_built))
        w = w2.astype("f4")
    # from the finest up: go to the wider mean wherever it says the same within the noise
    chain = [g]
    prior, _ = mean(d, np.maximum(w, 1e-6), 48)
    wide = []
    for s in reversed(SCALES):
        prior, b = mean(d, w, s, prior, 0.01)
        wide.append((s, prior, b))
    wide.reverse()
    fine, b = mean(d, w, 1.15, wide[0][1], 0.05)
    G = fine
    noise = (0.55 + 3.4 * np.maximum(near_trees, near_built) + 0.05 * wood) * (1 - 0.72 * steep)
    for s, g, b in wide:
        off = blur(np.abs(g - G), max(1.5, s * 0.6)) + 0.6 * np.abs(blur(g - G, max(1.5, s * 0.6)))
        a = 1 - step(off / noise, 0.5, 2.2)
        a = blur(a.astype("f4"), max(1, s * 0.7))
        G = G + (g - G) * np.clip(a, 0, 1)
        noise = np.maximum(noise * 0.75, 0.3 * (1 - 0.5 * steep))
    # round hills the lowest open ground close by holds at the end too, or a ditch would run along their foot
    foot = step(blur(cv2.dilate(steep.astype("f4"), np.ones((13, 13), "u1")), 5), 0.25, 0.9)
    G = G + np.maximum(blur(np.minimum(np.minimum(dsm, lowest), G + 6).astype("f4"), 2.5) - 0.2 - G, 0) * foot
    # no dry land lies below the sea here: what does was a wood taken for taller than it is
    return np.where(land > 0, np.maximum(G, 0.5 + 0.5 * step(G, -1, 3)), G)


def islets(G, dist, kind):
    """Rocks in the sea are smaller than what the height model tells apart: it shows them as plateaus that stand over the water beside them too.
    They get a rounded top that keeps its height, and a low wall at the water."""
    n, label, stats, _ = cv2.connectedComponentsWithStats((dist < 0).astype("u1"), connectivity=8)
    ha = stats[:, cv2.CC_STAT_AREA] * STEP**2 / 1e4
    out = G.copy()
    for i in range(1, n):
        x, y, w, h = stats[i, :4]
        if ha[i] > 25 or x == 0 or y == 0 or x + w == G.shape[1] or y + h == G.shape[0]:
            continue
        s = (slice(max(0, y - 6), y + h + 6), slice(max(0, x - 6), x + w + 6))
        me = label[s] == i
        if not (kind[s][~me & (dist[s] < 60)] == 1).any():
            continue
        top = G[s][me].max()
        if top < 6:
            continue
        t = np.maximum(-dist[s], 0) * me
        t = cv2.GaussianBlur(t.astype("f4"), (0, 0), 0.8)
        reach = np.clip(t.max(), 10, 70)
        up = 1 - np.minimum(t / reach, 1)
        new = G[s] * (0.26 + 0.74 * np.sqrt(1 - up * up))
        new *= top / max(new[me].max(), 1)
        mine = me | ((label[s] == 0) & (cv2.dilate(me.astype("u1"), np.ones((9, 9), "u1")) > 0))  # the water beside it has the height of the bank
        k = 1 - step(ha[i], 8, 25)
        out[s] = np.where(mine, G[s] + (new - G[s]) * k, out[s])
    return out


def shore(G, dist, level, kind):
    """Fits the ground to the water: everything on land stands above it; low sea coasts come down to a beach.

    dist: metres to the shore, positive on water; level: surface of the nearest water; kind: 1 = sea."""
    inland = np.maximum(-dist, 0)
    near = np.isfinite(level)
    L = np.where(near, level, 0)
    beach = 0.12 + 0.055 * inland
    low = 1 - step(G - L, 4, 10)
    capped = G + (np.minimum(G, L + beach) - G) * low
    G = np.where(near & (kind == 1) & (inland < 160), capped, G)
    # banks: at least a hand above the water, more the further inland
    floor = L + np.where(kind == 1, 0.1, 0.35) + np.minimum(inland, 60) * 0.004
    k = 1 - step(inland, 25, 85)
    return np.where(near, np.maximum(G, G + (np.maximum(G, floor) - G) * k), G)
