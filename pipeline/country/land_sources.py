"""Reading the open rasters the land is made of, straight from their buckets, onto a grid in country metres.

Every source is a set of large files in degrees. `Raster.on(grid)` reads only the blocks a piece of the country needs and brings them onto
its grid; nothing is kept on disk."""

import math
import os
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np
import rasterio
from pyproj import Transformer
from rasterio.windows import Window

os.environ.setdefault("AWS_NO_SIGN_REQUEST", "YES")
os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
os.environ.setdefault("GDAL_HTTP_MULTIRANGE", "YES")
os.environ.setdefault("GDAL_HTTP_MERGE_CONSECUTIVE_RANGES", "YES")
os.environ.setdefault("GDAL_HTTP_MAX_RETRY", "5")
os.environ.setdefault("GDAL_HTTP_RETRY_DELAY", "2")
os.environ.setdefault("GDAL_CACHEMAX", "64")
os.environ.setdefault("CPL_VSIL_CURL_CACHE_SIZE", "16777216")

ORIGIN = (665500, 1520000)  # UTM 47N of the point 0, 0 of the country
TILE = 20000  # metres, one land tile
WEST, SOUTH = -25500, -30000  # its edge for A = 0, B = 0
LONLAT = Transformer.from_crs(32647, 4326, always_xy=True)
METRES = Transformer.from_crs(4326, 32647, always_xy=True)


def corner(A, B):
    """South-west corner of a land tile in country metres."""
    return WEST + TILE * A, SOUTH + TILE * B


def to_country(lonlat):
    x, y = METRES.transform(lonlat[:, 0], lonlat[:, 1])
    return np.stack([x - ORIGIN[0], y - ORIGIN[1]], 1)


class Grid:
    """Points in rows from south to north: point r, c lies at west + c * step, south + r * step."""

    def __init__(self, west, south, step, rows, cols):
        self.west, self.south, self.step, self.rows, self.cols = west, south, step, rows, cols

    @property
    def shape(self):
        return self.rows, self.cols

    @property
    def box(self):
        return self.west, self.south, self.west + (self.cols - 1) * self.step, self.south + (self.rows - 1) * self.step

    def nodes(self, every=32):
        """Longitude and latitude of every 32nd point: between them the map projection is straight to within a centimetre."""
        r, c = (np.arange(0, math.ceil((n - 1) / every) + 1) * every for n in self.shape)
        x, y = np.meshgrid(self.west + c * self.step + ORIGIN[0], self.south + r * self.step + ORIGIN[1])
        lon, lat = LONLAT.transform(x, y)
        return r, c, lon, lat


class Opened:
    """Files stay open from tile to tile: opening one over the net costs as much as reading a piece of it."""

    def __init__(self, most=24):
        self.idle, self.most, self.lock = [], most, threading.Lock()

    def read(self, address, bands, window, **how):
        key, d = (address, *how.items()), None
        with self.lock:
            for i in range(len(self.idle) - 1, -1, -1):
                if self.idle[i][0] == key:
                    d = self.idle.pop(i)[1]
                    break
        d = d or rasterio.open(address, **how)
        a = d.read(bands, window=window)
        with self.lock:
            self.idle.append((key, d))
            old = self.idle.pop(0)[1] if len(self.idle) > self.most else None
        if old:
            old.close()
        return a


OPENED = Opened()


