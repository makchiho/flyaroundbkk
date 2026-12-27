"""The land from further away: squares of 80 km (heights every 156 m, picture and cover at 39 m) and one file of the whole country.

Both are drawn from the finished tiles; what lies beyond them, the hills of the neighbours on the horizon, comes straight from the coarse
copies the sources carry."""

import os

import cv2
import numpy as np
from PIL import Image

import land_cover as cover
import land_light
from land_files import metres, pack8, pack16, read, unpack8, unpack16, upward, write
from land_sources import DEM, SOUTH, TILE, WATERMASK, WEST, Grid, Raster, _dem

SIDE = 4 * TILE
STEP = land_light.STEP  # 156 m, one point of the coarse heights
FAR = (WEST - 18 * TILE, SOUTH - 46 * TILE, 988, 1752)  # west, south edge, kilometres across and up


def coarse(path, say):
    """Heights and water of the whole region at 156 m, points on the corners of the small picture's pixels."""
    if path.exists():
        z = np.load(path)
        return z["h"], z["wet"]
    w, s, e, n = land_light.BOX
    rows, cols = round((n - s) / STEP) + 1, round((e - w) / STEP) + 1
    dem = Raster(_dem("DEM"), 1, 3600, 1, shift=DEM.shift, overview=4)
    mask = Raster(_dem("WBM"), 1, 3600, 1, shift=DEM.shift, empty=1, overview=4)
    h, wet = np.zeros((rows, cols), "i2"), np.ones((rows, cols), "u1")
    for r in range(0, rows, 1024):
        for c in range(0, cols, 1024):
            g = Grid(w + c * STEP, s + r * STEP, STEP, min(1024, rows - r), min(1024, cols - c))
            if min(g.shape) < 2:
                continue
            a, b = dem.on(g, cv2.INTER_LINEAR, 6), mask.on(g, cv2.INTER_NEAREST, 6)
            if a is not None:
                h[r : r + g.rows, c : c + g.cols] = np.clip(a * 5, -500, 32000)
                wet[r : r + g.rows, c : c + g.cols] = 1 if b is None else b
    np.savez(path, h=h, wet=wet)
    say("coarse heights of the region", h.shape)
    return h, wet


def window(a, west, south, step, rows, cols, origin, unit, how):
    """A piece of a coarse layer brought to a finer grid (row 0 in the south). origin: place of its first point."""
    y = ((south + np.arange(rows) * step) - origin[1]) / unit
    x = ((west + np.arange(cols) * step) - origin[0]) / unit
    r0, c0 = max(0, int(y[0]) - 3), max(0, int(x[0]) - 3)
    part = a[r0 : max(r0 + 1, int(y[-1]) + 4), c0 : max(c0 + 1, int(x[-1]) + 4)]
    if part.dtype not in (np.uint8, np.uint16, np.float32):
        part = part.astype("f4")
    X, Y = np.meshgrid((x - c0).astype("f4"), (y - r0).astype("f4"))
    return cv2.remap(part, X, Y, how, borderMode=cv2.BORDER_REPLICATE)


def ground(T):
    """Heights of a finished tile every 39 m, the beds cut in."""
    h, level = (unpack16(T[k], 513) * 0.05 - 100 for k in ("h", "w"))
    kind = unpack8(T["t"], 513)
    k = unfolded(T["k"])
    # share of water round each point
    wet = cv2.copyMakeBorder((k == cover.WATER).astype("f4"), 2, 2, 2, 2, cv2.BORDER_REPLICATE)
    wet = cv2.blur(wet, (4, 4), anchor=(2, 2))[2:-1:4, 2:-1:4][:513, :513]
    bed = np.clip((wet - 0.3) / 0.6, 0, 1)
    sea = kind == 1
    return h + (np.where(kind > 0, level, np.where(wet > 0.9, 0, h)) - np.where(sea | (wet > 0.99), 4, 3) - h) * bed, level, kind, k


def unfolded(k):
    k = k.reshape(2048, 2048)
    out = np.empty_like(k)
    row = np.zeros(2048, "u1")
    for r in range(2048):
        row = np.where(k[r] > 0, k[r] - 1, row)
        out[r] = row
    return out


