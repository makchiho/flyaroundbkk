# Fast: Bangkok's hand-made blocks and the way back

Emulated iPhone 14, unpacked page, with `th/half`. Highest moment of the page's process: `tools/dev/memory/back.cjs DIST OUT.json` (Siam, Mae Hong Son, and back).

## The way back to Bangkok, 28 December

| | before (fb2a03c37) | after (f1d95c286) |
| --- | --- | --- |
| highest moment on the way back | 1422, 1422, 1517 MB | 1153, 1217, 1179, 1221, 1145 MB |
| the map goes down after | 16.6 to 19.4 s | 15.6 to 16.6 s |
| first start, for comparison | | 1019 to 1071 MB |

The limit is 1000 MB: **not reached**. Three later runs for pictures took 22 to 24 s until the map went down; whether that was the machine is not known.

What helped:

- The map waits only for blocks within 520 m; the others are built once one can see. They stand 4 to 12 s later. Never old land and new city side by side.
- The next block begins only when the last one's shapes are on the card (`apart.wait`, js/hooks.js), at the longest after 4 s.
- The land's helper ends when the scene comes home (js/land/stream.js); the map's helper 0.4 s after its last square instead of 10 s, while a landing is on.
- Bangkok's far view waits until the map is down (`ownFar`, js/engine.js).

What did not: leaving out the map's shading of hills.

What is left at the highest moment (second 5 to 6): the squares' helper with 159 to 177 MB beside the map's with 142 to 158. After the landing the far view's helper
(117 to 150) beside the trains' (42).

Looked at after the return, against the page before: Siam to the east and west, Ratchaprasong, Lumphini, Silom, from the pavement, by day. Nothing was missing. Not tried on a real phone.

## Not begun

The first start on a phone (which of the nine blocks the first picture needs), and triangles and calls by block on a computer.
