# animals: what they cost

Tool: `tools/dev/animals/cost.js` (in the page kept open by `tools/dev/animals/stay.cjs`): milliseconds of `update()` in `js/th/animals/index.js`, a sixtieth of a
second at a time over 15 s of the common clock, the card left out. **see**: the camera on them; **away**: turned round on the same spot; **come**: from 400 m away at
50 km/h. The same course every time. 4 slow cores without a graphics card, other work on them; a phone is only imitated (its page, not its processor). The workshop page,
not the packed one: the packed page has no way in for the tool.
Before: one run on the computer, two on the phone (their mean). After: the middle of three runs on the computer, the mean of two on the phone.

## Milliseconds a frame: mean / slowest hundredth / slowest

| page | where | see before | see after | away before | away after | come before | come after |
| --- | --- | --- | --- | --- | --- | --- | --- |
| computer | Sam Yot, 33 macaques | 1.55 / 2.5 / 2.9 | 0.87 / 1.8 / 2.4 | 1.45 / 2.2 / 3.7 | 0.24 / 0.8 / 1.5 | 1.06 / 3.8 / 7.1 | 0.65 / 2.5 / 4.4 |
| computer | wallow of Suphan Buri | 1.35 / 2.5 / 5.2 | 0.89 / 2.3 / 3.9 | 1.29 / 2.5 / 4.8 | 0.55 / 2.9 / 6.3 | 1.71 / 4.1 / 7.0 | 1.19 / 2.6 / 7.8 |
| computer | field beside it | 0.51 / 1.2 / 1.7 | 0.31 / 1.2 / 2.2 | 0.38 / 0.8 / 1.5 | 0.18 / 0.8 / 1.5 | 1.25 / 3.5 / 7.1 | 0.74 / 2.3 / 5.6 |
| computer | bats of Chong Phran, dusk | 0.43 / 1.1 / 2.7 | 0.21 / 1.0 / 1.5 | 0.40 / 1.2 / 8.5 | 0.24 / 1.0 / 5.1 | 1.34 / 4.5 / 12.7 | 0.82 / 2.9 / 10.3 |
| computer | Trang, town | 0.25 / 0.9 / 1.2 | 0.15 / 0.7 / 1.0 | 0.24 / 0.7 / 4.1 | 0.18 / 0.6 / 1.0 | 0.90 / 4.0 / 9.3 | 0.63 / 3.0 / 7.8 |
| computer | Siam | 0.22 / 1.8 / 3.8 | 0.15 / 1.5 / 2.2 | 0.18 / 1.7 / 2.1 | 0.12 / 1.4 / 1.7 | 0.26 / 2.0 / 3.8 | 0.17 / 1.5 / 4.6 |
| phone | Sam Yot | 0.75 / 2.3 / 3.1 | 0.24 / 1.2 / 2.3 | 0.67 / 2.0 / 3.0 | 0.11 / 0.9 / 1.9 | 0.47 / 2.1 / 7.4 | 0.30 / 1.4 / 4.0 |
| phone | wallow | 0.51 / 3.3 / 8.0 | 0.33 / 1.4 / 2.1 | 0.44 / 2.3 / 5.3 | 0.19 / 1.0 / 1.6 | 0.62 / 2.1 / 6.9 | 0.51 / 1.5 / 5.1 |
| phone | bats | 0.21 / 1.7 / 2.6 | 0.14 / 1.3 / 4.5 | 0.18 / 1.5 / 5.3 | 0.10 / 0.9 / 1.5 | 0.49 / 2.7 / 5.6 | 0.40 / 1.7 / 8.7 |
| phone | Siam | 0.15 / 2.3 / 6.8 | 0.10 / 1.2 / 1.7 | 0.11 / 1.5 / 4.3 | 0.08 / 1.2 / 2.2 | 0.16 / 1.6 / 6.0 | 0.11 / 1.1 / 2.1 |

