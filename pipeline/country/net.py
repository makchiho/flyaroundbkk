#!/usr/bin/env python3
"""The road network for finding the way (th/net/): main roads of the whole country in one graph, and every street that can be driven by land
tiles of 20 km. python pipeline/country/net.py [--only A_B,A_B] [--gather]

Places are whole decimetres; a junction has the very same numbers in the main graph, in its tile and in the tile next door, so that the
pieces are joined by position. Layout: th/FORMAT.md, reader: js/land/netfiles.js."""

import argparse
import sys
from pathlib import Path

import numpy as np
import pyarrow as pa
import pyarrow.compute as pc
import shapely

sys.path.insert(0, str(Path(__file__).resolve().parent))
from map_base import LAND, OUT, SOUTH, WEST, WORK, country, metres, names, raw_table, say, write_png
from map_fetch import batches
from map_roads import BRIDGE, CLASS, DIRT, LINK, ONEWAY, TUNNEL, UNPAVED, ref_of

import roads as city

COLUMNS = "geometry subtype class subclass names road_surface road_flags access_restrictions connectors routes speed_limits".split()
SPEED = [112, 92, 84, 76, 62, 38, 18, 16]  # km/h one drives where nothing slows one down, by class; 7 is a track
MAIN = 4  # classes up to this one are in the main graph
STORE = WORK / "net"


# ---- reading: one file for each degree of latitude and longitude ----
def gather(i, j):
    """Segments of a square degree as flat arrays: points in decimetres, junctions, class, flags, name."""
    P, count, cls, flag, label, joint_seg, joint_at, joint_id, spans = [], [], [], [], [], [], [], [], []
    seg = 0
    for t in batches("transportation", "segment", (i, j, i + 1, j + 1), COLUMNS):
        c = t["class"].to_pylist()
        sub = t["subclass"].to_pylist()
        ok = np.array([a == "road" and b in CLASS and s not in ("driveway", "parking_aisle", "sidewalk", "crosswalk") for a, b, s in zip(t["subtype"].to_pylist(), c, sub)])
        if not ok.any():
            continue
        t = t.filter(pa.array(ok))
        g = shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False))
        xy, of = shapely.get_coordinates(g, return_index=True)
        first = np.searchsorted(of, np.arange(len(g)))
        ok = shapely.contains_xy(country(), *xy[first].T) | shapely.contains_xy(country(), *xy[np.r_[first[1:], len(xy)] - 1].T)
        flags = t["road_flags"].to_pylist()
        ok &= ~np.array([any(v in city.OUT for r in f or [] for v in r["values"]) for f in flags])
        if not ok.any():
            continue
        keep = np.nonzero(ok)[0]
        t = t.take(pa.array(keep))
        flags = [flags[k] for k in keep]
        m = ok[of]
        xy, of = np.round(metres(xy[m]) * 10).astype("i4"), (np.cumsum(ok) - 1)[of[m]]
        n = len(keep)
        P.append(xy)
        count.append(np.bincount(of, minlength=n))
        c = t["class"].to_pylist()
        cls.append(np.array([7 if v == "track" else CLASS[v] for v in c], "u1"))
        f = np.zeros(n, "u1")
        for k, r in enumerate(flags):
            for q in r or []:
                if "is_link" in q["values"]:
                    f[k] |= LINK
                a, b = q.get("between") or (0, 1)
                for what, bit in (("is_bridge", BRIDGE), ("is_tunnel", TUNNEL)):
                    if what in q["values"]:
                        spans.append((seg + k, a, b, bit))
        some = lambda k: np.nonzero(pc.is_valid(t[k]).to_numpy(zero_copy_only=False))[0]
        for column in ("access_restrictions",):
            at = some(column)
            for k, r in zip(at, t[column].take(pa.array(at)).to_pylist()):
                if any((q.get("when") or {}).get("heading") == "backward" for q in r if q.get("access_type") == "denied"):
                    f[k] |= ONEWAY
        at = some("road_surface")
        for k, r in zip(at, t["road_surface"].take(pa.array(at)).to_pylist()):
            if r and r[0].get("value") in UNPAVED:
                f[k] |= DIRT
        f[(cls[-1] == 7) & ~np.isin(np.arange(n), at)] |= DIRT
        flag.append(f)
        text = [""] * n
        at = some("names")
        for k, r in zip(at, t["names"].take(pa.array(at)).to_pylist()):
            text[k] = "|".join(names(r))
        at = some("routes")
        for k, r in zip(at, t["routes"].take(pa.array(at)).to_pylist()):
            text[k] = (text[k] or "|") + "|" + ref_of(r)
        label += [q if q.count("|") == 2 or not q else q + "|" for q in text]
        q = t["connectors"].combine_chunks()
        off = q.offsets.to_numpy()
        flat = q.flatten()
        joint_seg.append(seg + np.repeat(np.arange(n), np.diff(off)))
        joint_at.append(pc.struct_field(flat, "at").to_numpy(zero_copy_only=False).astype("f4"))
        ids = pc.struct_field(flat, "connector_id").to_pylist()
        joint_id.append(np.array([int(v[:18].replace("-", ""), 16) for v in ids], "u8"))
        seg += n
    if not seg:
        return
    lines, which = np.unique(np.array(label), return_inverse=True)
    np.savez(
        STORE / f"{i}_{j}.npz",
        P=np.concatenate(P),
        count=np.concatenate(count),
        cls=np.concatenate(cls),
        flag=np.concatenate(flag),
        names=lines,
        name=which.astype("i4"),
        jseg=np.concatenate(joint_seg),
        jat=np.concatenate(joint_at),
        jid=np.concatenate(joint_id),
        spans=np.array(spans, "f8").reshape(-1, 4),
    )
    say(f"  {i}_{j}: {seg:,} segments")


