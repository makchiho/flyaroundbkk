"""Roads and rail of a block as centre lines with width, class, surface, name, bridges and tunnels.

Flags: 1 link, 2 one-way, 4 has heights, 8 unpaved, 16 bridge, 32 tunnel, 64 track. A bridge is one line from bank to bank, whatever the map
cut it into, and hangs between the heights of the ground at its two ends; its heights, if it has any, are what it rises above that."""

import numpy as np
import pyarrow as pa
import shapely

import map_ways as ways
from map_base import BLOCK, box_of, degrees, finished, metres, names
from map_fetch import batches
from map_rim import trim

import roads as city

LINK, ONEWAY, HIGH, DIRT, BRIDGE, TUNNEL, TRACK = 1, 2, 4, 8, 16, 32, 64
WIDTH = {**city.WIDTH, "track": 2.8, "pedestrian": 4.5, "narrow_gauge": 4.6}
CLASS = {**city.CLASS, "track": 6, "pedestrian": 6, "narrow_gauge": 8}
UNPAVED = {"unpaved", "gravel", "dirt"}
COLUMNS = "id geometry subtype class names road_surface road_flags rail_flags level_rules access_restrictions connectors routes width_rules sources".split()
AROUND = 3000  # metres beyond the block that count for the heights of its viaducts
LONGEST = 2200  # metres of road in one piece: it is drawn with the cell its middle lies in
LONGEST_BRIDGE = 5000

# metres a lane and the two shoulders together, by class
BY_LANES = [(3.6, 4.2), (3.5, 4.0), (3.5, 3.4), (3.3, 2.4), (3.2, 1.2), (2.9, 0.4), (2.8, 0.4)]


def ref_of(routes):
    """Number of the highway: 1 to 4 digits, or a letter code of the province."""
    best = ""
    for r in routes or []:
        q, net = (r.get("ref") or "").strip(), r.get("network") or ""
        if q and len(q) <= 9 and not net.startswith(("AH", "ASEAN", "TH:ahn")) and not q.startswith("AH") and (not best or len(q) < len(best)):
            best = q
    return best


def read(box):
    """Table of all segments that touch the box (country metres)."""
    w, s, e, n = degrees(box)
    # long roads begin outside: a tenth of a degree is more than any of them measures here
    t = [q for q in batches("transportation", "segment", (w - 0.12, s - 0.12, e, n), COLUMNS)]
    return pa.concat_tables(t, promote_options="permissive") if t else None


def cut_line(p, s, a, b):
    """The part of a line between two places along it."""
    u = np.concatenate([[a], s[(s > a + 0.05) & (s < b - 0.05)], [b]])
    return np.column_stack([np.interp(u, s, p[:, 0]), np.interp(u, s, p[:, 1])])


def length_along(p):
    return np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])


