# Fast: Ayutthaya and Lopburi

What each place costs an emulated iPhone 14 on the packed page with `th/half`, 28 December, one run each: `tools/dev/ayutthaya/table.cjs`. The page opens in Bangkok,
then jumps to the gate. Triangles and calls: the middle of nine frames, shadow maps and mirrors counted in. The seconds are
those of a machine without a graphics card. Card: as the page hands it to WebGL (buffers and textures, an estimate). The start menu was still open over the picture.
Limits: 700k triangles, 200 calls, 250 MB on the card, 1000 MB at the highest moment, 8 s until all stands.

## Before

| place | triangles | calls | card MB | page MB | highest | stands | all done |
| --- | --- | --- | --- | --- | --- | --- | --- |
| mahathat-ayutthaya | 880k | 200 | 325 | 888 | 1054 | 41 s | 41 s |
| river-south | 875k | 196 | 330 | 1008 | 1318 | 35 s | 35 s |
| chao-phrom | 871k | 178 | 335 | 1052 | 1181 | 34 s | 34 s |
| river-hua-ro | 835k | 187 | 320 | 1044 | 1179 | 33 s | 33 s |
| river-east | 730k | 170 | 324 | 838 | 1149 | 32 s | 37 s |
| yai-chai-mongkhon | 672k | 152 | 323 | 907 | 1141 | 39 s | 39 s |
| phutthaisawan | 657k | 143 | 332 | 964 | 1127 | 43 s | 43 s |
| phanan-choeng | 653k | 150 | 334 | 910 | 1157 | 33 s | 33 s |
| river-north | 649k | 162 | 325 | 975 | 1200 | 33 s | 33 s |
| river-bend | 641k | 123 | 321 | 1067 | 1154 | 33 s | 33 s |
| ratchaburana | 639k | 149 | 326 | 1045 | 1154 | 37 s | 37 s |
| river-west | 626k | 137 | 323 | 944 | 1161 | 34 s | 34 s |
| si-sanphet | 610k | 127 | 327 | 876 | 1293 | 30 s | 30 s |
| sam-yot | 550k | 180 | 274 | 969 | 1051 | 28 s | 28 s |
| chaiwatthanaram | 507k | 140 | 325 | 901 | 1296 | 35 s | 35 s |

Over the limit for triangles: Mahathat, the river south, Chao Phrom, Hua Ro, the river east. Over it for the card, the highest moment and the seconds: every one.

## Where the triangles go

`tools/dev/gulf/frame-split.cjs` on the unpacked page, which comes to somewhat other sums than the table. Thousands of triangles a frame:

| | Mahathat | river south | Hua Ro | river east |
| --- | --- | --- | --- | --- |
| all | 1064 | 850 | 1013 | 874 |
| the place itself, picture and shadow | 128 | 114 | 169 | 70 |
| `far box`, distant houses, 33 calls | 142 | 138 | - | - |
| `land` | 133 | 112 | 122 | 121 |
| `sea`: all water, one grid, never cut to what is in view | 65 | 65 | 52 | 37 |
| `cell box`, nearer houses, picture and shadow | 135 | 100 | 158 | 167 |

(`-`: not among the fourteen largest.) Even without anything of its own Mahathat would be over 700k. So these places come under the limit only by what all share.

Of the place itself: `tools/dev/gulf/copies.cjs` at the river south: 93k drawn, 43k of that in view. The banks are nothing but rows of copies, and a row is drawn whole.

## Memory of a second stretch of river

Between Chaiwatthanaram and Phutthaisawan (`AT=1700,66700`), four runs each, with `th/half`, unpacked page:

| at most | highest moment, MB | after 105 s, MB |
| --- | --- | --- |
| 1 | 1177 1213 1292 1233, mean 1229 | 761 846 807 773, mean 797 |
| 2 | 1234 1211 1205 1313, mean 1241 | 783 796 875 816, mean 818 |

12 and 21 MB more, less than single runs differ. The 47 MB measured before were taken without `th/half`. So two stay.

## Done

