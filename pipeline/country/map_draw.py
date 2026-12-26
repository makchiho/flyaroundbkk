#!/usr/bin/env python3
"""Draws finished map tiles as a plan, to look at: python pipeline/country/map_draw.py out.png lon,lat,width_in_metres[,h] ...
With h the buildings are coloured by height, otherwise by their roofs. Several places are put side by side."""

import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from map_base import LAND, metres, square
from map_tiles import places, tiles_of

ROAD = {0: (230, 120, 60), 1: (240, 160, 60), 2: (250, 205, 90), 3: (250, 240, 140), 4: (255, 255, 255), 5: (225, 225, 225), 6: (190, 190, 190), 8: (40, 40, 40)}
KIND = np.array([(230, 150, 60), (150, 170, 150), (120, 140, 190), (190, 90, 190), (60, 160, 230), (110, 110, 110), (180, 60, 60), (255, 215, 0), (90, 200, 200)])


def draw(E, N, wide, by="", size=900):
    k = size / wide
    im = np.full((size, size, 3), (205, 214, 190), "u1")
    px = lambda p: np.round((np.asarray(p) - [E - wide / 2, N + wide / 2]) * [k, -k] * 16).astype("i4").reshape(-1, 1, 2)
    found = {}
    for A in range(square(E - wide / 2, 0, LAND)[0], square(E + wide / 2, 0, LAND)[0] + 1):
        for B in range(square(0, N - wide / 2, LAND)[1], square(0, N + wide / 2, LAND)[1] + 1):
            found |= {q: places(t, *q) for q, t in tiles_of(A, B).items()}
    near = lambda p: (np.abs(p - [E, N]) < wide / 2 + 60).all(1).any()
    lines = [r for _, _, L, _ in found.values() for r in L if near(r[3])]
    for c, w, f, p, h, name in sorted(lines, key=lambda r: ((r[2] & 16) > 0, -r[0])):
        ink = (170, 135, 100) if f & 8 else ROAD.get(c, (120, 60, 160))
        if f & 32:
            ink = (120, 120, 220)
        if f & 16:
            cv2.polylines(im, [px(p)], False, (200, 40, 40), max(3, round(w * k) + 3), cv2.LINE_AA, 4)
        cv2.polylines(im, [px(p)], False, ink, max(1, round(w * k)), cv2.LINE_AA, 4)
    for B, P, _, T in found.values():
        m = np.nonzero((np.abs(B["x"] - E) < wide / 2) & (np.abs(B["y"] - N) < wide / 2))[0]
        for i in m:
            c, s, l, w = np.cos(B["a"][i]), np.sin(B["a"][i]), B["l"][i] / 2, B["w"][i] / 2
            q = [(B["x"][i] + u * l * c - v * w * s, B["y"][i] + u * l * s + v * w * c) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            ink = shade(B["h"][i]) if by == "h" else KIND[B["kind"][i] & 15].tolist() if by == "k" else B["rgb"][i].tolist()
            cv2.fillPoly(im, [px(q)], ink, cv2.LINE_AA, 4)
            if k > 1:
                cv2.polylines(im, [px(q)], True, (70, 70, 70), 1, cv2.LINE_AA, 4)
        for R, h, kind, rgb in P:
            if near(R[0]):
                cv2.fillPoly(im, [px(r) for r in R], shade(h) if by == "h" else KIND[kind & 15].tolist() if by == "k" else rgb, cv2.LINE_AA, 4)
        for x, y, h in T[(np.abs(T[:, :2] - [E, N]) < wide / 2).all(1)]:
            cv2.circle(im, tuple(int(v) for v in px([x, y])[0, 0]), int(max(1, h * 0.22 * k) * 16), (70, 120, 60), 1 if k < 2 else 2, cv2.LINE_AA, 4)
    return im


def shade(h):
    return tuple(int(np.interp(h, (3, 5, 8, 12, 20, 40, 80), v)) for v in ((250, 240, 200, 230, 220, 150, 60), (250, 220, 200, 160, 80, 30, 0), (250, 160, 90, 60, 60, 110, 120)))


if __name__ == "__main__":
    out = []
    for q in sys.argv[2:]:
        lon, lat, wide, *by = q.split(",")
        out.append(draw(*metres(np.array([[float(lon), float(lat)]]))[0], float(wide), by[0] if by else ""))
    if len(out) % 2 and len(out) > 1:
        out.append(np.full_like(out[0], 255))
    rows = [np.hstack(out[i : i + 2]) for i in range(0, len(out), 2)]
    cv2.imwrite(sys.argv[1], np.vstack(rows)[..., ::-1])