def together(squares):
    """All gathered squares as one set of arrays."""
    parts = [np.load(f, allow_pickle=False) for f in squares]
    S, before, points = {}, 0, 0
    text, name = {}, []
    out = {k: [] for k in ("P", "count", "cls", "flag", "jseg", "jat", "jid", "spans")}
    for p in parts:
        ids = np.array([text.setdefault(str(s), len(text)) for s in p["names"]])
        name.append(ids[p["name"]])
        for k in out:
            v = p[k]
            if k == "jseg":
                v = v + before
            if k == "spans" and len(v):
                v = v + [before, 0, 0, 0]
            out[k].append(v)
        before += len(p["count"])
    S = {k: np.concatenate(v) for k, v in out.items()}
    S["name"] = np.concatenate(name)
    return S, list(text)


def edges(S):
    """Cuts the segments at their junctions. Nodes: place in decimetres; edges: from, to, first and last point, segment, flags."""
    P, n = S["P"], len(S["count"])
    first = np.concatenate([[0], np.cumsum(S["count"])[:-1]])
    of = np.repeat(np.arange(n), S["count"])
    step = np.zeros(len(P))
    step[1:] = np.hypot(*np.diff(P.astype("f8"), axis=0).T)
    step[first] = 0
    run = np.cumsum(step)
    run -= np.repeat(run[first], S["count"])
    total = run[first + S["count"] - 1]
    share = run / np.maximum(np.repeat(total, S["count"]), 1e-6)
    # the point of the line next to each junction
    key = of + share * 0.999
    q = S["jseg"] + S["jat"].astype("f8") * 0.999
    k = np.clip(np.searchsorted(key, q), 1, len(key) - 1)
    k = np.where(np.abs(key[k - 1] - q) < np.abs(key[k] - q), k - 1, k)
    k = np.clip(k, first[S["jseg"]], first[S["jseg"]] + S["count"][S["jseg"]] - 1)
    o = np.lexsort((k, S["jseg"]))
    seg, at, jid = S["jseg"][o], k[o], S["jid"][o]
    ids, node = np.unique(jid, return_inverse=True)
    place = np.zeros((len(ids), 2), "i4")
    place[node] = P[at]
    m = np.nonzero((seg[1:] == seg[:-1]) & (at[1:] > at[:-1]))[0]
    E = dict(a=node[m], b=node[m + 1], p=at[m], q=at[m + 1], seg=seg[m])
    flag = S["flag"][E["seg"]].copy()
    if len(S["spans"]):
        # stretches of bridge and tunnel: an edge is one if its middle is
        mid = (share[E["p"]] + share[E["q"]]) / 2
        lo, hi = np.searchsorted(E["seg"], S["spans"][:, 0]), np.searchsorted(E["seg"], S["spans"][:, 0], "right")
        for (_, a, b, bit), i, j in zip(S["spans"], lo, hi):
            if j > i:
                flag[i:j] |= np.where((mid[i:j] >= a) & (mid[i:j] <= b), int(bit), 0).astype("u1")
    E |= dict(flag=flag, cls=S["cls"][E["seg"]], name=S["name"][E["seg"]])
    # what has no street at either end and is very short is noise
    return place, E


