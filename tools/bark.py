"""Draws js/tree/bark.webp: sheets of bark one under the other, 512 px each, every one repeating on all four sides; 0.8 m of a trunk to a sheet.

Red, green: slope of the surface (x to the right, y up the trunk), 0.5 = level.   Blue: how light it is there, 0.5 = the colour of the kind.
usage: python3 tools/bark.py js/tree/bark.webp [preview.png]
"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

S = 512
rng = np.random.default_rng(7)
Y, X = np.mgrid[0:S, 0:S] / S


def fbm(fx, fy, octaves=5, gain=0.5):
    """noise that repeats: fx by fy hills to a sheet, then finer ones"""
    out, amp, tot = np.zeros((S, S)), 1.0, 0.0
    for o in range(octaves):
        kx, ky = fx * 2**o, fy * 2**o
        if max(kx, ky) > S // 2:
            break
        g = rng.random((ky, kx))
        x, y = X * kx, Y * ky
        i, j = x.astype(int), y.astype(int)
        u, v = x - i, y - j
        u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
        a = lambda p, q: g[(j + q) % ky, (i + p) % kx]
        out += amp * ((a(0, 0) * (1 - u) + a(1, 0) * u) * (1 - v) + (a(0, 1) * (1 - u) + a(1, 1) * u) * v)
        tot += amp
        amp *= gain
    return out / tot


def plates(n, tall, warp=0.03, seed=0, wf=(4, 3)):
    """cells drawn out along the trunk: distance to the nearest crack (0 in it), and a number for each plate"""
    r = np.random.default_rng(seed)
    P = r.random((n, 2))
    # a little order, so that no plate is tiny
    for _ in range(3):
        Q = np.concatenate([P + (i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)]) * (1, 1 / tall)
        d, i = cKDTree(Q).query(P * (1, 1 / tall), k=2)
        v = P * (1, 1 / tall) - Q[i[:, 1]]
        P = (P + v / (d[:, 1:] + 1e-6) * 0.012 * (1, tall)) % 1
    wx, wy = (fbm(*wf) - 0.5) * warp * 2, (fbm(*wf) - 0.5) * warp * 2 * tall
    q = np.stack([(X + wx) % 1, (Y + wy) % 1], -1).reshape(-1, 2)
    G = np.concatenate([P + (i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)])
    d, i = cKDTree(G * (1, 1 / tall)).query(q * (1, 1 / tall), k=2)
    edge = (d[:, 1] - d[:, 0]).reshape(S, S)
    return edge, r.random(n)[i[:, 0] % n].reshape(S, S)


step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
wrap = lambda h, s: gaussian_filter(h, s, mode='wrap')


def sheet(h, tone, depth):
    """h: height in millimetres, tone: lightness about 0.5"""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 / (800 / S)
    gy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) / 2 / (800 / S)
    n = np.sqrt(1 + (gx * depth) ** 2 + (gy * depth) ** 2)
    return np.stack([0.5 - 0.5 * gx * depth / n, 0.5 - 0.5 * gy * depth / n, np.clip(tone, 0.02, 1)], -1)


def furrowed(n=120, tall=4.6, deep=8, cut=0.017, seed=1, flake=2.6):
    """rain tree, tamarind, old mango: corky ridges with dark furrows, broken across here and there"""
    e, k = plates(n, tall, 0.05, seed, (9, 5))
    e2, k2 = plates(n * 5, 1.3, 0.03, seed + 50, (10, 10))
    # some furrows close again, others gape: the ridges run into one another like a net
    gape = step(0.36, 0.62, fbm(9, 4, 4))
    ridge = 1 - (1 - step(0.0, cut * (0.5 + gape), e + (fbm(30, 12, 4, 0.6) - 0.5) * 0.022)) * (0.35 + 0.65 * gape)
    small = step(0.0, 0.010, e2)
    f = fbm(24, 10, 5, 0.6)
    h = deep * ridge * (0.75 + 0.5 * k) + flake * small * ridge * (0.4 + k2) + 3.5 * (f - 0.5)
    tone = 0.21 + 0.27 * ridge * (0.85 + 0.3 * k) + 0.08 * small * ridge + 0.46 * (f - 0.5) + 0.16 * (fbm(3, 3) - 0.5)
    return sheet(wrap(h, 0.7), tone, 0.9)


def smooth_(lines=1.0, seed=3):
    """fig, flame tree, rubber: a grey skin over sinews, with fine upright cracks, warts, rows of pores and patches of lichen"""
    f, g = fbm(20, 24, 5, 0.55), fbm(3, 12, 4)
    sinew = fbm(5, 2, 3, 0.45)
    r = np.random.default_rng(seed)
    pore, wart = np.zeros((S, S)), np.zeros((S, S))
    for _ in range(520):
        x, y, w = r.integers(S), r.integers(S), r.integers(2, 7)
        for i in range(-w, w + 1):
            pore[y, (x + i) % S] = pore[(y + 1) % S, (x + i) % S] = 1
    for _ in range(150):
        wart[r.integers(S), r.integers(S)] = r.uniform(0.4, 1)
    pore, wart = wrap(pore, 0.8), wrap(wart, 3.2) * 62
    e, k = plates(130, 3.4, 0.06, seed, (8, 5))
    # the skin has torn here and there, not everywhere
    crack = (1 - step(0.0, 0.011, e)) * step(0.42, 0.60, fbm(6, 4, 4))
    ring = np.sin((Y * 9 + 2.2 * fbm(2, 5)) * 2 * np.pi) ** 8 * step(0.45, 0.7, fbm(4, 6))
    moss = step(0.56, 0.62, fbm(6, 6, 6, 0.62))
    h = 26 * sinew + 3.4 * f + 2.5 * g + 1.6 * pore + 4.5 * wart + 1.6 * ring * lines - 4.2 * crack + 1.2 * moss
    tone = 0.45 + 0.36 * (f - 0.5) + 0.26 * (g - 0.5) + 0.30 * (sinew - 0.5) - 0.12 * pore - 0.05 * ring * lines
    tone += 0.15 * moss * (0.6 + 0.8 * f) - 0.24 * crack + 0.07 * wart + 0.08 * (k - 0.5)
    return sheet(wrap(h, 0.6), tone, 1.25)


def flaky(n=430, seed=5):
    """yang na, angsana: pale, thin scales that come off and leave lighter spots"""
    e, k = plates(n, 1.9, 0.045, seed, (10, 8))
    f = fbm(20, 16, 5, 0.6)
    ed = 1 - (1 - step(0, 0.009, e)) * step(0.4, 0.6, fbm(8, 6, 4))
    lift = step(0.0, 0.05, e)
    off = step(0.62, 0.7, k)
    h = 3.2 * ed * (1 - off) * (0.6 + 0.6 * k) + 1.4 * lift + 2.6 * f
    tone = 0.44 + 0.08 * ed + 0.10 * off + 0.42 * (f - 0.5) + 0.12 * (k - 0.5) + 0.2 * (fbm(3, 4) - 0.5)
    return sheet(wrap(h, 0.7), tone, 1.0)


def stringy(seed=8):
    """teak, casuarina, mangrove: long fibres that split and peel"""
    e, k = plates(150, 9.0, 0.02, seed, (5, 2))
    f = fbm(70, 5, 3, 0.6)
    g = fbm(24, 4, 4)
    c = step(0, 0.016, e)
    h = 3.6 * c * (0.7 + 0.6 * k) + 3 * f + 2.5 * g
    tone = 0.28 + 0.20 * c + 0.36 * (f - 0.5) + 0.24 * (g - 0.5) + 0.12 * (k - 0.5)
    return sheet(wrap(h, 0.6), tone, 0.9)


def ringed(n=9, seed=11):
    """coconut and royal palm: scars of old leaves, half round, with fine cracks down the stem"""
    w = (fbm(2, 3) - 0.5) * 0.35 + 0.10 * np.sin(2 * np.pi * X)
    y = Y * n + w
    q = y - np.floor(y)
    scar = np.exp(-((q - 0.12) / 0.07) ** 2)
    crack = step(0.62, 0.74, fbm(48, 4, 3, 0.6))
    f = fbm(24, 24, 5, 0.6)
    h = 4.0 * q * (1 - step(0.92, 1.0, q)) - 3.5 * scar - 2.4 * crack + 2 * f
    tone = 0.50 - 0.20 * scar - 0.14 * crack + 0.30 * (f - 0.5) + 0.26 * (fbm(3, 5) - 0.5)
    return sheet(wrap(h, 0.8), tone, 0.8)


def stumps(n=5, seed=13):
    """sugar and oil palm: the feet of cut leaves in crossing spirals"""
    wx, wy = (fbm(6, 6) - 0.5) * 0.09, (fbm(7, 5) - 0.5) * 0.09
    a, b = (X + wx) * n + (Y + wy) * n, (X + wx) * n - (Y + wy) * n
    fa, fb = a - np.floor(a) - 0.5, b - np.floor(b) - 0.5
    k = np.random.default_rng(seed).random((n * 2, n * 2))[np.floor(a).astype(int) % (n), np.floor(b).astype(int) % n]
    d = np.maximum(np.abs(fa), np.abs(fb))
    f, g = fbm(40, 12, 4, 0.6), fbm(16, 16, 5, 0.6)
    up = (fa - fb) * 0.5
    base = step(0.52, 0.30, d + (fbm(18, 18, 4) - 0.5) * 0.22)
    h = 14 * base * (0.55 - up) + 3 * f + 2 * g
    tone = 0.18 + 0.30 * base * (0.7 + 0.5 * k) + 0.30 * (f - 0.5) + 0.2 * (g - 0.5) - 0.25 * step(0.2, 0.5, up) * base
    return sheet(wrap(h, 1.0), tone, 0.55)


def pine(seed=17):
    """long flat plates with ragged edges, each a pile of thin scales, between dark cracks that run up the trunk"""
    ragged = (fbm(30, 16, 4) - 0.5) * 0.05 + (fbm(90, 50, 2) - 0.5) * 0.02
    e, k = plates(64, 5.0, 0.07, seed, (7, 4))
    r = step(0.004, 0.022, e + ragged * 0.55)
    # scales: three sheets one over the other, each gone in other places, so that their edges are steps to one side and not grooves
    h, light = 0, 0
    for q, (n, tall) in enumerate(((210, 2.6), (330, 2.2), (520, 1.8))):
        e2, k2 = plates(n, tall, 0.06, seed + 1 + q, (12, 7))
        there = step(0.40, 0.46, k2 + ragged * 2.5)
        h = h + 1.5 * there
        light = light + (0.10 - 0.04 * q) * (k2 - 0.5) + 0.035 * there
    f, g = fbm(26, 9, 5, 0.6), fbm(110, 60, 3, 0.6)
    h = 9 * r * (0.85 + 0.3 * k) + h * r + 1.8 * f + 0.9 * g
    tone = 0.13 + 0.27 * r + light * r + 0.08 * (k - 0.5) * r + 0.26 * (f - 0.5) + 0.16 * (g - 0.5)
    return sheet(wrap(h, 0.7), tone, 0.6)


def main(out, preview=None):
    # in the order of BARK in js/tree/kinds.js
    L = [furrowed(), smooth_(), furrowed(240, 2.4, 6, 0.013, 21, 1.8), flaky(), stringy(), ringed(), stumps(), pine()]
    A = np.concatenate(L)
    Image.fromarray((np.clip(A, 0, 1) * 255 + 0.5).astype(np.uint8)).save(out, 'WEBP', quality=82, method=6)
    if preview:
        n = A[..., :2] * 2 - 1
        z = np.sqrt(np.clip(1 - (n**2).sum(-1), 0, 1))
        li = np.clip(n[..., 0] * -0.6 + n[..., 1] * 0.35 + z * 0.72, 0, 1) + 0.15
        c = np.clip(A[..., 2:3] * np.array([0.62, 0.52, 0.42]) * li[..., None] * 1.7, 0, 1) ** (1 / 1.8)
        c = np.concatenate([np.concatenate([c[i * S : i * S + S] for i in range(j, j + 4)], 1) for j in (0, 4)])
        Image.fromarray((c * 255).astype(np.uint8)).save(preview)


if __name__ == '__main__':
    main(*sys.argv[1:])
