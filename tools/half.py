#!/usr/bin/env python3
"""half.py [data folder] : the photographs of the ground at half their size for phones, into th/half (js/engine.js, photoFile).

A phone shows them at half size anyway: made here, it fetches a quarter and never has to open the whole picture."""
import glob, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data')
OUT = os.path.join(ROOT, 'th', 'half')


def one(f):
    i = Image.open(f).convert('RGB')
    to = os.path.join(OUT, os.path.basename(f))
    # sides in steps of 64: the pictures are packed in blocks of 4 x 4 down to their small copies
    size = [max(64, round(n / 2 / 64) * 64) for n in i.size]
    i.resize(size, Image.LANCZOS).save(to, quality=80, method=6)
    return os.path.getsize(f), os.path.getsize(to)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    F = sorted(glob.glob(os.path.join(DATA, 'o*_*.webp'))) + [os.path.join(DATA, g + '.webp') for g in ('g0', 'g1')]
    with ProcessPoolExecutor(2) as pool:
        L = list(pool.map(one, F))
    print(len(L), 'pictures,', sum(a for a, _ in L) // 1000, 'k ->', sum(b for _, b in L) // 1000, 'k')
