"""Downloads for the land: water, beaches and the use of land from Overture Maps, and maps of four crops. About 3 GB, once."""

import os
import urllib.request
from concurrent.futures import ThreadPoolExecutor

RELEASE = "2026-12-16.0"
BUCKET = "overturemaps-us-west-2"
WEST, SOUTH, EAST, NORTH = 96.9, 5.2, 106.1, 20.9
COLUMNS = ("id", "geometry", "subtype", "class", "names", "is_salt", "is_intermittent", "level", "source_tags", "elevation")
CROPS = {
    "palm.zip": "https://zenodo.org/records/13379129/files/GlobalOilPalm_OP-extent.zip",
    "coconut.zip": "https://zenodo.org/records/8128183/files/GlobalCoconutLayer_2020_v1-2.zip",
    "rice20.tif": "https://zenodo.org/records/7315076/files/MSEAsia2019.tif",
    "rubber.zip": "https://zenodo.org/records/21439869/files/rubber_SEA_2020_10m.zip",
}


def layers(folder, say):
    import pyarrow as pa
    import pyarrow.compute as pc
    import pyarrow.dataset as ds
    import pyarrow.parquet as pq
    from pyarrow import fs

    s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=os.environ.get("HTTPS_PROXY"), tls_ca_file_path=os.environ.get("SSL_CERT_FILE"))
    f = lambda k: pc.field("bbox", k)
    here = (f("xmin") < EAST) & (f("xmax") > WEST) & (f("ymin") < NORTH) & (f("ymax") > SOUTH)
    for kind in ("water", "land", "land_use", "infrastructure"):
        path = folder / f"{kind}.parquet"
        if path.exists():
            continue
        d = ds.dataset(f"{BUCKET}/release/{RELEASE}/theme=base/type={kind}/", filesystem=s3, format="parquet")
        only = here & (pc.field("subtype") == "airport") if kind == "infrastructure" else here
        columns = [c for c in COLUMNS if c in d.schema.names]
        with ThreadPoolExecutor(8) as ex:
            t = pa.concat_tables(ex.map(lambda x: ds.dataset(x, schema=d.schema, filesystem=s3, format="parquet").to_table(columns=columns, filter=only), d.files))
        part = path.with_suffix(".part")
        pq.write_table(t, part, compression="zstd")
        part.rename(path)
        say(kind, t.num_rows)


def run(folder, say):
    folder.mkdir(parents=True, exist_ok=True)
    layers(folder, say)
    for name, url in CROPS.items():
        path = folder / name
        if path.exists():
            continue
        part = path.with_suffix(".part")
        with urllib.request.urlopen(url) as r, open(part, "wb") as o:
            while b := r.read(1 << 22):
                o.write(b)
        part.rename(path)
        say(name, path.stat().st_size // 1000000, "MB")
