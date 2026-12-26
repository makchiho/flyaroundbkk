#!/usr/bin/env python3
"""Names: provinces and districts with their outlines (th/areas.png), the places of the whole country worth knowing (th/places.png), and
everything else by land tiles of 20 km (th/places/A_B.png). python pipeline/country/map_places.py  Layout: th/FORMAT.md."""

import json
import pickle
import re
import sys
from collections import Counter
from pathlib import Path

import numpy as np
import pyarrow as pa
import shapely

sys.path.insert(0, str(Path(__file__).resolve().parent))
from map_base import LAND, OUT, WORK, country, metres, names, raw_table, say, square, write_json, write_png
from map_fetch import EDGE, batches
from net import packed, zigzag

# Homes of the royal family, and what is named after them, are not places to go to here
ROYAL = re.compile(
    r"palace|royal|\bking('s)?\b|queen|princ(e|ess)\b|\bh\.?r\.?h\b|\brama ?(i|v|x)+\b|bhumibol|sirikit|sirindhorn|chulabhorn|galyani|rajjaprabha|srinagarind|vajira|ubol ?rat|monarch|"
    r"klai ?kang|bhubing|phu ?phing|chitra?lada|vimanmek|marukh?ath|mrigad|rajabhakti|chulalongkorn|somde[tj]|maharaj\b|kanchana(ph|p)isek|chaloem|chalerm|chet?sadabod|mahidol|rambhai|"
    r"พระราชวัง|ตำหนัก|พระที่นั่ง|เฉลิมพระเกียรติ|สมเด็จพระ|พระบรม|พระบาทสมเด็จ|ราชานุสาวรีย์|ในหลวง|พระเจ้าอยู่หัว|พระราชดำริ|ภูมิพล|สิริกิติ์|สิรินธร|จุฬาภรณ์|กัลยาณิ|รัชชประภา|"
    r"ศรีนครินทร|วชิราลงกรณ|วชิรา|อุบลรัตน์|เจ้าฟ้า|ไกลกังวล|ภูพิงค์|จิตรลดา|วิมานเมฆ|มฤคทายวัน|ราชภักดิ์|จุฬาลงกรณ์|มหิดล|รำไพพรรณี|กาญจนาภิเษก|เจษฎาบดินทร์|มหาราช|โรงพยาบาลสมเด็จ|อนุสาวรีย์ ?(พระ|สมเด็จ|พ่อขุน|ร\.|ร\d)",
    re.I,
)
COURT = re.compile(r"^วัง|วัง$|\bwang\b", re.I)  # a palace, where the kind of place allows it: elsewhere the word means a pool in a river
STEP = 10  # metres: the grid the borders lie on


def table(theme, kind, columns, box=EDGE, keep=None):
    t = [keep(q) if keep else q for q in batches(theme, kind, box, columns)]
    return pa.concat_tables([q for q in t if q.num_rows], promote_options="permissive")


def strings(t, k):
    return np.array([v or "" for v in t[k].to_pylist()])


def named(t):
    return t.filter(pa.compute.is_valid(t["names"]))


# ---- provinces and districts ----
def areas():
    """[(province number, en, th, outline in metres)] of the districts, and the provinces' names."""
    here = lambda t: t.filter(pa.compute.equal(t["country"], "TH"))
    A = table("divisions", "division_area", ["names", "subtype", "class", "country", "region", "division_id", "geometry"], keep=here)
    D = table("divisions", "division", ["id", "names", "subtype", "class", "country", "region", "population", "capital_of_divisions", "geometry"], keep=here)
    rows = [r for r in A.to_pylist() if r["class"] == "land"]
    provinces = sorted((r for r in rows if r["subtype"] == "region"), key=lambda r: r["region"])
    code = {r["region"]: i for i, r in enumerate(provinces)}
    trim = lambda s, *cut: next((s[: -len(c)] if s.endswith(c) else s[len(c) :] for c in cut if s.endswith(c) or s.startswith(c)), s).strip()
    P = []
    for r in provinces:
        en, th = names(r["names"])
        P.append([trim(en, " Province"), trim(th, "จังหวัด")])
    county = [r for r in rows if r["subtype"] == "county"]
    geo = shapely.transform(shapely.make_valid(shapely.from_wkb([r["geometry"] for r in county])), metres)
    point = {r["id"]: metres(shapely.get_coordinates(shapely.from_wkb(r["geometry"])))[0] for r in D.to_pylist() if r["subtype"] == "county"}
    say(f"{len(P)} provinces, {len(county)} districts")
    return P, provinces, code, county, geo, point, D


