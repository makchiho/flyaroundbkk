# Fast: the detailed people near the player

js/th/folk/close.js, the mesh `close 0` to `close 3`: what it sends to the graphics card while one drives by.

## Which of the two it was: the tables, not the bodies

Two tables hold where every bone is, in this picture and in the last one. Both were sent whole in every picture as soon as one person was near: 0.151 MB on the phone (12 places), 0.327 MB on the
computer (26). Whole bodies written into the buffer were a tenth of that.

The 2 GB in 48 s that started this are a slip of the counting: three.js hands the whole array to `bufferSubData` and says beside it which piece is meant; `tools/dev/houses/towns.cjs` added up the
whole array (25.4 MB on the computer, 11.9 on the phone) each time. 2033 MB were 80 bodies, really about 50 MB. The tables were not in that number: they are pictures, sent by `texSubImage2D`.
Other lines of that list that are written piece by piece are too high in the same way.

## Before and after

48 s at 60 km/h, set down along the road at each picture, one run each, not packed. MB in all. "Loads": bodies written into the buffer. Hat Yai: the street of `towns.cjs`, 10:00; Bangkok: Rama I to
Asok, 18:00.

| | tables before | after | bodies before | after | loads before | after | tables and bodies, middle picture | after |
|---|---|---|---|---|---|---|---|---|
| Hat Yai, phone | 151.8 | 1.3 | 23.6 * | 15.0 * | 21 | 5 | 0 | 0 |
| Bangkok, phone | 185.0 | 6.2 | 20.1 | 21.7 * | 38 | 15 | 0.151 | 0 |
| Hat Yai, computer | 483.9 | 16.5 | 28.2 | 14.9 | 53 | 27 | 0.327 | 0.013 |
| Bangkok, computer | 530.4 | 15.0 | 52.0 | 24.5 | 98 | 46 | 0.327 | 0.006 |

\* 12 MB of these are the buffer itself, made when somebody is near for the first time; in the others that was before the 48 s began.

The slowest hundredth was then still a body being written, 0.5 MB on the computer (0.9 before): see the next part. At 25 km/h in Hat Yai, phone: tables 145.3 before, 34.5 after, though more than three times as many people were near in the
second run (other people came along: bodies 18.0 and 31.4 MB, loads 11 and 35). Bodies are not cheaper there.

## What was done

- The two tables take turns: what was this picture's is the last one's next time, and the card has it already.
- Only rows of those who are there are sent, neighbours in one call (`send()`). By hand, because `copyTextureToTexture()` asks the card five times for its state.
- A place remembers whose shape lies in it (`key`). Whoever comes back, or has the same shape, finds it there; a new body goes to the place that has been empty longest.
- Whoever is out of the picture within a second is not dressed (`brief()`), nor made finer: the crowd's figure does, as it did while the tailor was busy. Only for those who go by faster than 8 m/s,
  as seen from the eye; whoever rides along is not meant, and on foot nothing changes. A newcomer waits one picture until their speed is known.

## A body in pieces

A new body goes into an empty place piece by piece, 4000 corners (0.24 MB) and 12000 numbers of its triangles (0.05 MB) a picture: a coarse one takes up to four pictures, the finer one up to eleven.
Until it is whole the crowd's figure stands there, as it does while the tailor is busy; then it fades in as before. Still pictures get it at once. Bangkok, 60 km/h, 48 s, one run each, tables and bodies together, MB:

| | slowest hundredth before | after | heaviest picture before | after |
|---|---|---|---|---|
| computer | 0.566 | 0.288 | 1.091 | 0.313 |
| phone | 0.013 | 0.155 | 12.079 * | 0.307 |

\* the buffer itself, made in one go when somebody is near for the first time (12 MB on the phone, 25 on the computer). In the other run it was before the 48 s began. It is gone since, see the next part. On the phone the slowest
hundredth is higher because a body now takes several pictures, and because 15 came instead of 10. Making bodies ready at twice the distance was not tried: the pieces were enough.
`card.cjs` again: 1211 rows and 1170 of the picture before, none wrong; `tools/test/folkclose.mjs` compares every corner and triangle written with the shape.

## The empty buffer

When somebody came near for the first time the whole buffer went to the card, nearly all of it zeros. Now the card is told only how large it is (`room()`, as in js/th/kit/pool.js), and the pieces of the bodies go
straight there. The page keeps no copy of its own any more; it does not need one, for it loads again when the card is lost (js/main.js). `tools/dev/heads/first.cjs`, small stage, three runs each:

| | MB in the heaviest picture before | after | ms in the calls to the card before | after | MB kept in the page before | after |
|---|---|---|---|---|---|---|
| phone | 12.08 | 0.29 | 6.8, 3.9, 4.8 | 0.3, 0.1, 0 | 12.1 | 0.1 |
| computer | 25.74 | 0.36 | 11.6, 17.5, 25.4 | 0.1, 0.1, 0.1 | 25.7 | 0.3 |

These are the milliseconds of the page, not of the card or the browser's own process behind it. The picture in which the buffer is made (a little before) took 4 to 5 ms with both versions. `card.cjs`: 955 rows and 923 of the
picture before, none wrong. `pair.cjs`: 191 to 565 dots differ by more than 8, no more than the old version from itself. `folkclose.mjs` now looks at what was written to the card, all ten lists and the triangles.

## The same looks

- `tools/dev/heads/card.cjs`: people come and go for 400 pictures, and after each both tables are read back from the card: 1547 rows, and 1499 rows of the picture before, none wrong. The same for the old version.
- `tools/dev/heads/pair.cjs`: eight people in both versions, moving, still, near, by day and by night. Not the same to the dot, but neither is the old version against itself (hands are held a
  little differently each time). Dots that differ by more than 8 of 255 in the first run, old against new / old against old: day 1148 / 160, 599 / 643, 1763 / 1126; night 318 / 336, 335 / 345, 441 / 545.
  The first stood out, so moving by day was taken twice more: old against old 334 to 2786, old against new 328 to 2550. That is chance, not the change.
- What does change by intent: at speed fewer passers-by turn into the finer figure for their last second (on average 1.1 people before and 0.4 after on the phone in Bangkok, 2.5 and 1.0 on the computer).

Not tried: a real graphics card, the packed page.

## The crowd's own step, Yaowarat at 19:00 on foot

Milliseconds of JavaScript a picture, `tools/dev/heads/crowd.cjs`, 40 s, not packed, this machine's processor. "All" is `update()` of js/mod/people.js; "awake" the part of it in js/th/folk/ (16 people on the phone,
28 to 30 on the computer); "bodies" the part of that in close.js.

| | all: middle | hundredth | worst | awake: middle | hundredth | bodies: middle | hundredth |
|---|---|---|---|---|---|---|---|
| phone, four runs | 1.2, 1.2, 1.1, 1.2 | 3.4, 6.3, 6.3, 4.7 | 5.9, 11.9, 39.6, 9.8 | 1.0, 1.0, 1.0, 1.0 | 2.8, 3.3, 3.3, 3.0 | 0.1, 0, 0, 0 | 0.5, 0.2, 0.3, 0.6 |
| computer, two runs | 2.4, 2.4 | 15.3, 18.2 | 23.4, 20.7 | 1.6, 1.7 | 11.0, 10.2 | 0.1, 0.1 | 1.2, 3.9 |

The computer's hundredth is worth little: with its full reach the page made only six pictures a second here, 261 and 282 in all, so a hundredth is two or three of them, and it got 20 m along. The walker also got
stuck in one phone run (4 m; 135, 116 and 67 m in the others).

Where it goes (runs with `--names`, which cost time themselves; mean ms a picture, with all that is called):

| | phone | computer |
|---|---|---|
| all | 1.07 | 3.97 |
| moving the awake (stir.js), of it posing (pose.js `set`) | 0.43, 0.25 | 1.17, 0.64 |
| what they are up to (mind.js) | 0.27 | 0.72 |
| going through everybody of the streets (`around` in people.js) | under 0.05 | 0.69 |
| looking for free ways (rounds.js `tidy`) | under 0.05 | 0.30 |
| detailed bodies (close.js) | 0.07 | 0.26 |

The phone is well within the 4 ms for the whole page, but its worst pictures (10 to 40 ms) are not explained. On the computer `around` is the first to look at: it goes through every row of every street within reach, with a square root
each, whenever the eye has gone 4 or 6 m or turned a little. The middle and reach of a row do not change until its round does and could be kept. Not done: js/mod/people.js has changes of `people` that are not pushed.

## Garbage

`node tools/dev/drive/ms.cjs CHECKOUT --go drive --garbage --top 500`, computer, driving in Bangkok, KB thrown away or kept a picture, three runs each, old and new in turn.

