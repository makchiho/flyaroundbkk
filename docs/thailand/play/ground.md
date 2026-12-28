# Played: the ground

How: `tools/dev/ground/roads.mjs` lays every road on the disk (259,000 km) and looks for steps, slopes and water. `tools/dev/ground/robot.js` drives (along the road, then across country), sinks, swims, falls out
of the air and runs in the whole game without a picture, three side by side; its list comes from `places.mjs`, famous places and stories first. It sees numbers, not pictures. By hand with keys: nothing yet.

| What | How bad | State |
| --- | --- | --- |
| A step of 30 cm to 6 m straight across the road, 5,030 of them, on motorways too: every one where two squares of 5 km meet | 1 | mended, `js/meets.js`; 191 tiles laid again: 319 steps before, 0 now; test `meets.mjs` |
| A car that sinks where no road is near is set back into the same water for ever | 1 | mended, `js/play/bank.js`; test `sunk.mjs` |
| Sunk soon after a jump: set back to where one drove before the jump | 1 | mended, `js/play/drive.js`; read in the code, not seen |
| A swimmer square against a drowned trunk, a pile or a raft hangs there | 2 | mended, `js/play/walk.js`; test in `walk.mjs` |
| 3,900 pieces of road steeper than 3 in 10, nearly all lanes in the hills | 3 | open |
| Small lanes under water, by up to 74 cm: 23 points in the ten squares that had any | 2 | mended, `js/roadbed.js`: a road without a bridge lies on a low dam; 0 now, same ten squares; not seen in a picture |

## The robot, 60 of 5,000 places (all of them famous ones)

Nobody under the ground, nobody through it out of the air, no ground that came after the wheels (files from the disk, not over a phone's network).
Stuck for good, neither gas nor reverse: 8 places, mostly between walls, trunks and other cars; the game frees them after 5 seconds.

## Not looked at

Water edges and fields that change shape while one drives past or flies low; the drawn land against the solid one; quays higher than two metres; phones.
