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
