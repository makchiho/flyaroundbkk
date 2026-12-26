"""Packs sixteen photographed grounds into th/soil.webp: 512 x 512 each, one below the other, height in the alpha; th/soils.webp is the
same at 256 x 256 for phones. The photographs are from Poly Haven, all CC0 (public domain): https://polyhaven.com/a/NAME.
python3 tools/soil.py <empty folder for the downloads>
Every ground is brought to the same mean, linear 0.2 in red, green and blue: js/shade/land-soil.js gives each its colour. Prints what it was."""

import os
import sys
import urllib.request

import numpy as np
from PIL import Image

NAMES = """grass_ground withered_grass dry_decay_leaves mud_forest red_dirt_mud_01 red_laterite_soil_stones farm_soil mud_cracked_dry_03
brown_mud_02 dense_sand shell_floor_01 marble_cliff_04 marble_rock_01 rock_boulder_dry brown_mud_leaves_01 low_tide_rocks""".split()
N = 512
FROM = "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k"


def fetch(name, what):
    path = f"{sys.argv[1]}/{name}_{what}.jpg"
    if not os.path.exists(path):
        ask = urllib.request.Request(f"{FROM}/{name}/{name}_{what}_1k.jpg", headers={"User-Agent": "texture-fetch"})
        with urllib.request.urlopen(ask, timeout=60) as r, open(path, "wb") as f:
            f.write(r.read())
    return Image.open(path)


out = np.zeros((N * 16, N, 4), np.uint8)
for i, name in enumerate(NAMES):
    c = np.asarray(fetch(name, "diff").convert("RGB").resize((N, N), Image.LANCZOS), np.float32)
    h = np.asarray(fetch(name, "disp").convert("L").resize((N, N), Image.LANCZOS), np.float32)
    lo, hi = np.percentile(h, [1, 99])
    h = np.clip((h - lo) / max(hi - lo, 1), 0, 1)
    lin = (c / 255) ** 2.2
    even = np.clip(lin / lin.mean((0, 1)) * 0.2, 0, 1) ** (1 / 2.2)
    out[i * N : i * N + N] = np.dstack([even * 255, 1 + h * 254])
    print(f"  [{', '.join(f'{q:.3f}' for q in lin.mean((0, 1)))}], // {i} {name}, height {h.mean():.2f}")
small = np.concatenate([np.asarray(Image.fromarray(out[i * N : i * N + N]).resize((N // 2, N // 2), Image.BOX)) for i in range(16)])
for image, path in (out, "th/soil.webp"), (small, "th/soils.webp"):
    Image.fromarray(image).save(path + ".part", "WEBP", quality=78, method=6, alpha_quality=70)
    os.replace(path + ".part", path)