def thai_names(county, geo, spots, provinces):
    """The map has the districts in English only. How people there write it: the name after the word for district in what the places in it are
    called, first of all its office."""
    tree = shapely.STRtree(shapely.points(spots["x"], spots["y"]))
    out = []
    of, at = tree.query(geo, predicate="contains")
    found = {}
    for k, i in zip(of, at):
        found.setdefault(k, []).append(i)
    word = re.compile(r"(?:อำเภอ|เขต|อ\.)\s*([\u0e01-\u0e4e]{2,24})")
    for k, r in enumerate(county):
        votes = Counter()
        en = names(r["names"])[0]
        for i in found.get(k, ()):
            s = spots["th"][i]
            for m in word.findall(s):
                votes[m] += 12 if s.startswith(("ที่ว่าการ", "สำนักงานเขต")) else 1
        # whole words are cut off by nothing in Thai: prefer the shorter of two where one begins like the other
        best = votes.most_common(6)
        th = ""
        if best:
            th, n = best[0]
            for q, m in best[1:]:
                if th.startswith(q) and m > n * 0.25 and len(q) > 2:
                    th, n = q, m
        if th == "เมือง":
            th += next(v for k_, v in ((p["region"], names(p["names"])[1].removeprefix("จังหวัด")) for p in provinces) if k_ == r["region"])
        # three districts bear the name of a member of the royal family: they stay without
        out.append(["", ""] if en in ("Chulabhorn", "Galyani Vadhana", "Ubolratana") else [en, th])
    return out


def rings(g, least=40_000):
    """Outer rings on the grid of borders, tiny islands left out; holes only if large."""
    out = []
    parts = sorted(shapely.get_parts(g), key=shapely.area, reverse=True)
    for i, p in enumerate(parts):
        if p.geom_type != "Polygon" or i and p.area < least:
            continue
        for q in [p.exterior, *(h for h in p.interiors if shapely.Polygon(h).area > least)]:
            c = np.round(shapely.get_coordinates(q)[:-1] / STEP).astype("i8")
            c = c[np.r_[True, (np.diff(c, axis=0) != 0).any(1)]]
            if len(c) > 2:
                out.append(c)
    return out


def write_areas(P, code, county, geo, point, label):
    parent = np.array([code[r["region"]] for r in county])
    o = np.lexsort(([q[0] for q in label], parent))
    county, geo, parent, label = [county[i] for i in o], geo[o], parent[o], [label[i] for i in o]
    snapped = shapely.set_precision(geo, 0.5)
    thin = shapely.coverage_simplify(snapped, 150, simplify_boundary=True)
    whole = [shapely.union_all(shapely.set_precision(thin[parent == k], STEP), grid_size=STEP) for k in range(len(P))]
    data = {}
    for key, shapes in (("d", thin), ("p", whole)):
        R = [rings(g) for g in shapes]
        flat = [r for q in R for r in q]
        xy = np.concatenate(flat)
        data |= {
            key + "r": packed([len(q) for q in R]),
            key + "n": packed([len(r) for r in flat]),
            key + "x": packed(zigzag(np.diff(xy[:, 0], prepend=0))),
            key + "y": packed(zigzag(np.diff(xy[:, 1], prepend=0))),
        }
        say(f"  {key}: {len(flat)} rings, {len(xy):,} points")
    at = [point.get(r["division_id"]) for r in county]
    at = np.array([shapely.get_coordinates(shapely.point_on_surface(g))[0] if q is None else q for q, g in zip(at, thin)])
    n = write_png(OUT / "areas.png", raw_table(data, step=STEP, provinces=P, districts=[[*q, int(k), *map(int, np.round(a))] for q, k, a in zip(label, parent, at)]))
    say(f"areas.png {n / 1e3:.0f} kB; without a Thai name: {sum(not q[1] for q in label)}")
    # which province a point lies in
    return np.array(whole, object)


# ---- places ----
def fame(n, wikidata):
    """How well known something is: in how many languages the map has its name, and whether the encyclopedias know it."""
    return len((n or {}).get("common") or []) + (3 if wikidata else 0)


