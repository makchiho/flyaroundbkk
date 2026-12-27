"""Boats that run to a timetable: their ways over the water, from the ferry lines of the map (what transit_fetch.py wrote).

    python3 pipeline/country/transit_water.py RAW OUT      RAW: folder with segment.parquet, infrastructure.parquet; OUT: js/th/transit/data

Writes OUT/water.json: { routes: [{ id, th, en, kind, x, y (first point, then steps, decimetres of country metres), stops: [[metres along, th, en]] }] }
"""
import json, math, sys
from pathlib import Path
import numpy as np
import pyarrow.parquet as pq
import shapely
from pyproj import Transformer
from scipy.ndimage import gaussian_filter1d

RAW, OUT = Path(sys.argv[1]), Path(sys.argv[2])
utm = Transformer.from_crs(4326, 32647, always_xy=True)
en = lambda lon, lat: tuple(np.array(v) - o for v, o in zip(utm.transform(lon, lat), (665500, 1520000)))
STEP = 10.0

lines = []
for r in pq.read_table(RAW / "segment.parquet").to_pylist():
    if r["subtype"] == "water":
        c = shapely.get_coordinates(shapely.from_wkb(r["geometry"]))
        lines.append(((r["names"] or {}).get("primary") or "", c))


def piece(a, b, name="", slack=0.004):
    """the drawn line whose ends lie nearest to a and b (lon, lat), turned so that it begins at a"""
    best = None
    for n, c in lines:
        if name and name not in n:
            continue
        for q in (c, c[::-1]):
            d = max(np.hypot(*(q[0] - a)), np.hypot(*(q[-1] - b)))
            if d < slack and (best is None or d < best[0] or (abs(d - best[0]) < 1e-4 and len(q) > len(best[1]))):
                best = (d, q)
    if best is None:
        raise SystemExit(f"no line from {a} to {b} {name}")
    return best[1]


