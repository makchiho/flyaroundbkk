# Fast: Bangkok's hand-made blocks and the way back

Emulated iPhone 14, unpacked page, with `th/half`. Highest moment of the page's process: `tools/dev/memory/back.cjs DIST OUT.json` (Siam, Mae Hong Son, and back).

## The way back to Bangkok, 28 December

| | before (fb2a03c37) | after (f1d95c286) |
| --- | --- | --- |
| highest moment on the way back | 1422, 1422, 1517 MB | 1153, 1217, 1179, 1221, 1145 MB |
| the map goes down after | 16.6 to 19.4 s | 15.6 to 16.6 s |
| first start, for comparison | | 1019 to 1071 MB |

The limit is 1000 MB: **not reached**. Three later runs for pictures took 22 to 24 s until the map went down; whether that was the machine is not known.

What helped:

- The map waits only for blocks within 520 m; the others are built once one can see. They stand 4 to 12 s later. Never old land and new city side by side.
- The next block begins only when the last one's shapes are on the card (`apart.wait`, js/hooks.js), at the longest after 4 s.
- The land's helper ends when the scene comes home (js/land/stream.js); the map's helper 0.4 s after its last square instead of 10 s, while a landing is on.
- Bangkok's far view waits until the map is down (`ownFar`, js/engine.js).

What did not: leaving out the map's shading of hills.

What is left at the highest moment (second 5 to 6): the squares' helper with 159 to 177 MB beside the map's with 142 to 158. After the landing the far view's helper
(117 to 150) beside the trains' (42).

Looked at after the return, against the page before: Siam to the east and west, Ratchaprasong, Lumphini, Silom, from the pavement, by day. Nothing was missing. Not tried on a real phone.

## The table of small parts (js/hero/pool.js), computer

`tools/dev/hero/pools.cjs URL`: the table's own work in steps of a sixtieth of a second, three runs each. While walls were still to be made, or one model was being woken, the whole
table (23,600 sites, 1.3 ms) was filled anew in every frame. Now the waiting walls are made from their own list, and the table is filled when they are done, at the latest after ten frames.

| ms a frame, mean / slowest | before | after |
| --- | --- | --- |
| first walk, Siam to Ratchaprasong | 0.14, 0.19, 0.20 / 14, 44, 57 | 0.05, 0.07, 0.07 / 16, 11, 11 |
| driving, flying, walking there again | 0.09 to 0.13, 0.26 to 0.32, 0.02 | no difference beyond the wavering |

What it holds at the end is the same as filled at one go. The 3 ms a frame of `bench.cjs` are one filling: at a picture a second every frame is due for one.
Seen on the way, not touched: at Siam on a computer the plain boxes that cast the shadows reach their limit of 5000, so a few small shadows are missing there.

## The first start on a phone

`tools/dev/hero/first.cjs URL OUT`: when each block is begun and done, by the page's own count of work (`B.load.spent`), and pictures after 0, 3, 8 and 20 s.

- The rule "the next block when the last one's shapes are on the card", made for the way back, cost the first start 1.7 s (6.1, 6.6, 6.7 s of work against 4.5, 5.0, 4.7): behind the
  loading screen nothing is drawn that would take them. It holds only once the blocks have been taken down for a journey (`again`, js/hero/index.js).
- The opening view looks west. Blocks went by distance: the page waited for Central and Wat Pathum behind the camera, and MBK came up in the middle of the picture afterwards. Now
  `hero.first(block)` says which ones the first picture shows (a house within 800 m in view, or one stands in the block), and only those are waited for.
  5.3, 5.3, 5.0 s of work with MBK, 5.1, 5.0, 5.3 before without it.
