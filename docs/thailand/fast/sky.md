# sky: what the graphics card paints

Measured in the page with a browser without a graphics card, so counts (triangles, dots, looks into textures, draw calls) and not frame rates. 28 December.
"Looks a dot" is always for one dot of the page's own measure (390 x 664 on the phone), whatever size a pass has.

## Tools

| tool | what it tells |
| --- | --- |
| `tools/dev/sky/corners.js` `run()` | triangles by layer: outside the picture, smaller than a dot, turned away, seen. `proof()`: the same frozen frame with and without the stretches left out |
| `tools/dev/sky/painted.js` | dots painted and looks into textures by pass and by layer |
| `tools/dev/sky/rung.js` | what is seen of a change of sharpness, frame by frame |
| `tools/test/govern.mjs` | how the governor goes about on machines of different strength |

Both counting tools need their `HOOK` in the page before it starts; they say so at the top.

## A phone's frame at the beginning (Siam, on foot, 390 x 664, shown at twice that)

| pass | noon | noon, rain | night, rain | night |
| --- | --- | --- | --- | --- |
| all, looks a dot shown (780 x 1328) | 29.4 | 40.0 | 43.6 | 32.8 |
| antialiasing, second step, at the size shown | 10.0 | 10.0 | 10.0 | 10.0 |
| output, at the size shown | 5.0 | 6.0 | 6.0 | 5.0 |
| the city itself and all steps at the size drawn | 11.0 | 19.7 | 23.1 | 14.6 |
| at half that size (corners, glow, looks along the wet ground) | 2.3 | 3.1 | 3.1 | 2.3 |

- Nothing is painted over much: 1.2 times in the city's own pass, 2.0 on the pavement close by, 1.5 on walls.
- Of the steps at the size drawn the dearest are the first step of the antialiasing (3.8), the haze (3.6 to 3.8), in rain the wet ground (skin 3.3, veil 2.5).
- The pavement costs 0.3 by day, 2.3 at night, 4.4 in night rain.

## Done

**Of large shapes only the stretches in sight are drawn** (`js/stretch.js`). A box about every 128 triangles, tested against whoever draws: the eye, the sun's map, the mirror.
Three quarters of a phone's triangles lay outside the picture. Same frozen frame, all else equal; every triangle inside the picture is still drawn (`proof()`: "same" in all):

| view, phone | before | after | stretches and calls before / after |
| --- | --- | --- | --- |
| Siam, on foot | 1488k | 1033k | 278 / 309 |
| the same, turned round | 1358k | 838k | 297 / 340 |
| air, 700 m | 1251k | 730k | 217 / 248 |
| air, other side | 1285k | 705k | |
| Lumphini, 500 m | 1067k | 599k | |
| Siam from above, night | 1833k | 1205k | |

Computer, 1280 x 720, the same six: 3794k > 3359k, 3312k > 2948k, 3603k > 3011k, 2188k > 1745k, 3183k > 2695k, 3664k > 3311k.
Up to eight unseen stretches between two seen ones are drawn along (`stretches.gap`): over Metal every stretch is a draw call of its own. Without that it was 422 instead of 309.
Testing the boxes takes about 0.2 to 0.45 ms of the page's time here; `frames` found no difference in the middle of its flights. three.js still counts whole shapes in `renderer.info`.

**A change of sharpness is no longer seen** (`resize()` in js/engine.js). It threw away what the antialiasing had gathered and counted as a cut, so shadows, mirror and haze began anew.
Now the picture goes over into the new size. Standing view, sharpness 1 to 0.85, how far the first frame after it is from the last one before (0.36 between any two frames):
5.64, and 12 % of the dots changed by more than 12 of 255, before; 0.67 and 0.5 % now. Up again 0.70, with a smaller size shown as well 1.20.

**The phone's lower rungs save what they should** (js/main.js). Half of the looks are spent at the size that is shown, which only the lowest rung made smaller. Now it goes down with
the rest: 1.75, 1.6, 1.5, 1.33 and, on a new last rung, 1.16. And the governor sees two things more (js/govern.js): one frame in ten that misses its beat counts as too slow, though
the mean is fine; and where the lowest rung does not bring sixty, an even thirty at a sharper rung is taken, and sixty tried again after 90 s, later more seldom. In the model of
`govern.mjs`, three minutes, the phone growing hot after half of them: a weak phone had 30 to 100 % late frames with the old ladder, 5 to 7 % with the new one. A model, not a phone.

