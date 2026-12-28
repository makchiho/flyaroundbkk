# sukhothai: eleven places on a phone

28 December. A phone's page, standing where one arrives, everything finished. This machine has no graphics card, so triangles, calls and megabytes count here, not seconds.

- Triangles and calls: `node tools/dev/sukhothai/draws.cjs URL [id ...]` on the unpacked page. It counts what really goes to the card in eight frames, shadows and
  reflections included, by the name of the thing, and says which pieces of the place itself are drawn at which level. One run; two runs of the same
  place differ by up to 50k, because shadows are drawn anew only now and then.
- MB: `tools/dev/memory/phone-places.cjs` on the PACKED page with `th/half`: the page's process at its highest, from opening on.
- The models of a place without a browser: `node tools/dev/sukhothai/smith.mjs id`: milliseconds and triangles, piece by piece.

## The table, the worst first

Triangles in thousands. The columns to the right say whose they are, after the work below.

| place | before | after | calls | MB at most | its own | land, sea | green | town | birds | player | rest |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| nakhon-pathom | 868 to 915 | 857 to 877 | 166 | 1103 | 118 | 118 | 167 | 294 | 24 | 28 | 57 |
| thi-lo-su | 722 to 742 | 702 | 73 | 1159 | 140 | 355 | 100 | 2 | 24 | 28 | 54 |
| erawan-falls | 652 to 707 | 612 to 657 | 76 | 1166 | 132 | 346 | 67 | 5 | 24 | 28 | 56 |
| kamphaeng-phet | 602 | 645 | 124 | 1024 | 136 | 216 | 55 | 120 | 24 | 28 | 57 |
| sukhothai-mahathat | 619 | 586 | 105 | 1044 | 138 | 214 | 58 | 54 | 24 | 28 | 68 |
| kwai-bridge | 530 | 535 | 149 | 1117 | 59 | 237 | 54 | 84 | 24 | 28 | 39 |
| umphang-rafts | 532 | 533 | 64 | 1044 | 17 | 316 | 87 | 4 | 24 | 28 | 58 |
| sa-si | 487 | 508 | 96 | 1074 | 54 | 191 | 146 | 30 | 24 | 28 | 31 |
| si-satchanalai | 421 | 453 | 71 | 1006 | 78 | 198 | 51 | 8 | 24 | 28 | 65 |
| si-chum | 438 | 424 | 93 | 1060 | 32 | 220 | 53 | 32 | 24 | 28 | 32 |
| sangkhalok | not measured | 345 | 53 | 1037 | 55 | 140 | 70 | 1 | 24 | 28 | 27 |

Only the first three were changed; what the others differ by is the spread between two runs. The limit is 700 and 200 calls. Calls are kept everywhere.
Nakhon Pathom stays over it, Thi Lo Su lies on it. The highest moment in memory is over 1000 MB at every one of them, by 6 to 166. All were made and stood within 72 to 118 s
of opening the page, two pages at a time on four cores without a card; that says nothing about the limit of 8 s.

## Once more the same day, on the packed page of th/next after 08:00

`phone-places.cjs` now counts frames as well: triangles in thousands, the middle and the dearest of some thirty frames while one turns round; MB at the highest
moment, and after a clean-up. Where there are three numbers, three runs.

| place | middle | dearest | calls, dearest | MB at most | MB cleaned up |
| --- | --- | --- | --- | --- | --- |
| nakhon-pathom | 710, 850, 770 | 1010, 1000, 1040 | 205, 213, 225 | 1190, 1236, 1250 | 732, 723, 728 |
| kamphaeng-phet | 520 | 700 | 161 | 1232 | 624 |
| sukhothai-mahathat | 540 | 610 | 124 | 1062 | 752 |
| kwai-bridge | 490 | 680 | 213 | 1111 | 683 |
| umphang-rafts | 560 | 770 | 107 | 1057 | 617 |
| sa-si | 540 | 580 | 115 | 1135 | 638 |
| si-chum | 420 | 510 | 131 | 1066 | 688 |
| sangkhalok | 350 | 530 | 85 | 968 | 581 |
| thi-lo-su | 690, 660, 630 | 740, 830, 780 | 92, 92, 98 | 992, 1001, 967 | 653, 628, 609 |
| erawan-falls | 560, 560, 560 | 710, 630, 660 | 92, 79, 85 | 985, 981, 1035 | 642, 630, 657 |
| si-satchanalai | 380 | 540 | 96 | 1007 | 649 |