# id, Thai, English, kind, stops [(lon, lat, Thai, English)], word that must be in the name of the line
R = [
    ("express", "เรือด่วนเจ้าพระยา", "Chao Phraya Express", "express", [
        (100.4912, 13.8419, "นนทบุรี", "Nonthaburi"), (100.4963, 13.8329, "พิบูลสงคราม 1", "Phibun Songkhram 1"),
        (100.5137, 13.8128, "บางโพ", "Bang Pho"), (100.5188, 13.8064, "เกียกกาย", "Kiak Kai"), (100.5169, 13.7987, "เขียวไข่กา", "Khiao Khai Ka"),
        (100.5011, 13.7815, "ซังฮี้", "Sang Hi"), (100.5001, 13.7720, "เทเวศร์", "Thewet"), (100.4940, 13.7636, "พระอาทิตย์", "Phra Arthit"),
        (100.4907, 13.7630, "พระปิ่นเกล้า", "Phra Pin Klao"), (100.4868, 13.7557, "วังหลัง", "Wang Lang"), (100.4883, 13.7526, "ท่าช้าง", "Tha Chang"),
        (100.4900, 13.7460, "ท่าเตียน", "Tha Tien"), (100.4982, 13.7397, "สะพานพุทธ", "Memorial Bridge"), (100.5131, 13.7284, "สี่พระยา", "Si Phraya"),
        (100.5135, 13.7233, "โอเรียนเต็ล", "Oriental"), (100.5127, 13.7189, "สาทร", "Sathon")], "เรือด่วน"),
    ("wangderm", "ข้ามฟากท่าเตียน-วัดอรุณ", "Tha Tien - Wat Arun", "cross", [(100.4903, 13.7455, "ท่าเตียน", "Tha Tien"), (100.4892, 13.7450, "วัดอรุณ", "Wat Arun")], ""),
    ("wanglang", "ข้ามฟากท่าพระจันทร์-วังหลัง", "Tha Phra Chan - Wang Lang", "cross", [(100.4887, 13.7565, "ท่าพระจันทร์", "Tha Phra Chan"), (100.4869, 13.7560, "วังหลัง", "Wang Lang")], ""),
    ("chang", "ข้ามฟากท่าช้าง-วัดระฆัง", "Tha Chang - Wat Rakhang", "cross", [(100.4883, 13.7532, "ท่าช้าง", "Tha Chang"), (100.4867, 13.7525, "วัดระฆัง", "Wat Rakhang")], ""),
    ("dindaeng", "ข้ามฟากราชวงศ์-ท่าดินแดง", "Ratchawong - Tha Din Daeng", "cross", [(100.5044, 13.7385, "ราชวงศ์", "Ratchawong"), (100.5038, 13.7370, "ท่าดินแดง", "Tha Din Daeng")], ""),
    ("khlongsan", "ข้ามฟากสี่พระยา-คลองสาน", "Si Phraya - Khlong San", "cross", [(100.5129, 13.7294, "สี่พระยา", "Si Phraya"), (100.5116, 13.7291, "คลองสาน", "Khlong San")], ""),
    ("taksin", "ข้ามฟากสาทร-ตากสิน", "Sathon - Taksin", "cross", [(100.5129, 13.7193, "สาทร", "Sathon"), (100.5113, 13.7200, "ตากสิน", "Taksin")], ""),
    ("thewet", "ข้ามฟากเทเวศร์", "Thewet Ferry", "cross", [(100.5001, 13.7720, "เทเวศร์", "Thewet"), (100.4981, 13.7742, "วัดบวรมงคล", "Wat Bowon Mongkhon")], ""),
    ("bangkachao", "ข้ามฟากบางกะเจ้า", "Bang Kachao Ferry", "cross", [(100.5636, 13.7072, "วัดคลองเตยนอก", "Wat Khlong Toei Nok"), (100.5628, 13.7043, "บางกะเจ้า", "Bang Kachao")], ""),
    ("nontha", "ข้ามฟากนนทบุรี", "Nonthaburi Ferry", "cross", [(100.4910, 13.8425, "นนทบุรี", "Nonthaburi"), (100.4893, 13.8419, "บางศรีเมือง", "Bang Si Mueang")], ""),
    ("kret", "ข้ามฟากเกาะเกร็ด", "Ko Kret Ferry", "cross", [(100.4917, 13.9128, "วัดสนามเหนือ", "Wat Sanam Nuea"), (100.4907, 13.9127, "เกาะเกร็ด", "Ko Kret")], ""),
    ("kochang", "เฟอร์รี่เกาะช้าง", "Ko Chang Ferry", "car", [(102.3014, 12.1871, "อ่าวธรรมชาติ", "Ao Thammachat"), (102.2804, 12.1416, "อ่าวสับปะรด", "Ao Sapparot")], ""),
    ("samet", "บ้านเพ-เกาะเสม็ด", "Ban Phe - Ko Samet", "ferry", [(101.4385, 12.6271, "บ้านเพ", "Ban Phe"), (101.4513, 12.5878, "เกาะเสม็ด", "Ko Samet")], "เสม็ด"),
    ("kolan", "พัทยา-เกาะล้าน", "Pattaya - Ko Lan", "ferry", [(100.8683, 12.9289, "พัทยา", "Pattaya"), (100.7902, 12.9225, "เกาะล้าน", "Ko Lan")], ""),
    ("sichang", "ศรีราชา-เกาะสีชัง", "Si Racha - Ko Sichang", "ferry", [(100.9192, 13.1752, "ศรีราชา", "Si Racha"), (100.8093, 13.1661, "เกาะสีชัง", "Ko Sichang")], ""),
    ("nathon", "ดอนสัก-เกาะสมุย (หน้าทอน)", "Don Sak - Ko Samui (Nathon)", "car", [(99.734, 9.322, "ดอนสัก", "Don Sak"), (99.930, 9.538, "หน้าทอน", "Nathon")], "Samui (Nathon)"),
    ("lipanoi", "ดอนสัก-เกาะสมุย (ลิปะน้อย)", "Don Sak - Ko Samui (Lipa Noi)", "car", [(99.745, 9.3292, "ดอนสัก", "Don Sak"), (99.9254, 9.4817, "ลิปะน้อย", "Lipa Noi")], "Lipa Noi"),
    ("phangan", "เกาะสมุย-เกาะพะงัน", "Ko Samui - Ko Pha Ngan", "ferry", [(99.9320, 9.5364, "หน้าทอน", "Nathon"), (99.9835, 9.7085, "ท้องศาลา", "Thong Sala")], ""),
    ("angthong", "เกาะสมุย-หมู่เกาะอ่างทอง", "Ko Samui - Ang Thong", "speed", [(99.9320, 9.5364, "หน้าทอน", "Nathon"), (99.6724, 9.6362, "เกาะวัวตาหลับ", "Ko Wua Ta Lap")], "-"),
    # its line is not in the map: drawn by hand round the north-west of Ko Tao; keep the one that stands in water.json
    ("nangyuan", "เกาะเต่า-เกาะนางยวน", "Ko Tao - Ko Nang Yuan", "speed", [(99.8237, 10.0842, "แม่หาด", "Mae Hat"), (99.8159, 10.1167, "เกาะนางยวน", "Ko Nang Yuan")], ""),
    ("tao", "เกาะพะงัน-เกาะเต่า", "Ko Pha Ngan - Ko Tao", "fast", [(99.983, 9.708, "ท้องศาลา", "Thong Sala"), (99.824, 10.084, "แม่หาด", "Mae Hat")], "Ko Tao"),
    ("chumphon", "ชุมพร-เกาะเต่า", "Chumphon - Ko Tao", "fast", [(99.267, 10.356, "ชุมพร", "Chumphon"), (99.824, 10.084, "แม่หาด", "Mae Hat")], "Koh Tao"),
    ("phiphi", "ภูเก็ต-เกาะพีพี", "Phuket - Ko Phi Phi", "ferry", [(98.415, 7.873, "ภูเก็ต (รัษฎา)", "Phuket (Rassada)"), (98.771, 7.737, "เกาะพีพี", "Ko Phi Phi")], "พีพี"),
    ("krabiphiphi", "กระบี่-เกาะพีพี", "Krabi - Ko Phi Phi", "ferry", [(98.906, 8.046, "กระบี่ (คลองจิหลาด)", "Krabi (Klong Jilad)"), (98.771, 7.737, "เกาะพีพี", "Ko Phi Phi")], "พีพี"),
    ("railay", "ไร่เลย์-เกาะพีพี", "Railay - Ko Phi Phi", "speed", [(98.844, 8.009, "ไร่เลย์", "Railay"), (98.771, 7.737, "เกาะพีพี", "Ko Phi Phi")], "พีพี"),
    ("lanta", "เกาะลันตา-เกาะพีพี", "Ko Lanta - Ko Phi Phi", "ferry", [(99.041, 7.649, "ศาลาด่าน", "Saladan"), (98.771, 7.737, "เกาะพีพี", "Ko Phi Phi")], "พีพี"),
    ("yao", "ภูเก็ต-เกาะยาวน้อย", "Phuket - Ko Yao Noi", "speed", [(98.416, 8.050, "บางโรง", "Bang Rong"), (98.587, 8.094, "เกาะยาวน้อย", "Ko Yao Noi")], "ยาวน้อย"),
    ("lipe", "ปากบารา-เกาะหลีเป๊ะ", "Pak Bara - Ko Lipe", "speed", [(99.721, 6.860, "ปากบารา", "Pak Bara"), (99.306, 6.485, "เกาะหลีเป๊ะ", "Ko Lipe")], "ปากบารา"),
    # the way on from Ko Miang to Donald Duck Bay, west of the islands, was drawn by hand in water.json: keep it when this is run again
    ("similan", "ทับละมุ-เกาะสิมิลัน", "Thap Lamu - Similan Islands", "speed", [(98.223, 8.570, "ทับละมุ", "Thap Lamu"), (97.637, 8.571, "เกาะสิมิลัน", "Similan Islands")], "สิมิลัน"),
    ("phayam", "ระนอง-เกาะพยาม", "Ranong - Ko Phayam", "speed", [(98.495, 9.876, "ระนอง", "Ranong"), (98.423, 9.741, "เกาะพยาม", "Ko Phayam")], "พยาม"),
]


