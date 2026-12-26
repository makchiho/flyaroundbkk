#!/usr/bin/env python3
"""The land of the country for the engine: heights, shores, cover and pictures, in tiles of 20 km. See README.md beside this file.

    python land.py fetch                     map layers and crop maps (3.5 GB, once)
    python land.py water                     outlines and heights of all water (once)
    python land.py light                     the small picture of the country, for the haze (once)
    python land.py tiles [A,B A,B ...]       tiles; without names every tile of the country that is not there yet
    python land.py wide                      squares of 80 km and the whole country, from the finished tiles
    python land.py check                     edges, sizes, what is missing

Folders: LAND_WORK for downloads, LAND_OUT for the results."""

import json
import os
import pickle
import sys
import time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor, as_completed
from pathlib import Path

import cv2
import numpy as np
import shapely
from PIL import Image
from scipy.spatial import cKDTree

import land_cover as cover
import land_height
import land_light
import land_water as water
from land_files import ROUGH, finer, metres, pack8, pack16, upward, write
from land_sources import COVER, DEM, S2, SEASONS, TILE, Grid, Trees, corner

REPO = Path(__file__).resolve().parent.parent.parent
WORK = Path(os.environ.get("LAND_WORK", REPO / ".work" / "land"))
OUT = Path(os.environ.get("LAND_OUT", REPO / "th" / "land"))
FINE = 2048  # points of cover and picture along a tile
F = TILE / FINE  # 9.77 m
H = TILE / 1024  # 19.5 m, the grid of the heights
MARGIN = 512  # points of 9.77 m round a square: as far as the filters look
CITY = (-25500, -30000, 44500, 30000)  # Bangkok, flat at height 0 as it always was
RAMP = 7000  # metres over which the land rises from it
LEVEL_REACH = 400  # metres from the shore within which the height of the water is told

T0 = time.time()


def say(*what):
    print(f"[{time.time() - T0:6.0f} s]", *what, flush=True)


# ---- which tiles ----
def country():
    from land_sources import to_country

    g = shapely.from_wkb((WORK.parent / "thailand.wkb").read_bytes())
    return shapely.make_valid(shapely.simplify(shapely.transform(shapely.segmentize(g, 0.05), to_country), 150))


def wanted():
    near = country().buffer(17500)
    shapely.prepare(near)
    out = [(A, B) for A in range(-18, 31) for B in range(-46, 41) if near.intersects(shapely.box(*corner(A, B), *(v + TILE for v in corner(A, B))))]
    return out


# ---- what is the same for all tiles ----
class Shared:
    def __init__(self):
        w = water.read(WORK / "water.pickle")
        self.__dict__.update(w)
        self.ribbons = shapely.buffer(self.lines, self.width / 2, cap_style="round", quad_segs=2)
        self.shape_tree, self.line_tree = shapely.STRtree(self.shapes), shapely.STRtree(self.ribbons)
        self.along_tree = cKDTree(self.xy)
        z = np.load(WORK / "light.npz")
        self.haze = z["haze"]
        self.drawn = cover.Drawn(WORK / "src")
        src = WORK / "src"
        self.crops = {}
        for name, file, test in (("palm", "palm.zip", lambda a: (a == 1) | (a == 2)), ("coconut", "coconut.zip", lambda a: a > 0), ("rice", "rice20.tif", lambda a: a > 0), ("rubber", "rubber.zip", lambda a: a == 1)):
            if (src / file).exists():
                self.crops[name] = cover.Sheets(src / file, test)
        tone = WORK / "tone.json"
        self.tone = json.loads(tone.read_text()) if tone.exists() else None