## What did not help, or is not mine

- Boxes about 64 triangles: 5 to 8 % fewer triangles, many more stretches. 128 it stayed.
- The sea is not one grid drawn whole: its squares are chosen by the picture. At the beach of Patong 60 % of the triangles of sea and land are smaller than a dot: coarseness of the
  far squares. Grass and far crowns run 158k triangles through the card there for squares where nothing grows (their shaders fold them away).

**The water's mirror needs no programs of its own** (`drawMirror()`). It turned every one-sided material to its other side, and three.js made a second program for each, at the moment it
was first seen in water. Now the mirror's picture is drawn with left and right exchanged, so every face keeps its side, and the two shaders that read it exchange them back.
Lumphini's lake, the river, computer: 211 programs before, 203 now; the water itself does not differ in a single dot (difference times 4).

**Birds** (`js/mod/air.js`): 23.7k triangles in every picture on a phone, whatever it showed. Now only the flocks that are out at this hour, within reach and in the picture go to the
card (`choose()`). At Victory Monument, a morning, four ways round: up to 120k triangles fewer in one picture (that count holds cars and people too, which differ from run to run).

**What the rungs look like** (`ladder.jpg`, a street and a beach, the phone's own dots, several times larger than in the hand): scale 1 with looks for 2; 0.8 as before; the middle one
now (0.75, 1.5); the lowest (0.58, 1.16). The middle one can hardly be told from the old one. The lowest is softer to see, and only for a phone that would stutter on all others.

## The computer, street in Siam, 1280 x 720

Looks into textures for each dot of the screen, the whole picture; the haze (`FOG_FS`); the hand-made ground:

| | all before | after | haze before | after | ground before | after |
|---|---|---|---|---|---|---|
| noon | 91.9 | 82.2 | 19.6 | 10.9 | 1.3 | 0.7 |
| noon, rain | 159.2 | 143.5 | 19.6 | 10.9 | 14.9 | 7.6 |
| night, rain | 248.4 | 234.3 | 20.0 | 12.2 | 29.8 | 15.2 |
| night | 128.7 | 113.2 | 20.0 | 12.2 | 16.3 | 8.3 |

(People and cars differ from run to run, so "all" is not only these two.) Counted, not timed.

- The hand-made ground has a second one 3.5 cm under it, all over, for the hairlines between its pieces. It was drawn first, so every dot of street was worked out twice. Now it comes
  after (one draw more) and is hidden. On phones as well: there it was painted 2.04 times over; not counted again after the change.
- The haze read the depth twice, two pictures of the sky where only one counts, lightning without lightning, town light by day, and the corner shade nine times where four looks between
  the dots do. Pairs on phone and computer, day and night (`haze-ground.jpg`: before, after, difference times 4): only people, cars and their light differ.
- Before these changes, the computer over the river: noon 94.6, rain 137.1, night rain 150.5, night 100.0. Phone over the river: 25.9, 34.3, 35.3, 26.4.
- Next, not begun: antialiasing 17 to 21, final picture 11 to 15, in rain the wet skin and the rain's veil (11 and 12), and the city's grounds, which lie nearly three deep on a computer
  (phones: `TOPMOST` in js/engine.js).

## The rain's map of roofs

Up to 280,000 triangles on a phone, and it was drawn before the count of a picture began, so `E.stat.tris` left it out. Now it comes after the shadows (`hooks.under`), is counted, and
waits for a picture that has drawn no shadow map; if it has waited for five, the wide shadow maps rest for one (`giveWay` in js/shadows.js). With shadows in forty pictures on end it
goes along all the same. Walking through Tiger Cave in rain, emulated phone:

| | pictures | roofs in | together with shadows | dearest picture | `E.stat.tris` says at most |
|---|---|---|---|---|---|
| before | 71 | 20 | 14 | 890 k | 679 k |
| after | 91 | 13 | 0 | 737 k | 740 k |

When it is dry it was already left out, unless leaves, blossom, ash or fireflies are in the air, as at Tiger Cave: they must not fall through roofs. For them it is now drawn every 45 m
instead of 12: 5 times in 92 pictures instead of 11 in 79. 737 k is still over the 700 k of a phone; the map itself is what could be made lighter.