class Raster:
    """A layer cut into squares of whole degrees. where: function (lon, lat of the south-west corner) -> address."""

    def __init__(self, where, degrees, size, bands=None, shift=0.0, empty=0, overview=1):
        self.where, self.degrees, self.size, self.bands, self.shift, self.empty = where, degrees, size, bands, shift, empty
        self.per = size / degrees / overview  # pixels in a degree
        self.overview = overview
        self.missing = set()

    def _part(self, lon, lat, window):
        url = self.where(lon, lat)
        if url in self.missing:
            return None
        for left in (3, 2, 1, 0):
            try:
                more = {"overview_level": int(math.log2(self.overview)) - 1} if self.overview > 1 else {}
                return OPENED.read("/vsicurl/" + url, self.bands, window, **more)
            except rasterio.errors.RasterioIOError as e:
                text = str(e)
                if "404" in text or "does not exist" in text or "403" in text:
                    self.missing.add(url)
                    return None
                if not left:
                    raise
                time.sleep(3)

    def window(self, west, south, east, north, threads=6):
        """All pixels between these degrees: array (bands, rows north to south, columns) and the pixel position of its corner."""
        px0, px1 = math.floor((west + self.shift) * self.per) - 2, math.ceil((east + self.shift) * self.per) + 3
        # rows are counted from the north pole of the square, that is from minus latitude
        py0, py1 = math.floor((-north + self.shift) * self.per) - 2, math.ceil((-south + self.shift) * self.per) + 3
        side = round(self.size / self.overview)
        jobs = []
        for i in range(px0 // side, (px1 - 1) // side + 1):
            for j in range(py0 // side, (py1 - 1) // side + 1):
                x0, x1, y0, y1 = max(px0, i * side), min(px1, (i + 1) * side), max(py0, j * side), min(py1, (j + 1) * side)
                jobs += self._pieces(i, j, side, x0, x1, y0, y1)
        first = None
        out = {}

        def work(job):
            i, j, x0, x1, y0, y1 = job
            return job, self._part(i * self.degrees, -(j + 1) * self.degrees, Window(x0 - i * side, y0 - j * side, x1 - x0, y1 - y0))

        with ThreadPoolExecutor(threads) as ex:
            for job, a in ex.map(work, jobs):
                if a is not None:
                    a = a if a.ndim == 3 else a[None]
                    first = a if first is None else first
                    out[job] = a
        if first is None:
            return None, px0, py0
        full = np.full((first.shape[0], py1 - py0, px1 - px0), self.empty, first.dtype)
        for (i, j, x0, x1, y0, y1), a in out.items():
            full[:, y0 - py0 : y1 - py0, x0 - px0 : x1 - px0] = a
        return full, px0, py0

    def _pieces(self, i, j, side, x0, x1, y0, y1, block=1024):
        """Windows along the blocks of the file, so that several can be fetched at once."""
        xs = sorted({x0, x1, *(x for x in range(i * side, (i + 1) * side, block * 2) if x0 < x < x1)})
        ys = sorted({y0, y1, *(y for y in range(j * side, (j + 1) * side, block) if y0 < y < y1)})
        return [(i, j, a, b, c, d) for a, b in zip(xs, xs[1:]) for c, d in zip(ys, ys[1:])]

    def on(self, grid, how=cv2.INTER_LINEAR, threads=6):
        """The layer on a grid of country metres: (rows south to north, columns[, bands]); None where nothing is mapped."""
        r, c, lon, lat = grid.nodes()
        full, px0, py0 = self.window(lon.min(), lat.min(), lon.max(), lat.max(), threads)
        if full is None:
            return None
        # position of every point in pixels of that window; -0.5 because a pixel's value stands for its middle
        X = ((lon + self.shift) * self.per - px0 - 0.5).astype("f4")
        Y = ((-lat + self.shift) * self.per - py0 - 0.5).astype("f4")
        return resample(full, X, Y, float(r[1] - r[0]), grid.shape, how)


def resample(full, X, Y, every, shape, how, strip=256):
    """Layers (bands, rows, columns) at positions given for every so many points; strip by strip, to keep memory small."""
    rows, cols = shape
    full = [band if band.dtype in (np.uint8, np.uint16, np.float32) else band.astype("f4") for band in full]
    out = np.empty((rows, cols, len(full)) if len(full) > 1 else (rows, cols), full[0].dtype)
    for a in range(0, rows, strip):
        n = min(strip, rows - a)
        R, C = np.meshgrid(np.arange(a, a + n, dtype="f4") / every, np.arange(cols, dtype="f4") / every, indexing="ij")
        mx, my = (cv2.remap(q, C, R, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for q in (X, Y))
        for i, band in enumerate(full):
            v = cv2.remap(band, mx, my, how, borderMode=cv2.BORDER_REPLICATE)
            if len(full) > 1:
                out[a : a + n, :, i] = v
            else:
                out[a : a + n] = v
    return out


def ns(lat):
    return f"{'N' if lat >= 0 else 'S'}{abs(lat):02d}"


def ew(lon):
    return f"{'E' if lon >= 0 else 'W'}{abs(lon):03d}"


def _dem(kind):
    base = "https://copernicus-dem-30m.s3.amazonaws.com/"

    def where(lon, lat):
        n = f"Copernicus_DSM_COG_10_{ns(lat)}_00_{ew(lon)}_00"
        return f"{base}{n}_DEM/{n}_DEM.tif" if kind == "DEM" else f"{base}{n}_DEM/AUXFILES/{n}_WBM.tif"

    return where


def _spare(lon, lat):
    return f"https://opentopography.s3.sdsc.edu/raster/NASADEM/NASADEM_be/NASADEM_HGT_{ns(lat).lower()}{ew(lon).lower()}.tif"


def _cover(name, year="v200/2021", what=None):
    def where(lon, lat):
        if name == "map":
            return f"https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{ns(lat)}{ew(lon)}_Map.tif"
        end = {"rgbnir": "S2RGBNIR", "swir": "SWIR", "ndvi": "NDVI"}[name]
        return f"https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/{name}/2021/{ns(lat)}/ESA_WorldCover_10m_2021_v200_{ns(lat)}{ew(lon)}_{end}.tif"

    return where


HALF = 0.5 / 3600  # Copernicus counts its pixels from the middle of the first one
DEM = Raster(_dem("DEM"), 1, 3600, 1, shift=HALF, empty=0)
SPARE = Raster(_spare, 1, 3600, 1, shift=HALF, empty=0)  # NASADEM, for islands the first model shows in pieces
WATERMASK = Raster(_dem("WBM"), 1, 3600, 1, shift=HALF, empty=1)
COVER = Raster(_cover("map"), 3, 36000, 1)
S2 = Raster(_cover("rgbnir"), 1, 12000)
SEASONS = Raster(_cover("ndvi"), 1, 12000, empty=255)
SWIR = Raster(_cover("swir"), 1, 6000, empty=255)


class Trees:
    """Height of the woods, 30 m. The source is one file for all of southern Asia stored line by line, so the part for the country is copied into
    tiles first."""

    URL = "https://glad.geog.umd.edu/Potapov/Forest_height_2019/Forest_height_2019_SASIA.tif"
    BOX = (96.4, 4.6, 106.4, 21.4)
    path = None

    @classmethod
    def fetch(cls, path):
        cls.path = path
        if path.exists():
            return
        part = path.with_suffix(".part")
        with rasterio.open("/vsicurl/" + cls.URL) as d:
            w = d.window(*cls.BOX).round_offsets().round_lengths()
            how = {"driver": "GTiff", "width": w.width, "height": w.height, "count": 1, "dtype": "uint8", "crs": d.crs, "transform": d.window_transform(w)}
            with rasterio.open(part, "w", **how, tiled=True, blockxsize=512, blockysize=512, compress="deflate", zlevel=3) as o:
                for r in range(0, w.height, 1024):
                    n = min(1024, w.height - r)
                    a = d.read(1, window=Window(w.col_off, w.row_off + r, w.width, n))
                    o.write(np.where(a > 60, 0, a).astype("u1"), 1, window=Window(0, r, w.width, n))
        part.rename(path)

    @classmethod
    def on(cls, grid):
        r, _, lon, lat = grid.nodes()
        with rasterio.open(cls.path) as d:
            t = d.transform
            x, y = (lon - t.c) / t.a - 0.5, (lat - t.f) / t.e - 0.5
            w = Window(max(0, math.floor(x.min()) - 2), max(0, math.floor(y.min()) - 2), math.ceil(np.ptp(x)) + 5, math.ceil(np.ptp(y)) + 5)
            a = d.read(1, window=w).astype("f4")
        return resample([a], (x - w.col_off).astype("f4"), (y - w.row_off).astype("f4"), float(r[1] - r[0]), grid.shape, cv2.INTER_LINEAR)
