# Played: the ground

How: `tools/dev/ground/roads.mjs` lays every road on the disk (259,000 km) and looks for steps, slopes and water. `tools/dev/ground/robot.js` drives (along the road, then across country), sinks, swims, falls out
of the air and runs in the whole game without a picture, three side by side; its list comes from `places.mjs`, famous places and stories first. It sees numbers, not pictures. By hand with keys: nothing yet.

| What | How bad | State |
| --- | --- | --- |
| A step of 30 cm to 6 m straight across the road, 5,030 of them, on motorways too: every one where two squares of 5 km meet | 1 | mended, `js/meets.js`; whole country laid again: 0; seen in a picture at the highest; test `meets.mjs` |
| A car that sinks where no road is near is set back into the same water for ever | 1 | mended, `js/play/bank.js`; test `sunk.mjs` |
| Sunk soon after a jump: set back to where one drove before the jump | 1 | mended, `js/play/drive.js`; read in the code, not seen |
| A swimmer square against a drowned trunk, a pile or a raft hangs there | 2 | mended, `js/play/walk.js`; test in `walk.mjs` |
| 3,950 pieces of road steeper than 3 in 10, nearly all lanes in the hills, some of them walls where the map's points lie close together on a cliff | 3 | open |
| Where two pieces of road meet the width jumps by a hand's breadth or a metre | 3 | open |
| Small lanes under water, by up to 74 cm, or wet on the side towards a lake they lie lower than | 2 | mended, `js/roadbed.js`: a low dam with ramps; whole country: 0; one dam seen in a picture |

## The robot, 60 of 5,000 places (all of them famous ones)

Nobody under the ground, nobody through it out of the air, no ground that came after the wheels (files from the disk, not over a phone's network).
Stuck for good, neither gas nor reverse: 8 places, mostly between walls, trunks and other cars; the game frees them after 5 seconds.

## Not looked at

How it looks when plants, trees and fields come up at speed (the heights and the map are known: `ahead.js`, at 160 km/h by car and 306 km/h in 50 m nothing within 240 m of the eye moves by 30 cm, files from the disk); the drawn land against the solid one; quays higher than two metres; phones.
