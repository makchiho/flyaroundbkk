# Fast: Phuket, Trang and Krabi's pools

Emulated iPhone 14, packed page, `th/half` there, 28 December, one run each: `tools/dev/gulf/phone-table.cjs` (what it counts stands in gulf.md). No real phone.

## Before, the most triangles first

| place (@hour) | stands after | all done | triangles | calls | card: buffers + textures + targets | page |
| --- | --- | --- | --- | --- | --- | --- |
| patong@20 | 14 s | 32 s | 1134k | 185 | 382 = 90 + 284 + 8 MB | 908 MB |
| trang-breakfast@8 | 7 s | 26 s | 1108k | 186 | 359 = 78 + 273 + 8 MB | 841 MB |
| phuket-old-town | 6 s | 22 s | 1075k | 175 | 392 = 104 + 280 + 8 MB | 1043 MB |
| big-buddha | 2 s | 24 s | 1027k | 160 | 365 = 78 + 279 + 8 MB | 894 MB |
| chalong | 16 s | 24 s | 955k | 140 | 365 = 83 + 273 + 8 MB | 893 MB |
| promthep@17 | 15 s | 19 s | 805k | 73 | 343 = 60 + 274 + 8 MB | 841 MB |
| chalong-pier | 7 s | 20 s | 779k | 127 | 363 = 80 + 275 + 8 MB | 1017 MB |
| karon | 12 s | 23 s | 756k | 96 | 361 = 80 + 273 + 8 MB | 922 MB |
| kata | 7 s | 22 s | 733k | 80 | 366 = 81 + 277 + 8 MB | 868 MB |
| emerald-pool | 27 s | 37 s | 687k | 102 | 334 = 54 + 272 + 8 MB | 778 MB |
| sarasin | 17 s | 21 s | 677k | 165 | 339 = 58 + 273 + 8 MB | 820 MB |
| hot-waterfall | 26 s | 35 s | 616k | 93 | 333 = 54 + 271 + 8 MB | 799 MB |
| rawai | 17 s | 21 s | 599k | 96 | 347 = 64 + 275 + 8 MB | 967 MB |
| phuket-airport | 6 s | 26 s | 459k | 127 | 356 = 60 + 289 + 8 MB | 932 MB |

Over 700k triangles: nine of fourteen. Over 250 MB on the card: all, and 271 to 289 MB of that are textures. The page itself: 778 to 1043 MB.

## Now (th/next of 28 December with this, packed, one run each)

The tool has changed: triangles and calls are now the middle of 40 frames, then the largest of them. The largest of 40 does not compare with the largest of 12 above.

| place (@hour) | stands after | all done | triangles | calls | card: buffers + textures + targets | page |
| --- | --- | --- | --- | --- | --- | --- |
| patong@20 | 9 s | 30 s | 921k, 1214k | 139, 188 | 403 = 102 + 293 + 8 MB | 825 MB |
| trang-breakfast@8 | 6 s | 25 s | 854k, 1289k | 140, 237 | 390 = 92 + 290 + 8 MB | 856 MB |
| phuket-old-town | 5 s | 33 s | 840k, 1170k | 135, 192 | 400 = 100 + 292 + 8 MB | 866 MB |
| kata | 9 s | 23 s | 743k, 851k | 81, 107 | 372 = 80 + 284 + 8 MB | 858 MB |
| karon | 10 s | 17 s | 731k, 817k | 72, 108 | 371 = 80 + 283 + 8 MB | 768 MB |
| chalong | 7 s | 25 s | 695k, 916k | 100, 148 | 376 = 83 + 285 + 8 MB | 773 MB |
| sarasin | 19 s | 23 s | 690k, 763k | 114, 134 | 351 = 69 + 274 + 8 MB | 775 MB |
| big-buddha | 2 s | 27 s | 663k, 819k | 73, 118 | 364 = 74 + 282 + 8 MB | 757 MB |
| hot-waterfall | 21 s | 30 s | 613k, 700k | 88, 127 | 350 = 66 + 277 + 8 MB | 756 MB |
| chalong-pier | 7 s | 22 s | 580k, 581k | 76, 79 | 372 = 80 + 285 + 8 MB | 818 MB |
| emerald-pool | 27 s | 35 s | 569k, 668k | 77, 105 | 351 = 66 + 277 + 8 MB | 833 MB |
| promthep@17 | 15 s | 24 s | 557k, 675k | 50, 72 | 341 = 60 + 273 + 8 MB | 785 MB |
| rawai | 19 s | 23 s | 490k, 517k | 74, 94 | 372 = 75 + 289 + 8 MB | 1010 MB |
| phuket-airport | 7 s | 25 s | 324k, 432k | 63, 134 | 373 = 72 + 293 + 8 MB | 812 MB |

