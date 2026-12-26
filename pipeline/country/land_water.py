"""Water of the whole country, once, before the tiles: every outline with its kind and the height of its surface.

Outlines come from the map (Overture). Rivers and canals that the map draws as a line only get a usual width. Heights come from the
Copernicus model, which levels lakes and lets large rivers fall steadily; for small rivers the lowest ground beside them is taken and made
to run downhill along the network. The result is one file, water.npz, that every tile reads."""

import json
import pickle
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np
import pyarrow.parquet as pq
import shapely
from scipy import sparse
from scipy.sparse.linalg import cg

import land_light
from land_cover import fill, outlines
from land_sources import COVER, DEM, SPARE, TILE, WATERMASK, Grid, corner, to_country

SEA, RIVER, LAKE, CANAL, POND = 1, 2, 3, 4, 5  # kinds of water in the files
KINDS = {"ocean": SEA, "river": RIVER, "stream": RIVER, "canal": CANAL, "lake": LAKE, "reservoir": LAKE, "pond": POND, "water": POND, "human_made": POND}
WIDTH = {"river": 14, "canal": 9}
LEFT_OUT = {"swimming_pool", "wastewater", "reflecting_pool", "fountain", "basin_dry", "bay", "shoal", "strait", "cape", "water_storage"}


def load(folder, box):
    """Outlines (country metres, shapely) with kind; lines of rivers and canals with width."""
    t = pq.read_table(folder / "water.parquet", columns=["geometry", "subtype", "class", "source_tags", "is_intermittent"])
    geo = shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False))
    sub, cls = np.array(t["subtype"].to_pylist(), object), np.array(t["class"].to_pylist(), object)
    geo = shapely.transform(geo, to_country)
    kind = np.array([KINDS.get(s, 0) for s in sub], "u1")
    kind[np.isin(cls, ["tidal_channel"])] = RIVER
    kind[np.isin(cls, ["moat"])] = POND  # stands still, whatever canal is near
    kind[(sub == "reservoir") & (cls == "basin")] = POND
    type_, area = shapely.get_type_id(geo), shapely.area(geo)
    ok = (kind > 0) & ~np.isin(cls, list(LEFT_OUT)) & shapely.intersects(geo, shapely.box(*box))
    flat = ok & np.isin(type_, (3, 6)) & (area > 150)
    line = ok & (type_ == 1) & np.isin(cls, ("river", "canal")) & (shapely.length(geo) > 60)
    width = np.array([WIDTH.get(c, 0) for c in cls], "f4")
    for i in np.nonzero(line)[0]:
        tags = dict(t["source_tags"][int(i)].as_py() or {})
        if tags.get("tunnel") not in (None, "no") or tags.get("covered") == "yes":
            line[i] = False
        try:
            width[i] = np.clip(float(tags["width"].replace("m", "").replace(",", ".")), 6, 60)
        except (KeyError, ValueError, AttributeError):
            pass
    return shapely.make_valid(geo[flat]), kind[flat], geo[line], kind[line], width[line]


class Heights:
    """Copernicus heights and its water mask at any points, whole degrees at a time."""

    def __init__(self):
        from land_sources import LONLAT, ORIGIN

        self.lonlat = lambda xy: LONLAT.transform(xy[:, 0] + ORIGIN[0], xy[:, 1] + ORIGIN[1])

    def by_square(self, xy):
        """Yields (indices, columns, rows, heights, mask, metres of a pixel) for each degree the points lie in."""
        lon, lat = self.lonlat(xy)
        key = np.floor(lon).astype(int) * 1000 + np.floor(lat).astype(int)
        squares = np.unique(key)

        def fetch(k):
            x, y = int(k) // 1000, int(k) % 1000
            pad = 0.004
            h, px, py = DEM.window(x - pad, y - pad, x + 1 + pad, y + 1 + pad, 4)
            m, mx, my = WATERMASK.window(x - pad, y - pad, x + 1 + pad, y + 1 + pad, 4)
            return k, h, px, py, m

        with ThreadPoolExecutor(2) as ex:
            for k, h, px, py, m in ex.map(fetch, squares):
                at = np.nonzero(key == k)[0]
                if h is None:
                    continue
                c = (lon[at] + DEM.shift) * DEM.per - px - 0.5
                r = (-lat[at] + DEM.shift) * DEM.per - py - 0.5
                yield at, c, r, h[0], m[0] if m is not None else np.ones_like(h[0], "u1")