def pieces(t, box):
    """Lists [class, width, flags, points, level at each point or None, None, name (en, th, ref), first and last connector]."""
    get = lambda k: t[k].to_pylist() if k in t.column_names else [None] * t.num_rows
    sub, cls, levels, road, rail, access, label, surface, routes = map(
        get, "subtype class level_rules road_flags rail_flags access_restrictions names road_surface routes".split()
    )
    c, i = shapely.get_coordinates(shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)), return_index=True)
    P, start = metres(c), np.searchsorted(i, np.arange(t.num_rows + 1))
    lo, hi = np.minimum.reduceat(P, start[:-1]), np.maximum.reduceat(P, start[:-1])
    near = (lo[:, 0] < box[2]) & (hi[:, 0] > box[0]) & (lo[:, 1] < box[3]) & (hi[:, 1] > box[1])
    number, lanes, drawn = ways.of_segments(get("sources"))
    for k in np.nonzero(near)[0]:
        if sub[k] not in ("road", "rail") or cls[k] not in CLASS or (sub[k] == "rail" and cls[k] == "unknown"):
            continue
        p = P[start[k] : start[k + 1]]
        s = length_along(p)
        length = s[-1]
        flags = (road if sub[k] == "road" else rail)[k] or []
        every = {v for r in flags for v in r["values"]}
        if length < 0.5 or every & city.OUT:
            continue
        span = lambda what: [tuple(r.get("between") or (0, 1)) for r in flags if what in r["values"]]
        bridge, tunnel = span("is_bridge"), span("is_tunnel")
        raised = [(r["value"], *(r.get("between") or (0, 1))) for r in (levels[k] or []) if (r.get("value") or 0) > 0]
        if cls[k] == "monorail" and not bridge and not tunnel:
            bridge = [(0, 1)]
        if cls[k] in ("subway", "light_rail") and not bridge:
            continue
        link = "is_link" in every
        one_way = any((r.get("when") or {}).get("heading") == "backward" for r in access[k] or [] if r.get("access_type") == "denied")
        head = int(link) * LINK | int(one_way) * ONEWAY | (TRACK if cls[k] == "track" else 0)
        w = WIDTH.get(cls[k], 4.6) * (0.62 if link else 1)
        if lanes[k] and sub[k] == "road" and cls[k] != "track":
            # so many metres a lane, and the shoulders of such a road
            lane, edge = (3.6, 1.2) if link else BY_LANES[min(CLASS[cls[k]], 6)]
            w = min(max(lanes[k] * lane + edge * (0.72 if one_way and not link else 1), 0.6 * w), 2.6 * w)
        if 0.5 < drawn[k] / w < 2:
            w = float(drawn[k])
        en, th = names(label[k]) if label[k] else ("", "")
        name = (en, th, number[k] or ref_of(routes[k])) if sub[k] == "road" else (en, th, "")
        # paved or not, from place to place; a track is unpaved unless the map says otherwise
        soil = [(tuple(r.get("between") or (0, 1)), r["value"] in UNPAVED) for r in surface[k] or [] if r.get("value") not in (None, "unknown")]
        marks = sorted({0.0, 1.0, *(v for q in bridge + tunnel for v in q), *(v for q, _ in soil for v in q)})
        for a, b in zip(marks[:-1], marks[1:]):
            if (b - a) * length < 0.4:
                continue
            m = (a + b) / 2
            on, below = (any(u <= m <= v for u, v in L) for L in (bridge, tunnel))
            dirt = next((d for (u, v), d in soil if u <= m <= v), cls[k] == "track")
            f = head | (DIRT if dirt and not on else 0) | (BRIDGE if on else 0) | (TUNNEL if below and not on else 0)
            q = p if (a, b) == (0.0, 1.0) else cut_line(p, s, a * length, b * length)
            level = max([v for v, u, z in raised if u - 1e-9 <= m <= z + 1e-9], default=1) if on else 0
            yield [CLASS[cls[k]], w, f, q, level if on else None, None, name]


def joined_bridges(L):
    """Consecutive pieces of one bridge as one line, and all other lines."""
    key = lambda p: (round(p[0] * 4), round(p[1] * 4))
    bridges = [r for r in L if r[2] & BRIDGE]
    rest = [r for r in L if not r[2] & BRIDGE]
    ends = {}
    for r in bridges:
        for q in (0, -1):
            ends.setdefault(key(r[3][q]), []).append(r)
    busy = {}  # places where a road that is no bridge begins or ends: there is ground
    for r in rest:
        if not r[2] & TUNNEL:
            for q in (0, -1):
                busy[key(r[3][q])] = True
    done, out = set(), []
    for r in bridges:
        if id(r) in done:
            continue
        done.add(id(r))
        line = [r]
        for side in (-1, 0):
            while True:
                tip = line[side][3][side] if side else line[0][3][0]
                k = key(tip)
                if k in busy or len(ends[k]) != 2:
                    break
                other = next((q for q in ends[k] if id(q) not in done), None)
                here = line[side]
                if other is None or other[0] != here[0] or (other[2] ^ here[2]) & (LINK | ONEWAY):
                    break
                # the same direction along the line, or it is another road that only meets here
                forward = key(other[3][0]) == k
                if forward != (side == -1):
                    if other[2] & ONEWAY:
                        break
                    other[3] = other[3][::-1]
                done.add(id(other))
                line.append(other) if side else line.insert(0, other)
        if len(line) > 1:
            p = np.concatenate([line[0][3], *(q[3][1:] for q in line[1:])])
            r = [r[0], r[1], r[2], p, max(q[4] for q in line), None, next((q[6] for q in line if any(q[6])), r[6])]
        out.append(r)
    return rest, out, busy


