# Fast: the first minute of a stranger

28 December. The packed page (`tools/build.mjs`), empty cache, from the address to the first picture and on to the first step on foot.

**How measured**: `node tools/dev/eyes/minute.cjs FOLDER OUT.json [--phone] [--slow 4] [--mbit 10 --ms 60] [--step --late] [--list] [--profile]`. It serves the folder
itself, over a line of that width that all files share evenly, texts in Brotli, and notes every file: size, asked for, there, by whom. The card draws nothing, so
the seconds are the page's own work and the line, not drawing. `speed` in its answer is a fixed sum before and after, to see whether the machine was the same.
Live is a copy of https://flyaroundbkk.vercel.app of 28 December, served the same way. "Without" is th/next
(`git merge-base` of the last merge) without this work, "with" is the same with it. Every figure three times, in turns.

Three visitors: a **slow phone** (processor slowed four times, 10 Mbit/s, 60 ms), a **phone** (this machine's own speed, same line: nearer to a phone of the last
years), a **laptop** (50 Mbit/s, 30 ms).

## The first picture

| | live | without | with | aim (half of live) |
| --- | --- | --- | --- | --- |
| slow phone, s | 34.3 34.6 34.0 | 28.2 27.6 26.9 | **22.8 22.0 22.1** | 17.2 |
| phone, s | 18.7 18.1 17.7 | 15.3 14.8 15.2 | **11.7 11.9 12.0** | 9.1 |
| laptop, s | 18.4 18.4 18.9 | 17.3 18.0 17.9 | **13.7 14.0 13.8** | 9.3 |
| asked for before it, slow phone, MB | 20.0 | 14.4 - 15.7 | **11.0 - 11.4** | 12 |
| ... phone, MB | 12.6 - 14.6 | 12.8 | **10.7** | 12 |
| ... laptop, MB | 20.0 | 18.6 - 19.2 | **14.5 - 15.7** | 25 |

The megabytes are inside the limits. **The aim for the seconds is not reached**: all three need about two thirds to three quarters of the live page's time (0.65, 0.65,
0.74), not half. Live on the phone and the laptop was measured some hours earlier than the rest.

## From "Walk" to the first step

The live page has nobody to walk. Seconds from the tap to the first movement, key held from the moment one stands:

| | without | with |
| --- | --- | --- |
| phone | 9.5 10.1 9.6 | **5.6 5.7 5.5** |
| laptop | 14.8 13.3 13.3 | 13.8 13.0 14.3 (no gain) |
| slow phone | 12.9 18.9 16.8 | 16.7 17.5 14.7 (no gain) |

Up to the step the phone fetches about 16 MB in 220 files, the laptop about 58 MB in 310.

And a fault: whoever tapped Walk and held the key at once **never** walked. The key was taken as a wish to steer the opening flight, and the choice was dropped
without a word. Mended (js/ui.js, js/play/input.js).

## What was done, one at a time

Measured on the way, each against the state before it, so the seconds do not add up exactly.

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

## When a file does not come

`minute.cjs --hang data/t4_6`: the first question for that square never gets an answer. Phone, seconds to the first picture, three runs each (undisturbed 12.7 - 13.8):

| | before | after |
| --- | --- | --- |
| a square of the queue hangs | 44.6 44.7 44.6 | **17.1 17.0 17.2** |
| the first square hangs | 45.0 45.4 (two runs) | **13.2 14.0 13.9** |

js/data.js `grab` asks once more when no answer has begun after 8 s; js/engine.js `fetchAhead` holds the next square up for 4 s at most. Not covered: a file that begins
to come and then stops half way.

## What did not help

- The tool itself was wrong twice, and looked like a loss of others': it went by metres walked between two looks, and it let calls of `WEBGL_multi_draw` through, which this
  machine then really drew, 15 s for one frame. Whoever counts with a card that draws nothing has to leave those out too.