The highest moment is 200 to 600 MB above what is left after a forced clean-up. What that is: see "What lies there at the highest moment".
Still over a limit: Nakhon Pathom in everything; the dearest frame of Thi Lo Su and the rafts; calls at the bridge over the Kwai (213 in the dearest frame); the highest moment at eight of the eleven.

## What was done

- Erawan: the trail was one piece from the car park to the seventh step, so all its logs were drawn wherever one stood. Now a piece for each stretch: 28k became 11k.
- Thi Lo Su: the bushes on the wall where nobody gets nearer than 45 m have 19 larger leaves instead of 34, and the finer ones come later. The place's own
  share fell by some 10 to 20k.
- Nakhon Pathom: the two open halls beside the stair shared a piece with the stalls and were drawn with every scroll in their gables from 60 m away. Pieces of
  their own: 10k less.

Pairs of a phone held upright, before and after, all three at 10:00, the falls at 17:36 and Nakhon Pathom at 19:00: looked at side by side, no difference but the
moving water and people. (The finer bushes of Thi Lo Su were set to come later only after its pair of 10:00; its pair of 17:36 has both.)
On a computer (1280 x 720), 10:00 and 18:00, all three: again nothing but clouds, water and what the wind moves. (Nakhon Pathom's lamps come on just
at 18:00, so one picture had them and the other not; the old state taken again has them too, and at 18:30 both are the same.)

- All places (js/th/kit/place.js, `true_`'s `pull`): while every worker was busy, a place asked for its heights again at once, thousands of times, and took the time all other
  work has in a picture. Now it asks again a little later (`kit` found and mended the same thing at the same time; that version stands). Measured with mine: pieces of work until the place stands: Erawan 135, 176, 26870 before, 37, 43, 38 after; Thi Lo Su 100, 126, 9031 before,
  48, 46, 46 after. Memory stays the same.

## What did not help, or is not mine

- Making the models faster: a whole place takes the smith 0.03 to 2 s, Thi Lo Su 4 s, most of it for rock nobody walks up to. The waiting lies elsewhere.
- The great pieces at Nakhon Pathom (standing image 24k with its hall, chedi 17k, naga stair 14k): each is what one came to see. Without all of the place the view would still have 740k.
- For whoever owns them, at every one of the eleven places: the birds are drawn with 23.7k triangles, always the same number (js/mod/air.js, by its attributes); the person one
  plays has 14k and is drawn a second time for the shadow; in the hills the land takes 260 to 280k for the eye and up to 100k more for the shadow. At Nakhon Pathom: `plants 0` 81k in
  one call, `cell road` 70k, `cell box` 70k and again 60k for the shadow, `road cables 3` 30k.

## What lies there at the highest moment

An earlier version of this page called the whole difference garbage that is not collected yet. That was a guess, and only a part of it is so. One run each, Thi Lo Su
unless said otherwise.

- When: the first high moment comes 10 to 14 s after opening, before the place stands (953 MB at Thi Lo Su, 1035 at Phi Phi). A second one, as high, while the land arrives.
- By the browser's own account (`tools/dev/sukhothai/account.cjs`, packed): at 892 MB the arrays had 286, the scripts' heaps 172, 64 of them young things in the page
  alone. At the end, before any forced clean-up, 258 and 97. So the scripts leave some 75 MB lying, the arrays some 30 to 40.
- Between two looks ten seconds apart the process went from 892 to 711 MB while all that is accounted for stayed the same. These 180 MB are short-lived and in no allocator's
  account; what they are is NOT found. Pictures being unpacked are a part at most (`pictures.cjs`, unpacked page): at Phi Phi the process is at 870 MB with none open
  and near 1000 with seven or eight, at Thi Lo Su there is no clear link.
- Who makes most (`thrown.cjs`, unpacked, arrays and pictures from 8 KB on, from opening until everything stands): the land's worker 1.28 GB at Thi Lo Su, 1.67 at Nakhon Pathom, 2.13 at
  Phi Phi; the page 0.37 to 0.43; static.js 0.09; the smith 0.02 to 0.11. The worker gives nearly all of it back by hand: at its highest 80 MB lay there, 64 to 77 of them needed.
  In the page 175 lay there, 126 were needed: `joined` of `farSheet` (js/engine.js:950) 30, `openTex` (js/engine.js:1792) 11.
- Work rather than memory, in js/land/paint.js: the same satellite pictures are unpacked again and again, 17 MB each, for one quarter each time (`cut`, `shown`): 46 pictures at
  Thi Lo Su, 78 at Phi Phi.
