# python3 -I tools/dev/ayutthaya/outlines.py PLAN.json [radius] [kinds, e.g. building,infrastructure] : the outlines of a plan as numbers
import json, sys
d = json.load(open(sys.argv[1]))
R = float(sys.argv[2]) if len(sys.argv) > 2 else 1e9
kinds = sys.argv[3].split(',') if len(sys.argv) > 3 else None
line = lambda r: ' '.join('%g,%g' % (round(p[0], 1), round(p[1], 1)) for p in r[:40])
for t in d['things']:
    if (kinds and t['kind'] not in kinds) or t['at'][0] ** 2 + t['at'][1] ** 2 > R * R: continue
    s = t['shape']
    print(t['kind'], t.get('class'), t.get('name') or '', t['at'], ' | '.join(map(line, s)) if isinstance(s[0][0], list) else line(s), t.get('height') or '')
print(d['relief'])
