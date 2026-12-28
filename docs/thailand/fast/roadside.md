# Fast: what stands along the roads

Measured with `tools/dev/roadside/corners.sh` (three corners of Bangkok: Yaowarat side street, market lane, crossing; the order of the numbers below), `tools/dev/compare.cjs` and
`tools/dev/fast/bench.cjs --names --of 'th/roadside|th/houses|mod/signs|…'` (new: every function of these files, milliseconds a picture and the longest stretch). 28 December.

## Triangles and calls of a whole picture

| | before | after |
|---|---|---|
| phone, 14 h | 1.29 M / 242, 1.41 / 224, 1.42 / 228 | 1.29 / 238, 1.29 / 213, 1.27 / 203 |
| phone, 21 h | 1.38 / 256, 1.46 / 218, 1.54 / 239 | 1.20 / 250, 1.26 / 205, 1.34 / 218 |
| computer, 14 h | 2.33 / 299, 2.12 / 287, 2.23 / 373 (this one of an earlier run) | 2.22 / 297, 1.97 / 279, 2.17 / 366 |

People and cars come and go, so a single number wavers by some 0.05 M. The computer is within the limits (3 M / 500) at these corners; **the phone is not (0.7 M / 200)**.

## Done

- `within()` in js/sector.js: whoever knows how far the eye moves before a list is made anew, and how large a thing is, asks with that slack. Before, everything within 60 m counted
  as in the picture, behind one's back too, and that is where the full models stand. Used by the stalls and poles (pile.js), what hangs on houses (props.js) and the parts of the
  hand-made quarters (hero/pool.js). Roadside itself, phone: 77, 91 thousand triangles -> 61, 57; computer 179, 232, 238 -> 148, 193, 173.
- js/afield.js: long lists of copies that never change. The 3,600 or so shop signs of Bangkok and the signs of Yaowarat went to the card whole in every picture (36 + 52 thousand triangles,
  the first twice at night). Now only those that are ahead, larger than a third of a dot, and seen from the front of their wall.
- js/pack.js: many kinds of props in one draw call. The 27 kinds of things on houses (air conditioners, awnings, tanks, goods outside the shops) were a call each and another for most
  in every map of the sun; so were the 13 kinds on roofs. Now one each, by the way of pile.js: models in a texture, runs of 16 triangles. Coarse maps of the sun and the river's mirror
  take only the first, large part of the list, as before. A new kind costs no call: `new Props({ ..., pack, tag })`. Three places in the evening on a computer, before and after, in
  `roadside-evening.jpg`: 420 -> 393, 376 -> 333, 291 -> 252 calls; 2.57 -> 2.50, 2.36 -> 2.20, 2.01 -> 1.88 M. Longest stretch of filling these lists 6.4 -> 3.1 ms.
- Checked: turning and running at up to 14 radians a second, 2.5 million times a thing in the picture, none missing (`tools/dev/roadside/turn.js`). Pairs of pictures as a phone: Ratchadamri
  by day no dot differs, Siam by day 0.1 %, at night 0.02 % by more than 12 of 255. Yaowarat at night in the game, looked at side by side: every sign is there.

## The same walk through Siam (`bench.cjs --only bangkok,walk --secs 40`, counted at the card's door, old and new in turn, both with everything of the others)

| | before | after |
|---|---|---|
| phone, middle of a minute | 1.38, 1.38 M; 306, 308 calls | 1.32, 1.33 M; 295, 290 calls |
| computer (one run each) | 2.75 M; 435 calls | 2.64 M; 417 calls |

Milliseconds: 11.0, 9.3 before, 10.3, 9.3 after: no difference to be seen. The slowest hundredth on the phone 23.1, 18.8 before, 24.4, 22.4 after: perhaps a little worse, perhaps
the machine; to be measured again.

## Small parts and street furniture of the hand-made quarters (js/hero/pool.js, js/hero/furniture.js; 28 December, second round)