def around(reach):
    """Offsets of the pixels within so many pixels."""
    n = int(np.ceil(reach))
    y, x = np.mgrid[-n : n + 1, -n : n + 1]
    ok = x * x + y * y <= reach * reach
    return y[ok], x[ok]


def sample(xy, heights, reach=2.3):
    """At every point: height of large water in the model's own mask (NaN if none near) and the lowest ground near it."""
    wet, low = np.full(len(xy), np.nan, "f4"), np.full(len(xy), np.nan, "f4")
    dy, dx = around(reach)
    for at, c, r, h, m in heights.by_square(xy):
        for part in np.array_split(np.arange(len(at)), max(1, len(at) // 200000)):
            i = np.clip(np.round(r[part])[:, None].astype(int) + dy, 0, h.shape[0] - 1)
            j = np.clip(np.round(c[part])[:, None].astype(int) + dx, 0, h.shape[1] - 1)
            v, w = h[i, j], m[i, j] > 0
            low[at[part]] = np.partition(v, len(dy) // 8, 1)[:, len(dy) // 8]
            some = w.sum(1) >= 3
            q = np.where(w, v, np.nan)[some]
            wet[at[part][some]] = np.nanmedian(q, 1)
    return wet, low


def network(lines, kind, wet, low, first, xy):
    """Surface along rivers and canals: downhill for rivers, even for canals. first: index of each line's first point."""
    own = np.where(np.isfinite(wet), wet, low - 1.0)
    own = np.where(np.isfinite(own), own, 0)
    sure = np.where(np.isfinite(wet), 6.0, 1.0)
    # points shared by several lines are one node
    key = np.round(xy * 4).astype("i8")
    _, node = np.unique(key[:, 0] * 10**9 + key[:, 1], return_inverse=True)
    n = node.max() + 1
    total = np.bincount(node, sure, n)
    level = np.bincount(node, sure * own, n) / total
    river = np.zeros(n, bool)
    down, up = defaultdict(list), defaultdict(list)
    A, B = [], []
    for k, (a, b) in enumerate(zip(first[:-1], first[1:])):
        p = node[a:b]
        if kind[k] == RIVER:
            river[p] = True
            q = max(1, len(p) // 5)
            if level[p[-q:]].mean() > level[p[:q]].mean() + 2:
                p = p[::-1]  # drawn against the stream
            for u, v in zip(p[:-1].tolist(), p[1:].tolist()):
                if u != v:
                    down[u].append(v)
                    up[v].append(u)
        A.append(p[:-1])
        B.append(p[1:])
    # smooth along the network first: the model's noise is about a metre
    A, B = np.concatenate(A), np.concatenate(B)
    level = relax(level, total, A, B, 12.0)

    def spread(order, ways):
        out, seen = level.copy(), np.zeros(n, bool)
        for s in order:
            if seen[s] or not river[s]:
                continue
            stack, value = [int(s)], level[s]
            seen[s] = True
            while stack:
                u = stack.pop()
                out[u] = value
                for v in ways.get(u, ()):
                    if not seen[v]:
                        seen[v] = True
                        stack.append(v)
        return out

    order = np.argsort(level, kind="stable")
    carved, filled = spread(order, down), spread(order[::-1], up)
    even = 0.65 * carved + 0.35 * filled
    level = np.where(river & (np.abs(even - level) < 9), even, level)
    level = relax(level, np.full(n, 3.0), A, B, 6.0)
    return level[node]


def relax(level, weight, A, B, stiff):
    n = len(level)
    o = np.full(len(A), stiff)
    W = sparse.coo_matrix((np.concatenate([o, o]), (np.concatenate([A, B]), np.concatenate([B, A]))), (n, n)).tocsr()
    L = sparse.diags(np.asarray(W.sum(1)).ravel() + weight) - W
    x, _ = cg(L, weight * level, x0=level, rtol=1e-6, maxiter=400)
    return x


def run(folder, box, say):
    shapes, kind, lines, line_kind, width = load(folder, box)
    say(f"{len(shapes):,} outlines, {len(lines):,} lines")
    heights = Heights()
    # a point about every 60 m along the lines, corners kept
    dense = shapely.segmentize(lines, 60)
    xy, of = shapely.get_coordinates(dense, return_index=True)
    first = np.concatenate([[0], np.cumsum(np.bincount(of, minlength=len(lines)))])
    wet, low = sample(xy, heights)
    say(f"heights along the lines: {len(xy):,} points, {np.isfinite(wet).mean() * 100:.0f} % on water the model knows")
    along = network(lines, line_kind, wet, low, first, xy)
    # standing water: one height each, from up to 60 points on its shore and 40 within
    parts, owner = [], []
    for i, g in enumerate(shapes):
        if kind[i] in (SEA,):
            continue
        ring = g.boundary
        n = int(np.clip(ring.length / 40, 6, 60))
        p = shapely.get_coordinates(shapely.line_interpolate_point(ring, np.linspace(0, 1, n, endpoint=False), normalized=True))
        q = shapely.get_coordinates(shapely.point_on_surface(g))
        parts.append(np.concatenate([p, q]))
        owner.append(np.full(len(p) + 1, i))
    P, owner = np.concatenate(parts), np.concatenate(owner)
    wet, low = sample(P, heights, 1.6)
    say(f"heights of standing water: {len(P):,} points")
    level = np.zeros(len(shapes), "f4")
    order = np.argsort(owner, kind="stable")
    cuts = np.nonzero(np.diff(owner[order]))[0] + 1
    for part in np.split(order, cuts):
        i = owner[part[0]]
        w, v = wet[part], low[part]
        w = w[np.isfinite(w)]
        v = v[np.isfinite(v)]
        if len(w) >= max(3, 0.3 * len(part)):
            level[i] = np.median(w)
        elif len(v):
            level[i] = np.percentile(v, 30) - 0.8
    return dict(shapes=shapes, kind=kind, level=level, lines=lines, line_kind=line_kind, width=width, xy=xy.astype("f4"), along=along.astype("f4"), of=of)


def islands(result, folder, light, tiles, say):
    """Islands that the map has under water: drawn, but not cut out of the sea, or missing altogether while the satellite sees woods."""
    shapes, kind = result["shapes"], result["kind"]
    t = pq.read_table(folder / "land.parquet", columns=["geometry", "class"])
    g = shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False))
    g = g[np.isin(np.array(t["class"].to_pylist(), object), ("land", "island", "islet", "rock")) & np.isin(shapely.get_type_id(g), (3, 6))]
    g = shapely.make_valid(shapely.transform(g, to_country))
    sea = np.nonzero(kind == SEA)[0]

    def cut(add):
        i, j = shapely.STRtree(shapes[sea]).query(add, predicate="intersects")
        for q in np.unique(j):
            shapes[sea[q]] = shapely.difference(shapes[sea[q]], shapely.union_all(add[i[j == q]]))

    i, j = shapely.STRtree(shapes[sea]).query(g, predicate="intersects")
    under = np.bincount(i, shapely.area(shapely.intersection(g[i], shapes[sea[j]])), len(g)) / np.maximum(shapely.area(g), 1)
    cut(g[under > 0.5])
    say(f"{(under > 0.5).sum()} islands of the map were under water")
    # the others: on the small picture of the country first, then their outlines at 10 m
    seen = np.load(light)["cover"]
    west, south, step = *land_light.BOX[:2], land_light.STEP
    whole = Grid(west + step / 2, south + step / 2, step, *seen.shape)
    m = np.zeros(seen.shape, "u1")
    for s in shapes[sea]:
        fill(m, s, 1, whole)
    lost = cv2.erode(((m > 0) & ~np.isin(seen, (0, 80))).astype("u1"), np.ones((3, 3), "u1"))
    n, label, stats, _ = cv2.connectedComponentsWithStats(cv2.dilate(lost, np.ones((9, 9), "u1")), connectivity=8)
    at = np.array([corner(A, B) for A, B in tiles])
    tree, found = shapely.STRtree(shapely.box(*at.T, *(at + TILE).T)), []
    for x, y, w, h, _ in stats[1:]:
        box = np.array([west + x * step, south + y * step, west + (x + w) * step, south + (y + h) * step])
        if not len(tree.query(shapely.box(*box), predicate="intersects")):
            continue
        fine = Grid(box[0] + 5, box[1] + 5, 10, int(h * step / 10), int(w * step / 10))
        land = COVER.on(fine, cv2.INTER_NEAREST)
        if land is None:
            continue
        land, wet = (~np.isin(land, (0, 80))).astype("u1"), np.zeros(fine.shape, "u1")
        for s in shapes[sea[shapely.intersects(shapes[sea], shapely.box(*box))]]:
            fill(wet, s, 1, fine)
        core = cv2.erode(land & wet, np.ones((25, 25), "u1"))
        grown = cv2.dilate(core, np.ones((61, 61), "u1")) & land  # up to the shore, and a little onto the land it touches
        p = outlines(grown > 0, fine, 400, 40000)
        found += list(p)
        say(f"land in the sea at {box[:2].round()}: {shapely.area(p).sum() / 1e4:.0f} ha")
    if found:
        cut(np.array(found, object))
    p, of = shapely.get_parts(shapes, return_index=True)
    ok = (shapely.get_type_id(p) == 3) & (shapely.area(p) > 150)
    shapes, kind = p[ok], kind[of[ok]]
    return result | dict(shapes=shapes, kind=kind, level=result["level"][of[ok]], spare=in_pieces(shapes[kind == SEA], tree, say))


def in_pieces(sea, tree, say):
    """Islands of which the height model has only parts, while the second model has them whole."""
    islands = [h for h in (shapely.Polygon(r) for s in sea for r in s.interiors) if 15000 < h.area < 3e7 and len(tree.query(h, predicate="intersects"))]

    def shares(h):
        b = np.array(h.bounds)
        g = Grid(b[0] - 100, b[1] - 100, 20, int((b[3] - b[1] + 200) / 20), int((b[2] - b[0] + 200) / 20))
        inside = np.zeros(g.shape, "u1")
        fill(inside, h, 1, g)
        core = cv2.erode(inside, np.ones((5, 5), "u1")) > 0
        core = core if core.sum() > 3 else inside > 0
        first = DEM.on(g, threads=1)
        there = 0 if first is None or not core.any() else (first[core] > 2.5).mean()
        if there > 0.85 or not core.any():
            return there, 0, 0
        second = SPARE.on(g, threads=1)
        return there, *((0, 0) if second is None else ((second[core] > 2.5).mean(), np.percentile(second[core], 95)))

    out = []
    with ThreadPoolExecutor(12) as ex:
        for h, (first, second, top) in zip(islands, ex.map(shares, islands)):
            if second > first + 0.12 and top > 12:
                out.append(h)
                say(f"island of {h.area / 1e4:.1f} ha at {np.round(h.bounds[:2])}: the height model has {first:.2f} of it, the second one {second:.2f}, up to {top:.0f} m")
    say(f"{len(out)} of {len(islands)} islands take their heights from the second model")
    return np.array(out, object)


def save(result, path):
    with open(path, "wb") as f:
        pickle.dump({k: shapely.to_wkb(v) if v.dtype == object else v for k, v in result.items()}, f, protocol=5)


def read(path):
    with open(path, "rb") as f:
        r = pickle.load(f)
    return {k: shapely.from_wkb(v) if v.dtype == object else v for k, v in r.items()}


if __name__ == "__main__":
    import sys
    import time
    from pathlib import Path

    t0 = time.time()
    work = Path(sys.argv[1])
    say = lambda *a: print(f"[{time.time() - t0:5.0f} s]", *a, flush=True)
    r = run(work / "src", (-385000, -945000, 595000, 790000), say)
    save(r, work / "water.pickle")
    say("done")
