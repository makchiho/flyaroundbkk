"""Packs a block into tiles of 5 km and the tiles into files. The layout is described in th/FORMAT.md; js/land/mapfiles.js reads it."""

import json
import struct

import numpy as np
import shapely

from map_base import CELL, LAND, OUT, TILE, box_of, city, finished, raw_table, square, write_png

from common import u1, u2
from export import rgb565, zorder

MOST = 230_000  # bytes a file of several tiles may have
TYPES = dict(bx="u2", by="u2", bl="u2", bw="u2", ba="u2", bh="u2", bb="u1", bk="u1", bu="u1", bc="u2")
TYPES |= dict(pr="u1", pn="u2", px="i2", py="i2", ph="u2", pk="u1", pu="u1", pc="u2")
TYPES |= dict(rn="u2", rc="u1", rf="u1", rw="u1", rx="i2", ry="i2", rh="u1", rq="u2", tx="u2", ty="u2", th="u1")
TYPES |= dict(sx="u2", sy="u2", sk="u1", sq="u2")


def steps(v, scale, by):
    """Numbers of a table in coarser steps, which pack better and nobody can see."""
    return np.clip(np.round(np.asarray(v, "f8") * scale / by) * by, 0, 65535 // by * by).astype("u2")


def outline(p, mx, my):
    """Rings of a building's outline in steps of 0.1 m from the middle of the cell."""
    p = max(shapely.get_parts(shapely.simplify(p, 0.4)), key=shapely.area)
    if p.geom_type != "Polygon" or p.area < 12:
        return None
    R = [shapely.get_coordinates(p.exterior)[:-1]]
    if not p.exterior.is_ccw:
        R[0] = R[0][::-1]
    R += [shapely.get_coordinates(r)[:-1] for r in p.interiors if shapely.Polygon(r).area > 20]
    return [np.clip(np.round((r - [mx, my]) * 10) * 2, -32766, 32766).astype(int) for r in R[:255]]


def delta(xy):
    """The first point, then the way from each to the next."""
    return np.diff(xy, axis=0, prepend=0)


def tile_bytes(a, b, D, L, T, S):
    """One tile as the bytes of a table, or None if there is nothing. D buildings, L roads, T trees, S signs and
    other points [x, y, kind, name], all of this tile."""
    x0, y0 = box_of(a, b, TILE)[:2]
    A = {k: [] for k in TYPES}
    counts, labels = [], {}
    put = lambda **q: [A[k].append(np.atleast_1d(v)) for k, v in q.items()]
    cell = lambda x, y: np.clip(np.floor((x - x0) / CELL), 0, 3).astype(int) + 4 * np.clip(np.floor((y - y0) / CELL), 0, 3).astype(int)
    of = cell(D["x"], D["y"])
    mid = np.array([r[5] for r in L]).reshape(-1, 2)
    way = cell(mid[:, 0], mid[:, 1])
    tree = cell(T[:, 0], T[:, 1])
    for k in range(16):
        cx, cy = x0 + k % 4 * CELL, y0 + (k >> 2) * CELL
        mx, my, n = cx + CELL / 2, cy + CELL / 2, [0] * 8
        i = np.nonzero((of == k) & ~D["poly"])[0]
        if len(i):
            x, y = steps((D["x"][i] - cx) / CELL, 65535, 8), steps((D["y"][i] - cy) / CELL, 65535, 8)
            size = D["l"][i] * D["w"][i]
            group = np.where((D["h"][i] > 15) | (size > 700), 0, np.where(size > 95, 1, 2))
            o = np.lexsort((zorder(x, y), group))
            i, x, y = i[o], x[o], y[o]
            angle = np.where(D["l"][i] > 40, steps(D["a"][i] / np.pi, 65535, 32), steps(D["a"][i] / np.pi, 65535, 256))
            put(bx=x, by=y, bl=steps(D["l"][i], 50, 5), bw=steps(D["w"][i], 50, 5), ba=angle, bh=steps(D["h"][i], 20, 4))
            put(bb=u1(D["base"][i], 4), bk=D["kind"][i], bu=D["use"][i], bc=rgb565(D["rgb"][i]))
            n[:3] = np.bincount(group, minlength=3).tolist()
        for q in np.nonzero((of == k) & D["poly"])[0]:
            R = outline(D["geo"][q], mx, my)
            if R:
                xy = np.concatenate([delta(r) for r in R])
                put(pr=len(R), pn=[len(r) for r in R], px=xy[:, 0], py=xy[:, 1], ph=u2(D["h"][q], 20), pk=D["kind"][q], pu=D["use"][q], pc=rgb565(D["rgb"][q]))
                n[3] += 1
                n[4] += len(xy)
        # the widest first, rail among the streets of class 1
        for q in sorted(np.nonzero(way == k)[0], key=lambda q: L[q][0] if L[q][0] < 7 else 1):
            c, w, f, p, h, _, name = L[q]
            xy = delta(np.clip(np.round((p - [mx, my]) * 10), -32767, 32767).astype(int))
            put(rn=len(p), rc=c, rf=f, rw=min(round(w * 10), 255), rx=xy[:, 0], ry=xy[:, 1], rq=labels.setdefault(name, len(labels) + 1) if any(name) else 0)
            if h is not None:
                put(rh=u1(h, 4))
            n[5] += 1
            n[6] += len(p)
        i = np.nonzero(tree == k)[0]
        if len(i):
            x, y = steps((T[i, 0] - cx) / CELL, 65535, 16), steps((T[i, 1] - cy) / CELL, 65535, 16)
            o = np.argsort(zorder(x, y), kind="stable")
            put(tx=x[o], ty=y[o], th=u1(T[i[o], 2], 7) & 0xFE)
            n[7] = len(i)
        here = [q for q in S if cx <= q[0] < cx + CELL and cy <= q[1] < cy + CELL]
        for x, y, what, name in here:
            q = labels.setdefault(name, len(labels) + 1) if any(name) else 0
            put(sx=steps((x - cx) / CELL, 65535, 4), sy=steps((y - cy) / CELL, 65535, 4), sk=what, sq=q)
        counts.append([int(v) for v in (*n, len(here))])
    if not any(map(any, counts)):
        return None
    # i2 differences wrap round, which the reader undoes by itself
    a = {k: np.concatenate(v).astype("i8").astype(TYPES[k]) if v else np.zeros(0, TYPES[k]) for k, v in A.items()}
    return raw_table({k: v for k, v in a.items() if v.size}, c=counts, d=1, names=["|".join(q) for q in labels])


def tiles(I, J, D, L, T, S):
    """{(a, b): bytes} of all tiles of a block that hold something."""
    a, b = square(D["x"], D["y"], TILE)
    for r in L:
        s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(r[3], axis=0).T))])
        mid = np.interp(s[-1] / 2, s, r[3][:, 0]), np.interp(s[-1] / 2, s, r[3][:, 1])
        if finished(*mid):  # a road that reaches into Bangkok's own tiles goes with its end outside
            mid = next((tuple(q) for q in r[3][[0, -1]].tolist() if not finished(*q)), mid)
        r.insert(5, mid)
    mid = np.array([r[5] for r in L]).reshape(-1, 2)
    ra, rb = square(mid[:, 0], mid[:, 1], TILE)
    ta, tb = square(T[:, 0], T[:, 1], TILE)
    out, at = {}, {}
    for q in S:
        at.setdefault(tuple(int(v) for v in square(q[0], q[1], TILE)), []).append(q)
    for i in range(I * 8, I * 8 + 8):
        for j in range(J * 8, J * 8 + 8):
            if city(i, j):
                continue
            m = (a == i) & (b == j)
            d = {k: v[m] for k, v in D.items()}
            t = tile_bytes(i, j, d, [L[q] for q in np.nonzero((ra == i) & (rb == j))[0]], T[(ta == i) & (tb == j)], at.get((i, j), []))
            if t:
                out[i, j] = t
    return out


