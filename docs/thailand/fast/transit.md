# Fast: trains, stations, boats, buses, planes

In short: this part was well inside its limits before and is a little lighter now. What can still be won on the way to the limits of FAST.md lies elsewhere:
of the 1 to 2.3 M triangles of a phone's frame at most 0.07 M are ours, of its 100 to 370 calls at most 21 (25 on board a train).

Measured on the unpacked page (28 December), because the packed one does not tell the parts apart. The whole packed page was not measured for these
changes: they are a tenth of a millisecond, and its numbers waver by more.

## JavaScript a frame

`node tools/dev/transit/pace.mjs`, 600 frames at each place, `transit.update` alone, milliseconds: middle / slowest hundredth / slowest. Before the changes below.
What passengers and vendors in the carriages cost is counted with `folk` and is not in it.

| | computer | phone |
|---|---|---|
| Siam | 0.3 / 0.9 / 1.4 | 0.2 / 0.5 / 0.7 |
| Nana | 0.2 / 0.8 / 1.0 | |
| the river | 0.2 / 0.5 / 0.6 | 0.2 / 0.6 / 0.7 |
| Hua Lamphong | 0.2 / 1.0 / 1.1 | 0.2 / 0.7 / 0.8 |
| Suvarnabhumi | 0.1 / 0.4 / 0.4 | |
| flying over Bangkok | 0.2 / 0.9 / 1.2 | |
| Chiang Mai station | 0.1 / 0.6 / 1.1 | |
| Hat Yai station | 0.1 / 0.6 / 0.9 | 0.1 / 0.7 / 0.8 |
| Lopburi, along the line | 0.1 / 0.4 / 0.5 | 0.2 / 0.7 / 1.0 |
| rice fields, sea, lake | 0.0 / 0.3 / 0.3 | |
| on board, third class at Ayutthaya | 0.3 / 1.1 / 1.5 | 0.2 / 0.9 / 1.2 |
| on board, skytrain at Siam | 0.4 / 2.0 / 3.7 | 0.3 / 0.7 / 1.0 |

## Triangles and calls

`node tools/dev/transit/cost.mjs`, on foot, 30 frames. Thousands of triangles / calls of ours, and of the whole frame. Not changed by what is below.
The page of this tool is a still, which draws the river's reflection at Hua Lamphong and by the river even where no water is in sight: there ours count twice.

| | phone, ours | phone, all | computer, ours | computer, all |
|---|---|---|---|---|
| Siam | 49 / 11 | 2.27 M / 368 | 70 / 24 | 4.16 M / 527 |
| Nana | 44 / 11 | 1.38 M / 246 | 124 / 28 | 2.82 M / 394 |
| the river | 68 / 17 | 1.59 M / 366 | 178 / 50 | 4.68 M / 785 |
| Hua Lamphong | 28 / 12 | 1.59 M / 330 | 175 / 52 | 4.54 M / 712 |
| Suvarnabhumi | 19 / 11 | 0.43 M / 169 | 29 / 17 | 1.00 M / 258 |
| flying over Bangkok | 29 / 7 | 1.92 M / 313 | 91 / 30 | 3.44 M / 471 |
| Chiang Mai station | 18 / 21 | 1.12 M / 200 | 50 / 20 | 3.07 M / 310 |
| Hat Yai station | 33 / 12 | 0.99 M / 153 | 62 / 14 | 2.25 M / 233 |
| Lopburi | 31 / 18 | 1.00 M / 190 | 52 / 18 | 2.44 M / 268 |
| on board, Ayutthaya | 67 / 25 | 1.36 M / 221 | 109 / 33 | 3.55 M / 399 |
| on board, Siam | 52 / 18 | 2.29 M / 340 | 99 / 31 | 3.66 M / 520 |

Memory of all our shapes at Hua Lamphong on the computer page: 11.4 MB, no pictures.

## What was changed

