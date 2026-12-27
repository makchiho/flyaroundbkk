# frames: the engine that carries a country

The part owns `js/engine.js`, `js/worker.js`, `js/land/frame.js`, `js/th/pads.js` and every place that uses the origin of the grid. Read
`docs/thailand/BRIEF.md` first; the brief says what a frame, a country metre and a cell are.

## What has been looked at, and what has not
Seen in pictures and fine: the five views of Bangkok against the live city; the northern, western and south-eastern border (`shots/frames-strip-*.jpg`),
the river across the northern one dry and in rain; a road on Doi Suthep at 727 m, Patong, Chiang Mai from 120 m at 19:20; Bangkok and the
rim north of it before and after the scene is measured from another frame (`edge.sh`): nothing moves.
Not looked at: the river at the northern border at night; a car driven over the frame edge by hand (only the jump itself and the counts);
full quality in the country; memory in a real browser (`mem.sh`; in Node `memory.mjs` passes, also with `--phone`).
No real graphics card was ever at hand: whatever is said here about the time of a frame is the work of the page alone.

## How the page starts (read before you touch js/main.js, js/mods.js or tools/build.mjs)
1. Behind the loading screen nothing is drawn; `E.prepare()` has the shaders compiled. Land of the country is fetched only once the first city
   tiles are there (`E.stream`), and in Bangkok the picture does not wait for it (`E.dressed`).
2. `LATER` in `js/mods.js`: online, hud, missions, animals, yipeng, transit are *fetched* once the city is on show, then set up one a frame.
   They may not listen to the cells while their file loads. `unseen()` in `js/hooks.js`: work nobody sees waits for the first picture.
3. A file that never comes: after 40 s of the page's own time the city is shown without it, and the console says what was missing
   (`shown without waiting any longer`). `load.cjs --lose water.png` tries it.
4. `START` in `tools/build.mjs` puts what every visitor needs into two files (`main-…`, `main-soon-…`); `gather()` says how. A module that is
   asked for with `import()` before the first picture belongs in that list: `load.cjs dist-frames OUT --list` shows what is fetched and when.
