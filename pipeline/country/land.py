#!/usr/bin/env python3
"""The land of the country for the engine: heights, shores, cover and pictures, in tiles of 20 km. See README.md beside this file.

    python land.py fetch                     map layers and crop maps (3 GB, once)
    python land.py water                     outlines and heights of all water (once)
    python land.py light                     the small picture of the country, for the haze (once)
    python land.py tiles [A,B A,B ...]       tiles; without names every tile of the country that is not there yet
    python land.py wide                      squares of 80 km and the whole country, from the finished tiles
    python land.py check                     edges, sizes, what is missing

Folders: LAND_WORK for downloads, LAND_OUT for the results."""

import fcntl
import functools
import json
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np
import shapely
from PIL import Image
from scipy.spatial import cKDTree

import land_cover as cover
import land_fetch
import land_height
import land_light
import land_water as water
import land_wide
from land_files import ROUGH, finer, metres, pack8, pack16, read, unpack16, upward, write
from land_sources import COVER, DEM, S2, SPARE, TILE, Grid, Trees, corner, to_country

REPO = Path(__file__).resolve().parent.parent.parent
WORK = Path(os.environ.get("LAND_WORK", REPO / ".work" / "land"))
OUT = Path(os.environ.get("LAND_OUT", REPO / "th" / "land"))
FINE = 2048  # points of cover and picture along a tile
F = TILE / FINE  # 9.77 m
H = TILE / 1024  # 19.5 m, the grid of the heights
MARGIN = 256  # points of 9.77 m round a square: as far as the filters look
CITY = (-20500, -30000, 44500, 25000)  # Bangkok, flat at height 0 as it always was
RAMP = 7000  # metres over which the land rises from it
LEVEL_REACH = 400  # metres from the shore within which the height of the water is told

T0 = time.time()


def say(*what):
    print(f"[{time.time() - T0:6.0f} s]", *what, flush=True)


# ---- which tiles ----
def country():
    g = shapely.from_wkb((WORK.parent / "thailand.wkb").read_bytes())
    return shapely.make_valid(shapely.simplify(shapely.transform(shapely.segmentize(g, 0.05), to_country), 150))


@functools.cache
def wanted_tiles():
    near = country().buffer(17500)
    shapely.prepare(near)
    out = [(A, B) for A in range(-18, 31) for B in range(-46, 41) if near.intersects(shapely.box(*corner(A, B), *(v + TILE for v in corner(A, B))))]
    return out




# ---- what is the same for all tiles ----
class Light:
    """What `painted` needs to know of the region."""

    def __init__(self):
        z = np.load(WORK / "light.npz")
        self.haze, self.woods, self.waters, self.edge = z["haze"], z["woods"], z["waters"], z["edge"]
        # fitted once over Bangkok, by kinds of greenness, so that the country has the colours of data/g0.webp
        self.tone = json.loads(Path(__file__).with_name("land_tone.json").read_text())


class Shared(Light):
    def __init__(self):
        super().__init__()
        w = water.read(WORK / "water.pickle")
        self.__dict__.update(w)
        self.shape_tree, self.line_tree = shapely.STRtree(self.shapes), shapely.STRtree(self.lines)
        self.spare_tree = shapely.STRtree(self.spare)
        self.xy, self.along = self.xy[::2].copy(), self.along[::2].copy()  # still every 40 m or so
        self.along_tree = cKDTree(self.xy)
        Trees.fetch(WORK / "src" / "woods.tif")
        self.drawn = cover.Drawn(WORK / "src")
        src = WORK / "src"
        self.crops = {}
        for name, file, test in (("palm", "palm.zip", lambda a: (a == 1) | (a == 2)), ("coconut", "coconut.zip", lambda a: a > 0), ("rice", "rice20.tif", lambda a: a > 0), ("rubber", "rubber.zip", lambda a: a == 1)):
            if (src / file).exists():
                self.crops[name] = cover.Sheets(src / file, test, blocks=200 if name == "rubber" else 0)


# ---- water of a square ----
def ponds(world, grid, wet):
    """Water the satellite sees all year and the map lacks (fish and shrimp ponds, new reservoirs), as outlines."""
    seen = (world == 80) & (cv2.dilate(wet, np.ones((5, 5), "u1")) == 0)
    return cover.outlines(seen, grid, 45, 3000)


def cut(shapes, box):
    parts = shapely.get_parts(shapely.intersection(shapes, box))
    return parts[(shapely.get_type_id(parts) == 3) & (shapely.area(parts) > 60)]


class OpenSea:
    """Stands for the water of a square where there is nothing else."""

    def __init__(self, S, grid):
        box = shapely.box(*grid.box)
        i = S.shape_tree.query(box)
        i = i[S.kind[i] == water.SEA]
        self.shapes = shapely.intersection(S.shapes[i], box.buffer(300)) if len(i) else np.array([], object)
        self.all = len(i) > 0 and shapely.area(shapely.difference(box, shapely.union_all(self.shapes))) < 1


