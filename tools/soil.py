"""Packs sixteen photographed grounds into js/land/soil.webp: 512 x 512 each, one below the other, height in the alpha.
python3 tools/soil.py <folder with NAME.jpg and d_NAME.jpg>   (Poly Haven, all CC0: https://polyhaven.com/a/NAME, 1k jpg)
Prints the mean linear colours for js/shade/soil.js."""

import sys

import numpy as np
from PIL import Image

NAMES = """grass_ground withered_grass dry_decay_leaves mud_forest red_dirt_mud_01 red_laterite_soil_stones farm_soil mud_cracked_dry_03
brown_mud_02 dense_sand shell_floor_01 marble_cliff_04 marble_rock_01 rock_boulder_dry brown_mud_leaves_01 low_tide_rocks""".split()
N = 512
out = np.zeros((N * 16, N, 4), np.uint8)
for i, name in enumerate(NAMES):
    c = np.asarray(Image.open(f"{sys.argv[1]}/{name}.jpg").convert("RGB").resize((N, N), Image.LANCZOS), np.float32)
    h = np.asarray(Image.open(f"{sys.argv[1]}/d_{name}.jpg").convert("L").resize((N, N), Image.LANCZOS), np.float32)
    lo, hi = np.percentile(h, [1, 99])
    h = np.clip((h - lo) / max(hi - lo, 1), 0, 1)
    out[i * N : i * N + N] = np.dstack([c, 1 + h * 254])
    lin = (c / 255) ** 2.2
    print(f"  [{', '.join(f'{q:.3f}' for q in lin.mean((0, 1)))}], // {i} {name}, height {h.mean():.2f}")
Image.fromarray(out).save("js/land/soil.webp", quality=80, method=6, alpha_quality=70)
