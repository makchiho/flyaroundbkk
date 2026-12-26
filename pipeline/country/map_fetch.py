#!/usr/bin/env python3
"""Reads Overture Maps for all of Thailand, one square degree at a time, by the parts of its files that hold the place.

The release is 500 files for the whole world. Their tables of contents say which group of rows lies where; that list is made once
(work folder: groups-*.json), and from then on a square degree costs only its own bytes."""

import json
import os
import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq
from pyarrow import fs

from map_base import RELEASE, WORK, say

BUCKET = "overturemaps-us-west-2"
EDGE = (97.2, 5.5, 105.8, 20.6)  # west, south, east, north of Thailand
_s3 = None


def s3():
    global _s3
    if _s3 is None:
        _s3 = fs.S3FileSystem(
            anonymous=True,
            region="us-west-2",
            proxy_options=os.environ.get("HTTPS_PROXY") or None,
            tls_ca_file_path=os.environ.get("AWS_CA_BUNDLE") or os.environ.get("SSL_CERT_FILE") or None,
            retry_strategy=fs.AwsStandardS3RetryStrategy(max_attempts=8),
        )
    return _s3


def groups(theme, kind):
    """[file, row group, west, south, east, north, rows] of everything near Thailand."""
    store = WORK / f"groups-{kind}.json"
    if store.exists():
        return json.loads(store.read_text())
    files = [f.path for f in s3().get_file_info(fs.FileSelector(f"{BUCKET}/release/{RELEASE}/theme={theme}/type={kind}/")) if f.is_file]

    def contents(path):
        m = pq.read_metadata(path, filesystem=s3())
        names = [m.schema.column(i).path for i in range(m.num_columns)]
        at = {k: names.index("bbox." + k) for k in ("xmin", "xmax", "ymin", "ymax")}
        out = []
        for g in range(m.num_row_groups):
            r = m.row_group(g)
            q = {k: r.column(i).statistics for k, i in at.items()}
            w, s, e, n = q["xmin"].min, q["ymin"].min, q["xmax"].max, q["ymax"].max
            if w < EDGE[2] and e > EDGE[0] and s < EDGE[3] and n > EDGE[1]:
                out.append([path, g, w, s, e, n, r.num_rows])
        return out

    with ThreadPoolExecutor(12) as ex:
        found = [g for L in ex.map(contents, files) for g in L]
    store.write_text(json.dumps(found))
    say(f"{kind}: {len(files)} files, {len(found)} groups near Thailand with {sum(g[6] for g in found):,} rows")
    return found


def batches(theme, kind, box, columns, threads=6):
    """Tables of everything whose south-west corner lies in the box (west, south, east, north in degrees)."""
    w, s, e, n = box
    todo = {}
    for path, g, gw, gs, ge, gn, _ in groups(theme, kind):
        if gw < e and ge > w and gs < n and gn > s:
            todo.setdefault(path, []).append(g)
    side = lambda k: pc.struct_field(pc.field("bbox"), k)
    inside = (side("xmin") >= w) & (side("xmin") < e) & (side("ymin") >= s) & (side("ymin") < n)

    def read(job):
        path, g = job
        f = pq.ParquetFile(path, filesystem=s3(), pre_buffer=True)
        have = [c for c in columns if c in f.schema_arrow.names]
        t = f.read_row_groups(g, columns=[*have, "bbox"], use_threads=False)
        return t.filter(inside).drop_columns("bbox")

    jobs = [(p, gg[i : i + 2]) for p, gg in todo.items() for i in range(0, len(gg), 2)]
    with ThreadPoolExecutor(threads) as ex:
        # a few at a time, so that not everything waits in memory
        for i in range(0, len(jobs), threads):
            for t in ex.map(read, jobs[i : i + threads]):
                if t.num_rows:
                    yield t


def counted(theme, kind, box):
    """About how many there are in a box, without reading any."""
    w, s, e, n = box
    out = 0
    for _, _, gw, gs, ge, gn, rows in groups(theme, kind):
        out += rows * max(0, min(ge, e) - max(gw, w)) * max(0, min(gn, n) - max(gs, s)) / max((ge - gw) * (gn - gs), 1e-9)
    return round(out)
