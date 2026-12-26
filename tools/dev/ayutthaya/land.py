#!/usr/bin/env python3
"""tools/dev/ayutthaya/land.py [A,B ...] : land tiles round Ayutthaya and Lopburi for this machine only, until th-samples has them.

The programs of pipeline/country as they are, but the downloads cover only the plain round the two towns (some 100 MB instead of 3 GB) and
without the maps of crops. Results lie in $THAI/th-own, which is th/ with these tiles added; the link th of the checkout is turned to it."""

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent.parent
S = Path(os.environ.get("THAI", Path.home() / "thai"))
OWN, WORK = S / "th-own", S / "work" / "country" / "land"
os.environ["LAND_WORK"], os.environ["LAND_OUT"] = str(WORK), str(OWN / "land")
sys.path.insert(0, str(ROOT / "pipeline" / "country"))
import land  # noqa: E402
import land_fetch  # noqa: E402
from land_sources import Trees  # noqa: E402

BOX = (100.0, 13.95, 101.1, 15.25)
land_fetch.WEST, land_fetch.SOUTH, land_fetch.EAST, land_fetch.NORTH = BOX
Trees.BOX = BOX


def overlay():
    """th/ as links, land/ as a folder of its own with links to the files that are there."""
    for p in (S / "th").iterdir():
        if p.name not in ("land", ".git") and not (OWN / p.name).exists():
            (OWN / p.name).symlink_to(p)
    for p in (S / "th" / "land").rglob("*"):
        q = OWN / "land" / p.relative_to(S / "th" / "land")
        if p.is_file() and p.name != "index.json" and not q.exists():
            q.parent.mkdir(parents=True, exist_ok=True)
            q.symlink_to(p)


OWN.mkdir(parents=True, exist_ok=True)
(WORK / "src").mkdir(parents=True, exist_ok=True)
overlay()
land_fetch.layers(WORK / "src", land.say)
Trees.fetch(WORK / "src" / "woods.tif")
if not (WORK / "water.pickle").exists():
    land.water.save(land.water.run(WORK / "src", (-60000, 20000, 60000, 170000), land.say), WORK / "water.pickle")
if not (WORK / "light.npz").exists():
    land.land_light.run(WORK / "light.npz", land.say)
land.tiles(sys.argv[1:] or ["1,4", "1,5", "1,7"])
link = ROOT / "th"
link.unlink(missing_ok=True)
link.symlink_to(OWN)
land.say("done; th ->", OWN)
