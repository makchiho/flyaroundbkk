"""One small satellite picture of the whole country, before the tiles: from it comes the haze of every place, so that it can be taken off
evenly, without steps from tile to tile."""

import cv2
import numpy as np

from land_sources import COVER, S2, Grid, Raster, _cover

STEP = 156.25  # metres
BOX = (-385500, -950000, 602500, 802000)  # west, south, east, north; whole kilometres beyond the outermost tiles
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


def run(path, say):
    if path.exists():
        z = np.load(path)
        rgbn, cover = z["rgbn"], z["cover"]
    else:
        rgbn, cover = picture()
    say("small picture of the country:", rgbn.shape)
    h = haze(rgbn, cover)
    np.savez(path, rgbn=rgbn, cover=cover, haze=h.astype("f4"))
    say("haze, red green blue:", np.percentile(h[h[..., 2] > 1], [5, 50, 95], axis=0).round().tolist())


if __name__ == "__main__":
    import sys
    import time
    from pathlib import Path

    t0 = time.time()
    run(Path(sys.argv[1]), lambda *a: print(f"[{time.time() - t0:5.0f} s]", *a, flush=True))
