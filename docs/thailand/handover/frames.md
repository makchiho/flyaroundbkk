# frames: the engine that carries a country

The part owns `js/engine.js`, `js/worker.js`, `js/land/frame.js`, `js/th/pads.js` and every place that uses the origin of the grid. Read
`docs/thailand/BRIEF.md` first; the brief says what a frame, a country metre and a cell are.

## Nobody has seen these in a picture yet
All of it is written and most of it passes tests in Node, which draw nothing. Expect faults.
1. **The five comparisons of Bangkok** before and after. The old "before" pictures had other hours and views, so make both sides anew:
   `tools/dev/frames/views.sh bkk before`, `views.sh frames after`, `compare.py before after`. This is the promise that Bangkok looks as it did.
2. **A drive over the edge of a frame.** In Node the scene goes to the next frame and back and 0 of 294 things are out of place; whether the
   eye notices the moment is unknown. `tools/dev/frames/edge.sh edge` gives four pictures: 1 = 2 and 3 = 4, or something is wrong.
3. **Memory of the whole page.** `tools/test/memory.mjs` was written and has never run to its end (no free slot). The streaming alone is tested.
4. **The far view** of the country (dots, boxes and roads beyond the streamed cells): `js/distance.js`, `js/horizon.js`.
5. **The mirror** in ponds and lakes at any height (`E.mirrorAt`): only its clipping plane was checked, with numbers.
6. **The light of country towns at night** and the glow counted from the ground (`js/townlight.js`, `uGrade`).
7. **Pads** (`js/th/pads.js`): what is kept clear of generated houses and trees round a place made by hand.
8. Cars' reflections, wet glow and lamps on roofs counted from the ground instead of from the sea: the shaders were changed last of all.
9. Any place but Chiang Mai: Patong and the roads of Doi Suthep were never looked at, nor rain, night or full quality (without `--lite`).

What has been seen: Chiang Mai's old town from 260 m by day (`docs/thailand/shots/frames-chiang-mai.jpg`): streets with their asphalt, houses,
temple roofs, trees, cars, cables on ground 310 m above the sea; no error in the page; 72 draw calls and 0.9 M triangles with `--lite`.

## What stands and where
- `js/land/frame.js` O, toScene, toCountry, geo. `js/engine.js` `shift(x, z)` moves the origin, calls `hooks.shift(dx, dz)`; cells stay and are moved.
- `js/country.js` which map tiles are wanted, held and given back (pure; phone at most 11 tiles, desk 24). `js/land/mapfiles.js` reads them.
- `js/worker.js` a tile to cells: heights are baked into every house (`ag`: floor and depth of the foot), road, lamp and tree. `beyond` = far view.
- `js/cut.js` + `js/shade/cut.js` map of cuttings: two sheets (1 km and 5 km) with the height of the road bed; the ground, grass and stones give
  way under it. `cutLand(x, z)` the same on the CPU, `lay(key, P)` for ways of others (seven numbers a piece: E0 N0 h0 E1 N1 h1 half).
- `js/distance.js` (pure) builds the far view of one frame, `js/horizon.js` holds the frames in sight (at most 6).
- `js/shade/mirror.js` + `mirrorAt`, `clipBelow` in the engine. One mirror a frame, for the pond that is nearest.
- `js/avenuelight.js` (shared sum), `js/static.js` (Bangkok), `js/townlight.js` (elsewhere), `js/lightmap.js`: the lamp map. Its alpha is
  height above the **sea** / 32; subtract `uGrade`.
- `js/th/pads.js` `level(E, N, h, raw, sure)`, `kept(E, N, 'house'|'tree'|'road')`, `use(places)`; flags `cap`, `dry`.
- `js/hooks.js` `under` (before the land is drawn), `atWork()` (is there work that does not rest). Work for Bangkok rests while away.
- Flags of roads: 1 link, 2 one way, 4 heights, 8 unpaved, 16 bridge, 32 tunnel, 64 track, 128 unlit (set here, not in the files).

## How to look at it
- `node tools/test/page.mjs [lon,lat,dist,yaw,pitch,height] [--phone] [--win]` starts the **whole page** in Node on a card that draws nothing:
  errors, uniforms missing or never declared, things that do not keep their place over a shift. One to three minutes; more than five at load 60. It does
  not compile shaders. Always before a picture. `LOUD=1` shows progress, `LINES=99` more of the differences.
- `node --expose-gc tools/test/memory.mjs [--phone]` the journey (some minutes, up to 3 GB).
- Seconds: `node tools/test/{frame,streaming,distance,pads,mapfiles,worker,roadbed,solid}.mjs`; `worker.mjs a_b` for one tile.
- `tools/dev/frames/look.sh OUT "98.9867,18.7883,260,20,22,8 @16 oldtown"` pictures from a copy of the checkout, so that you can go on editing.
- `node tools/dev/frames/plinth.mjs lon,lat` how high houses stand on their bare foot round a place.

## Known faults, worst first
1. Solids fail on hilly ground: `this.land is not a function`, `js/play/cells.js:134` (`foot`). The branch of `walk` has it repaired
   (643cfd5: `land.at(x - O.x, z - O.z)`); merge that instead of repairing it twice. Until then `page.mjs` ends with "page: FAULTS" on Bangkok's rim.
