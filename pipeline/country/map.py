#!/usr/bin/env python3
"""Buildings, roads, rail and trees of all of Thailand as tiles (th/map/). Works on blocks of 40 km, one after the other, and goes on where it
stopped: python pipeline/country/map.py [--blocks=I_J,I_J] [--jobs 2] [--again]"""

import argparse
import json
import os
import sys
import time
import traceback
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import shapely

sys.path.insert(0, str(Path(__file__).resolve().parent))
import map_base as base
from map_base import BLOCK, OUT, WORK, box_of, country, degrees, lonlat, metres, say, square, write_json

VERSION = 1
CREDITS = [
    "Buildings, roads and places: © OpenStreetMap contributors, Microsoft, Google, Overture Maps Foundation (ODbL)",
    "Building heights: Google Open Buildings 2.5D Temporal (CC BY 4.0)",
    "Roof colours: ESA WorldCover project 2021, contains modified Copernicus Sentinel data (CC BY 4.0)",
    "Trees in towns: canopy height by Meta and the World Resources Institute (CC BY 4.0)",
]
DONE = WORK / "blocks"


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


def inside(x, y):
    """Which points lie in Thailand, or within some 300 m of it: a border town keeps the houses on the river bank."""
    if not len(x):
        return np.zeros(0, bool)
    lon, lat = lonlat(x, y)
    return shapely.contains_xy(country(), lon, lat)


def land_of(box):
    """Grounds of temples, schools, factories; temples and petrol stations known as points only."""
    import pyarrow as pa
    from map_fetch import batches

    w, s, e, n = degrees(box, 300)
    want = {"religious": "temple", "school": "school", "college": "school", "university": "school", "industrial": "industrial", "greenhouse_horticulture": "greenhouse"}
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
        D = houses.rows_of_houses(houses.dress(B, I, J, L, land, spots), np.random.default_rng(I * 1000 + J + 100000))
    else:
        D = {k: np.zeros(0) for k in ("x", "y", "l", "w", "a", "h", "base")} | {"kind": np.zeros(0, int), "rgb": np.zeros((0, 3)), "poly": np.zeros(0, bool), "geo": np.zeros(0, object)}
    t3 = time.time()
    T = trees.trees(box, D, L)
    far.keep(I, J, D, L)
    t4 = time.time()
    found = tiles.tiles(I, J, D, L, T)
    state = {}
    for A in (I * 2, I * 2 + 1):
        for K in (J * 2, J * 2 + 1):
            q = tiles.pack(A, K, found)
            if q:
                state[f"{A}_{K}"] = q
    state = {"version": VERSION, "land": state, "buildings": len(D["x"]), "roads": len(L), "trees": len(T)}
    write_json(DONE / f"{I}_{J}.json", state)
    mb = sum(q[2] for q in state["land"].values()) / 1e6
    say(f"block {I}_{J}: {len(D['x']):,} buildings, {len(L):,} roads, {len(T):,} trees, {mb:.2f} MB; roads {t1 - t:.0f} s, outlines {t2 - t1:.0f}, heights and kinds {t3 - t2:.0f}, trees {t4 - t3:.0f}, tiles {time.time() - t4:.0f}")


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
    os.nice(5)
    try:
        block(*q)
        return q, None
    except Exception:
        return q, traceback.format_exc()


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
            todo = [q for q in todo if not (DONE / f"{q[0]}_{q[1]}.json").exists()]
        say(f"{len(todo)} blocks to do")
        with ProcessPoolExecutor(a.jobs, max_tasks_per_child=12) as ex:
            for k, (q, err) in enumerate(ex.map(one, todo)):
                if err:
                    say(f"block {q[0]}_{q[1]} failed:\n{err}")
                if k % 10 == 9:
                    index()
    index()


if __name__ == "__main__":
    main()
