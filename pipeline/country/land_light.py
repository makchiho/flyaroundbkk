"""One small satellite picture of the whole country, before the tiles: from it comes the haze of every place, so that it can be taken off
evenly, without steps from tile to tile."""

import cv2
import numpy as np

from land_sources import COVER, S2, Grid, Raster, _cover

STEP = 156.25  # metres
# west, south, east, north: all of the wide squares, and whole steps of the haze's grid (2.5 km) apart
BOX = (-425500, -990000, 622000, 852500)
# Reflectance (x 10000) of dark woods in blue. What is measured above it is mostly haze, which lights up green and red as well, though less.
# Dry fields are lighter by nature, so not all of it goes.
DARK = 240
SHARE = np.array([0.36, 0.6, 0.8], "f4")


def picture():
    """Reflectance and cover of the whole country at 156 m."""
    cols, rows = round((BOX[2] - BOX[0]) / STEP), round((BOX[3] - BOX[1]) / STEP)
    small = Raster(_cover("rgbnir"), 1, 12000, overview=16)
    ground = Raster(_cover("map"), 3, 36000, 1, overview=16)
    rgbn, cover = np.zeros((rows, cols, 4), "u2"), np.zeros((rows, cols), "u1")
    for r in range(0, rows, 1024):
        for c in range(0, cols, 1024):
            g = Grid(BOX[0] + (c + 0.5) * STEP, BOX[1] + (r + 0.5) * STEP, STEP, min(1024, rows - r), min(1024, cols - c))
            a, k = small.on(g, cv2.INTER_LINEAR, 8), ground.on(g, cv2.INTER_NEAREST, 4)
            if a is not None:
                rgbn[r : r + g.rows, c : c + g.cols] = a
            if k is not None:
                cover[r : r + g.rows, c : c + g.cols] = k
    return rgbn, cover