| | before | after |
|---|---|---|
| the whole page | 2064, 2097, 1818 | 1683, 1787, 1594 |
| js/mod/people.js, all functions | 131, 149, 136 | 34, 40, 32 |
| js/th/folk/pose.js, all functions | 186, 199, 159 | 50, 52, 31 |
| of that `fingers` | 41, 43, 33 | 2.3, 2.0, 1.1 |
| js/th/folk/close.js | 58, 58, 48 | 33, 31, 26 |

What did it:
- `Math.hypot` leaves garbage with every call. js/play/len.js now also has `exact`, `exact3`, `exact4`: the sum of Chromium's own written out, the same to the last digit (five million random numbers each, none different).
  The plain root of js/play/len.js differs in the last digit in four of ten: good for the eye, not for proving that nothing changed.
- Numbers with a fraction handed to a function that is not inlined become objects: in `fingers` the turn is written out in the loop.
- Lists made anew: `[a, b, c][j]`, `const [a, b] = m9`, `set(P, name, ...numbers)`, `for (const [k, v] of map)`, triples pushed onto a plain list (now `Found` in people.js: kept, whole numbers and distances in typed arrays).
- Triangles of a piece on their way to the card (close.js) go through one kept array.

That nothing changed: `same-pose.mjs`, 80,000 poses, every bone the same to the last bit; `same-crowd.cjs`, old and new people.js in one page with the same people, clock, eye, guests, lane and sleepers, 1500 steps on
the phone (4034 people) and 1500 on the computer (12,438): every number meant for the card the same. With a last digit spoiled on purpose (`--spoil`) it reports 1045 of 1500 steps, so it does notice.

Tried and taken out again: `rank()` written out inside `out()`, the distance left in a kept Float64Array instead of returned, and the awake told through `leadFrom()`. js/mod/people.js 34, 34, 31 before and 34, 33, 32 after
(`update` fell by 9 KB, `dist` rose by 10); js/th/folk/index.js 17, 16, 16 before and 16, 17, 12 after. The same crowd to the last bit, but nothing won.

Left: some 28 KB in `update` of people.js itself; where in it is not known. Milliseconds on foot in Yaowarat (`crowd.cjs`, phone, one run each): middle 1.2 before, 1.0 after, but the walker got stuck
after 11 m in the second run (117 m in the first), so that is no proof of a gain. No real computer has been measured.

## Triangles on phones

`node tools/dev/heads/count.cjs before,heads`, phone, on foot at three corners of Siam at 13:00, 40 seconds each, one run. Triangles of all passers-by who have a body of their own, middle and most:

| corner | before | after | people with such a body, middle |
|---|---|---|---|
| 1 | 137,820, 169,168 | 43,751, 50,249 | 10, now 8 |
| 2 | 88,873, 101,459 | 43,337, 47,836 | 7, now 8 |
| 3 | 65,338, 115,627 | 35,068, 40,465 | 6, now 7 |

The player: 14,028 in the picture and 14,028 more in the shadow; now 6,499 and 2,999. At corner 1 the lens is at 2.6 m and the player fills more than half the height: there it stays 14,028, and only the shadow is less.
`tools/dev/roadside/corners.sh` (13:00, one run) says of `close` 113 and 86 thousand before, 20 and 34 after, at corners two and three. The passers-by are not the same ones in both runs.

What was done:
- The player has a middle step of 6,500 triangles, `st-NAME-mid.bin`, 39 KB, fetched on phones only: tools/people/middle.py takes them out of the finest one, on the same corners, the head and hands weighted, seams to the shoes kept.
  It is drawn when the figure fills less than half the height of the picture (back to the fine one at 0.6: with the lens of the stage 2.95 m and 2.40 m). The shadow is thrown by the 3,000 of the crowd's step. In swimming clothes all triangles stay (19 to 21 thousand).
- Bodies of passers-by are thinned where they are sewn, in the worker (js/play/hero/thin.js): the finer to about 8,000, the plainer to about 4,900 (js/th/folk/close.js, `FEW`).
- `budget` 45,000 for all of them: the nearest always gets the finer body, the second only if enough is left for the others; whoever is left over is drawn by the crowd. It counts with averages, and for a moment
  both bodies of one person are there while they change: hence 50,249 at most.
- Passers-by throw no real shadow, before or after, so there was nothing to save.

