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
- **The page is not safely under 1000 MB**: Phi Phi 828 before and 1155 now, Railay 1158, 1060 and 892. Same place, same tool: it swings by 250 MB, and why is not known.
- phang-nga-rocks has no gate: rocks in open water, seen from Samet Nangshe.
- No place alone has been brought under the card's 250 MB: 256 to 284 MB are textures of the page.

## What a frame consists of (`frame-split.cjs`, before)

| | all | the place itself, with its shadows | land and sea | the rest |
| --- | --- | --- | --- | --- |
| tiger-cave | 820k | 136k | 277k | houses of the town, woods, people |
| similan | 705k | 112k | 290k | plants 122k, woods |
| ko-panyee | 635k | 185k | 329k | woods, people |

## Done

- **Ko Panyi, the lanes in squares of 90 m** (before: one part over the whole village, all of it at its finest wherever one stood). The same planks, posts and rails.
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

## Tried, and no gain

- Tiger Cave: the kiosk and the spirit house at the foot of the stair as parts of their own. 914k and 956k before, 941k and 895k after: nothing one can tell from the noise. Taken back.
- Similan: the granite in four rows, one for each side of the island. 746k to 751k before, 724k to 731k after, three runs each. Taken back all the same, because since then no copy outside
  the picture is drawn anywhere (docs/thailand/fast/kit.md).
- The same two changes (lanes, chedis) had meanwhile been made in 5f8a4ee17 as well. Kept: the lanes of here (joints and posts stay exactly where they were), the chedis of there with `base(-11)`.

## Found on the way

- Phi Phi, from the summit to the foot of the stair, after the repair of the path: 89 s of game time at a run, not stuck anywhere, two steps of 0.4 m.
- **Things stayed undrawn for a frame wherever houses came and went** (js/engine.js, `unbind()`, an old fault of ours): a shape that throws away another with itself (js/th/houses/near.js) left
  no vertex array bound, and what was drawn next was lost with `Must have element array buffer bound`. Three walks before: errors in each (up to 49 lost draws); two after: none.