def dense(p, step):
    """More points on a line, the old ones kept."""
    s = length_along(p)
    u = np.unique(np.concatenate([s, np.linspace(0, s[-1], max(2, int(s[-1] / step) + 1))]))
    return np.column_stack([np.interp(u, s, p[:, 0]), np.interp(u, s, p[:, 1])])


def raise_bridges(rest, bridges, busy):
    """Heights: viaducts and flyovers climb over what lies under them, bridges over water only arch a little."""
    key = lambda p: (round(p[0] * 4), round(p[1] * 4))
    if not bridges:
        return
    # which bridges cross a road or a railway
    low = [r for r in rest if not r[2] & TUNNEL and r[0] < 9 and not r[2] & TRACK]
    over = np.zeros(len(bridges), bool)
    if low:
        tree = shapely.STRtree([shapely.linestrings(r[3]) for r in low])
        lines = [shapely.linestrings(r[3]) for r in bridges]
        a, b = tree.query(lines, predicate="crosses")
        for i, j in zip(a, b):
            q = shapely.intersection(lines[i], tree.geometries[j])
            p, e = shapely.get_coordinates(q), bridges[i][3][[0, -1]]
            # a crossing at its very end is the junction where it begins
            if len(p) and np.hypot(*(p[:1] - e).T).min() > 5:
                over[i] = True
    for i, r in enumerate(bridges):
        if r[0] >= 9 or r[4] > 1 or not (key(r[3][0]) in busy and key(r[3][-1]) in busy):
            over[i] = True  # high above ground, or a branch of something that is
    # neighbours of a flyover belong to it
    at = {}
    for i, r in enumerate(bridges):
        for q in (0, -1):
            at.setdefault(key(r[3][q]), []).append(i)
    todo = list(np.nonzero(over)[0])
    while todo:
        i = todo.pop()
        for q in (0, -1):
            for j in at[key(bridges[i][3][q])]:
                if not over[j]:
                    over[j] = True
                    todo.append(j)
    high = []
    for i, r in enumerate(bridges):
        s = length_along(r[3])
        if over[i]:
            r[3] = dense(r[3], 18)
            r[4] = np.full(len(r[3]), float(r[4]))
            high.append(r)
        elif s[-1] > 36 and r[0] < 7:
            r[3] = dense(r[3], 16)
            s = length_along(r[3])
            t = s / s[-1]
            r[4] = min(0.022 * s[-1], 5.5) * (1 - (2 * t - 1) ** 2) ** 0.8
        else:
            r[4] = None
    city.climb(high + [r for r in rest if r[4] is None])
    for r in high:
        if not (key(r[3][0]) in busy and key(r[3][-1]) in busy):
            r[2] &= ~BRIDGE  # it ends in the air, at another one: no bank to hang it between


