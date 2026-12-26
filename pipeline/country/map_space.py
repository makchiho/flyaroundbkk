"""Pictures from space, read by windows: heights of buildings (Open Buildings 2.5D), the colours of the ground (ESA WorldCover's mosaic of
Sentinel-2, 2021) and the canopy of trees (Meta and WRI)."""

import json
from functools import lru_cache

import numpy as np
import rasterio
import rasterio.windows

from map_base import EPSG, LAND, ORIGIN, OUT, WORK, box_of, lonlat, square  # first: it knows the way to the city's pipeline

import heights
from common import get_json, remote
from satellite import TONE

ESA = "https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/"
WORLD = "https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_"
CANOPY = "https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/"


# ---- heights of buildings ----
_sheets = None


def sheets():
    """[address, zone, west, south, east, north in metres of that zone] of all height rasters near Thailand, 12.5 km each."""
    global _sheets
    if _sheets is None:
        store = WORK / "sheets.json"
        if not store.exists():
            found = []
            for epsg in (32647, 32648):
                for key in heights.manifests(epsg):
                    m = get_json(heights.HOST + heights.BUCKET + "/" + key)
                    for q in m["tilesets"][0]["sources"]:
                        t, size = q["affineTransform"], q["dimensions"]
                        x, y = t["translateX"], t["translateY"]
                        X, Y = x + size["width"] * t["scaleX"], y + size["height"] * t["scaleY"]
                        if Y > 600000 and y < 2300000:
                            found.append([heights.HOST + m["uriPrefix"].replace("gs://", "") + q["uris"][0], epsg, x, Y, X, y])
            store.write_text(json.dumps(found))
        _sheets = json.loads(store.read_text())
    return _sheets


_zone = {}


def building_heights(x, y):
    """Metres above ground at points (country metres), 0 where nothing is built. The points should lie close together."""
    from pyproj import Transformer

    out = np.zeros(len(x), "f4")
    for epsg in (32647, 32648):
        if epsg not in _zone:
            _zone[epsg] = Transformer.from_crs(EPSG, epsg, always_xy=True)
        X, Y = _zone[epsg].transform(x + ORIGIN[0], y + ORIGIN[1])
        lo, hi = (X.min(), Y.min()), (X.max(), Y.max())
        for url, zone, W, S, E, N in sheets():
            if zone != epsg or W > hi[0] or E < lo[0] or S > hi[1] or N < lo[1]:
                continue
            m = np.nonzero((X >= W) & (X < E) & (Y > S) & (Y <= N))[0]
            if not len(m):
                continue
            a, res, w, n = height_window(url, W, N, X[m].min(), Y[m].min(), X[m].max(), Y[m].max())
            r = np.clip(((n - Y[m]) / res).astype(int), 0, a.shape[0] - 1)
            c = np.clip(((X[m] - w) / res).astype(int), 0, a.shape[1] - 1)
            out[m] = np.maximum(out[m], np.clip(np.nan_to_num(a[r, c]), 0, 100))
    return out


def height_window(url, W, N, x0, y0, x1, y1):
    """The part of a sheet around some points, from its overview at 2 m: what it really shows is no finer than 4 m."""
    for left in (3, 2, 1, 0):
        try:
            with remote(), rasterio.open("/vsicurl/" + url, OVERVIEW_LEVEL=12) as d:
                band = d.descriptions.index("building_height") + 1 if "building_height" in d.descriptions else 2
                res = 12500 / d.width
                c, r = int((x0 - W) / res), int((N - y1) / res)
                cols, rows = min(int((x1 - W) / res) + 1, d.width) - c, min(int((N - y0) / res) + 1, d.height) - r
                return d.read(band, window=rasterio.windows.Window(c, r, cols, rows)), res, W + c * res, N - r * res
        except rasterio.errors.RasterioIOError:
            if not left:
                raise


