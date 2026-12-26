"""Where places known for animals lie by the open map: names that hold a word, within KM of a guess.   python3 tools/dev/animals/names.py"""
import math, os, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

S = Path(os.environ.get("THAI", Path.home() / "thai"))
os.environ.setdefault("COUNTRY_WORK", str(S / "work/map"))
sys.path[:0] = [str(Path(__file__).resolve().parents[3] / "pipeline/country")]
import shapely
from map_fetch import batches

ASK = [  # what, lon, lat, km, words
    ("Sam Yot", 100.614, 14.8028, 1.5, "สามยอด|sam yot|ศาลพระกาฬ|phra kan"),
    ("Sam Muk", 100.9035, 13.309, 3, "สามมุข|sam muk"),
    ("Chong Krachok", 99.797, 11.8125, 3, "ช่องกระจก|chong krachok"),
    ("Khao Wang", 99.947, 13.1, 3, "เขาวัง|พระนครคีรี|khao wang|nakhon khiri|เขาหลวง|khao luang"),
    ("Toh Sae", 98.3905, 7.8945, 4, "โต๊ะแซะ|toh sae|to sae"),
    ("Khao Yai bats", 101.3995, 14.5345, 14, "ค้างคาว|bat cave|ถ้ำ"),
    ("Chong Phran", 99.782, 13.7375, 8, "ช่องพราน|chong phran|ค้างคาว|bat"),
    ("Mae Taeng", 98.86, 19.21, 9, "ช้าง|elephant"),
    ("Mae Wang", 98.62, 18.62, 12, "ช้าง|elephant"),
    ("Hang Chat", 99.24, 18.36, 7, "ช้าง|elephant"),
    ("Khwae Noi", 99.19, 14.13, 14, "ช้าง|elephant"),
    ("Khao Yai", 101.373, 14.4385, 5, "visitor|นักท่องเที่ยว|หนองผักชี|nong phak|ผาเดียวดาย|จุดชมวิว|view"),
    ("Amphawa", 99.957, 13.423, 3, "อัมพวา|amphawa"),
    ("Thewet", 100.5136, 13.7697, 1, "เทเวศร|thewet|เทวราช"),
    ("Phanan Choeng", 100.5748, 14.3455, 1.5, "พนัญเชิง|phanan"),
    ("Nakhon Sawan", 100.127, 15.703, 2, "ตลาด|market|สวรรค์วิถี"),
    ("Yala", 101.283, 6.541, 2, "สถานีรถไฟ|ตลาด|railway station"),
]


def one(q):
    what, lon, lat, km, words = q
    d, out = km / 111, {}
    words = words.split("|")
    for theme, kind in (("places", "place"), ("base", "infrastructure"), ("base", "land_use"), ("base", "land"), ("buildings", "building")):
        if kind == "building" and km > 5:
            continue
        for t in batches(theme, kind, (lon - d, lat - d, lon + d, lat + d), ["geometry", "names"], threads=1):
            for r in t.to_pylist():
                n = r.get("names") or {}
                every = [n.get("primary") or ""] + [v for _, v in n.get("common") or []]
                if any(w in e.lower() for w in words for e in every):
                    p = shapely.from_wkb(r["geometry"]).centroid
                    m = math.hypot((p.x - lon) * 111320 * math.cos(math.radians(lat)), (p.y - lat) * 110600)
                    out[f"   {m:6.0f} m  {p.x:.5f}, {p.y:.5f}  {kind:9} {every[0][:60]}"] = m
    return what + "\n" + "\n".join(sorted(out, key=out.get)[:9])


pick = [q for q in ASK if len(sys.argv) < 2 or q[0] in sys.argv[1:]]
with ThreadPoolExecutor(1) as ex:
    for t in ex.map(one, pick):
        print(t, flush=True)
