"""The airports: runways, taxiways, aprons, stands, and the ways aeroplanes take between them, from the map of the country.

    nice -n 10 python3 pipeline/country/transit_air.py RAW OUT      RAW: what transit_fetch.py left (infrastructure.parquet); writes OUT/air.json

Everything is in whole decimetres from the middle of the airport, east and north. After it: node pipeline/country/transit_air.mjs, which adds the
heights and works out a timetable in which nobody gets in anybody's way.
"""
import heapq
import json
import math
import sys

import pyarrow.parquet as pq
import shapely
from pyproj import Transformer
from shapely.ops import unary_union

RAW, OUT = sys.argv[1:3]
E0, N0 = 665500, 1520000
UTM = Transformer.from_crs(4326, 32647, always_xy=True)
# id, longitude, latitude, name, direction of landing (degrees, clockwise from north), minutes between landings, who comes: j jets with one aisle,
# w wide ones, p with airscrews
PLACES = [
    ("bkk", 100.750, 13.690, "สุวรรณภูมิ", "Suvarnabhumi", 194, 3, "jwjjw"),
    ("dmk", 100.607, 13.912, "ดอนเมือง", "Don Mueang", 210, 4, "jjj"),
    ("cnx", 98.963, 18.767, "เชียงใหม่", "Chiang Mai", 0, 6, "jjpj"),
    ("hkt", 98.310, 8.113, "ภูเก็ต", "Phuket", 90, 5, "jwjj"),
    ("kbv", 98.986, 8.099, "กระบี่", "Krabi", 320, 12, "jjp"),
    ("usm", 100.062, 9.548, "สมุย", "Samui", 170, 10, "ppj"),
    ("hdy", 100.393, 6.933, "หาดใหญ่", "Hat Yai", 260, 14, "j"),
    ("uth", 102.788, 17.386, "อุดรธานี", "Udon Thani", 300, 16, "jjp"),
    ("ubp", 104.870, 15.251, "อุบลราชธานี", "Ubon Ratchathani", 230, 20, "jp"),
    ("kkc", 102.784, 16.467, "ขอนแก่น", "Khon Kaen", 30, 18, "jp"),
    ("cei", 99.883, 19.952, "เชียงราย", "Chiang Rai", 30, 16, "j"),
    ("urt", 99.136, 9.133, "สุราษฎร์ธานี", "Surat Thani", 220, 18, "jp"),
    ("nst", 99.945, 8.540, "นครศรีธรรมราช", "Nakhon Si Thammarat", 10, 20, "jp"),
    ("utp", 101.005, 12.680, "อู่ตะเภา", "U-Tapao", 180, 25, "jw"),
    ("phs", 100.279, 16.783, "พิษณุโลก", "Phitsanulok", 320, 25, "jp"),
    ("tdx", 102.319, 12.275, "ตราด", "Trat", 50, 40, "p"),
    ("hgn", 97.976, 19.301, "แม่ฮ่องสอน", "Mae Hong Son", 110, 45, "p"),
    ("lpt", 99.504, 18.271, "ลำปาง", "Lampang", 360, 40, "p"),
    ("nnt", 100.783, 18.808, "น่าน", "Nan", 20, 40, "pj"),
    ("bfv", 103.253, 15.230, "บุรีรัมย์", "Buri Ram", 40, 40, "jp"),
    ("roi", 103.774, 16.117, "ร้อยเอ็ด", "Roi Et", 360, 45, "jp"),
    ("sno", 104.119, 17.195, "สกลนคร", "Sakon Nakhon", 50, 40, "jp"),
    ("kop", 104.643, 17.384, "นครพนม", "Nakhon Phanom", 330, 40, "jp"),
    ("loe", 101.722, 17.439, "เลย", "Loei", 10, 45, "jp"),
    ("tst", 99.617, 7.509, "ตรัง", "Trang", 260, 30, "j"),
    ("unn", 98.586, 9.778, "ระนอง", "Ranong", 20, 45, "p"),
    ("naw", 101.743, 6.520, "นราธิวาส", "Narathiwat", 20, 45, "j"),
    ("cjm", 99.362, 10.711, "ชุมพร", "Chumphon", 60, 45, "p"),
    ("ths", 99.818, 17.238, "สุโขทัย", "Sukhothai", 360, 45, "p"),
    ("maq", 98.545, 16.700, "แม่สอด", "Mae Sot", 270, 45, "p"),
    ("hhq", 99.951, 12.636, "หัวหิน", "Hua Hin", 340, 60, "p"),
    ("pyy", 98.437, 19.372, "ปาย", "Pai", 10, 0, ""),
]
MOST = {"bkk": 26, "dmk": 16, "hkt": 12}