# ---- colours ----
def picture(lon, lat):
    """Red, green, blue and near infrared as the satellite measured them, n x 4, at points in degrees: see tone()."""
    out = np.zeros((len(lon), 4), "u2")
    ns, ew = lambda v: f"{'N' if v >= 0 else 'S'}{abs(v):02d}", lambda v: f"{'E' if v >= 0 else 'W'}{abs(v):03d}"
    square = np.floor(lat).astype(int) * 1000 + np.floor(lon).astype(int)
    for q in np.unique(square):
        m = np.nonzero(square == q)[0]
        j, i = int(q) // 1000, int(q) % 1000
        r, c = ((j + 1 - lat[m]) * 12000).astype(int).clip(0, 11999), ((lon[m] - i) * 12000).astype(int).clip(0, 11999)
        # by rows of the file's own squares of 1024 pixels
        for band in np.unique(r // 1024):
            k = np.nonzero(r // 1024 == band)[0]
            r0, c0 = int(r[k].min()), int(c[k].min())
            a = part(f"{ESA}{ns(j)}/ESA_WorldCover_10m_2021_v200_{ns(j)}{ew(i)}_S2RGBNIR.tif", c0, r0, int(c[k].max()) + 1 - c0, int(r[k].max()) + 1 - r0)
            if a is not None:
                out[m[k]] = a[:, r[k] - r0, c[k] - c0].T
    return out


def part(url, col, row, cols, rows):
    for left in (3, 2, 1, 0):
        try:
            with remote(), rasterio.open("/vsicurl/" + url) as d:
                return d.read(window=rasterio.windows.Window(col, row, cols, rows))
        except rasterio.errors.RasterioIOError as err:
            if "404" in str(err) or "does not exist" in str(err) or "not recognized" in str(err):
                return None
            if not left:
                raise


def tone(a):
    """Red, green, blue on screen and greenness, all 0 to 255, from n x 4 measured values."""
    a = a.astype("f4")
    rgb = np.clip(TONE[0] + np.sqrt(np.clip(a / 4000, 0, 1.3)) @ TONE[1:], 0, 255)
    green = np.clip((a[:, 3] - a[:, 0]) / (a[:, 3] + a[:, 0] + 80), 0, 1) * 255
    return np.column_stack([rgb, green])


# ---- towns ----
def in_town(x, y):
    """Whether points lie on ground that the land's cover (th/land, 10 m) calls town. Trees stand there only if the map has them; on all other
    kinds of ground the engine plants by itself. Where that file is not made yet, from the map it is made of."""
    out, (A, B) = np.zeros(len(x), bool), square(x, y, LAND)
    for a, b in set(zip(A.tolist(), B.tolist())):
        m = np.nonzero((A == a) & (B == b))[0]
        f = OUT / "land" / "g" / f"{a}_{b}.png"
        k = land_cover(f) if f.exists() else None
        if k is not None:
            w, s = box_of(a, b, LAND)[:2]
            n = len(k)
            out[m] = k[((y[m] - s) / LAND * n).astype(int).clip(0, n - 1), ((x[m] - w) / LAND * n).astype(int).clip(0, n - 1)] == 6
            continue
        lon, lat = lonlat(x[m], y[m])
        i, j = np.floor(lon / 3).astype(int) * 3, np.floor(lat / 3).astype(int) * 3
        for u, v in set(zip(i.tolist(), j.tolist())):
            q = np.nonzero((i == u) & (j == v))[0]
            r, c = ((v + 3 - lat[q]) * 12000).astype(int).clip(0, 35999), ((lon[q] - u) * 12000).astype(int).clip(0, 35999)
            r0, c0 = int(r.min()), int(c.min())
            t = part(f"{WORLD}N{v:02d}E{u:03d}_Map.tif", c0, r0, int(c.max()) + 1 - c0, int(r.max()) + 1 - r0)
            if t is not None:
                out[m[q]] = t[0][r - r0, c - c0] == 50
    return out


@lru_cache(2)
def land_cover(f):
    """The cover of a land tile, first row in the south, or None if the file cannot be read."""
    try:
        import land_files

        k = land_files.read(f)["k"].reshape(2048, 2048)
    except (ImportError, KeyError, ValueError, OSError):
        return None
    own = np.maximum.accumulate(np.where(k > 0, np.arange(2048)[:, None], 0), 0)
    return np.take_along_axis(k, own, 0) - 1


# ---- leaves ----
def canopy(box, res=2):
    """Height of the leaves in metres on a raster over the box (north up), or None. The files are tiles of the web map at zoom 9."""
    import cv2

    w, s, e, n = box
    cols, rows = round((e - w) / res), round((n - s) / res)
    # where each pixel lies in the web map's square, 0 to 1: worked out on a coarse grid and filled in between
    gx, gy = np.meshgrid(np.linspace(w, e, 33), np.linspace(n, s, 33))
    lon, lat = lonlat(gx.ravel(), gy.ravel())
    u = ((lon + 180) / 360).reshape(33, 33)
    v = (0.5 - np.arcsinh(np.tan(np.radians(lat))) / (2 * np.pi)).reshape(33, 33)
    z = 9
    out = None
    for x in range(int(u.min() * 2**z), int(u.max() * 2**z) + 1):
        for y in range(int(v.min() * 2**z), int(v.max() * 2**z) + 1):
            key = "".join(str((x >> i & 1) + 2 * (y >> i & 1)) for i in reversed(range(z)))
            # in the coordinates of this file, 0 to 1
            U, V = u * 2**z - x, v * 2**z - y
            got = leaves(f"{CANOPY}{key}.tif", max(U.min(), 0), max(V.min(), 0), min(U.max(), 1), min(V.max(), 1))
            if got is None:
                continue
            a, c0, r0, side = got
            t = np.linspace(0, 32, cols, endpoint=False, dtype="f4") + 16 / cols
            q = np.linspace(0, 32, rows, endpoint=False, dtype="f4") + 16 / rows
            T, Q = np.meshgrid(t, q)
            mx = cv2.remap((U * side - c0 - 0.5).astype("f4"), T, Q, cv2.INTER_LINEAR)
            my = cv2.remap((V * side - r0 - 0.5).astype("f4"), T, Q, cv2.INTER_LINEAR)
            h = cv2.remap(a, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
            out = h if out is None else np.maximum(out, h)
    return out


def leaves(url, u0, v0, u1, v1):
    """A window of a canopy file at about 2.4 m, its first column and row, and how many pixels the whole file has at that scale."""
    for left in (2, 1, 0):
        try:
            with remote(), rasterio.open("/vsicurl/" + url) as d:
                side = d.width // 2
                c0, r0 = int(u0 * side) & ~1, int(v0 * side) & ~1
                c1, r1 = min(int(u1 * side) + 2, side), min(int(v1 * side) + 2, side)
                a = d.read(1, window=rasterio.windows.Window(c0 * 2, r0 * 2, (c1 - c0) * 2, (r1 - r0) * 2), out_shape=(r1 - r0, c1 - c0)).astype("f4")
                return np.where((a == 255) | ~np.isfinite(a), 0, a).astype("f4"), c0, r0, side
        except rasterio.errors.RasterioIOError as err:
            if "404" in str(err) or "does not exist" in str(err) or "not recognized" in str(err):
                return None
            if not left:
                raise


def sample(raster, box, res, x, y):
    """Values of a raster over a box at points."""
    r = np.clip(((box[3] - y) / res).astype(int), 0, raster.shape[-2] - 1)
    c = np.clip(((x - box[0]) / res).astype(int), 0, raster.shape[-1] - 1)
    return raster[..., r, c]
