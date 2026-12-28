#!/usr/bin/env python3
"""python3 tools/dev/ground/hills/hills.py WORK RAW [OUT]: gives back the hills that the filter of the heights (bare() in
pipeline/country/land_height.py) took for roofs and trees. Writes js/land/hills/*.png and list.js, read by js/land/hills.js.

WORK: what survey.mjs wrote. RAW: a folder with the raw surface model on the same points, A_B.npy (land_sources.DEM.on(Grid(w, s, 39.0625, 513, 513))).
The rule: a patch of ground that lies more than 12 m under the surface model, somewhere more than 36 m (50 among hills), where less than half of its rise over
the lowest ground within 800 m is left, is a hill, if it is no town. And two witnesses must agree: the older
model (RAW/../s) shows it as well, and the trees there (RAW/../t) are at least 18 m too low to explain it. It gets back what is missing less 12 m for its trees. Near houses and roads
the ground stays as it is and rises away from them no steeper than STEEP; a hill that would move the ground under one by more than half a metre is left out; and none of it within the reach of places that shape their own ground
(places.json in WORK: [E, N, metres]). Nor abroad: further
than 12 km from any main road of Thailand, but for the islands of the south (main.f64; both by around.mjs)."""

import json
import sys
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(HERE / "pipeline/country"))
from land_files import write  # noqa: E402

WORK, RAW = Path(sys.argv[1]), Path(sys.argv[2])
OUT = Path(sys.argv[3]) if len(sys.argv) > 3 else HERE / "js/land/hills"
P = 39.0625
SIDE, WEST, SOUTH = 20000, -25500, -30000
OLD = (-20500, -29390, 44500, 25000)  # Bangkok's own ground
MARGIN = 128  # points round a wide square: the largest hill is seen whole from both sides of its edge
# FREE: no point of the table nearer to a house than the diagonal of its squares is raised, so nothing moves under it
TREES, SURE, WILD, STEEP, FREE, ROCK, MOVED = 12, 36, 50, 1.4, 56, 18, 0.5
UNIT = 2  # metres to a step in the files
ROADS = cKDTree(np.fromfile(WORK / "main.f64").reshape(-1, 2))
# where feet.mjs found a house or a road worse off
_bad = [q for p in WORK.glob("bad*.json") for q in json.loads(p.read_text())]
BAD = cKDTree(_bad) if _bad else None
tiles = {p.stem for p in WORK.glob("*.r")} & {p.stem for p in RAW.glob("*.npy")}


def sheet(a, b):
    """Raw, our and the older heights, those of the trees, and the cover of a square of 80 km with its margin, and the houses and roads in it."""
    n = 2049 + 2 * MARGIN
    raw, ours, kind = np.full((n, n), np.nan, "f4"), np.full((n, n), np.nan, "f4"), np.zeros((n, n), "u1")
    old, wood = np.zeros((n, n), "f4"), np.zeros((n, n), "f4")
    dots, wide = [], []
    for B in range(4 * b - 1, 4 * b + 5):
        for A in range(4 * a - 1, 4 * a + 5):
            k = f"{A}_{B}"
            if k not in tiles:
                continue
            r, c = (B - 4 * b) * 512 + MARGIN, (A - 4 * a) * 512 + MARGIN
            y0, y1, x0, x1 = max(0, r), min(n, r + 513), max(0, c), min(n, c + 513)
            s = (slice(y0 - r, y1 - r), slice(x0 - c, x1 - c))
            t = (slice(y0, y1), slice(x0, x1))
            raw[t] = np.load(RAW / f"{k}.npy").astype("f4")[s]
            ours[t] = np.fromfile(WORK / f"{k}.h", "u2").reshape(513, 513)[s] * 0.05 - 100
            old[t] = np.load(RAW / f"../s/{k}.npy").astype("f4")[s]
            wood[t] = np.load(RAW / f"../t/{k}.npy").astype("f4")[s]
            g = np.pad(np.fromfile(WORK / f"{k}.k", "u1").reshape(512, 512), ((0, 1), (0, 1)), "edge")
            kind[t] = g[s]
            m = np.fromfile(WORK / f"{k}.m", "f4").reshape(-1, 3)
            dots.append(m[:, :2]), wide.append(np.stack([np.minimum(m[:, 2], 60), np.ones(len(m))], 1))
            q = np.fromfile(WORK / f"{k}.r", "f4").reshape(-1, 5)
            q = q[(q[:, 2:4] != q[:, :2]).any(1)]
            long = np.hypot(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1])
            parts = np.maximum(1, np.ceil(long / 15)).astype(int)
            i = np.repeat(np.arange(len(q)), parts)
            u = ((np.arange(len(i)) - np.repeat(np.cumsum(parts) - parts, parts) + 0.5) / parts[i])[:, None]
            dots.append(q[i, :2] * (1 - u) + q[i, 2:4] * u), wide.append(np.stack([q[i, 4], np.zeros(len(i))], 1))
    if not dots:
        return None
    return raw, ours, old, wood, kind, np.concatenate(dots), np.concatenate(wide)