Looks. `steps.cjs`, player, pose held still, dots of 780 x 1560 that differ by more than 8 and more than 24 of 255 (fine against fine: 0):

| | 3 m | 4 m | 6 m | 12 m |
|---|---|---|---|---|
| four figures, front, back, side, day and dusk | 2105 to 8223, 305 to 1901 | 933 to 6238, 47 to 1538 | 513 to 1892, 16 to 242 | 82 to 477, 0 to 44 |

Side by side, two of them at 3 m from the front and three from behind, no difference was seen. The sewn bodies, two of them (monk, market), against the full finer body: thinned to 7,000 to 8,000 they differ by 42,739 dots at 3 m,
9070 at 6 m and 1609 at 12 m; the old plainer body with its 9,500 to 11,400 by 54,860, 11,989 and 2288. So the thinned finer one is nearer to the full one than the plainer one was, with fewer triangles.
Looked at side by side at 3 and 6 m: folds of the robe are a little flatter, face and outline the same.

Costs and gaps: thinning takes 70 to 300 ms a body in the worker on this machine, so a body comes that much later. Where the steps change is not hidden: the player's changes at about 3 m by the size in the picture,
passers-by fade from one body to the other at 7 to 8 m as before. No real phone has been measured.

The player's change in motion, `drawback.cjs`: the lens draws back from 2 to 5 m and comes forward again, 5 cm a picture, by day, two figures, walking and standing from behind, walking from the front. Dots that differ by more than 8 in the picture of the change and the three after it, against the same way with all triangles: 1175 to 8713 going back, 1409 to 11,943 coming forward.
The way of the lens alone changes 43,008 to 159,065 dots from one picture to the next, and the same way run twice 0. The smoothing over several pictures spreads the change over three or four of them.
Hair, collar, hands and hem enlarged, two pictures before and two after: no jump seen; at 2.40 m some printed stars on a shoulder shift by about a dot. The shadow cannot jump, it is thrown by the same 3,000 at every distance.
A fade of its own was therefore not built.
Shirt and office, the same six ways: 990 to 6095 dots going back, 839 to 6447 coming forward, against 42,150 to 144,516 by the way of the lens. Three rows looked at enlarged: outline, collar, tie and hands keep still; at 2.40 m
the soft edge of the shadow on the back of the plain shirt changes its shape a little.

## Tools

    node tools/dev/heads/crowd.cjs CHECKOUT [phone|desk] [--names] [--slow 4]
    node tools/dev/heads/sent.cjs CHECKOUT,CHECKOUT phone|desk [--from lon,lat --to lon,lat] [--kmh 60] [--hour 10]
    node tools/dev/heads/card.cjs CHECKOUT
    node tools/dev/heads/first.cjs CHECKOUT[,CHECKOUT] [--runs 3]
    node tools/dev/heads/pair.cjs OUT CHECKOUT CHECKOUT
    node tools/dev/heads/same-pose.mjs FOLDER_OF_THE_OTHER_CHECKOUT
    node tools/dev/heads/same-crowd.cjs CHECKOUT OTHER [phone|desk] [--spoil]
    node tools/dev/heads/count.cjs CHECKOUT[,CHECKOUT] [--hour 13] [--secs 40] [--out DIR]
    node tools/dev/heads/steps.cjs OUT CHECKOUT
    node tools/dev/heads/drawback.cjs OUT CHECKOUT [figure ...]
    python3 tools/people/middle.py shirt blossom office blouse [--want 6500]

## Faces that move, December 28

Lids, mouth, smile, brows and a wink travel in one number that was sent before (`iE.z`), those of a child in what two numbers of the crowd leave over: no attribute, no draw, no triangle more. The figures for
phones have 2,976 to 3,000 triangles as before (`tools/people/phone.py`). All seven with picture and mask: 1.68 MB before, 1.58 MB after. 

`bench.cjs URL phone --secs 30 --only bangkok --names --rung 2`, not packed, one run each. Before is c76a34c48, after is everything merged since, the work of all others included: what the faces alone cost cannot
be told from it.

| | walk ms, middle / slowest hundredth | drive | fly | triangles, walk (M) | calls, walk |
|---|---|---|---|---|---|
| before | 13 / 24.5 | 12.6 / 21.8 | 10.9 / 18.3 | 1.03 | 241 |
| after | 13.8 / 28.6 | 14.7 / 22.5 | 12.4 / 21.2 | 1.06 | 243 |
