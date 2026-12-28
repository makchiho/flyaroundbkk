# Played: animals in traffic, and five stories

Played with real key events (computer, 768x432) and real touches (emulated iPhone 14, on its side) through `tools/dev/animals/live.cjs`; the robot of the
missions says where to go, the keys and thumbs go down for real. Where the robot was lifted on, that stretch counts as not played.
How bad: 1 stops or looks broken, 2 disturbs, 3 small.

## Out of the way

`node tools/test/dodge.mjs`: 1,000 passes for each of 17 kinds, five vehicles, 20 to 160 km/h, from every side, in bends, in reverse, beside walls.
**Before: 4 to 15 of 100 dogs, cats and hens were hit, about 70 of 100 small birds, and every buffalo, cow and elephant (they only looked up).
Now: none of 17,000.** None in a wall, none leaps, and all but 17 are home again 40 seconds later (13 egrets, two deer, a pigeon and a myna were not).

| story | computer | phone |
| --- | --- | --- |
| east/elephants | first word to card | first word to card |
| side/surin | first word to card | first word to card |
| side/chachoengsao | first word to card; lifted from a wall on the way to the river | the same |
| side/bangpu | first word to card | first word to card; lifted once on the pier |
| side/chumphon | first word to card | first word to card (the flight with the autopilot) |

| what | fault | bad | state |
| --- | --- | --- | --- |
| all animals | hit by vehicles, see above | 1 | mended (`life.js`, `index.js`), test `dodge.mjs` |
| side/surin, the walk | the engine knew no elephant to walk with: the player waited for ever | 1 | mended (`world.js`), test in `missions.mjs` |
| side/surin, the river | the way ended in a dry field, 677 m from any water | 1 | mended: along a field to the real stream |
| side/surin, the end | "a very large splash", and no elephant to be seen | 2 | mended: she bathes, the two stand on the bank |
| side/surin, given up | the elephant would have vanished beside the player | 2 | mended: she stays and grazes |
| every scene | a story's own people were left out of the picture between the lens and the player | 1 | mended by `people` at the same time |
| every scene | passers-by put by hand (`js/th/folk`) stood among those who talk | 2 | mended (`folk/index.js`, `mod/people.js`) |
| east/elephants, the gate | they talked in the middle of the road, a scooter drove through | 2 | mended: on the shoulder |
| east/elephants, the end | the back of her head for three lines | 2 | mended: from in front |
| east/elephants | "at Night" in full sunlight | 3 | mended: at sunset |
| side/chachoengsao | the temple is a row of sheds on the map | 3 | left: no new places |
| card, phone on its side | with a stamp and a radio station the card is longer than the screen: "Go on" cannot be seen (`animals-hud.jpg`, top left) | 1 | `hud` |
| scenes, phone | the little map stays in the picture, half behind the black bar | 2 | `hud` |
| driving, phone | the dial of the radio lies over the name of the street | 2 | `hud` |
| card, phone | the money lies over the camera button | 3 | `hud` |