**Phanan Choeng, two things in one part.** Both gates, both long halls, both small halls and both runs of the wall were one part each, so the far one was drawn in
its finest form with the near one. Each is a part of its own now. At the gate on a phone, everything loaded (`copies.cjs`): 238k before (one run; it is the state with
the finest halls), 180k after (four runs). Dearest spot on the grounds (`worst.mjs --phone`): 345k before, 313k after. Pairs by day and at night
(`tools/dev/ayutthaya/pair.cjs`): people, clouds and light move, nothing else to be seen. One picture: shots/phanan-choeng-pair.jpg.

The halls before one at the gate stood just where a phone changes from the coarse to the finest form, so it was chance which one an arriving visitor got (coarse:
128k to 186k drawn, and shutters without gaps). `close` is 17 instead of 14 for them: always the finest now. Whoever compares counts there: wait until it is loaded.

**The worn brick** (js/th/ayutthaya/worn.js), the dearest shape the regions made themselves. A phone shows the middle form from about 7 m on (12 m for the big parts),
yet it had a corner every 80 cm on every face, whether the wall bulges there or not. On phones the middle form now leaves out each corner, and each whole row, without
which the surface stays within 6 cm of itself; shade and plaster count along, so a dark patch keeps its corners. Mouldings flatter than 4.5 cm go (3 cm before). The
finest form, the one from afar and everything on computers are the same numbers to the last one (compared by checksum), and no seam opens that was not open before.
Triangles all round at the arrival, `census.mjs --phone --arrival`:

| place | before | after |
| --- | --- | --- |
| si-sanphet | 169k | 113k |
| chaiwatthanaram | 145k | 107k |
| yai-chai-mongkhon | 116k | 68k |
| mahathat-ayutthaya | 106k | 74k |
| ratchaburana | 101k | 65k |
| phutthaisawan | 47k | 38k |
| sam-yot | 23k | 13k |
| all | 707k | 478k |

Not done: wear in the normals only. The great share is the outline of towers and broken walls, which normals cannot give. Pairs: all seven at the arrival (Ratchaburana
only at night, Yai Chai Mongkhon by day and at night), Chaiwatthanaram also close up under the great prang. shots/worn-brick-pair.jpg: before, after, difference.

**The whole frame again**, packed page, one run each, with the copies cut to the view and all else that came in with th/next (so not the brick alone):

| place | triangles before | now | calls now | highest moment now, MB |
| --- | --- | --- | --- | --- |
| mahathat-ayutthaya | 880k | 763k | 211 | 1102 |
| river-south | 875k | 738k | 193 | 1119 |
| chao-phrom | 871k | 756k | 200 | 1191 |
| river-hua-ro | 835k | 664k | 170 | 1130 |
| yai-chai-mongkhon | 672k | 550k | 170 | 1145 |
| phutthaisawan | 657k | 533k | 147 | 1308 |
| ratchaburana | 639k | 515k | 157 | 1149 |
| si-sanphet | 610k | 450k | 128 | 1126 |
| sam-yot | 550k | 451k | 195 | 1097 |
| chaiwatthanaram | 507k | 445k | 161 | 1107 |

Still over: Mahathat, Chao Phrom and the river south in triangles, Mahathat in calls, all of them in the highest moment and the card (277 to 338 MB).

**Calls.** They rose with the merge in most places although nothing of the places was added. The cause is known and wanted: large shapes are cut into the stretches in
view, each a call (about 30 to 45 more a picture), and so are the painted houses (3 to 7). That buys a third of the triangles.

**Textures of the places' own**: none larger than a phone shows. At five of them (Mahathat, Phutthaisawan, Chaiwatthanaram, Sam Yot, Chao Phrom) there is one sheet for
signs of 1024 x 128 and small tables of numbers; the reliefs (256 x 256 x 33) are the kit's. Nothing to gain there for the card.

**Kerbs** (`lid: 'kerb'` in worn.js): the rims of courts and galleries slope down to their floor instead of showing their unlit backs as a black line. 8k triangles more all
round in the seven places together: worn brick 478k -> 486k. shots/ayutthaya-kerbs.jpg: before and after at Si Sanphet, Mahathat, Chaiwatthanaram.