def chains(E, use, stop, same):
    """Joins edges that only follow one another. use: which edges; stop: nodes that stay; same: per edge a number that has to be equal.
    Returns a list of runs: [(edge, turned round), ...]."""
    idx = np.nonzero(use)[0]
    a, b = E["a"][idx], E["b"][idx]
    n = len(stop)
    ends = np.bincount(a, minlength=n) + np.bincount(b, minlength=n)
    # the two edges of every node with exactly two ends
    node = np.concatenate([a, b])
    edge = np.concatenate([np.arange(len(idx))] * 2)
    head = np.concatenate([np.zeros(len(idx), bool), np.ones(len(idx), bool)])
    m = (ends[node] == 2) & ~stop[node]
    node, edge, head = node[m], edge[m], head[m]
    o = np.argsort(node, kind="stable")
    e0, e1, h0, h1 = edge[o][::2], edge[o][1::2], head[o][::2], head[o][1::2]
    one = (E["flag"][idx] & ONEWAY) > 0
    ok = (e0 != e1) & (same[idx][e0] == same[idx][e1]) & (~one[e0] | (h0 != h1))
    # what follows at each end of an edge: ends are 2 e (its beginning) and 2 e + 1
    follow = np.full(len(idx) * 2, -1)
    x, y = e0[ok] * 2 + h0[ok], e1[ok] * 2 + h1[ok]
    follow[x], follow[y] = y, x
    follow = follow.tolist()
    done = bytearray(len(idx))
    runs = []
    for s in np.r_[np.nonzero((np.array(follow[::2]) < 0) | (np.array(follow[1::2]) < 0))[0], np.arange(len(idx))].tolist():
        if done[s]:
            continue
        end = 0 if follow[2 * s] < 0 else 1  # the end we begin at
        if follow[2 * s] >= 0 and follow[2 * s + 1] >= 0:
            end = 0  # a ring
        run, at = [], 2 * s + end
        while at >= 0 and not done[at >> 1]:
            done[at >> 1] = 1
            run.append((at >> 1, at & 1))
            at = follow[at ^ 1]
        # one-way roads run forward
        if one[run[0][0]] and run[0][1]:
            run = [(e, 0) for e, _ in reversed(run)]
        runs.append(run)
    return idx, runs


def zigzag(v):
    v = np.asarray(v, "i8")
    return np.where(v >= 0, v * 2, -v * 2 - 1)


