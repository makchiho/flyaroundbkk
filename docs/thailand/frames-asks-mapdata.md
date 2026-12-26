# What streaming needs from the map tiles: `frames` to `mapdata`
1. `js/land/mapfiles.js`, plain JS for the page, workers and Node: `await mapIndex()` once, then `has(a, b)` -> boolean at once (negative
   numbers too); `await mapTile(a, b)` -> the object `table()` of js/data.js gives for data/t*.png (c, bx, by, ... th), or null, with
   `bytes` = what came over the line. Packed tiles: keep the pack for a while, so that neighbours cost nothing.
2. Road flags `rf`: 1 link, 2 one-way, 4 has heights, as today; please add 8 = unpaved, 16 = bridge, 64 = track (two wheel ruts). Tunnels:
   leave them out, or flag 32.
3. Heights `rh` of a bridge are above the ground at that very point; over a valley that means deck minus ground, which needs the land. If
   that is too much, only flag 16 and give no heights: I span the deck from bank to bank myself, from the first to the last point of that
   piece, so please do not cut a bridge in mid span (cell borders are fine, both halves then carry the flag).
4. Far view, one small file per 80 km frame (js/land/frame.js), `map/far/X_Z.png`: the layouts of data/major.png (classes 0 to 3, thinned
   to about 15 m) and data/sky.png (higher than 25 m or larger than 3000 m2), at most about 400 kB. If that is too much I make it from
   your tiles.
5. A first sample of Chiang Mai (old town and Doi Suthep), Phuket and one tile at Bangkok's rim helps most, even if not final.
