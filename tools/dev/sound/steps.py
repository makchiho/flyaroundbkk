#!/usr/bin/env python3
"""How loud a tape is from second to second, and how much of it lies above 2 kHz: steps.py TAPE.wav ...   (what a door does; no step over 6 dB)"""
import sys, wave
import numpy as np
for f in sys.argv[1:]:
    w = wave.open(f)
    r = w.getframerate()
    x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32768
    rows = []
    for i in range(0, len(x) - r + 1, r):
        s = (np.abs(np.fft.rfft(x[i : i + r] * np.hanning(r)[:, None], axis=0)) ** 2).sum(1)
        q = np.fft.rfftfreq(r, 1 / r)
        db = lambda k: 10 * np.log10(s[k].sum() / r / r * 4 + 1e-12)
        rows.append((db(q > 200), db(q > 2000)))
    a = np.array(rows)
    print(f.split('/')[-1])
    print('  all ', ' '.join('%.0f' % v for v in a[:, 0]))
    print('  high', ' '.join('%.0f' % v for v in a[:, 1]))
    # three seconds against the three before: a horn is not a door
    d = [np.median(a[i : i + 3, 0]) - np.median(a[i - 3 : i, 0]) for i in range(3, len(a) - 2)]
    k = int(np.argmax(np.abs(d)))
    print('  greatest step %+.1f dB at %d s' % (d[k], k + 3))
