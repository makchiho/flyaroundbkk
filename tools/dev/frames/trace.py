#!/usr/bin/env python3
# trace.py LIVE.json NEW.json [--calls] [--still] [--view NAME [--top 40]]: two runs of trace.cjs side by side, by pass, or with --view by the part
import json, re, sys
a = sys.argv[1:]
A, B = (json.load(open(f)) for f in a[:2])
k = 'calls' if '--calls' in a else 'tris'
unit = 1 if k == 'calls' else 1e6
skip = {'frames', 'idle', 'scale', 'near', 'still', 'worst'}
if '--still' in a:  # as a still picture draws it
    A, B = ({v: q['still'] for v, q in R.items() if 'still' in q} for R in (A, B))
LAYERS = [  # the first that fits; parts without a name go by the file that put them into the scene
    ('people', r'^(people|crowd|folk|mod/crowd|traffic/(people|walk)|passengers|riders?|heads?|close \d|near \d)'),
    ('vehicles', r'^(traffic|cars?|vehicle|boats?|play/garage|mod/air|taxi|bikes?|train|rail/(train|cars))'),
    ('transit', r'^(rail|th/transit|station|transit)'),
    ('animals', r'^(animals|th/animals|birds?|mod/(birds|animals))'),
    ('trees', r'^(tree|trees|plants|woods|forest|grass|leaves|palm|land/forest)'),
    ('cables', r'(cable|wires)'),
    ('roadside', r'^(roadside|th/roadside|folk things)'),
    ('land', r'^(land|sea|stones|boulders|horizon|hills)'),
    ('far city', r'^(far )'),
    ('sky, water', r'^(sky|water|river|clouds|stars|mod/(sky|clouds|rain))'),
    ('fittings', r'^(prop |hero/furniture|mod/(signs|rooftops|citystreets))'),  # and all the small parts of the models, see layer()
    ('sites', r'^(lm|hero|yaowarat|pho|arun|palace|temples?|landmark|shrewsbury|stadium|lumphini|aphiwat)'),
    ('houses, streets', r'^(cell|engine|streets?|deck|props)'),
]
layer = lambda n: next((l for l, r in LAYERS if re.search(r, str(n))), 'fittings')
num = lambda v: f'{v:7.0f}' if unit == 1 else f'{v:7.2f}'
if '--layers' in a:  # every pass but the full-screen ones, by layer; shadows and mirror as rows of their own
    views = [v for v in A if v in B]
    rows, unknown = {}, {}
    for i, R in enumerate((A, B)):
        for v in views:
            for p, q in R[v].items():
                if p in skip or p == 'screen':
                    continue
                for name, calls, tris, _ in q['top']:
                    l = layer(name) if p == 'main' else p
                    rows.setdefault(l, {}).setdefault(v, [0, 0])[i] += (calls if k == 'calls' else tris) / unit
                    if l == 'fittings' and not re.search(LAYERS[8][1], name):
                        unknown[name] = unknown.get(name, 0) + tris
    print(f'{"":17}' + ''.join(f'{v[:14]:>17}' for v in views))
    for l in [*[q[0] for q in LAYERS], 'other', *sorted(set(rows) - {q[0] for q in LAYERS} - {'other'})]:
        if l in rows:
            print(f'{l:17}' + ''.join('{} >{} '.format(*map(num, rows[l].get(v, [0, 0]))) for v in views))
    print('small parts of models:', sorted(unknown.items(), key=lambda e: -e[1])[:25])
elif '--view' in a:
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
        print(f'{v:15}' + ''.join(f'{num(x)} >{num(y)} ' for x, y in zip(*s)) + f'  {s[1][-1] / max(s[0][-1], 1e-9):.2f}' + ''.join(f'  worst {num(R[v]["worst"][k == "calls"] / unit)}' for R in (A, B) if 'worst' in R[v]))
