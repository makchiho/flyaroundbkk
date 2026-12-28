# Speed of the land: numbers

Every line: what, tool, before, after. This machine has no graphics card: times compare, they are not those of a phone.

| What | Tool | Before | After |
| --- | --- | --- | --- |
| Phone, Ko Lipe, page's heap at its peak | tools/dev/memory | 133 to 153 MB | 93 to 102 MB |
| Phone, Nakhon Pathom, arrays of the railways' worker at the end | who.cjs | 105 to 147 MB | 9 MB |
| Phone, Nakhon Pathom, whole browser at its peak | arriving | 1529, 1380, 1410 MB | 1465, 1427, 1334 MB (no gain to be claimed) |
| Phone, start in Bangkok, all there for the first picture | tools/dev/frames/load.cjs --phone --bare --mbit 100 | 4.14, 4.29, 4.69, 4.77 s | 4.36, 4.48, 4.53, 4.74 s (the same) |
| edges.mjs, now in two | itself | 83 s | 77 s and 6 s |

What a phone fetches after a jump (tools/dev/ground/fetched.cjs): Chiang Mai 20.9 MB, Nakhon Pathom 13.0, Isan 9.1, Doi Inthanon 6.8, Patong 3.5,
Doi Suthep 0.5. The wide squares th/land/mg are 3.1 to 4.5 MB of it: next.

## Triangles of bare land and sea on a phone, 28 December

`WAIT=40 node tools/dev/ground/tris.cjs URL phone LON,LAT ...`, both on `th/next` of that morning; thousands (before: 30 or 25 s wait).

| Place | Before | After | of it sea |
| --- | --- | --- | --- |
| Chiang Mai, street 98.9885,18.7882 | 156 | 75 | 6 |
| Samila 100.5955,7.2140 | 261 | 87 | 54 |
| Patong 98.29663,7.90121 | 292 | 152 | 36 |
| Phuket Town 98.3880,7.8846 | 244 | 126 | 19 |
| Doi Suthep 98.9216,18.8050 | 250 | 96 | 3 |
| Sum | 1203 | 536 | 118 |

Not touched: the hills' own shadows, up to 39 + 72 + 83 at Doi Suthep. What is lost stays under nine tenths of a dot, at shores a tenth of that.

Main thread while walking in Nan (`bench.cjs URL phone --secs 20 --only nan,walk --names`, two runs each, in turns): the land's `draw` 0.92 and 0.85 ms
before, 1.00 and 0.91 after; the whole frame's median 8.3 and 7.4 before, 8.5 and 7.4 after: no gain there, within the noise. Draw calls 145 -> 152.

Undergrowth near the eye on a phone (`plants 0` and `plants 1`), the same number of plants to a square metre, but in squares of a quarter of the size, so that
fewer stand beside the picture: Phu Kradueng 101.7996,16.8705 109k -> 59k, Patong 98.29663,7.90121 54k -> 43k.