Nothing of ours came near 50 ms, before or after: the slowest single frame of all runs was 12.7 ms before and 10.3 after. The slowest frames did not get faster everywhere
(wallow, Siam, bats on the phone): single frames on a busy machine, and the search for a herd's places, see the second step.

All three runs after, computer:

| where | | 1 | 2 | 3 |
| --- | --- | --- | --- | --- |
| samyot | see | 0.872 / 1.8 / 2.2 | 0.876 / 1.9 / 2.4 | 0.841 / 1.7 / 2.6 |
| samyot | away | 0.232 / 0.8 / 1.2 | 0.235 / 0.8 / 1.8 | 0.255 / 0.9 / 1.5 |
| samyot | come | 0.650 / 2.5 / 4.4 | 0.647 / 2.3 / 6.2 | 0.671 / 2.5 / 3.3 |
| siam | see | 0.142 / 1.5 / 4.6 | 0.156 / 1.6 / 2.2 | 0.147 / 1.4 / 2.0 |
| siam | away | 0.118 / 1.4 / 1.7 | 0.117 / 1.3 / 1.5 | 0.122 / 1.4 / 1.8 |
| siam | come | 0.169 / 1.5 / 5.4 | 0.171 / 1.5 / 3.3 | 0.175 / 1.6 / 4.6 |
| wallow | see | 0.885 / 2.3 / 6.3 | 0.875 / 2.3 / 3.8 | 0.903 / 2.4 / 3.9 |
| wallow | away | 0.545 / 3.1 / 6.3 | 0.592 / 2.9 / 8.3 | 0.549 / 1.5 / 6.2 |
| wallow | come | 1.186 / 2.5 / 7.8 | 1.192 / 2.9 / 6.5 | 1.209 / 2.6 / 9.8 |
| bats | see | 0.209 / 1.0 / 1.4 | 0.204 / 1.0 / 2.3 | 0.206 / 0.9 / 1.5 |
| bats | away | 0.238 / 1.0 / 4.2 | 0.236 / 1.5 / 5.1 | 0.242 / 1.0 / 5.2 |
| bats | come | 0.811 / 2.7 / 8.5 | 0.864 / 3.2 / 11.3 | 0.815 / 2.9 / 10.3 |
| trang | see | 0.151 / 0.7 / 1.0 | 0.152 / 0.7 / 1.0 | 0.154 / 0.8 / 1.3 |
| trang | away | 0.182 / 0.6 / 0.9 | 0.198 / 0.8 / 1.0 | 0.178 / 0.6 / 1.1 |
| trang | come | 0.620 / 2.3 / 9.8 | 0.636 / 3.0 / 6.9 | 0.634 / 3.3 / 7.8 |
| field | see | 0.311 / 1.2 / 2.2 | 0.314 / 1.2 / 2.2 | 0.339 / 1.4 / 2.7 |
| field | away | 0.170 / 0.7 / 1.5 | 0.181 / 0.8 / 1.2 | 0.201 / 0.9 / 2.1 |
| field | come | 0.688 / 2.0 / 5.8 | 0.809 / 2.8 / 5.6 | 0.738 / 2.3 / 4.8 |

Cross-check with `tools/dev/fast/bench.cjs phone --only nan,walk --names` (after, unpacked, one run): of 9.1 ms a frame of the whole page no function of `js/th/animals` is among the forty dearest, the last of which takes 0.30 ms.

## Triangles, calls, programs, memory

| page | where | triangles / calls before | after |
| --- | --- | --- | --- |
| computer | Sam Yot, see | 31,900 / 12 | 27,700 / 11 |
| computer | Sam Yot, away | 8,100 / 5 | 1,100 / 1 |
| computer | wallow, see | 48,600 / 9 | 47,800 / 9 |
| computer | wallow, away | 8,700 / 6 | 5,700 / 2 |
| computer | bats, their ribbon out of the picture | 37,200 / 6 | 1,200 / 4 |
| computer | bats, their ribbon in the picture | 37,000 / 2 | 37,000 / 2 |
| phone | Sam Yot, see | 13,900 / 7 | 10,800 / 5 |
| phone | Sam Yot, away | 4,400 / 5 | 200 / 1 |

