"""The files of the land and how they are packed. js/land/files.js reads them; th/FORMAT.md describes them."""

import json
import os
import sys
import zlib
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from common import table  # noqa: E402

BASE, UNIT = -100.0, 0.05  # metres = BASE + UNIT * number


def pack16(a):
    """Heights as differences from what the three neighbours before each point suggest, small numbers of either sign made positive."""
    a = a.astype("i4")
    p = np.zeros_like(a)
    p[0, 1:] = a[0, :-1]
    p[1:, 0] = a[:-1, 0]
    p[1:, 1:] = a[1:, :-1] + a[:-1, 1:] - a[:-1, :-1]
    d = ((a - p + 32768) & 65535) - 32768
    return (((d << 1) ^ (d >> 31)) & 65535).astype("u2")


def unpack16(v, cols):
    d = v.reshape(-1, cols).astype("i8")
    d = np.where(d & 1, -((d + 1) >> 1), d >> 1)
    return (np.cumsum(np.cumsum(d, 0), 1) & 65535).astype("i4")


def pack8(a):
    a = a.astype("i4")
    p = np.zeros_like(a)
    p[0, 1:] = a[0, :-1]
    p[1:, 0] = a[:-1, 0]
    p[1:, 1:] = a[1:, :-1] + a[:-1, 1:] - a[:-1, :-1]
    d = ((a - p + 128) & 255) - 128
    return (((d << 1) ^ (d >> 31)) & 255).astype("u1")


def unpack8(v, cols):
    d = v.reshape(-1, cols).astype("i8")
    d = np.where(d & 1, -((d + 1) >> 1), d >> 1)
    return (np.cumsum(np.cumsum(d, 0), 1) & 255).astype("u1")


def upward(k):
    """Kinds: 0 where a point is of the same kind as the one south of it, else its kind + 1."""
    out = k + 1
    out[1:][k[1:] == k[:-1]] = 0
    return out.astype("u1")


ROUGH = 8  # what the finer heights add is told in steps of 0.4 m


def between(a):
    """A grid with a point between every two, along the first axis: from the two on either side, bent like the ground beyond them."""
    n = len(a)
    b = np.concatenate([a[:1], a, a[-1:]])
    out = np.empty((2 * n - 1, *a.shape[1:]), "i4")
    out[::2] = a
    out[1::2] = (9 * (b[1:n] + b[2 : n + 1]) - b[: n - 1] - b[3 : n + 2] + 8) >> 4
    return out


def finer(q):
    """1025 x 1025 from 513 x 513, as js/land/files.js does it."""
    return between(between(q).T).T


def straight(q):
    """Along the edges every other point lies halfway between its neighbours: coarse and fine tiles meet without a gap."""
    for e in (q[0], q[-1], q[:, 0], q[:, -1]):
        e[1:-1:2] = (e[0:-2:2] + e[2::2]) >> 1
    return q


def metres(h):
    return np.clip(np.round((h - BASE) / UNIT), 0, 65535).astype("i4")


def write(path, arrays, meta):
    """Under another name first, so that nobody reads half a file."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_name(f".{path.name}.{os.getpid()}")
    n = table(arrays, part, c=meta)
    part.rename(path)
    return n


def read(path):
    """The arrays of a file, still packed."""
    b, p, parts = Path(path).read_bytes(), 8, []
    while p < len(b):
        n = int.from_bytes(b[p : p + 4], "big")
        if b[p + 4 : p + 8] == b"IDAT":
            parts.append(b[p + 8 : p + 8 + n])
        p += 12 + n
    raw = np.frombuffer(zlib.decompress(b"".join(parts)), "u1").reshape(-1, 4097)[:, 1:].ravel()
    n = int.from_bytes(raw[:4].tobytes(), "little")
    head, out = json.loads(raw[4 : 4 + n].tobytes()), {}
    for k, (t, at, size) in head["n"].items():
        at += 4 + n
        out[k] = raw[at : at + size].copy() if t == "B" else np.frombuffer(raw[at : at + 2 * size].reshape(2, -1).T.tobytes(), "u2" if t == "H" else "i2")
    return out
