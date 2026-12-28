# What the page holds in memory

A phone closes a page that takes too much, without a word. Measured on 27 December on a page as big as an iPhone 15's, 95 s after opening, still in the first flight over Siam:

| | scripts | arrays | buffers on the card | renderer process | card process |
| --- | --- | --- | --- | --- | --- |
| live site | 133 | 225 | 333 | 0.7 GB | 1.0 GB |
| thailand 6f96ca10, packed | 207 | 487 | 335 | 1.5 GB | 1.3 GB |
| the same day, after the work below, packed | 158 | 275 | 331 | 1.1 GB | 1.3 GB |

(MB; no graphics card here, so the last column contains the card's own memory.)

- `heap.cjs URL NAME`: this table, four times 12 s apart.
- `start.cjs DIST OUT.json`: a phone's start, second by second: the process, the page and every worker.
- `holders.cjs URL NAME [walk]`: a snapshot of the heap; for every array over 200 KB the way that leads to it, summed by way. On the unpacked page the names can be read.
- `travel.cjs URL NAME [rounds] [seconds] [map|fly|foot] [round of the loss]`: ten places one after the other on the unpacked page, again and again: where the page says it is, what it holds there, lost shapes, errors; stops if it has not arrived. Can take the graphics card away in the middle. `TOUR=5`: only the five places of the long journeys, with the process after each; `GROW=60`: fails when the last round leaves more than that behind.
- `who.cjs URL`: what every worker holds, and which canvases are still kept, by the line that made them.
- `process.cjs URL`: what the renderer process consists of, by the browser's own account.
- `lost.cjs URL DIR [case ...]`: takes the graphics card away, or closes the page as a phone does, and checks that it goes on at the same place (js/again.js).
- `trap.cjs URL DIR`: all places made by hand, from above and on foot, with a trap on every array that has been let go of.
- `twice.cjs URL [block ...]`: builds every block of the district, takes it down and builds it again: the same to the last corner, and no list any longer than before.

Goal: scripts and arrays together in flight at most 1.25 times the live site (447), on foot at most 1.6 times (573). Packed now 433 and 481; the measurements of one run differ by some 20.
`node --expose-gc tools/test/memory.mjs --phone` is the guard: under two minutes, no browser, a limit for each of three places, 15 MB above what they took when it was set.

What keeps it small:

- A shape that never changes gives its arrays away once the card has them (`stay()` and `frugal()` in js/engine.js). Who writes to one later says `setUsage(DynamicDrawUsage)` before `stay()`.
- A picture made of numbers: `given(t)` in js/hooks.js.
- What only shows close by sleeps packed: `doze(g)` when it is finished, `awake(g)` before it is shown (js/doze.js).
- Workers count as well: the unpacked pictures of the land (js/land/paint.js) and its height tiles (js/land/worker.js) go when nobody has asked for them for a while.
- A painted canvas: `spent(t)` in js/hooks.js. One that is only shown far away waits until then.
- A function that is kept holds everything beside it: let go of big things by hand (`done()` in js/play/soup.js).
- Back in Bangkok after a journey some 80 MB wait for a minute until the card has taken them; that is no leak.

What a block of the district from Siam to Ploenchit costs on a phone's page (28 December, collected after every 25 ms of building): alive at most 11 to 21 MB, Erawan 27;
thrown away on the way 33 to 68 MB, Erawan 100 (it was 145; measured before `Row`, js/row.js). The styles, small
models and signs they share take 2 MB. A difference between two pages taken at their highest moment is mostly what has not been collected yet: collect first.

## Bangkok, while one is elsewhere (phones)

As the scene leaves Bangkok's frame, before the new land is fetched, `Kit.fall()` takes down the nine blocks, Silom, Asok and the Elephant Building; the Skytrain of the district and
the landmarks go with them (js/hero/index.js, js/hero/rail.js, js/lm/index.js, js/main.js). On return the same work builds them, nearest first, under the map. Siam to Mae Hong
Son and back, 28 December, buffers on the card: 263 -> 132 MB away; page 345 -> 299. Five journeys: 113, 127, 126, 127 MB away, no growth. The map goes down
when the blocks within 520 m stand, the others follow (numbers of the way back: docs/thailand/fast/hero.md, tool: `back.cjs`).

- What a block gives to something all share has to go through its kit (`k.site()`, signs, `k.prop()`), or it is there twice. Counters of a file start anew with the block: `twice.cjs` finds them.
- Still there: Lumphini (some 14 MB), Wat Pho's distant shape (4), the ground of the district (some 6), Yaowarat, the river and the old town if one has been there.

## The start on a phone, 28 December

Highest moment of the page's process, three runs each: 1384 to 1490 MB before, 1028 to 1061 after (limit in `phone.cjs`: 1110); on foot 717 to 879 (limit 920).
What helped, and what to keep in mind when adding something:

- What a typed array holds lies outside the heap. Setting `array = null` leaves it there until the next big cleaning: `scrap()` in js/row.js gives it back
  at once. Only for an array nobody else holds. Whether somebody does can be measured: keep a `WeakRef`, let the browser clean up, and see what is left.
- Two things break without a word when an array is emptied too early: one that is still in line for the worker (the job is lost and the start never ends),
  and the arrays of the cells, which are read again for walls, houses near by and the far blocks. So `letGo` in js/engine.js must not call `scrap`.
- Less garbage alone does not lower the highest moment: the browser then cleans up less often.
- `Row` instead of a plain list for numbers that are only added to. Its numbers are in `.a`; `row[5]` throws.
- Without `th/half` (tools/half.py) a phone opens the whole photographs: HALF in `start.cjs` lays a folder of them over it.


What a block of the district from Siam to Ploenchit costs on a phone's page (28 December, collected after every 25 ms of building): alive at most 11 to 21 MB, Erawan 27;
thrown away on the way 33 to 68 MB, Erawan 100 (it was 145; measured before `Row`, js/row.js). The styles, small
models and signs they share take 2 MB. A difference between two pages taken at their highest moment is mostly what has not been collected yet: collect first.
