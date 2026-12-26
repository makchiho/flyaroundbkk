#!/usr/bin/env python3
"""The railway lines of Thailand as smooth curves with their stations: js/th/transit/data/rail.json and rail-ID.bin.

Every line is walked through the track network between the stations named below (shortest way), moved to the middle of the two tracks
where there are two, smoothed, and thinned to knots. A line that shares its first part with another one takes that part over as it is,
so trains of both run in the same timetable there and the track is drawn once."""

import json
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
import pyarrow.parquet as pq
import shapely
from pyproj import Transformer
from scipy.ndimage import gaussian_filter1d, median_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree

RAW, OUT = Path(sys.argv[1]), Path(sys.argv[2])
to = Transformer.from_crs(4326, 32647, always_xy=True).transform
EO, NO = 665500, 1520000


def en(lon, lat):
    x, y = to(lon, lat)
    return np.asarray(x) - EO, np.asarray(y) - NO


# id, name th, name en, kind, line it shares its beginning with, stations it goes by (lon, lat)
LINES = [
    ["north", "สายเหนือ", "Northern Line", "srt", None, [(100.5403, 13.8037), (100.5830, 14.3567), (100.7247, 14.4497), (100.6157, 14.8020), (100.1300, 15.7230), (100.2650, 16.8060), (100.0960, 17.6250), (100.0530, 17.9870), (99.5050, 18.2790), (99.0170, 18.7838)]],
    ["ubon", "สายตะวันออกเฉียงเหนือ (อุบลราชธานี)", "Northeastern Line (Ubon)", "srt", "north", [(100.5403, 13.8037), (100.7247, 14.4497), (100.9200, 14.5260), (101.4150, 14.7030), (102.0790, 14.9720), (103.1070, 14.9995), (103.4930, 14.8890), (104.3310, 15.1200), (104.8570, 15.2257)]],
    ["nongkhai", "สายตะวันออกเฉียงเหนือ (หนองคาย)", "Northeastern Line (Nong Khai)", "srt", "ubon", [(100.5403, 13.8037), (100.7247, 14.4497), (102.0790, 14.9720), (102.4290, 15.5920), (102.8260, 16.4270), (102.8020, 17.4060), (102.7200, 17.8505)]],
    ["south", "สายใต้", "Southern Line", "srt", None, [(100.5403, 13.8037), (100.0610, 13.8250), (99.8140, 13.5270), (99.9550, 12.5670), (99.7960, 11.8140), (99.1770, 10.4960), (99.2300, 9.1080), (99.6750, 8.1650), (100.0840, 7.6190), (100.4660, 7.0030), (101.2860, 6.5430), (101.9630, 6.0310)]],
    ["padang", "สายชุมทางหาดใหญ่–ปาดังเบซาร์", "Padang Besar Branch", "srt", None, [(100.4660, 7.0030), (100.3260, 6.6650)]],
    ["namtok", "สายกาญจนบุรี–น้ำตก", "Kanchanaburi and Nam Tok Line", "srt", None, [(100.4797, 13.7597), (100.0610, 13.8250), (99.5230, 14.0310), (99.1680, 14.1050), (99.0667, 14.2300)]],
    ["mahachai", "สายแม่กลอง (วงเวียนใหญ่–มหาชัย)", "Maeklong Railway (Maha Chai)", "local", None, [(100.4910, 13.7205), (100.2768, 13.5480)]],
    ["maeklong", "สายแม่กลอง (บ้านแหลม–แม่กลอง)", "Maeklong Railway (Mae Klong)", "local", None, [(100.2640, 13.5430), (99.9990, 13.4070)]],
    ["east", "สายตะวันออก", "Eastern Line", "srt", None, [(100.5170, 13.7390), (100.7800, 13.7260), (101.0700, 13.6920), (101.8250, 13.8900), (102.5010, 13.6900)]],
    ["pattaya", "สายตะวันออก (พัทยา)", "Eastern Seaboard Line", "srt", "east", [(100.5170, 13.7390), (101.0700, 13.6920), (100.9240, 13.1660), (100.9200, 12.9330), (100.9580, 12.7230)]],
    ["buayai", "สายแก่งคอย–บัวใหญ่", "Kaeng Khoi and Bua Yai Line", "srt", None, [(101.0020, 14.5870), (101.8260, 15.7980), (102.4290, 15.5920)]],
    ["kantang", "สายกันตัง", "Kantang Branch", "srt", None, [(99.6750, 8.1650), (99.6070, 7.5570), (99.5130, 7.4110)]],
    ["nakhonsi", "สายนครศรีธรรมราช", "Nakhon Si Thammarat Branch", "srt", None, [(99.7710, 8.2440), (99.9710, 8.4330)]],
    ["suphan", "สายสุพรรณบุรี", "Suphan Buri Branch", "srt", None, [(99.9260, 13.8080), (100.1080, 14.4600)]],
]
# city lines: id, th, en, kind, where to begin and end; only their own segments (by the words in the name)
CITY = [
    ["sukhumvit", "สายสุขุมวิท", "Sukhumvit Line", "bts", ["สุขุมวิท", "สายสีเขียว"], [(100.6470, 13.9320), (100.5341, 13.7456), (100.6080, 13.5680)]],
    ["silom", "สายสีลม", "Silom Line", "bts", ["สีลม"], [(100.5290, 13.7465), (100.4577, 13.7208)]],
    ["blue", "สายสีน้ำเงิน", "Blue Line", "mrt", ["สีน้ำเงิน"], [(100.4730, 13.7300), (100.4090, 13.7110)]],
    ["bluenorth", "สายสีน้ำเงิน (ท่าพระ–เตาปูน)", "Blue Line (Tha Phra to Tao Poon)", "mrt", ["สีน้ำเงิน"], [(100.4745, 13.7305), (100.5308, 13.8062)]],
    ["purple", "สายสีม่วง", "Purple Line", "mrt", ["สีม่วง"], [(100.5308, 13.8062), (100.3960, 13.8925)]],
    ["airlink", "แอร์พอร์ต เรล ลิงก์", "Airport Rail Link", "arl", ["เอราวัน", "แอร์พอร์ต"], [(100.5350, 13.7565), (100.7510, 13.6980)]],
    ["pink", "สายสีชมพู", "Pink Line", "mono", ["สีชมพู"], [(100.5150, 13.8610), (100.7060, 13.8130)]],
    ["yellow", "สายสีเหลือง", "Yellow Line", "mono", ["สีเหลือง"], [(100.5745, 13.8055), (100.6100, 13.6440)]],
]