def common(k, by):
    """The most frequent kind of every by x by points."""
    rows, cols = k.shape[0] // by, k.shape[1] // by
    best, out = np.zeros((rows, cols), "u1"), np.zeros((rows, cols), "u1")
    for q in np.flatnonzero(np.bincount(k.ravel(), minlength=cover.KINDS)):
        a = cv2.resize((k == q).view("u1") * (230 if q in (cover.WATER, cover.SAND, cover.ROCK) else 200), (cols, rows), interpolation=cv2.INTER_AREA)
        m = a > best
        best[m], out[m] = a[m], q
    return out


class Region:
    def __init__(self, S, work, painted, say):
        z = np.load(work / "light.npz")
        self.S, self.rgbn, self.cover, self.painted = S, z["rgbn"], z["cover"], painted
        self.h, self.wet = coarse(work / "coarse.npz", say)
        look = np.zeros(256, "u1")
        for a, b in cover.FROM_WORLDCOVER.items():
            look[a] = b
        self.kind = np.where(self.cover == 0, cover.WATER, look[self.cover])

    def bare(self):
        """Bare earth of the coarse heights, roughly: woods taken off by their share."""
        tree = np.isin(self.cover, (10, 95)).astype("f4")
        tree = np.pad(tree, ((0, 1), (0, 1)), mode="edge")
        h = self.h.astype("f4") / 5 - 9 * cv2.blur(tree, (3, 3))
        return np.where(self.wet > 0, self.h / 5 - 4, np.maximum(h, 0.6)).astype("f4")


