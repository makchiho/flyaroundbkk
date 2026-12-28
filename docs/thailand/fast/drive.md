# Fast: the traffic

Before = 8be54fad2, after = this branch. Milliseconds of JavaScript a picture, in this machine's Chromium, no other program running. The page is the
unpacked one (`tools/dev/drive/ms.cjs`); the packed page has not been measured, nor has a real phone.

| traffic alone | before: middle / hundredth / worst | after |
|---|---|---|
| Siam 18:00 on foot | 4.2 / 9.5 / 11.7 | 1.8-2.0 / 3.8-3.9 / 10-14 (two runs) |
| lens west at 80 km/h from Pathum Wan, 4000 pictures | 2.6-3.6 / 9.5-15.3 / 41-52 (two runs) | 1.3-1.4 / 5.6-5.8 / 11-17 (two runs) |
| the same: pictures with more than 8 ms of traffic | 96 and 640 | 11 and 12 |
| country road, the same speed, 2400 pictures (one run) | 0.5 / 5.9 / 16.8 | 0.2 / 1.5 / 7.7 |
| phone settings, processor slowed four times, on foot (one run) | 6.4 / 16.2 / 30 | 3.9 / 10.5 / 11 |
| phone settings, slowed four times, driving (one run) | 9.8 / 34.6 / 54 | 4.5 / 11.3 / 15 |

The two "before" runs at 80 km/h lie far apart: the machine wavers. Between runs of the same state differences under a fifth say nothing.
Everything the page does itself, Siam on foot: 11.6 -> 7.7-8.0 in the middle, still above the 4 ms of FAST.md. On the slowed phone settings 31 -> 26:
the traffic is a sixth of that, the rest is not the traffic's.

One step of the traffic in Node (`tools/dev/drive/ms-sim.mjs`): 2.4-2.7 -> 0.6 in the middle; along Rama I 3.4 -> 0.9.

## What did it

- Every vehicle has all its fields from birth. Fields added later made the browser keep vehicles as slow tables, with garbage for every number written.
- No closures, `Math.hypot`, or walks over a Set in the loops that run for every vehicle.
- Parked cars are looked through again after 12 m, not all 2282 in every picture; what may be hit is gathered once a step.
- Streets come in bit by bit, 2 ms a picture: ways, then crossings, then closings, then parked cars. The crossings are tied once for all squares that came
  together. After a jump all at once, as before.
- What stands along the expressways (up to 20 ms a square) is laid out 2 ms at a time.

## Does it look the same

- The drive: `ms-sim.mjs` prints a sum of where everybody stands at the end. It is the same number before and after, three seeds, on foot and along Rama I.
- Pictures (`tools/dev/compare.cjs`, phone): Siam street day and night differ by 0.03 and 0.05 of 255. From the air at the expressway other cars stand there,
  drawn by chance. These views hold few cars; the pairs with a full street at the wheel, and on a computer, are still to be taken.

## Triangles and calls (`tools/dev/drive/tris.cjs`, Siam 18:00, one view)

Computer: vehicles 25 calls of 645, 0.20 M of 7.2 M triangles. Phone settings: 17 of 456, 0.05 M of 4.2 M. The lights' and shadows' own calls are not in this
count. The models were left as they are: the picture is over its limits by other things.

## Did not help, or not done

- Positions of the parked cars in a flat list: no more than the wavering.
- Tying crossings together takes 3-5 ms, once 13, and cannot be cut in pieces yet. A step now and then takes 5-10 ms, once 22; the cause is not found.
