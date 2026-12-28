# chiangrai: eleven places on a phone

## Where it stands with everybody's work in it (28 Dec)
Same tool, 10:00, one run each. Phone: limits 0.7 M and 200 calls. Computer (`WIDE=1`, 1600 x 900): limits 3 M and 500 calls. In front the middle frame, behind it the dearest of 30.

| place | phone, M triangles | calls | own | MB | computer, M triangles | calls | own | MB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ming-mueang | 0.82 / 1.07 | 160 / 233 | 127k | 607 | 3.25 / 3.81 | 325 / 425 | 384k | 980 |
| mae-salong-market | 0.69 / 0.91 | 132 / 177 | 83k | 722 | 1.82 / 2.04 | 180 / 300 | 188k | 1026 |
| inthanon-summit | 0.69 / 0.89 | 99 / 132 | 85k | 704 | 2.32 / 2.76 | 163 / 195 | 277k | 992 |
| inthanon | 0.64 / 0.64 | 109 / 111 | 83k | 607 | 2.53 / 3.78 | 201 / 272 | 283k | 924 |
| blue-temple | 0.61 / 0.88 | 128 / 195 | 123k | 667 | 2.06 / 2.64 | 215 / 335 | 210k | 923 |
| mae-hong-son | 0.60 / 0.87 | 137 / 197 | 150k | 662 | 2.01 / 3.89 | 220 / 429 | 318k | 927 |
| phumin | 0.59 / 0.62 | 130 / 149 | 88k | 673 | 2.27 / 2.48 | 296 / 336 | 252k | 970 |
| golden-triangle | 0.58 / 0.70 | 126 / 152 | 93k | 600 | 1.70 / 1.89 | 186 / 216 | 149k | 954 |
| phu-chi-fa | 0.57 / 0.66 | 59 / 72 | 29k | 646 | 1.62 / 1.78 | 71 / 86 | 39k | 783 |
| mae-salong | 0.50 / 0.67 | 106 / 123 | 74k | 790 | 1.71 / 2.12 | 141 / 223 | 130k | 1020 |
| white-temple | 0.48 / 0.66 | 119 / 164 | 121k | 701 | 1.78 / 2.36 | 231 / 343 | 360k | 1093 |

- Middle frame: ten of eleven are within the limits on both. **Ming Mueang is over: 0.82 and 0.87 M on a phone, 3.25 and 3.07 M on a computer (two runs).** It stands in the middle of a town;
  of 3.07 M my temple is 198k and its shadows 213k, on the phone 125k of 0.87 M. The land, houses, trees and cables are the rest.
- The dearest frame is over 0.7 M in five places on a phone (Ming Mueang also over 200 calls), and over 3 M in three on a computer: those are the frames that draw the shadows again.
- MB after a clean-up: Mae Salong (790), its market (722), the summit (704) and the White Temple (701) were over 700 in this run; it scatters by some 60. The highest moment on a phone was 1023 to 1323 MB, over the 1000 everywhere.
- Until everything stands: 92 to 113 s on a phone's page, 279 to 406 s on a computer's, on four cores without a graphics card. That says nothing about 8 s and 5 s on a real one: not measured.
- The page's own work in milliseconds was not measured for the places either.
- Pictures on a computer, old on the left: `chiangrai-computer.jpg` (Phumin, Blue Temple, Inthanon). Buildings, statues and beds the same. The bush on the right at Phumin is in blossom in one
  and not in the other: that changes from one loading of the page to the next, in the old version too (tried five times, three versions), so it is no loss of this work; for whoever has the trees.

## The first table, before the others' changes came in
Emulated iPhone 14, packed page, `th/half` there, 10:00, standing where one arrives, 30 frames after everything has come:
`WHAT=15 node tools/dev/memory/phone-places.cjs URL OUT ID`. Limits: 0.7 M triangles, 200 calls, 700 MB on foot.
"Own" is the place alone in the main picture, without shadows. One run each. No graphics card here: seconds are this machine's, not a phone's.
MB: the page's process after a clean-up. Before one it is 820 to 1350, and 1030 to 1570 at the highest moment.

