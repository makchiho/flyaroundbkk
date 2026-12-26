"""Every building of a block as a box or an outline with height, kind and colour.

Heights: the map's own, else its floors, else measured from space in the towns, else what such a building has in a Thai village, by its use,
size, shape and the street it stands on."""

from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pyarrow as pa
import shapely
from scipy.spatial import cKDTree

import map_space as space
from map_base import BLOCK, CELL, box_of, degrees, finished, lonlat, metres, names, say
from map_fetch import batches

from buildings import FLATS, FLOOR, HALLS, HOMES, ROOFS, STOREYS, boxes, column, corners

LEAST = 11  # square metres: smaller things are left out
SKEW = 0.92  # of its rectangle: a house that fills less of it is looked at more closely
TOWN = 230  # buildings in a cell from which on heights are read from space
COLUMNS = ["id", "geometry", "height", "num_floors", "min_height", "class", "subtype", "is_underground", "has_parts", "names"]

# Roofs as they are seen from above, on screen (0 to 255), and how common they are on houses: north, north-east, centre, south
ROOF = np.array(
    [
        [176, 176, 172],  # zinc, new
        [138, 136, 130],  # zinc, old
        [128, 98, 78],  # zinc, rusty
        [150, 148, 142],  # grey fibre cement
        [112, 110, 106],  # the same, darkened by weather
        [150, 84, 58],  # red brown concrete tiles
        [176, 104, 66],  # orange tiles
        [120, 66, 50],  # dark red
        [92, 116, 150],  # blue sheet
        [92, 124, 100],  # green sheet
        [206, 202, 194],  # white sheet
        [94, 84, 76],  # dark brown tiles
    ],
    "f4",
)
SHARE = np.array(
    [
        [7, 12, 6, 14, 14, 15, 10, 9, 4, 3, 3, 12],
        [17, 20, 14, 9, 7, 9, 7, 5, 7, 4, 4, 3],
        [13, 15, 8, 13, 9, 11, 9, 6, 7, 4, 5, 4],
        [10, 15, 9, 15, 13, 12, 9, 7, 5, 3, 3, 4],
    ],
    "f4",
)


# What a building is used for, where the map or the ground it stands on tells (0: nobody knows)
USE = dict(school=1, hospital=2, office=3, hotel=4, factory=5, farm=6, greenhouse=7, shop=8, home=9, fuel=10, prayer=11, temple=12, sports=13)
USED = dict(
    school=("school", "university", "college", "kindergarten", "library"),
    hospital=("hospital", "clinic"),
    office=("office", "government", "civic", "public", "fire_station", "post_office"),
    hotel=("hotel",),
    factory=("factory", "industrial", "warehouse", "manufacture"),
    farm=("agricultural", "barn", "farm", "farm_auxiliary", "cowshed", "sty", "stable", "silo"),
    greenhouse=("greenhouse", "glasshouse"),
    shop=("retail", "commercial", "supermarket", "kiosk"),
    prayer=("mosque", "church", "chapel", "cathedral", "synagogue", "presbytery"),
    sports=("sports_hall", "sports_centre", "stadium", "grandstand", "pavilion"),
)
USED_SUB = dict(education="school", medical="hospital", civic="office", industrial="factory", agricultural="farm", commercial="shop")


def region(lon, lat):
    """0 north, 1 north-east, 2 centre and east coast, 3 south."""
    if lat < 11.8:
        return 3
    if lat > 16.9 and lon < 101.4 or lat > 15.9 and lon < 99.4:
        return 0
    return 1 if lon > 101.3 and lat > 14.1 or lon > 101 and lat > 16.4 else 2


