# Fast: the coast of the Andaman Sea

An emulated iPhone 14, packed page, `th/half` there, 28 December: `tools/dev/gulf/phone-table.cjs`, at the gate, 10 h. Limits: 700k triangles, 200 calls, 250 MB on the card.

## Before (781461602 and the th/next of that hour), one run each, triangles and calls the largest of twelve frames

| place | triangles | calls | card: buffers + textures + targets | page |
| --- | --- | --- | --- | --- |
| tiger-cave | 982k | 169 | 369 = 85 + 276 + 8 MB | 739 MB |
| similan | 747k | 61 | 339 = 46 + 282 + 11 MB | 856 MB |
| ko-panyee | 722k | 66 | 345 = 63 + 274 + 8 MB | 764 MB |
| phang-nga-rocks | 689k | 36 | 326 = 46 + 271 + 8 MB | 796 MB |
| ko-lipe | 664k | 115 | 358 = 58 + 289 + 11 MB | 892 MB |
| ko-tapu | 661k | 57 | 353 = 64 + 278 + 11 MB | 867 MB |
| maya-bay | 618k | 45 | 335 = 53 + 275 + 8 MB | 809 MB |
| morakot | 562k | 47 | 315 = 51 + 262 + 3 MB | 716 MB |
| phi-phi | 561k | 78 | 336 = 53 + 275 + 8 MB | 828 MB |
| cheow-lan | 536k | 58 | 334 = 53 + 273 + 8 MB | 763 MB |
| railay | 518k | 84 | 349 = 62 + 278 + 8 MB | 1158 MB |

The card is over its limit everywhere by the 262 to 289 MB of textures, which are the page's, not the places'.
The seconds until a place stands are left out: the same place took 1 s in one run and 27 s in another, on a machine without a graphics card.

## After (0337de51f, with everybody's work merged by then), one run each, Railay and the far rocks two

Middle and dearest frame of forty. What others did in the meantime (copies and stretches out of view, th/next) is in these numbers; what the two changes of here did alone is under "Done".

| place | triangles | calls | card: buffers + textures + targets | page |
| --- | --- | --- | --- | --- |
| tiger-cave | 695k, 952k | 91, 169 | 370 = 80 + 281 + 8 MB | 737 MB |
| similan | 599k, 718k | 48, 62 | 331 = 46 + 277 + 8 MB | 692 MB |
| ko-panyee | 559k, 640k | 53, 64 | 339 = 57 + 274 + 8 MB | 714 MB |
| phang-nga-rocks | 632k, 683k | 30, 38 | 331 = 46 + 277 + 8 MB | 706 MB |
| ko-lipe | 573k, 618k | 109, 113 | 350 = 59 + 283 + 8 MB | 821 MB |
| ko-tapu | 598k, 693k | 53, 59 | 351 = 65 + 278 + 8 MB | 840 MB |
| maya-bay | 501k, 582k | 40, 44 | 334 = 52 + 274 + 8 MB | 765 MB |
| morakot | 461k, 555k | 39, 46 | 307 = 51 + 256 + 0 MB | 691 MB |
| phi-phi | 439k, 553k | 44, 74 | 336 = 53 + 275 + 8 MB | 1155 MB |
| cheow-lan | 585k, 619k | 58, 61 | 351 = 65 + 278 + 8 MB | 764 MB |
| railay | 472k, 558k | 60, 87 | 364 = 72 + 284 + 8 MB | 1060 MB |
| railay | 425k, 506k | 54, 81 | 347 = 61 + 279 + 8 MB | 892 MB |
| phang-nga-rocks | 632k, 688k | 30, 38 | 331 = 46 + 277 + 8 MB | 637 MB |

- The middle frame is under 700k everywhere, under 200 calls everywhere. The dearest frame (shadow maps drawn anew) is still over at Tiger Cave (952k) and Similan (718k).
- **The page**: Railay 843, 837, 842 MB in three more readings, Phi Phi 1065, 902, 1095, Maya Bay 763, 866, 934. What swings is not held by anything: after the browser had been told to collect (`HeapProfiler.collectGarbage`
  for page and workers) the process of Phi Phi went from 820 to 639 MB, Railay's from 741 to 650, and stayed there. Left then: page 75 + 148 (scripts + arrays), the worker of the land 6 + 100, that of the models 20 + 8.
  So Phi Phi does pass 1000 MB for a while after a jump; whether a real phone collects in time cannot be seen here.