rows = [r for r in pq.read_table(RAW / "segment.parquet").to_pylist() if r["subtype"] == "rail"]
names = lambda r: (r["names"] or {}).get("primary") or ""


class Net:
    """The track network as a graph whose nodes are the points of the map."""

    def __init__(self, rows):
        self.id, self.xy, i, j, w = {}, [], [], [], []
        self.lines, self.flag = [], {}
        for r in rows:
            g = shapely.from_wkb(r["geometry"])
            c = shapely.get_coordinates(g)
            x, y = en(c[:, 0], c[:, 1])
            k = [self.node(a, p, q) for a, p, q in zip(map(tuple, np.round(c, 7)), x, y)]
            d = np.hypot(np.diff(x), np.diff(y))
            i += k[:-1]
            j += k[1:]
            w += list(d)
            s = np.r_[0, np.cumsum(d)] / max(d.sum(), 0.01)
            f = np.zeros(len(d), int)
            level = np.zeros(len(d), int)
            for q in r["rail_flags"] or []:
                a, b = q["between"] or (0, 1)
                v = sum({"is_bridge": 1, "is_tunnel": 2, "is_covered": 4}.get(z, 0) for z in q["values"])
                f[(s[1:] > a + 1e-6) & (s[:-1] < b - 1e-6)] |= v
            for q in r["level_rules"] or []:
                a, b = q["between"] or (0, 1)
                level[(s[1:] > a + 1e-6) & (s[:-1] < b - 1e-6)] = q["value"]
            for a, b, v, l in zip(k[:-1], k[1:], f, level):
                self.flag[(a, b)] = self.flag[(b, a)] = (int(v), int(l))
            self.lines.append(shapely.LineString(np.c_[x, y]))
        n = len(self.xy)
        self.xy = np.array(self.xy)
        # A train cannot turn on the spot, so the way is found from rail to rail (a piece between two points, in one direction) and not
        # from point to point: on from one piece to the next only where they meet at a flat angle.
        i, j = np.r_[i, j], np.r_[j, i]
        w = np.r_[w, w]
        good = w > 0.01
        self.a, self.b, w = i[good], j[good], w[good]
        self.leaving = defaultdict(list)
        for e, q in enumerate(self.a):
            self.leaving[int(q)].append(e)
        d = self.xy[self.b] - self.xy[self.a]
        d /= np.hypot(*d.T)[:, None]
        r, c = [], []
        for e, q in enumerate(self.b):
            for f in self.leaving[int(q)]:
                if d[e] @ d[f] > (0.6 if min(w[e], w[f]) > 4 else 0.2):
                    r.append(e)
                    c.append(f)
        # The map leaves out some points and draws others for one direction only: from a track to the one beside it, at a price.
        cost = [w[f] for f in c]
        close = cKDTree(self.xy)
        for e, q in enumerate(self.b):
            for o in close.query_ball_point(self.xy[q], 14):
                gap = self.xy[o] - self.xy[q]
                if o == q or abs(gap @ d[e]) > 13 or gap @ d[e] < -4:
                    continue
                for f in self.leaving[int(o)]:
                    if d[e] @ d[f] > 0.97:
                        r.append(e)
                        c.append(f)
                        cost.append(w[f] + 300 + 20 * np.hypot(*gap))
        m = len(self.a)
        self.w = w
        self.g = coo_matrix((cost, (r, c)), (m, m)).tocsr()
        self.near = cKDTree(self.xy)
        self.tree = shapely.STRtree(self.lines)

    def node(self, key, x, y):
        if key not in self.id:
            self.id[key] = len(self.xy)
            self.xy.append((x, y))
        return self.id[key]

    def route(self, stops):
        """Points of the way that passes close to every stop."""
        start = int(self.near.query(en(*stops[0]))[1])
        from_ = self.leaving[start]
        way = []
        for stop in stops[1:]:
            d, before, _ = dijkstra(self.g, indices=from_, return_predecessors=True, min_only=True)
            here = np.array(en(*stop))
            for reach in (60, 200, 600, 1500):
                ends = np.flatnonzero(np.isin(self.b, self.near.query_ball_point(here, reach)) & np.isfinite(d))
                if len(ends):
                    break
            else:
                far = self.xy[self.b[np.isfinite(d)]]
                raise SystemExit(f"no way to {stop}, nearest {np.hypot(*(far - here).T).min():.0f} m")
            if reach > 200:
                print("   ", stop, "reached within", reach)
            e = int(ends[np.argmin(d[ends] + 3 * np.hypot(*(self.xy[self.b[ends]] - here).T))])
            leg = [e]
            while before[leg[-1]] >= 0:
                leg.append(int(before[leg[-1]]))
            way += leg[::-1][1 if way else 0 :]
            from_ = [e]
        return [int(self.a[way[0]])] + [int(self.b[e]) for e in way]