- Shader programs of the whole page, phone: Sam Yot 119 → 115, wallow 117 → 110, bats 116 → 111, Siam 176 → 168.
- Shapes and lists in memory: computer 3.5 → 3.2 MB, phone 0.8 → 0.3 MB at the same two places (one look eight seconds after arriving; whoever comes into the picture brings his shape).

## What was done

1. Who is out of the picture, his shadow too, thinks ten times a second instead of sixty, and is neither posed nor drawn.
2. A shadow keeps its animal in the list only where it can fall into the picture. Before, everybody within 25 m was posed for it, all round.
3. Birds, bats, fish, glows: not worked out and not listed when out of the picture. The ribbon of bats (36,000 triangles) is drawn only when some of it is to be seen.
4. The ground under an animal that rests is asked for every half second, under a foot that stands every 21st frame.
5. A herd out of reach is not looked at again until the eye has gone as far as it would take. Squares all known are not gone through again within 16 m.
6. The cars are asked for only when an animal is near enough to mind them, and each animal leaves out those that are too far off at once.
7. One herd a frame looks for its places, not two (since the second step: 1.2 ms a frame).
8. The program of the shadow sheet is made ready beforehand like all others. It was made in the middle of the frame in which the first animal came, and its shadow came one picture late.
9. Programs of glows, fish, spray and crumbs only when there is the first of them.

## Nobody can say which is which

`tools/dev/animals/pair.js` sets the common clock, lets 150 frames go by and draws; once more with the camera turned away for the last second and a half and turned back in the last
frame. Left before, right after, all of the kind "just turned round": `animals-computer.jpg` (Sam Yot 9.00, wallow 13.00), `animals-evening.jpg` (ribbon of bats at Chong Phran 18.35,
wallow 18.36 with the buffaloes gone to the far field), `animals-phone.jpg`. Every macaque, buffalo, egret and the ribbon stand in the same place in the same pose. Pixels that differ: 0.00 to 0.09 % at
the wallow, the bats, Siam and on the phone; 0.2 % at the wallow at dusk, 0.7 % in the field, 1.3 to 1.6 % at Sam Yot. Those are a tree that came later, people, cars, falling leaves and the
single fireflies of `js/sky/drift.js`: they go by the real clock.
`tools/test/animals.mjs` compares every bird, too: all those in the picture fly exactly as they did without the rule, and nobody is missing.

## Second step: on foot, and the herd that comes in

Tool: `tools/dev/walk/ingame.mjs` with `minute.js` (the page in Node on a card that draws nothing), at 17.00, 20 s of play on foot, with the profile of the processor; all that is under
`js/th/animals`, milliseconds a picture. **Before** is the state before the first step. One run each on a busy machine: 0.05 more or less says nothing.

| where | before | after |
| --- | --- | --- |
| Siam | 2.24 | 0.76 |
| Yaowarat | 2.24 | 0.64 |
| flower market, Chiang Mai | 1.88 | 0.37 |
| fields and village by Suphan Buri | 0.08 | 0.04 |

The aim was 0.6 in Siam: not quite reached. What is left there is no single thing: four or five bodies in the picture 0.15, fifteen beasts that take a step 0.2, birds in the picture 0.1, the list of herds 0.1.

In the browser with `cost.js`, one run each, mean / slowest hundredth / slowest:

| page | where | see before | see after | away before | away after | come before | come after |
| --- | --- | --- | --- | --- | --- | --- | --- |
| computer | elephants, Mae Taeng 17.00 | 0.55 / 1.2 / 1.6 | 0.32 / 1.0 / 1.7 | 0.49 / 1.1 / 1.5 | 0.08 / 0.3 / 0.6 | 0.83 / 3.2 / 7.3 | 0.62 / 1.5 / 6.8 |
| computer | Siam | 0.22 / 2.0 / 2.5 | 0.07 / 0.9 / 1.5 | 0.19 / 1.9 / 3.3 | 0.06 / 0.8 / 1.0 | 0.26 / 2.3 / 5.4 | 0.14 / 1.2 / 3.9 |
| computer | Trang, town | 0.24 / 0.7 / 1.1 | 0.06 / 0.4 / 1.2 | 0.24 / 0.8 / 4.0 | 0.08 / 0.4 / 1.0 | 0.95 / 3.5 / 6.7 | 0.44 / 1.8 / 8.1 |
| phone | elephants | 0.24 / 1.4 / 1.8 | 0.10 / 0.4 / 0.8 | 0.21 / 1.3 / 1.9 | 0.03 / 0.2 / 0.3 | 0.40 / 1.8 / 5.5 | 0.27 / 0.9 / 2.2 |
| phone | Siam | 0.12 / 1.4 / 1.9 | 0.05 / 0.6 / 1.4 | 0.10 / 1.2 / 1.5 | 0.04 / 0.5 / 0.8 | 0.15 / 1.2 / 3.3 | 0.08 / 0.7 / 2.6 |
| phone | Trang | 0.15 / 1.5 / 2.3 | 0.04 / 0.3 / 0.9 | 0.14 / 1.5 / 2.0 | 0.03 / 0.2 / 0.5 | 0.44 / 2.2 / 5.4 | 0.19 / 0.8 / 6.8 |

Triangles / calls at the elephants: computer in the picture 33,100 / 9 → 32,400 / 9, turned away 3,300 / 5 → 0 / 0; phone 11,200 / 7 → 9,700 / 7, turned away 2,700 / 5 → 0 / 0.

**The herd in one frame.** It was not the making of the animals: the herds of the course (up to about a dozen) were made and set down in less than 0.3 ms each. It was the search for the places a herd walks between, where streets, walls and
houses are asked for up to 40 points: 5 to 9 ms in one frame in a dense quarter. The search now rests after every point and has 1.2 ms a frame; the herd appears, whole, when it is done: by that
reckoning four to eight frames later in the dearest cases. The places are the same ones. The same course three times over, the middle of the three for every single frame (chance hits by the machine fall out), the four slowest frames, ms:

| 400 m towards | before the change | after |
| --- | --- | --- |
| Siam | 6.8, 6.5, 6.3, 4.5 | 4.7, 4.6, 2.1, 1.9 |
| Sam Yot | 4.9, 4.7, 4.6, 4.3 | 5.4, 2.9, 2.2, 2.2 |
| Trang | 4.4, 3.4, 3.1, 1.7 | 2.5, 1.5, 1.4, 1.4 |

What else: the dice of a bird are thrown once in its life, not three times a frame; a pack of swifts is asked for as one ball before its birds; swallows and swifts more than 110 m off are where they are in every
picture, but which way they lean is asked every fourth. Beasts beyond 34 m that nobody sees and nothing disturbs do not walk: twice a second they are put where the clock wants them. Only herds within reach are gone
through. `Math.hypot` is slow and leaves rubbish, `sum.js` does not.

**Nobody can say which is which.** All seven sorts of birds, 504,000 of them over 200 pictures each, old against new, in numbers: every one in the same place to the last digit; within 110 m the same turn, lean and wing beat to
the last digit as well; beyond that 1 % of the swallows and swifts look more than 6 degrees another way, for three pictures at most. `tools/test/animals.mjs` keeps watch over that. A film of a flock says less than these numbers and
was not kept: at that distance a swift is three dots. `animals-elephants.jpg`: left before, right after, the camera just turned round, 17.00 and 18.42 and on the phone. (The tree in the middle has other leaves: not ours, it came with the merge.)

## What did not help, what is left

- Asking for unknown squares near by less often would have made Siam cheaper still, but animals would have come up to a second later: taken back within 200 m.
- Letting a whole herd rest as one, not beast by beast, saved nothing measurable: taken out again.
- Not measured: a real phone, a real graphics card, the time the card needs for shapes when they first go over.