# ---- water of a square ----
def ponds(world, grid, wet):
    """Water the satellite sees all year and the map lacks (fish and shrimp ponds, new reservoirs), as outlines."""
    seen = (world == 80) & (cv2.dilate(wet, np.ones((5, 5), "u1")) == 0)
    n, label, stats, _ = cv2.connectedComponentsWithStats(seen.astype("u1"), connectivity=4)
    keep = np.zeros(n, bool)
    keep[1:] = stats[1:, cv2.CC_STAT_AREA] >= 45
    a = cv2.GaussianBlur(keep[label].astype("f4"), (0, 0), 0.9)
    # contours at half: four times finer, so that they run smoothly between the points
    big = cv2.resize(a, None, fx=4, fy=4, interpolation=cv2.INTER_LINEAR)
    rings, tree = cv2.findContours((big > 0.5).astype("u1"), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    del big
    out = []
    at = lambda r: (r[:, 0].astype("f8") + 0.5) / 4 * grid.step - grid.step / 2 + [grid.west, grid.south]
    for i, r in enumerate(rings):
        if tree[0][i][3] >= 0 or len(r) < 24:
            continue
        holes, j = [], tree[0][i][2]
        while j >= 0:
            if len(rings[j]) > 40:
                holes.append(at(rings[j]))
            j = tree[0][j][0]
        out.append(shapely.Polygon(at(r), holes))
    if not out:
        return np.array([], object)
    p = shapely.make_valid(shapely.simplify(np.array(out, object), 1.8))
    return p[shapely.area(p) > 3000]


def cut(shapes, box):
    parts = shapely.get_parts(shapely.intersection(shapes, box))
    return parts[(shapely.get_type_id(parts) == 3) & (shapely.area(parts) > 60)]


class Wet:
    """The water of a square: outlines, distance to the shore on the fine grid, kind and height of the nearest."""

    def __init__(self, S, grid, world, dsm):
        box = shapely.box(*grid.box)
        i, j = S.shape_tree.query(box), S.line_tree.query(box)
        i = i[shapely.intersects(S.shapes[i], box)]
        self.shapes = np.concatenate([S.shapes[i], S.ribbons[j]])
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
            c = shapely.get_coordinates(shapely.line_interpolate_point(np.repeat(shapely.boundary(extra), 24), np.tile(np.arange(24) / 24, len(extra)), normalized=True))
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
            place = np.zeros(label.max() + 1, "i8")
            place[label[wet]] = np.flatnonzero(wet)
            self.near = place[label]
        else:
            inn = np.full(grid.shape, 1e4, "f4")
            self.name, self.near = np.zeros(grid.shape, "i4"), None
        self.dist = np.where(dry > 0, -(inn - 0.5), out - 0.5) * grid.step
        self.flows, self.grid = flows, grid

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


def painted(S, bands, grid, dist):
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
    # a little sharper: the satellite's own blur, no halos on what is bright
    soft = cv2.GaussianBlur(a, (0, 0), 1.1)
    a = np.clip(a + 0.55 * (a - soft), a * 0.72, a * 1.35)
    p = tone(a)
    if S.tone:
        p = np.stack([np.interp(p[..., i], S.tone["x"], S.tone["y"][i]) for i in range(3)], -1).astype("f4")
    # open water: only its wide colours, the engine draws the rest
    wide = land_height.step(dist, 15, 60)[..., None].astype("f4")
    if wide.max() > 0:
        w = (dist > 25).astype("f4")
        q = np.stack([land_height.mean(p[..., i], w, 24)[0] for i in range(3)], -1)
        p = p + (q - p) * wide
    return np.clip(p, 0, 255).astype("u1")


# ---- a square of tiles ----
def rings(shapes, x0, y0):
    """Outlines of the water of a tile, reaching 240 m beyond it, in steps of 0.3125 m."""
    box = shapely.box(x0 - 230, y0 - 230, x0 + TILE + 230, y0 + TILE + 230)
    parts = cut(shapes, box)
    if not len(parts):
        return [], []
    whole = shapely.union_all(parts, grid_size=0.01)
    whole = shapely.intersection(shapely.make_valid(shapely.simplify(whole, 0.9)), box)
    out, holes = [], []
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


def square(S, A0, B0, size, only=None):
    """All tiles of a square of size x size tiles, computed together."""
    west, south = corner(A0, B0)
    n = FINE * size + 2 * MARGIN
    n += -n % 64
    fine = Grid(west - MARGIN * F + F / 2, south - MARGIN * F + F / 2, F, n, n)
    high = Grid(west - MARGIN * F, south - MARGIN * F, H, n // 2, n // 2)  # points on the corners of the fine grid
    edge = 64  # margin of the picture
    inner = slice(MARGIN - edge, MARGIN + FINE * size + edge)
    view = Grid(fine.west + inner.start * F, fine.south + inner.start * F, F, inner.stop - inner.start, inner.stop - inner.start)
    with ThreadPoolExecutor(3) as ex:
        dem = ex.submit(DEM.on, high, cv2.INTER_CUBIC, 4)
        trees = ex.submit(Trees.on, high)
        world = ex.submit(COVER.on, fine, cv2.INTER_NEAREST, 4)
        bands = ex.submit(S2.on, view, cv2.INTER_LINEAR, 6)
        seasons = ex.submit(SEASONS.on, view, cv2.INTER_LINEAR, 4)
        dem, trees, world, bands, seasons = (q.result() for q in (dem, trees, world, bands, seasons))
    dem = np.zeros(high.shape, "f4") if dem is None else dem.astype("f4")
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
    kind, level = wet.surface(S, at, at)
    G = land_height.shore(G, dist, np.where(np.abs(dist) < 1000, level, np.nan), kind)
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
    K = cover.classify(world[inner, inner], bands, seasons, crops, S.drawn.on(view), dist10, sea10, slope, high10, level10)
    P = painted(S, bands, view, dist10)
    sizes = {}
    for a in range(size):
        for b in range(size):
            A, B = A0 + a, B0 + b
            if only and (A, B) not in only:
                continue
            sizes[A, B] = tile(A, B, G, level, kind, dist, wet, K, P, (MARGIN // 2 + 1024 * b, MARGIN // 2 + 1024 * a), (edge + FINE * b, edge + FINE * a))
    return sizes


def tile(A, B, G, level, kind, dist, wet, K, P, h0, f0):
    x0, y0 = corner(A, B)
    s = (slice(h0[0], h0[0] + 1025), slice(h0[1], h0[1] + 1025))
    h = G[s]
    q = metres(h)
    # Heights every 39 m, in steps of 5 cm, of 20 cm in steep country; in between only what differs from an even curve by more than 0.2 m
    gy, gx = np.gradient(h, H)
    c = q[::2, ::2]
    c = np.where(np.hypot(gx, gy)[::2, ::2] > 0.12, (c + 2) // 4 * 4, c)
    more = np.round((q - finer(c)) / ROUGH).astype("i4")
    more[::2, ::2] = 0
    more[0], more[-1], more[:, 0], more[:, -1] = 0, 0, 0, 0
    steep = np.percentile(np.abs(more), 99) > 1.5
    t = (slice(s[0].start, s[0].stop, 2), slice(s[1].start, s[1].stop, 2))
    near = np.abs(dist[t]) < LEVEL_REACH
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
    c = P[f0[0] : f0[0] + FINE, f0[1] : f0[1] + FINE][::-1]
    path = OUT / "c" / f"{A}_{B}.webp"
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_name(f".{path.name}.{os.getpid()}")
    Image.fromarray(c).save(part, "WEBP", quality=66, method=4)
    part.rename(path)
    return size, path.stat().st_size


# ---- what there is ----
CREDITS = [
    "Heights: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. Buildings and trees taken off, changed",
    "Pictures: contains modified Copernicus Sentinel data (2021) processed by the ESA WorldCover consortium (CC BY 4.0)",
    "Land cover: © ESA WorldCover project / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium (CC BY 4.0)",
    "Shores, beaches, orchards: © OpenStreetMap contributors, Overture Maps Foundation (ODbL)",
    "Height of the woods: Potapov et al. 2021, GLAD, University of Maryland (CC BY 4.0)",
    "Crop maps (CC BY 4.0): oil palm and coconut by Descals et al., rice by Sun et al., rubber by Ahrends et al.",
]


def index():
    names = lambda folder, end: sorted((p.stem for p in (OUT / folder).glob(f"*{end}") if p.name[0] != "."), key=lambda n: [int(v) for v in n.split("_")])
    v = {"version": 1, "tiles": names("c", ".webp"), "wide": names("mc", ".webp"), "far": (OUT / "far.webp").exists(), "credits": CREDITS}
    part = OUT / f".index.{os.getpid()}"
    part.write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    part.rename(OUT / "index.json")
    return v


# ---- running ----
SHARED = None


def work(job):
    global SHARED
    cv2.setNumThreads(1)
    if SHARED is None:
        SHARED = Shared()
    t = time.time()
    return job, square(SHARED, *job), time.time() - t


def tiles(names, processes=int(os.environ.get("LAND_PROCESSES", 1))):
    todo = {tuple(map(int, n.split(","))) for n in names} if names else {t for t in wanted() if not (OUT / "c" / f"{t[0]}_{t[1]}.webp").exists()}
    jobs = {}
    for A, B in todo:
        jobs.setdefault((A // 2 * 2, B // 2 * 2, 2), set()).add((A, B))
    say(f"{len(todo)} tiles in {len(jobs)} squares")
    done, size = 0, [0, 0]
    with ProcessPoolExecutor(processes, max_tasks_per_child=40) as ex:
        waiting = [ex.submit(work, (*j, only)) for j, only in sorted(jobs.items(), key=lambda q: (q[0][1], q[0][0]))]
        for f in as_completed(waiting):
            job, sizes, took = f.result()
            done += 1
            for a, b in sizes.values():
                size[0] += a
                size[1] += b
            say(f"{done}/{len(jobs)} square {job[0]},{job[1]}: {took:.0f} s;", " ".join(f"{a // 1000}+{b // 1000}" for a, b in sizes.values()), f"kB; {sum(size) / 1e6:.0f} MB so far")
            if done % 10 == 0:
                index()
    index()


if __name__ == "__main__":
    what, *names = sys.argv[1:] or ["help"]
    if what == "water":
        water.save(water.run(WORK / "src", (-385000, -945000, 595000, 790000), say), WORK / "water.pickle")
    elif what == "light":
        land_light.run(WORK / "light.npz", say)
    elif what == "tiles":
        tiles(names)
    else:
        print(__doc__)
