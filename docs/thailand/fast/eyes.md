# Fast: the first minute of a stranger

28 December. The packed page (`tools/build.mjs`), empty cache, from the address to the first picture and on to the first step on foot.

**How measured**: `node tools/dev/eyes/minute.cjs FOLDER OUT.json [--phone] [--slow 4] [--mbit 10 --ms 60] [--step --late] [--list] [--profile]`. It serves the folder
itself, over a line of that width that all files share evenly, texts in Brotli, and notes every file: size, asked for, there, by whom. The card draws nothing, so
the seconds are the page's own work and the line, not drawing. `speed` in its answer is a fixed sum before and after, to see whether the machine was the same.
Live is a copy of https://flyaroundbkk.vercel.app of 28 December, served the same way. Before is `b90fe7888`. Every figure three times, in turns.

Three visitors: a **slow phone** (processor slowed four times, 10 Mbit/s, 60 ms), a **phone** (this machine's own speed, same line: nearer to a phone of the last
years), a **laptop** (50 Mbit/s, 30 ms).

## The first picture

| | live | before | after | aim (half of live) |
| --- | --- | --- | --- | --- |
| slow phone, s | 34.9 34.7 36.8 | 26.1 27.0 27.7 | **22.4 22.9 23.5** | 17.7 |
| phone, s | 18.7 18.1 17.7 | 15.1 14.6 14.4 | **13.1 13.8 13.1** | 9.1 |
| laptop, s | 18.4 18.4 18.9 (hours earlier) | 21.3 20.8 19.7 | **15.6 16.3 15.0** | 9.3 |
| laptop, s, one merge earlier | 18.4 18.4 18.9 | 17.8 18.4 18.9 | **14.4 14.1 14.1** | 9.3 |
| asked for before it, slow phone, MB | 20.0 | 13.8 - 14.5 | **11.1** | 12 |
| ... phone, MB | 12.6 - 14.6 | 11.8 | **10.7** | 12 |
| ... laptop, MB | 20.0 | 18.7 - 19.2 | **15.2 - 15.8** | 25 |

The megabytes are inside the limits. **The aim for the seconds is not reached**: the slow phone needs 0.65 of the live page's time, the phone 0.73, the laptop 0.77.
The machine was slower in the last series (see "before" on the laptop), so only figures of one row compare. On the slow phone live and before are from a series
some hours before the last "after".

## From "Walk" to the first step

The live page has nobody to walk. Seconds from the tap to the first movement, key held from the moment one stands:

| | before | after |
| --- | --- | --- |
| slow phone | 29.3 53.9 52.2 | **20.1 19.4 17.9** |
| phone | 10.9 10.9 10.5 | **6.6 7.0 5.7** |
| laptop | 15.8 15.5 14.9 | 15.8 17.5 14.7 (no gain) |
| files and MB up to the step, phone | 235, 19.1 | 215 - 229, 16.3 |
| ... laptop | 318, 71 | 308, 58 |

And a fault: whoever tapped Walk and held the key at once **never** walked. The key was taken as a wish to steer the opening flight, and the choice was dropped
without a word. Mended (js/ui.js, js/play/input.js).

These runs are from just before the last line of the list below.

## What was done, one at a time

| what | where | gain |
| --- | --- | --- |
| Blocks of Siam beside and behind the eye wait until the first picture is there (six of nine) | js/main.js `beside`, js/hooks.js `apart.after` | slow phone 25 -> 22.5 s, laptop 17.5 -> 14.1 s |
| Squares come one after the other, the nearest first, instead of sharing the line | js/engine.js `fetchAhead` | phone about 1 s |
| The shores in steps of 5 cm, 0.93 instead of 2.02 MB; nothing is further off than 2.6 cm | tools/shore.mjs, js/shore.js, js/land/shore.bin | 1.1 MB, no seconds seen in a pair of runs |
| Small lists and the lettering are asked for with the code; nobody waits for the signs of Yaowarat | tools/build.mjs, js/hero/sign.js, js/lm/yaowarat | phone 14.0 -> 13.2 s (two runs each); the loop begins at 4.3 instead of 6 s |
| Layout of pictures answered from memory instead of asking the card 1 000 times; noise, avenues, normals | js/engine.js, js/lightmap.js, js/static.js | 1 s on the slow phone in one pair, 0.4 in the other |
| Phones: behind the loading screen no block waits for the card to take the one before | js/hero/index.js | slow phone 24.6 -> 22.9 s (a loss that had come in with a merge) |
| What the street at the feet needs goes before everything else in the queue, with 40 % of a picture's time; the roadside's worker is awake by then | js/hooks.js `awaited`, `sooner`; js/th/roadside; js/play/index.js | phone 10.8 -> 6.4 s to the first step |

`js/land/shore.bin` has to be made anew (`node tools/shore.mjs`) whenever `data/water.png` is.

## What did not help

- Signs handed to the card as numbers instead of canvases: 0.07 ms each, not worth it.
- 40 % for the queue on the laptop: the first step there is no sooner. 6 s of it pass before the tap is even taken, 6 to 7 before one is put down.
- Lining up the roadside's work first, as long as its worker still slept: 8.1 -> 7.1 s only.

## The same picture

`tools/dev/compare.cjs` on the phone page, points that differ by more than 24 of 255: Wat Arun over the river at dusk 0.29 %, canal by day 0.29 %, Siam Square in the
evening 0.29 %, the street at night 0.00 %. The opening on phone and computer: the same first picture, and a second later.
On foot at the start on the phone: the same street, things and light; who walks there and the colour of the tuk-tuk are thrown anew each time. Not compared: the
first picture on foot on the computer, for with drawing in software neither page got that far in 90 s.

## Where the rest of the time is

| what | ms, slow phone | whose |
| --- | --- | --- |
| Blocks of Siam in the first picture, stone by stone; could be made beforehand | about 3 000 | `hero` |
| Viaduct of the Skytrain (js/hero/rail.js) | 1 700 | `hero` |
| Lamplight on the ground of Siam (js/hero/ground.js, `bake`), also by day, when nobody sees it | 760 | `hero` |
| Cutting the figures that ride and drive (js/traffic/figure.js), the same every time | 750 | `drive`, `walk` |
| Fleet of vehicles (fleet.js) | 620 | `drive` |
| Plan of the crowd (js/mod/people.js) | 490 | `walk` |
| Far roads (`joined` in js/engine.js) | 360 | `ground` |

On the line, phone: code 2.2 MB, squares 3.8 MB, shores, main roads and what is cut out 1.7 MB (the last two still as numbers of 32 bits, js/shore.js shows how to
halve them), leaves 0.55 MB, bark 0.27 MB. After the first picture the laptop fetches 40 MB more before the first step: photographs, `th/soil.webp` 2.2 MB,
`th/land/far.png` 2.3 MB, the large leaves 1.9 MB.
