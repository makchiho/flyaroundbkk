# The crowd, on a phone

Before: `th/next` as of 5de3c5e72. After: the same with `th/people` in it. Emulated iPhone 14, packed page, `th/half` there, 28 December. The runs of the two alternate.

## Thirty seconds on foot

`tools/dev/fast/bench.cjs URL phone --secs 30 --rung 0 --only ...,walk`; Siam is the bench's own way through Bangkok, Yaowarat a way along the road at 19:30. Two runs each of the last state.
ms: middle / slowest hundredth / slowest. Triangles (M) and calls: middle / most. MB: highest of the page's process while walking.

| | ms | over 50 ms, longest | triangles | calls | MB |
|---|---|---|---|---|---|
| Siam, before | 9.5 / 21.5 / 31, 9.5 / 26.2 / 60 | 0, 61 | 1.26 / 1.64, 1.21 / 1.60 | 294 / 369, 295 / 366 | 1159, 1153 |
| Siam, after | 9.6 / 19.7 / 40, 10.0 / 21.0 / 70 | 0, 71 | 1.31 / 1.69, 1.21 / 1.64 | 301 / 378, 292 / 367 | 1074, 1139 |
| Yaowarat, before | 8.0 / 15.8 / 170, 9.1 / 19.5 / 218 | 170, 219 | 0.92 / 1.54, 0.91 / 1.52 | 256 / 380, 253 / 364 | 1166, 1171 |
| Yaowarat, after | 8.2 / 16.8 / 140, 8.7 / 17.8 / 149 | 141, 149 | 0.91 / 1.53, 0.91 / 2.27 | 246 / 365, 245 / 448 | 1232, 1151 |

So the painted crowd costs about what the old one did. The differences are smaller than those from run to run, except the triangles at Siam, a few per cent up. Neither
version keeps the limits of FAST.md; most of that is not the crowd. The peak of 2.27 M came in both versions in some runs.

With a cap of 170 people at 700 triangles it was 1.30 M at Siam in three runs of three, against 1.21 to 1.25: a phone now has 40 (`end()` in drawn.js).

## Memory, standing (process, MB; two runs each of the last state)

Highest from the start; at rest 8 s after all has come; then after a clean-up.

| | highest | at rest | after a clean-up |
|---|---|---|---|
| Siam, before | 986, 1051 | 742, 755 | 597, 576 |
| Siam, after | 1038, 1040 | 763, 769 | 593, 598 |
| Yaowarat, before | 980, 1006 | 935, 771 | 662, 652 |
| Yaowarat, after | 1017, 1015 | 730, 775 | 585, 586 |

The same within what two runs of one version differ, but for some 70 MB less at Yaowarat after a clean-up.

## What the crowd does before the first picture

Unpacked page, processor slowed four times, a profile from the start until the loading screen goes, everything of js/mod/people.js, ms:

| | in all | of it `plan` | `plan` at a stretch |
|---|---|---|---|
| before, 4 runs | 930 (one run counted) | 435 to 482 | 126 to 208 |
| `plan` in strips | 1086 (one run counted) | 571 to 717 | 52 to 81 |
| squares out of sight wait, 2 runs | 588, 666 | 298, 303 | 37, 74 |

- A phone's crowd ends at 180 m. Two of the four squares at the start are further off and now wait until the loading screen is gone (`unseen` in `settleIn`).
- The strips alone made the whole dearer, because what lies on an edge is drawn twice. They are there for the longest stretch.
- The pixels are read as whole numbers, and black ones are skipped.

## Six pictures

![street by day, street by night, market; station, temple, close by](people.jpg)

A phone, 390 x 780: Thalang Road 9:00, Yaowarat 19:30, Chatuchak 10:30; Hua Lamphong 8:00, Wat Pho 10:00, Thalang Road at 2 m. The last with three people put there.
No pairs with the version before.
