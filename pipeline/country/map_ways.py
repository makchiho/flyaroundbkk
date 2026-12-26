"""Numbers of the highways, lanes and widths: Overture leaves them out, but says which way of OpenStreetMap a road comes from. The ways come from
Layercake, a table of all highways of OpenStreetMap published by OpenStreetMap US, of which only the parts near Thailand are read."""

import io
import re
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache

import numpy as np
import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq

from map_base import WORK, say
from map_fetch import EDGE

URL = "https://data.openstreetmap.us/layercake/highways.parquet"
STORE = WORK / "ways.parquet"


class Remote(io.RawIOBase):
    """A file on a server, read by ranges."""

    def __init__(self, url):
        self.url, self.at = url, 0
        self.size = int(self.ask(0, 0)[1]["Content-Range"].split("/")[1])

    def ask(self, a, b):
        for left in (4, 3, 2, 1, 0):
            try:
                with urllib.request.urlopen(urllib.request.Request(self.url, headers={"Range": f"bytes={a}-{b}", "User-Agent": "python"}), timeout=60) as r:
                    data = r.read()
                    if len(data) == b - a + 1:
                        return data, r.headers
            except OSError:
                if not left:
                    raise
            time.sleep(5 - left)
        raise OSError(f"{self.url}: {a}-{b} came short")

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.at

    def seek(self, to, whence=0):
        self.at = [0, self.at, self.size][whence] + to
        return self.at

    def read(self, n=-1):
        n = min(n if n >= 0 else self.size, self.size - self.at)
        if n <= 0:
            return b""
        data = self.ask(self.at, self.at + n - 1)[0]
        self.at += n
        return data


def fetch():
    m = pq.read_metadata(Remote(URL))
    path = [m.schema.column(i).path for i in range(m.num_columns)]
    at = [path.index("bbox." + k) for k in ("xmin", "ymin", "xmax", "ymax")]
    groups = []
    for g in range(m.num_row_groups):
        w, s, e, n = (m.row_group(g).column(i).statistics for i in at)
        if w.min < EDGE[2] and e.max > EDGE[0] and s.min < EDGE[3] and n.max > EDGE[1]:
            groups.append(g)
    say(f"ways of OpenStreetMap: {len(groups)} parts of {m.num_row_groups}")
    side = lambda k: pc.struct_field(pc.field("bbox"), k)
    near = (side("xmin") < EDGE[2]) & (side("xmax") > EDGE[0]) & (side("ymin") < EDGE[3]) & (side("ymax") > EDGE[1])
    some = pc.is_valid(pc.field("ref")) | pc.is_valid(pc.field("lanes")) | pc.is_valid(pc.field("width"))

    def read(g):
        t = pq.ParquetFile(Remote(URL), metadata=m).read_row_group(g, columns=["type", "id", "ref", "lanes", "width", "bbox"], use_threads=False)
        return t.filter(near & some & (pc.field("type") == "way")).drop_columns(["bbox", "type"])

    with ThreadPoolExecutor(4) as ex:
        t = pa.concat_tables(ex.map(read, groups)).sort_by("id")
    pq.write_table(t, STORE)
    say(f"  {t.num_rows:,} with number, lanes or width")


@lru_cache(1)
def ways():
    """(ids in order, numbers, lanes or 0, widths or 0)"""
    if not STORE.exists():
        fetch()
    t = pq.read_table(STORE)
    first = lambda s, most: min(float(q[0]), most) if s and (q := re.match(r"\d+(\.\d+)?", s)) else 0
    ref = np.array([number(v) for v in t["ref"].to_pylist()], object)
    return t["id"].to_numpy(), ref, np.array([first(v, 12) for v in t["lanes"].to_pylist()]), np.array([first(v, 60) for v in t["width"].to_pylist()])


def number(ref):
    """The number on the sign, of several the shortest: '1095', 'ชม.3029'. Those of the Asian highways are left out."""
    q = [v.strip() for v in (ref or "").split(";")]
    q = [v for v in q if v and len(v) <= 9 and not v.startswith("AH")]
    return min(q, key=len) if q else ""


def of_segments(sources):
    """For segments' `sources` (a list each): number, lanes, width of the way that makes up most of it."""
    ids, ref, lanes, width = ways()
    want = np.zeros(len(sources), "i8")
    for k, S in enumerate(sources):
        most = 0
        for s in S or ():
            r = s.get("record_id") or ""
            if r[:1] == "w":
                a, b = s.get("between") or (0, 1)
                if b - a > most:
                    most, want[k] = b - a, int(r[1:].split("@")[0])
    i = np.clip(np.searchsorted(ids, want), 0, len(ids) - 1)
    ok = ids[i] == want
    return np.where(ok, ref[i], ""), np.where(ok, lanes[i], 0), np.where(ok, width[i], 0)