def rounded(p, most=np.radians(62)):
    """A smooth curve through the points of a bend, where the map only has corners: hairpins, roads in the hills."""
    if len(p) < 4:
        return p
    d = np.diff(p, axis=0)
    l = np.hypot(*d.T)
    ok = l > 0.3
    if not ok.all():
        p = p[np.r_[True, ok[:-1], True]] if ok[-1] else np.concatenate([p[:-1][np.r_[True, ok[:-1]]], p[-1:]])
        if len(p) < 4:
            return p
        d = np.diff(p, axis=0)
        l = np.hypot(*d.T)
    a = np.arctan2(d[:, 1], d[:, 0])
    turn = np.abs((np.diff(a) + np.pi) % (2 * np.pi) - np.pi)
    # a corner is smooth if it is one of several in a row and no street corner
    bend = np.r_[0, turn, 0]
    t0, t1 = bend[:-1], bend[1:]
    worst = np.maximum(t0, t1)
    soft = (worst >= 0.03) & (worst <= most) & (l >= 2.5) & (l <= 140)
    if not soft.any():
        return p
    # tangents: the middle direction at each end, straight on at the ends of the line
    u = d / l[:, None]
    e0, e1 = u.copy(), u.copy()
    e0[1:] = e1[:-1] = u[:-1] * l[1:, None] + u[1:] * l[:-1, None]
    e0, e1 = (e * (l / np.maximum(np.hypot(*e.T), 1e-9))[:, None] for e in (e0, e1))
    n = np.where(soft, np.clip(np.ceil((t0 + t1) / 0.16), 2, 8), 1).astype(int)
    k = np.repeat(np.arange(len(n)), n)
    t = ((np.arange(len(k)) - np.repeat(np.cumsum(n) - n, n) + 1) / n[k])[:, None]
    q = (2 * t**3 - 3 * t**2 + 1) * p[k] + (t**3 - 2 * t**2 + t) * e0[k] + (3 * t**2 - 2 * t**3) * p[k + 1] + (t**3 - t**2) * e1[k]
    return np.concatenate([p[:1], q])


def slim(p, h, off):
    """Only the points that matter: within off metres in plan, and three times as exact in height."""
    if len(p) < 3:
        return p, h
    if h is None:
        return shapely.get_coordinates(shapely.simplify(shapely.linestrings(p), off)), None
    # heights need the length along the line; simplify works in plan only, so plan and profile are thinned together by hand
    s = length_along(p)
    keep = np.zeros(len(p), bool)
    keep[[0, -1]] = True
    todo = [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        if b - a < 2:
            continue
        t = ((s[a + 1 : b] - s[a]) / max(s[b] - s[a], 1e-9))[:, None]
        e = np.maximum(np.hypot(*(p[a] + (p[b] - p[a]) * t - p[a + 1 : b]).T) / off, np.abs(h[a] + (h[b] - h[a]) * t[:, 0] - h[a + 1 : b]) / 0.15)
        m = int(e.argmax())
        if e[m] > 1:
            m += a + 1
            keep[m] = True
            todo += [(a, m), (m, b)]
    return p[keep], h[keep]


def lines(I, J, table=None):
    """Everything drawn in the block: [class, width, flags, points, heights or None, name], long roads in pieces."""
    box = box_of(I, J, BLOCK)
    wide = (box[0] - AROUND, box[1] - AROUND, box[2] + AROUND, box[3] + AROUND)
    t = read(wide) if table is None else table
    if t is None:
        return []
    L = [r[:7] for r in pieces(t, wide)]
    rest, bridges, busy = joined_bridges(L)
    raise_bridges(rest, bridges, busy)
    out = []
    for r in [*rest, *bridges]:
        c, w, f, p, h, _, name = r
        lo, hi = p.min(0), p.max(0)
        if lo[0] > box[2] or hi[0] < box[0] or lo[1] > box[3] or hi[1] < box[1] or finished(*lo) and finished(*hi) and finished(*p[len(p) // 2]):
            continue
        if h is not None and np.max(h) < 0.4:
            h = None
        if f & TUNNEL and length_along(p)[-1] < 25:
            f &= ~TUNNEL  # under a building or a bridge
        if h is None and c < 7:
            p = rounded(p)
        p, h = slim(p, h, 0.3 if c < 6 else 0.4)
        s = length_along(p)
        n = 1 if f & BRIDGE and s[-1] < LONGEST_BRIDGE else max(1, int(np.ceil(s[-1] / LONGEST)))
        for k in range(n):
            a, b = s[-1] * k / n, s[-1] * (k + 1) / n
            q, g = (p, h) if n == 1 else (cut_line(p, s, a, b), None)
            if n > 1 and h is not None:
                u = np.concatenate([[a], s[(s > a + 0.05) & (s < b - 0.05)], [b]])
                g = np.interp(u, s, h)
            out.append([c, w, f | (HIGH if g is not None else 0), q, g, name])
    return trim(out)