def read(I, J):
    """All buildings whose middle lies in the block, as arrays."""
    box = box_of(I, J, BLOCK)
    w, s, e, n = degrees(box)
    rows, parts = [], []
    part = [t for t in batches("buildings", "building_part", (w - 0.01, s - 0.01, e, n), [*COLUMNS[:5], "building_id"])]
    parent = {}
    if part:
        part = pa.concat_tables(part, promote_options="permissive")
        for k, g in zip(part["building_id"].to_pylist(), shapely.area(shapely.from_wkb(part["geometry"].to_numpy(zero_copy_only=False)))):
            parent[k] = parent.get(k, 0) + g
    split = set()

    def take(t, whole):
        geo = shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False))
        ids = t["id" if whole else "building_id"].to_pylist()
        if whole and parent:
            area = shapely.area(geo)
            cut = np.array([k in parent and parent[k] > 0.5 * a for k, a in zip(ids, area)])
            split.update(k for k, c in zip(ids, cut) if c)
            keep = ~cut
        else:
            keep = np.ones(len(geo), bool) if whole else np.array([k in split for k in ids], bool)
        geo = shapely.transform(geo, metres)
        b = shapely.bounds(geo)
        x, y = (b[:, 0] + b[:, 2]) / 2, (b[:, 1] + b[:, 3]) / 2
        keep &= (x > box[0] - 200) & (x < box[2] + 200) & (y > box[1] - 200) & (y < box[3] + 200) & ~(finished(x - 300, y - 300) & finished(x + 300, y + 300))
        geo = np.where(np.isin(shapely.get_type_id(geo), (3, 6)) & keep, geo, None)
        geo, i = shapely.get_parts(geo, return_index=True)
        if not len(geo):
            return
        b, area = boxes(geo), shapely.area(geo)
        x, y = b[:, 0], b[:, 1]
        ok = (area > LEAST) & (b[:, 3] > 0) & (x >= box[0]) & (x < box[2]) & (y >= box[1]) & (y < box[3])
        if whole:
            ok &= ~np.array([bool(v) for v in t["is_underground"].to_pylist()])[i]
        ok &= ~finished(x, y)
        i = i[ok]
        cls = column(t, "class", str)[i]
        label = [names(v)[1] or names(v)[0] if v else "" for v in t["names"].to_pylist()] if whole else [""] * t.num_rows
        rows.append(
            dict(
                box=b[ok],
                area=area[ok],
                high=column(t, "height")[i],
                floors=column(t, "num_floors")[i],
                foot=np.nan_to_num(column(t, "min_height")[i]),
                cls=cls.astype("U24"),
                sub=column(t, "subtype", str)[i].astype("U24"),
                label=np.array(label, "U40")[i],
                # an outline is needed only where it differs from its rectangle
                geo=np.where(area[ok] < SKEW * b[ok, 2] * b[ok, 3], geo[ok], None),
            )
        )

    for t in batches("buildings", "building", (w - 0.01, s - 0.01, e, n), COLUMNS):
        take(t, True)
    if len(part) and split:
        take(part, False)
    if not rows:
        return None
    B = {k: np.concatenate([r[k] for r in rows]) for k in rows[0]}
    rows.clear()
    # nothing but the names of temples is needed later
    ok = B["cls"] != "bridge_structure"
    return {k: v[ok] for k, v in B.items()}


def towns(B, box):
    """Cells with so many buildings that their heights are worth reading: their columns and rows within the block, 32 x 32."""
    c, r = np.floor((B["box"][:, 0] - box[0]) / CELL).astype(int), np.floor((B["box"][:, 1] - box[1]) / CELL).astype(int)
    many = np.bincount(np.clip(r, 0, 31) * 32 + np.clip(c, 0, 31), minlength=1024).reshape(32, 32)
    return many >= TOWN