- js/hero/pool.js: 128 kinds of small parts, 53 of them in sight at the start, were a call each. Now one call. Nothing there ever moves, so models and rows lie in two textures, written once, and on
  the way only a list "these twelve triangles, for that row" goes to the card: 16 bytes an entry. The two plain shapes that throw the shadows stay a call each. Same copies, same triangles in the
  list of kinds (14,938 and 384,872 at one spot, before and after).
- js/hero/furniture.js: 34 kinds of street furniture in two packs (js/pack.js), one for the small fittings that are listed anew every few steps.
- The walk through Siam as a phone, old and new in turn, three runs each (`bench.cjs --only bangkok,walk --secs 40`):

| | before | after |
|---|---|---|
| calls, middle | 286, 292, 284 | 241, 244, 244 |
| triangles, M | 1.33, 1.31, 1.28 | 1.34, 1.34, 1.34 |
| ms a frame, middle | 10, 8.6, 9.1 | 9, 9, 9.1 |
| ms, slowest hundredth | 23.4, 18.3, 20.4 | 21.3, 18.7, 20.6 |

  So: 45 calls less, some 2 % more triangles (a model is cut into runs of 12 or 16, the last one is filled up), and no difference in time that this machine can show. What a real phone's
  driver says to 45 calls less, and to reading corners from a texture instead of a buffer, nobody has measured.
- By `tools/dev/walk/calls.cjs`: the 70 orders of "small things of the hero blocks" are 3 now; 236 in all.
- Pairs as a phone against th/next: Siam at night 0.004 % of the dots differ by more than 12, Siam Square 0.14 % (a train, people), Chit Lom from above: only cars and people.

## Milliseconds of the page

Walking through Bangkok on a computer all of this layer (with signs, wires and house worker's answers) takes about 0.25 ms a picture; the longest stretch 10.4 ms (pile.js `fill`, with a round of
the garbage collector in it), next `furnish` 8.0. As a phone, asked for 18 h: Bangkok 7.6 at most, a small town 8.0. The 36 ms of a rebuilt square was not seen in these
minutes; it is not proved gone.

An evening in a minute (Nan as a phone, walking, the hour runs from 17 to 22 in 50 s, shops and stands shut all along the way; `bench.cjs --only nan,walk --names --of 'th/houses|th/roadside|mod/signs'
--js` with a clock that sets the hour): the longest stretch of this layer 9.9 ms (stands lighting up and shutting), of the near houses 9.2, of the goods outside the shops 7.7; a frame 0.11 ms in the
middle. The 36 ms of the rebuilt square do not come any more. One run. Do not look for such things with play.js: its still page lets near.js choose 400 times a picture, which looks like 95 ms.

## What did not pay

- Leaving out every sign seen from behind: boards that stand free are two signs back to back, and their edges grew thinner by day at Siam Square. Now only where the edge is
  thinner than a dot.
- Smaller runs in pile.js: a copy wastes some 8 triangles by rounding up to 16 (reckoned, not measured), 2 to 3 of 60 thousand, and a third size would be a draw call more.

## Who has the rest, on the phone (thousands of triangles, corner two by day)

Figures close by (`close #`, js/th/folk) 124; the solid parts of one hand-made quarter whose mesh is 5.8 km across and so is never out of the picture (`hero solids` @398,1264) 93, its walls 44;
Yaowarat's solids 52; boxes of the cells some 200 in ten draws; near houses 97; far decks 39 (the largest); birds 23. The stalls are 61.

