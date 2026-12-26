#!/usr/bin/env python3
"""Buildings, roads, rail and trees of all of Thailand as tiles (th/map/). Works on blocks of 40 km, one after the other, and goes on where it
stopped: python pipeline/country/map.py [--blocks=I_J,I_J] [--jobs 2] [--again]"""

import argparse
import ctypes
import gc
import json
import os
import sys
import time
import traceback
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path

import numpy as np
import shapely

sys.path.insert(0, str(Path(__file__).resolve().parent))
import map_base as base
from map_base import BLOCK, OUT, TILE, WORK, box_of, country, degrees, lonlat, metres, say, square, write_json

VERSION = 7
CREDITS = [
    "Buildings, roads and places: © OpenStreetMap contributors, Microsoft, Google, Overture Maps Foundation (ODbL)",
    "Building heights: Google Open Buildings 2.5D Temporal (CC BY 4.0)",
    "Roof colours: ESA WorldCover project 2021, contains modified Copernicus Sentinel data (CC BY 4.0)",
    "Trees in towns: canopy height by Meta and the World Resources Institute (CC BY 4.0)",
]
DONE = WORK / "blocks"
TOGETHER, ENOUGH = 3, 300000  # blocks at once in a process, and houses in them


def blocks():
    """All blocks that touch the country."""
    out = []
    w, s, e, n = country().bounds
    lon, lat = np.meshgrid(np.linspace(w, e, 40), np.linspace(s, n, 40))
    x, y = metres(np.column_stack([lon.ravel(), lat.ravel()])).T
    (i0, j0), (i1, j1) = (square(f(x), f(y), BLOCK) for f in (np.min, np.max))
    for i in range(i0, i1 + 1):
        for j in range(j0, j1 + 1):
            b = box_of(i, j, BLOCK)
            t = np.linspace(0, 1, 5)
            X, Y = np.concatenate([b[0] + (b[2] - b[0]) * t, np.full(5, b[2]), b[2] - (b[2] - b[0]) * t, np.full(5, b[0])]), 0
            Y = np.concatenate([np.full(5, b[1]), b[1] + (b[3] - b[1]) * t, np.full(5, b[3]), b[3] - (b[3] - b[1]) * t])
            if shapely.intersects(country(), shapely.polygons(np.column_stack(lonlat(X, Y)))):
                out.append((i, j))
    return out


# Places people want to see first, each with its 3 x 3 map tiles
FIRST = [
    (100.5605, 14.35), (100.614, 14.803), (99.703, 17.018), (99.5036, 14.0407), (99.1432, 14.3674), (100.0601, 13.8197), (102.9403, 14.5319), (102.4938, 15.221),
    (102.8343, 16.415), (104.78, 17.405), (104.7239, 16.9427), (99.80, 19.88), (100.083, 20.3525), (97.9675, 19.2985), (100.7715, 18.7746), (99.495, 18.29),
    (99.389, 18.2173), (98.4866, 18.5881), (99.9594, 13.5195), (99.9995, 13.4075), (100.8785, 12.9355), (99.9547, 12.5673), (100.05, 9.53), (98.90, 8.07),
    (98.838, 8.01), (98.77, 7.71), (98.502, 8.305), (98.389, 7.885), (98.298, 8.202), (101.0509, 16.7903), (98.9865, 18.7885),
]  # fmt: skip
# then other cities and sights, then the rest
CITIES = [
    (100.95, 13.6), (100.57, 14.1), (98.44, 19.36), (98.25, 19.56), (102.09, 14.97), (101.35, 14.53), (102.79, 17.41), (104.86, 15.23), (100.47, 7.01), (100.61, 7.2),
    (99.70, 17.43), (100.26, 16.82), (102.31, 12.06), (99.96, 8.43), (103.1, 14.99), (99.0, 9.95), (100.35, 13.0), (102.74, 17.88), (99.33, 9.14), (102.12, 12.61),
]  # fmt: skip


