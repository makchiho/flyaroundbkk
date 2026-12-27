"""the few movements a player needs before the first step, copied unchanged out of the big files: python3 tools/people/player.py"""
import json, os
import numpy as np
from store import File
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../js/th/humans/files/')
CLIPS = ['stand', 'stroll', 'walk', 'run', 'sprint']
for sex in 'mf':
    raw = open(HERE + f'moves-all-{sex}.bin', 'rb').read(); n = int.from_bytes(raw[4:8], 'little'); h = json.loads(raw[8:8 + n]); F = File()
    F.head = {k: v for k, v in h.items() if k not in ('at', 'clips')}; F.head['clips'] = {c: h['clips'][c] for c in CLIPS}
    for name, (at, size, kind) in h['at'].items():
        if name.split('.')[0] in CLIPS or '.' not in name: F.put(name, np.frombuffer(raw, '<' + kind, size, 8 + n + at))
    print(sex, len(raw), '->', F.save(HERE + f'moves-player-{sex}.bin'))
