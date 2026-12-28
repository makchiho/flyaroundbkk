# chiangrai: eleven places on a phone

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
  Not looked at: a computer's page, and a fast turn of the head on a real phone.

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
