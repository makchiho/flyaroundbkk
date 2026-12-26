# houses: every ordinary building in the country, up close

The task: 43 million generated buildings used to be flown over; now people walk up to them. Within about 110 m of the eye a painted box gives way to
real geometry of the same shape and colours; from 30 to 300 m the shader has to hold up at eye level; every house is a type that fits its region, its
street and its neighbours; and one bumps into what one sees. Budget: under 500,000 triangles and 40 draw calls for all near houses, under 2 ms a frame,
half on phones, memory given back when one leaves.

**State in one sentence:** all of it is written and tested in Node, the painted part has been seen in the browser once (an early version), and the near
houses have **never been seen in a browser** and are **not switched on in the page yet**.

## What stands where
- `js/th/houses/rules.js`: which type a house is (`typify`, runs in the tile worker), its shape (`form`: wall top, roof rise, feet, parapet), reading the bits
  (`read`, `readPoly`). The rules in words are at its head. `S0 S1 S2 S5`: styles of shophouses, houses, blocks, sheds.
- `mason.js`: writes geometry (boxes, pierced walls, rods, lathes, `solid()` rows). `parts.js`: doors, windows, stairs, roofs, railings, `FLOOR` = 0.13 m.
- `shops.js` (rows and their rooms), `rooms.js` (sixteen trades from inside), `homes.js` (houses of every region), `halls.js` (flats, schools, sheds, mills,
  markets, temple halls), `yard.js` (from the wall to the fence), `things.js` (scooter, jar, spirit house, gas, plants ...).
- `plot.js` (`Survey`: which house stands in which of the 25 x 25 squares of 50 m of a cell), `build.js` (`build(survey, square, env, detail)`), `work.js` and
  `worker.js` (the same behind messages).
- `near.js`: the page's side: chooses squares, asks the worker, fades in, tells the shaders to leave the painted ones out (texel in `tNear` of the cell), gives
  solids to js/play/solid.js. `shade.js`: its shader. `sheet.js`: 8 x 8 pictures of goods, posters, plates painted at start-up.
- `streets.js`, `test.html`, `test.js`: a test page with a street of each kind (row lane old homes village south works civic).
- The painted houses: `js/shade/box.js` (shapes, eaves, gables), `low.js` (walls, shops, doors, windows, rooms at night), `roof.js`, `facade.js` (SLIM: far away).
- `js/mod/signs.js` hangs signs, awnings, condensers, cages, fences and gates on painted **and** near houses; near geometry does not make these again.

## How to look at it
```
tools/dev/setup.sh houses                       # once; S = $HOME/thai
tools/dev/houses/shot.sh NAME 960 540 2 "street:'row',x:20,yaw:-60,hour:10" "street:'village',x:10,yaw:10,hour:18"   # the test page, painted + near
node tools/dev/houses/sketch.mjs out.png "row 20 0 1.65 -60 3 65" "homes 10 0 1.65 -60 3 65"     # near geometry without a browser, seconds
node tools/dev/houses/sketch.mjs out.png --cell "-232907,-648366 road" "-5515.6,-1982.7 1.65 -35 2 65"   # the same in real places
node tools/dev/houses/glsl.mjs; node tools/dev/houses/glsl.mjs --win                              # do the shaders compile (needs glslang-tools)
node tools/dev/houses/sheet.mjs calls.json && python3 tools/dev/houses/sheet.py calls.json out.png  # the sheet of goods without a browser
node S/tools/render.js houses out.png --lite --w 800 --h 450 "-5515.6,-1982.7,28,-35,6,3 @10 thonburi"
node S/tools/render.js houses out.png --lite --w 800 --h 450 "98.9867,18.7883,60,20,10,4 @10 cm-near"
```
Tests: `tools/test/houses.mjs` (types of a real tile), `near.mjs` (geometry, cost), `doors.mjs` (walks into shops and up stairs; needs `solid.homes`, else it
only says so), `worker.mjs`, `solid.mjs`, `walk.mjs`. Good places: sois of Thonburi `-5515.6,-1982.7 yaw -35`, `-5859.1,-2021.7 yaw 74`,
`-6212.6,-2570.7 yaw 180`; Lat Phrao `9294.4,7557.1 yaw 90`, `8714.5,7242.2 yaw 82`; Phuket old town `-232907,-648366`; Chiang Mai old town 98.9867,18.7883.

## What has been seen, and what never
- Seen in the browser: the painted test streets, once, before gables, soffits, doors and half the fixes (shots/houses-painted.jpg).
- Seen as sketches (shapes and flat colours, no textures, no light): test streets, Thonburi, Lat Phrao, Chiang Mai, Phuket (shots/houses-sketch*.jpg), and the
  sheet of goods (shots/houses-sheet.jpg).
- Never seen: the near shader in a browser (it only passes glslangValidator), the fade, the change between painted and near at 110 m, night, rain, phones, any
  whole-city view of this branch, dimensions and speed on a real graphics card, a village in Isan (the samples have no tile there now).
- Measured in Node: near houses 2,500 to 4,900 triangles each in full, 450 to 1,200 plain; 18,600 to 184,000 triangles for all that stands within 110 m; 2 to 55 ms
  a square in the worker on a crowded machine; solids 0.2 ms a square.
- `doors.mjs` against walk's solid.js: 11,690 walks up to fronts, none through a wall, 24 of 24 stairs climbed.

## Known faults, worst first
1. Near houses are not in js/mods.js. Switching on: `import * as houses from './th/houses/near.js';` after signs, and the key `houses` after `signs` in `mods`.
   First look at the test page, it uses near.js already.
   `node tools/test/page.mjs LON,LAT,...` starts the whole page without a graphics card: run it right after, before the first picture.