- Signs handed to the card as numbers instead of canvases: 0.07 ms each, not worth it.
- 40 % for the queue on the laptop and the slow phone: the first step there is no sooner. 6 s of it pass before the tap is even taken, 6 to 7 before one is put down.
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

## Straight on without thinking, four ways (28 December, 11:20 UTC)

Phone, Walk, thumb held up, from the start at (520.5, 30), x and z of the scene. Unpacked page; the game told thirty pictures a second, so this says nothing about speed.

| way | what happens |
| --- | --- |
| ahead (yaw 10, three minutes) | 130 m to the crossing and over Rama I, then the railing before the temple at (543, -103) for good. A fair end: one sees it. The cabinet at (538, -71) no longer holds anybody |
| right (100) | house front after 45 m |
| left (280) | shop window after 30 m |
| back (190) | caught for about 15 s on a cabinet in the middle of the pavement at (511, 87), then free, 80 m further without a stop |

Ahead, after 20 s at (532, -37), a no-parking sign hangs right before the camera and fills up to the upper third of the picture: four walks of four
(`shots/walk-four-ways.jpg`, left; right the cabinet).

## Later on 28 December

**From the first picture to the first step** (`hud`, "one is set down when the street at the feet is there"), measured in turns, seconds, three runs each. Counted from the
first picture on, for the tap is taken up only when the page has time:

| | before | after |
| --- | --- | --- |
| laptop | 22.2 20.8 22.2 | **14.7 14.3 14.3** |
| phone | 7.5 7.7 8.7 | **4.9 4.6 5.0** |

It is not paid for with a barer street: at the first step about 90 % of the triangles are there on the phone and 60 to 70 % on the laptop, before and after.

**The ground's photographs wait for the first picture of the opening flight** (js/engine.js `photoStream`). How many had come by then was a matter of luck, none to six; the
picture is the same with none (phone 0.12 % of points differ by more than 24, laptop 0.15 %, as much as between two pictures of the same page). Not for links to
places, which look from other heights. MB asked for before the first picture:

| | before | after |
| --- | --- | --- |
| slow phone | 11.0 - 13.3 (limit 12) | **10.7** |
| phone | 10.7 | 10.7 |
| laptop | 14.5 - 15.8 | **10.7 - 11.6** |

No gain in seconds: slow phone, nine runs each in turns, 25.1 on average before and 25.8 after, with 23.5 to 29.5 between single runs.

**The first ten seconds in the street** (`minute.cjs --step --ten`, `--drive` for the car; packed page, in turns, nothing drawn by the card). After the first step a laptop showed
some 10 pictures a second, and 58 a minute later: no single part is slow, the city goes on being built for 30 to 60 seconds and all of it presses into the same
pictures. Building had a fifth of the time since the last picture, so long pictures made the next ones longer. Now, for 20 s after the eye has come down into
the street, it has 6 ms of each; the streets go before places more than 1.5 km off (js/engine.js `stream`, js/hooks.js `runJobs`). (In the "after" of this table the signs of
Siam's blocks were painted one by one as well; alone that was no proven gain, and js/hero/sign.js now has its owner's own way for it.)

| | pictures in 10 s, before | after | tasks over 100 ms, before | after |
| --- | --- | --- | --- | --- |
| laptop, on foot | 92 110 96 | **152 136 129** | 33 25 30 | **12 20 16** |
| laptop, by car | 107 87 | **130 124** | 34 43 | **18 21** |
| phone, on foot | 268 280 | 282 276 | 4 4 | 1 2 |

Not paid for with a street that is finished later: laptop on foot 44 31 45 s before, 40 44 45 s after. Tasks over 50 ms are about as many as before (89 and 83 on average), only shorter.
What did not help: the 6 ms for good instead of for 20 s. The slow phone then had its last streets later (68 s and more than 70, against 63 and 48).

Once more with everybody's work merged, js/engine.js and js/hooks.js alone exchanged, laptop on foot, three runs each. **It has a price:** the work is put off, not
saved, and the third ten seconds have fewer pictures than before.