def smooth(c, stops):
    """country metres every STEP, corners rounded, the stops kept where they are"""
    x, y = en(c[:, 0], c[:, 1])
    s = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(y)))]
    keep = np.r_[True, np.diff(s) > 0.5]
    x, y, s = x[keep], y[keep], s[keep]
    n = max(4, int(round(s[-1] / STEP)))
    t = np.linspace(0, s[-1], n + 1)
    X, Y = np.interp(t, s, x), np.interp(t, s, y)
    w = min(6.0, n / 12)  # sixty metres of curve
    sx, sy = gaussian_filter1d(X, w, mode="nearest"), gaussian_filter1d(Y, w, mode="nearest")
    hold = np.ones(n + 1)
    for q in stops:
        k = np.argmin(np.hypot(X - q[0], Y - q[1]))
        d = np.abs(np.arange(n + 1) - k)
        hold = np.minimum(hold, np.clip(d / (3 * w + 1), 0, 1))
    return X + (sx - X) * hold, Y + (sy - Y) * hold


out = []
for id, th, eng, kind, stops, word in R:
    c = [np.array(stops[0][:2])[None]]
    for a, b in zip(stops, stops[1:]):
        try:
            q = piece(np.array(a[:2]), np.array(b[:2]), word)
        except SystemExit:
            print("   straight from", a[3], "to", b[3])
            q = np.array([a[:2], b[:2]])
        c.append(q)
    c = np.concatenate(c[1:])
    at = [en(*q[:2]) for q in stops]
    X, Y = smooth(c, at)
    L = np.r_[0, np.cumsum(np.hypot(np.diff(X), np.diff(Y)))]
    # long legs over the open sea need few points
    pick = [0]
    for i in range(1, len(X) - 1):
        a, b = pick[-1], i + 1
        d = np.array([X[b] - X[a], Y[b] - Y[a]])
        l = np.hypot(*d) or 1
        off = np.abs((X[a:b] - X[a]) * d[1] - (Y[a:b] - Y[a]) * d[0]) / l
        if off.max() > 0.5 or l > 1500:
            pick.append(i)
    pick.append(len(X) - 1)
    k = np.array(pick)
    S = []
    last = -1
    for (e, n), q in zip(at, stops):
        d = np.hypot(X - e, Y - n)
        d[: last + 1] = 1e9
        last = int(d.argmin())
        S.append([int(round(L[last])), q[2], q[3]])
    x, y = np.round(X[k] * 10).astype(int), np.round(Y[k] * 10).astype(int)
    out.append(dict(id=id, th=th, en=eng, kind=kind, x=[int(x[0]), *map(int, np.diff(x))], y=[int(y[0]), *map(int, np.diff(y))], stops=S))
    print(f"{id:12} {L[-1] / 1000:6.2f} km {len(k):4} points, stops {[q[0] for q in S]}")
(OUT / "water.json").write_text(json.dumps(dict(routes=out), ensure_ascii=False, separators=(",", ":")))
print("water.json", (OUT / "water.json").stat().st_size)