2. The near fragment shader is about 39 kB. On Windows it may take seconds to compile; near.js has three unseen meshes in the scene so that the engine
   makes the programs early. If it is too slow: split shop interiors into a program of their own.
3. Grain on painted shutters and boards (sparkle at 20 to 60 m, see shots/houses-painted.jpg): the relief needs to fade with fwidth.
4. Painted walls away from the street are bare: one window or none on a long wall. Same with plain sheds.
5. Barge boards of gables look heavy near the eye (parts.js `gables`).
6. The camera can stand inside an outline (polygon houses): one sees the inside of the near walls. Walking is safe, stills are not.
7. Every untyped building of the map in towns is guessed; temple halls are plain until the vocabulary of `kit` is used in halls.js.
8. Behind each open shop is a room, behind it nothing: the house is hollow and shut. No way upstairs.

## Decisions and dead ends
- One draw call per 50 m square and one shared material: about 30 squares at most. Merging by material made more calls and no better pictures.
- The type of a house is found once, in the tile worker, and kept in the bits of the cell (`lo` byte and the foot byte; outlines in the number of the kind, their
  square in `ag % 64 + 64 * square`). Whoever reads `poly.ag[...+1]` must take `% 64`. Never guess the type anew elsewhere: use `read()` and `form()`.
- The squares in plot.js are computed with exactly the sums of the shader (float rounding included), else houses at the edge vanish or stand twice.
- Fade by grain, not by alpha: no sorting, shadows stay right. The painted houses go only when the near ones are complete.
- Doors: homes.js and low.js put the front door in the same middle bay; change both or neither.
- Floors lie 0.13 m above the ground: at 0 they fought with the pavement. Skirting stands 0.02 m off the wall for the same reason.
- Stairs: no riser above 0.21 m (a body touches two steps at once and lifts 0.46 m), solids of steps reach 2 cm under the next: exactly on a seam
  one fell through.
- In the country the map calls most of a town "house". `joined()` in rules.js makes rows with shops of those that stand wall to wall within 5 m of a street.
- Malls (kind 6) and the neon part of Yaowarat keep their painted fronts on purpose (`special()` in near.js).
- Stills: near.js builds on the page itself when `ctx.still`, so that one picture has everything.
- Reading a country tile in Node takes 2 GB; beside a whole-city picture that got browsers killed. sketch.mjs refuses below 5 GB of free memory.

## Between the parts
- `walk`: near.js and signs.js call `solid.homes?.(cell, name, { boxes, rings, solids })`, which came with branch th/walk. Until it is in `thailand`, links.sh warns
  that `homes` is missing; harmless. When both meet, js/play/cells.js clashes in `house()`: keep the shapes by type (`form`) from here, floor and drop from
  `ag` as walk does, and for outlines `ag[...+1] % 64`. Then run doors.mjs.
- `roadside`: proposed, not answered: before shops the first 2.3 m from the kerb are its verge, before houses everything behind the fence is ours; pumps and
  forecourts of petrol stations are its work, we draw only the roof (use FUEL).
- `mapdata`: a tile of Isan villages in the samples (there was one near Khon Kaen, map tile 48_63). Uses of buildings come as `T.bu`, `T.pu`.
- `kit`: vocabulary for temple halls (halls.js, kind 7).
- `online`: everything here depends on place and seed only; the share of open shops on the clock (`openAt`). No Math.random().
- Changed in files of others: js/engine.js (uniforms `tNear uNear uAway`, `arrive`, `{ side: 2 }` on the box material), js/worker.js (`typify`, `purpose`),
  js/mod/people.js and rooftops.js (kind `% 16`), js/play/cells.js (`read`, `form`), js/props.js (`base`), js/mod/shopart.js (telephone numbers that nobody can
  have), js/mod/signs.js (fences and gates solid, gates open, condensers), tools/test/city.mjs.

## Next ten steps
1. The two views above, Thonburi and Chiang Mai (never seen on this branch): do painted houses stand right, with roofs, doors and gables? Then "ready to merge".
2. `shot.sh` over all eight streets at 10:00; repair what the near shader does wrong.
3. Switch near.js on in js/mods.js; the same Thonburi view; walk from 130 m to the door and look for jumps in shape, colour and light.
4. Measure while walking 1 km (`play.js` prints what each picture cost; `mods.houses.stats`, `tally()` of near.js, `renderer.info`): triangles, calls, ms a frame, memory given back; phones (`Q.near < 2000`: 60 and 24 m).
5. Merge with `walk`, run doors.mjs, walk into a shop and up to a stilt house in the page.
6. Dusk and night: open shops, lamps, curtains, somebody behind them; rain on roofs and wet floors before the shops.
7. Faults 3 to 5: grain, bare side walls, barge boards; then stains below sills, moss at the foot of walls, faded posters on shutters.
8. Something that moves in every soi: ceiling fans, washing in the wind, a television's flicker, steam above the noodle pots, a cat on a wall.
9. Regions: Chiang Mai (teak, galae), Phuket (arcades one can walk through), Isan (granaries, loom under the house), a fishing village on poles.
10. Temple halls with the vocabulary of `kit`; a few houses one can go into, upstairs with a balcony.

## Three postcards to aim for (1600 x 900, full quality)
1. **Golden hour**: a soi of Thonburi from 1.6 m, sun along the lane, a scooter and jars near, washing overhead, a shutter half down, wires leading to a temple roof.
2. **Night in the rain**: a noodle shop with steam and one lamp, its light on wet concrete, dark shutters left and right, a curtain with somebody behind it.
3. **Close enough to touch**: the stairs of a teak house in the north at eight in the morning: worn treads, water jar with a dipper, shoes, a loom below.
