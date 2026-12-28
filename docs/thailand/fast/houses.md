# houses: the houses close by, and the painted ones behind them

Tools (`export NODE_PATH=$(npm root -g)`), all on the packed page:

- `node tools/dev/houses/towns.cjs URL tools/dev/houses/ways.json OUT [--phone] [--only chiangmai]`: a car is set along a street at 60 km/h, 10 in the
  morning. Draw calls are counted and swallowed, the sharpness is held still. Largest frame, milliseconds of the page's own JS, tasks over 50 ms.
- `node tools/dev/houses/pairs.cjs OUT BEFORE AFTER [--phone] [names]`: the same view on two pages, and how many dots differ.
- `node tools/dev/houses/unseen.mjs LON,LAT`: what of the near houses no ray from outside gets to.
- `node tools/test/boxes.mjs`: no painted house that is in view is left out. `node tools/test/housecost.mjs`: near houses, square by square.

A quiet machine without a graphics card, a phone only imitated. Milliseconds waver by a third from run to run here and stalls of seconds come from the
software that stands in for the card; they are given, but nothing is concluded from them. One run each.

## The near houses were not the culprit

They are 4 to 9 of a hundred triangles in a frame, and they are built in a worker: middle 4 to 5 ms a square of the grid, slowest 64. On the page's own thread they
took 124 ms in 28 s of driving through Chiang Mai and 176 ms in 48 s in Hat Yai, never a task over 50 ms.
In the neon street of Yaowarat there are none at all: its fronts are made by hand.

What cost was `cell box`, the painted houses: every house of a cell of 1250 m was handed to the card, also those behind one's back.

## Done

**1. Painted houses are drawn in stretches** (`js/boxes.js`; a few lines in `js/engine.js`, `js/shadows.js`, `js/cut.js`, `js/shade/box.js`). The houses of a cell are
sorted into squares of 156 m along a curve that keeps neighbours together; only the stretches in view and within their distance are drawn, in the picture and in
the shadow maps. Nothing fades or goes earlier than before.

| largest frame, triangles and calls | before | after | of it painted houses |
| --- | --- | --- | --- |
| phone, Yaowarat | 1526k | 1437k | 275k / 12 -> 159k / 18 |
| phone, old town of Bangkok | 1138k / 196 | 973k / 197 | 267k / 12 -> 99k / 14 |
| phone, Chiang Mai | 1095k / 152 | 926k / 156 | 226k / 12 -> 71k / 19 |
| phone, Hat Yai | 945k / 139 | 835k / 159 | now 73k / 25 |
| phone, village in Isan | 645k to 696k / 120 | 641k to 684k / 123 | 29k -> 14k / 12 |
| computer, old town of Bangkok | 2112k / 308 | 1990k / 310 | now 340k / 44 |
| computer, Chiang Mai | 2837k / 206 | 2694k / 220 | now 224k / 31 |
| computer, Hat Yai | 2403k to 2486k / 190 to 202 | 2583k / 224 | now 340k / 28 |
| computer, village in Isan | 2155k / 236 | 2113k / 225 | now 31k / 24 |

The largest frame also holds whatever traffic, people and trees happen to be there, which wavers by 50 to 150k: Hat Yai on the computer even came out
higher. The standing views below are the clean comparison (all passes, computer; phone where it says so):

| view | before | after | dots that differ by more than 24 of 255 |
| --- | --- | --- | --- |
| old town | 1952k / 339 | 1752k / 360 | 0.1 %, insects |
| Yaowarat, night | 3363k / 533 | 3141k / 552 | 5.3 %, traffic |
| Silom from the air | 2855k / 457 | 2628k / 472 | 0.5 %, traffic, and the trees of the park, which differ from one loading to the next |
| Chiang Mai | 2416k / 308 | 2269k / 314 | 0.000 % |
| Chiang Mai, night | 2470k / 331 | 2332k / 339 | 0.000 % |
| Chiang Mai from the air | 1650k / 248 | 1510k / 259 | 0.3 %, traffic |
| Hat Yai | 2284k / 328 | 2174k / 338 | 2.8 %, traffic |
| Hat Yai from the air | 1675k / 282 | 1571k / 288 | 0.4 %, traffic |
| Isan | 1297k / 296 | 1282k / 297 | 0.000 % |
| phone, old town | 766k / 213 | 628k / 221 | 0.01 % |
| phone, Yaowarat, night | 936k / 238 | 808k / 244 | 12.7 %, traffic and people |
| phone, Chiang Mai, night | 722k / 213 | 593k / 219 | 0.000 % |
| phone, Chiang Mai from the air | 627k / 177 | 493k / 184 | 0.5 % |
| phone, Isan | 365k / 207 | 351k / 208 | 0.000 % |

"Traffic" where the picture of the differences was looked at and only cars, people and insects stood in it.

**2. Rails, chairs and what stands in rooms stay out of the two wide shadow maps**, whose points are larger than those things are thick (`Mason.thin()`, `bulk` in
`js/th/houses/mason.js`). In the squares with full detail that is 44 to 51 of a hundred triangles. In a frame while driving it is little, because a wide map is
not made anew in each: near houses in shadow maps on the phone 20 -> 18k Chiang Mai, 20 -> 17k Hat Yai, 15 -> 13k Isan, 16k -> 16k old town; computer 52 -> 43k,
42 -> 36k, 28 -> 27k, 40 -> 39k. Pictures: Chiang Mai, Isan 0.000 %, on the phone 0.000 %.

