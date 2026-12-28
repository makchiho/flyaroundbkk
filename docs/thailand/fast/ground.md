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

## Does one see the ground change its fineness?

`tools/dev/ground/step.js`, eye and clock still, 1200x675, 150 m up over Samila and Doi Suthep (six places each) and from a car there (four each): dots in a
million that differ by more than 24 of 255 between the coarse meshes and all full ones, against the same coarse picture taken again a little later (leaves and
waves still move a little). Samila air 19 to 74 against 26 to 136, Samila car 602 to 2527 against 906 to 3149, Doi Suthep air 264 to 601 against 519 to 781, car 843 to
7642 against 1115 to 9354. In 19 of the 20 the same picture again differs more: what the meshes change is hidden in that, not proved to be nothing. No film was made.

## Memory while a phone arrives: it is not the satellite pictures

`tools/dev/ground/peak.cjs 3 phi-phi URL URL`, unpacked page, highest moment of the page's process, MB: as it is 1067, 1034, 1192; with no satellite picture opened at
all (a version for this test only) 1220, 1158, 1208. So the 40 (Phi Phi) and 35 (Thi Lo Su) pictures unpacked in an arrival cost time, not the peak. Tried
on the recorded questions: keeping more or smaller pieces in the same memory saves 5 to 10 of the 40. Not built.
At the peak (`account.cjs`, 65 s, 986 MB): arrays 376, scripts' heaps 263 with 89 in use, malloc 126, webgl 55. The land's worker holds 100 to 135 of the arrays.

Garbage while driving in Bangkok (`tools/dev/drive/ms.cjs ground --go drive --garbage`): js/land/boulders.js 31 KB in every picture before, below the 25 largest and
out of the list after: it looks round again only when the eye has moved six metres or something is missing. Ko Nang Yuan: 246 boulders before and after, same places.