def plain(g):
    if g.is_empty:
        return []
    return [p for q in getattr(g, "geoms", [g]) for p in (plain(q) if hasattr(q, "geoms") else [q])]


class Net:
    def __init__(self, lines):
        self.at, self.near = [], []
        self.seen = {}
        for L in lines:
            c = list(L.segmentize(40).coords)
            for a, b in zip(c, c[1:]):
                i, j = self.node(a), self.node(b)
                if i != j:
                    d = math.dist(self.at[i], self.at[j])
                    self.near[i].append((j, d))
                    self.near[j].append((i, d))

    def node(self, p):
        for dx in (0, -1, 1):
            for dy in (0, -1, 1):
                k = (round(p[0] / 2) + dx, round(p[1] / 2) + dy)
                if k in self.seen:
                    return self.seen[k]
        self.seen[round(p[0] / 2), round(p[1] / 2)] = len(self.at)
        self.at.append((p[0], p[1]))
        self.near.append([])
        return len(self.at) - 1

    def join(self, reach):
        """ties loose ends to the nearest node of another piece: the map leaves gaps"""
        for i in range(len(self.at)):
            if len(self.near[i]) != 1:
                continue
            group = self.group(i)
            best = min(((math.dist(self.at[i], q), j) for j, q in enumerate(self.at) if j not in group), default=(1e9, 0))
            if best[0] < reach:
                self.near[i].append((best[1], best[0]))
                self.near[best[1]].append((i, best[0]))

    def group(self, i):
        S, todo = {i}, [i]
        while todo:
            for j, _ in self.near[todo.pop()]:
                if j not in S:
                    S.add(j)
                    todo.append(j)
        return S

    def ways(self, start, bad):
        """shortest ways from one node; sharp turns cost, and so do the nodes in bad"""
        D, back, H = {}, {}, [(0, start, -1)]
        while H:
            d, i, p = heapq.heappop(H)
            if i in D:
                continue
            D[i], back[i] = d, p
            for j, w in self.near[i]:
                if j in D:
                    continue
                c = w
                if p >= 0:
                    a, b, e = self.at[p], self.at[i], self.at[j]
                    u, v = (b[0] - a[0], b[1] - a[1]), (e[0] - b[0], e[1] - b[1])
                    q = (u[0] * v[0] + u[1] * v[1]) / (math.hypot(*u) * math.hypot(*v) + 1e-9)
                    c += 4000 if q < -0.35 else 250 if q < 0.3 else 0
                heapq.heappush(H, (d + c + (3000 if j in bad else 0), j, i))
        return D, back