| place | triangles, middle frame, before -> after | dearest frame | calls | own, before -> after | MB after | s until it stands |
| --- | --- | --- | --- | --- | --- | --- |
| ming-mueang | 0.89 M -> not changed | 1.21 M | 164 | 129k | 750 | 113 |
| phumin | 0.78 -> 0.76 M | 0.83 M | 133 | 133k -> 103k | 716 | 101 |
| blue-temple | 0.75 -> 0.71 M | 0.92 M | 130 | 152k -> 110k | 750 | 103 |
| inthanon | 0.76 -> 0.64 M | 0.91 M | 105 | 139k -> 95k | 692 | 110 |
| inthanon, facing away from the flowers | 0.73 -> 0.54 M | 0.75 M | 71 | 116k -> not among the first three | | |
| mae-salong-market | 0.71 -> 0.67 M | 0.78 M | 125 | 71k -> 77k | 719 | 99 |
| inthanon-summit | 0.66 -> 0.70 M | 0.82 M | 91 | 84k -> 84k | 635 | 109 |
| mae-hong-son | 0.66 -> 0.63 M | 0.95 M | 137 | 160k -> 130k | 672 | 102 |
| golden-triangle | 0.60 -> 0.59 M | 0.71 M | 112 | 135k -> 134k | 753 | 96 |
| white-temple | 0.51 -> 0.51 M | 0.79 M | 120 | 117k -> 111k | 700 | 103 |
| phu-chi-fa | 0.49 -> 0.59 M | 0.69 M | 61 | 38k -> not among the first two | 619 | 107 |
| mae-salong | 0.49 -> 0.49 M | 0.68 M | 98 | 42k -> not among the first two | 685 | 101 |

Whole frames scatter by 0.05 to 0.1 M, MB by some 60: traffic, passers-by, and above all shadows, which are drawn again at times (49k to 205k a frame at
Ming Mueang, whatever the version, six runs). So believe the column "own", and of the others only large steps. The rise at Phu Chi Fa and the summit is not in "own".

**Still over the limit in the middle frame: Ming Mueang, Phumin, Blue Temple (just).** The dearest frame is over it nearly everywhere. The land takes 176k to 301k
of every one of these pictures, more than any place; at Ming Mueang my own part is 129k of 890k. Without the land and the houses getting cheaper these three will not come under it.

## What was done
- Phumin: each of the four images behind the four doors is a part of its own (8.4k), and comes at 27.5 m. One sees one of them at a time.
- Blue Temple: the four small spires (17.6k) and the four images (20.8k) of the chedi behind the hall come at 70 m and 45 m, not at 300.
- Copies behind one's back: built here too, but `kit` had the same at the same time, closer to the picture and with a test in every place (see kit.md). Theirs stands, mine is gone.
  The figures of Inthanon above and the third pair are from mine; theirs should save rather more.
- Pairs, old on the left: `chiangrai-phumin-night.jpg`, `chiangrai-blue-temple.jpg`, `chiangrai-inthanon.jpg`. Other people and cars, a tree that had already come in finer; nothing else found.
  Not looked at: a fast turn of the head on a real phone.

- Phumin's murals were painted in two strips in one go each (`kit` measured 40 to 57 ms). Now in ten pieces, one a picture. On a bare page here: 13 to 22 ms before, 6 to 8 the longest piece now,
  three runs, and every dot of the canvas the same. The four images and the murals were compared from the floor of the hall as well.
- Inthanon with the kit's sorting instead of mine: own 83k (139k at first), whole frame 0.70 M in that run.

## What did not help
- Leaving out triangles that can never be seen. A first count said half of them; tested with rays from every triangle it is 1 % (level 1) and 2 % (level 2) at the Blue Temple.
- Ming Mueang's altars at 24 m instead of 45: 129k to 128k, taken back.

`tools/dev/chiangrai/seen.mjs ID [--at 1]` says part by part from how far its triangles are seen at all. Small ones fall between its dots: a whole part never seen is a finding, single triangles are not.

## Who holds what: three lines each
**`walk`, lists of js/play/solid.js.** Seen: 16.5 MB at the White Temple, 20 at the start; 13.1 of it were river banks, twelve numbers where four do; since the change of `frames` 4.4.
Would do: take the snapshot again first, my figures are from before that change (`tools/dev/chiangrai/arrays.cjs`).
Then the corners of the water (3.4 MB): they are copied for the whole of Bangkok, also when the page goes on in the north. Make them when somebody is near.

**`ground`, heights of the whole country, js/land/height.js.** Seen: 13.3 MB, there all the time, and every one of these places stands on it.
Would do: keep them as whole numbers of 16 bits with a step per tile, half the size; not tried, and steps in flat paddies would have to be looked at.
More is to be had in the picture: the land is the largest single thing in it, 176k (flat town) to 301k (hills). Flat town land first: why does it need 180k?

**`ground`, windows of land, js/land/index.js.** Seen: 12 MB; two floats a spot, height and water, and they are read again on the page.
Would do: no floats for the water where a window has none (`wet` knows that already): up to half of them, not tried.
The unpacked tiles in the land's worker weigh more: 14 MB a tile and 16 for unpacked pictures, 200 to 290 in all while loading. Let them go one by one once their windows are made.