**(calls.cjs reads three.js's own count, which takes shapes drawn in stretches for whole: triangles by it are too many. tools/dev/fast/hidden.cjs counts what the card is really given.)**

Calls, of 236 (calls.cjs): the squares of the city, the far city and the walls of the hero blocks (engine.js `add`) 89, traffic 21, ground and banks 13, railway 19, passes over the whole picture 10 to 15,
transit 10. The limit of 200 is out of reach without the first of these. All that stands along the roads is 2 calls and 29 thousand triangles there.
The trees of Lumphini Park have other shades of green each time the page is opened: pairs of pictures there say nothing.

## What stands behind the houses (28 December)

Asked for: the street in Siam from 1.34 M triangles under 0.9 M. **Not reached: 1.06 M.**

1. `js/behind.js`: from the eye the fronts of the hand-made blocks make a skyline, for every picture anew: how steeply one must look up, in each direction, to see over what stands nearer than so
   many metres. What lies lower and farther is not drawn: stretches (js/stretch.js), tiles of houses (js/boxes.js), whole cells, far quarters, shores. Never late, for it belongs to the very picture; not
   for shadows and mirrors. A front counts only from the side it is drawn from, only if it stands on the ground, and at its ends only if the next one goes on.
2. js/coarse.js `inPlace`: the triangles of lighter copies lie in the order of their place. A stretch strewn over a whole block is never out of sight.
3. js/engine.js `shareOut`: shapes over 900 m wide, in which the eye always stands, are drawn from their lighter copy where they are far. Phones leave out detail under two dots instead of 1.15:
   nothing changes nearer than some 200 m.

`tools/dev/fast/hidden.cjs`, phone, four places on Rama I Road, thousands of triangles in the picture's pass:

| | before | after | of these seen |
|---|---|---|---|
| Siam Center's hall | not measured | 996 | 395 |
| 460,106 | not measured | 1074 | 469 |
| 564,87 | 1103 | 974 | 389 |
| 1007,4 | 1115 | 945 | 528 |

By kind, before and after (middle of four, two of the places were others before): ground 113, 31; solids 87, 49; walls 82, 57; boxes of cells 54, 51; far boxes 33, 31; cell shapes 25, 24. What is left and hardly
seen: far halls of the railway 19 (0 seen), water queries and sheets 42, cars far off 35 (18), tree cards 56 (9), things on roofs 20 (6). Even with all of that gone it would be some 0.9.

By distance, of what is drawn in stretches (solids, walls, ground; thousands drawn, seen): 0-60 m 9, 4; 60-200 m 18, 4; 200-600 m 36, 2; beyond 74, 1.

Walking (`bench.cjs --only bangkok,walk --secs 40 --rung 0`, against th/next 4de301007, in turn; before the last saving in time below):

| | without | with |
|---|---|---|
| triangles, M | 1.34, 1.36, 1.30 | 1.04, 1.08, 1.06 |
| calls | 254, 252, 252 | 242, 236, 240 |
| ms a frame, middle | 8.8, 10.2, 8.9 | 9.4, 10.5, 9.7 |
| ms, slowest hundredth | 18.6, 21.6, 17.1 | 19.1, 22.7, 17.5 |

**It costs the page time**: 0.3 to 0.8 ms a frame here. After these runs `hides` went from 0.64 to 0.35 ms; all of js/behind.js and the tests in js/stretch.js together are some 0.7 ms. Whether a phone's card gains
more by 0.28 M triangles less than its processor loses, nobody has measured. `behind.on = false` turns the skyline off.

Is anything missing? `tools/dev/fast/veil.cjs` stops the clock while somebody walks and draws the same moment with and without: 0.000 % of the dots at 14 moments in Siam, 3 in Yaowarat in the evening, and 9 more after the
last change; on a computer (2) no more than the drawing wavers by itself. It found what counting had not at first: fronts counted from their wrong side, and shops missing behind the hall of Siam Center.
`tools/test/behind.mjs` asks the same of made-up towns. Pairs against th/next, two in Siam and two from the air: only cars and people differ. The change to a lighter copy was not watched in motion.

Yaowarat at eye level, one place, by day: 902 thousand, 196 calls, 197 thousand seen; the skyline takes away only 17. The rows there are ordinary houses, not hand-made fronts: 155 thousand triangles of boxes drawn, 2 seen.
**Next, if wanted**: the ordinary houses of the squares nearby as fronts too. Their boxes are upright walls from the ground up, but on foot js/th/houses/near.js puts others in their place, with passages one can look through; those must not count.