def at(g, x, y):
    """The table g between its points, 0 outside it."""
    return cv2.remap(g, x.astype("f4").reshape(-1, 1), y.astype("f4").reshape(-1, 1), cv2.INTER_LINEAR, borderValue=0).ravel()


def hills(a, b, places):
    got = sheet(a, b)
    if got is None:
        return []
    raw, ours, old, wood, kind, dots, wide = got
    known = np.isfinite(raw) & np.isfinite(ours)
    raw, ours = np.where(known, raw, 0), np.where(known, ours, 0)
    lost = cv2.blur(raw, (2, 2)) - ours
    # a hill that merely stands a little beside its place in the raw model is none that is missing
    short = raw - cv2.dilate(ours, np.ones((3, 3), "u1"))
    low = cv2.blur(cv2.erode(cv2.blur(raw, (3, 3)), np.ones((41, 41), "u1")), (21, 21))
    n, L, st, _ = cv2.connectedComponentsWithStats(((lost > TREES) & known).astype("u1"), connectivity=4)
    # the two witnesses: the older model, how far a point stands above the lowest round it there, and the trees on and beside it
    then = cv2.dilate(old, np.ones((3, 3), "u1")) - cv2.blur(cv2.erode(cv2.blur(old, (3, 3)), np.ones((41, 41), "u1")), (21, 21))
    wood = cv2.dilate(wood, np.ones((3, 3), "u1"))
    # how much the ground we have rises and falls within 800 m: among hills of its own a wood of tall trees passes for one more
    wild = cv2.blur(cv2.dilate(cv2.blur(ours, (3, 3)), np.ones((41, 41), "u1")) - cv2.erode(cv2.blur(ours, (3, 3)), np.ones((41, 41), "u1")), (9, 9))
    E0, N0 = WEST + a * 80000 - MARGIN * P, SOUTH + b * 80000 - MARGIN * P
    tree = cKDTree(dots)
    out = []
    for i in np.unique(L[(short > SURE) & known]):
        x, y, w, h, size = st[i]
        if not i or size < 5 or size > 1700:
            continue
        s = (slice(y, y + h), slice(x, x + w))
        me = L[s] == i
        j = np.unravel_index(np.where(me, short[s], -1e9).argmax(), me.shape)
        rise = raw[s][j] - low[s][j]
        if short[s][j] < np.interp(wild[s][j], (30, 90), (SURE, WILD)) or rise < 32 or max(0, ours[s][j] - low[s][j]) / rise > 0.5:
            continue
        if then[s][j] < 0.65 * rise or short[s][j] - wood[s][j] < ROCK:
            continue
        k = kind[s][me]
        if np.isin(k, (6, 25, 26)).mean() > 0.35 or np.isin(k, (9, 24)).mean() > 0.6:
            continue
        # a plantation might be taller than the map of trees knows
        if short[s][j] < 45 and np.isin(k, (12, 14, 15, 16)).mean() > 0.5:
            continue
        r, c = np.nonzero(me)
        E, N = E0 + (x + c) * P, N0 + (y + r) * P
        if ((E > OLD[0] - 600) & (E < OLD[2] + 600) & (N > OLD[1] - 600) & (N < OLD[3] + 600)).any():
            continue
        if N.mean() > -440000 and ROADS.query([E.mean(), N.mean()])[0] > 12000:
            continue
        here = places[(places[:, 0] > E.min() - 5000) & (places[:, 0] < E.max() + 5000) & (places[:, 1] > N.min() - 5000) & (places[:, 1] < N.max() + 5000)]
        if len(here) and (np.hypot(E[:, None] - here[:, 0], N[:, None] - here[:, 1]) < here[:, 2]).any():
            continue
        if BAD and BAD.query(np.stack([E, N], 1))[0].min() < 250:
            continue
        more = lost[s][me] - TREES
        # houses and roads: none may stand on the new slopes. A hill with a house or a road well up on it is left out; round those at its foot
        # the ground stays as it is
        near = tree.query_ball_point([E.mean(), N.mean()], np.hypot(np.ptp(E), np.ptp(N)) / 2 + 180)
        p, q = dots[near], wide[near]
        full = np.zeros((h + 2, w + 2), "f4")
        full[1:-1, 1:-1][me] = more
        if len(p):
            if (at(full, (p[:, 0] - E0) / P - x + 1, (p[:, 1] - N0) / P - y + 1) > 0.4 * more.max()).any():
                continue
            d, m = cKDTree(p).query(np.stack([E, N], 1), k=min(8, len(p)))
            d = (d.reshape(len(E), -1) - q[m.reshape(len(E), -1), 0]).min(1)
            more = np.minimum(more, STEEP * np.maximum(0, d - FREE))
            full[1:-1, 1:-1][me] = more
            # what the ground does under each house and road then: at its middle and its four sides
            v = [at(full, (p[:, 0] + u * q[:, 0] - E0) / P - x + 1, (p[:, 1] + o * q[:, 0] - N0) / P - y + 1) for u, o in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1))]
            if np.max(v) > MOVED:
                continue
        if more.max() < 16:
            continue
        grid = np.zeros((h, w), "f4")
        grid[me] = more
        # the points of this square alone; those on its edges belong to both neighbours and are the same in both
        y0, y1, x0, x1 = max(y, MARGIN), min(y + h, MARGIN + 2049), max(x, MARGIN), min(x + w, MARGIN + 2049)
        if y0 >= y1 or x0 >= x1:
            continue
        cut = np.round(grid[y0 - y : y1 - y, x0 - x : x1 - x] / UNIT).clip(0, 255).astype(int)
        if cut.any():
            out.append((x0 - MARGIN, y0 - MARGIN, cut, E[more.argmax()], N[more.argmax()], float(more.max()), float(short[s][j])))
    return out


