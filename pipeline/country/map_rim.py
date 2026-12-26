"""The seam between the country and Bangkok's own tiles (data/t*.png). A road there lies in the tile of its middle and reaches far beyond it, on
either side. So near the seam the country keeps of its roads just what Bangkok's own do not draw already: nothing twice, and no gap."""

import pickle
from functools import lru_cache

import numpy as np
import shapely

from map_base import CITY, REPO, TILE, WORK, box_of, city, finished

BRIDGE = 16  # flag of a road, see map_roads.py
REACH = 2400  # metres to either side of the seam: a road is no longer in one piece
SAME = 5.5  # metres between two centre lines of the same road
STEP = 6.0


@lru_cache(1)
def seam():
    """The border of Bangkok's own tiles."""
    a, b = np.meshgrid(np.arange(CITY[0]), np.arange(CITY[1]))
    own = city(a, b)
    return shapely.boundary(shapely.union_all([shapely.box(*box_of(i, j, TILE)) for i, j in zip(a[own].tolist(), b[own].tolist())]))


@lru_cache(1)
def there():
    """Two trees with Bangkok's own roads and with its railways, as far as they lie in tiles along the seam."""
    from map_tiles import places, unpack, unpng

    store = WORK / "rim.pkl"
    if not store.exists():
        found = []
        for a in range(CITY[0]):
            for b in range(CITY[1]):
                f = REPO / "data" / f"t{a}_{b}.png"
                if city(a, b) and f.exists() and shapely.intersects(shapely.box(*box_of(a, b, TILE)), seam()):
                    found += [(r[0], r[3]) for r in places(unpack(unpng(f)), a, b)[2] if len(r[3]) > 1]
        store.write_bytes(pickle.dumps(found))
    found = pickle.loads(store.read_bytes())
    return [shapely.STRtree([shapely.linestrings(p) for c, p in found if (c >= 8) == rail]) for rail in (False, True)]


def runs(m):
    """[first, last + 1] of every run of equal values."""
    cut = np.nonzero(np.diff(m.astype("i1")))[0] + 1
    return list(zip([0, *cut.tolist()], [*cut.tolist(), len(m)]))


def trim(L):
    """L: [class, width, flags, points, heights or None, name]. -> the same, without what Bangkok's own tiles draw."""
    if not L:
        return L
    near = shapely.distance(np.array([shapely.linestrings(r[3]) for r in L]), seam()) < REACH
    out = []
    for r, close in zip(L, near):
        c, w, f, p, h, name = r
        if not close:
            out.append(r)
            continue
        s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
        u = np.unique(np.concatenate([s, np.arange(0, s[-1], STEP)]))
        q = np.column_stack([np.interp(u, s, p[:, 0]), np.interp(u, s, p[:, 1])])
        tree = there()[int(c >= 8)]
        hit = np.zeros(len(q), bool)
        hit[tree.query(shapely.points(q), predicate="dwithin", distance=SAME)[0]] = True
        # a street that only crosses covers a few metres, and two centre lines of one road may part for a moment
        for value, least in ((True, 30), (False, 15)):
            for a, b in runs(hit):
                if hit[a] == value and u[b - 1] - u[a] < least and (b - a < len(hit)) and (a > 0 and b < len(hit) or value):
                    hit[a:b] = not value
        away = ~finished(q[:, 0], q[:, 1])
        if f & BRIDGE:
            if hit.mean() < 0.5 and away.any():
                out.append(r)  # never cut
            continue
        for a, b in runs(hit):
            if hit[a] or not away[a:b].any() or b - a < 2:
                continue
            if a == 0 and b == len(hit):
                out.append(r)
                continue
            k = np.nonzero((s > u[a] + 0.05) & (s < u[b - 1] - 0.05))[0]
            t = np.concatenate([[u[a]], s[k], [u[b - 1]]])
            if t[-1] - t[0] < 4:
                continue
            out.append([c, w, f, np.column_stack([np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])]), None if h is None else np.interp(t, s, h), name])
    return out
