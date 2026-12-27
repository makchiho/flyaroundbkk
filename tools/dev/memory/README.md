# What the page holds in memory

A phone closes a page that takes too much, without a word. Measured on 27 December on a page as big as an iPhone 15's, 95 s after opening, still in the first flight over Siam:

| | scripts | arrays | buffers on the card | renderer process | card process |
| --- | --- | --- | --- | --- | --- |
| live site | 133 | 225 | 333 | 0.7 GB | 1.0 GB |
| thailand 6f96ca10, packed | 207 | 487 | 335 | 1.5 GB | 1.3 GB |

(MB; no graphics card here, so the last column contains the card's own memory.)

- `heap.cjs URL NAME`: this table, four times 12 s apart.
- `holders.cjs URL NAME [walk]`: a snapshot of the heap; for every array over 200 KB the way that leads to it, summed by way. On the unpacked page the names can be read.
