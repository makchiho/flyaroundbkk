# What the page holds in memory

A phone closes a page that takes too much, without a word. Measured on 27 December on a page as big as an iPhone 15's, 95 s after opening, still in the first flight over Siam:

| | scripts | arrays | buffers on the card | renderer process | card process |
| --- | --- | --- | --- | --- | --- |
| live site | 133 | 225 | 333 | 0.7 GB | 1.0 GB |
| thailand 6f96ca10, packed | 207 | 487 | 335 | 1.5 GB | 1.3 GB |
| the same day, after the work below, packed | 158 | 275 | 331 | 1.1 GB | 1.3 GB |

(MB; no graphics card here, so the last column contains the card's own memory.)

- `heap.cjs URL NAME`: this table, four times 12 s apart.
- `holders.cjs URL NAME [walk]`: a snapshot of the heap; for every array over 200 KB the way that leads to it, summed by way. On the unpacked page the names can be read.
- `travel.cjs URL NAME [rounds] [seconds]`: ten places one after the other on the unpacked page, again and again; stops if it has not arrived.

Goal: scripts and arrays together in flight at most 1.25 times the live site (447), on foot at most 1.6 times (573). Packed now 433 and 481; the measurements of one run differ by some 20.
`tools/test/memory.mjs --phone` (with `--expose-gc`) holds limits of its own for three places.

What keeps it small:

- A shape that never changes gives its arrays away once the card has them (`stay()` and `frugal()` in js/engine.js). Who writes to one later says `setUsage(DynamicDrawUsage)` before `stay()`.
- A picture made of numbers: `given(t)` in js/hooks.js.
- What only shows close by sleeps packed: `doze(g)` when it is finished, `awake(g)` before it is shown (js/doze.js).
- A function that is kept holds everything beside it: let go of big things by hand (`done()` in js/play/soup.js).
- Back in Bangkok after a journey some 80 MB wait for a minute until the card has taken them; that is no leak.
