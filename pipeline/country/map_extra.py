#!/usr/bin/env python3
"""What is neither house nor road: runways, piers, dams, pylons and their lines, water towers, wind turbines, tanks ... by land tiles
(th/extra/A_B.png). python pipeline/country/map_extra.py  Layout: th/FORMAT.md, reader: js/land/extrafiles.js."""

import re
import sys
from collections import Counter
from pathlib import Path

import numpy as np
import shapely

sys.path.insert(0, str(Path(__file__).resolve().parent))
from map_base import LAND, OUT, country, lonlat, metres, names, raw_table, say, square, write_json, write_png
from map_fetch import EDGE, batches
from map_places import ROYAL
from net import packed, zigzag

KIND = dict(runway=1, taxiway=2, apron=3, helipad=4, pier=5, breakwater=6, dam=7, weir=8, power_tower=9, power_line=10, water_tower=11, communication_tower=12)
KIND |= dict(mobile_phone_tower=12, storage_tank=13, silo=14, generator=15, city_wall=17, cable_car=18, gondola=18, lighthouse=19, observation=20, gasometer=13, groyne=6, quay=5)
WIND, SUN = 15, 16  # a generator is one of these
WIDE = {1: 30, 2: 15, 4: 20, 5: 2.6, 6: 6, 7: 8, 8: 4, 17: 2.4, 13: 10, 14: 6}  # metres, where the map does not say
HIGH = {9: 30, 11: 18, 12: 42, 13: 9, 14: 14, 15: 90, 19: 14, 20: 14}
FORM = {0: 0, 1: 1, 3: 2, 4: 0, 5: 1, 6: 2}  # point, line, area


def value(tags, *keys):
    for k in keys:
        q = re.match(r"\d+(\.\d+)?", str(tags.get(k) or ""))
        if q:
            return float(q[0])
    return 0


def main():
    out, volts = {}, []
    columns = ["names", "class", "height", "source_tags", "geometry"]
    for t in batches("base", "infrastructure", EDGE, columns):
        c = np.array([v or "" for v in t["class"].to_pylist()])
        m = np.nonzero(np.isin(c, list(KIND)))[0]
        if not len(m):
            continue
        t = t.take(m)
        geo = shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False))
        ok = shapely.contains_xy(country(), *shapely.get_coordinates(shapely.point_on_surface(geo)).T) | np.isin(c[m], ("pier", "breakwater", "groyne", "runway"))
        for k, g, q, high, tags, here in zip(c[m], geo, t["names"].to_pylist(), t["height"].to_pylist(), t["source_tags"].to_pylist(), ok):
            if not here:
                continue
            what, tags = KIND[k], dict(tags or ())
            if k == "generator":
                source = tags.get("generator:source")
                if source not in ("wind", "solar"):
                    continue
                what = WIND if source == "wind" else SUN
            en, th = names(q)
            if ROYAL.search(en) or ROYAL.search(th):
                en = th = ""
            wide = value(tags, "width") or (45 if what == 1 and tags.get("surface") != "grass" and value(tags, "length") > 1800 else WIDE.get(what, 0))
            tall = high or value(tags, "height") or HIGH.get(what, 0)
            volt = value(tags, "voltage") / 1000 if what == 10 else 0
            for p in shapely.get_parts(g):
                form = FORM[shapely.get_type_id(p)]
                p = shapely.transform(shapely.simplify(p.exterior if form == 2 else p, 4e-6), metres)
                xy = shapely.get_coordinates(p)[: -1 if form == 2 else None]
                if what == 1 and form == 1 and not value(tags, "width"):
                    wide = 45 if shapely.length(p) > 1900 else 30
                if what == 10:
                    volts.append((p, volt))
                # long lines in pieces, each with the land tile its middle lies in
                step = 40 if what == 10 else 4000
                for i in range(0, max(len(xy) - (form == 1), 1), step):
                    q = xy[i : i + step + 1] if form == 1 else xy
                    out.setdefault(tuple(int(v) for v in square(*q[len(q) // 2], LAND)), []).append([what, form, wide, volt or tall, f"{en}|{th}" if en or th else "", q])
                    if form != 1:
                        break
    # pylons are as high as the line they carry needs
    tree = shapely.STRtree([p for p, _ in volts])
    carry = np.array([v for _, v in volts])
    for L in out.values():
        P = [r for r in L if r[0] == 9 and r[1] == 0]
        if P:
            i, j = tree.query(shapely.points([r[5][0] for r in P]), predicate="dwithin", distance=12)
            for a, b in zip(i, j):
                v = carry[b]
                P[a][3] = max(P[a][3] if P[a][3] != HIGH[9] else 0, 56 if v >= 400 else 42 if v >= 200 else 28 if v >= 100 else 22)
    total, seen = 0, Counter()
    for (A, B), L in out.items():
        L.sort(key=lambda r: (r[0], r[1]))
        text = {}
        xy = np.round(np.concatenate([r[5] for r in L]) * 10).astype("i8")
        data = dict(k=np.array([r[0] for r in L], "u1"), f=np.array([r[1] for r in L], "u1"), n=packed([len(r[5]) for r in L]))
        data |= dict(w=np.array([min(round(r[2] * 10), 65535) for r in L], "u2"), h=np.array([min(round(r[3] * 10), 65535) for r in L], "u2"))
        data |= dict(q=packed([text.setdefault(r[4], len(text) + 1) if r[4] else 0 for r in L]))
        data |= dict(x=packed(zigzag(np.diff(xy[:, 0], prepend=0))), y=packed(zigzag(np.diff(xy[:, 1], prepend=0))))
        total += write_png(OUT / "extra" / f"{A}_{B}.png", raw_table(data, names=list(text)))
        seen.update(r[0] for r in L)
    write_json(OUT / "extra" / "index.json", sorted(f"{a}_{b}" for a, b in out))
    say(f"extra: {len(out)} land tiles, {total / 1e6:.2f} MB, {dict(sorted(seen.items()))}")


if __name__ == "__main__":
    main()