2. A tile full of houses takes long in the worker: Chiang Mai's middle (36 500 boxes) 12 s at load 40, 22 s at load 60, where 2 s would be right. It has not been
   timed on a quiet machine. The heights under houses and roads are the first suspects.
3. Where a land tile is missing the ground jumps to the coarse sheet, and houses on the seam stood on feet of up to 307 m (east of Chiang Mai,
   tile -7_28, before houses were cut into slopes). Goes when the tile is there; until then a limit would do no harm.
4. The lead saw a long building half dark blue in an earlier picture of Chiang Mai (upper left, from 500 m). Read as the bare foot of a building
   on made-up hills, in shadow. **Not proven**: that view was not made again. With real heights no foot within 5 km of the old town is over 12 m (`plinth.mjs`).
5. The parts of one building find their floors each for itself: on a slope a tower may stand a little off its podium.
6. Wide buildings are now cut into the uphill side (`floor` in the worker). How that looks at a door on the uphill side: unknown.
7. Heights still taken from 0: the wash of light on walls in `js/shade/low.js` (`P.y - 8.`), the foot of signs in `js/mod/signs.js` (`houses` owns both).
8. `uGrade` is one height for the whole picture (the ground at the focus): wrong by the slope for things far off.

## Decisions, and ways that led nowhere
- The scene is shifted in place; cells are not dropped. Only a jump of more than 12 km starts afresh. No veil of cloud was needed so far.
- Bangkok made by hand is only hidden while away, not let go of. If memory is tight on phones, that is where it is.
- Heights are baked in the worker. Reading them in each vertex shader was refused: it would have cost Bangkok too.
- `js/engine.js` must not import `js/cut.js`: the two then wait for each other ("Cannot access 'S' before initialization"). Hence `hooks.under`.
- Country roads test depth and are pulled a little to the eye (`uPull`); Bangkok's are painted in order as before.
- Far squares belong to one frame each. When two frames shared a square, letting go of one took the square from the other.
- The shape of a pavement must have a bounding sphere of its own: the cell's is moved by the shift already, and the sphere was then 80 km off.
- `js/land/show.js` must carry every uniform of its shader (`uHills` once lacked and stopped phones). `page.mjs` finds that now.

## Who waits for what
- `houses` changes `js/engine.js` too (`arrive()`, `uAway`, `side: 2`): one clash with this branch, in `stream()`. Keep both; `arrive` is a good cut.
- `walk`, `missions`, `hero`, `people` each add `hooks.draw`, `hooks.copies` or `add(...a)` with `mesh`. The same line comes more than once: keep one.
- `transit` will have `js/th/transit/clear.js` with `clear(E, N, r)`: the worker should ask it so that no house stands on a railway. Not there yet.
  Told about `lay()`; not tried with rails.
- `sky` reads `AIR.uEdge` (set in the engine, wider with the distance of the camera) and the lamp map as described above. Agreed.
- `chiangrai` has the call `E.mirrorAt(id, { x, z, r, y })` for its ponds, untested. `ground` uses `mirrored()` in the sea.
- `mapdata`: everything in the files fits. Needed: far squares for all frames (three exist: -3_-8, -3_8, -2_-7). `landdata`: the tiles round every map tile.

## The next ten steps
1. Merge, `links.sh frames`, `page.mjs` at Bangkok and Chiang Mai until it says "page ok", also with `--phone` and `--win`.
2. The five comparisons. Anything that differs in Bangkok is a fault of this part until shown otherwise.
3. `edge.sh`, then a drive over the northern rim with `play.js`, looking at the pictures before and after the jump.
4. `memory.mjs`, then `mem.sh` in the browser; bound it, first by letting go of hidden Bangkok on phones.
5. Patong from 260 m and from the water, then a hairpin on Doi Suthep at the height of a driver: banks, asphalt, bridges, houses on slopes.
6. The far view from Doi Suthep over the town at golden hour; count draw calls (limit 700 with shadows and mirror).
7. Time a full tile in the worker on a quiet machine; bring it under 2 s.
8. Night in Chiang Mai: town light, glow, cars' reflections; then rain with puddles on a slope.
9. Pads and mirror with a place that needs them (white temple of Chiang Rai).
10. `clear.js` of `transit`; then an hour of driving by script with the download counted (limit 6 MB a minute).

Three postcards to aim for:
- Golden hour from the last bends below Doi Suthep: road and guard rail near, the lit town and its far view below, hills in haze behind.
- Night and rain in a street of Chiang Mai's old town: wet asphalt, shop light, a scooter's reflection, a temple roof above the houses.
- Close enough to touch: the edge of a mountain road, broken asphalt, red earth of the cutting, roots and grass over it, a car coming.

## Lines changed in files of others
Heights, shift and frames touched many: `js/shade/{post,lamp,water,ground,road,box,land,common,plant}.js`, `js/land/{show,height}.js`,
`js/mod/{lens,lights,rooftops,people,cables,citystreets,streets,bird,air,skywalk}.js`, `js/{mods,massing,trees,temples,river,lights,lightmap,static,
shadows,props,hooks,place,main,controls,ui,traffic}.js`, `js/extras/ground.js`, `js/bird/*`, `js/traffic/{net,sim,flow,hero,river,shade,shade-win,gait-win}.js`,
`js/hero/{kit,wash,pool,lots,sign,ground}.js`, `js/lm/**` (import `stay as add`), `js/rail/{train,shape}.js`.