class Wet:
    """The water of a square: outlines, distance to the shore on the fine grid, kind and height of the nearest."""

    def __init__(self, S, grid, world, dsm):
        box = shapely.box(*grid.box)
        i, j = S.shape_tree.query(box), S.line_tree.query(box)
        i = i[shapely.intersects(S.shapes[i], box)]
        ribbons = shapely.buffer(S.lines[j], S.width[j] / 2, cap_style="round", quad_segs=2)
        self.shapes = np.concatenate([S.shapes[i], ribbons])
        self.kind = np.concatenate([S.kind[i], S.line_kind[j]])
        self.level = np.concatenate([S.level[i], np.full(len(j), np.nan, "f4")])
        # rivers and canals drawn as areas take their height from the line within, where there is one
        flows = np.isin(self.kind, (water.RIVER, water.CANAL))
        big = shapely.area(self.shapes) > 1e7
        self.shapes[big] = shapely.intersection(self.shapes[big], box.buffer(300))
        name = np.zeros(grid.shape, "i4")
        order = np.argsort(-shapely.area(self.shapes), kind="stable")
        for q in order:
            cover.fill(name, self.shapes[q], int(q) + 1, grid)
        extra = ponds(world, grid, (name > 0).astype("u1"))
        if len(extra):
            base = len(self.shapes)
            low = []
            for n, p in enumerate(extra):
                cover.fill(name, p, base + n + 1, grid)
            # their surface: a little below the lowest ground at the shore
            c = shapely.get_coordinates(shapely.line_interpolate_point(np.repeat(shapely.get_exterior_ring(extra), 24), np.tile(np.arange(24) / 24, len(extra)), normalized=True))
            r = np.clip(((c - [grid.west, grid.south]) / grid.step).round().astype(int), 0, grid.rows - 1)
            low = np.percentile(dsm[r[:, 1], r[:, 0]].reshape(-1, 24), 20, axis=1) - 0.7
            self.shapes = np.concatenate([self.shapes, extra])
            self.kind = np.concatenate([self.kind, np.full(len(extra), water.POND, "u1")])
            self.level = np.concatenate([self.level, low.astype("f4")])
            flows = np.concatenate([flows, np.zeros(len(extra), bool)])
        self.any = len(self.shapes) > 0
        dry = (name == 0).astype("u1")
        out = cv2.distanceTransform(1 - dry, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
        if self.any:
            # nearest water of every point: its name stands in the label of the nearest wet pixel
            inn, label = cv2.distanceTransformWithLabels(dry, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
            inn = cv2.distanceTransform(dry, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
            look = np.zeros(label.max() + 1, "i4")
            wet = dry == 0
            look[label[wet]] = name[wet]
            self.name = look[label]
            place = np.zeros(label.max() + 1, "i4")
            place[label[wet]] = np.flatnonzero(wet).astype("i4")
            self.near = place[label]
        else:
            inn = np.full(grid.shape, 1e4, "f4")
            self.name, self.near = np.zeros(grid.shape, "i4"), None
        self.dist = np.where(dry > 0, -(inn - 0.5), out - 0.5) * grid.step
        self.flows, self.grid = flows, grid

    def settle(self, G, high):
        """Small standing water lies no higher than the lowest bare ground on its shore."""
        box = shapely.bounds(self.shapes)
        small = np.nonzero(~self.flows & (self.kind != water.SEA) & (np.maximum(box[:, 2] - box[:, 0], box[:, 3] - box[:, 1]) < 3000))[0]
        if not len(small):
            return
        ring = shapely.get_exterior_ring(shapely.get_geometry(self.shapes[small], 0))
        small, ring = small[~shapely.is_missing(ring)], np.repeat(ring[~shapely.is_missing(ring)], 16)
        c = shapely.get_coordinates(shapely.line_interpolate_point(ring, np.tile(np.arange(16) / 16, len(small)), normalized=True))
        i = np.clip(((c - [high.west, high.south]) / high.step).round().astype(int), 0, high.rows - 1)
        self.level[small] = np.minimum(self.level[small], np.partition(G[i[:, 1], i[:, 0]].reshape(-1, 16), 2, 1)[:, 2] - 0.4)

    def surface(self, S, rows, cols):
        """Kind and height of the nearest water at some points of the fine grid."""
        names = self.name[np.ix_(rows, cols)]
        if not self.any:
            return np.zeros(names.shape, "u1"), np.full(names.shape, np.nan, "f4")
        near = self.near[np.ix_(rows, cols)]
        kind = np.where(names > 0, self.kind[np.maximum(names, 1) - 1], 0)
        level = np.where(names > 0, self.level[np.maximum(names, 1) - 1], np.nan)
        flow = (names > 0) & self.flows[np.maximum(names, 1) - 1]
        if flow.any():
            u, back = np.unique(near[flow], return_inverse=True)
            x = self.grid.west + (u % self.grid.cols) * self.grid.step
            y = self.grid.south + (u // self.grid.cols) * self.grid.step
            d, i = S.along_tree.query(np.column_stack([x, y]), k=6, distance_upper_bound=1500)
            w = np.where(np.isfinite(d), 1 / (d + 25) ** 2, 0)
            v = (np.append(S.along, 0)[i] * w).sum(1) / np.maximum(w.sum(1), 1e-12)
            v = np.where(w.sum(1) > 0, v, np.nan)
            v = v[back]
            level[flow] = np.where(np.isfinite(v), v, np.nan_to_num(level[flow], nan=0))
        level = np.where(kind == water.SEA, 0, np.maximum(level, 0))
        return kind.astype("u1"), level.astype("f4")


def lowered(G, kind, level, dist, flows):
    """Rivers whose height was read between trees stand too high: brought down to the bare ground beside them, evenly along their course."""
    floor = cv2.erode(np.where(np.abs(dist) < 120, G, 1e4).astype("f4"), np.ones((5, 5), "u1")) - 0.6
    over = np.where(flows & (np.abs(dist) < 60) & np.isfinite(level) & (floor < 9000), level - floor, 0).clip(0, 12).astype("f4")
    over = cv2.GaussianBlur(cv2.dilate(over, np.ones((13, 13), "u1")), (0, 0), 5)
    return np.where(flows, np.maximum(level - over, 0), level)


# ---- the flat city ----
def ramp(grid):
    """0 in Bangkok's old area, 1 where the land is as high as it is."""
    x = grid.west + np.arange(grid.cols) * grid.step
    y = grid.south + np.arange(grid.rows) * grid.step
    dx = np.maximum(np.maximum(CITY[0] - x, x - CITY[2]), 0)
    dy = np.maximum(np.maximum(CITY[1] - y, y - CITY[3]), 0)
    return land_height.step(np.hypot(dx[None], dy[:, None]), 0, RAMP).astype("f4")


# ---- picture ----
def tone(a):
    from_space = np.array([[-33.4, -21.9, -2.4], [264.8, 26.8, 11.8], [-116.9, 59.4, -29.0], [102.8, 146.4, 228.2], [15.8, 7.9, -4.6]], "f4")
    r = np.sqrt(np.clip(a / 4000, 0, 1.3))
    return from_space[0] + r @ from_space[1:]


def painted(S, bands, grid, dist, sharpen=0.55, wood=None):
    """Reflectance to the colours of the page: haze off, light as in Bangkok's picture, edges a little sharper, water even."""
    a = bands.astype("f4")
    # haze lies on a grid of 2.5 km
    k = land_light.STEP * 16
    x = (grid.west + np.arange(grid.cols) * grid.step - land_light.BOX[0]) / k - 0.5
    y = (grid.south + np.arange(grid.rows) * grid.step - land_light.BOX[1]) / k - 0.5
    X, Y = np.meshgrid(x.astype("f4"), y.astype("f4"))
    for b in range(3):
        a[..., b] -= cv2.remap(cv2.GaussianBlur(S.haze[..., b], (0, 0), 0.7), X, Y, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    a = np.clip(a, 30, 16000)
    # open water: near the shore the mean of what is there, further out the even colour of the region, which has no gaps
    if dist.max() > 15:
        w = ((dist > 25) & (bands[..., 0] > 0)).astype("f4")
        # the pictures of the sea end in straight lines: before that they fade
        edge = cv2.remap(S.edge.astype("f4") * 25, 4 * X + 1.5, 4 * Y + 1.5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        ends = (1 - land_height.step(edge, 400, 3500)) * land_height.step(dist, 100, 900)
        out = np.maximum(np.maximum(land_height.step(dist, 200, 2300), ends), 1 - land_height.step(land_height.blur(w, 24), 0.02, 0.2))
        around = [land_height.mean(a[..., b], w, 24)[0] for b in range(4)]
        lies = land_light.glare(around[0], around[2], around[3])
        for b in range(3):
            even = cv2.remap(S.waters[..., b].astype("f4"), 4 * X + 1.5, 4 * Y + 1.5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            near = np.maximum(around[b] - lies, 0.4 * even)
            a[..., b] += (near + (even - near) * out - a[..., b]) * land_height.step(dist, 15, 60)
    # Mountains gather clouds, and what is left of them lies on the woods as grey veils and dark patches. Woods are one colour over miles: what
    # is wider than a few crowns goes most of the way to it, the grain stays.
    if wood is not None and wood.any():
        m = (wood & (a[..., 0] > 30)).astype("f4")
        there = land_height.blur(m, 7)
        share = np.clip(there * 1.6 - 0.35, 0, 1) * m
        for b in range(4):
            usual = cv2.remap(S.woods[..., b], X, Y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            here = land_height.blur(a[..., b] * m, 7) / np.maximum(there, 1e-3)
            off = here / usual
            pull = 0.62 + 0.3 * land_height.step(np.abs(off - 1), 0.2, 0.6)
            even = np.clip(a[..., b] / np.maximum(here, 30), 0.78, 1.45) * (usual * pull + here * (1 - pull))
            a[..., b] += (even - a[..., b]) * share
    # a little sharper: the satellite's own blur, no halos on what is bright
    if sharpen:
        soft = cv2.GaussianBlur(a, (0, 0), 1.1)
        a = np.clip(a + sharpen * (a - soft), a * 0.72, a * 1.35)
    p = tone(a)
    if S.tone:
        p = np.stack([np.interp(p[..., i], S.tone["x"], S.tone["y"][i]) for i in range(3)], -1).astype("f4")
    return np.clip(p, 0, 255).astype("u1")


# ---- a square of tiles ----
def rings(shapes, x0, y0):
    """Outlines of the water of a tile, reaching 240 m beyond it, in steps of 0.3125 m."""
    box = shapely.box(x0 - 230, y0 - 230, x0 + TILE + 230, y0 + TILE + 230)
    parts = cut(shapes, box)
    if not len(parts):
        return []
    try:
        whole = shapely.union_all(parts)
    except shapely.errors.GEOSException:
        whole = shapely.union_all(parts, grid_size=0.01)
    whole = shapely.intersection(shapely.make_valid(shapely.simplify(whole, 0.9)), box)
    out = []
    for p in shapely.get_parts(whole):
        if p.geom_type != "Polygon" or p.area < 130:
            continue
        for n, r in enumerate((p.exterior, *p.interiors)):
            if n and shapely.Polygon(r).area < 60:
                continue
            c = np.round((shapely.get_coordinates(r)[:-1] - [x0 - 240, y0 - 240]) * 3.2).astype("i4")
            c = c[np.any(c != np.roll(c, 1, 0), 1)]
            if len(c) > 2:
                out.append(np.clip(c, 0, 65535))
    return out


def square(S, A0, B0, size):
    """All tiles of a square of size x size tiles, computed together."""
    west, south = corner(A0, B0)
    n = FINE * size + 2 * MARGIN
    n += -n % 64
    fine = Grid(west - MARGIN * F + F / 2, south - MARGIN * F + F / 2, F, n, n)
    high = Grid(west - MARGIN * F, south - MARGIN * F, H, n // 2, n // 2)  # points on the corners of the fine grid
    edge = 64  # margin of the picture
    inner = slice(MARGIN - edge, MARGIN + FINE * size + edge)
    view = Grid(fine.west + inner.start * F, fine.south + inner.start * F, F, inner.stop - inner.start, inner.stop - inner.start)
    sea = OpenSea(S, fine)
    if sea.all and size == 1:  # nothing to fetch
        G, all_sea, dist = np.zeros(high.shape, "f4"), np.full(high.shape, water.SEA, "u1"), np.full(high.shape, 5000, "f4")
        far = np.full(view.shape, 5000, "f4")
        P = painted(S, np.zeros((*view.shape, 4), "u2"), view, far)
        return {(A0, B0): tile(A0, B0, G, all_sea, G, dist, sea, np.full(view.shape, cover.WATER, "u1"), P, (MARGIN // 2,) * 2, (edge,) * 2)}
    with ThreadPoolExecutor(3) as ex:
        dem = ex.submit(DEM.on, high, cv2.INTER_CUBIC, 4)
        trees = ex.submit(Trees.on, high)
        world = ex.submit(COVER.on, fine, cv2.INTER_NEAREST, 4)
        bands = ex.submit(S2.on, view, cv2.INTER_LINEAR, 6)
        dem, trees, world, bands = (q.result() for q in (dem, trees, world, bands))
    dem = np.zeros(high.shape, "f4") if dem is None else dem.astype("f4")
    i = S.spare_tree.query(shapely.box(*high.box))
    if len(i):
        dem = mended(dem, S.spare[i], high)
    world = np.full(fine.shape, 80, "u1") if world is None else world
    bands = np.zeros((*view.shape, 4), "u2") if bands is None else bands
    wet = Wet(S, fine, world, cv2.resize(dem, (n, n), interpolation=cv2.INTER_LINEAR))

    # heights: shares of each kind round every point are means of the four fine pixels at its corners
    def share(mask):
        a = np.zeros((n + 1, n + 1), "f4")
        a[1:, 1:] = mask
        a[0], a[:, 0] = a[1], a[:, 1]
        return ((a[:-1, :-1] + a[1:, :-1] + a[:-1, 1:] + a[1:, 1:]) / 4)[::2, ::2]

    at = np.arange(0, n, 2)
    # distance at the heights' own points, from the pixels round them
    dist = share(wet.dist)
    land = (dist < -10).astype("f4")
    G = land_height.bare(dem, share(np.isin(world, (10, 95))), share(world == 50), trees, land)
    wet.settle(G, high)
    kind, level = wet.surface(S, at, at)
    level = lowered(G, kind, level, dist, np.isin(kind, (water.RIVER, water.CANAL)))
    G = land_height.shore(G, dist, np.where(np.abs(dist) < 1000, level, np.nan), kind)
    G = land_height.islets(G, dist, kind)
    up = ramp(high)
    # far out on the water the bank tells nothing
    G = np.where(np.isfinite(level) & (dist > 0), level + (G - level) * (1 - land_height.step(dist, 60, 160)), G) * up
    level = np.where(kind == water.SEA, 0, level * up - 0.5 * (1 - up))
    gy, gx = np.gradient(cv2.GaussianBlur(G, (0, 0), 0.7), H)
    slope = cv2.resize(np.hypot(gx, gy), (n, n), interpolation=cv2.INTER_LINEAR)[inner, inner]
    high10 = cv2.resize(G, (n, n), interpolation=cv2.INTER_LINEAR)[inner, inner]
    level10 = cv2.resize(level, (n, n), interpolation=cv2.INTER_NEAREST)[inner, inner]
    sea10 = cv2.resize((kind == water.SEA).astype("u1"), (n, n), interpolation=cv2.INTER_NEAREST)[inner, inner] > 0
    dist10 = wet.dist[inner, inner]
    crops = {k: S.crops[k].on(view) if k in S.crops else np.zeros(view.shape, "u1") for k in ("rubber", "palm", "coconut", "rice")}
    # north of Mae Sai the rice map loses sight of the paddies, on both banks of the Ruak: level fields there are taken for paddies
    north = (view.south + np.arange(view.rows) * F > 727000)[:, None]
    crops["rice"] |= north & (cv2.GaussianBlur(slope, (0, 0), 6) < 0.035) & (world[inner, inner] == 40)
    K = cover.classify(world[inner, inner], bands, crops, S.drawn.on(view), dist10, sea10, slope, high10, level10)
    P = painted(S, bands, view, dist10, wood=np.isin(world[inner, inner], (10, 95)) & (dist10 < 15))
    sizes = {}
    for a in range(size):
        for b in range(size):
            A, B = A0 + a, B0 + b
            sizes[A, B] = tile(A, B, G, kind, level, dist, wet, K, P, (MARGIN // 2 + 1024 * b, MARGIN // 2 + 1024 * a), (edge + FINE * b, edge + FINE * a))
    return sizes


def mended(dem, islands, grid):
    """Islands of rock that the height model has in pieces: heights of the second model, and between what that has a rounded top."""
    here = np.zeros(grid.shape, "u1")
    for p in islands:
        cover.fill(here, p, 1, grid)
    other = SPARE.on(grid, cv2.INTER_CUBIC)
    if other is None:
        return dem
    dem = np.where(here > 0, np.maximum(other.astype("f4"), 0), dem)
    known = ((here > 0) & (dem > 3)).astype("f4")
    round_it = cv2.GaussianBlur(dem * known, (0, 0), 5) / np.maximum(cv2.GaussianBlur(known, (0, 0), 5), 0.02)
    shore = cv2.distanceTransform(here, cv2.DIST_L2, 5) * grid.step
    return np.where((here > 0) & (known == 0), np.maximum(dem, 0.6 * round_it * land_height.step(shore, 0, 80)), dem)


def edges_of(A, B):
    """West, east, south and north edge of the heights of a finished tile, every 39 m; None if it is not there."""
    path, kept = OUT / "g" / f"{A}_{B}.png", WORK / "edges" / f"{A}_{B}.npy"
    since = WORK / "since"
    if not path.exists() or (since.exists() and path.stat().st_mtime < since.stat().st_mtime):  # an old one will be made again and then fit itself to this
        return None
    if kept.exists() and kept.stat().st_mtime >= path.stat().st_mtime:
        return np.load(kept)
    return keep_edges(A, B, unpack16(read(path)["h"], 513))


def keep_edges(A, B, c):
    kept = WORK / "edges" / f"{A}_{B}.npy"
    kept.parent.mkdir(exist_ok=True)
    e = np.stack([c[:, 0], c[:, -1], c[0], c[-1]]).astype("i4")
    np.save(kept, e)
    return e


def meet(A, B, c):
    """Takes over the edges of the neighbours that are there already, and lets the difference (a few centimetres) run out inwards."""
    c = c.astype("f8")
    fade = (1 - np.arange(12) / 12)
    for dA, dB in ((-1, -1), (1, -1), (-1, 1), (1, 1), (-1, 0), (1, 0), (0, -1), (0, 1)):
        n = edges_of(A + dA, B + dB)
        if n is None:
            continue
        mine = (slice(None) if not dB else -1 if dB > 0 else 0, slice(None) if not dA else -1 if dA > 0 else 0)
        # what the neighbour has there: its edge towards this tile, or the end of one
        theirs = (n[0 if dA > 0 else 1][0 if dB > 0 else -1] if dB else n[0 if dA > 0 else 1]) if dA else n[2 if dB > 0 else 3]
        d = theirs - c[mine]
        if dA and dB:
            c[mine] += d
        elif dA:
            c[:, -12:] += (d[:, None] * fade[::-1]) if dA > 0 else 0
            c[:, :12] += (d[:, None] * fade) if dA < 0 else 0
        else:
            c[-12:] += (d * fade[::-1, None]) if dB > 0 else 0
            c[:12] += (d * fade[:, None]) if dB < 0 else 0
    return np.round(c).astype("i4")


def tile(A, B, G, kind, level, dist, wet, K, P, h0, f0):
    x0, y0 = corner(A, B)
    s = (slice(h0[0], h0[0] + 1025), slice(h0[1], h0[1] + 1025))
    h = G[s]
    q = metres(h)
    # Heights every 39 m, in steps of 5 cm, of 20 cm in steep country; in between only what differs from an even curve by more than 0.2 m
    gy, gx = np.gradient(h, H)
    c = q[::2, ::2]
    c = np.where(np.hypot(gx, gy)[::2, ::2] > 0.12, (c + 2) // 4 * 4, c)
    c = meet(A, B, c)
    more = np.round((q - finer(c)) / ROUGH).astype("i4")
    more[::2, ::2] = 0
    more[0], more[-1], more[:, 0], more[:, -1] = 0, 0, 0, 0
    steep = np.percentile(np.abs(more), 99) > 1.5
    t = (slice(s[0].start, s[0].stop, 2), slice(s[1].start, s[1].stop, 2))
    near = dist[t] > -LEVEL_REACH  # all water, and the land beside it
    far = (slice(s[0].start, s[0].stop, 8), slice(s[1].start, s[1].stop, 8))
    w = metres(level[t])
    r = rings(wet.shapes, x0, y0)
    xy = np.concatenate(r) if r else np.zeros((0, 2), "i4")
    d = np.diff(xy, axis=0, prepend=np.zeros((1, 2), "i4"))
    d = ((d + 32768) & 65535) - 32768
    zig = lambda v: (((v << 1) ^ (v >> 31)) & 65535).astype("u2")
    k = K[f0[0] : f0[0] + FINE, f0[1] : f0[1] + FINE]
    arrays = {
        "h": pack16(c),
        **({"e": ((more << 1) ^ (more >> 31)).astype("u2")} if steep else {}),
        "w": pack16(w),
        "t": pack8(np.where(near, kind[t], 0)),
        "d": pack8(np.clip(np.round(dist[far] / 4), -127, 127) + 128),
        "rn": np.array([len(p) for p in r], "u2"),
        "rx": zig(d[:, 0]),
        "ry": zig(d[:, 1]),
        "k": upward(k),
    }
    size = write(OUT / "g" / f"{A}_{B}.png", arrays, {"v": 1, "low": float(h.min().round(1)), "high": float(h.max().round(1))})
    keep_edges(A, B, c)
    c = P[f0[0] : f0[0] + FINE, f0[1] : f0[1] + FINE][::-1]
    path = OUT / "c" / f"{A}_{B}.webp"
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_name(f".{path.name}.{os.getpid()}")
    Image.fromarray(c).save(part, "WEBP", quality=66, method=4)
    part.rename(path)
    return size, path.stat().st_size


# ---- what there is ----
CREDITS = [
    "Heights: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. Buildings and trees taken off",
    "Heights of some small islands: NASADEM, NASA JPL 2020 (public domain)",
    "Land cover: © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium (CC BY 4.0)",
    "Pictures: contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium (CC BY 4.0), colours changed",
    "Water, beaches, orchards: © OpenStreetMap contributors, Overture Maps Foundation (ODbL)",
    "Height of the woods: Potapov et al. 2021, GLAD, University of Maryland (CC BY 4.0)",
    "Crops: oil palm and coconut by Descals et al., rice by Sun et al., rubber by Ahrends et al. (CC BY 4.0)",
]


def index():
    names = lambda folder, end: sorted((p.stem for p in (OUT / folder).glob(f"*{end}") if p.name[0] != "."), key=lambda n: [int(v) for v in n.split("_")])
    v = {"version": 1, "tiles": names("c", ".webp"), "wide": names("mc", ".webp"), "far": (OUT / "far.webp").exists(), "credits": CREDITS}
    part = OUT / f".index.{os.getpid()}"
    part.write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    part.rename(OUT / "index.json")
    return v


# ---- running ----
# where people go first: longitude, latitude
FIRST = [
    (98.985, 18.787), (103.034, 17.211), (98.922, 18.805), (98.389, 7.885), (98.295, 7.894), (98.305, 7.762), (98.298, 8.202), (100.55, 13.75), (100.565, 14.350), (100.488, 14.322),
    (100.614, 14.803), (99.700, 17.020), (99.504, 14.041), (99.143, 14.367), (100.060, 13.820), (102.940, 14.532), (102.494, 15.221), (102.834, 16.408),
    (104.78, 17.40), (104.724, 16.943), (99.842, 19.923), (99.763, 19.824), (100.083, 20.353), (97.968, 19.299), (100.772, 18.775), (99.389, 18.217),
    (99.49, 18.29), (98.487, 18.588), (99.959, 13.519), (99.999, 13.407), (100.880, 12.935), (99.955, 12.567), (100.05, 9.53), (99.67, 9.62), (98.838, 8.01),
    (98.925, 8.127), (98.770, 7.70), (98.502, 8.30), (101.051, 16.790), (98.363, 18.498), (101.78, 16.88), (98.60, 8.95), (102.10, 14.97), (101.37, 14.44),
    (100.47, 7.01), (102.33, 12.08), (102.79, 17.41), (102.74, 17.88), (104.86, 15.23), (98.44, 19.36), (100.26, 16.82), (99.33, 9.14), (99.96, 8.43),
    (101.45, 12.57), (104.72, 16.54), (98.53, 8.92), (99.82, 10.10), (99.18, 10.49), (98.63, 9.96), (99.04, 7.55), (103.10, 14.99), (100.12, 15.70),
    (98.45, 14.98), (102.10, 12.61), (101.07, 13.36), (99.08, 6.62), (101.28, 6.54), (103.65, 16.06), (101.73, 17.49), (100.14, 18.14), (99.90, 19.17),
]  # fmt: skip


def in_order(todo):
    """First every tile with a famous place on it or just beyond its edge, then 30 km round them, then the rest by distance."""
    p = to_country(np.array(FIRST))
    rank = {}
    for A, B in todo:
        x, y = corner(A, B)
        off = np.maximum(np.maximum([x, y] - p, p - [x + TILE, y + TILE]), 0)
        d = np.hypot(*off.T)
        near, round_it = np.nonzero(d < 5000)[0], np.nonzero(d < 20000)[0]
        rank[A, B] = (0, near[0], d[near[0]]) if len(near) else (1, round_it[0], d[round_it[0]]) if len(round_it) else (2, d.min() // 40000, d.min())
    return sorted(todo, key=rank.get)


class Turns:
    """Several processes share the work: none takes a tile beside one that another is working on, so that every tile finds its neighbours finished
    or not begun, and takes over their edges."""

    def __init__(self):
        self.lock, self.list = WORK / "turns.lock", WORK / "turns.json"

    def change(self, choose):
        with open(self.lock, "w") as f:
            fcntl.flock(f, fcntl.LOCK_EX)
            busy = json.loads(self.list.read_text()) if self.list.exists() else {}
            busy = {k: v for k, v in busy.items() if k != str(os.getpid()) and Path("/proc", k).exists()}
            t = choose([tuple(v) for v in busy.values()])
            if t:
                busy[str(os.getpid())] = t
            self.list.write_text(json.dumps(busy))
        return t

    def next(self, todo, fresh):
        def choose(busy):
            for t in list(todo):
                if fresh(t):
                    todo.remove(t)
                elif all(max(abs(t[0] - b[0]), abs(t[1] - b[1])) > 1 for b in busy):
                    return t

        return self.change(choose)


def tiles(names):
    """Every tile is a file of its own and written last: what is there is done, so this can be stopped and started again at any time."""
    old = WORK / "since"  # a file whose date says: what is older gets made again
    old = old.stat().st_mtime if old.exists() else 0
    since = time.time() if names else old

    def fresh(t, since=since):
        path = OUT / "c" / f"{t[0]}_{t[1]}.webp"
        return path.exists() and path.stat().st_mtime > since

    todo = [tuple(map(int, n.split(","))) for n in names] or [t for t in in_order(wanted_tiles()) if not fresh(t)]
    count, size, turns, i = len(todo), [0, 0], Turns(), 0
    say(f"{count} tiles")
    S = Shared()
    cv2.setNumThreads(1)
    while todo and not (OUT / "stop").exists():
        now = turns.next(todo, fresh)
        if not now:
            time.sleep(1)
            continue
        A, B = now
        todo.remove(now)
        i += 1
        t = time.time()
        try:
            sizes = square(S, A, B, 1)[A, B]
        except Exception as e:  # one bad tile must not hold up the country; it is tried again on the next run
            say(f"{A},{B} FAILED: {type(e).__name__} {str(e)[:200]}")
            continue
        size = [a + b for a, b in zip(size, sizes)]
        say(f"{i}, {len(todo)} to go; {A},{B}: {time.time() - t:.0f} s, {sizes[0] // 1000}+{sizes[1] // 1000} kB; {sum(size) / 1e6:.0f} MB so far")
        progress = Path(os.environ.get("LAND_PROGRESS", WORK.parent / "land-progress.txt"))  # for those who wait: written if it is there
        if progress.exists():
            done = sum(fresh(q, old) for q in wanted_tiles())
            with open(progress, "a") as o:
                o.write(f"{time.strftime('%H:%M:%S')} {done} of {len(wanted_tiles())} tiles are done, last {A}_{B}\n")
        if i % 10 == 9:
            index()
    turns.change(lambda busy: None)
    index()
    say("through")


def wide(names):
    """The whole region, and squares of 80 km near the country. Can be repeated while tiles are still to come."""
    R = land_wide.Region(Light(), WORK, painted, say)
    base = R.bare()
    say("whole region:", land_wide.far(R, base, OUT))
    there = set(index()["tiles"])
    near = country().buffer(45000)
    shapely.prepare(near)
    side = land_wide.SIDE
    box = lambda a, b: shapely.box(land_wide.WEST + side * a, land_wide.SOUTH + side * b, land_wide.WEST + side * (a + 1), land_wide.SOUTH + side * (b + 1))
    todo = [tuple(map(int, n.split(","))) for n in names] or [(a, b) for a in range(-5, 8) for b in range(-12, 11) if near.intersects(box(a, b))]
    size = 0
    for i, (a, b) in enumerate(todo):
        size += sum(land_wide.square(R, base, OUT, a, b, there))
        if i % 10 == 9 or i == len(todo) - 1:
            say(f"{i + 1}/{len(todo)} wide squares, {size / 1e6:.0f} MB")
    index()


def check():
    """What is missing, how large it all is, whether neighbours meet, whether anything stands out."""
    want = {f"{A}_{B}" for A, B in wanted_tiles()}
    there = {p.stem: p.stat().st_size for p in (OUT / "g").glob("[!.]*.png")}
    seen = {p.stem: p.stat().st_size for p in (OUT / "c").glob("[!.]*.webp")}
    wide_size = sum(p.stat().st_size for f in ("mg", "mc") for p in (OUT / f).glob("[!.]*.*"))
    say(f"{len(want)} tiles wanted, {len(want - there.keys() | want - seen.keys())} missing, {len(there.keys() - want)} beyond")
    say(f"tiles {sum(there.values()) / 1e6:.0f} + {sum(seen.values()) / 1e6:.0f} MB, wide squares {wide_size / 1e6:.0f} MB")
    both = sorted(((there[n] + seen.get(n, 0), n) for n in there), reverse=True)
    say("largest:", ", ".join(f"{n} {v // 1000} kB" for v, n in both[:6]))
    apart = worst = 0
    for n in there:
        A, B = map(int, n.split("_"))
        e = edges_of(A, B)
        if e is None:  # an old one, soon made again
            continue
        for dA, dB, mine, theirs in ((1, 0, 1, 0), (0, 1, 3, 2)):
            o = edges_of(A + dA, B + dB)
            if o is not None:
                gap = int(np.abs(e[mine] - o[theirs]).max())
                worst = max(worst, gap)
                if gap:
                    apart += 1
                    if apart <= 10:
                        say(f"{n} and {A + dA}_{B + dB} do not meet: {gap * 0.05:.2f} m")
    say(f"{apart} edges that do not meet, at most {worst * 0.05:.2f} m")


if __name__ == "__main__":
    what, *names = sys.argv[1:] or ["help"]
    if what == "fetch":
        land_fetch.run(WORK / "src", say)
        Trees.fetch(WORK / "src" / "woods.tif")
    elif what == "water":
        water.save(water.run(WORK / "src", (-385000, -945000, 595000, 790000), say), WORK / "water.pickle")
    elif what == "light":
        land_light.run(WORK / "light.npz", say)
        water.save(water.islands(water.read(WORK / "water.pickle"), WORK / "src", WORK / "light.npz", wanted_tiles(), say), WORK / "water.pickle")
    elif what == "tiles":
        tiles(names)
    elif what == "wide":
        wide(names)
    elif what == "check":
        check()
    else:
        print(__doc__)
