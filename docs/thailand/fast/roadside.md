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
- Checked: turning and running at up to 14 radians a second, 2.5 million times a thing in the picture, none missing (`tools/dev/roadside/turn.js`). Pairs of pictures as a phone: Ratchadamri
  by day no dot differs, Siam by day 0.1 %, at night 0.02 % by more than 12 of 255. Yaowarat at night in the game, looked at side by side: every sign is there.

## Milliseconds of the page

Walking through Bangkok on a computer all of this layer (with signs, wires and house worker's answers) takes about 0.25 ms a picture; the longest stretch 10.4 ms (pile.js `fill`, with a round of
the garbage collector in it), next `furnish` 8.0. As a phone, asked for 18 h: Bangkok 7.6 at most, a small town 8.0. The 36 ms of a rebuilt square was not seen in these
minutes; it is not proved gone.

## What did not pay

- Smaller runs in pile.js: a copy wastes some 8 triangles by rounding up to 16 (reckoned, not measured), 2 to 3 of 60 thousand, and a third size would be a draw call more.

## Who has the rest, on the phone (thousands of triangles, corner two by day)

Figures close by (`close #`, js/th/folk) 124; the solid parts of one hand-made quarter whose mesh is 5.8 km across and so is never out of the picture (`hero solids` @398,1264) 93, its walls 44;
Yaowarat's solids 52; boxes of the cells some 200 in ten draws; near houses 97; far decks 39 (the largest); birds 23. The stalls are 61.
