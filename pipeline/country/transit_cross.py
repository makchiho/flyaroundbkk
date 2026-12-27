#!/usr/bin/env python3
"""Where roads cross the railways on the level: transit_cross.py LINES.json js/th/transit/data/cross.json

LINES.json comes from transit_cross.mjs. COUNTRY_WORK (map_base.py) keeps the lists of row groups of Overture Maps. The map has no kind of
its own for level crossings: a road that meets the track without a bridge or a tunnel is one. For the whole country only the columns are read
that say where a road lies; the roads themselves only beside the track.
Written: { line: [[metres along the line, angle of the road to it in degrees 0..180, width in metres, rank 0 path .. 5 main road], ...] }"""

import json
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq
import shapely
from map_base import lonlat, metres
from map_fetch import groups, s3

# class -> [rank, metres of asphalt]
KIND = {
    "motorway": [5, 10], "trunk": [5, 10], "primary": [5, 9], "secondary": [4, 7.5], "tertiary": [3, 6.5], "unclassified": [2, 5],
    "residential": [2, 5], "living_street": [2, 4], "unknown": [1, 4], "service": [1, 4], "track": [1, 3.2],
    "path": [0, 1.4], "footway": [0, 1.4], "pedestrian": [0, 2.4], "cycleway": [0, 2],
}  # fmt: skip
runs = json.load(open(sys.argv[1]))
rails = [shapely.LineString(r["P"]) for r in runs if len(r["P"]) > 1]
runs = [r for r in runs if len(r["P"]) > 1]
# the track in degrees, in pieces of half a kilometre
bits = []
for r in runs:
    P = np.array(r["P"])
    g = np.column_stack(lonlat(P[:, 0], P[:, 1]))
    bits += [shapely.LineString(g[i : i + 51]) for i in range(0, len(g) - 1, 50) if len(g[i : i + 51]) > 1]
tree = shapely.STRtree(bits)


def roads(job):
    path, k, w, s, e, n, _ = job
    if not len(tree.query(shapely.box(w, s, e, n))):
        return None
    f = pq.ParquetFile(path, filesystem=s3(), pre_buffer=True)
    b = f.read_row_group(k, columns=["bbox"], use_threads=False)["bbox"].combine_chunks()
    q = [pc.struct_field(b, c).to_numpy() for c in ("xmin", "ymin", "xmax", "ymax")]
    hit = np.unique(tree.query(shapely.box(*q), predicate="intersects")[0])
    if not len(hit):
        return None
    t = f.read_row_group(k, columns=["subtype", "class", "geometry", "level_rules"], use_threads=False).take(hit)
    return t.filter(pc.equal(t["subtype"], "road"))


jobs = groups("transportation", "segment")
with ThreadPoolExecutor(6) as ex:
    parts = [t for t in ex.map(roads, jobs) if t is not None and t.num_rows]
R = pa.concat_tables(parts, promote_options="permissive")
print(len(R), "roads near the track", flush=True)
rt = shapely.STRtree(rails)
found = {}
for wkb, c, levels in zip(R["geometry"].to_pylist(), R["class"].to_pylist(), R["level_rules"].to_pylist()):
    if c not in KIND:
        continue
    line = shapely.LineString(metres(shapely.get_coordinates(shapely.from_wkb(wkb))))
    for i in rt.query(line, predicate="intersects"):
        for p in shapely.get_parts(shapely.intersection(line, rails[i])):
            if p.geom_type != "Point":
                continue
            at = line.project(p)
            t = at / line.length
            if any(q["value"] and (not q["between"] or q["between"][0] - 1e-3 <= t <= q["between"][1] + 1e-3) for q in levels or []):
                continue
            a, b = (line.interpolate(max(0, min(line.length, at + d))) for d in (-6, 6))
            s = rails[i].project(p)
            u, v = (rails[i].interpolate(max(0, min(rails[i].length, s + d))) for d in (-6, 6))
            turn = np.degrees(np.arctan2(b.y - a.y, b.x - a.x) - np.arctan2(v.y - u.y, v.x - u.x)) % 180
            if 20 < turn < 160:
                found.setdefault(runs[i]["id"], []).append([round(runs[i]["s"] + s, 1), round(turn), KIND[c][1], KIND[c][0]])
# where the game's own map has no such road, barriers would stand in the open country: line, from, to
NOT = [("north", 637500, 637560)]
# two carriageways, or a road and the footpath beside it, are one crossing
out = {}
for k, L in found.items():
    L.sort()
    J = []
    for s, a, w, r in L:
        if any(k == n and lo < s < hi for n, lo, hi in NOT):
            continue
        q = J[-1] if J else None
        if q and s - w / 2 < q[0] + q[2] / 2 + 3:
            lo, hi = min(q[0] - q[2] / 2, s - w / 2), max(q[0] + q[2] / 2, s + w / 2)
            J[-1] = [round((lo + hi) / 2, 1), q[1] if q[3] >= r else a, round(hi - lo, 1), max(q[3], r)]
        else:
            J.append([s, a, w, r])
    out[k] = J
    print(k, len(J), "by rank", [sum(q[3] == n for q in J) for n in range(6)])
json.dump(out, open(sys.argv[2], "w"), separators=(",", ":"))
