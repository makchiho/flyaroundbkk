"""What covers the ground, 17 kinds on a grid of 10 m, from ESA WorldCover and maps of single crops, the map and the lie of the land."""

import zipfile

import cv2
import numpy as np
import pyarrow.parquet as pq
import rasterio
import shapely
from rasterio.windows import Window

from land_height import step
from land_sources import to_country

# the numbers of KIND in js/land/index.js, and three kinds of plantation beyond it
NONE, FOREST, SHRUB, GRASS, CROP, PADDY, TOWN, BARE, SAND, WATER, MARSH, MANGROVE, ORCHARD, ROCK, RUBBER, PALM, COCONUT = range(17)
KINDS = 17
FROM_WORLDCOVER = {10: FOREST, 20: SHRUB, 30: GRASS, 40: CROP, 50: TOWN, 60: BARE, 70: BARE, 80: WATER, 90: MARSH, 95: MANGROVE, 100: GRASS}
TREES = (FOREST, ORCHARD, RUBBER, PALM, COCONUT, MANGROVE)


class Sheets:
    """A crop map: files in degrees, whole or inside a zip, read from disk."""

    def __init__(self, path, is_crop=lambda a: a > 0, band=1):
        self.files, self.is_crop, self.band = [], is_crop, band
        names = [str(path)] if str(path).endswith(".tif") else [f"zip://{path}!{n}" for n in zipfile.ZipFile(path).namelist() if n.endswith(".tif")]
        for n in names:
            with rasterio.open(n) as d:
                self.files.append((n, d.bounds, d.transform, d.width, d.height))

    def on(self, grid):
        """1 where the crop stands."""
        r, c, lon, lat = grid.nodes()
        out = np.zeros(grid.shape, "u1")
        every = float(r[1] - r[0])
        R, C = np.meshgrid(np.arange(grid.rows, dtype="f4") / every, np.arange(grid.cols, dtype="f4") / every, indexing="ij")
        for name, b, t, w, h in self.files:
            if b.left > lon.max() or b.right < lon.min() or b.bottom > lat.max() or b.top < lat.min():
                continue
            x, y = (lon - t.c) / t.a, (lat - t.f) / t.e
            x0, y0 = max(0, int(x.min()) - 2), max(0, int(y.min()) - 2)
            x1, y1 = min(w, int(x.max()) + 3), min(h, int(y.max()) + 3)
            if x1 <= x0 or y1 <= y0:
                continue
            with rasterio.open(name) as d:
                a = self.is_crop(d.read(self.band, window=Window(x0, y0, x1 - x0, y1 - y0))).astype("u1")
            if not a.any():
                continue
            mx = cv2.remap((x - x0 - 0.5).astype("f4"), C, R, cv2.INTER_LINEAR)
            my = cv2.remap((y - y0 - 0.5).astype("f4"), C, R, cv2.INTER_LINEAR)
            out |= cv2.remap(a, mx, my, cv2.INTER_NEAREST, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
        return out


class Drawn:
    """Areas the map gives a use: beaches, bare rock, orchards, quarries, golf courses."""

    WANTED = {"beach": SAND, "sand": SAND, "shingle": SAND, "bare_rock": ROCK, "orchard": ORCHARD, "quarry": BARE, "golf_course": GRASS, "scrub": SHRUB}

    def __init__(self, folder):
        geo, kind, crop = [], [], []
        for name in ("land", "land_use"):
            t = pq.read_table(folder / f"{name}.parquet", columns=["geometry", "class", "source_tags"])
            cls = np.array(t["class"].to_pylist(), object)
            at = np.nonzero(np.isin(cls, list(self.WANTED)))[0]
            g = shapely.from_wkb(t["geometry"].take(at).to_numpy(zero_copy_only=False))
            ok = np.isin(shapely.get_type_id(g), (3, 6))
            tags = t["source_tags"].take(at).to_pylist()
            for q, i, tag in zip(g[ok], at[ok], np.array(tags, object)[ok]):
                tag = dict(tag or {})
                k = self.WANTED[cls[i]]
                what = (tag.get("trees", "") + " " + tag.get("crop", "") + " " + tag.get("produce", "")).lower()
                if k == ORCHARD:
                    k = RUBBER if "rubber" in what else PALM if "oil_palm" in what else COCONUT if "coconut" in what else ORCHARD
                geo.append(q)
                kind.append(k)
        self.geo, self.kind = shapely.transform(np.array(geo, object), to_country), np.array(kind, "u1")
        self.tree = shapely.STRtree(self.geo)

    def on(self, grid):
        out = np.zeros(grid.shape, "u1")
        hit = self.tree.query(shapely.box(*grid.box))
        for i in hit[np.argsort(-shapely.area(self.geo[hit]))]:
            fill(out, self.geo[i], int(self.kind[i]), grid)
        return out


def fill(raster, shape, value, grid, line=0):
    """Paints an outline with its holes; edges fall within a sixteenth of a pixel."""
    for p in shapely.get_parts(shape):
        if p.geom_type == "Polygon":
            rings = [shapely.get_coordinates(r) for r in (p.exterior, *p.interiors)]
            q = [np.round((r - [grid.west, grid.south]) / grid.step * 16).astype("i4") for r in rings if len(r) > 3]
            if q:
                cv2.fillPoly(raster, q, value, cv2.LINE_8, 4)


def smooth(kind, sigma=0.9):
    """Every point takes the kind that is most common right around it: specks go, edges become even."""
    best, out = np.zeros(kind.shape, "u1"), np.zeros(kind.shape, "u1")
    present = np.flatnonzero(np.bincount(kind.ravel(), minlength=KINDS))
    for k in present:
        # narrow things would drown without a little help
        a = cv2.GaussianBlur((kind == k).view("u1") * (200 if k in (SAND, ROCK, TOWN) else 160), (5, 5), sigma)
        m = cv2.compare(a, best, cv2.CMP_GT)
        cv2.copyTo(a, m, best)
        out[m > 0] = k
    # islands of a few pixels take the kind around them
    for k in present:
        n, label, stats, _ = cv2.connectedComponentsWithStats((out == k).view("u1"), connectivity=4)
        small = stats[:, cv2.CC_STAT_AREA] < (4 if k in (SAND, ROCK, TOWN) else 9)
        small[0] = False
        if small.any():
            out[small[label]] = 255
    hole = out == 255
    if hole.any() and not hole.all():
        _, label = cv2.distanceTransformWithLabels(hole.astype("u1"), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        look = np.zeros(label.max() + 1, "u1")
        look[label[~hole]] = out[~hole]
        out = look[label]
    return out


def classify(world, bands, seasons, crops, drawn, dist, sea, slope, height, level):
    """world: WorldCover; bands: reflectance r g b nir; seasons: how green in the greenest, middle and barest month (0..250); crops: dict of
    crop maps; dist: metres to the shore, positive on water; sea: nearest water is the sea; slope: tangent; height, level: metres."""
    look = np.zeros(256, "u1")
    for a, b in FROM_WORLDCOVER.items():
        look[a] = b
    k = look[world]
    inland = -dist
    r, g, b, nir = (bands[..., i].astype("f4") for i in range(4))
    green = (nir - r) / np.maximum(nir + r, 1)
    # water that is not in the outlines is mud, a field under water or a pond too small to matter
    k[(k == WATER) & (dist < 0)] = MARSH
    k[k == NONE] = WATER
    tree = k == FOREST
    k[tree & (crops["rubber"] > 0)] = RUBBER
    k[tree & (crops["palm"] > 0)] = PALM
    k[(tree | (k == PALM)) & (crops["coconut"] > 0)] = COCONUT
    low = slope < 0.12
    k[np.isin(k, (CROP, GRASS, MARSH)) & (crops["rice"] > 0) & (slope < 0.25)] = PADDY
    # what the map says
    for q in (SAND, ROCK, BARE, GRASS):
        k[(drawn == q) & ~((q == ROCK) & (slope < 0.35) & (green > 0.6)) & ~((q == GRASS) & tree)] = q
    for q in (ORCHARD, RUBBER, PALM, COCONUT):
        k[(drawn == q) & np.isin(k, (FOREST, CROP, SHRUB, GRASS, ORCHARD, RUBBER, PALM))] = q
    # sand between the sea and the land: bright and bare, or bare ground there at all
    light = (r + g + b) / 3
    strip = sea & (inland > -8) & (inland < 90) & (height < level + 9) & (slope < 0.35)
    k[strip & (((light > 1150) & (green < 0.42)) | ((k == BARE) & (inland < 70)))] = SAND
    # walls of rock: where the land falls away steeply, most of all where little grows
    k[np.isin(k, (*TREES, SHRUB, GRASS, BARE)) & (k != MANGROVE) & (slope > 1.35 - 0.5 * step(0.75 - green, 0, 0.3)) & (inland > 0)] = ROCK
    k[(k == BARE) & (slope > 0.7)] = ROCK
    k = smooth(k)
    k[dist > 3] = WATER
    k[(k == WATER) & (dist < -3)] = MARSH
    return k