def pack(A, B, found):
    """Writes the tiles of one land tile: all in one file if that is small, else by quarters, else one by one. Returns what the index has
    to know: a mask of the tiles that exist, and one of the quarters that are cut into single tiles; 16 says all in one file."""
    import zlib

    here = {(a - A * 4, b - B * 4): t for (a, b), t in found.items() if a // 4 == A and b // 4 == B}
    folder = OUT / "map"
    for old in [*folder.glob(f"{A}_{B}.png"), *folder.glob(f"{A}_{B}[abcd].png"), *folder.glob(f"{A}_{B}[abcd][abcd].png")]:
        old.unlink()
    if not here:
        return None
    size = {k: len(zlib.compress(t, 6)) for k, t in here.items()}
    mask = sum(1 << (i + 4 * j) for i, j in here)

    def file(name, part):
        at, head, body = 0, {}, []
        for (i, j), t in sorted(part.items(), key=lambda q: (q[0][1], q[0][0])):
            head[f"{A * 4 + i}_{B * 4 + j}"] = [at, len(t)]
            body.append(t)
            at += len(t)
        h = json.dumps(head, separators=(",", ":")).encode()
        return write_png(folder / f"{name}.png", struct.pack("<I", len(h)) + h + b"".join(body))

    if sum(size.values()) <= MOST:
        return [mask, 16, file(f"{A}_{B}", here)]
    single, total = 0, 0
    for q in range(4):
        part = {k: t for k, t in here.items() if (k[0] >> 1) + 2 * (k[1] >> 1) == q}
        if not part:
            continue
        if sum(size[k] for k in part) <= MOST or len(part) == 1:
            total += file(f"{A}_{B}{'abcd'[q]}", part)
        else:
            single |= 1 << q
            for k, t in part.items():
                total += file(f"{A}_{B}{'abcd'[q]}{'abcd'[(k[0] & 1) + 2 * (k[1] & 1)]}", {k: t})
    return [mask, single, total]


# ---- reading them again: for the far view, for pictures and checks ----
def unpng(path):
    import zlib
    from pathlib import Path

    b, p, d = Path(path).read_bytes(), 8, b""
    while p < len(b):
        n = struct.unpack(">I", b[p : p + 4])[0]
        if b[p + 4 : p + 8] == b"IDAT":
            d += b[p + 8 : p + 8 + n]
        p += 12 + n
    return np.frombuffer(zlib.decompress(d), "u1").reshape(-1, 4097)[:, 1:].tobytes()


def unpack(raw):
    n = struct.unpack("<I", raw[:4])[0]
    head = json.loads(raw[4 : 4 + n])
    out = {"c": head["c"], "names": head.get("names", []), **{k: np.zeros(0, t) for k, t in TYPES.items()}}
    for k, (t, at, size) in head["n"].items():
        q = 4 + n + at
        if t == "B":
            out[k] = np.frombuffer(raw, "u1", size, q)
        else:
            d = np.frombuffer(raw, "u1", size * 2, q).reshape(2, -1).T.tobytes()
            out[k] = np.frombuffer(d, {"H": "u2", "h": "i2"}[t])
    for a, b in (("px", "pn"), ("py", "pn"), ("rx", "rn"), ("ry", "rn")) if head.get("d") else ():
        total = np.cumsum(out[a].astype("i8"))
        start = np.concatenate([[0], np.cumsum(out[b].astype("i8"))[:-1]]) if len(out[b]) else np.zeros(0, int)
        before = np.where(start > 0, total[start - 1], 0) if len(start) else start
        out[a] = total - np.repeat(before, out[b].astype("i8"))
    return out


def tiles_of(A, B):
    """{(a, b): table} of all finished tiles of a land tile."""
    out = {}
    for f in sorted([*(OUT / "map").glob(f"{A}_{B}.png"), *(OUT / "map").glob(f"{A}_{B}[abcd].png"), *(OUT / "map").glob(f"{A}_{B}[abcd][abcd].png")]):
        raw = unpng(f)
        n = struct.unpack("<I", raw[:4])[0]
        for k, (at, size) in json.loads(raw[4 : 4 + n]).items():
            out[tuple(map(int, k.split("_")))] = unpack(raw[4 + n + at : 4 + n + at + size])
    return out


def places(t, a, b):
    """The tile's buildings, outlines, roads and trees in country metres again."""
    x0, y0 = box_of(a, b, TILE)[:2]
    c = np.array(t["c"])
    ox, oy = x0 + np.arange(16) % 4 * CELL, y0 + np.arange(16) // 4 * CELL
    nb, np_, nr, nt = c[:, :3].sum(1), c[:, 3], c[:, 5], c[:, 7]
    of = np.repeat(np.arange(16), nb)
    B = dict(x=ox[of] + t["bx"] / 65535 * CELL, y=oy[of] + t["by"] / 65535 * CELL, l=t["bl"] / 50, w=t["bw"] / 50, a=t["ba"] / 65535 * np.pi, h=t["bh"] / 20)
    B |= dict(base=t["bb"] / 4, kind=t["bk"], use=t["bu"] if len(t["bu"]) else t["bk"] * 0, rgb=np.column_stack([(t["bc"] >> 11) * 8 + 4, (t["bc"] >> 5 & 63) * 4 + 2, (t["bc"] & 31) * 8 + 4]))
    P, ring, at = [], 0, 0
    for i, k in enumerate(np.repeat(np.arange(16), np_)):
        R = []
        for _ in range(t["pr"][i]):
            m = int(t["pn"][ring])
            R.append(np.column_stack([ox[k] + CELL / 2 + t["px"][at : at + m] / 20, oy[k] + CELL / 2 + t["py"][at : at + m] / 20]))
            at, ring = at + m, ring + 1
        q = int(t["pc"][i])
        P.append((R, t["ph"][i] / 20, int(t["pk"][i]), ((q >> 11) * 8 + 4, (q >> 5 & 63) * 4 + 2, (q & 31) * 8 + 4)))
    L, at, up = [], 0, 0
    for i, k in enumerate(np.repeat(np.arange(16), nr)):
        m, f = int(t["rn"][i]), int(t["rf"][i])
        p = np.column_stack([ox[k] + CELL / 2 + t["rx"][at : at + m] / 10, oy[k] + CELL / 2 + t["ry"][at : at + m] / 10])
        h = t["rh"][up : up + m] / 4 if f & 4 else None
        up += m if f & 4 else 0
        q = int(t["rq"][i]) if len(t["rq"]) else 0
        L.append((int(t["rc"][i]), t["rw"][i] / 10, f, p, h, t["names"][q - 1].split("|") if q else ["", "", ""]))
        at += m
    of = np.repeat(np.arange(16), nt)
    T = np.column_stack([ox[of] + t["tx"] / 65535 * CELL, oy[of] + t["ty"] / 65535 * CELL, t["th"] / 7])
    return B, P, L, T