By the middle frame five of fourteen are over 700k (Patong, Trang, Old Town, Kata, Karon), by the largest eight. The card is over 250 MB everywhere, textures 273 to 293 MB of it.
Promthep's 1183 MB did not come again: 785, 758, 785 MB. Rawai has the most now, 1010 MB in one run (967 before); not repeated.

## What was done

A part came in its finest model as a whole as soon as one stood near any end of it. Now what it consists of comes in full by itself (`g.nook`):
pairs of houses in the Old Town (phones only, 9), stretches of balustrade at the Big Buddha and bays of the bridge at Sarasin (12, computers 26),
each market stall (the distance its part had; Chalong 22, computers 16). These are the numbers in the code: a phone takes 0.55 of them, 12 m at most, so 9 is 5 m
and 12 is 6.6 m. And a nook only comes once its part is in its finest model: the part's `close` must reach as far. The lanterns of the Old Town hang in stretches of 70 m.

What the place itself draws, by the same tools before and after (thousands of triangles):

| | before | after |
| --- | --- | --- |
| Old Town, arrival, picture without shadows (`frame-split.cjs`) | 242, 242 (a third run, over mixed picture sizes, does not compare) | 147, 149, 149 (6.5 m), 149 (9 m) |
| Old Town, worst spot (`worst.mjs --phone`) | 282 | 250 |
| Sarasin, worst spot | 174 | 121 |
| Promthep, worst spot | 169 | 156 |
| Patong, worst spot | 240 | 230 |

The whole frame at the arrival, all passes, largest of twelve frames (`phone-table.cjs`):

| | before | after |
| --- | --- | --- |
| Old Town | 1075, 998 | 1021, 1012, 1020 (6.5 m) |
| Big Buddha | 1027, 957 | 868, 845, 899 |
| Patong @20 | 1134 | 1145 |
| Chalong | 955 | 929 |
| Promthep @17 | 805 | 806 |
| Sarasin | 677 | 677 |

So only the Big Buddha's frame is clearly lighter. In the Old Town the gain is smaller than what the people near the eye make it waver by (up to 140k). No place that was
over the limit is under it. Memory: no gain that stands out of the wavering (Old Town 1043, 1098 before; 1016, 924, 890 after).

## Where the rest is (Old Town 0.8 to 1.0 M, `frame-split.cjs`)

- Land 209k in a flat town where houses hide nearly all of it. Chalong 240k, Patong 196k, Big Buddha 139k. (`ground`)
- Sea 45k in the Old Town, where none is to be seen; 81k at Chalong. (`sky` / `ground`)
- Whole bodies near the eye 0 to 140k, the visitor 28k with the shadow. (`people`, `hero`)
- Patong and Big Buddha: `plants 0` 68k and 95k. (`trees`) Trang: `near houses` 116k and 50k more in the shadow. (`houses`)

## Pairs

Same standpoints, before and after, all looked at. Phone: Old Town by day (6.5 m) and at 20 h (9 m), Big Buddha by day, Patong at 20 h, Sarasin by day. Computer: Old Town at 20 h.
They showed four faults, all mended: palms in pots that became balls, shelves that looked empty, balusters square two bays away (5 m was too short), and on a computer plain
floors and blocks for books in the next house. That is why computers keep the whole rows as they were; the pair there was not taken again after this.
Later, with only the files of these places put back: Promthep and Chalong on a phone, Big Buddha, Patong and Sarasin on a computer. Chalong's dishes had become plain heaps
(now 22 instead of 5, and seen to be right); at the Big Buddha one of the two "before" pictures was taken in the cloud of the jump and proves nothing. The rest is alike.