- phang-nga-rocks has no gate: rocks in open water, seen from Samet Nangshe.
- No place alone has been brought under the card's 250 MB: 256 to 284 MB are textures of the page.

## What a frame consists of (`frame-split.cjs`, before)

| | all | the place itself, with its shadows | land and sea | the rest |
| --- | --- | --- | --- | --- |
| tiger-cave | 820k | 136k | 277k | houses of the town, woods, people |
| similan | 705k | 112k | 290k | plants 122k, woods |
| ko-panyee | 635k | 185k | 329k | woods, people |

## Done

- **Ko Panyi, the lanes in squares of 90 m** (before: one part over the whole village, all of it at its finest wherever one stood).
  **Corrected:** this said "the same planks, posts and rails". Not so: `only` of `walkway()` left out planks and piles but not the rails, so every square drew the rails of the whole lane, one upon the other.
  The figures below are of that faulty version. In the game is the one of 5f8a4ee17, which never had the fault; `only` is repaired since.
  One run each, middle and dearest frame: 616k and 722k before, 580k and 667k after; calls 66 and 66; buffers 63 and 59 MB. The pictures differ in clouds, the text on the screen and the pose of the figure.
- **Tiger Cave, the sixteen small chedis on the great pagoda as copies of one model** (before: drawn into the pagoda, 67,000 of its 81,000 triangles, at that size as far as 420 m; now from 130 m on the coarse one).
  At the gate one looks away from it, and nothing changes there. Turned towards it, middle and dearest frame, two runs each:

  | | before | after |
  | --- | --- | --- |
  | triangles | 753k, 1002k; 756k, 1004k | 692k, 943k; 693k, 947k |
  | buffers on the card | 85 MB | 79 MB; 69 MB |

  Calls are the same. From within 130 m, and on a computer, the picture has as many triangles as before (1,379k and 1,382k by night): copies save the memory, not the drawing.
  Pictures by night and by day (`pair`, 110 m and 70 m): no difference to be found in the building. **A trap on the way:** floodlight and damp count from the zero of a model,
  so a copy that stands up on a roof shines at night as if the lamps stood at its foot. `g.base(-11)` tells it how high it stands.

- **Railay, the climbers' handholds** (js/th/andaman-life.js): nine ways into the rock were each followed to their end, 73 ms in one piece (`kit`). Now all nine together until the first meets it, and in small steps.
  Same handholds, number for number (old and new code against the same wall). `stand.mjs andaman railay`, middle of three rounds: longest step of the page 50 ms before, 23 after.
- **Maya Bay, the boardwalk in squares of 50 m**: 16,000 triangles all told as before, the largest piece 3,400 instead of 16,000; worst spot of the place 325k before, 312k after (`worst.mjs`).

### Pairs on a computer (900 x 525), 3d48e104e against now, everybody's work in it

| view | triangles before | after | calls |
| --- | --- | --- | --- |
| Similan, the beach by day | 1334k | 1111k | 55, 60 |
| Similan by night | 1293k | 1044k | 48, 52 |
| Tiger Cave, gate at the foot of the stair | 1692k | 1444k | 171, 174 |
| Tiger Cave, gate and steps by day | 1683k | 1365k | 179, 180 |
| Tiger Cave, gate and steps by night | 1932k | 1414k | 186, 190 |
| Maya Bay, along the boardwalk | 1506k | 1197k | 47, 52 |

Nothing built or grown differs in them; people, birds and clouds move. **Open:** the macaques at the foot of the stair stood in both daytime pictures of before and in none of three of now (`?still`).
In the running game (th/next of 28 December, morning at the gate) one sat on the grass, so they are not gone; whether there are fewer is not known.

## Tried, and no gain

- Tiger Cave: the kiosk and the spirit house at the foot of the stair as parts of their own. 914k and 956k before, 941k and 895k after: nothing one can tell from the noise. Taken back.
- Similan: the granite in four rows, one for each side of the island. 746k to 751k before, 724k to 731k after, three runs each. Taken back all the same, because since then no copy outside
  the picture is drawn anywhere (docs/thailand/fast/kit.md).
