#!/usr/bin/env python3
"""Rail, ferry routes, airports, stations and piers of all of Thailand out of Overture Maps, as three small parquet files.

Reads the lists of row groups that map_fetch.py keeps in the work folder; only groups with rail or ferries in them are read in full."""

import json
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq
from pyarrow import fs

WORK = Path(sys.argv[1])  # where groups-*.json lie
OUT = Path(sys.argv[2])
EDGE = (97.2, 5.5, 105.8, 20.6)
s3 = fs.S3FileSystem(
    anonymous=True,
    region="us-west-2",
    proxy_options=os.environ.get("HTTPS_PROXY") or None,
    tls_ca_file_path=os.environ.get("AWS_CA_BUNDLE") or os.environ.get("SSL_CERT_FILE") or None,
    retry_strategy=fs.AwsStandardS3RetryStrategy(max_attempts=8),
)
T0 = time.time()


def read(kind, columns, wanted):
    """The rows of one kind for which wanted(table of the first column) holds."""
    jobs = {}
    for path, g, *_ in json.loads((WORK / f"groups-{kind}.json").read_text()):
        jobs.setdefault(path, []).append(g)
    metas = {p: pq.read_metadata(p, filesystem=s3) for p in jobs}

    def one(job):
        path, g = job
        f = pq.ParquetFile(path, filesystem=s3, metadata=metas[path])
        key = f.read_row_group(g, columns=[columns[0]])
        m = wanted(key[columns[0]])
        if not pc.any(m).as_py():
            return None
        t = f.read_row_group(g, columns=columns).filter(m)
        b = t["bbox"].combine_chunks()
        x0, x1, y0, y1 = (pc.struct_field(b, k) for k in ("xmin", "xmax", "ymin", "ymax"))
        inside = pc.and_(pc.and_(pc.less(x0, EDGE[2]), pc.greater(x1, EDGE[0])), pc.and_(pc.less(y0, EDGE[3]), pc.greater(y1, EDGE[1])))
        return t.filter(inside)

    with ThreadPoolExecutor(6) as ex:
        parts = [t for t in ex.map(one, [(p, g) for p, L in jobs.items() for g in L]) if t is not None and t.num_rows]
    t = pa.concat_tables(parts, promote_options="permissive")
    pq.write_table(t, OUT / f"{kind}.parquet")
    print(kind, t.num_rows, f"{time.time() - T0:.0f}s", flush=True)


OUT.mkdir(parents=True, exist_ok=True)
read(
    "infrastructure",
    ["class", "subtype", "names", "source_tags", "geometry", "bbox"],
    lambda c: pc.is_in(
        c,
        pa.array(
            "runway taxiway apron terminal gate helipad heliport airport international_airport regional_airport municipal_airport "
            "private_airport military_airport airstrip seaplane_airport airport_gate railway_station railway_halt bus_station pier "
            "ferry_terminal level_crossing platform subway_station bus_stop tram_stop parking_position stop_position".split()
        ),
    ),
)
read("segment", ["subtype", "class", "names", "rail_flags", "geometry", "bbox", "level_rules"], lambda c: pc.is_in(c, pa.array(["rail", "water"])))
