# hud: what the words, maps and buttons over the picture cost

Tool: `NODE_PATH=$(npm root -g) node tools/dev/hud/cost.mjs URL [phone|desk] [--who] [--only stand,walk,drive,led,fly,map]`, an unpacked checkout. 12 s a case, on the
real page; every order to draw is dropped (no graphics card here), so these are milliseconds of the page's own thread. Single runs, they waver by some 0.03 ms
standing and walking and by 0.1 ms driving. One frame = own scripts (js/play/hud, js/play/map.js, js/ui.js) + styles + layouts + pre-paint + paint + layers of the
whole page, whoever asked for them.

## 28 December, before (7f9ec3370) and after

| ms a frame | phone before | phone after | desk before | desk after |
| --- | --- | --- | --- | --- |
| standing | 0.57 | 0.20 | 0.47 | 0.29 |
| walking | 0.70 | 0.25 | 0.54 | 0.26 |
| driving | 1.04 | 0.66 | 0.72 | 0.63 |
| driving with a way shown | 0.81 | 0.48 | 0.88 | 0.53 |
| flying | 0.30 | 0.17 | 0.41 | 0.14 |
| styles asked for in the middle of a script, a second (standing) | 60 | 3 | 31 | 2 |

The map after the touch on "Anywhere": there in 10 ms before and after, whole in about 1 s on the phone (files from this machine: the line is not in it). What the
closed map keeps: heap within the noise (1 MB); pictures of squares 8.3 MB before, 4.7 MB after on the phone (3.5 MB of them are the small map's).

## What it was

- `over.js` asked the window for its size at every frame (`innerWidth`): the browser goes over the styles of the page first. Now `size.js` keeps it.
- The light on the loading bar (`#load i::after`) ran on unseen for the whole game: styles and pre-paint at every frame. It ends with the loading.
- The small map asked for its own width, and named a font for the N on its rim, thirty times a second: both make the browser work out styles. The width is asked
  for when the window has changed, the N is a small picture made once (again when the letters have arrived).
- The language of the browser was asked for with every word.
- Names in the world: written only when they have moved, a box of their own (`contain: strict`), goals moved by the graphics card.

## What is left

- Driving: the number of the speed changes up to ten times a second, one layout and one paint each. The rest is the small map turning.
- `document.fonts.check` in a frame is dear (0.03 ms): tried for the N, taken back.
- There is no blur behind anything (`backdrop-filter`) and nothing animated without end in play, but the thumb shown to a newcomer until they walk.
- Not measured: a real phone, and what the text shadows cost its graphics card. They lie on layers that are painted only when words change.

Pairs of pictures (`tools/dev/hud/shots.sh`: folk, cmphone, fold, talk): the same to the dot but for squares of the small map that were still on their way.

## From "Walk" to the first step

`node tools/dev/hud/firststep.mjs URL desk|phone 3`: nothing is drawn, files from this machine, the tap as soon as the words stand there. Seconds, three runs each,
th/next of 28 December, 10 h, against the same with this work:

| | before | after |
| --- | --- | --- |
| laptop, one walks | 11.7 12.2 12.4 | **8.3 8.4 6.9** |
| phone, one walks | 7.3 7.6 7.4 | **3.9 3.3 3.7** |
| laptop, pictures a second until then | 3.2 - 4.5 | 2.4 - 2.5 |
| phone, pictures a second until then | 10 - 11 | 5 - 6 |

(Before that the search for the nearest street came on top, about 3 s on the laptop and 1 s on the phone, whose answer was not used over Siam.)

What it was:

- One waited until no work for the streets was left at all. Over a city there are 300 such jobs far off, so it was always the limit of eight seconds that set one
  down. Now the street itself counts: ground, pavements, what was made by hand within 60 m, poles and stands; the rest holds nobody up for more than a second.
- The worker of the roadside built thirty models in a row, 5 s, before it said where they stand. Now a question goes first, the models in between.
- What stands within 25 m of the place has its models built first, and one is set down when they are there (4 s at the most).
- What was made by hand right there took turns with the streets of the whole city. While somebody waits it goes first.
- All this begins with the tap (js/play/hud/start.js, `prepare`), not when the game has come.

The price: the opening flight runs less smoothly for those seconds, and on the laptop models further off than 25 m go on arriving for up to 8 s after one stands (before,
they were there or up to 5 s late). Seen drawn on the computer: street complete on the way down and the same a minute later; but that machine draws one picture a second, so
the worker had more time than on a real one. Tried and dropped: the small steps of the roadside run between two pictures as well (no gain).

What is left on the laptop: 3 to 5 s until the game has taken the tap up, most of it work on the squares round Siam in 200 ms pictures.

Second round, with th/next of 12 h (which had become quicker by itself: laptop 7.1 s, phone 2.8 s, means of six runs): the models near by are sent for as soon as the poles have their
places, not only when all else is ready: laptop **6.3 s** (5.6 to 7.1), phone 2.6 s (no gain, within the noise). The aim of 5 s on the laptop is not reached: about 3 s of it pass until
the game has taken the tap up, 1 to 2 s until poles and stands have their places, 1.5 s for their models and what is made by hand near by.
Tried and dropped: no work at all for the rest of the city while somebody waits (laptop 1 s slower: some of what is awaited comes out of that queue); 0.4 instead of 1 s of grace
for the streets around (0.3 s, within the noise, and houses might be missing).

### The picture while one waits (28 December, evening)

`firststep.mjs` now also says how long the picture stood still until the first step: in the middle, one time in ten, at the worst.

- The work somebody waits for took 40 % of a picture's time, up to 80 ms, and up to 60 more for what is solid: long pictures made the next ones longer. Now it is the same for each
  picture (`awaited.most`): 8 ms and 4 for what is solid on a phone, 28 and 14 on a computer.
- The player's own body was made in one go (0.2 s on the phone, 0.5 s on the laptop): in nine pieces now (`making` in js/play/hero/figures.js).

| | before | after |
| --- | --- | --- |
| phone: first step, s | 2.9 (2.5 - 3.3) | 2.8 (2.4 - 3.2) |
| phone: still, ms, middle / 1 in 10 / worst | 125 / 217 / 330 | 74 / 129 / 204 |
| laptop, in turns: first step, s | 7.5 (6.6 - 8.5) | 7.2 (5.3 - 9.0) |
| laptop: still, ms | 316 / 490 / 756 | 233 / 395 / 571 |

(Means of four runs on the phone, six on the laptop; this machine was slower than at noon.) A limit on the queue is no limit on one job: single ones of 40 to 150 ms are left, the hospital's and
the shops' signs (js/hero/sign.js, js/hero/pathum/hospital.js), the print of the roadside (js/th/roadside/sheet.js, 173 ms to hand its picture to the card), shaders seen for the first time.

### Menus and driving (28 December, evening): looked at, nothing changed

- Opening the menu 2 to 7 ms of script, each of its pages 2 to 12 ms (departures most), closing 2 to 3 ms, phone size and computer; the longest of the 16 pictures after it was mostly
  18 to 27 ms, as when nothing is opened. More only at the passport (36, 36 and once 99 ms on the phone, 53 on the computer), the jobs (46) and the radio (68, computer only); on the computer
  one picture of 100 ms also came with nothing opened, so single long ones there are not surely the menu's. Measured once each, with a script that is not in the repository.
- Driving along a way, phone, `cost.mjs --only drive`: 0.27 ms of script a picture for all that is written over it, 0.2 ms styles, 0.17 ms layout, paint and layers. The small map is the
  dearest single thing with 0.05 to 0.08 ms. What the graphics card pays for it cannot be measured here.

### Until the tap is taken up (28 December, night)

**A correction.** "3 s pass on the laptop before the game has taken the tap up" was measured with the 126 single files of the checkout, each level of which waits for a picture. A visitor has
the packed page. There (`tools/build.mjs`, laptop size, nothing drawn, files local) it was 0.5 to 1.2 s, and 0.2 to 0.3 s on the phone. The 5 to 6 s between `shown` and `foot` of
`tools/dev/eyes/minute.cjs` are not the game's either: the browser that tests presses 4.7 to 5.4 s after the first picture; from the press to `foot` it was 0.15 to 0.4 s (50 Mbit/s, four runs).
Nothing single holds the page: pictures of 150 to 500 ms on this machine, and between them the parts of the game set up one after the other.

- `hud`, which takes up the tap, is set up before `online` (js/mods.js): packed laptop 0.6, 0.6, 0.9 s (was 1.0, 1.1, 0.5), phone 0.17, 0.19, 0.22 s (was 0.29, 0.24, 0.20).
  A small gain, partly within the noise.
- What is being done ("Loading the street") stands under the word in the next picture, not after four seconds, and "Landing ..." from the first quarter of a second of the way down, not
  after three and on the first way down never. From tap to first step there is always a word now.
- Packed, tap to first step, three runs each in turns: laptop 7.0 s before (6.5 - 7.6), 7.6 after (6.5 - 8.7), phone 3.1 before, 2.7 after. **The laptop is no faster by this**: what it
  waits for is the street, not the tap.

### The large single jobs after Walk: tried, and left as they were (28 December, night)

Packed page, nothing drawn, files local, tap in the first seconds, builds in turns. "Still" is how long the picture stood: middle / one time in ten / worst, ms.

| laptop size | put down after | still |
| --- | --- | --- |
| as it is (6 runs) | 7.5 s | 247 / 454 / 590 |
| roadside print to the card in strips (6 runs) | **8.6 s** | 222 / 394 / 656 |
| as it is (5 runs, another round) | 6.9 s | 218 / 391 / 565 |
| strips, and the signs of js/hero painted within `awaited.most` (5 runs) | 7.9 s | 232 / 444 / 622 |

- The print (2048 x 2384) does take 113 to 144 ms whole and 13 to 23 ms a strip. But the strips take the queue's whole share for some five pictures, and all else that is waited for stands still
  meanwhile: a second on this machine, where a picture takes 200 ms. Where pictures are quick it would be some 80 ms (reckoned, not measured), so with a real card it is worth another look.
- The signs of js/hero, painted later, came on top of the queue's share, and on a phone 1 to 11 of 750 were still missing when one stood there, in 4 of 6 runs.
- New shaders on the way down: 9 to 14 (dust and spray, tracks, roadside, its fumes and glow, person, transit, some without a name). All but one small one already go ahead through `warm()` of js/engine.js
  and stay hidden until they are ready. The 30 to 97 ms seen here come from this browser: it has no KHR_parallel_shader_compile, so three.js takes every program for ready at once.
- How late a tap is heard: sent straight to the browser (CDP `Input.dispatch...`) 1 to 3 s after the first picture it was heard after 14, 185, 40 ms (laptop) and 399, 426, 289 ms (phone), and answered on the
  screen after 0.5 to 0.7 and 0.4 to 0.7 s. `locator.click()` of the testing tool on the same laptop page: heard after 3.5 s. It waits for the page several times before it presses.

### What the seven seconds are made of, and what holds one up in the air (28 December, night)

Packed page, laptop size, nothing drawn, files local; means of three runs, ms of our own work from the tap until one is put down (6.7 - 8.5 s, 23 to 29 pictures):

| what | ms |
| --- | --- |
| drawing the picture (three.js and js/engine.js) | 1111 |
| js/hero/kit.js: the houses made by hand | 607 |
| the player's own body | 510 |
| print of the roadside: painting, and to the card | 695 |
| clearing memory | 493 |
| distant heights of the whole country (`far`, js/land/sources.js) | 457 |
| signs of js/hero | 430 |
| traffic | 332 |

To the graphics card go some 85 MB: shapes 37 to 46, print of the roadside 20, soil 16 to 19, signs 1. (An earlier count of 125 to 200 was wrong: it took the whole canvas for each small patch.)

Tried on that and **taken back**, seven runs each in shuffled order, put down after (median, s):

| | laptop | phone |
| --- | --- | --- |
| as it is | 7.3 | 3.1 |
| not waiting for the country's woods in the middle of Siam, which came last of all on the laptop | 7.5 | 3.3 |
| what stands along the road finds its place while its print is still being painted | 7.2 | 3.3 |
| order of work by where one will stand, not by where the flight is | 8.4 | 3.2 |
| all three, and pauses inside `far` | **8.2** | 3.2 |

Whatever is no longer waited for only makes room for the next thing: the time is the sum of the work, not one late piece. Fewer than seven runs said the opposite twice (8.6 against 10.6 s at
50 Mbit/s, three pairs): do not believe three runs here.

**The player was missing.** On the laptop one stood in the street 0.3 to 2.3 s before one's own body was there (7 of 10 runs). The nine pieces it has been made in since the evening each waited for a whole
picture: 3 s for half a second of work. Another part of the team had found the same and mended it first (js/play/hero/figures.js and index.js: no pause after tiny pieces, the pictures come together with the
shape). That one is in use. Tried here on top of it and **dropped**, ten runs each, shuffled:

| | that alone | and pieces that pass a message instead of a timer, files asked for at the tap |
| --- | --- | --- |
| laptop: body missing after the way down | 3 of 10, up to 1.2 s | 0 of 10 |
| laptop: in the street and to be seen, mean | 8.7 s | **9.3 s** |
| phone: the same | 3.8 s | 3.6 s |

What comes earlier for the body comes later for the street. Not seen in a picture: where pictures are drawn here one takes more than a second, and the body still came some ten pictures late (seen before that merge).

This machine grew slower during the evening: the very same build took 7.3 s, later 8.1. Compare only what was run in turns. The state after merging `th/next` against the one before, nine runs each:
laptop 8.6 against 8.2 s on average, phone 3.5 and 3.5; within the noise.

On the way down the stick and the buttons of a phone are hidden: there is nothing to steer yet (seen, packed page). "Loading the street" and "Landing ..." were seen there too, phone and computer.