1. **Long pieces of work on arrival.** Where tracks and airfields lie was marked in one go on the page (`clear.js`). Now in pieces of about 3 ms with room for a
   picture between them; in the workers as before. `live.cjs hitch`, four jumps (Siam, Hua Lamphong, Suvarnabhumi, Chiang Mai), the longest piece of `clear.js`:
   **35.5 ms before, 11.7 and under 9 after** (two runs). The marks are the same: 48 million points round twelve airfields asked in the old and the new file,
   none differs. (A first version differed at 6,190 points and was thrown away.)
2. **Garbage.** `Math.hypot` in what runs every frame is `js/play/len.js` now; the clock is read once a frame, not by everybody on a platform; the height of a
   viaduct is asked without making a function each time; a stretch of tunnel, which has no rails to lay, was worked out anew ten times a second and is now
   remembered. `FILES=1 node --expose-gc tools/dev/walk/ingame.mjs PLACE "$(cat tools/dev/walk/minute.js)"`, KB a frame, one run each (files too small for the list
   are not in it):

| | Siam before | after | Hua Lamphong before | after |
|---|---|---|---|---|
| our files in the list | 134 | 42 | 61 | 22 |
| `hypot`, everybody's | 308 | 252 | 245 | 264 |
| the whole page | 1929 | 1798 | 1913 | 1959 |

   At Siam it shows in the whole page, at Hua Lamphong it does not: there the chance of who drives and walks by is larger. The milliseconds of the page moved both
   ways (Siam 3.37 to 2.98 in the middle, Hua Lamphong 3.68 to 4.18) and say nothing.

3. **People of the skytrain's stations** (`js/rail/folk.js`): every decimal handed to a function that is not built in is an object thrown away, ten a person and
   picture. Now all numbers of a person lie in a kept list (`leadFrom`, `strideParts` in js/mod/people.js), and the clock of a platform is read once a picture.
   `node tools/dev/drive/ms.cjs transit --go drive --garbage`, one run each: **52 KB a picture before; after, not among the 25 largest any more (below 18).** By itself
   in Node, 136 people: 0.058 ms and 4 to 5 KB before, 0.027 ms and 0.1 to 0.2 KB after. The same picture: old and new side by side for 7,200 pictures of 750 made-up
   people, 40 million numbers for the card, none differs. The whole page: 1936 KB before; 2010 and 1789 in two runs after: it wavers by more than this.
   `trains()` no longer makes a name for every carriage: 20.8 KB before, 18.6 after, hardly worth it.

Pairs, old left, new right, Nana and Ayutthaya by day and by night: [computer](transit-computer.jpg), [phone](transit-phone.jpg). What differs is the traffic in the
street and leaves in the wind, which are never twice the same.

## Left alone

- `far halls`: the stations farther off are one shape of 20 to 34 thousand triangles, drawn also when they are behind one. Cut in pieces they would cost more calls.
- `trains()` places every train within reach whether one looks there or not: 0.1 ms.
- Our shapes stay in the page's memory after the card has them: 11 MB at most.

## The lettering (28 December, found by the houses)

The words on carriages, boats and signs (28 measurements, 14 to 18 ms here, up to 75 ms in one task on the houses' drive in Hat Yai) were laid out when
the first signal or train came near, in the middle of a drive. Now each word is a job of its own, queued as soon as the railway is ready: on a page
opened at Hat Yai all were done 14.6 s after opening, behind the loading screen, which went at 50 s. Nothing is left of it for the drive. The order, and so the place of each
word on the sheet, is the same. Whoever wants the table waits for a promise (`table()` in `text.js`). The drive in Hat Yai itself was not repeated.

Seen on the way, not a fault of the shapes: from 8 m beside the track at Ayutthaya, looking exactly along it, rails showed through the platform in
some pictures. Only triangles with corners exactly in the plane of the eye did it; half a degree of turn, or leaving those 58 out, and it is gone. That
points to the software renderer of the workshop; it has not been looked for on a real card.
