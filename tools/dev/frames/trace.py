#!/usr/bin/env python3
# trace.py LIVE.json NEW.json [--calls] [--view NAME [--top 40]]: two runs of trace.cjs side by side, by pass, or with --view by the part
import json, sys
a = sys.argv[1:]
A, B = (json.load(open(f)) for f in a[:2])
k = 'calls' if '--calls' in a else 'tris'
unit = 1 if k == 'calls' else 1e6
skip = {'frames', 'idle', 'scale', 'near'}
num = lambda v: f'{v:7.0f}' if unit == 1 else f'{v:7.2f}'
if '--view' in a:
    v = a[a.index('--view') + 1]
    top = int(a[a.index('--top') + 1]) if '--top' in a else 40
    rows = {}
    for i, R in enumerate((A, B)):
        for p, q in R[v].items():
            if p in skip:
                continue
            for name, calls, tris, _ in q['top']:
                rows.setdefault((p, name), [0, 0, 0, 0])[i * 2 : i * 2 + 2] = [tris, calls]
    print(f'{"pass":12}{"part":44}{"live":>8}{"calls":>7}{"new":>8}{"calls":>7}  (thousand triangles)')
    for (p, name), r in sorted(rows.items(), key=lambda e: -abs(e[1][2] - e[1][0]))[:top]:
        print(f'{p:12}{str(name)[:43]:44}{r[0] / 1e3:8.0f}{r[1]:7.1f}{r[2] / 1e3:8.0f}{r[3]:7.1f}')
else:
    passes = sorted({p for R in (A, B) for q in R.values() for p in q} - skip)
    print(f'{"view":15}' + ''.join(f'{p[:14]:>17}' for p in [*passes, 'all']) + '   ratio')
    for v in A:
        if v not in B:
            continue
        s = [[R[v].get(p, {}).get(k, 0) / unit for p in passes] for R in (A, B)]
        s = [[*q, sum(q)] for q in s]
        print(f'{v:15}' + ''.join(f'{num(x)} >{num(y)} ' for x, y in zip(*s)) + f'  {s[1][-1] / max(s[0][-1], 1e-9):.2f}')