| | before | after |
| --- | --- | --- |
| pictures, 0 to 10 s | 97 110 66 | **151 109 163** |
| 10 to 20 s | 154 157 110 | 168 178 167 |
| 20 to 30 s | **415 434 163** | 227 165 230 |
| tasks over 100 ms, 0 to 10 s | 28 24 45 | **14 26 9** |
| streets and Siam's blocks finished after, s | 29 28 41 | 27 30 39 |

**Corrected:** I wrote that a laptop does not hear the tap on Walk for 6 to 9 seconds. That was the tool: Playwright's click() waits for the page before it presses. Pressed as a
finger does it, the page hears it within 0.01 to 0.24 s. The wait itself is real, it only lies after the tap. When Walk or Drive is tapped as soon as the first
picture is there, seconds from the tap to the first step: laptop on foot 12.5 to 16.3, by car 20 to 24, phone on foot 3.6 to 4.5. This change does not alter that.

## From the tap to the first metre

Tapped as soon as the first picture is there, packed page, nothing drawn by the card, `minute.cjs --step --ten` (and `--drive`), before and after in turns. Seconds from the tap
to the first step or metre:

| | before | after |
| --- | --- | --- |
| laptop, on foot | 19.0 19.5 19.6 | **4.6 3.6 4.0** |
| laptop, by car | 28.2 25.6 31.1 | **9.0 9.3 9.5** (aim 8) |
| phone, on foot | 3.8 3.4 3.8 | **2.1 2.0 2.1** |
| phone, by car (one run) | 10.2 | **3.5** |
| slow phone, on foot (one run) | 12.7 | **2.7** |

The first picture comes no later. What the seconds were, laptop by car, one run with marks, from the tap on (it came 1.3 s after the first picture):

| s | what | needed for the first metre? |
| --- | --- | --- |
| 0 - 9 | the game is set up. All its files are there after 1 to 2 s; the rest is waiting: a timer of 30 ms took 4.2 s, one `await` 3.2 s | the interface and the car, a second of work |
| 9 - 21.5 | the loop in panels.js, until its limit. It waited for "no work left anywhere in the city", and the ground there was made firm and cleared again in turns | ground and solid things within 34 m |
| 21.5 - 23 | a blink of dark, the car | yes |

On foot the same setting up took 9 to 15 s, and coming down 3 to 10 s: for ground 50 m round, trees, poles and the last of Siam's blocks near by.

The cuts, one commit each. Laptop on foot, two runs each: before 15.3 18.1, with the first 10.5 9.7, with the second 5.1 5.5, with all 3.7 5.7.

1. js/main.js: where long pictures follow upon each other the browser lets timers, files and answers of workers wait. After a picture of more than 40 ms they have their turn first.
2. js/play/index.js, on foot over Siam: down one second after the ground carries 30 m round, whatever trees, poles or blocks are still missing. Jumps to other places wait as before.
3. js/play/hud/panels.js, js/play/solid.js, by car: a second for work elsewhere, no more; what has been made firm for somebody about to come down is not cleared. 17 -> 12 s.
4. js/play/hud/start.js: ground and street there are made from the tap on, by car too, while the game is still being set up.

**What it costs.** One comes down into a street that is still filling in: at the first step the laptop has about 70 % of its triangles on foot (2.4 of 3.4 million), by car 3.0 of 4.2, and the
rest within 13 to 20 s. By the clock that is as early as before. And it does all this while one walks: 57 to 71 pictures in the first ten seconds on foot instead of 129 to 147, by
car 79 to 112 instead of 97 to 131. The gain of the chapter above is used up by it on a laptop. A phone has as many as before.

Pictures (left before, right after, a minute after the first step): eyes-landing.jpg. With everything drawn this machine takes the tap two minutes late, when nearly all stands. So they show that one arrives
rightly, not how bare the street is at the first step; for that there are only the numbers above.