def resample(x, y, step):
    s = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(y)))]
    keep = np.r_[True, np.diff(s) > 1e-6]
    n = max(2, int(round(s[-1] / step)) + 1)
    t = np.linspace(0, s[-1], n)
    return np.interp(t, s[keep], x[keep]), np.interp(t, s[keep], y[keep]), s


def smooth(v, sigma):
    """Gaussian that leaves the ends where they are."""
    a = 2 * v[0] - v[1:200][::-1]
    b = 2 * v[-1] - v[-200:-1][::-1]
    return gaussian_filter1d(np.r_[a, v, b], sigma)[len(a) : len(a) + len(v)]


def tracks(net, x, y):
    """How far to the left the second track lies at each point, 0 where there is none."""
    nx, ny = -np.gradient(y), np.gradient(x)
    l = np.hypot(nx, ny)
    nx, ny = nx / l, ny / l
    pick = np.arange(0, len(x), 3)
    cut = shapely.linestrings(np.stack([np.c_[x - nx * 7.5, y - ny * 7.5], np.c_[x + nx * 7.5, y + ny * 7.5]], 1)[pick])
    a, b = net.tree.query(cut, "intersects")
    p = shapely.intersection(cut[a], np.array(net.lines, dtype=object)[b])
    o = np.zeros(len(pick))
    for i, q in zip(a, p):
        for c in shapely.get_coordinates(q):
            d = (c[0] - x[pick[i]]) * nx[pick[i]] + (c[1] - y[pick[i]]) * ny[pick[i]]
            if 2.6 < abs(d) < 7.2 and (o[i] == 0 or abs(d) < abs(o[i])):
                o[i] = d
    return np.repeat(o, 3)[: len(x)]


