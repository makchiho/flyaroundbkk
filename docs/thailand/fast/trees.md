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