def ordered(todo):
    """Bundles of blocks in the order of their importance. A process does a bundle at once, one thread for each block, because small blocks
    mostly wait for the network; a big block is a bundle of its own, so the memory needed stays that of one big block."""
    tier = {}
    for rank, places in ((3, CITIES), (1, FIRST)):
        for x, y in metres(np.array(places)):
            for i in (0, -1, 1):
                for j in (0, -1, 1):
                    a, b = (int((v + o) // TILE + k) * TILE - o + TILE / 2 for v, o, k in ((x, 25500, i), (y, 30000, j)))
                    q = tuple(int(v) for v in square(a, b, BLOCK))
                    tier[q] = min(tier.get(q, 9), rank + (i != 0 or j != 0))
    f = WORK / "blocks.json"  # houses in each block, from the list of what the big files hold
    if not f.exists():
        from map_fetch import counted

        write_json(f, {f"{i}_{j}": counted("buildings", "building", degrees(box_of(i, j, BLOCK))) for i, j in blocks()})
    many = json.loads(f.read_text())
    size = lambda q: many.get(f"{q[0]}_{q[1]}", 0)
    out = []
    # among the first the small ones go ahead: many places are there soon
    for q in sorted(todo, key=lambda q: (tier.get(q, 9), size(q) if tier.get(q, 9) < 3 else -size(q))):
        if out and len(out[-1]) < TOGETHER and sum(map(size, out[-1])) + size(q) < ENOUGH:
            out[-1].append(q)
        else:
            out.append([q])
    return out


def done(q):
    """Whether a block was finished by this version of the program."""
    f = DONE / f"{q[0]}_{q[1]}.json"
    return f.exists() and json.loads(f.read_text())["version"] == VERSION


def inside(x, y):
    """Which points lie in Thailand or on its waters."""
    if not len(x):
        return np.zeros(0, bool)
    lon, lat = lonlat(x, y)
    return shapely.contains_xy(country(sea=True), lon, lat)


def land_of(box):
    """Grounds of temples, schools, factories; temples and petrol stations known as points only."""
    import pyarrow as pa
    from map_fetch import batches

    w, s, e, n = degrees(box, 300)
    want = {"religious": "temple", "school": "school", "college": "school", "university": "school", "kindergarten": "school", "industrial": "industrial"}
    want |= {"greenhouse_horticulture": "greenhouse", "hospital": "hospital", "clinic": "hospital", "resort": "hotel", "retail": "shop", "commercial": "shop"}
    land, spots = {k: [] for k in set(want.values())}, {"temple": [], "fuel": []}
    for t in batches("base", "land_use", (w - 0.1, s - 0.1, e, n), ["names", "class", "geometry"]):
        for c, g in zip(t["class"].to_pylist(), t["geometry"].to_pylist()):
            if c in want:
                land[want[c]].append(shapely.transform(shapely.from_wkb(g), metres))
    for t in batches("places", "place", (w, s, e, n), ["names", "basic_category", "confidence", "geometry"]):
        for q, c, sure, g in zip(t["names"].to_pylist(), t["basic_category"].to_pylist(), t["confidence"].to_pylist(), t["geometry"].to_pylist()):
            name = (q or {}).get("primary") or ""
            if c == "buddhist_place_of_worship" and sure > 0.6 and (name.startswith("วัด") or name.lower().startswith("wat ")):
                spots["temple"].append(shapely.from_wkb(g))
            elif c == "gas_station" and sure > 0.5:
                spots["fuel"].append(shapely.from_wkb(g))
    spots = {k: metres(shapely.get_coordinates(v)) if v else np.zeros((0, 2)) for k, v in spots.items()}
    if len(spots["temple"]) > 1:
        # the same temple is entered several times
        from scipy.cluster.hierarchy import fcluster, linkage

        c = fcluster(linkage(spots["temple"], "average"), 130, "distance")
        spots["temple"] = np.array([np.median(spots["temple"][c == k], 0) for k in np.unique(c)])
    return land, spots


def block(I, J):
    import map_buildings as houses
    import map_far as far
    import map_roads as roads
    import map_signs as signs
    import map_tiles as tiles
    import map_trees as trees

    t = time.time()
    box = box_of(I, J, BLOCK)
    L = roads.lines(I, J)
    if L:
        mid = np.array([r[3][len(r[3]) // 2] for r in L])
        L = [r for r, ok in zip(L, inside(*mid.T)) if ok]
    t1 = time.time()
    B = houses.read(I, J)
    if B is not None:
        ok = inside(B["box"][:, 0], B["box"][:, 1])
        B = {k: v[ok] for k, v in B.items()}
    t2 = time.time()
    if B is not None and len(B["area"]):
        land, spots = land_of(box)
        D = houses.dress(B, I, J, L, land, spots)
    else:
        D = {k: np.zeros(0) for k in ("x", "y", "l", "w", "a", "h", "base")} | {"kind": np.zeros(0, int), "use": np.zeros(0, int), "rgb": np.zeros((0, 3)), "poly": np.zeros(0, bool), "geo": np.zeros(0, object)}
    t3 = time.time()
    T = trees.trees(box, D, L)
    far.keep(I, J, D, L)
    t4 = time.time()
    S = [q for q in signs.signs(box, L) if inside(*np.array([q[:2]]).T)[0]]
    found = tiles.tiles(I, J, D, L, T, S)
    state = {}
    for A in (I * 2, I * 2 + 1):
        for K in (J * 2, J * 2 + 1):
            q = tiles.pack(A, K, found)
            if q:
                state[f"{A}_{K}"] = q
    state = {"version": VERSION, "land": state, "buildings": len(D["x"]), "roads": len(L), "trees": len(T), "points": len(S)}
    write_json(DONE / f"{I}_{J}.json", state)
    mb = sum(q[2] for q in state["land"].values()) / 1e6
    say(f"block {I}_{J}: {len(D['x']):,} buildings, {len(L):,} roads, {len(T):,} trees, {len(S):,} points, {mb:.2f} MB; roads {t1 - t:.0f} s, outlines {t2 - t1:.0f}, heights and kinds {t3 - t2:.0f}, trees {t4 - t3:.0f}, tiles {time.time() - t4:.0f}")


def index():
    """th/map/index.json from what the finished blocks say."""
    land, size, n = {}, 0, np.zeros(3, int)
    for f in sorted(DONE.glob("*.json")):
        s = json.loads(f.read_text())
        n += [s["buildings"], s["roads"], s["trees"]]
        for k, (mask, cut, b) in s["land"].items():
            land[k] = [mask, cut]
            size += b
    import map_far

    far = map_far.write() if any(map_far.STORE.glob("*.npz")) else []
    write_json(OUT / "map" / "index.json", {"version": VERSION, "release": base.RELEASE, "land": land, "far": far, "credits": CREDITS})
    say(f"index: {len(land)} land tiles, {sum(bin(m).count('1') for m, _ in land.values()):,} map tiles, {size / 1e6:.0f} MB; {n[0]:,} buildings, {n[1]:,} roads, {n[2]:,} trees")


def one(q):
    try:
        block(*q)
        return q, None
    except Exception:
        return q, traceback.format_exc()
    finally:
        import pyarrow as pa

        gc.collect()
        pa.default_memory_pool().release_unused()
        ctypes.CDLL(None).malloc_trim(0)


def bundle(qq):
    import map_ways

    map_ways.ways()  # once for all threads
    with ThreadPoolExecutor(len(qq)) as ex:
        return list(ex.map(one, qq))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--blocks", help="only these: --blocks=-4_14,0_0")
    p.add_argument("--jobs", type=int, default=2)
    p.add_argument("--again", action="store_true", help="also those that are done")
    p.add_argument("--index", action="store_true", help="only write the index")
    a = p.parse_args()
    DONE.mkdir(exist_ok=True)
    if not a.index:
        todo = [tuple(map(int, k.split("_"))) for k in a.blocks.split(",")] if a.blocks else blocks()
        if not a.again:
            todo = [q for q in todo if not done(q)]
        say(f"{len(todo)} blocks to do")
        there = lambda q: (DONE / f"{q[0]}_{q[1]}.json").exists()  # made by an older version: these wait until all others are there
        new = [] if a.blocks else ordered([q for q in todo if not there(q)])
        os.environ["MALLOC_ARENA_MAX"] = "2"  # for the processes started now: otherwise every thread keeps memory of its own
        with ProcessPoolExecutor(a.jobs, max_tasks_per_child=4) as ex:
            for k, found in enumerate(ex.map(bundle, [[q] for q in todo] if a.blocks else new + ordered([q for q in todo if there(q)]))):
                for q, err in found:
                    if err:
                        say(f"block {q[0]}_{q[1]} failed:\n{err}")
                if k % 5 == 4 or k < 12:
                    index()
    index()


if __name__ == "__main__":
    main()