def packed(v):
    """Whole numbers, seven bits to a byte, the eighth says that more follow."""
    v = np.asarray(v, "u8")
    size = np.maximum(1, (np.frompyfunc(int.bit_length, 1, 1)(v.astype(object)).astype(int) + 6) // 7) if len(v) and v.max() > 1 << 40 else 1 + sum((v >= 1 << (7 * k)).astype(int) for k in range(1, 6))
    out = np.zeros(int(size.sum()), "u1")
    at = np.concatenate([[0], np.cumsum(size)[:-1]]) if len(v) else np.zeros(0, int)
    for k in range(6):
        m = size > k
        out[at[m] + k] = ((v[m] >> np.uint64(7 * k)) & np.uint64(127)).astype("u1") | np.where(size[m] > k + 1, 128, 0).astype("u1")
    return out


def graph(place, P, E, text, use, stop, same, off, unit, path):
    """Writes one graph. off: how far the line may be from the road, unit: steps of its points, both in decimetres."""
    idx, runs = chains(E, use, stop, same)
    if not runs:
        return None
    size = np.array([len(r) for r in runs])
    e = idx[np.array([q[0] for r in runs for q in r])]
    turned = np.array([q[1] for r in runs for q in r], bool)
    run = np.repeat(np.arange(len(runs)), size)
    n = E["q"][e] - E["p"][e] + 1
    # indices of all points, turned edges backwards
    k = np.arange(n.sum()) - np.repeat(np.concatenate([[0], np.cumsum(n)[:-1]]), n)
    i = np.where(np.repeat(turned, n), np.repeat(E["q"][e], n) - k, np.repeat(E["p"][e], n) + k)
    xy, of = P[i].astype("f8"), np.repeat(run, n)
    ok = np.r_[True, (np.diff(of) > 0) | (np.abs(np.diff(xy, axis=0)).max(1) > 0)]
    xy, of = xy[ok], of[ok]
    d = np.hypot(*np.diff(xy, axis=0, prepend=xy[:1]).T)
    d[np.r_[True, np.diff(of) > 0]] = 0
    long = np.bincount(of, d, len(runs)) / 10
    start = np.concatenate([[0], np.cumsum(size)[:-1]])
    last = start + size - 1
    a = np.where(turned[start], E["b"][e[start]], E["a"][e[start]])
    b = np.where(turned[last], E["a"][e[last]], E["b"][e[last]])
    cls, flag, name = E["cls"][e[start]], E["flag"][e[start]], E["name"][e]
    # the name most of the way has
    part = np.bincount(np.repeat(np.arange(len(e)), n)[ok], d, len(e))
    if size.max() > 1:
        w = np.lexsort((-part, run))
        name = name[w][start]
    else:
        name = name[start]
    # speed: by class and surface, slower in bends
    dx, dy = np.diff(xy, axis=0, append=xy[-1:]).T
    angle = np.arctan2(dy, dx)
    inner = np.r_[False, (of[1:-1] == of[:-2]) & (of[1:-1] == of[2:]), False] if len(of) > 2 else np.zeros(len(of), bool)
    turn = np.zeros(len(of))
    turn[1:] = np.abs((np.diff(angle) + np.pi) % (2 * np.pi) - np.pi)
    bend = np.bincount(of, np.where(inner, turn, 0), len(runs))
    v = np.array(SPEED)[cls] * np.where(flag & LINK, 0.6, 1) * np.where(flag & DIRT, np.where(cls < 7, 0.6, 1), 1)
    v = np.minimum(v, 3.6 * np.sqrt(2.6 * np.maximum(long, 12) / np.maximum(bend, 0.02)))
    v = np.clip(v, 8, 120)
    lines = shapely.simplify(shapely.linestrings(xy, indices=of), off)
    xy, of = shapely.get_coordinates(lines, return_index=True)
    # nodes along a curve that keeps neighbours together
    nodes, back = np.unique(np.concatenate([a, b]), return_inverse=True)
    x, y = place[nodes].T
    h = hilbert((x - x.min()) // 40, (y - y.min()) // 40)
    order = np.argsort(h, kind="stable")
    rank = np.empty(len(nodes), int)
    rank[order] = np.arange(len(nodes))
    nodes = nodes[order]
    a, b = rank[back[: len(a)]], rank[back[len(a) :]]
    # edges by where they begin; those that may be driven both ways begin at the lower number
    swap = (a > b) & ~((flag & ONEWAY) > 0)
    a, b = np.where(swap, b, a), np.where(swap, a, b)
    o = np.lexsort((b, a))
    m = np.bincount(of, minlength=len(runs))
    first = np.concatenate([[0], np.cumsum(m)[:-1]])
    k = np.arange(m[o].sum()) - np.repeat(np.concatenate([[0], np.cumsum(m[o])[:-1]]), m[o])
    s, f = np.repeat(swap[o], m[o]), np.repeat(first[o], m[o])
    xy = np.round(xy[np.where(s, f + np.repeat(m[o], m[o]) - 1 - k, f + k)] / unit).astype("i8")
    inner = (k > 0) & (k < np.repeat(m[o], m[o]) - 1)
    # from the node where the edge begins to its first point, and on from point to point
    xy[k == 0] = np.floor(place[nodes[np.repeat(a[o], m[o])[k == 0]]] / unit + 0.5)  # as Math.round does
    step = np.diff(xy, axis=0, prepend=xy[:1])[inner]
    used, name = np.unique(name[o], return_inverse=True)
    labels = [text[q] for q in used]
    refs = sorted({q.split("|")[2] for q in labels if q} - {""})
    calls = sorted({"|".join(q.split("|")[:2]) for q in labels if q} - {"|"})
    ref_no, call_no = {r: i + 1 for i, r in enumerate(refs)}, {r: i + 1 for i, r in enumerate(calls)}
    ref = np.array([ref_no.get(q.split("|")[2], 0) if q else 0 for q in labels])[name]
    call = np.array([call_no.get("|".join(q.split("|")[:2]), 0) if q else 0 for q in labels])[name]
    x, y = place[nodes].T.astype("i8")
    flag = flag & ~np.uint8(0) & (LINK | ONEWAY | DIRT | BRIDGE | TUNNEL)
    data = dict(
        nx=packed(zigzag(np.diff(x, prepend=0))),
        ny=packed(zigzag(np.diff(y, prepend=0))),
        ea=packed(np.diff(a[o], prepend=0)),
        eb=packed(zigzag(b[o] - a[o])),
        ec=cls[o].astype("u1"),
        ef=flag[o].astype("u1"),
        ev=np.round(v[o]).astype("u1"),
        ek=packed(call),
        er=packed(ref),
        en=packed(m[o] - 2),
        px=packed(zigzag(step[:, 0])),
        py=packed(zigzag(step[:, 1])),
        # the names, one to a line
        names8=np.frombuffer("\n".join(calls).encode(), "u1"),
        refs8=np.frombuffer("\n".join(refs).encode(), "u1"),
    )
    size = write_png(path, raw_table(data, nodes=len(nodes), edges=len(o), unit=unit))
    return dict(nodes=len(nodes), edges=len(o), points=int(inner.sum()), km=long.sum() / 1000, bytes=size)


def hilbert(x, y, bits=20):
    """How far along a Hilbert curve a place lies."""
    x, y = x.astype("i8"), y.astype("i8")
    d = np.zeros(len(x), "i8")
    s = 1 << (bits - 1)
    while s:
        rx, ry = ((x & s) > 0).astype("i8"), ((y & s) > 0).astype("i8")
        d += s * s * ((3 * rx) ^ ry)
        flip = ry == 0
        fx, fy = np.where(rx == 1, s - 1 - (x & (s - 1)), x & (s - 1)), np.where(rx == 1, s - 1 - (y & (s - 1)), y & (s - 1))
        x, y = np.where(flip, fy, x & (s - 1)), np.where(flip, fx, y & (s - 1))
        s >>= 1
    return d


def build(squares, only=None):
    S, text = together([f for i, j in squares if (f := STORE / f"{i}_{j}.npz").exists()])
    say(f"{len(S['count']):,} segments, {len(S['P']):,} points, {len(text):,} names")
    place, E = edges(S)
    P = S["P"]
    S.clear()
    A, B = np.floor((place[:, 0] / 10 - WEST) / LAND).astype(int), np.floor((place[:, 1] / 10 - SOUTH) / LAND).astype(int)
    tile = A * 1000 + B
    # where a road leaves a land tile there is a node on both sides, in the main graph as well
    crossing = tile[E["a"]] != tile[E["b"]]
    stop = np.zeros(len(place), bool)
    stop[E["a"][crossing]] = stop[E["b"][crossing]] = True
    main = E["cls"] <= MAIN
    say(f"{len(place):,} junctions, {len(E['a']):,} edges, {main.sum():,} of main roads")
    # main roads: one number of the highway, one class; where there is no number, one name
    number = np.array([hash(q.split("|")[2] or q) & 0xFFFFFFF if q else 0 for q in text])
    way = E["cls"].astype("i8") * 8 + (E["flag"] & (LINK | ONEWAY))
    big = number[E["name"]] * 64 + way
    fine = (E["name"].astype("i8") * 256 + E["flag"]) * 8 + E["cls"]
    if only is None:
        q = graph(place, P, E, text, main, stop, big, 30, 20, OUT / "net" / "main.png")
        say(f"main graph: {q}")
        q = graph(place, P, E, text, E["cls"] <= 1, stop & False, big, 80, 40, OUT / "net" / "trunk.png")
        say(f"motorways and trunk roads: {q}")
    # nodes of the main graph stay nodes in the tiles
    idx = np.nonzero(main)[0]
    ends = np.bincount(E["a"][idx], minlength=len(place)) + np.bincount(E["b"][idx], minlength=len(place))
    _, runs = chains(E, main, stop, big)
    e, t = np.array([r[0] for r in runs]).T
    f, u = np.array([r[-1] for r in runs]).T
    stop[np.where(t, E["b"][idx[e]], E["a"][idx[e]])] = True
    stop[np.where(u, E["a"][idx[f]], E["b"][idx[f]])] = True
    home = tile[np.minimum(E["a"], E["b"])]
    home = np.where(crossing, np.minimum(tile[E["a"]], tile[E["b"]]), home)
    o = np.argsort(home, kind="stable")
    keys, at = np.unique(home[o], return_index=True)
    total, index = dict(nodes=0, edges=0, bytes=0), {}
    for k, part in zip(keys, np.split(o, at[1:])):
        a, b = int(np.floor((k + 500) / 1000)), 0
        b = int(k - a * 1000)
        if only is not None and (a, b) not in only:
            continue
        part.sort()
        q = graph(place, P, {n: v[part] for n, v in E.items()}, text, np.ones(len(part), bool), stop, fine[part], 12, 5, OUT / "net" / f"{a}_{b}.png")
        if q:
            index[f"{a}_{b}"] = q["edges"]
            for n in total:
                total[n] += q[n]
    say(f"{len(index)} tiles: {total}")
    return index


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--only", help="land tiles, as A_B,A_B")
    p.add_argument("--squares", help="read only these square degrees, as lon_lat,lon_lat")
    a = p.parse_args()
    STORE.mkdir(exist_ok=True)
    if a.squares:
        squares = [tuple(map(int, q.split("_"))) for q in a.squares.split(",")]
    else:
        squares = [(i, j) for i in range(97, 106) for j in range(5, 21) if shapely.intersects(country(), shapely.box(i, j, i + 1, j + 1))]
    for q in squares:
        if not (STORE / f"{q[0]}_{q[1]}.npz").exists():
            gather(*q)
    only = {tuple(map(int, q.split("_"))) for q in a.only.split(",")} if a.only else None
    index = build(squares, only)
    if only is None:
        from map_base import write_json

        write_json(OUT / "net" / "index.json", {"tiles": sorted(index)})


if __name__ == "__main__":
    main()