def gather():
    """Everything with a name, as rows [kind, en, th, x, y, size, fame], and the points of the places theme for the districts' names."""
    rows = []

    def put(kind, t, size=None, more=0):
        g = shapely.transform(shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)), metres)
        c = shapely.get_coordinates(shapely.point_on_surface(g))
        area = np.sqrt(shapely.area(g)) if size is None else np.broadcast_to(size, len(g))
        wiki = t["wikidata"].to_pylist() if "wikidata" in t.column_names else [None] * t.num_rows
        for n, q, a, w in zip(t["names"].to_pylist(), c, area, wiki):
            en, th = names(n)
            if en or th:
                rows.append([kind, en, th, q[0], q[1], float(a or 0), fame(n, w) + more])

    base = lambda kind, extra=(): table("base", kind, ["names", "subtype", "class", "wikidata", "geometry", *extra], keep=named)
    of = lambda t, *c: t.filter(pa.compute.is_in(t["class"], pa.array(c)))
    t = base("land", ["elevation"])
    put("island", of(t, "island", "islet", "archipelago"))
    put("beach", of(t, "beach"))
    q = of(t, "peak", "volcano")
    put("peak", q, np.nan_to_num(q["elevation"].to_numpy(zero_copy_only=False).astype(float)))
    put("cave", of(t, "cave_entrance"))
    put("cape", of(t, "peninsula", "cliff"))
    t = base("water")
    put("waterfall", of(t, "waterfall"))
    put("spring", of(t, "hot_spring", "geyser"))
    put("bay", of(t, "bay"))
    put("cape", of(t, "cape"))
    put("lake", of(t, "lake", "reservoir", "lagoon"))
    t = base("infrastructure")
    put("airport", of(t, "international_airport", "domestic_airport", "regional_airport", "airport"))
    put("station", of(t, "railway_station", "railway_halt"), 0)
    put("bus", of(t, "bus_station"))
    put("pier", of(t, "pier", "ferry_terminal"), 0)
    put("view", of(t, "viewpoint"), 0)
    put("dam", of(t, "dam"))
    t = base("land_use")
    put("park", of(t, "national_park"), more=2)
    put("reserve", of(t, "strict_nature_reserve", "species_management_area", "nature_reserve"))
    put("wat", of(t, "religious"))
    put("garden", of(t, "garden", "park"))
    put("zoo", of(t, "zoo", "theme_park", "water_park"), more=2)
    put("university", of(t, "university"))
    put("hospital", of(t, "hospital"))
    put("golf", of(t, "golf_course"))
    put("school", of(t, "school"))
    q = table("buildings", "building", ["names", "class", "geometry"], keep=lambda t: named(of(t, "temple", "monastery", "shrine")))
    put("wat", q)
    say(f"  {len(rows):,} names from the map")
    kinds = {
        "buddhist_place_of_worship": "wat",
        "gas_station": "fuel",
        "convenience_store": "shop",
        "grocery_store": "shop",
        "supermarket": "shop",
        "market": "market",
        "farmers_market": "market",
        "hospital": "hospital",
        "museum": "museum",
        "beach": "beach",
        "waterfall": "waterfall",
        "police_station": "police",
        "historic_site": "historic",
        "monument": "historic",
        "scenic_viewpoint": "view",
        "viewpoint": "view",
        "hot_spring": "spring",
        "cave": "cave",
        "muslim_place_of_worship": "mosque",
        "christian_place_of_worship": "church",
    }
    spots = {"x": [], "y": [], "th": []}
    seen = Counter()
    for t in batches("places", "place", EDGE, ["names", "basic_category", "confidence", "geometry"]):
        cat, sure = t["basic_category"].to_pylist(), t["confidence"].to_numpy(zero_copy_only=False)
        seen.update(cat)
        label = [(n or {}).get("primary") or "" for n in t["names"].to_pylist()]
        office = np.array([("อำเภอ" in s or "เขต" in s or "อ." in s) for s in label])
        use = np.array([c in kinds for c in cat]) & (sure > 0.55)
        if not (office | use).any():
            continue
        g = metres(shapely.get_coordinates(shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False))))
        for i in np.nonzero(office)[0]:
            spots["x"].append(g[i, 0])
            spots["y"].append(g[i, 1])
            spots["th"].append(label[i])
        for i in np.nonzero(use)[0]:
            k = kinds[cat[i]]
            en, th = names(t["names"][i].as_py())
            rows.append([k, en, th, *g[i], 0.0, float(sure[i]) - 2])
    say(f"  {len(rows):,} with those of the places theme")
    (OUT.parent / "work" / "map" / "categories.txt").write_text("\n".join(f"{n} {c}" for c, n in seen.most_common())) if (OUT.parent / "work" / "map").exists() else None
    return rows, spots


