# Played: trees on the move, and six stories of the north-east

How bad: 1 stops one or looks broken, 2 disturbs, 3 small. "Phone" is an iPhone 14, emulated, with real touches; "computer" real keys.

| Where | What was done | What was wrong | How bad | Now |
|---|---|---|---|---|
| Everywhere, small bridges of lanes and paths (seen in Maha Sarakham at 293900,274316) | rode over one, phone | the bridge was only drawn: one fell through it into the canal | 1 | mended (`js/worker.js`), test in `worker.mjs` |
| All stories with a thing in the hand or a load, phones and Windows | side/sakon, phone | lamps, gold, cloth and glass on these things were dull clay: the great star did not shine | 1 | mended (`things.js`), test in `missions.mjs` |
| side/buengkan, the picture at the end | phone | it could not be taken on glass, the story never ended | 1 | mended; the camera button of the interface counts as well; test |
| side/nakhonphanom, the beginning | phone, slow line | a minute of black, then in the bushes on the bank, and one swam to the raft | 1 | waits longer for the raft (`world.js`); seen again: begins on the raft |
| Fallen motorbikes, everywhere (seen in side/chaiyaphum) | fell off, phone | the bike climbed its own side into the sky and shut the road | 1 | mended (`vehicles.js`), test in `shunt.mjs` |
| betong-square, samila-mermaid | went there | an error in every picture | 1 | mended (`people.js`) |
| Stories with a feast (side/loei) | robot, computer | a long curtain, the story spoke behind it | 2 | mended, test |
| side/loei, the parade | robot, then phone | nobody walked in the parade one was asked to walk in | 2 | mended: with the ghosts and back, with words on the way |
| side/chaiyaphum, the hat | phone | the hat flew off faster than one learns to ride; the end was words from nowhere | 2 | mended: a slower hat, and it is handed back face to face; seen |
| All scenes, phone | | the small map under the film bar | 3 | mended |
| side/sakon, resumed at "Get out" after a reload | phone | the star is no longer on the pick-up | 3 | open |
| side/loei | phone | red paint is put on without brush or mask in the hands | 3 | open |
| All vehicles set down on a slope from afar (seen in side/chaiyaphum taken up again; a scooter in the test went half a kilometre) | reload, phone | dropped on to the slope before the fine ground was there, it rolled off by itself while the player waited | 1 | mended (`wheels.js`: braked until the first touch of a pedal), test in `drive.mjs` |
| side/buengkan, taken up again on the rock | reload, phone | one stood on the nearest highway instead | 1 | mended (`world.js`) |
| side/nakhonphanom after side/loei | left one story for the other, phone | the feast of Loei put its afternoon back into the night of the lamps | 2 | mended (`evening.js`), test `feast-hour.mjs` |
| side/nakhonphanom, all stories that look for something from a vehicle | got out in the middle of the river and swam off, phone | nobody said where the boat was | 2 | mended: "Back to the long-tail boat" and its mark; test in `missions.mjs` |
| Failing in any story | rammed the star till it broke, phone | the words lay across the way and "Free again" | 2 | mended (`play.css`), test in `missions.mjs` |
| Boarding a long-tail boat | `ride-page.mjs` | for one picture the player is not there, 7.7 m off | 3 | for `drive`; the same in th/next without my changes |
| The card at the end of a story, phone | | the money lies over the camera button | 3 | for `hud` |

## Trees on the move

| What | How | Found |
|---|---|---|
| Does the wood keep up? | 60 s each at up to 90 km/h and in flight at 108 km/h, avenue Chiang Mai to Lamphun, Khao Yai, rubber in Trang; the page in real time without drawing | single trees always stood complete to 650 m (computer) and 450 m (phone); no task over 50 ms on the phone |
| Do they change shape or pop up? | film, a picture every 0.2 s, computer, light level | no; a banana plant 5 m from the road looks angular in passing (3) |
| Does the figure get round a trunk? | walked straight at 26 trunks from 4 to 9 m, Khao Yai and Trang | past every one within 3.3 s, an arm's breadth from the bark; 16 runs of 45 m without a stop |
| Does the car hang in one? | rammed four trunks 0 to 1 m off the middle, nobody steering | slides off, or is free again within 5 s |

The avenue is heavy: 3.3 M triangles at the most on the computer (limit 3), 1.08 M on the phone (0.7); the middle is within.

## Not played yet

- The six stories from beginning to end on the computer with keys (only the beginning of side/loei and its skipping).
- Leaving a story half-way through the menu, another tab for a minute, standing still for five.
- Driving and flying through forest on the phone by eye; there only measured.