def main():
    table = pq.read_table(f"{RAW}/infrastructure.parquet", columns=["class", "subtype", "source_tags", "geometry", "bbox"])
    rows = [r for r in table.to_pylist() if r["subtype"] == "airport"]
    out = []
    for pid, lon, lat, th, en, land, beat, who in PLACES:
        ce, cn = UTM.transform(lon, lat)
        ce, cn = round(ce), round(cn)
        got = {"runway": [], "taxiway": [], "apron": [], "airport_gate": []}

        def here(p):
            x, y = UTM.transform(p[:, 0], p[:, 1])
            q = p.copy()
            q[:, 0], q[:, 1] = x - ce, y - cn
            return q

        for r in rows:
            b = r["bbox"]
            if r["class"] not in got or abs((b["xmin"] + b["xmax"]) / 2 - lon) > 0.05 or abs((b["ymin"] + b["ymax"]) / 2 - lat) > 0.05:
                continue
            got[r["class"]].append((shapely.transform(shapely.from_wkb(r["geometry"]), here), dict(r["source_tags"] or [])))
        runs = []
        for g, tags in got["runway"]:
            if g.geom_type != "LineString" or g.length < 800:
                continue
            a, b = g.coords[0], g.coords[-1]
            head = math.degrees(math.atan2(b[0] - a[0], b[1] - a[1])) % 360
            if abs((head - land + 180) % 360 - 180) > 90:
                a, b, head = b, a, (head + 180) % 360
            try:
                w = float(tags.get("width", 0))
            except ValueError:
                w = 0
            runs.append({"a": a, "b": b, "w": min(60, w or (45 if g.length > 1500 else 20)), "head": head, "len": math.dist(a, b)})
        runs.sort(key=lambda r: -r["len"])
        if not runs:
            print(pid, "no runway")
            continue
        apron = [p for g, _ in got["apron"] if "Polygon" in g.geom_type for p in plain(g.buffer(0))]
        taxi = [g for g, _ in got["taxiway"] if g.geom_type == "LineString" and g.length > 3]
        ground = unary_union(apron) if apron else None
        # with two runways one is for landing and the other for leaving; of three the two that lie nearest to the halls
        first, last = (runs[0], runs[1]) if len(runs) > 1 else (runs[0], runs[0])
        if pid == "bkk":
            first, last = sorted(runs, key=lambda r: r["a"][0] + r["b"][0])[1:3]

        def along(r, p):
            u = ((r["b"][0] - r["a"][0]) / r["len"], (r["b"][1] - r["a"][1]) / r["len"])
            d = (p[0] - r["a"][0], p[1] - r["a"][1])
            return d[0] * u[0] + d[1] * u[1], d[1] * u[0] - d[0] * u[1]

        gates = [g.centroid.coords[0] for g, _ in got["airport_gate"]]
        # the map often ends with the taxiway: a stand before each gate, nose towards it, or side by side on the apron where no gates are known
        room = 62 if "w" in who else 44
        lanes = unary_union(taxi)
        spurs, spots = [], []

        def spot(p, q):
            """an aeroplane at p that comes from q on the taxiway; whether there is room for it"""
            if any(math.dist(p, o) < room for o in spots) or any(abs(along(r, p)[1]) < 90 for r in runs):
                return False
            d = math.dist(p, q)
            spots.append(p)
            spurs.append(shapely.LineString([p, (q[0] + (q[0] - p[0]) / d, q[1] + (q[1] - p[1]) / d)]))
            return True

        for g in gates:
            q = lanes.interpolate(lanes.project(shapely.Point(g))).coords[0]
            d = math.dist(g, q)
            if 45 < d < 220:
                spot((g[0] + (q[0] - g[0]) * 24 / d, g[1] + (q[1] - g[1]) * 24 / d), q)
        if len(spots) < 3 and ground is not None:
            free = ground.buffer(-17)
            for L in taxi:
                for k in range(int(L.length / 12)):
                    q, q1 = L.interpolate(k * 12 + 6).coords[0], L.interpolate(k * 12 + 7).coords[0]
                    if len(spots) >= MOST.get(pid, 8) or not free.contains(shapely.Point(q)):
                        continue
                    side = along(first, q)[1] > 0
                    n = (-(q1[1] - q[1]), q1[0] - q[0])
                    if (along(first, (q[0] + n[0], q[1] + n[1]))[1] > along(first, q)[1]) != side:
                        n = (-n[0], -n[1])
                    p = (q[0] + n[0] * 48, q[1] + n[1] * 48)
                    if free.contains(shapely.Point(p)) and lanes.distance(shapely.Point(p)) > 34:
                        spot(p, q)
        if len(spots) < 3 and ground is not None:  # small fields: anywhere on the apron, far from the runway first
            free = ground.buffer(-15)
            x0, y0, x1, y1 = ground.bounds
            grid = [(x, y) for x in range(int(x0), int(x1), 9) for y in range(int(y0), int(y1), 9) if free.contains(shapely.Point(x, y))]
            for p in sorted(grid, key=lambda p: -abs(along(first, p)[1])):
                q = lanes.interpolate(lanes.project(shapely.Point(p))).coords[0]
                if len(spots) < 3 and 25 < math.dist(p, q) < 260:
                    spot(p, q)
        net = Net(plain(unary_union(taxi + spurs)))
        net.join(40)
        on = {i for i, p in enumerate(net.at) for r in runs if abs(along(r, p)[1]) < 25 and -80 < along(r, p)[0] < r["len"] + 80}
        stands = [net.node(p) for p in spots]
        if len(stands) < 3 and ground is not None:  # where a taxiway just ends on the apron
            for i in range(len(net.at)):
                if len(net.near[i]) == 1 and i not in on and ground.buffer(12).contains(shapely.Point(net.at[i])):
                    if all(math.dist(net.at[i], net.at[j]) > room for j in stands):
                        stands.append(i)
        exits = [i for i in on if abs(along(first, net.at[i])[1]) < 14]
        entries = [i for i in on if abs(along(last, net.at[i])[1]) < 14]
        need = 1500 if first["len"] > 2300 else 0.62 * first["len"]
        routes = []
        for i in stands:
            D, back = net.ways(i, on)

            def way(j):
                P = [j]
                while back[P[-1]] >= 0:
                    P.append(back[P[-1]])
                return [net.at[k] for k in P]

            # whoever has not slowed down before the turning turns round further on and comes back; whoever joins the runway late goes back to its start
            a = [(D[j] + (0.4 * (s - need) if s > need else 2.5 * (need - s) + 900), j) for j in exits if j in D for s in [along(first, net.at[j])[0]]]
            b = [(D[j] + 2.5 * s + (900 if s > 200 else 0), j) for j in entries if j in D for s in [along(last, net.at[j])[0]]]
            if not a or not b:
                continue
            come, go = way(min(a)[1]), way(min(b)[1])[::-1]
            if len(come) > 1 and len(go) > 1:
                routes.append((net.at[i], come, go))
        routes = routes[: MOST.get(pid, 8)]
        d = lambda P: [round(v * 10) for p in P for v in p[:2]]
        out.append({
            "id": pid, "th": th, "en": en, "E": ce - E0, "N": cn - N0, "beat": beat, "who": who,
            "runs": [{"a": d([r["a"]]), "b": d([r["b"]]), "w": r["w"], "head": round(r["head"], 2)} for r in runs],
            "land": runs.index(first), "leave": runs.index(last),
            "taxi": [d(g.simplify(0.4).coords) for g in taxi],
            "apron": [d(p.simplify(0.8).exterior.coords[:-1]) for p in apron if p.area > 300],
            "gates": d(gates),
            "stands": [{"at": d([p]), "in": d(a), "out": d(b)} for p, a, b in routes],
        })  # fmt: skip
        print(pid, "runs", len(runs), "taxi", len(taxi), "apron", len(apron), "stands", len(stands), "with ways", len(routes),
              "exit at", sorted({round(along(first, a[0])[0]) for _, a, b in routes}), "entry at", sorted({round(along(last, b[-1])[0]) for _, a, b in routes}), "of", round(first["len"]))
    json.dump(out, open(f"{OUT}/air.json", "w"), ensure_ascii=False, separators=(",", ":"))


main()