def haze(rgbn, cover):
    """What haze adds to red, green and blue, on a grid of 2.5 km: the darkest tenth of the woods within some 8 km, less what woods are."""
    k = 16
    rows, cols = (n // k for n in cover.shape)
    wood = np.isin(cover, (10, 95)) & (rgbn[..., 0] > 0)
    low, sure = np.zeros((rows, cols, 3), "f4"), np.zeros((rows, cols), "f4")
    # land without woods: fields are lighter than woods by about this much
    field = np.isin(cover, (20, 30, 40, 50)) & (rgbn[..., 0] > 0)
    for i in range(rows):
        for j in range(cols):
            s = (slice(max(0, (i - 1) * k), (i + 2) * k), slice(max(0, (j - 1) * k), (j + 2) * k))
            m, f = wood[s], field[s]
            n, q = int(m.sum()), int(f.sum())
            if n > 60:
                low[i, j] = np.percentile(rgbn[s][m][:, :3], 12, axis=0)
                sure[i, j] = min(1, n / 400)
            elif q > 100:
                low[i, j] = np.percentile(rgbn[s][f][:, :3], 4, axis=0) - [230, 190, 110]
                sure[i, j] = 0.15
    v, w = low[..., 2] * sure, sure
    near = cv2.GaussianBlur(v, (0, 0), 2.2) / np.maximum(cv2.GaussianBlur(w, (0, 0), 2.2), 1e-6)
    far = cv2.GaussianBlur(v, (0, 0), 20) / np.maximum(cv2.GaussianBlur(w, (0, 0), 20), 1e-6)
    t = np.clip(cv2.GaussianBlur(w, (0, 0), 2.2) / 0.05, 0, 1)
    blue = np.clip(near * t + far * (1 - t) - DARK, 0, 280)
    return blue[..., None] * SHARE


def woods(rgbn, cover, veil):
    """The usual colour of woods round every place (some 8 km), haze taken off: red, green, blue, near infrared, on the same 2.5 km grid."""
    k = 16
    rows, cols = (n // k for n in cover.shape)
    m = (np.isin(cover, (10, 95)) & (rgbn[..., 0] > 0))[: rows * k, : cols * k].astype("f4")
    n = cv2.resize(m, (cols, rows), interpolation=cv2.INTER_AREA)
    out = np.zeros((rows, cols, 4), "f4")
    for b in range(4):
        v = cv2.resize(rgbn[: rows * k, : cols * k, b].astype("f4") * m, (cols, rows), interpolation=cv2.INTER_AREA)
        near, far = ((cv2.GaussianBlur(v, (0, 0), s) + 1e-7 * v.sum() / n.sum()) / (cv2.GaussianBlur(n, (0, 0), s) + 1e-7) for s in (3, 25))
        t = np.clip(cv2.GaussianBlur(n, (0, 0), 3) / 0.04, 0, 1)
        out[..., b] = near * t + far * (1 - t) - (veil[..., b] if b < 3 else 0)
    return out


def glare(red, blue, nir):
    """Water swallows near infrared: what comes back all the same is cloud, haze or glitter, and lies on the other colours too. Muddy water
    gives some back itself; it is redder than blue."""
    return 0.8 * np.clip(nir - 160, 0, 1100) * np.clip((blue / np.maximum(red, 1) - 0.8) / 0.25, 0, 1)


def waters(rgbn, cover, veil):
    """The colour of open water on a grid of 625 m, haze taken off. Where the satellites took no pictures of the sea, and far out, where only
    leftovers of clouds would show, it is the usual colour of deep water; the shallows keep theirs."""
    k = 4
    rows, cols = (n // k for n in cover.shape)
    small = lambda a: cv2.resize(a[: rows * k, : cols * k].astype("f4"), (cols, rows), interpolation=cv2.INTER_AREA)
    blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
    wet = np.isin(cover, (0, 80)).astype("u1")
    shore = cv2.distanceTransform(wet, cv2.DIST_L2, 5) * STEP
    nir = rgbn[..., 3]
    seen = (cv2.erode(wet, np.ones((3, 3), "u1")) & (rgbn[..., 0] > 0) & (nir < 1500)).astype("f4")
    best = (seen > 0) & (shore > 9000) & (nir < 160)
    deep = np.array([np.median(rgbn[..., b][best][::7]) for b in range(3)], "f4") + np.array([40, 60, 60], "f4")
    seen /= 1 + (np.clip(nir.astype("f4") - 160, 0, None) / 300) ** 2
    n = small(seen)
    off = cv2.resize(veil, (cols, rows), interpolation=cv2.INTER_LINEAR)
    shore = small(shore)
    far = np.clip((shore - 2000) / 9000, 0, 1)
    far = blur(far * far * (3 - 2 * far), 2)
    gap = np.clip(blur(small((rgbn[..., 0] == 0) & (wet > 0)), 6) / 0.25, 0, 1)
    out = np.zeros((rows, cols, 3), "f4")
    lies = glare(rgbn[..., 0].astype("f4"), rgbn[..., 2].astype("f4"), nir.astype("f4"))
    for b in range(3):
        v = small((rgbn[..., b] - lies) * seen) - off[..., b] * n
        near, mid, wide = (blur(v, s) / np.maximum(blur(n, s), 1e-4) for s in (1.2, 6, 16))
        t = np.clip(blur(n, 1.2) / 0.25, 0, 1) * (1 - gap)
        c = near * t + mid * (1 - t)
        sure = np.clip(blur(n, 6) / 0.12, 0, 1) * (1 - gap)
        # where nothing was seen, the sea has the colour it has some way off, if that is known
        some = np.clip(blur(n, 16) / 0.02, 0, 1)
        c = np.maximum(c * sure + (deep[b] + (wide - deep[b]) * some) * (1 - sure), 0.55 * deep[b])
        out[..., b] = c + (deep[b] - c) * far
    # how far it is to the edge of the pictures, in steps of 25 m
    edge = cv2.distanceTransform(((rgbn[..., 0] > 0) | (wet == 0)).astype("u1"), cv2.DIST_L2, 5) * STEP
    return out, deep, np.clip(small(edge) / 25, 0, 255).astype("u1")


def run(path, say):
    if path.exists():
        z = np.load(path)
        rgbn, cover = z["rgbn"], z["cover"]
    else:
        rgbn, cover = picture()
    say("small picture of the country:", rgbn.shape)
    h = haze(rgbn, cover)
    sea, deep, edge = waters(rgbn, cover, h)
    np.savez(path, rgbn=rgbn, cover=cover, haze=h.astype("f4"), woods=woods(rgbn, cover, h), waters=sea.round().astype("u2"), edge=edge)
    say("deep water:", deep.round().tolist())
    say("haze, red green blue:", np.percentile(h[h[..., 2] > 1], [5, 50, 95], axis=0).round().tolist())


if __name__ == "__main__":
    import sys
    import time
    from pathlib import Path

    t0 = time.time()
    run(Path(sys.argv[1]), lambda *a: print(f"[{time.time() - t0:5.0f} s]", *a, flush=True))