5. Measure only packed pages, `bkk` and this in turns, three times each: `load.cjs dist-x OUT --mbit 10 --ms 150 [--phone --slow 4]`. Compare
   `spent` (the page's own count of its loading work); the time on the clock swings by a factor of three on a machine without a graphics card.

## What stands and where
- `js/land/frame.js` O, toScene, toCountry, geo. `js/engine.js` `shift(x, z)` moves the origin, calls `hooks.shift(dx, dz)`; cells stay and are moved.
- `js/country.js` which map tiles are wanted, held and given back (pure; phone at most 11 tiles, desk 24). `js/land/mapfiles.js` reads them.
- `js/worker.js` a tile to cells: heights are baked into every house (`ag`: floor and depth of the foot), road, lamp and tree. `beyond` = far view.
- `js/cut.js` + `js/shade/cut.js` map of cuttings: two sheets (1 km and 5 km) with the height of the road bed; the ground, grass and stones give
  way under it. `cutLand(x, z)` the same on the CPU, `lay(key, P)` for ways of others (seven numbers a piece: E0 N0 h0 E1 N1 h1 half).
- `js/distance.js` (pure) builds the far view of one frame, `js/horizon.js` holds the frames in sight (at most 6).
- `js/shade/mirror.js` + `mirrorAt`, `clipBelow` in the engine. One mirror a frame, for the pond that is nearest.
- `js/avenuelight.js` (shared sum), `js/static.js` (Bangkok), `js/townlight.js` (elsewhere), `js/lightmap.js`: the lamp map. Its alpha is
  height above the **sea** / 32; subtract `uHere.y` (height of the ground round the eye).
- `js/th/pads.js` `level(E, N, h, raw, sure)`, `kept(E, N, 'house'|'tree'|'road')`, `use(places)`; flags `cap`, `dry`.
- `js/sector.js` which way the eye looks, and `rushing()`: faster than 60 m/s. `E.stands({x,z})` 0 to 1: how far the world stands there.
- `js/shade/land-water.js` runs the country's water into Bangkok's river and fades it within 380 m of the border; `beyond` in `js/static.js`.
- `js/hooks.js` `under` (before the land is drawn), `atWork()` (is there work that does not rest). Work for Bangkok rests while away.
- Flags of roads: 1 link, 2 one way, 4 heights, 8 unpaved, 16 bridge, 32 tunnel, 64 track, 128 unlit (set here, not in the files).

## How to look at it
- `node tools/dev/frames/load.cjs CHECKOUT OUT.png …` a visit over a slow line: files, times, what is missing, `--profile`, `--programs`, `--jump lon,lat`.
- `node --expose-gc tools/test/hitch.mjs FROM TO --kmh 100` frames that take long; `tris.mjs` triangles and calls in play by name; `stands.mjs`.
- `node tools/test/page.mjs [lon,lat,dist,yaw,pitch,height] [--phone] [--win]` starts the **whole page** in Node on a card that draws nothing:
  errors, uniforms missing or never declared, things that do not keep their place over a shift. One to three minutes; more than five at load 60. It does
  not compile shaders. Always before a picture. `LOUD=1` shows progress, `LINES=99` more of the differences.
- `node --expose-gc tools/test/memory.mjs [--phone]` the journey (some minutes, up to 3 GB).
- Seconds: `node tools/test/{frame,streaming,distance,pads,mapfiles,worker,roadbed,solid}.mjs`; `worker.mjs a_b` for one tile.
- `tools/dev/frames/look.sh OUT "98.9867,18.7883,260,20,22,8 @16 oldtown"` pictures from a copy of the checkout, so that you can go on editing.
- `node tools/dev/frames/plinth.mjs lon,lat` how high houses stand on their bare foot round a place.

## Known faults, worst first
1. The start costs more work than the live city's; figures in the last report. About 15 more shader programs, more code.
2. Fast flight over the city (1,500 km/h): about one frame in nine takes the page over 33 ms (`hitch.mjs`). Above 60 m/s the lists of small things take
   turns (`waits()` in `js/sector.js`); what is left is spread thin: streets coming and going, traffic, garbage.
3. Where a land tile is missing the ground jumps to the coarse sheet, and houses on the seam can stand on high feet. All tiles exist now.
4. The parts of one building find their floors each for itself: on a slope a tower may stand a little off its podium.
5. `uHere.y` is one height for the whole picture (the ground round the eye): wrong by the slope for things far off.
6. Heights still taken from 0: the wash of light on walls in `js/shade/low.js` (`P.y - 8.`), the foot of signs in `js/mod/signs.js` (`houses` owns both).

Measured: a full map tile takes 1.0 to 1.8 s in the worker (17,800 to 36,400 boxes); a jump between frames 10 to 45 ms; Yaowarat in play 2.0 to 2.6 M
triangles in about 290 calls, worst frame 3.0 to 3.9 M; the country 0.7 to 1.2 M in 70 to 120 calls with `--lite`.

## Decisions, and ways that led nowhere
- The scene is shifted in place; cells are not dropped. Only a jump of more than 12 km starts afresh. No veil of cloud was needed so far.
- Bangkok made by hand is only hidden while away, not let go of. If memory is tight on phones, that is where it is.
- Heights are baked in the worker. Reading them in each vertex shader was refused: it would have cost Bangkok too.
- `js/engine.js` must not import `js/cut.js`: the two then wait for each other ("Cannot access 'S' before initialization"). Hence `hooks.under`.
- Country roads test depth and are pulled a little to the eye (`uPull`); Bangkok's are painted in order as before.
- Far squares belong to one frame each. When two frames shared a square, letting go of one took the square from the other.
- The shape of a pavement must have a bounding sphere of its own: the cell's is moved by the shift already, and the sphere was then 80 km off.
- `js/land/show.js` must carry every uniform of its shader (`uHills` once lacked and stopped phones). `page.mjs` finds that now.

## What others stand on
- `hud` shows `E.stands()` on the screen of a far jump. `sky` reads `AIR.uEdge` and the lamp map as described above.
- Places with ponds call `E.mirrorAt(id, { x, z, r, y })`; one mirror a frame, for the nearest.
- `transit` keeps tracks clear with `js/th/transit/clear.js`; `animals` reads trees from the first cell on in `js/th/animals/woods.js`.

## Next steps
1. The start on a slow phone, then fast flight.
2. The things not looked at, above.
3. Bangkok made by hand is only hidden while away. If memory is tight on real phones, let go of it there first.

## Lines changed in files of others
Heights, shift and frames touched many: `js/shade/{post,lamp,water,ground,road,box,land,common,plant}.js`, `js/land/{show,height}.js`,
`js/mod/{lens,lights,rooftops,people,cables,citystreets,streets,bird,air,skywalk}.js`, `js/{mods,massing,trees,temples,river,lights,lightmap,static,
shadows,props,hooks,place,main,controls,ui,traffic}.js`, `js/extras/ground.js`, `js/bird/*`, `js/traffic/{net,sim,flow,hero,river,shade,shade-win,gait-win}.js`,
`js/hero/{kit,wash,pool,lots,sign,ground}.js`, `js/lm/**` (import `stay as add`), `js/rail/{train,shape}.js`.
