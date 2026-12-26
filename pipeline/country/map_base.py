"""What the steps for the whole country share: places of files, squares, projection, and writing of the finished tables.

Country metres are UTM zone 47N minus (665500, 1520000), E east and N north, for the eastern provinces too."""

import json
import os
import pickle
import struct
import sys
import time
from pathlib import Path

import numpy as np
import shapely
from pyproj import Transformer

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
sys.path.insert(0, str(HERE.parent))  # the city's pipeline: common.py, roads.py ...

from common import png  # noqa: E402

RELEASE = os.environ.get("OVERTURE_RELEASE", "2026-12-16.0")
WORK = Path(os.environ.get("COUNTRY_WORK", REPO / ".work" / "thailand"))
OUT = Path(os.environ.get("COUNTRY_OUT", REPO / "th"))
WORK.mkdir(parents=True, exist_ok=True)

EPSG = 32647
ORIGIN = (665500, 1520000)
WEST, SOUTH = -25500, -30000  # south-west corner of map tile 0_0, Bangkok's first
CELL = 1250
TILE = 5000  # a map tile, 4 x 4 cells
LAND = 20000  # a land tile, 4 x 4 map tiles: what is packed together at most
BLOCK = 40000  # what is worked on in one go, 2 x 2 land tiles
CITY = (14, 12)  # map tiles of Bangkok, 0_0 to 13_11, which are finished but for those along the edge: see city()

_to = Transformer.from_crs(4326, EPSG, always_xy=True)
_from = Transformer.from_crs(EPSG, 4326, always_xy=True)
T0 = time.time()


def say(*what):
    print(f"[{time.time() - T0:6.0f} s]", *what, flush=True)


def metres(lonlat):
    """Longitude and latitude (n x 2) to country metres."""
    x, y = _to.transform(lonlat[:, 0], lonlat[:, 1])
    return np.column_stack([x - ORIGIN[0], y - ORIGIN[1]])


def lonlat(x, y):
    return _from.transform(np.asarray(x) + ORIGIN[0], np.asarray(y) + ORIGIN[1])


def degrees(box, by=0):
    """A box in country metres, grown by some metres, as west, south, east, north in degrees."""
    w, s, e, n = box[0] - by, box[1] - by, box[2] + by, box[3] + by
    t = np.linspace(0, 1, 9)
    lon, lat = lonlat(
        np.concatenate([w + (e - w) * t, w + (e - w) * t, np.full(9, w), np.full(9, e)]),
        np.concatenate([np.full(9, s), np.full(9, n), s + (n - s) * t, s + (n - s) * t]),
    )
    return lon.min(), lat.min(), lon.max(), lat.max()


def box_of(i, j, side):
    """West, south, east, north of square i_j of a grid with that side."""
    return WEST + i * side, SOUTH + j * side, WEST + (i + 1) * side, SOUTH + (j + 1) * side


def square(x, y, side):
    return np.floor((np.asarray(x) - WEST) / side).astype(int), np.floor((np.asarray(y) - SOUTH) / side).astype(int)


def city(a, b):
    """Which map tiles are Bangkok's own. Its houses begin at E -22917 and end at N 25265, and south of N -29034 there are none: the column in the
    west, the row in the north and two tiles in the south-east are the country's."""
    return (a > 0) & (a < CITY[0]) & (b >= 0) & (b < CITY[1] - 1) & ~((b == 0) & (a >= 12))


def finished(x, y):
    """Which points lie in Bangkok's own tiles."""
    return city(*square(x, y, TILE))


_country = {}


def country(sea=False):
    """Outline in degrees: of the land, or with the waters that belong to it, for bridges to islands and houses on stilts."""
    if not _country:
        store = WORK / "country.pkl"
        if not store.exists():
            from map_fetch import EDGE, batches

            for t in batches("divisions", "division_area", EDGE, ["subtype", "country", "class", "geometry"]):
                for r in t.to_pylist():
                    if r["country"] == "TH" and r["subtype"] == "country":
                        _country[r["class"]] = r["geometry"]
            store.write_bytes(pickle.dumps(dict(_country)))
        for k, g in pickle.loads(store.read_bytes()).items():
            _country[k] = shapely.from_wkb(g)
            shapely.prepare(_country[k])
    return _country["maritime" if sea else "land"]


def names(n):
    """English and Thai name of a row; either may be empty."""
    n = n or {}
    main, common = (n.get("primary") or "").strip(), dict(n.get("common") or {})
    latin = lambda s: bool(s) and all(ord(c) < 0x250 for c in s)
    thai = lambda s: any(0xE00 <= ord(c) < 0xE80 for c in s or "")
    en = (common.get("en") or (main if latin(main) else "")).strip()
    th = main if thai(main) else (common.get("th") or "").strip()
    return " ".join(en.replace("|", "/").split()), " ".join(th.replace("|", "/").split())


# ---- tables, as js/data.js reads them ----
def raw_table(arrays, **meta):
    """The bytes of a table: header length, JSON header, data; 16-bit arrays with all low bytes first."""
    heads, parts, at = {}, [], 0
    for k, a in arrays.items():
        a = np.ascontiguousarray(a)
        d = a.tobytes()
        if a.dtype.itemsize == 2:
            d = np.frombuffer(d, "u1").reshape(-1, 2).T.tobytes()
        heads[k] = [{"u2": "H", "i2": "h", "u1": "B", "f4": "f"}[a.dtype.str[1:]], at, int(a.size)]
        parts.append(d)
        at += len(d)
    j = json.dumps({"n": heads, **meta}, separators=(",", ":"), ensure_ascii=False).encode()
    return struct.pack("<I", len(j)) + j + b"".join(parts)


def write(path, data):
    """Bytes as a finished file: under another name first, so that nobody reads half of it."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_name(f".{path.name}.{os.getpid()}")
    part.write_bytes(data)
    part.rename(path)
    return len(data)


def write_png(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_name(f".{path.name}.{os.getpid()}")
    n = png(data, part)
    part.rename(path)
    return n


def write_json(path, value):
    return write(path, json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode())
