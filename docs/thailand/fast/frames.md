# frames: the page's own work

Tool: `node tools/dev/fast/bench.cjs URL [phone|desk|both]`, one minute each on fixed ways (`ways.json`), begun when everything stands. Packed page.
This is a quiet machine with 4 slow cores and no graphics card: nothing is drawn, every order to draw is counted and dropped. So these are the scripts
and what they hand to the card, not a frame rate, and a phone is only imitated (its page, not its processor). They compare with each other, before and after, on
the same machine. Single runs. The limits are those of `FAST.md`: 4 ms in the middle, 10 in the slowest hundredth, nothing over 50; 0.7 M and 200 calls on
phones, 3 M and 500 on computers. Reflections are not counted.

## Before (354618512, 28 December)

| page | where | how | ms middle | slowest 1/100 | slowest | tasks > 50 ms (longest) | M triangles middle / most | calls middle / most | way |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| phone | bangkok | walk | 13 | 27.7 | 76 | 1 (81) | 1.74 / 4.5 | 292 / 593 | 320 m |
| phone | bangkok | drive | 13.6 | 32.8 | 112 | 6 (117) | 1.77 / 2.88 | 302 / 401 | 527 m |
| phone | bangkok | fly | 10.2 | 19.2 | 30 | 1 (330) | 1.88 / 3.2 | 295 / 415 | 1792 m |
| phone | nan | walk | 8.8 | 17.7 | 44 | 0 | 0.72 / 1.4 | 112 / 250 | 363 m |
| phone | nan | drive | 7.6 | 15.6 | 31 | 0 | 0.75 / 1.27 | 94 / 246 | 882 m |
| phone | nan | fly | 6.4 | 11 | 20 | 0 | 0.58 / 0.93 | 78 / 206 | 1801 m |
| phone | doi suthep | walk | 6.2 | 10 | 19 | 0 | 0.64 / 0.96 | 64 / 137 | 358 m |
| phone | doi suthep | drive | 8.8 | 23.3 | 64 | 3 (65) | 0.76 / 1.43 | 112 / 260 | 380 m |
| phone | doi suthep | fly | 6.8 | 11.7 | 40 | 0 | 0.54 / 1.01 | 83 / 221 | 1800 m |
| computer | bangkok | walk | 22.3 | 34.6 | 51 | 1 (52) | 2.96 / 3.99 | 417 / 512 | 253 m |
| computer | bangkok | drive | 26 | 53.1 | 164 | 28 (168) | 3.01 / 4.31 | 429 / 540 | 442 m |
| computer | bangkok | fly | 21 | 36.4 | 97 | 5 (97) | 3.09 / 4.55 | 457 / 579 | 1798 m |
| computer | nan | walk | 14 | 28.3 | 51 | 3 (139) | 2.45 / 3.91 | 191 / 454 | 363 m |
| computer | nan | drive | 12.2 | 21.5 | 56 | 4 (112) | 2.67 / 3.56 | 209 / 346 | 802 m |
| computer | nan | fly | 10.9 | 18.5 | 56 | 1 (58) | 1.85 / 3.07 | 155 / 442 | 1792 m |
| computer | doi suthep | walk | 9.2 | 16.1 | 72 | 4 (192) | 2.37 / 2.93 | 130 / 212 | 331 m |
| computer | doi suthep | drive | 12.8 | 28.3 | 65 | 10 (77) | 2.62 / 3.85 | 201 / 424 | 281 m |
| computer | doi suthep | fly | 12.8 | 22.8 | 31 | 0 | 2 / 2.92 | 172 / 319 | 1799 m |

The middle of a frame is over the limit everywhere: 1.5 to 3.4 times on phones, 2.3 to 6.5 times on computers. A car that stands in a queue or against
a bank is set down thirty metres further on (Bangkok 10 times, the mountain road 25): some of the long tasks there belong to that.

## Done

**Lists of numbers go to the card only when they change** (`js/upload.js`), and `warm()` walks through the scene only when something has come, gone or changed its material.
three.js sent every list (light maps, lamps, sizes of trees) anew whenever the material changed. Phone page, Rama I, per frame: `uniform4fv` 775 before, 17 now.
Milliseconds in the middle, 20 s each, in turns, two pairs, packed: walking 13.4 and 15.2 before, 12.8 and 11.8 now; flying 13.6 and 12.6 before, 12.0 and 10.8 now.
About 2 ms, on this machine; two pairs, so the size is rough.
Same picture: `tools/dev/fast/truth.cjs` read 46,186 numbers back from the card after the draws, none differed; `tools/test/upload.mjs` does the same without a card.
Pairs of pictures (Siam Square, Yaowarat, a street at night) differ by traffic and people, and by which trees flower: that changes from one
loading to the next in the old build as well.