- The same two changes (lanes, chedis) had meanwhile been made in 5f8a4ee17 as well. In the game now: the lanes of there, the chedis with `base(-11)`.

## Found on the way

- Phi Phi, from the summit to the foot of the stair, after the repair of the path: 89 s of game time at a run, not stuck anywhere, two steps of 0.4 m.
- **Things stayed undrawn for a frame wherever houses came and went** (js/engine.js, `unbind()`, an old fault of ours): a shape that throws away another with itself (js/th/houses/near.js) left
  no vertex array bound, and what was drawn next was lost with `Must have element array buffer bound`. Three walks before: errors in each (up to 49 lost draws); two after: none.

## The peak of a phone's page while Phi Phi comes up

- **The 180 MB "in nobody's account" do not exist** (docs/thailand/fast/sukhothai.md). Under load the browser's dump takes up to twenty seconds, and the size of the process had been read before it. Read in the dump
  itself (`tools/dev/andaman/books.cjs`): private 652 against 648 in the accounts, 683 against 669, 949 against 959; Thi Lo Su 632 against 632. Rows taken while much was going on still differ by up to 110 either way.
- Every size of a process given in this folder contains some 110 MB that are the browser's own program, not ours, and 30 to 65 shared ones.
- At the highest moment, private 978: arrays 495, scripts 296 (about 115 of them room for young things, mostly empty), malloc 119, buffers 68, the page's own objects 48. After a forced clean-up arrays 256: page 148, the land's worker 100, the smith 8.
- What makes the peak? `tools/dev/andaman/peak.cjs` reads the process every 200 ms and takes one thing away at a time, in the page and in its workers. Four runs each, highest moment in MB:

  | taken away | runs | mean |
  | --- | --- | --- |
  | nothing | 1301, 1082, 1111, 1244 | 1185 |
  | rubbish: collected every two seconds | 1068, 976, 1075, 984 | 1026 |
  | pictures: unpacked to 4 x 4 points | 1208, 1051, 988, 1037 | 1071 |
  | textures: nothing sent to the card | 1123, 1054, 1201, 1094 | 1118 |

  So no single culprit. Rubbish is the largest share, then the unpacked pictures; the textures are within the scatter. The software card is a process of its own and is not in these numbers.
- Who makes the rubbish (`thrown.cjs`, Phi Phi): js/land/paint.js, 68 satellite pictures of 17 MB unpacked, 1.14 GB, and 421 MB cut from them, of 2.7 GB in all. The rocks of this place 46 MB.
- All of it is Chromium. An iPhone has another engine with other rules for collecting: there the pictures and arrays count, not the room for young things.

## The dearest frame of Tiger Cave, and the stalactites

- Read frame by frame on a phone at the foot of the stair (one run, 60 frames): the picture alone 537 to 610k, the figure's own shadow 14k. The dear frames are those in which a map is drawn besides: the small shadow map +228 to 238k,
  a slice of a wide one +182 to 201k, the map of roofs for the rain (js/shade/rain.js) +226 to 275k. They take turns; only the map of roofs falls into the same frame as one of the others: **1007k and 1024k** counted.
- `E.stat.tris` said 781k and 748k in those two frames: the map of roofs is not in it. Every table made with it, mine too, is too low there. Proposal for `sky`: no map of roofs in a frame in which a shadow map was drawn.
- Done: stalactites that had been planted in the middle of the rock are left out (js/th/karst.js; one line). On a computer Ko Tapu 281 -> 211, Railay 2672 -> 2088, Tiger Cave 2033 -> 1674; on a phone Tiger Cave 817 -> 678, Cheow Lan 612 -> 573.
  All others stand where they stood: the same view of Railay before and after, 0.01 % different. **It saves little**: some 2k of the 82k triangles of Tiger Cave in the small shadow map, 0.5k at Cheow Lan.
- Tried and not done: stalactites without a shadow. It would have saved 28k in the small map at Cheow Lan. Eight pairs of views showed no difference, but in none of them did the sun stand on a stalactite before a wall (a ninth came out under water). The tenth,
  picked by working out which ones do (Railay, 98.842116, 8.002431, four o'clock), shows it: 0.9 % of the picture. They keep it.