# what to keep of each kind for the whole country: how many at most, and how near two of the same name may be
FEW = dict(island=700, beach=700, peak=700, waterfall=800, park=170, wat=1500, airport=70, station=760, pier=360, view=400, cave=260, spring=130)
FEW |= dict(dam=110, lake=160, bay=220, cape=110, zoo=100, garden=160, university=150, reserve=120)
WAT = re.compile(r"^(วัด|สำนักสงฆ์|ที่พักสงฆ์|พระธาตุ|ธรรมสถาน)|\bwat\b|^phra that|temple", re.I)
NOISE = re.compile(r"^(wpt|poi|view ?point|จุดชมวิว|beach|waterfall|น้ำตก|cave|ถ้ำ|pier|ท่าเรือ|island|เกาะ|หาด|temple|วัด|hot spring|market|ตลาด)\s*\d*$", re.I)


# What the places theme says of itself is often wrong: these words have to be in the name
SURE = dict(
    wat=WAT.pattern,
    museum=r"museum|gallery|พิพิธภัณ|หอศิลป์",
    church=r"church|chapel|cathedral|คริสต|โบสถ์|อาสนวิหาร|วัดพระคริส|วัดแม่พระ|วัดนักบุญ",
    shrine=r"ศาลเจ้า|โรงเจ|shrine",
    mosque=r"มัสยิด|สุเหร่า|บาลาเซาะ|mosque|masjid",
    hospital=r"โรงพยาบาล(?!ส่งเสริม|สัตว์|ส่่ง)|^รพ\.(?!สต)|hospital",
    clinic=r"ส่งเสริมสุขภาพ|รพ\.?สต|อนามัย",
    market=r"^ตลาด|^กาด|market|bazaar",
    beach=r"หาด|อ่าว|beach|\bhat\b|\bao\b|\bbay\b",
    waterfall=r"น้ำตก|waterfall|\bfalls\b|nam ?tok",
    view=r"จุดชมวิว|view|^ดอย|^ผา|^ภู|^เขา|skywalk|สกายวอล์ค",
    spring=r"น้ำพุร้อน|บ่อน้ำร้อน|hot spring",
    cave=r"ถ้ำ|cave|\btham\b",
    police=r"ตำรวจ|^สภ|police",
    historic=r"^ปราสาท|^กู่|โบราณสถาน|อุทยานประวัติ|เมืองโบราณ|เมืองเก่า|^กำแพงเมือง|^ประตู|^ป้อม|ปรางค์|^prasat|historical park|ancient|fort\b|อนุสาวรีย์|monument",
)
SURE = {k: re.compile(v, re.I) for k, v in SURE.items()}
ABROAD = re.compile(r"\bHSK\b|hutan|farther india|malay penin|indochin", re.I)


