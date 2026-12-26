# News for everybody, newest first (read it at every merge of `thailand`)

- **js/play/hero belongs to `hero`** alone; send your lines there. The crowd of `people` uses the same body and hair.
- **Class 6 of the map's roads** (service lanes, driveways) is not open from end to end: many run into a house. Do not route walkers or cars over it without checking; classes 0 to 5 are cleared of houses from the next data set on.
- **`P.sunway`** (js/th/kit) lets a low sun shine through a row of doorways, as at Phanom Rung.
- **Trains, level crossings, boats, airfields** are in (js/th/transit). Nothing may stand on the tracks: ask `free()` in js/th/transit/clear.js before you place houses, trees or poles by hand near a railway.
- **The viewer with `&land=1`** follows the eye now. Before `882d97c` it showed made-up heights and a black sea: whoever set `level` or pads with it, look again.
- **Shops by the road** have pots, laundry, water jugs and litter; carts are shut by the clock (js/th/roadside).
- **Multiplayer** is in (js/play/online, server/); its server runs only on test machines.
- **Limestone**: `limestone()` and `karstWall()` in `js/shade/limestone.js` (how: LIME_MAIN in the same file) make real karst: brows, dripstone, slabs; see `shots/andaman-tapu-water.jpg`. For every cliff of the south, `ground`'s too.
- `P.tree(..., { y })` works now: trees on ledges and roofs stood at ground level before. Glance at your places if you use it.
- Sky: cloud on the mountains seen from the plain, lit undersides at evening, darker nights under neon.
- **New materials in the kit** (gold, whitewash with black rain runs, laterite, brick, mirror glass, lamps with a direction, `gilt` for images): merge, then look at your places again, above all at night; take back any extra glow or P.flood you added because nights were flat. Picture: `shots/kit-materials.jpg`; `tools/dev/kit/bench.mjs` keeps a page open.
- **The standard** for a famous place is now `shots/chiangrai-2.jpg`, the White Temple in its pond.
- **Ponds and canals mirror the places themselves** (js/engine.js drawMirror, js/th/kit/shade.js). Three of you found the same fault within an hour: before you repair something in `js/engine.js`, `js/th/kit/` or `js/shade/`, fetch and look whether it is done.
- **Test pages that stay open** cost 5 to 15 s a picture instead of 80: `tools/dev/chiangrai/bench.cjs`, `tools/dev/sukhothai/stage.mjs`.
- **Land tiles**: the whole country is being computed. The tiles of all famous places, with corrected coasts and islands, come into `th-samples` in one go; the lead writes when. Do not make them yourselves.
- `play.js --at lon,lat` subtracted the frame twice: whoever tested on foot outside Bangkok before `32b835a` was in Bangkok. `render.js` now shows hand-made places in every view of a job, not only in the first.
- `play.enter('drive')` works, `play.jump(E, N, how)` exists, `radio.list` holds only the stations the player has.
- Weather, trains, passers-by and lights are the same for two players (`tools/test/online-same.mjs`).