def main():
    places = np.array(json.loads((WORK / "places.json").read_text()), float).reshape(-1, 3)
    OUT.mkdir(exist_ok=True)
    names, total, table = [], 0, []
    all_ = sorted({(int(k.split("_")[0]) // 4, int(k.split("_")[1]) // 4) for k in tiles})
    with Pool(3) as pool:
        every = pool.starmap(hills, [(a, b, places) for a, b in all_], 1)
    for (a, b), found in zip(all_, every):
        if not found:
            continue
        v = []
        for *_, cut, _, _, _, _ in found:
            d = np.diff(np.pad(cut, ((1, 0), (1, 0))), axis=0)
            d = np.diff(d, axis=1).ravel()
            v.append(np.where(d >= 0, 2 * d, -2 * d - 1))
        v = np.concatenate(v)
        big = np.nonzero(v > 254)[0]
        assert not len(big), "a cliff too high for a byte between two points"
        box = np.array([[x, y, cut.shape[1], cut.shape[0]] for x, y, cut, *_ in found], "u2").ravel()
        total += write(OUT / f"{a}_{b}.png", {"b": box, "v": v.astype("u1")}, {"unit": UNIT}) or 0
        names.append(f"{a}_{b}")
        table += [[round(E), round(N), round(m), round(s)] for *_, E, N, m, s in found]
    for old in OUT.glob("*.png"):
        if old.stem not in names:
            old.unlink()
    (OUT / "list.js").write_text(
        "// The squares of 80 km with hills that were given back (written by tools/dev/ground/hills/hills.py)\n"
        f"export const squares = new Set('{' '.join(names)}'.split(' '));\n"
    )
    (WORK / "hills.json").write_text(json.dumps(table))
    size = sum(p.stat().st_size for p in OUT.glob("*.png"))
    print(len(names), "squares,", len(table), "hills,", size // 1000, "kB")


main()