def runs(mask, least):
    """[from, to) of the stretches where mask holds, gaps and stretches shorter than `least` closed or dropped."""
    m = mask.copy()
    for want in (False, True):
        e = np.flatnonzero(np.diff(np.r_[0, (m == want).astype(int), 0]))
        for a, b in zip(e[::2], e[1::2]):
            if b - a < least and (a > 0 or want) and (b < len(m) or want):
                m[a:b] = not want
    e = np.flatnonzero(np.diff(np.r_[0, m.astype(int), 0]))
    return list(zip(e[::2].tolist(), e[1::2].tolist()))


def knots(x, y, tol):
    """Points to keep so that no other is further than tol from the curve through them; no two further apart than 250 m."""
    P = shapely.LineString(np.c_[x, y])
    c = shapely.get_coordinates(shapely.simplify(P, tol))
    at = {(round(a, 4), round(b, 4)): i for i, (a, b) in enumerate(zip(x, y))}
    k = [at[(round(a, 4), round(b, 4))] for a, b in c]
    out = [k[0]]
    for a, b in zip(k, k[1:]):
        n = int(np.ceil((b - a) / 50))
        out += [a + (b - a) * q // n for q in range(1, n + 1)]
    return np.array(sorted(set(out)))


STEP = 5.0
infra = pq.read_table(RAW / "infrastructure.parquet").to_pylist()
stations = []
for r in infra:
    if r["class"] in ("railway_station", "railway_halt", "subway_station"):
        c = shapely.from_wkb(r["geometry"]).centroid
        n = r["names"] or {}
        t = dict(r["source_tags"] or [])
        if n.get("primary"):
            common = dict(n.get("common") or [])
            stations.append((*map(float, en(c.x, c.y)), n["primary"], common.get("en") or t.get("name:en") or "", r["class"], t))
SX = cKDTree(np.array([s[:2] for s in stations]))


def line(net, stops, base=None, city=False):
    nodes = net.route(stops)
    P = net.xy[nodes]
    fl = np.array([net.flag[(a, b)] for a, b in zip(nodes, nodes[1:])])
    x, y, s0 = resample(P[:, 0], P[:, 1], STEP)
    at = np.clip(np.searchsorted(s0, np.linspace(0, s0[-1], len(x)), "right") - 1, 0, len(fl) - 1)
    flag, level = fl[at, 0], fl[at, 1]
    o = tracks(net, x, y)
    two = np.zeros(len(x), bool)
    for a, b in runs(o != 0, int((600 if city else 1500) / STEP)):
        two[a:b] = True
    # the middle between both tracks; the side can change where the way takes a crossover
    side = np.where(two, o / 2, 0)
    hole = two & (o == 0)
    if hole.any():
        i = np.arange(len(x))
        side[hole] = np.interp(i[hole], i[~hole], side[~hole])
    side = median_filter(side, 41)
    side = gaussian_filter1d(side, 12)
    nx, ny = -np.gradient(y), np.gradient(x)
    l = np.hypot(nx, ny)
    x, y = x + nx / l * side, y + ny / l * side
    x, y = smooth(x, 18 / STEP), smooth(y, 18 / STEP)
    x, y, _ = resample(x, y, STEP)
    n = min(len(x), len(two))
    if base:  # the shared part exactly as it is there
        bx, by, bt, bf, bl = base["full"]
        d, k = cKDTree(np.c_[bx, by]).query(np.c_[x, y])
        far = np.flatnonzero(d > 3.5)
        far = far[far > 200]
        j = int(far[0]) if len(far) else len(x) - 1
        kj = int(k[j])
        # glide from the one to the other over 300 m
        m = min(60, j)
        a = np.linspace(0, 1, m) ** 2 * (3 - 2 * np.linspace(0, 1, m))
        back = [max(0, kj - m + q) for q in range(m)]
        sx, sy = x[j - m : j] * a + bx[back] * (1 - a), y[j - m : j] * a + by[back] * (1 - a)
        c = kj - m
        x, y = np.r_[bx[:c], sx, x[j:]], np.r_[by[:c], sy, y[j:]]
        two, flag, level = (np.r_[p[:c], q[j - m :]] for p, q in ((bt, two), (bf, flag), (bl, level)))
        shared = c * STEP
    else:
        shared = 0
    n = min(len(x), len(two), len(flag), len(level))
    return dict(full=(x[:n], y[:n], two[:n], flag[:n], level[:n]), shared=shared)


SPARE = {"Krung Thep Aphiwat Central Terminal": "Krung Thep Aphiwat"}


def along(L, kind):
    """The stations by the line: [metres along, side, th, en, rank]. Rank 1 is the largest, 5 a halt."""
    x, y = L["full"][:2]
    t = cKDTree(np.c_[x, y])
    out = []
    pts = SX.query_ball_point(np.c_[x[::20], y[::20]], 160)
    for i in sorted({i for q in pts for i in q}):
        e, n, th, eng, cls, tag = stations[i]
        d, k = t.query((e, n))
        srt = kind in ("srt", "local")
        urban = tag.get("station") in ("subway", "light_rail", "monorail") or cls == "subway_station"
        if d > (90 if srt else 130) or srt == urban or tag.get("disused") == "yes" or tag.get("abandoned") == "yes":
            continue
        c = tag.get("railway:station_category", "")
        rank = 5 if cls == "railway_halt" else int(c) if c.isdigit() else 3
        k = int(np.clip(k, 1, len(x) - 2))
        dx, dy = x[k + 1] - x[k - 1], y[k + 1] - y[k - 1]
        side = 1 if dx * (n - y[k]) - dy * (e - x[k]) > 0 else -1
        out.append([round(k * STEP), side, th, eng, rank, d])
    out.sort()
    best = []
    for q in out:  # the same place mapped twice
        if best and q[0] - best[-1][0] < (400 if kind in ("srt", "local") else 300):
            if (q[4], q[5]) < (best[-1][4], best[-1][5]):
                best[-1] = q
        else:
            best.append(q)
    return [q[:5] for q in best]


index = {"lines": []}
done = {}


def write(id, th, eng, kind, L):
    x, y, two, flag, level = L["full"]
    k = knots(x, y, 0.12)
    X, Y = np.round(x[k] * 100).astype(int), np.round(y[k] * 100).astype(int)
    d = np.c_[np.diff(X), np.diff(Y)]
    assert np.abs(d).max() < 32767
    d.astype("<i2").T.tobytes()
    (OUT / f"rail-{id}.bin").write_bytes(d.astype("<i2").T.tobytes())
    spans = lambda m, least: [[a * 5, b * 5] for a, b in runs(m, least)]
    e = dict(
        id=id, th=th, en=eng, kind=kind, at=[int(X[0]), int(Y[0])], n=len(k), len=round((len(x) - 1) * STEP),
        box=[int(x.min()), int(y.min()), int(x.max()), int(y.max())],
        two=spans(two, 100), bridge=[[a * 5, b * 5, int(level[a:b].max())] for a, b in runs((flag & 1) > 0, 3)], tunnel=spans((flag & 2) > 0, 3),
        stations=along(L, kind),
    )  # fmt: skip
    if L["shared"]:
        e["shares"] = [L["base"], L["shared"]]
    index["lines"].append(e)
    h = np.unwrap(np.arctan2(np.gradient(y), np.gradient(x)))
    r = 1 / np.maximum(np.abs(np.gradient(gaussian_filter1d(h, 3))) / STEP, 1e-6)
    print(f"{id:10} {len(x)*STEP/1000:7.1f} km {len(k):6} knots, two tracks {sum(b-a for a,b in e['two'])/1000:.0f} km, {len(e['stations'])} stations, tightest {r[10:-10].min():.0f} m, bridges {len(e['bridge'])}, tunnels {len(e['tunnel'])}", flush=True)


main = Net([r for r in rows if r["class"] == "standard_gauge" and "KTM" not in names(r)])
for id, th, eng, kind, base, stops in LINES:
    L = line(main, stops, done.get(base))
    L["base"] = base
    done[id] = L
    write(id, th, eng, kind, L)
for id, th, eng, kind, words, stops in CITY:
    own = [r for r in rows if any(w in names(r) for w in words) and r["class"] not in ("unknown", "funicular")]
    if not own:
        print(id, "nothing found")
        continue
    try:
        L = line(Net(own), stops, city=True)
    except SystemExit as e:
        print(id, e)
        continue
    write(id, th, eng, kind, L)
(OUT / "rail.json").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")))
print("rail.json", (OUT / "rail.json").stat().st_size)
