#!/usr/bin/env python3
"""The real ground plan of a spot anywhere in Thailand, from open data (Overture Maps, Copernicus heights).

python3 S/tools/plan.py LON LAT RADIUS out.png [--yaw 0] [--px 1400]

Draws houses, streets, paths, water, walls, land use and names within RADIUS metres, with a grid in the metres of a place in js/th:
x to the right, z towards you, seen from above; with --yaw as in place.js (compass bearing of -z), so the numbers can be typed into build(P).
Beside the picture out.json is written: the same things with their outlines in those metres, names, tags, heights if known, and "relief":
heights of the land over the origin (30 m apart). Answers are kept, so asking again costs nothing. About 10 to 60 s the first time."""
import argparse, hashlib, json, math, os, sys
from pathlib import Path

S = Path(__file__).resolve().parent.parent
os.environ.setdefault("COUNTRY_WORK", str(S / "work/map"))
sys.path[:0] = [str(S / "main/pipeline/country")]
import numpy as np
import shapely
from PIL import Image, ImageDraw, ImageFont

a = argparse.ArgumentParser()
a.add_argument("lon", type=float), a.add_argument("lat", type=float), a.add_argument("radius", type=float), a.add_argument("out")
a.add_argument("--yaw", type=float, default=0), a.add_argument("--px", type=int, default=1400)
a = a.parse_args()
R = min(a.radius, 4000)
KINDS = {
    "building": ("buildings", ["geometry", "names", "height", "num_floors", "class", "subtype"]),
    "segment": ("transportation", ["geometry", "names", "class", "subtype"]),
    "water": ("base", ["geometry", "names", "class", "subtype"]),
    "infrastructure": ("base", ["geometry", "names", "class", "subtype", "height"]),
    "land_use": ("base", ["geometry", "names", "class", "subtype"]),
    "land": ("base", ["geometry", "names", "class", "subtype"]),
    "place": ("places", ["geometry", "names", "categories"]),
}
store = S / "work/plan"
store.mkdir(parents=True, exist_ok=True)
key = store / (hashlib.sha1(f"{a.lon:.5f} {a.lat:.5f} {R:.0f}".encode()).hexdigest()[:16] + ".json")


