# Speed of the trees and of the water's mirror: numbers

This machine has no graphics card: triangles, calls and dots are exact, times only compare. How it was counted: the page with `?still&live`, full
quality, 960 x 540, sixteen drawings averaged so that the shaking of the antialiasing is a whole round; the same picture twice then differs in 0
dots. "Dots" are those of 518,400 that differ by more than 6 / more than 24 of 255.

## The mirror (drawMirror(), lost(), Cell.pose() in js/engine.js), 28 December

Triangles and calls of the whole frame.

| Water, hour | Before | After | Dots |
| --- | --- | --- | --- |
| Lumphini's lake, from the edge, 10:00 | 4.09 M, 624 | 3.77 M, 560 | 76 / 0 |
| Lumphini's lake, from 25 m up, 10:00 | 3.84 M, 586 | 3.54 M, 526 | 0 / 0 |
| Lumphini's lake, from the edge, 20:30 | 4.43 M, 645 | 4.37 M, 642 | 0 / 0 |
| River below Wat Arun, looking east, 17:42 | 3.81 M, 596 | 3.37 M, 530 | 0 / 0 |
| River below Wat Arun, looking east, 20:30 | 4.12 M, 622 | 3.77 M, 593 | 5 / 0 |
| River, looking at Wat Arun, 20:30 | 3.30 M, 500 | 3.20 M, 495 | 0 / 0 |
| River further south (100.5135, 13.7270), 20:30 | 3.28 M, 609 | 3.21 M, 607 | 0 / 0 |
| Lumphini's lake, phone in full quality, 20:30 | 1.65 M, 265 | the same | 0 / 0 |

Left out for an eye less than 60 m up: wires, the far form of station halls (used from 420 m on, 220 on phones), roof slabs beyond 500 m, the
hand-made district, the stadium and Aphiwat station when they are more than 500 m away (2500 at night), and by day the far boxes. By day boxes beyond 1.2 km are the plain ones.

A canal between houses (100.5208, 13.7545, from 30 m up, three views, day and night): only cars differ. There the rule saves next to nothing.

Tried, and not kept:
- The far boxes and the lit stupas of Wat Pho left out at night: their lights are missing from the river (1440 and 816 dots over 24).
- The district left out at night from 500 m on: 57 to 74 dots over 24 in the lake. Its walls and its solids hide one another: either alone could go
  without a trace, both together not. Leaving things out one by one is not enough, the whole rule has to be tried.
- Small things by the bank left out (128,000 triangles): 124 dots over 24.

Not tried: rain, a mirror drawn every second frame on fast machines. The query for the water only says whether any of it shows, not how
much, so a sliver between trunks cannot be told from a whole lake.

## The same tree on every visit

Trees planted by hand (js/trees.js, plant()) had their seed from chance: tint, turn and whether they flower changed with every loading. Now it comes
from their place in the country. Phone, loaded twice: Lumphini 0 dots differ, Siam Square only the cars and the train.

## Grass and far crowns (js/land/plants.js, js/land/forest.js, js/land/survey.js), 28 December

Two changes, measured one after the other in the same page. First: the card is asked once for each square whether a single tuft or crown stands
there; bare squares are not drawn. Second: blades have three pieces instead of five from 2.6 m on and two from 5 m on (nearest ring only).
Triangles of the grass rings together, and of the whole frame.

| Place | Grass before | Bare squares left out | and fewer pieces | Frame before → after |
| --- | --- | --- | --- | --- |
| Khao Yai, phone | 69 k | 37 k | 34 k | 354 k → 320 k |
| Khao Yai, computer | 401 k | 299 k | 256 k | 1.51 M → 1.37 M |
| Patong, on the sand looking south, phone | 86 k | 86 k | 79 k | 451 k → 447 k |
| Patong, on the sand looking north, phone | 108 k | 34 k | 34 k | 496 k → 383 k |
| Stubble field (100.20, 14.35), phone | 119 k | 119 k | 103 k | 397 k → 380 k |
| Stubble field, computer | 498 k | 498 k | 421 k | 1.97 M → 1.90 M |

Far crowns at Patong looking north: 24,576 → 5,376 (the rest stood in the sea).

Dots that differ by more than 24: the same picture taken twice (wind, waves, people), against the picture without the bare squares: 814 / 840,
836 / 895, 356 / 461, 21 / 22, 534 / 538, 654 / 661. So leaving them out cannot be seen. The fewer pieces move edges by a dot (up to 3,291 dots of
518,400 at Khao Yai); looked at side by side, enlarged 2.5 times, no difference was found.

The pair from Khao Yai, before above and after below: docs/thailand/shots/trees-grass-pair.jpg.

The stubble field has nothing to leave out: a tuft stands in nearly every square.

Its own cost on this machine, in a frame that asks: 0.3 ms in the middle, 0.8 ms at most, for each of the two (grass, crowns). Standing still it
asks again every ten seconds, and otherwise when the ground, its cover or a road has changed.
