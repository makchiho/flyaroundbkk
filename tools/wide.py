#!/usr/bin/env python3
"""wide.py [--check] [land folder] : the wide squares of the land (th/land/mg, 80 km each) as the game needs them, js/land/files.js `wide()`:

  th/land/ms/a_b.png   for computers: heights and cover as they are, without the two tables of water, which nobody reads
  th/half/mg/a_b.png   for phones: the same heights, and the cover with a dot for every 78 m instead of 39

th/land/mg stays as it is; index.json gets `"slim": true`, without which the game goes on reading mg/ (so run this again after
the pipeline has written the index). What is there already and younger than its source is left alone; what has no source any more is taken away. --check writes
nothing: it reads every pair and says whether the heights are the same number for number, the cover of the first too, and each dot of the second one of
the four it stands for."""
import json, os, sys, zlib
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'pipeline' / 'country'))
from land_files import read, upward, write  # noqa: E402

A = [a for a in sys.argv[1:] if not a.startswith('--')]
LAND = Path(A[0]) if A else ROOT / 'th' / 'land'
CHECK = '--check' in sys.argv
OUT = {'slim': LAND / 'ms', 'half': LAND.parent / 'half' / 'mg'}


def kinds(k):
    """The cover as kinds again: 0 stands for the kind of the dot south of it."""
    n = int(round(len(k) ** 0.5))
    k = k.reshape(n, n)
    row = np.where(k > 0, np.arange(n)[:, None], 0)
    return np.take_along_axis(k, np.maximum.accumulate(row, 0), 0) - 1


def half(k):
    """Of four dots the kind that most of them have. Two and two, or all different: each corner in turn, so that no kind grows at the cost of another."""
    n = len(k) // 2
    q = np.stack([k[::2, ::2], k[::2, 1::2], k[1::2, ::2], k[1::2, 1::2]])
    votes = (q[:, None] == q[None]).sum(1)
    y, x = np.mgrid[:n, :n]
    first = (x + 2 * y + (x >> 1) + (y >> 1)) & 3
    order = (np.arange(4)[:, None, None] - first) & 3
    return np.take_along_axis(q, np.argmax(votes * 4 + (3 - order), 0)[None], 0)[0]


def meta(path):
    """The head's own words (`c`) of a file."""
    b, p, parts = path.read_bytes(), 8, []
    while p < len(b):
        n = int.from_bytes(b[p : p + 4], 'big')
        if b[p + 4 : p + 8] == b'IDAT':
            parts.append(b[p + 8 : p + 8 + n])
        p += 12 + n
    d = zlib.decompressobj()
    raw = d.decompress(b''.join(parts), 1 << 16)[1:4097]
    return json.loads(raw[4 : 4 + int.from_bytes(raw[:4], 'little')])['c']


def one(f):
    f = Path(f)
    size = [f.stat().st_size]
    to = {k: d / f.name for k, d in OUT.items()}
    if not CHECK and all(t.exists() and t.stat().st_mtime >= f.stat().st_mtime for t in to.values()):
        return f.name, size + [t.stat().st_size for t in to.values()], None
    T = read(f)
    k = kinds(T['k'])
    if CHECK:
        try:
            S, H = read(to['slim']), read(to['half'])
        except OSError as e:
            return f.name, size + [0, 0], f'missing: {e.filename}'
        h = kinds(H['k'])
        big = h.repeat(2, 0).repeat(2, 1)
        near = (big == k).reshape(len(h), 2, len(h), 2).any((1, 3))
        bad = [w for w, ok in [('heights ms', np.array_equal(S['h'], T['h'])), ('cover ms', np.array_equal(kinds(S['k']), k)),
                               ('heights half', np.array_equal(H['h'], T['h'])), ('cover half', near.all()), ('cover half is another', np.array_equal(h, half(k))),
                               ('more in it than wanted', set(S) == set(H) == {'h', 'k'}), ('head', meta(f) == meta(to['slim']) == meta(to['half']))] if not ok]  # fmt: skip
        return f.name, size + [t.stat().st_size for t in to.values()], ', '.join(bad) or None
    c = meta(f)
    write(to['slim'], {'h': T['h'], 'k': T['k']}, c)
    write(to['half'], {'h': T['h'], 'k': upward(half(k).astype('i4')).ravel()}, c)
    return f.name, size + [t.stat().st_size for t in to.values()], None


if __name__ == '__main__':
    F = sorted((LAND / 'mg').glob('*.png'))
    if not F:
        sys.exit(f'nothing in {LAND / "mg"}')
    with ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as pool:
        L = list(pool.map(one, F, chunksize=4))
    names = {n for n, _, _ in L}
    for d in OUT.values():
        for f in d.glob('*.png'):
            if f.name not in names:
                L.append((f.name, [0, 0, 0], f'{d.name}/ has it, mg/ has not')) if CHECK else f.unlink()
    # the game takes them only when the index of the land says that they are there: written last, and in one go
    index = LAND / 'index.json'
    if index.exists():
        i = json.loads(index.read_text())
        if CHECK and not i.get('slim'):
            L.append((index.name, [0, 0, 0], 'does not say `slim`'))
        elif not CHECK and not i.get('slim'):
            i['slim'] = True
            part = index.with_name('.index.json.part')
            part.write_text(json.dumps(i, separators=(',', ':'), ensure_ascii=False))
            part.replace(index)
    a, b, c = (sum(s[i] for _, s, _ in L) // 1000 for i in range(3))
    print(len(F), 'squares:', a, 'k as they are,', b, 'k for computers,', c, 'k for phones')
    bad = [(n, w) for n, _, w in L if w]
    for n, w in bad:
        print('  ', n, w)
    sys.exit(1 if bad else 0)