def measured(B, box, cells):
    """For each building the height four fifths of it stay below, seen from space; 0 where nothing was seen."""
    out = np.zeros(len(B["area"]))
    b = B["box"]
    c, r = (np.clip(np.floor((b[:, k] - box[k]) / CELL).astype(int), 0, 31) for k in (0, 1))
    town = cells[r, c]
    u = np.linspace(-0.44, 0.44, 7)
    U, V = (q.ravel() for q in np.meshgrid(u, u))
    # squares of 2.5 km, side by side: a window of each raster that is small enough and not mostly empty
    k = np.where(town, (r // 2) * 16 + c // 2, -1)

    def one(j):
        here = np.nonzero(k == j)[0]
        q = b[here]
        cos, sin = np.cos(q[:, 4])[:, None], np.sin(q[:, 4])[:, None]
        x, y = U * q[:, 2:3], V * q[:, 3:4]
        h = space.building_heights((q[:, 0:1] + x * cos - y * sin).ravel(), (q[:, 1:2] + x * sin + y * cos).ravel()).reshape(len(here), -1)
        h.sort(1)
        return here, h[:, int(h.shape[1] * 0.8)]

    with ThreadPoolExecutor(6) as ex:
        for here, h in ex.map(one, np.unique(k[k >= 0])):
            out[here] = h
    return out


def joined(b, near):
    """Whether a building shares the wall of a long side with the next one that runs the same way: 0 no, 1 as one of a pair, 2 in a row of three
    or more. near: numbers of the neighbours of each building."""
    ex, ey = np.cos(b[:, 4])[:, None], np.sin(b[:, 4])[:, None]
    dx, dy = b[near, 0] - b[:, :1], b[near, 1] - b[:, 1:2]
    ahead, aside = dx * ex + dy * ey, dy * ex - dx * ey
    wall = np.abs(np.abs(aside) - (b[near, 3] + b[:, 3:4]) / 2) < 1.2
    level = np.abs(ahead) < 0.35 * np.minimum(b[near, 2], b[:, 2:3]) + 2
    same = wall & level & (np.abs(np.sin(b[near, 4] - b[:, 4:5])) < 0.2) & (near != np.arange(len(b))[:, None])
    sides = (same & (aside > 0)).any(1).astype(int) + (same & (aside < 0)).any(1)
    return np.maximum(sides, (np.where(same, sides[near], 0)).max(1))


def streets(B, L):
    """Distance to the nearest edge of a street, its class, and whether the long side runs along it."""
    n = len(B["area"])
    far, cls, along = np.full(n, 1e3), np.full(n, 9), np.zeros(n)
    use = [r for r in L if r[0] < 7 and not r[2] & 32]
    if not use:
        return far, cls, along
    # points every 6 m or so on all streets
    P, C, A, W = [], [], [], []
    for r in use:
        p = r[3]
        d = np.hypot(*np.diff(p, axis=0).T)
        s = np.concatenate([[0], np.cumsum(d)])
        at = np.arange(3, s[-1], 7.0)
        if not len(at):
            at = np.array([s[-1] / 2])
        k = np.clip(np.searchsorted(s, at) - 1, 0, len(d) - 1)
        t = ((at - s[k]) / np.maximum(d[k], 1e-6))[:, None]
        P.append(p[k] * (1 - t) + p[k + 1] * t)
        C.append(np.full(len(at), r[0]))
        A.append(np.arctan2(*(p[k + 1] - p[k]).T[::-1]))
        W.append(np.full(len(at), r[1]))
    P, C, A, W = map(np.concatenate, (P, C, A, W))
    b = B["box"]
    for most in (6, 4):  # any street first; a main street nearby counts for more
        m = C <= most
        if not m.any():
            continue
        d, i = cKDTree(P[m]).query(b[:, :2], distance_upper_bound=90, workers=2)
        ok = np.isfinite(d)
        i = np.where(ok, i, 0)
        turn = A[m][i] - b[:, 4]
        reach = np.abs(np.sin(turn)) * b[:, 2] / 2 + np.abs(np.cos(turn)) * b[:, 3] / 2 + W[m][i] / 2
        gap = np.where(ok, np.maximum(d - reach, 0), 1e3)
        better = ok & ((gap < 14) if most == 4 else True)
        far, cls, along = np.where(better, gap, far), np.where(better, C[m][i], cls), np.where(better, np.abs(np.cos(turn)), along)
    return far, cls, along


def intrudes(b, geo, i, L):
    """Which of the houses i have a rectangle that reaches into a street while their walls stay out of it."""
    out = np.zeros(len(b), bool)
    use = [r for r in L if r[0] < 8 and not r[2] & 48]  # not over bridges or through tunnels
    if not len(i) or not use:
        return out
    ways, half = np.array([shapely.linestrings(r[3]) for r in use]), np.array([r[1] / 2 for r in use])
    box = corners(b[i])
    way, k = shapely.STRtree(box).query(ways, predicate="dwithin", distance=half + 0.2)
    out[i[k[shapely.distance(ways[way], geo[i[k]]) - shapely.distance(ways[way], box[k]) > 0.4]]] = True
    return out


def cleared(D, L):
    """Takes from the houses what stands on a street, up to a third of a house: outlines and street maps are some metres off each other."""
    use = [r for r in L if r[0] < 6 and not r[2] & 48]
    if not use or not len(D["x"]):
        return 0
    ways = shapely.buffer(np.array([shapely.linestrings(r[3]) for r in use]), np.array([r[1] / 2 + 0.2 for r in use]), cap_style="flat")
    box = np.column_stack([D[k] for k in "xylwa"])
    shape = corners(box)
    shape[D["poly"]] = D["geo"][D["poly"]]
    way, k = shapely.STRtree(shape).query(ways, predicate="intersects")
    ok = ~np.isin(D["kind"][k], (7, 8)) & (D["base"][k] < 3)
    way, k = way[ok], k[ok]
    cut = 0
    for i, w in zip(k.tolist(), way.tolist()):
        # one after the other, for a house at a corner stands at two streets
        x, y, l, b, a = box[i]
        old = shape[i]
        on = shapely.intersection(old, ways[w])
        if shapely.area(on) < 0.3 or shapely.area(on) > 0.33 * shapely.area(old):
            continue
        if D["poly"][i]:
            new = shapely.difference(old, ways[w])
            if new.geom_type == "MultiPolygon":
                new = max(new.geoms, key=lambda q: q.area)
            if new.geom_type != "Polygon" or new.area < 0.67 * old.area:
                continue
            shape[i] = D["geo"][i] = new
            cut += 1
            continue
        c, s = np.cos(a), np.sin(a)
        q = shapely.get_coordinates(on) - [x, y]
        u, v = q @ [c, s], q @ [-s, c]
        # from which of the four sides the least is lost
        loss = [(u.max() + l / 2) / l, (l / 2 - u.min()) / l, (v.max() + b / 2) / b, (b / 2 - v.min()) / b]
        j = int(np.argmin(loss))
        if loss[j] > 0.33 or (l if j < 2 else b) * (1 - loss[j]) < 2.5:
            continue
        off = loss[j] * (l if j < 2 else b)
        move = off / 2 * (1 if j % 2 == 0 else -1)
        box[i] = (x + move * c, y + move * s, l - off, b, a) if j < 2 else (x - move * s, y + move * c, l, b - off, a)
        if box[i, 3] > box[i, 2]:
            box[i, 2], box[i, 3], box[i, 4] = box[i, 3], box[i, 2], (a + np.pi / 2) % np.pi
        shape[i] = corners(box[i : i + 1])[0]
        cut += 1
    for j, n in enumerate("xylwa"):
        D[n] = box[:, j]
    return cut


def temples(B, sites, spots, x, y):
    """Which buildings stand in the grounds of a temple, and which of them are its halls."""
    n = len(x)
    of = np.full(n, -1)
    tree = shapely.STRtree(shapely.points(x, y))
    k = 0
    for g in sites:
        of[tree.query(g, predicate="contains")] = k
        k += 1
    if len(spots):
        d, i = cKDTree(spots).query(np.column_stack([x, y]), distance_upper_bound=75)
        m = np.isfinite(d) & (of < 0)
        of[m] = k + i[m]
        k += len(spots)
    hall = np.isin(B["cls"], ("temple", "monastery", "shrine"))
    b, area = B["box"], B["area"]
    ratio = b[:, 2] / np.maximum(b[:, 3], 1)
    fill = area / np.maximum(b[:, 2] * b[:, 3], 1)
    # halls are long, well built rectangles, and most look east
    east = np.abs(np.cos(b[:, 4]))
    score = fill * 2 + east + np.clip(1 - np.abs(ratio - 2), 0, 1) + np.clip(np.log2(np.maximum(area, 1) / 90), 0, 2) * 0.6
    may = (of >= 0) & (area > 80) & (area < 1100) & (fill > 0.78) & (ratio > 1.25) & (ratio < 4) & (b[:, 3] < 20)
    i = np.nonzero(may)[0]
    i = i[np.lexsort((-score[i], of[i]))]
    first = np.r_[True, of[i][1:] != of[i][:-1]] if len(i) else np.zeros(0, bool)
    rank = np.arange(len(i)) - np.maximum.accumulate(np.where(first, np.arange(len(i)), 0)) if len(i) else np.zeros(0, int)
    hall[i[(rank < 3) & (score[i] > 3.3)]] = True
    hall &= (b[:, 3] < 26) & (area > 40) & (area < 1800)
    return of >= 0, hall


def colours(P, x, y, area, kind, where, rng):
    """Colours of roofs. What the satellite sees of a large roof is the roof; of a small one it is mostly garden, so there it only says which
    of the usual roofs is the most likely."""
    seen = P[:, :3].astype("f4")
    grey = seen.mean(1, keepdims=True)
    direct = np.clip((seen - grey) * 1.6 + grey * 1.1 + 6, 18, 250)
    tint = (seen - grey) / np.maximum(grey, 20)  # reddish, greenish, bluish
    tint -= np.median(tint, 0) * 0.8
    base = ROOF.mean(1, keepdims=True)
    own = (ROOF - base) / base
    # likely: common in this region, and of the tint and brightness that shine through
    light = (grey[:, 0] - np.median(grey)) / 40
    fit = np.log(SHARE[where] / SHARE[where].sum())[None] + np.clip(tint @ own.T * 22, -2.2, 2.2) + np.clip(light[:, None] * (base[:, 0] - 130) / 50, -1.6, 1.6)
    pick = np.argmax(fit + rng.gumbel(size=fit.shape), 1)
    usual = ROOF[pick] * rng.uniform(0.86, 1.1, (len(x), 1))
    trust = np.clip((area - 160) / 700, 0, 0.9)[:, None]
    trust = np.where(np.isin(kind, (0, 2, 3, 4, 6))[:, None], np.maximum(trust, 0.45), trust)
    # flat roofs of concrete are grey
    flat = np.isin(kind, (0, 2, 3, 4, 6))[:, None]
    usual = np.where(flat, usual * 0.35 + usual.mean(1, keepdims=True) * 0.6 + 8, usual)
    return np.clip(usual * (1 - trust) + direct * trust, 18, 250)


def dress(B, I, J, L, land, spots):
    """Height, kind, colour, foot of every building. land: {'temple': shapes, 'school': ..., 'industrial': ..., 'greenhouse': ..., 'resort'},
    spots: {'temple': points, 'fuel': points}."""
    box = box_of(I, J, BLOCK)
    rng = np.random.default_rng((I + 100) * 1000 + J + 100)
    n = len(B["area"])
    b, area, cls, sub = B["box"], B["area"], B["cls"], B["sub"]
    x, y, long, wide = b[:, 0], b[:, 1], b[:, 2], b[:, 3]
    fill = area / np.maximum(long * wide, 0.1)
    lon, lat = lonlat((box[0] + box[2]) / 2, (box[1] + box[3]) / 2)
    where = region(lon, lat)
    rd = rng.random((n, 3))
    tree = cKDTree(b[:, :2])
    d, near = tree.query(b[:, :2], k=min(13, n), workers=2)
    crowd = d[:, -1] if n > 12 else np.full(n, 500.0)  # metres to the twelfth neighbour: 25 in a town, 60 in a village, 200 on the land
    gap, road, along = streets(B, L)
    cells = towns(B, box)
    seen = measured(B, box, cells)

    high, floors = B["high"], B["floors"]
    mapped, counted = high > 1, floors > 0
    typo = mapped & counted & (floors > 3) & ((high > floors * 6) | (floors < 60) & (high < floors * 2))
    typo |= mapped & (high > 60) & (area < 250)
    mapped &= ~typo
    H = np.where(mapped, high, np.where(counted, floors * FLOOR + 1.2, 0.0))
    known = mapped | counted
    space_ = ~known & (seen >= 2.4)
    # what is seen from space blurs roofs into their gardens: beside buildings whose floors are known (Phuket, Pattaya) it is some 15 % short from
    # three storeys on
    seen = seen + 0.3 + np.clip((seen - 7) * 0.15, 0, 7)
    H = np.where(space_, np.minimum(np.where(seen > 91, 92 + rd[:, 0] ** 1.6 * 58, seen), np.maximum(6, np.sqrt(area) * 7)), H)

    inside = lambda k: np.zeros(n, bool)
    if any(len(v) for v in land.values()):
        points = shapely.STRtree(shapely.points(x, y))

        def inside(k):
            m = np.zeros(n, bool)
            if len(land.get(k, ())):
                m[points.query(land[k], predicate="contains")[1]] = True
            return m

    school = inside("school") | (sub == "education")
    works = inside("industrial")
    glass = inside("greenhouse") | (cls == "greenhouse")
    wat, hall = temples(B, land.get("temple", ()), spots.get("temple", np.zeros((0, 2))), x, y)

    # ---- what kind of building ----
    house = np.isin(cls, HOMES)
    kind = np.full(n, 2)
    kind[(area < 400) & (fill > 0.66) & (wide > 4.5)] = 1
    kind[house & (area < 800)] = 1
    # rows of shophouses: along the main street of a village or a town, in a crowd, one behind the pavement
    main = (road <= 4) & (gap < 13) & (crowd < 62) | (road <= 5) & (gap < 7) & (crowd < 27)
    # one long outline along the street, or narrow plots side by side that run away from it
    series = main & ~house & (wide > 6) & (wide < 24) & (fill > 0.7) & (long > 1.9 * wide) & (along > 0.85)
    plot = ~house & (wide > 3) & (wide < 8.5) & (long > 1.6 * wide) & (long < 48) & (fill > 0.7) & ((crowd < 31) | main & (along < 0.4))
    plot |= ~house & (wide > 3.4) & (wide < 14) & (long > 2.1 * wide) & (long < 60) & (fill > 0.7) & (crowd < 29) & (gap < 7) & (along < 0.4)
    # wall to wall with the next one: terraces and the deep plots of old towns
    wall = joined(b, near) if n > 12 else np.zeros(n)
    wall = (wall == 2) | (wall == 1) & (main | (road <= 5) & (gap < 9) & (along < 0.4) & (long > 2.2 * wide))
    terrace = wall & ~house & (wide > 3) & (long < 65) & (fill > 0.7) & (crowd < 75) & ((wide < 8.5) & (long > 1.35 * wide) | (wide < 14) & (long > 2 * wide))
    plot |= terrace
    row = (series | plot) & ~(wat | school) & ((H > 5.2) | (H == 0) & (rd[:, 0] < 0.8) | plot & (crowd < 24) | terrace & (H > 0))
    kind[row] = 0
    # what else stands on the pavement of a main street is seldom a house: shops with flats above them, in a row or alone
    front = main & (gap < 9) & ~row & ~house & ~wat & ~school & (area > 45) & (area < 700)
    likely = np.where(H == 0, np.where(road <= 3, 0.45, 0.28), np.where(road <= 3, 0.78, 0.6) * np.clip(1.5 - crowd / 60, 0.3, 1))
    block = front & (rd[:, 0] < likely)
    kind[block | (H > 8.6) & (area < 700) & ~row & ~wat & (kind == 1) & (rd[:, 1] < 0.6)] = 2
    kind[block & (H > 5.2) & (wide < 15) & (fill > 0.7)] = 0
    # broad ones are halls and sheds, but in the middle of a town, with several storeys, mostly shops, banks, offices
    solid = (H > 6.8) & (crowd < 62) & (area < 2200) & ~works & ~np.isin(cls, HALLS) & (rd[:, 0] < 0.7)
    big = (area > 620) & ~solid
    kind[big & (H < 14) & ~row | np.isin(cls, HALLS) & (H < 24) | works & (area > 260) & (H < 14)] = 5
    farm = (long > 38) & (long > 3.4 * wide) & (wide > 6) & (crowd > 45) & ~school & ~row  # chickens, pigs, mushrooms
    kind[farm | glass] = 5
    kind[(area > 2600) & (H >= 13) & (H < 46) & ~works] = 6
    teach = school & (long > 22) & (wide > 5.5) & (wide < 20)
    kind[teach] = np.where(rd[:, 1] < 0.55, 1, 2)[teach]
    tall = H > 26
    office = np.isin(cls, ("office", "commercial")) | (sub == "commercial")
    kind[tall] = np.where(office | (rd[:, 1] < 0.12), 4, 3)[tall]
    kind[np.isin(cls, (*FLATS, "hotel")) & (H > 13)] = 3
    kind[np.isin(cls, ROOFS) & (H < 12) | (area < 26) & (H < 4)] = 8
    kind[hall & (H < 32)] = 7

    # ---- how high, where nobody knows ----
    want = H <= 0
    two = rd[:, 0] < np.clip(np.interp(crowd, [20, 40, 90], [0.62, 0.42, 0.3]) + (area > 110) * 0.12 - (area < 55) * 0.3 - (area > 260) * 0.15, 0.03, 0.8)
    guess = np.where(two, 6.3 + 1.5 * rd[:, 2], 3.7 + 1.2 * rd[:, 2])
    guess = np.where(area < 28, 2.7 + 0.9 * rd[:, 2], guess)
    storeys = np.where(crowd < 30, 2 + (rd[:, 1] > 0.3) + (rd[:, 1] > 0.72), np.where(rd[:, 1] < 0.72, 2, 3))
    guess = np.where(kind == 0, storeys * 3.4 + 0.9, guess)
    guess = np.where(kind == 2, np.where(area > 90, 1.4 + 3.3 * (1 + (rd[:, 2] > 0.25) + (rd[:, 1] > 0.78)), 3.6), guess)
    guess = np.where(kind == 5, np.clip(3.6 + np.sqrt(area) * 0.105, 4.5, 11.5) * (0.9 + 0.25 * rd[:, 2]), guess)
    guess = np.where(farm, 3.6 + 1.2 * rd[:, 2], guess)
    guess = np.where(glass, 3.4 + 0.8 * rd[:, 2], guess)
    guess = np.where(teach, np.where(long > 45, 3, 2 + (rd[:, 2] > 0.7)) * 3.4 + 1.2, guess)
    named = np.array([STOREYS.get(c, 0) for c in cls])
    guess = np.where((named > 0) & ~house & (kind != 7), named * FLOOR + 1, guess)
    guess = np.where(kind == 8, np.where(area > 90, 4.6 + rd[:, 2], 2.6 + 0.9 * rd[:, 2]), guess)
    H = np.where(want, guess, H)
    # a hall is as high as it is wide: its walls end at 0.55 H and the roof adds 0.62 of its width (js/shade/box.js)
    H = np.where((kind == 7) & ~mapped, np.clip(wide * 0.62 + 1.6, 4.2, 14), H)

    # ---- what it is used for: first what the ground says, then what the map says of the building itself ----
    use = np.zeros(n, int)
    use[house] = USE["home"]
    for name, m in (("factory", works), ("shop", inside("shop")), ("hotel", inside("hotel")), ("hospital", inside("hospital")), ("school", school), ("farm", farm)):
        use[m & ~house] = USE[name]
    for k, name in USED_SUB.items():
        use[sub == k] = USE[name]
    for name, c in USED.items():
        use[np.isin(cls, c)] = USE[name]
    use[glass] = USE["greenhouse"]
    use[wat & (kind != 7)] = USE["temple"]
    use[(kind == 7) | (cls == "") & (area < 26)] = 0

    # petrol stations: the wide roof next to the point
    fuel = spots.get("fuel", np.zeros((0, 2)))
    if len(fuel):
        dist, i = tree.query(fuel, k=min(6, n), distance_upper_bound=45)
        for q, m in zip(dist.reshape(len(fuel), -1), i.reshape(len(fuel), -1)):
            m = m[np.isfinite(q)]
            m = m[(area[m] > 70) & (area[m] < 900) & (fill[m] > 0.75) & (wide[m] > 6) & ~known[m]]
            if len(m):
                m = m[np.argmin(np.abs(np.log(area[m] / 260)))]
                kind[m], H[m], use[m] = 8, 5.6 + rng.random() * 0.6, USE["fuel"]

    P = space.tone(space.picture(*lonlat(x, y)))
    rgb = colours(P, x, y, area, kind, where, rng)
    pale = glass | (kind == 8) & (area > 70)
    rgb[pale] = rgb[pale] * 0.3 + np.array([214, 218, 216]) * 0.7
    # schools and offices of the state wear orange, blue or green
    proud = teach & (rd[:, 2] < 0.6)
    rgb[proud] = ROOF[np.array([6, 8, 9, 6, 5])[(rd[proud, 0] * 5).astype(int)]] * rng.uniform(0.9, 1.1, (proud.sum(), 1))
    foot = np.clip(np.where(B["foot"] < H - 2, B["foot"], 0), 0, 63)
    say(
        f"  buildings {n:,}: heights from the map {mapped.sum():,}, floors {(counted & ~mapped).sum():,}, space {space_.sum():,}, "
        f"estimated {want.sum():,}; kinds {np.bincount(kind, minlength=9).tolist()}; uses {np.bincount(use, minlength=14).tolist()}; town cells {cells.sum()}"
    )
    roofed = np.isin(kind, (1, 8, 7))  # these are always rectangles
    poly = (fill < 0.82) & (area > 130) & ~roofed
    out = intrudes(b, B["geo"], np.nonzero((fill < SKEW) & (area > 15) & ~poly)[0], L)
    poly |= out & ~roofed
    # and so they become smaller, as large as the house really is
    i = np.nonzero(out & roofed)[0]
    if len(i):
        c, k = shapely.get_coordinates(shapely.centroid(B["geo"][i])), np.sqrt(np.clip(fill[i], 0.4, 1))
        x[i], y[i], long[i], wide[i] = c[:, 0], c[:, 1], long[i] * k, wide[i] * k
    D = dict(x=x, y=y, l=long, w=wide, a=b[:, 4], h=H, base=foot, kind=kind, use=use, rgb=rgb, poly=poly, geo=B["geo"], area=area)
    say(f"  corners in the street: {out.sum():,} ({(out & ~roofed).sum():,} as outlines); outlines {poly.sum():,}; cut back {cleared(D, L):,}")
    return D