def fetch():
    from concurrent.futures import ThreadPoolExecutor

    from map_base import metres
    from map_fetch import batches

    x0, y0 = metres(np.array([[a.lon, a.lat]]))[0]
    circle = shapely.Point(0, 0).buffer(R)
    # things are found by their south-west corner: look further to that side
    out_by = {"building": 400, "place": 0}

    def one(kind):
        theme, columns = KINDS[kind]
        by = R + out_by.get(kind, 2500)
        k = 111320 * math.cos(math.radians(a.lat))
        box = (a.lon - by / k, a.lat - by / 110600, a.lon + R / k, a.lat + R / 110600)
        found = []
        for t in batches(theme, kind, box, columns, threads=3):
            for r in t.to_pylist():
                g = shapely.from_wkb(r["geometry"])
                g = shapely.transform(g, lambda p: metres(p) - (x0, y0))
                if not g.intersects(circle):
                    continue
                if g.length > 4 * R:
                    g = shapely.make_valid(g).intersection(shapely.box(-R, -R, R, R))
                n = r.get("names") or {}
                rest = {q: r[q] for q in ("height", "num_floors", "class", "subtype") if r.get(q)}
                if r.get("categories"):
                    rest["class"] = r["categories"].get("primary")
                every = dict(n.get("common") or [])
                rest.update({q: v for q, v in (("name", n.get("primary")), ("en", every.get("en"))) if v})
                found.append({"kind": kind, **rest, "g": shapely.to_wkt(g, rounding_precision=1)})
        return found

    with ThreadPoolExecutor(3) as ex:
        things = [r for part in ex.map(one, KINDS) for r in part]
    relief = None
    try:
        sys.path.insert(0, str(S / "main/pipeline/country"))
        from land_sources import DEM

        k, by = 111320 * math.cos(math.radians(a.lat)), max(R, 60) + 60
        h, px, py = DEM.window(a.lon - by / k, a.lat - by / 110600, a.lon + by / k, a.lat + by / 110600)
        n = min(41, 2 * int(R // 30) + 1)
        u = np.linspace(-R, R, n)
        X, Y = np.meshgrid(a.lon + u / k, a.lat + u / 110600)
        c = np.clip(np.round((X + DEM.shift) * DEM.per - px - 0.5).astype(int), 0, h.shape[2] - 1)
        r = np.clip(np.round((-Y + DEM.shift) * DEM.per - py - 0.5).astype(int), 0, h.shape[1] - 1)
        relief = {"sea": round(float(h[0][r, c][n // 2, n // 2]), 1), "from": -R, "step": round(2 * R / (n - 1), 1), "rows_south_to_north": np.round(h[0][r, c], 1).tolist()}
    except Exception as e:
        print("no heights:", e)
    return {"things": things, "relief": relief}


if key.exists():
    data = json.loads(key.read_text())
else:
    data = fetch()
    tmp = key.with_suffix(f".{os.getpid()}")
    tmp.write_text(json.dumps(data, ensure_ascii=False))
    tmp.rename(key)

# into the metres of the place: x right, z towards you
q = math.radians(a.yaw)
turn = lambda p: np.stack([p[:, 0] * math.cos(q) - p[:, 1] * math.sin(q), -(p[:, 0] * math.sin(q) + p[:, 1] * math.cos(q))], 1)
W = a.px
im = Image.new("RGB", (W, W), (238, 236, 228))
d = ImageDraw.Draw(im, "RGBA")
at = lambda p: [((x / R + 1) * W / 2, (z / R + 1) * W / 2) for x, z in p]
font = lambda s: ImageFont.truetype(next((f for f in ("/usr/share/fonts/opentype/tlwg/Loma.otf", "/usr/share/fonts/truetype/noto/NotoSansThai-Regular.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf") if os.path.exists(f))), s)
COLOUR = {"building": (196, 150, 120, 255), "water": (150, 190, 225, 255), "land_use": (200, 214, 180, 90), "land": (190, 210, 170, 70), "infrastructure": (150, 120, 160, 200)}
WIDE = dict(motorway=22, trunk=18, primary=14, secondary=11, tertiary=9, residential=6, service=4, footway=2, path=1.5, steps=2, track=3)
order = ["land", "land_use", "water", "segment", "infrastructure", "building", "place"]
lines, texts = [], []
for t in sorted(data["things"], key=lambda t: order.index(t["kind"])):
    g = shapely.transform(shapely.from_wkt(t["g"]), turn)
    parts = list(getattr(g, "geoms", [g]))
    shape = []
    for p in parts:
        if p.is_empty:
            continue
        if p.geom_type == "Polygon":
            ring = np.asarray(p.exterior.coords)
            d.polygon(at(ring), fill=COLOUR.get(t["kind"], (200, 200, 200, 255)), outline=(90, 80, 70, 255) if t["kind"] == "building" else None)
            shape.append([[round(float(v), 1) for v in c] for c in ring[:-1]])
        elif p.geom_type == "LineString":
            c = np.asarray(p.coords)
            w = WIDE.get(t.get("class"), 3) if t["kind"] == "segment" else 1.2
            col = (255, 255, 255, 255) if t["kind"] == "segment" else (90, 140, 200, 255) if t["kind"] == "water" else (120, 90, 130, 255)
            if t.get("class") in ("footway", "path", "steps"):
                col = (225, 120, 90, 255)
            if t.get("subtype") == "rail":
                col = (60, 60, 60, 255)
            d.line(at(c), fill=col, width=max(1, int(w * W / 2 / R)), joint="curve")
            shape.append([[round(float(v), 1) for v in q_] for q_ in c])
        else:
            x, z = p.coords[0]
            (px, py), = at([(x, z)])
            d.ellipse([px - 3, py - 3, px + 3, py + 3], fill=(200, 40, 60, 255) if t["kind"] == "place" else (60, 120, 60, 200))
            shape.append([round(float(x), 1), round(float(z), 1)])
    if t.get("name"):
        c = g.representative_point()
        if abs(c.x) < R and abs(c.y) < R:
            texts.append((c.x, c.y, t.get("en") or t["name"], t["kind"]))
    lines.append({**{k: v for k, v in t.items() if k != "g"}, "at": [round(float(g.centroid.x), 1), round(float(g.centroid.y), 1)] if not g.is_empty else None, "shape": shape})
step = next(s for s in (5, 10, 20, 50, 100, 200, 500, 1000) if R / s <= 10)
for i in range(-10, 11):
    v = i * step
    if abs(v) > R:
        continue
    p = (v / R + 1) * W / 2
    c = (0, 0, 0, 90 if i == 0 else 34)
    d.line([p, 0, p, W], fill=c), d.line([0, p, W, p], fill=c)
    d.text((p + 2, W - 16), f"x {v}", fill=(0, 0, 0), font=font(12)), d.text((2, p + 1), f"z {v}", fill=(0, 0, 0), font=font(12))
used = []
for x, z, s, k in sorted(texts, key=lambda t: t[3] == "place"):
    (px, py), = at([(x, z)])
    if any(abs(px - u) < 110 and abs(py - v) < 14 for u, v in used):
        continue
    used.append((px, py))
    d.text((px + 4, py - 8), s[:34], fill=(150, 20, 40) if k == "place" else (20, 20, 20), font=font(13))
n = (math.sin(-q), -math.cos(q))
d.line([(W - 50, 50), (W - 50 + n[0] * 34, 50 + n[1] * 34)], fill=(200, 0, 0), width=4), d.text((W - 56 + n[0] * 44, 42 + n[1] * 44), "N", fill=(200, 0, 0), font=font(16))
im.save(a.out)
Path(a.out).with_suffix(".json").write_text(json.dumps({"lon": a.lon, "lat": a.lat, "yaw": a.yaw, "radius": R, "relief": data["relief"], "things": lines}, ensure_ascii=False))
count = {}
for t in lines:
    count[t["kind"]] = count.get(t["kind"], 0) + 1
print(a.out, count, "origin", (data["relief"] or {}).get("sea"), "m above the sea")