**3. Rims inside tyres and the tape on cartons with another on top** are no longer built. No ray gets to them.

## Tried, and no help

- Leaving out everything no ray gets to: 5.7 (Isan) to 10.8 of a hundred (Chiang Mai) of the near houses, but spread over hundreds of lines, the largest with
  900 of 166,000 triangles. All of it together would be under one of a hundred of a frame.
- The backs of shelves against a wall and of bars in upper windows: taken out and put back. Two triangles each, and from inside a wall the shelf is see-through.
- Moving more of the near houses' work off the page's thread: there is nothing left on it that shows.

## Left, and whose it is

- Phones are still over 0.7 M in the towns. Largest now: ground, roadside, streets (Chiang Mai: 167k, 103k, 85k); near houses 81k, painted ones 71k.
- One program of the near houses is still made during play (about 30 ms, Isan, computer): the water's mirror turns the side of every material and three.js then makes
  a second program the first time it sees each of them there. That is the mirror's to solve.
- Bytes sent to the card: an earlier list from here was far too high (whole arrays counted for small writes). Mended; 45 to 220 MB on the phone for a whole way.

## Every task over 50 ms on three drives

`node tools/dev/fast/bench.cjs URL desk --ways tools/dev/houses/drives.json --secs 180 --only drive --tasks 80 [--names]` (ways: `tools/dev/houses/drives.mjs`).
Three minutes by car through each town, hands on the wheel as a player's. One run each. The profile itself makes tasks longer, so the count that matters is
the packed page without it:

| | Yaowarat | old town | Hat Yai |
| --- | --- | --- | --- |
| computer, packed: tasks over 50 ms (longest) | 19 (254) | 16 (148) | 8 (63) |
| computer, with names | 55 (246) | 16 (154) | 4 (99) |
| phone, with names | 26 (111) | 8 (147) | 3 (93) |
| computer, packed: ms middle / slowest hundredth | 14.1 / 30.6 | 11.6 / 28.9 | 11.5 / 25.4 |

By cause, from the runs with names (milliseconds of the task; what is in brackets is the share of the line named):

| what | where | tasks |
| --- | --- | --- |
| a floodlit shape is cut fine in one go, for each corner new small arrays | `js/lm/river/floodlit.js:39-68` | 195 (161), 162 (108), 112 (42) |
| pictures of 2048 x 2048 and 2048 x 4096 go to the card in one go | signs of the hand-made blocks (`tSign`, `js/hero/`): 42; ground of the palace (`tMap`, `js/lm/palace/`): 34; `js/lm/yaowarat/glyphs.js` (`tGlyph`): 73 | 142, 97, 64 |
| the palace's ground is blurred in one go | `js/lm/palace/ground.js:81, 117` | phone 82 (63) |
| steps of a model that are longer than a frame | `js/lm/bridges/bencha.js:440` (30), `:552` (30), `js/lm/bridges/figures.js:48` (16), `js/lm/lumphini/halls.js:385` (37), `ground.js:427` (23), `index.js:57` | 66, 74, 68; phone 14 tasks of 51 to 98 |
| last step of a block, signs of the pier | `js/hero/kit.js:750` (47), `js/lm/pho/tatien.js:11` by `js/hero/sign.js:278` (29 to 36) | 101, 66; phone 53 |
| a program is asked for its uniforms before it is ready | `js/upload.js:15` | phone 144 (92), 68 (33), 60 (22) |
| the plan of the free ground is read back from a canvas | `js/mod/people.js:394` (`getImageData`, 30 to 35) | 61, 62; phone 53 |
| words of all liveries are measured at once | `js/th/transit/text.js:228` (29) | 75 |
| what is solid in a place | `js/play/places.js:80`, `js/play/soup.js:16, 118` (16 to 18) | 68, 61, 91 |
| the sharpness changes: every buffer is made anew | `js/govern.js:32` to `js/engine.js:2744` | 246, 154, 133, 125, 88, 84, 74, 62, 56, 54 |
| memory is tidied up | the browser; 15 to 106 ms | about 8; phone 9, up to 147 |

The sharpness: nearly all of that time is spent waiting for the graphics process, which is software here. How long a real card takes nobody has measured.
The rest, some 25 tasks of 50 to 90 ms in Yaowarat with names, has no single cause: a heavy frame in which several parts have work, most of them between second
27 and 29, when the blocks at the river arrive. None of all these came from the near or the painted houses.

## Sheds on lanes

Of 17.6 million boxes in the country 3.5 million are under 30 m², and 20,000 of these have their middle on a lane; in Bangkok 7,100 of 525,000. Ten looked at on a
plan, with the streets: the seven from the middle of a lane bar it, none is part of a row. `js/aside.js` leaves them out now (`SHED`). On main streets 4,800 had their
middle on the carriageway; there the old rule holds: half are left out, the others stood within an arm's length of the kerb and are set back to it. Checked in three squares
of Bangkok and one of Chiang Mai: 390 of 170,476 houses gone, none moved, 106 neighbours look to another side. Some 5 ms more a square, in the worker.
Not caught: what stands between two carriageways, as the tin shed at Henri Dunant did (126 in all): a traffic island may well have a police box.
Seen in the game before and after: a soi in Thonburi and a fork in the north of Bangkok (`pairs.cjs soi fork`).
