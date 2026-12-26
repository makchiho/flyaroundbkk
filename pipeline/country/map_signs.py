"""Points beside the road that the map knows: traffic lights, crossings, bus stops, petrol stations, markets, toll booths, exits, kilometre
stones, viewpoints, police, street lamps. [east, north, kind, (English, Thai, number)]"""

import re

import numpy as np
import shapely

from map_base import degrees, metres, names
from map_fetch import batches

KIND = dict(traffic_signals=1, crossing=2, bus_stop=3, toll_booth=6, motorway_junction=7, milestone=8, viewpoint=9, rest_area=9, street_lamp=11)
PLACE = dict(gas_station=4, market=5, farmers_market=5, police_station=10)
APART = {4: 60, 5: 90, 10: 80, 1: 9, 3: 12}  # metres: nearer than this it is the same one entered twice
CROWN = re.compile(r"palace|royal|king|queen|prince|rama |พระ(ราช|บรม|เจ้า|ที่นั่ง)|เฉลิมพระเกียรติ|สมเด็จ|วัง", re.I)


def signs(box, L):
    w, s, e, n = degrees(box)
    out = []
    for t in batches("base", "infrastructure", (w, s, e, n), ["names", "class", "source_tags", "geometry"], 3):
        c = np.array(t["class"].to_pylist(), object)
        m = np.nonzero(np.isin(c.astype(str), list(KIND)))[0]
        if not len(m):
            continue
        t = t.take(m)
        xy = metres(shapely.get_coordinates(shapely.centroid(shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)))))
        for k, p, q, tags in zip(c[m], xy, t["names"].to_pylist(), t["source_tags"].to_pylist()):
            en, th = names(q)
            tags = dict(tags or ())
            number = str((tags.get("distance") or tags.get("pk") if k == "milestone" else tags.get("ref")) or "").replace("|", "/")[:12]
            keep = KIND[k] in (3, 7, 8, 9) and not CROWN.search(en + th)
            out.append([*p, KIND[k], (en[:60], th[:60], number) if keep else ("", "", "")])
    for t in batches("places", "place", (w, s, e, n), ["names", "basic_category", "confidence", "geometry"], 3):
        for q, c, sure, g in zip(*(t[k].to_pylist() for k in ("names", "basic_category", "confidence", "geometry"))):
            if c in PLACE and sure > 0.6:
                en, th = names(q)
                keep = PLACE[c] == 5 and not CROWN.search(en + th)  # petrol stations go without their brand
                out.append([*metres(shapely.get_coordinates(shapely.from_wkb(g)))[0], PLACE[c], (en[:60], th[:60], "") if keep else ("", "", "")])
    if not out:
        return []
    # the one with a name first
    out.sort(key=lambda q: not any(q[3]))
    kept, at = [], {}
    for q in out:
        r = APART.get(q[2], 2)
        i, j = int(q[0] // r), int(q[1] // r)
        if any(np.hypot(o[0] - q[0], o[1] - q[1]) < r for u in (-1, 0, 1) for v in (-1, 0, 1) for o in at.get((q[2], i + u, j + v), ())):
            continue
        at.setdefault((q[2], i, j), []).append(q)
        kept.append(q)
    return kept