def square(R, base, out, a, b, tiles):
    """One square of 80 km. base: Region.bare()."""
    west, south = WEST + SIDE * a, SOUTH + SIDE * b
    n = 4 * 512 + 1
    corner = (land_light.BOX[0], land_light.BOX[1])
    middle = (corner[0] + STEP / 2, corner[1] + STEP / 2)
    F = SIDE / 2048
    M = window(base, west, south, SIDE / (n - 1), n, n, corner, STEP, cv2.INTER_LINEAR)
    level, kind = np.zeros((n, n), "f4"), np.zeros((n, n), "u1")
    wet = window(R.wet, west, south, SIDE / (n - 1), n, n, corner, STEP, cv2.INTER_NEAREST)
    # the model's mask: 1 sea, 2 lake, 3 river
    kind[wet > 0] = np.array([0, 1, 3, 2], "u1")[np.minimum(wet[wet > 0], 3)]
    level[wet > 0] = np.maximum(M[wet > 0] + 4, 0)
    K = window(R.kind, west + F / 2, south + F / 2, F, 2048, 2048, middle, STEP, cv2.INTER_NEAREST)
    g = Grid(west + F / 2, south + F / 2, F, 2048, 2048)
    lake = (K == cover.WATER).astype("u1")
    off = np.pad(lake, 1, mode="edge")
    off = cv2.distanceTransform(off, cv2.DIST_L2, 5)[1:-1, 1:-1] * F if lake.any() else np.full(g.shape, -100, "f4")
    P = R.painted(R.S, window(R.rgbn, g.west, g.south, F, 2048, 2048, middle, STEP, cv2.INTER_LINEAR), g, off, 0, np.isin(K, (cover.FOREST, cover.MANGROVE)))
    found = 0
    for i in range(4):
        for j in range(4):
            name = f"{4 * a + i}_{4 * b + j}"
            if name not in tiles:
                continue
            found += 1
            T = read(out / "g" / f"{name}.png")
            s = (slice(512 * j, 512 * j + 513), slice(512 * i, 512 * i + 513))
            M[s], level[s], kind[s], k = ground(T)
            f = (slice(512 * j, 512 * j + 512), slice(512 * i, 512 * i + 512))
            K[f] = common(k, 4)
            c = np.asarray(Image.open(out / "c" / f"{name}.webp").convert("RGB"))[::-1]
            P[f] = cv2.resize(c, (512, 512), interpolation=cv2.INTER_AREA)
    # what one point stands for is the mean round it; along the edges only of the edge, which the neighbour has too
    soft = cv2.GaussianBlur(M, (0, 0), 1.6)
    for e in ((0, slice(None)), (-1, slice(None)), (slice(None), 0), (slice(None), -1)):
        soft[e] = cv2.GaussianBlur(M[e][None].astype("f4"), (0, 0), 1.6).ravel()
    for r in (0, -1):
        for c in (0, -1):
            soft[r, c] = M[r, c]
    h = metres(soft[::4, ::4])
    h = np.where(h > metres(np.float32(30)), (h + 5) // 10 * 10, h)
    arrays = {"h": pack16(h), "w": pack16(metres(np.where(kind == 1, 0, level)[::4, ::4])), "t": pack8(kind[::4, ::4]), "k": upward(K)}
    size = write(out / "mg" / f"{a}_{b}.png", arrays, {"v": 1, "tiles": found})
    path = out / "mc" / f"{a}_{b}.webp"
    save(P[::-1], path, 68)
    return size, path.stat().st_size


def save(picture, path, quality):
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_name(f".{path.name}.{os.getpid()}")
    Image.fromarray(picture).save(part, "WEBP", quality=quality, method=5)
    part.rename(path)


def far(R, base, out):
    """The whole region: heights every km, cover, shore and picture every 500 m."""
    west, south, across, up = FAR
    corner = (land_light.BOX[0], land_light.BOX[1])
    middle = (corner[0] + STEP / 2, corner[1] + STEP / 2)
    # means over 1 km of the coarse heights; mountains keep their height against the sky
    big = cv2.GaussianBlur(base, (0, 0), 2.6)[::2, ::2].copy()
    top = cv2.dilate(base, np.ones((5, 5), "u1"))[::2, ::2].copy()
    big = 0.6 * big + 0.4 * cv2.GaussianBlur(top, (0, 0), 0.75)
    h = window(big, west, south, 1000, up + 1, across + 1, corner, 2 * STEP, cv2.INTER_LINEAR)
    del big, top
    h = np.where(h < 0, -4, h)
    q = metres(h)
    q = np.where(h > 60, (q + 100) // 200 * 200, (q + 10) // 20 * 20)
    wet = (R.wet > 0).astype("u1")
    d = cv2.distanceTransform(wet, cv2.DIST_L2, 5)
    d -= cv2.distanceTransform(1 - wet, cv2.DIST_L2, 5)
    d *= np.float32(STEP)
    shore = window(d, west, south, 1000, up + 1, across + 1, corner, STEP, cv2.INTER_LINEAR)
    sea = window((R.wet == 1).astype("u1"), west, south, 1000, up + 1, across + 1, corner, STEP, cv2.INTER_NEAREST)
    d = window(d, west + 250, south + 250, 500, up * 2, across * 2, corner, STEP, cv2.INTER_LINEAR)
    third = common(R.kind[: R.kind.shape[0] // 3 * 3, : R.kind.shape[1] // 3 * 3], 3)
    K = window(third, west + 250, south + 250, 500, up * 2, across * 2, (middle[0] + STEP, middle[1] + STEP), 3 * STEP, cv2.INTER_NEAREST)
    # e, n: place of the first height; step apart, cols in a row. pe, pn: corner of picture and cover, pstep a pixel, pcols in a row
    meta = {"v": 1, "e": west, "n": south, "step": 1000, "cols": across + 1, "rows": up + 1}
    meta |= {"pe": west, "pn": south, "pstep": 500, "pcols": across * 2, "prows": up * 2}
    arrays = {"h": pack16(q), "d": pack8(np.clip(np.round(shore / 80), -127, 127) + 128), "s": pack8(sea), "k": upward(K)}
    size = write(out / "far.png", arrays, meta)
    g = Grid(west + 250, south + 250, 500, up * 2, across * 2)
    # land and water each by itself, so that no shore gets a dark or a light rim
    rows, cols = (n // 2 for n in R.kind.shape)
    small = lambda a: cv2.resize(a[: rows * 2, : cols * 2].astype("f4"), (cols, rows), interpolation=cv2.INTER_AREA)
    land = ((R.wet[:-1, :-1] == 0) & (R.rgbn[..., 0] > 0)).astype("u1")
    n = np.maximum(cv2.GaussianBlur(small(land), (0, 0), 0.8), 1e-3)
    bands = np.zeros((*g.shape, 4), "f4")
    for i in range(4):
        soft = cv2.GaussianBlur(small(R.rgbn[..., i] * land), (0, 0), 0.8) / n
        bands[..., i] = window(soft, g.west, g.south, 500, *g.shape, (corner[0] + STEP, corner[1] + STEP), 2 * STEP, cv2.INTER_LINEAR)
    P = R.painted(R.S, bands, g, np.where(d > 0, d + 900, -100).astype("f4"), 0, np.isin(K, (cover.FOREST, cover.MANGROVE)))
    save(P[::-1], out / "far.webp", 78)
    return size, (out / "far.webp").stat().st_size
