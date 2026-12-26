#!/usr/bin/env python3
"""Writes js/sky/stars-data.js: the stars one can see with the naked eye, brightest first, from the Yale Bright Star Catalogue,
5th edition (Hoffleit and Warren, public). usage: python3 -I tools/stars.py bsc5.dat.gz js/sky/stars-data.js
The file: http://tdc-www.harvard.edu/catalogs/bsc5.dat.gz
Six bytes a star: right ascension (65536 = 24 h), declination (-32768..32767 = -90..90 degrees), brightness ((magnitude + 2) x 30),
colour ((B-V + 0.4) x 100)."""
import base64, gzip, struct, sys
stars = []
for line in gzip.open(sys.argv[1], 'rt', encoding='latin-1'):
    try:
        ra = int(line[75:77]) + int(line[77:79]) / 60 + float(line[79:83]) / 3600
        dec = int(line[84:86]) + int(line[86:88]) / 60 + int(line[88:90]) / 3600
        mag = float(line[102:107])
    except ValueError:
        continue  # a nova or a cluster that was given a number once
    if line[83] == '-':
        dec = -dec
    bv = float(line[109:114].strip() or 0.3)
    if mag <= 5.9:
        stars.append((mag, ra, dec, bv))
stars.sort()
out = b''.join(
    struct.pack('<HhBB', round(ra / 24 * 65536) & 65535, max(-32768, min(32767, round(dec / 90 * 32767))), max(0, min(255, round((m + 2) * 30))),
                max(0, min(255, round((bv + .4) * 100)))) for m, ra, dec, bv in stars)
with open(sys.argv[2], 'w') as f:
    f.write('// The stars one can see with the naked eye, made by tools/stars.py from the Yale Bright Star Catalogue (public).\n'
            f"export const COUNT = {len(stars)};\n/* prettier-ignore */\nexport const STARS = '{base64.b64encode(out).decode()}';\n")
print(len(stars), 'stars', len(out), 'bytes', stars[:3])