- Links (`tools/dev/hero/links.cjs URL START...`, seconds of the page's own work, one run each). Two faults: within 500 m to 4 km of Siam the page waited for blocks that are never begun
  there, until the way out after 40 s; and nothing was fetched ahead, though the place stands in the address. An invitation (#room=) opens like an ordinary visit and is treated so now.

  | phone | before | after |
  | --- | --- | --- |
  | #yaowarat, #lumphini, #siam, #mahanakhon | 40.0 each | 5.4, 3.5, 5.5, 3.7 |
  | #asok, #iconsiam, #victory, #golden-mount | 40.0 each | 8.1, 8.3, 7.6, 9.4 with the first repair alone |
  | #baiyoke, #ananta | 7.6, 8.7 | 7.8, 8.6 with the first repair alone |
  | #wat-arun, #room=ABCDEF | 10.1, 11.1 | 4.3, 5.6 |
  | computer: #lumphini, #siam | 15.1, 13.7 | 11.1, 10.1 |

- Outside Bangkok there is no link that works: `?at=longitude,latitude` names the place on the loading page and then begins with the flight over Siam all the same (js/ui.js). What comes
  nearest, the return to a place after the phone had closed the page: blue-temple 12.8, samui 10.7, cabbage-hill 9.7 s, unchanged; all of it is waiting for the squares.
- Memory (`phone.cjs`, packed, three runs): start 1025, 986, 1006 -> 963, 998, 997 MB; on foot 723, 760, 787 -> 824, 726, 803. No difference beyond the wavering.
- What the start waits for now, on this machine: shaders after 2.4 s, squares after 3, the district after 5. Its four blocks take 0.2 to 0.7 s each; about 1 s of the page's time goes
  into painting signs (`sign`, `design`, `draw`). 14.1 MB come down before the first picture (limit 12), 6.7 of them the squares, 2.6 the page's scripts.

## Not begun

Triangles and calls by block on a computer.

## Siam and the railway in the first picture: made beforehand, or not?

Asked for: the blocks and the viaduct as finished numbers in a file. Measured first (phone, processor slowed four times), and the shapes are not where the time is:

| before, ms | Siam Square, MBK, Paragon | |
| --- | --- | --- |
| painting signs | 1 375 | lettering: a file of it would be a picture, and not the same to the dot |
| solids | 600 | 150 000 triangles: about as long on a line of 10 Mbit/s as it takes to make them |
| clearing the walls of the lots | 450 | |
| walls, parts, the rest | 900 | |

The railway, 1 700 ms: packed at steps of 2 mm it is 0.57 MB, 0.46 s on that line. It would save the slow phone about 1 s and cost the ordinary one 0.1. So **no file**; instead less work, and none for what is
not in the picture:

- The railway is 20 pieces and 5 stations, each a place of its own, nearest first. The opening looks west: three stations and most of the viaduct are behind it and come after the
  first picture. 1 700 -> 950 ms. National Stadium and Siam are in the picture and stay.
- The map of lamplight and shade of the ground (750 ms) is made by a helper that goes when it is done (js/hero/lamplight-worker.js); by day the shade is needed too, so it cannot
  wait for the lamps. The same to the last of 4 176 000 bytes. The page does it where a helper is not to be had.
- Signs that nobody sees wait. That is little at the opening: 357 of 403 are in sight from 42 m up. After a return to Bangkok those in sight are painted first now.
- Clearing: only the walls round about are gone through, not all of them for every surface. 450 -> 200 ms.
- The triangles of `Build` are worked out in plain numbers, the solids of a block are not copied one by one, the queue asks once for every place whether it rests. Every corner of all nine
  blocks, Yaowarat and Wat Pho is the same to the last bit (checksums).
- The last step of a block, 44 ms and more (and 47 in `houses`' list), is cut in pieces: none over 8 ms but the last, which was 5 to 17 for the blocks that go up while one looks.

`tools/dev/eyes/minute.cjs`, packed, 10 Mbit/s, six pairs in turns, seconds to the first picture, median (lowest to highest):

| | before | after |
| --- | --- | --- |
| slow phone | 22.3 (20.8 - 23.1) | **20.7** (19.5 - 21.8), sooner in each of the six pairs |
| ... until the district stands | 14.5 | 12.4 |
| phone | 11.4 (10.9 - 11.8) | 11.5 (11.1 - 11.5): **no gain** |
| ... until the district stands | 4.2 | 2.6; then it waits for squares and layers, which is the line |

What did not help: many signs on one canvas before it is handed over (the browser paints only when it is read, so the time is the lettering itself). What is left of mine on the slow phone: signs 1.1 s
(could go to a helper, with the typefaces fetched there once more and some 30 MB for it at the fullest moment of the start: not done), shapes of the blocks about 1.5, railway 0.95.

### The way back to Bangkok, after this

`tools/dev/memory/back.cjs`, phone, from Mae Hong Son, unpacked page, highest moment of the whole process in MB:

| | before | after |
| --- | --- | --- |
| start, until the city shows | 1062, 1051, 1058 | 1006, 1026 |
| on the way back | 1305, 1198, 1163 | 1161, 1247 |
| map goes after, s | 18.3, 16.3, 15.4 | 17.4, 16.7 |
| unfinished then within 500 m / 2.5 km | 2 / 6 | 2 / 6 |

**No gain on the way back, and still over the limit of 1000.** In between the railway came back in pieces there too: 23 unfinished instead of 6, and in two of three pictures the camera had not come down yet
when the map went. So on the way back it is one place again and stands before the map goes.

### After that: signs in slices, the player's body, the jobs of the streets

- The last piece of the three opening blocks was 65 to 212 ms: the signs of the first picture, drawn at one go. Now about 5 ms at a time, one sign being the least: longest 37 ms in one run (other work
  beside it). All behind the loading screen, before and after.
- **"Walk" tapped at once, phone: the player was not to be seen at first.** Shape first, then assembling, then its two pictures, one after the other. Now they are fetched together, and assembling
  hands back every 6 ms instead of after each of its steps. From the first step until the body is there, packed, 10 Mbit/s, nothing drawn, three pairs: 1.50, 1.61, 1.23 s -> 1.05, 1.04, 1.15 s.
  Still a second; the camera is on its way down for part of it. On the slow phone (before the change) it was there with the first step.
- The way back to Bangkok: the land's helper sent home at once instead of after its last answers. Three pairs, MB: 1162, 1216, 1198 -> 1193, 1192, 1159. Within the scatter, so left as it was.

Jobs that belong to no place, until the first picture, phone slowed four times, unpacked page, one run, 3.9 s in all:

| ms | jobs | longest | what |
| --- | --- | --- | --- |
| 502 + 240 | 99 | 143 | js/mod/signs.js: 330 painting 65 signs, 97 sending the sheet, 65 the shops' insides (a second run) |
| 419 + 372 | 72 | 139 | js/mod/people.js: figures |
| 361 | 22 | 103 | given with sooner() or unseen(): not told apart |
| 231 + 142 + 34 | 99 | 34 | js/hero/furniture.js |
| 177 + 72 + 56 | 155 | 56 | js/hero/ground.js |
| 168 | 10 | 126 | js/trees.js:145 |
| 150 | 17 | 64 | js/traffic/fleet.js |

Furniture: 407 -> 338 ms, one run each. Every row of all 228 cells is the same. The signs of js/mod/signs.js are NOT shortened: it is lettering, some 5 ms a sign, and only a helper with the typefaces would take it
off the page. The same table's signs came to 724 + 247 in the second run without any change, so one run says little about a tenth of a second.

## Solids and walls of Siam's blocks on a phone (28 December)

Asked for: the street in Siam from 1.34 M triangles under 0.9 M. **Not reached: 1.31 M.** And it cannot be reached here: at five spots along Rama I Road solids and walls together were
118 to 237 thousand triangles, everything else 0.93 to 1.04 M. With no block drawn at all it would still be more than 0.9.

Where they lie, thousands of triangles in view at full detail (`tools/dev/hero/hidden.cjs`; what the page draws is less, from its lighter copies). "Hidden": in stretches of 128 of which not one
dot is seen, behind other hand-made blocks alone:

| solids + walls | 0-60 m | 60-200 | 200-600 | beyond | of all this seen | under 2 dots | hidden |
|---|---|---|---|---|---|---|---|
| Rama I west | 0.1 | 6.7 | 50.2 | 351.5 | 2.1 | 303 | 370 |
| Siam Square | 0.4 | 11.6 | 53.0 | 267.4 | 1.6 | 246 | 302 |
| below Siam | 0.2 | 5.3 | 46.4 | 194.9 | 2.8 | 168 | 201 |
| Henri Dunant | 0.1 | 9.1 | 70.1 | 35.1 | 1.7 | 59 | 92 |
| Ratchaprasong | 0.4 | 10.0 | 28.0 | 58.2 | 2.1 | 49 | 69 |

One cut made: walls had no lighter copies at all, now they have four (1.2, 2.4, 3.6 and 6 m of detail left out; js/worker.js `records` keeps the corners of two walls apart), solids one more (2.4 m).
In play walls change from some 530 m on, solids as before; nothing nearer.

| drawn, thousands | solids before, after | walls before, after |
|---|---|---|
| Rama I west | 115, 105 | 108, 61 |
| Siam Square | 140, 113 | 97, 63 |
| below Siam | 121, 116 | 89, 60 |
| Henri Dunant | 91, 91 | 27, 27 |
| Ratchaprasong | 50, 47 | 63, 56 |

Walk through Siam as a phone, old and new in turn (`bench.cjs --only bangkok,walk --secs 40 --rung 0`):

| | before | after |
|---|---|---|
| triangles, M, middle | 1.34, 1.33, 1.31, 1.34, 1.31, 1.31 | 1.32, 1.29, 1.30, 1.31, 1.31, 1.31 |
| calls, middle | 247, 245, 248, 245, 242, 242 | 249, 242, 247, 250, 251, 248 |
| ms a frame, middle | 10.3, 9.8, 9.5, 10.5, 9.1, 8.6 | 10.2, 10.7, 9.4, 11.1, 9.1, 9.5 |
| tasks over 50 ms | 2, 2, 1, 1, 4, 2 | 0, 7, 1, 0, 0, 0 |
| MB | 1056, 1153, 1102, 1086, 1097, 1134 | 1070, 1088, 1126, 1128, 1163, 1104 |

So on this walk about 1 % of the triangles (1.32 to 1.31 on average), and no difference in time or memory that this machine can show. Standing at the west end, where the far blocks lie one behind the
other, it is 58 thousand. Why one run had seven long tasks is not known; the three runs after it had none.

Pictures: four spots in the street and two from the air, old and new switched within one page and with the coarse levels of play forced into a sharp picture: 0.00 to 0.13 % of the dots differ by more than 12,
old against itself 0.00 to 0.18 %. One pair walking in play: only traffic and the stride differ. The moment of a change was not watched in motion.

What is left: by the first table seven to nine tenths of the rest are hidden, reckoned 0.07 to 0.16 M. Not begun: it takes a test for "behind something" that is never late, or towers pop at corners, and that belongs
into js/stretch.js, where the other layers, the larger part, could use it as well.
