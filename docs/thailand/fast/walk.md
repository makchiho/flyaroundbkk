# Fast on foot

How it is measured: the whole page in Node on a card that draws nothing (three.js' own drawing is not in it), a minute of jogging at 60 pictures a second.

    node --expose-gc tools/dev/walk/ingame.mjs 100.5345,13.7460 "$(cat tools/dev/walk/minute.js)"     milliseconds by function, garbage by function
    node --expose-gc tools/dev/walk/ingame.mjs 100.5345,13.7460 "$(cat tools/dev/walk/weight.js)"     what js/play/solid.js holds

The milliseconds of this machine waver by a third from one hour to the next: compare only runs that alternate. Garbage and megabytes hold still.

## Where the time goes (28 December, before; the middle picture, goal 4 ms, slowest hundredth 10)

| | middle | one in a hundred | worst | garbage a picture |
|---|---|---|---|---|
| Siam 100.5345,13.7460 | 7.3 ms | 16.9 | 70 | 6.4 MB |
| Yaowarat 100.5095,13.7405 | 8.2 | 18.7 | 118 | 6.2 |
| flower market 100.4965,13.7411 | 7.6 | 18.4 | 68 | |
| village 98.3625,18.4980 | 2.7 | 7.0 | 19 | 2.5 |

By part, Siam / Yaowarat / market / village: animals 2.5 / 2.2 / 1.9 / 1.4 (flocks.js `race` and `chase` alone 0.6), traffic 1.9 / 2.4 / 2.1 / - (`update` in js/traffic.js leaves
1.3 MB a picture behind), E.stream 0.9 / 1.1 / 1.1 / 0.5 (`warm` 0.4), everything of play/ 0.8 / 0.9 / 0.8 / 0.5, of which the player's figure 0.5; people 0.5 / 1.0, folk 0.4 / 0.8,
transit 0.35, rail 0.34. Walker and camera together are 0.02 ms in the test course of feel.mjs.

## Done

| solid.js in Node, shapes + lists in arrays | before | after |
|---|---|---|
| Siam | 33.1 MB | 17.1 |
| Yaowarat | 24.4 MB | 8.7 |

(Chrome keeps shorter pointers: there both are smaller.)

- Copies of one thing that stand all over the city lay in 16 x 16 blocks however far apart: 3.6 km each, so 29,484 boxes were made for nothing in Yaowarat. Now as many blocks as it takes.
- The numbers of boxes, walls and triangles lie in shared long arrays, not each in an object of its own. 400,000 random shapes give the same answers to the last digit.
- What lies near is found by squares of a kilometre, not by going through 1,900 sources at each question.
- js/traffic/about.js: the cars near by without going through all of them, for vehicles.js and around.js.
- No Math.hypot in what runs in every picture (it leaves garbage behind; js/play/len.js), no lists made anew for boxes that move; `dice` (js/play/online/clock.js) without lists, same numbers.
- What is taken away: 480 m from the player before, 345 now.

Yaowarat, old and new in turn, half a minute each: garbage 5.8, 5.9, 7.0 MB before, 4.5, 4.1 after; play/ 1.12, 1.28, 1.24 ms before, 0.96, 1.03 after; the whole page 9.3, 13.8, 12.8 ms before,
10.7, 9.9 after: too unsteady to say more than "not slower".

## Tried and taken back

- Solids only to 180 m instead of 300: half the memory and 1.4 ms less, but the milliseconds were animals that were no longer there: in the old city they settle only where solid.js knows the ground.

## Left

- The sources with their lists: about 10 MB + 12 MB in arrays in Siam (canal banks 4.6, water 1.6).
- The player's figure, 0.5 ms a picture (`hero`).
