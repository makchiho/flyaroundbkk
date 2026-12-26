"""What is seen from far away: main roads, railways and large buildings of a frame of 80 km in one small file (th/map/far/X_Z.png)."""

import json
import struct

import numpy as np
import shapely

from map_base import OUT, WORK, raw_table, say, write_png

from common import u1, u2
from export import rgb565

STORE = WORK / "far"
FRAME = 80000
UNIT = 1.5  # metres: steps of places, so that 16 bits hold them
HIGH, LARGE = 25, 3000


def keep(I, J, D, L):
    """Puts aside what the far view needs of a block."""
    STORE.mkdir(exist_ok=True)
    m = (D["h"] > HIGH) & (D["l"] * D["w"] > 90) | (D["l"] * D["w"] > LARGE)
    B = np.column_stack([D[k][m] for k in ("x", "y", "l", "w", "a", "h", "base", "kind")] + [D["rgb"][m]]).astype("f4") if m.any() else np.zeros((0, 11), "f4")
    R = [r for r in L if (r[0] <= 3 or r[0] >= 8) and not r[2] & 32 and not (r[0] > 1 and r[0] < 8 and r[2] & 1)]
    P, n = [], []
    for r in R:
        q = np.column_stack([r[3], np.zeros(len(r[3])) if r[4] is None else r[4]])
        q = shapely.get_coordinates(shapely.simplify(shapely.linestrings(q), 12 if r[0] else 6), include_z=True)
        P.append(q)
        n.append(len(q))
    np.savez_compressed(
        STORE / f"{I}_{J}.npz",
        B=B,
        P=np.concatenate(P).astype("f4") if P else np.zeros((0, 3), "f4"),
        n=np.array(n, "i4"),
        R=np.array([[r[0], r[1], r[2]] for r in R], "f4").reshape(-1, 3),
    )


def write():
    """All frames for which something was put aside."""
    B, P, R, n = [], [], [], []
    for f in sorted(STORE.glob("*.npz")):
        z = np.load(f)
        B.append(z["B"]), P.append(z["P"]), R.append(z["R"]), n.append(z["n"])
    B, P, R, n = map(np.concatenate, (B, P, R, n))
    first = np.concatenate([[0], np.cumsum(n)])
    mid = P[first[:-1] + n // 2]
    # X, Z as js/land/frame.js counts frames: Z grows to the south
    where = lambda x, y: (np.floor(x / FRAME + 0.5).astype(int), np.floor(-y / FRAME + 0.5).astype(int))
    bx, bz = where(B[:, 0], B[:, 1])
    rx, rz = where(mid[:, 0], mid[:, 1])
    frames, size = sorted(set(zip(bx.tolist(), bz.tolist())) | set(zip(rx.tolist(), rz.tolist()))), 0
    for X, Z in frames:
        b = B[(bx == X) & (bz == Z)]
        r = np.nonzero((rx == X) & (rz == Z))[0]
        p = np.concatenate([P[first[i] : first[i + 1]] for i in r]) if len(r) else np.zeros((0, 3))
        place = lambda v, o: np.clip(np.round((v - o) / UNIT), -32767, 32767).astype("i2")
        E, N = X * FRAME, -Z * FRAME
        b = b[np.lexsort((b[:, 1] // 500, b[:, 0] // 500))]
        major = dict(n=n[r].astype("u2"), c=u1(R[r, 0]), f=u1(R[r, 2]), w=u1(R[r, 1], 10), x=place(p[:, 0], E), y=place(p[:, 1], N), h=u1(p[:, 2], 4))
        sky = dict(x=place(b[:, 0], E), y=place(b[:, 1], N), l=u2(b[:, 2], 50), w=u2(b[:, 3], 50), a=u2(b[:, 4] / np.pi, 65535), h=u2(b[:, 5], 20))
        sky |= dict(b=u1(b[:, 6], 4), k=u1(b[:, 7]), c=rgb565(b[:, 8:11]))
        parts = {"major": raw_table(major, unit=UNIT), "sky": raw_table(sky, unit=UNIT)}
        head, at = {}, 0
        for k, v in parts.items():
            head[k] = [at, len(v)]
            at += len(v)
        h = json.dumps(head, separators=(",", ":")).encode()
        size += write_png(OUT / "map" / "far" / f"{X}_{Z}.png", struct.pack("<I", len(h)) + h + b"".join(parts.values()))
    say(f"far view: {len(frames)} frames, {size / 1e6:.1f} MB, {len(B):,} buildings, {len(R):,} roads")
    return [f"{x}_{z}" for x, z in frames]