def clean(rows):
    """Without what is not a place, doubles, and names of shops."""
    out, at = [], {}
    order = {"wat": 60, "shop": 25, "fuel": 60, "hospital": 150, "market": 90, "beach": 400, "waterfall": 500, "view": 200, "pier": 150, "station": 500, "island": 800}
    for r in sorted(rows, key=lambda r: -r[6]):
        kind, en, th, x, y, size, f = r
        if kind in ("shop", "fuel"):
            en = th = ""  # no brands
        else:
            if f < -0.9:
                if kind == "church" and SURE["shrine"].search(en + th):
                    kind = r[0] = "shrine"
                elif kind == "hospital" and SURE["clinic"].search(th):
                    kind = r[0] = "clinic"
                if kind in SURE and not (SURE[kind].search(en) or SURE[kind].search(th)):
                    continue
            if ABROAD.search(en) or ROYAL.search(en) or ROYAL.search(th) or kind in ("historic", "museum", "garden") and (COURT.search(en) or COURT.search(th)) or NOISE.match(th or en) or NOISE.match(en or th):
                continue
            if kind == "wat" and not (WAT.search(en) or WAT.search(th)):
                continue
            if kind == "wat" and th.startswith("วัด"):
                th = re.split(r"[\s(]", th)[0] if len(re.split(r"[\s(]", th)[0]) > 4 else th
            if max(len(en), len(th)) < 2 or len(en) > 80 or len(th) > 70:
                continue
        reach = order.get(kind, 250)
        k = (kind, int(x // reach), int(y // reach))
        near = [q for i in (-1, 0, 1) for j in (-1, 0, 1) for q in at.get((kind, k[1] + i, k[2] + j), ()) if np.hypot(q[3] - x, q[4] - y) < reach]
        if near:
            # the same place again: it may bring the name in the other language
            q = near[0]
            if q[0] == "wat" or q[1] == en or q[2] == th:
                q[1], q[2], q[5] = q[1] or en, q[2] or th, max(q[5], size)
            continue
        q = [kind, en, th, x, y, size, f]
        at.setdefault(k, []).append(q)
        out.append(q)
    return out


def towns(D):
    """Cities, towns, villages: [kind, en, th, x, y, people, rank]."""
    out = []
    for r in D.to_pylist():
        if r["subtype"] != "locality" or r["class"] not in ("city", "town", "village", "hamlet"):
            continue
        en, th = names(r["names"])
        en = re.sub(r"\s*(City|Town|Subdistrict)? ?Municipality$", "", en)
        th = re.sub(r"^(เทศบาล(นคร|เมือง|ตำบล)|บ้าน(?=บ้าน))", "", th)
        x, y = metres(shapely.get_coordinates(shapely.from_wkb(r["geometry"])))[0]
        capital = any(q["subtype"] in ("region", "country") for q in r["capital_of_divisions"] or [])
        rank = 9 if capital else 8 if r["class"] == "city" else 6 if r["class"] == "town" else 3 if r["class"] == "village" else 2
        if en or th:
            out.append([r["class"] if not capital else "capital", en, th, x, y, r["population"] or 0, rank])
    return out


def main():
    P, provinces, code, county, geo, point, D = areas()
    # what was read is kept until the work folder goes: python map_places.py --again reads it anew
    store = WORK / "places.pkl"
    if "--again" in sys.argv or not store.exists():
        store.write_bytes(pickle.dumps(gather()))
    rows, spots = pickle.loads(store.read_bytes())
    label = thai_names(county, geo, spots, provinces)
    outline = write_areas(P, code, county, geo, point, label)
    x, y = np.array([[r[3], r[4]] for r in rows]).T
    from map_base import lonlat
    from map_famous import place

    ok = shapely.contains_xy(country(sea=True), *lonlat(x, y))
    source = [list(r) for r, a in zip(rows, ok) if a]
    rows = clean([list(r) for r in source])
    top, rows, lost = place(source, rows, metres)
    say(f"{len(top)} famous places, not on the map by name: {', '.join(lost)}")
    T = towns(D)
    everything = T + top + rows
    known = {id(r) for r in top}
    tree = shapely.STRtree(outline)
    p = shapely.points([r[3] for r in everything], [r[4] for r in everything])
    near = tree.nearest(p)
    far = shapely.distance(p, outline[near])
    kinds = sorted({r[0] for r in everything})
    line = lambda r, k, rank: [r[1], r[2], round(r[3]), round(r[4]), kinds.index(r[0]), rank, int(k)]
    # the country in one file
    best, rest = [], {}
    for r, k, d in zip(everything, near, far):
        if d > 12000:
            continue  # another country's
        if id(r) in known:
            best.append(line(r, k, r[6]))
        else:
            rest.setdefault(r[0], []).append((r, k))
    for kind, L in rest.items():
        if kind in ("capital", "city", "town"):
            best += [line(r, k, r[6]) for r, k in L]
        elif kind in FEW:
            worth = lambda q: q[0][6] + (min(np.log10(max(q[0][5], 1)), 5) if kind != "peak" else q[0][5] / 500)
            L.sort(key=lambda q: -worth(q))
            for i, (r, k) in enumerate(L[: FEW[kind]]):
                if r[6] > 0 or kind in ("station", "airport", "park"):
                    best.append(line(r, k, int(np.clip(1 + worth((r, k)) * 0.62, 1, 8))))
    text = json.dumps({"kinds": kinds, "provinces": P, "rows": best}, ensure_ascii=False, separators=(",", ":")).encode()
    n = write_png(OUT / "places.png", text)
    say(f"places.png: {len(best):,} rows, {n / 1e3:.0f} kB; {Counter(kinds[r[4]] for r in best)}")
    # the rest by land tiles
    A, B = square([r[3] for r in everything], [r[4] for r in everything], LAND)
    tiles, total = {}, 0
    for r, k, d, a, b in zip(everything, near, far, A, B):
        if d < 12000:
            tiles.setdefault((int(a), int(b)), []).append(line(r, k, int(np.clip(r[6], 0, 9))))
    for (a, b), L in tiles.items():
        total += write_png(OUT / "places" / f"{a}_{b}.png", json.dumps({"kinds": kinds, "rows": L}, ensure_ascii=False, separators=(",", ":")).encode())
    write_json(OUT / "places" / "index.json", sorted(f"{a}_{b}" for a, b in tiles))
    for f in (OUT / "places").glob("*.png"):
        if f.stem not in {f"{a}_{b}" for a, b in tiles}:
            f.unlink()  # of an earlier run
    say(f"places by land tiles: {len(tiles)} files, {total / 1e6:.1f} MB, {sum(map(len, tiles.values())):,} rows: {Counter(kinds[r[4]] for L in tiles.values() for r in L)}")


if __name__ == "__main__":
    main()
