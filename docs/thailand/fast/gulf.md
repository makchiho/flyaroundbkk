# Fast: the places round the Gulf

What each costs an emulated iPhone 14 on the packed page, 28 December, one run each: `tools/dev/gulf/phone-table.cjs`. The page opens 1.5 km away, then
jumps to the gate. Triangles and calls are the largest of twelve frames, shadow maps and mirrors counted in. The seconds are those of a machine without a
graphics card. Card: as the page hands it to WebGL. Limits: 700k triangles, 200 calls, 250 MB on the card, 8 s until all stands.

## Before

| place (@hour) | stands after | all done | triangles | calls | card: buffers + textures + targets | page |
| --- | --- | --- | --- | --- | --- | --- |
| maeklong | 6 s | 27 s | 1448k | 214 | 421 = 126 + 287 + 8 MB | 958 MB |
| hua-hin-night@20 | 11 s | 30 s | 1290k | 214 | 366 = 82 + 276 + 8 MB | 993 MB |
| mahathat-nakhon | 10 s | 35 s | 1068k | 210 | 372 = 90 + 274 + 8 MB | 935 MB |
| sanctuary | 23 s | 26 s | 883k | 132 | 371 = 91 + 272 + 8 MB | 870 MB |
| hua-hin | 9 s | 30 s | 864k | 172 | 365 = 73 + 284 + 8 MB | 883 MB |
| songkhla-old-town | 6 s | 27 s | 798k | 117 | 379 = 85 + 287 + 8 MB | 838 MB |
| samui | 18 s | 27 s | 785k | 104 | 349 = 68 + 273 + 8 MB | 798 MB |
| amphawa@19 | 22 s | 29 s | 782k | 130 | 420 = 135 + 277 + 8 MB | 957 MB |
| floating-market | 27 s | 35 s | 725k | 117 | 418 = 129 + 281 + 8 MB | 964 MB |
| pattaya@20 | 19 s | 25 s | 651k | 109 | 380 = 88 + 283 + 8 MB | 951 MB |
| phraya-nakhon | 22 s | 35 s | 622k | 67 | 344 = 54 + 279 + 11 MB | 755 MB |
| nang-yuan | 2 s | 25 s | 577k | 61 | 341 = 52 + 278 + 11 MB | 767 MB |
| nang-talung | 7 s | 29 s | 565k | 141 | 353 = 70 + 276 + 8 MB | 869 MB |
| thale-noi | 26 s | 29 s | 529k | 59 | 349 = 63 + 278 + 8 MB | 864 MB |
| plai-laem | 6 s | 19 s | 511k | 89 | 355 = 71 + 277 + 8 MB | 768 MB |
| ang-thong | 1 s | 29 s | 511k | 45 | 311 = 44 + 259 + 8 MB | 741 MB |
| samila-mermaid | 8 s | 11 s | 504k | 74 | 328 = 53 + 264 + 11 MB | 1003 MB |
| hin-ta | 13 s | 15 s | 486k | 58 | 320 = 52 + 260 + 8 MB | 813 MB |

Every place is over the limit for the card, and 259 to 287 MB of that are textures, also where a place has hardly any of its own: that is the page, not the place.

(These are the largest of twelve frames, which wavers by a third from run to run. `phone-table.cjs` now gives the middle of forty frames and the largest.)

## Where the triangles go

- `tools/dev/gulf/frame-split.cjs`: one frame by pass and by thing. Land and sea alone take 150k to 300k wherever these places are.
- `tools/dev/gulf/copies.cjs`: what the place itself draws. A row of copies is drawn whole as soon as any of it is in view. Drawn / of that in view:
  Maeklong 183k / 46k, night market of Hua Hin 142k / 46k, Amphawa 38k / 8k, floating market 13k / 3k.

## Done

One change at a time in the models, none to what is seen. Triangles of all parts of a place together are the same before and after, at both levels
(checked for the eight places), and so are floors and walls.

- `js/th/groups.js`: things far from each other that were one part (stalls along 395 m of beach, carts over 225 m, tables over 119 m, houses in rows of 60 to
  120 m) are a part for each group of neighbours. Beside one of them the others no longer stand at their finest, and only those in view are drawn.
- Maeklong: the counters of the hall in stretches, those under the roof without a shadow, which nobody could see. Own triangles in the picture at the gate
  355k -> 281k, in the shadow maps 112k -> under 18k.
- Nakhon Si Thammarat: eight figures 27 m up on the neck of the chedi took 41k of its 79k triangles from any distance; as copies they are simple from afar. The two
  small halls no longer come at their finest with the shops.

`node tools/dev/worst.mjs --phone`, the dearest spot of the whole grounds / the median of all spots / MB of models on the card there:

| place | before | after |
| --- | --- | --- |
| pattaya | 370k / 31k / 29.5 | 270k / 17k / 20.9 |
| maeklong | 333k / 168k / 21.3 | 317k / 71k / 18.7 |
| mahathat-nakhon | 320k / 229k / 13.7 | 317k / 193k / 10.8 |
| plai-laem | 314k / 153k / 18.0 | 278k / 125k / 14.7 |
| floating-market | 217k / 74k / 12.1 | 200k / 65k / 10.4 |
| hua-hin | 166k / 18k / 15.9 | 122k / 15k / 11.3 |
| songkhla-old-town | 152k / 28k / 10.8 | 118k / 25k / 7.9 |
| hin-ta | 48k / 5k / 2.9 | 33k / 5k / 1.7 |

`node tools/dev/gulf/weigh.mjs PLACE PART` says which lines of a place's own files the triangles of a part come from.

Pairs on the phone at the arrival (Maeklong, Nakhon Si Thammarat, Pattaya at 20:00, Hua Hin, Plai Laem, Hin Ta, Songkhla, floating market): alike but for who and what
happens to pass. Still to come: the same on a computer and at the other time of day, and the whole frame in three runs each.

### The whole frame at the arrival: three runs each

Two packed pages that differ by commit ee4c70f35 alone; `phone-table.cjs`, the middle of the three runs, in brackets all three. Triangles: the middle of 40 frames.

| place | triangles before | after | calls | card MB |
| --- | --- | --- | --- | --- |
| maeklong | 966k (1005, 966, 945) | 968k (919, 1017, 968) | 146 -> 152 | 436 -> 434 |
| songkhla-old-town | 804k (819, 800, 804) | 797k (797, 790, 801) | 119 -> 117 | 385 -> 383 |
| mahathat-nakhon | 758k (746, 758, 778) | 678k (718, 672, 678) | 126 -> 124 | 390 -> 381 |
| floating-market | 736k (757, 736, 715) | 711k (711, 742, 707) | 115 -> 113 | 419 -> 418 |
| pattaya@20 | 681k (777, 681, 654) | 683k (743, 683, 603) | 112 -> 113 | 396 -> 395 |
| hua-hin | 662k (646, 738, 662) | 719k (719, 674, 722) | 116 -> 120 | 384 -> 373 |
| plai-laem | 520k (517, 557, 520) | 489k (483, 550, 489) | 91 -> 87 | 376 -> 369 |
| hin-ta | 434k (434, 434, 434) | 444k (445, 444, 434) | 36 -> 36 | 325 -> 326 |

So at the arrival only Nakhon Si Thammarat is proven to be lighter, by 80k. Elsewhere the change is smaller than what traffic and passers-by do from run to run (up to 140k),
and at Hua Hin and Hin Ta the middle is even a little higher. What the grouping saves, it saves at the dearest spots within the grounds (table above), not at the gate.
Calls are within the 200 in the middle frame everywhere; the card is over its 250 MB everywhere, of it 280 to 294 MB are textures of the page itself. After the jump the place
stood after 2 to 26 s, all was done after 8 to 34 s: on this machine without a graphics card, so not to be read against the 3 and 8 s.

### 28 December, 11:00: merged with th/next (copies behind the camera are no longer drawn: work of kit), the ten dearest

Phone, packed page, arrival, the middle of three runs. Triangles: middle frame / dearest frame. The gain over the table before is mostly kit's; other people's work is in it too.

| place | triangles | calls | card MB, of it models |
| --- | --- | --- | --- |
| hua-hin-night@20 | 699k / 1011k | 128 | 378, 93 |
| maeklong | 676k / 1079k | 151 | 428, 131 |
| amphawa@19 | 634k / 706k | 126 | 421, 135 |
| floating-market | 621k / 855k | 115 | 417, 129 |
| songkhla-old-town | 615k / 660k | 119 | 379, 84 |
| mahathat-nakhon | 587k / 779k | 111 | 376, 86 |
| sanctuary | 567k / 721k | 81 | 372, 91 |
| pattaya@20 | 512k / 670k | 112 | 391, 100 |
| hua-hin | 462k / 636k | 107 | 378, 82 |
| samui | 441k / 581k | 74 | 355, 79 |

So every one is within 0.7 M in the middle frame; the night market only just. The dearest frame, in which shadow maps are drawn anew, is still over in six.

- Night market of Hua Hin: goods and grills under the canvas throw no shadow any more (`cast: false`). On this same state, three runs each: middle 700, 710, 707k -> 701, 697, 699k,
  dearest 1108, 1115, 1118k -> 1019, 1010, 1011k. Pairs at 17:24 and 20:00, along the street and before a stall: alike but for who passes.

Limit as read by the lead: 0.7 M for the middle frame, 1,050k for the dearest. Only Maeklong is over, with 1079k. What is left there are the shadows of goods, boards and
stalls beside the rail, which one sees in the sun; nothing small to take away, so it stays.

Pairs on a computer (1000 x 600, the source before and after ee4c70f35), the arrival of the eight places at 11:00 and 20:00, Maeklong by day at 13:00: alike but for traffic, boats,
dogs, neon in another phase and who passes. On the phone the arrival was compared at one hour only (Pattaya 20:00, the others by day).

The card: 277 to 295 MB of textures belong to the page.
