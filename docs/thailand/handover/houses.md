# houses: every ordinary building in the country, up close

The task: 43 million generated buildings used to be flown over; now people walk up to them. Within about 110 m of the eye a painted box gives way to
real geometry of the same shape and colours; from 30 to 300 m the shader has to hold up at eye level; every house is a type that fits its region, its
street and its neighbours; and one bumps into what one sees. Budget: under 500,000 triangles and 40 draw calls for all near houses, under 2 ms a frame,
half on phones, memory given back when one leaves.

**State in one sentence:** the near houses are switched on in `js/mods.js`, seen in the real game in Thonburi, Chiang Mai, Phuket and Lat Phrao
and on all eight test streets, by day, at dusk, at night and in rain, compile on Direct3D in under three seconds and keep their budget; never run on a real graphics card or phone.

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
node tools/dev/houses/look.mjs NAME --new "street:'row',x:20,yaw:-60,hour:10" ...   # test page in a browser that stays open: 65 s for the first view
                                                # (the programs), 6 to 15 s for each one after; --new after a change in the code; --stop at the end
tools/dev/houses/win.sh                         # ms Microsoft's compiler needs for these shaders (apt install wine64 gcc-mingw-w64-x86-64 xvfb)
node tools/dev/houses/where.mjs LON,LAT          # streets with many house fronts, as places for play.js --en
node tools/test/stroll.mjs LON,LAT,YAW          # walks, runs, turns through the real page without a card and looks for numbers that are none, 60 s
node tools/test/housecost.mjs 5_6               # triangles, calls and worker time at a hundred places, against the budget, 8 s
tools/dev/setup.sh houses                       # once; S = $HOME/thai
tools/dev/houses/shot.sh NAME 960 540 2 "street:'row',x:20,yaw:-60,hour:10" "street:'village',x:10,yaw:10,hour:18"   # the test page, painted + near
node tools/dev/houses/sketch.mjs out.png "row 20 0 1.65 -60 3 65" "homes 10 0 1.65 -60 3 65"     # near geometry without a browser, seconds
node tools/dev/houses/sketch.mjs out.png --cell "-232907,-648366 road" "-5515.6,-1982.7 1.65 -35 2 65"   # the same in real places
node tools/dev/houses/glsl.mjs; node tools/dev/houses/glsl.mjs --win                              # do the shaders compile (needs glslang-tools)
node tools/dev/houses/sheet.mjs calls.json && python3 tools/dev/houses/sheet.py calls.json out.png  # the sheet of goods without a browser
node S/tools/render.js houses out.png --lite --w 800 --h 450 "-5515.6,-1982.7,28,-35,6,3 @10 thonburi"
node S/tools/render.js houses out.png --lite --w 800 --h 450 "98.9867,18.7883,60,20,10,4 @10 cm-near"
```
Tests: `tools/test/houses.mjs` (types of a real tile), `near.mjs` (geometry, cost), `doors.mjs` (walks into shops and up stairs), `worker.mjs`, `solid.mjs`, `walk.mjs`, `page.mjs` (the whole page without a card; all pass). Good places: sois of Thonburi `-5515.6,-1982.7 yaw -35`, `-5859.1,-2021.7 yaw 74`,
`-6212.6,-2570.7 yaw 180`; Lat Phrao `9294.4,7557.1 yaw 90`, `8714.5,7242.2 yaw 82`; Phuket old town `-232907,-648366`; Chiang Mai old town 98.9867,18.7883.

## What has been seen, and what never
- Seen in the browser: all eight test streets near and painted, by day, dusk, night and rain; in the game at eye level Thonburi, Chiang Mai (shops and homes),
  Phuket old town and Lat Phrao by day and night; Thonburi beside the same pictures of `main`: as good or better at three places. One difference: the painted
  shop rooms of `main` show a shopkeeper, the real rooms have nobody in them (a job for `people`).
- The change at 110 m: real and painted houses side by side from 75 to 110 m (row, village, homes) are nearly the same picture: colours, windows, daylight
  under the posts. Creepers and crossed gables only the real ones have. To repeat it: look.mjs with and without `--q '?near=0'`, `fov:16`.
- Seen from the air and the street: six places of old Bangkok beside the live city, Patong by day and night, Phimai's lanes; from the air Nong Wang, Sam Yot, the
  floating market. A place made by hand can be missing from a still that was taken too early: take it alone before believing it.
- Never seen: that change in motion, phones, a real graphics card; `SLIM` of the last changes was compiled but not looked at.
- Measured (housecost.mjs): 91,000 triangles round the eye in the middle, 316,000 at the 95th, 430,000 at most, 26 calls at most; a square 0.3 ms in the middle,
  8 to 9 ms at the 95th and 60 at most in the worker. On the page (stroll.mjs) 0.03 ms a frame, 7 to 8 ms at worst when many squares arrive at once.
- Microsoft's compiler: near shader and its fading twin 2.5 to 2.98 s, the painted one 1.0 to 1.5 s, limit 3 s. One run says little, the same shader took from 3.0 to 5.0 s in one sitting: compare the best of five.

## Known faults, worst first
0. Village homes of Isan are often drawn 20 m long, because the map's outlines are; back walls in country towns were not gone through one by one.
1. The near shader has half a second left below the limit. Before adding a material run win.sh. The materials are `if`s one after the other on purpose: as
   `else if` they took a fifth longer. No single one is worth taking out (panes 0.4 s, the rest less).
2. The camera can stand inside a house in stills: walls vanish, the window frames seem to float on the house behind (`-5515.6,-1982.7,28,-35` stands 0.2 m
   behind a front). Walking is safe, stills are not.
3. For outlines nobody knows which wall is the back: every wall that is no front and longer than 15 m (`REAR`) is taken for one.
4. Every untyped building of the map in towns is guessed; temple halls are plain until the vocabulary of `kit` is used in halls.js.
5. Behind each open shop is a room, behind it nothing: the house is hollow and shut. No way upstairs.
6. Barge boards of gables look heavy near the eye (parts.js `gables`). Painted shutters and boards sparkle a little at 20 to 60 m.

## Decisions and dead ends
- Bangkok (no `landKind`) keeps what the live city shows: `wasFront()`, `wasShop()` and `row` in rules.js. Compare with a checkout of `main`, day and night,
  from 140 m and from 8 m in the street: shots/houses-beside-live.jpg. Check first that this checkout really is `main` and no link to your own tree.
- A front nobody can step up to (`poor()` in shops.js: no kerb within 14 m or less than 2.4 m of air) is flat and cheap, from afar one plane (`sheer()`).
- Signs carry in `d1` whether they are lit, 0 or 255 or a choice: a number to compare, not a brightness. near.js builds a square anew when signs go on or off.
- Seeds given to the near shader are rounded to a byte there: hand over choices, never a seed to be hashed again.
- What is painted stands in facade.js twice, and Windows gets `SLIM`: a change to FULL alone is not seen by most players. `templeTiles`, `tendrils` and
  `canopyWall` (roofs on posts, kind 8) in low.js are shared by painted and near houses.
- Two houses of the map in one place: a small one whole within a larger one, or 0.6 m through its wall, is left out near the eye (`swallowed()` in plot.js).
- Near the sea big nameless sheds and blocks become hotels and flats (`seaside()` in rules.js: sand within 660 m and open water behind it).
- Places made by hand: a house goes when a quarter of it reaches into their ground, a temple hall as soon as any of it does (`reaches()` in worker.js).
- From afar nothing flat may lie before something else at all: at 100 m even 35 mm fought, windows went pale. Without `fine` frames lie beside the glass.
- The looking browser kept old files in its cache; `--new` in look.mjs now switches the cache off. A page that shows no change: suspect this first.
- Near the eye nothing flat may lie less than 12 mm before something else: the nearest plane is 0.5 m, so 4 mm fought from 10 m on. Boards have an open box (`board()`).
- The sheet of goods has `flipY = false`: `goodsAt()` counts rows from the top. Upside down it still looks like goods, only of another shop.
- The wall of a house must reach a door's height below the eaves: `form()` in rules.js and `roofForm()` in box.js have the same sum.
- In shade.js `ns()` is a macro with a told level: derivatives inside branches make Direct3D work out every branch.
- What moves does so in NEAR_VS by the material: `hung()` cloth, `spun()` blades of fans, leaves. Shadows do not follow.
- Wear at the foot of walls, repairs and replaced roof sheets fade out from 50 to 105 m, because the painted houses do not have them.
- `rear` (behind a row): the same windows in low.js, `side()` of shops.js and signs.js; change all three. In `vT.z` it is .4.
- js/mods.js stays as it is: never run prettier over it, everybody has a line there.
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

### Halls, shops and lanes (kind 5), 27 December
- The map calls every large plain outline a shed (kind 5). `typify()` in rules.js decides by size, street and neighbours: under 400 m2 a row, a house or a garage; to 1500 m2 (and most larger ones right by a street) `S5.FRONT`: rendered front, sign band, glass, roller doors with a canopy, iron only at the sides; the rest halls, lower than the map says. `o.H` may be lowered (`o.low`), which is written back into the cell. Homes over 21 m long become rows or flats.
- Out in the country a wall over 12 m within 9 m of a lane sells too. Any other wall over `REAR` (15 m) is a back with windows and doors; signs.js uses the same rule.
- The front that counts as the main one, with real rooms behind it, is the longest by the street. Shops on both sides of a deep row share its depth.
- Fronts that fold: a quarter of the steel ones, and all of the old wooden rows (`leaf()` in parts.js, drawn alike at rest by shops.js and on its way by
  roll.js). They are open or shut, never half. `shutter.down`, `shutter.up` and `shutter.boards` sound within 25 m, two at a time at most.
- `m.roll()` notes every roller door of a full square; roll.js lets the nearest three within 24 m go up or down for two seconds when a square is built
  anew at another hour. If one closes, the new square waits until it is down (`held` in near.js). Squares go stale each at its own threshold, so
  that a street does not shut at one stroke: about 76 builds from 18:00 to 23:00 in a small town on a phone, 5 to 8 ms each, 36 ms at most.
- `m.keeper(x, z)` marks where somebody minds a shop; near.js puts the nearest three there through js/th/folk.
- Never give `M.plain` a third and fourth number: they are the hub of a fan, and the thing starts to turn (that was the window frames hanging in the air).
- At night halls are dark but for a lamp over the door. Measured: stretches of 100 m of street with two or more blank walls: Nan 0.4 -> 0.1 %, Korat 2.3 -> 0.3 %. "Blank" there means sheds of iron and sides without windows; it does not see a gable of iron beside a painted front.
- `node tools/dev/houses/what.mjs LON,LAT EAST,NORTH` lists the houses round a spot with kind, style and size.

## Between the parts
- `walk`: near.js and signs.js give solids with `solid.homes(cell, name, { boxes, rings, solids })`. It is in `thailand` and merged here; the shapes of plain
  boxes in js/play/cells.js come from `form()`, their floor and drop from `ag` (for outlines `ag[...+1] % 64`). doors.mjs passes against it.
- `roadside`: agreed, its rules follow it: before shops the first 2.3 m from the kerb are its verge, before houses everything behind the fence is ours; pumps and
  forecourts of petrol stations are its work, we draw only the roof (use FUEL).
- `mapdata`: Isan is in the samples now (Phimai 102.494,15.2205, Korat, Udon, Ubon, Surin). Uses of buildings come as `T.bu`, `T.pu`.
- `kit`: vocabulary for temple halls (halls.js, kind 7).
- `online`: everything here depends on place and seed only; the share of open shops on the clock (`openAt`). No Math.random().
- Changed in files of others: js/engine.js (uniforms `tNear uNear uAway`, `arrive`, `{ side: 2 }` on the box material), js/worker.js (`typify`, `purpose`),
  js/mod/people.js and rooftops.js (kind `% 16`), js/play/cells.js (`read`, `form`), js/props.js (`base`), js/mod/shopart.js (telephone numbers that nobody can
  have), js/mod/signs.js (fences and gates solid, gates open, condensers, stains, light before doors),
  js/shade/high.js and lmshade.js (`mirrorCity` knows how high the building is: low glass mirrors no towers), tools/windows-shaders/run.sh (`SHADERS=DIR`),
  js/mods.js (`houses`), tools/test/city.mjs.

## Next steps
1. The change at 110 m while walking and driving; people in the shops.
2. A real graphics card and a phone: ms a frame, compile time, memory given back after 1 km.
3. Regions: Chiang Mai (teak, galae), Phuket (arcades one can walk through), Isan (granaries, loom under the house), a fishing village on poles.
4. Temple halls with the vocabulary of `kit`; a few houses one can go into, upstairs with a balcony.

## Postcards (docs/thailand/shots/houses-1.jpg to houses-3.jpg), as render.js views
1. Golden hour, a shopping soi of Thonburi: `-5993.3,-1029.4,6,-32,2,2 @17.3`
2. Night in the rain, a chicken-rice shop between two telephone shops: `-10059.1,-3970.5,6.5,13,2,1.95 @20` with `--rain`
3. The stairs of a teak house in the north, ten to nine in the morning: `-166117.4,555388,4.9,97,6,1.5 @8.8`

## Towns, open halls and roofs, second round of 27 December

- A wall over 6 m within 12 m of a street is never blank outside Bangkok (`fronts` in `typify()`, rules.js); short walls round a corner of a painted hall are painted with it. A clinic is no iron hall, a cowshed in a town is an open market, a hall on temple ground a sala.
- Open halls (`under()` in halls.js) have a use for every 20 m: market slabs with trays of goods, rice buyer, badminton, stacked chairs, motorbikes. Halls over 36 m are furnished at the coarse level too: the level goes by the MIDDLE of a house, so one stood beside an empty end.
- Seen from above the near houses made old Bangkok worse than on `main`: high parapets round every shop, bare roofs, tiles on a wide hall. Now parapets of 0.42 m, `onRoof()` in parts.js (tanks, shelters, washing), sheets on every shop roof wider than 13 m. Compare with `main` from the air as well as from the street: 100.4985,13.7530.
- `housecost.mjs` measures a tile of Bangkok unless told LON,LAT: run it for a country town too.
- Copies of the tools in the workshop grow old: run `tools/dev/setup.sh houses` after a merge, or play.js puts one into the water.
- Weak: one white office there was green on `main`; tubes under the market roof do not light the stalls; pale roof slabs still look clean near by.

## The street behind a beach

- `js/th/houses/strip.js`, called in js/worker.js before the roads are laid: where a street (classes 1 to 5) has sand and sea within some 660 m and at least three hotels of the map within 900 m IN THE SAME TILE, it adds rows of shops, guest houses and single houses to the table of the tile. Everything after it takes them for houses of the map. Nothing on roads, water, sand, other houses or slopes over 2.2 m. 50 to 135 ms for a tile of 5 km, almost nothing elsewhere.
- Added (27 December): Khao Lak 216, Chaweng 280, Kata 104, Ao Nang 171, Hua Hin 136, Pattaya 247, Nan 0. Only Khao Lak was looked at.
- `beside()` in rules.js: a house by the edge of a cell of 1,250 m sees the streets of the next cell. Before, it had no street and turned its back to it, all over the country. Over the edge of a tile (5 km) it still does.
- Weak: guest houses look like rooms for workers (washing on the balconies, no sign, no pool); meadow up to the wall until `ground` and `roadside` have done theirs.

## Guest houses, the budget and the edges of tiles

![Chaweng, Kata, a pool in Khao Lak, the yards of Maeklong](../shots/houses-guests.jpg)

- `S2.HOTEL` (5) is what `USE.RESORT` becomes below 13 m outside dense towns: rooms along open corridors like flats, but cleaner, without washing, and with what `guests()` in `halls.js` adds: a roof and desk with the name over it, pots, motorbikes for hire, a pool behind the longer ones where 7.5 m are free. The names lie in cells 64 to 75 of the poster sheet (names.js), the boards for hire and rooms in cell 52. Style 5 of kind 2 is not a house: test `abs(st - 4.) < .5`, not `st > 3.5`.
- `share.js`: full squares are given to the nearest first until all have 470,000 triangles; what one stands in stays full, and plain squares beyond 60 m pay for it (the painted houses stay there). Only the densest rows of Bangkok come to that. `near.js` and `housecost.mjs` use the same function.
- `housecost.mjs` without a place takes the ten fullest tiles and Silom, each with its four fullest cells (before: four cells of one tile, which hid 661,000 triangles in 5_6 and 650,000 in 4_4).
- `beside(roads, k, S, round)`: `round` holds the streets of the eight tiles next door (`mapped()`), as the map has them, without the lanes that js/soi.js adds.
- Maeklong: `shophouse(g, { back: true })` of the kit draws a rear side; off everywhere else.
- Weak: grass grows through the edge of a pool; no pool from the air beyond 110 m.

### Names, beds, and the eye in motion

![Chaweng, Kata, a pool with beds, the halls round Hualamphong](../shots/houses-names.jpg)

- `names.js`: 48 invented names in four dozens; adjoining cells take different dozens, `christen()` hands them out within a cell, so none comes twice within 300 m (`tools/test/hotels.mjs`, seven beaches). Blocks behind the street share the reception of their neighbour within 60 m: `b.name` is -1 and they have no desk, board or motorbikes.
- `T.bed()` in `things.js`: a bed with a brick edge along the free walls of guest houses and of half the country's houses. The goods sheet is now 8 x 10 squares.
- `tools/test/housemove.mjs`: an eye that walks and drives through 5_6, two squares built at a time. It found 531,000 triangles where the standing test saw 488,000, and squares that became full only 7 m from the eye. Now `ALWAYS` is 22 m, `PLENTY` 440,000. Set side by side, plain and full from 22 m on can hardly be told apart.
- Bangkok: halls wider than 13 m with shops in front (some 2,600 in four tiles) had become flat rows; they are `S5.SHOPS` again, with the pitched iron roof they have on main. Compare more than the old town: 100.5140,13.7400 and 100.5180,13.7480 as well.

### Old Bangkok in twelve views, and the frame of a jump

- **`node tools/dev/houses/oldtown.mjs`** after every change of `js/worker.js`, `js/cut.js`, `js/aside.js` or `js/th/houses`: twelve views of old Bangkok beside main, side by side in `$THAI/shots/oldtown-1.jpg` to `-3.jpg` with a third picture of where they differ, and a number for each. Kept numbers: `oldtown.json`; `WORSE` means 1.5 more than when they were kept. The number says how different, not how good: look at the pictures before `--keep`.
- It found at once what nobody had seen: the small houses of Nang Loeng and Thewet, tiled on main, had become flat rows. `typify()` now gives them `S0.SINO` or `S0.WOODROW` (`o.tiled`).
- **Shadows without their things after a jump** (dark squares on the roofs): the lists of small things are filled for the direction of the eye, `lookRound()` in `js/sector.js`, which the engine only learns after they are filled. So the first frame after a jump or a cut drew the old direction: one frame in the game, the whole picture in `render.js --n 1`. Main has it too. `hooks.cut` in `js/hooks.js` is called by the engine when the view has jumped, before anything is drawn; props, the things along the roads and the hero district fill their lists anew there. Whoever keeps a list by `ahead()` should add himself. Test: `tools/test/lists.mjs`. The cars of `js/traffic/flow.js` are not in it: they are late by that one frame.
- Pools: `m.tread(x0, x1, z0, z1)` in `mason.js` marks ground where no grass grows; near.js hands it to `pave()` of `js/land/stream.js`.
- Leaves of kind 1 in `shade.js` are blades from one root (they were loose flakes). Guest houses with steps: desk and pots on the gallery, motorbikes on the ground.

### Slopes, doors and boards, 27 December, morning

![Karon, Phuket, a lit hall with its stair, a garden in Khao Lak](../shots/houses-slopes.jpg)

- **Slopes** (`terrace.js`): where the ground before a front of kinds 0, 2 and 5 lies more than 0.6 m below the floor, a walk with a rail runs along it on a wall of the house's own foundation (`footing()`), one flight leads down along the wall (`way()` counts the steps to the ground, `flight()` builds them), with beds and creepers at the foot. `steps()` follows the ground too and turns along the wall where the street is near. Before, steps ended after 2.4 m in the air. `tools/test/slope.mjs` counts them: 255 of 14,659 in Ao Nang, 10,453 of 37,828 before.
- Where a front has less than 1.15 m to the kerb or the next house there is only a ledge with a rail and no way down: 109 of 864 sunken fronts in Ao Nang, 134 of 915 in Karon, 569 of 2,501 in Phuket town.
- **Heights of the ground** (`LAND`, `square0()`, `lies()` in `build.js`): 21 x 21 points, 5 m apart, round each square outside Bangkok, `m.ground(x, z)` in the frame of a wall. Squares count from the south. `near.js` waits up to four seconds for them. `land.at()` is the source on the page, `js/land/height.js` has no tiles there.
- **Gardens**: `garden()` in `yard.js`, hedges and slabs before guest houses and bungalows; `h.garden` in `plot.js` is the nearest kerb over five places of the wall.
- **Doors**: one open door in three of the trades without a glass front leads into a hall with a stair and a motorbike, behind a curtain, into a store or a home (`HALLS` in `rooms.js`); half of the rooms are built the other way round (`mirrored()`), some have a folding lattice half drawn. From more than 42 m the painted shop of the trade shows, so it changes when one comes near.
- **Boards over two bays**: `owner()` in `js/shade/low.js`, one pair in five, one in three on houses above 9.5 m; the two bays are one shop.
- **Bangkok's outline houses** keep main's paint, arches and shops: their number has 32,768 steps there (`grid()`, `lots()` in `rules.js`), and `typed` in `js/shade/box.js` goes by the kind.
- **Windows of malls and lobbies**: `js/shade/high.js` (shopRoom) and `js/hero/rooms.js` show clothes on rails and boxes where dressed figures stood; people further in are shaded round. Windows does without the rooms of `js/hero`.
- `js/aside.js`: a long hall that ends in a street loses that end and is no longer lifted as an elevated station (it was the slab beside Hua Lamphong). Stations (kind 6) as before.
- In other parts' files: `js/mod/signs.js`, `js/aside.js`, `js/hero/rooms.js`.
- Weak: terraces and gardens end at 110 m, the painted houses have none; a house whose heights come late is built without them; the rooms behind the walls end at the floor, so an eye inside a hill sees through.
- Seen in passing, not ours: two programs of the ground take 7 to 8 seconds in Microsoft's compiler (`npm run check:windows`, limit 3).

## What the programs cost to compile, 27 December, noon

Microsoft's compiler, best of five, old and new measured together: far houses (`cell box`, `cell poly`, `far box`) 1,319 -> 881 ms (`main`: 831), near ones 2,448 -> about 2,100.
Where the time was, found by leaving out one function after the other:
- The five looks of `sm()` in `js/shade/common.js` worked out sine and cosine in the loop. The spiral is written out now: same picture, and every program
  that has a shadow gains.
- The tables of temple roofs. The vertex shader looks a hall up (`templePick`), the pixels get its colours (`templePaint`), in `js/th/kit/roofs.js`.
  Only in the slim form; the full one still uses `templeRoof`.
- `#define HOUSE` before COMMON leaves out what is made for the ground: the mirror over hot asphalt; 1: one look into the map of what hangs overhead
  instead of five; 2: none. Set by `FAR_HOUSE` (facade.js) and `nearFS` (shade.js), on Windows and phones only.
The vertex and fragment shader of the far houses belong together now: `box.js` writes `vRa vRb vRc` for the slim form.
Old and new were compared in one page, the shader text swapped in between: Siam by day and night, a soi, rain, Chiang Mai: no more apart than two pictures
of the old one, but for a few hundred dots at edges.

## Islands without cars, 27 December, afternoon

`js/traffic/isles.js`: `ways(E, N)` says what gets about at a place: `cars`, `trucks` (songthaews), `bikes`, `sidecars`. Thirteen places, a judgement and not a count.
`work.js` asks it once for a cell and `T.scooter` gives a bicycle or a handcart where there are no motorbikes; the roof for the car shelters a boat on
trestles. `js/th/roadside/carless.js` reads it, piece by piece. The traffic does not ask
it yet. Not there: Ko Kret (a box would take in both banks). To see such yards on the test page put a box round 0, 0 into `ISLES` for a moment.
Still wrong on those islands: painted boards may offer motorbikes, and a motorcycle workshop has bicycles in it.

## Huts and bars by the beach, 27 December, evening

Two new styles of kind 1: `HUT` (12) on posts, thatch or tin, with a veranda cut into the front, and `BAR` (13), open on all sides. The lot
stands in `typify()` of `rules.js`: in the south and the east, within ten minutes of a beach (`seaside()`), low, under 300 m2, a third of the houses and half
of what the map calls a resort; not in a dense row along a street. A bar needs sand within 70 m (`strand()`). Near: `beach.js`; painted: `houseWall()`
in `js/shade/low.js` (the veranda is looked through to a wall that stands back, `veranda()` in `rules.js` has the same depth), thatch in
`lowRoof()`, `soffit()` and `roofLook()`; the slim text for Windows only knows wood, the open space below and no thatch pattern.

`sky` of a corner between -0.16 and 0 now means: under an open roof with lamps, daylight by day and warm after dark (`shade.js`).
Counted: Lipe 291 huts and 42 bars, Phi Phi 237 and 18, Railay with Ao Nang 395 and 19, Patong 280 and 8.
Weak: many bars stand together on Lipe; no bar has a name; the south of Samet was not counted. Shops in place of motorcycle garages on islands
without motorcycles are massage shops; from afar the painted sign may still show a garage.
Stairs of raised houses (`meets()` in `parts.js`) end where the slope meets them, not at the lowest ground under the house.
Looked at in the form for Windows (`&win=1`), day, night and rain: Dinso, Chiang Mai's temples, Yaowarat, the huts of Ao Nang: sound. `oldtown.mjs`
after the shorter programs, th/frames and the huts: every view within 0.1 of what it was. Ko Kret is in `js/traffic/isles.js`, as strips.

### Names, cliffs, garages (27 December, midday)
- Beach bars have names: `BARS` in `names.js`, 48, never the same one twice within 300 m, by the rule of the guest houses; on planks or on an
  old surfboard, `nameboard()` in `beach.js`. The sheet of goods has 11 rows now (`GOODS` in `shade.js`, `SIZE` in `sheet.js`).
- A bar turns its front to the sea (`outlook()` in `rules.js`), and has steps where the sand falls away.
- No hut where the ground falls more than `TALL` (2.9 m) under it, so no post is longer than four metres; stilt houses there get walls below.
- Where no motorbike goes no shop mends one: `trades.js` moves the seed of such a house by a few centimetres, called once from `js/worker.js`,
  so paint, built front, sign and wares agree without a line in the shader. `bays.js` holds the sums of bays and lots, without any shader.
- Samet, on the samples of 42b65ee: huts and bars as elsewhere. A bar stands at most `SHORE` (7 m) above the sea, else it is a hut.
- A pool behind a guest house reaches the ground at every corner; where its terrace would stand over a metre high there is none.
- Tables on the sand: `dine()` in rules.js chooses guest houses with a low wall that looks at the sea over sand (floor under `SHORE`, sand within 40 m,
  three guest houses within 250 m, 60 m apart) and leaves `cell.dine`; `dinner()` in beach.js builds poles, strings of lamps, tables or cushions; the light
  on the ground is a `spill` of kind 16 in js/mod/signs.js. Lipe 13, Phi Phi 7, Railay and Ao Nang 15, Patong 17, Samet 1.
- Samet has one because its land is too high: 78 of 79 guest houses stand above 7 m; Hat Sai Kaeo climbs from 1 m to 14 m within 30 m of the sand (the
  survey's trees, `crowns()` in js/land/height.js). When the land comes down the tables come by themselves (5 at Hat Sai Kaeo with the height left out).
- `signs.js` hands `Props.set()` its frame. Its keys (`cx_cy_chunk`) are not known to `frameFor()`, so until now nothing it hangs on houses (condensers,
  awnings, goods, tanks, fences, upright signs, light before doors) was drawn anywhere outside Bangkok, though one bumped into the fences.
- Galleries of guest houses: `sky` just below 0 is daylight by day and lamplight after dark (shade.js, `eve`).
- Walked from end to end at eye height: Hat Sai Kaeo (Samet), Pattaya Beach and Sunrise (Lipe), Ao Nang.

## Things on slopes, lamps on the beach

- `settle()` in `js/mod/signs.js` (only where `cell.wild`): fences, gates, tanks, drums, plants and goods stand on `cutLand()`, each piece by itself, so a fence
  climbs in steps. What would tilt too much (`STANDS`, `GOODS`) or lies deeper than one reaches is left out; so is an awning a hillside grows into (`OUT`).
- `m.place()` in mason.js is `put()` on the ground there; yards and shop fronts use it. Beds, the stains below drain pipes and the floors of car roofs run
  down into the earth: the heights a near house knows lie five metres apart, the ground drawn is finer.
- A condenser hangs on the piece of wall between two windows, in Bangkok too.
- Strings of bulbs along the foot of a beach with houses behind it: `bulbs` in `js/th/beach/lay.js`, about 20 m apart, light in `js/th/beach/index.js`
  through `roadside/glow.js` and `lights.js`; not on beaches made by hand.
- Main thread, `Props` in this container: all 83 lists filled anew 0.3-2.5 ms, eye at rest or walking 0.01 ms, 16-41 lists drawn.
- One call for several kinds is not worth it: each kind is a geometry of its own, and an instanced call has one. Merged into one, every
  instance would run the vertices of all kinds; a multi-draw cannot give each kind its own first instance in WebGL2 without an extension few have.
- Weak: goods outside shops on steep streets are fewer than on the flat; the table and the boxes of the roadside on Patong's steepest lane were seen from afar only.

## Blocks of flats, backs, old ports

- `entry.js`. Flats with galleries in the country: every fifth bay is a stair tower with a lattice, a way in, letter boxes and a guard's table; doors in a
  colour against the wall; in just over half of those with six bays or more the first one or two bays below are a shop. `blockWall()` in low.js paints the same.
- High rows (over 8.8 m) whose back looks on open ground have a way in there: porch, double door, letter boxes, a path, motorbikes under a roof; at the back
  nearest to a street, and at a second one if a street is within 45 m. Only near by; the painted wall does not show it.
- **Large and broad (kind 6) in the country**: `broad()` in rules.js makes it a SCHOOL block (galleries, doors, louvres; for hospitals and offices too)
  unless `th/map/` says shop (stays a mall), farm or works (hall). Towers under 24 m become flats and offices. Before that the painter of malls drew one
  of three fronts by lot, with panes 5 m high round every wall. Schools over 20 m deep have a flat roof: `form()` and `roofForm()`.
- **Public buildings** are `isPublic(st)` in rules.js: SCHOOL, and in the country CLINIC, SEAT (the authorities) and PUBLIC (nobody has named it), each
  with its own paint in `block()` of halls.js and `blockWall()` of low.js: change both. `front.js` builds the porch, the board (names: `CALLED` in names.js,
  rows of four in the last three cells of the sheet, which has 12 rows now), hedges, the flag; `stair()` in entry.js the stair in the middle, painted from afar too.
- `near.js` passes the streets of the next cells on (`beside`): before, a house at the edge of a cell did not know the street before it.
- `court.js` builds the ground before them: a wall with rails and a gate where the kerb is more than 8 m away (`court()` in plot.js measures it at each
  bay), a drive, a roof for motorbikes, ashoka trees, and beside a school with 24 x 30 m of room a sports ground; `clearing()` in near.js keeps trees and
  undergrowth off it (`hooks.room`, `hooks.floor`), but not the stones of land-stones.js. A stair tower every 28 m goes up through the eaves; from more than
  110 m it is only painted.
- **Temples**: `sacred()` in rules.js gives long plain houses within 48 m of a hall on the map (two at most to each), and what the map calls a house of
  monks, the hall's roof. Each hall draws its own colours: those of one temple do not match.
- Weak: a stall of the roadside may stand in such a gate or wall; the drive and the wall end at 110 m; every front has its middle in the same form.
- What stays a mall or a tower out there: `uAfar` (1 over 40 km from Bangkok) puts a garage at the foot of a tower, panes only at the way in; a mall has
  doors in the middle of its front, posters beside them, blind sides. Bangkok keeps all of its glass.

- **On a slope** (`terrace.js`): no rail before shops where the walk lies less than 1.05 m up; where the lane leaves no room, the steps lie in the walk
  itself, at its ends. Before, such rows (Ranong) had a rail from end to end and no way in.
- House numbers: `number()` in things.js, 32 plates in cell 91 of the sheet; they go up by one along a row. Jars, freezers, piles of cartons and stone
  tables are solid; crates of bottles, sacks and scooters are not.
- Seen on the walks and not of the houses: the pool under a street lamp in Takua Pa at 19:30 is so bright that the pavement has no form left.

![Before on the left, after on the right: Trang, Ranong, Nang Loeng (left: main); then a school in Phatthalung and a house number in Ranong](../shots/houses-walks.jpg)

- **Backs of low rows**: `lay()` gives a wall of one storey a strip of 0.5 m for its upper floor, so `side()` took it for a blank party wall. Now every owner
  has a kitchen window and a louvre there too (the same in low.js, `fl`), and in the country every second a roof on posts to cook under: `kitchens()` in shops.js.
- Crates, sacks, scooters, bicycles and handcarts are solid as well.

![The back of a row at Karon, before and after](../shots/houses-backs.jpg)

**Memory** (`typify()` and `beside()` in rules.js). The walls of all houses of a cell lie in one table `WALL`, five numbers each from `o.w` on; the fronts of
the house at hand in `F`, the metres to the street in `FAR`; houses are used again from cell to cell (`BOXES`: keep none of them after `typify()`), so
`House.set()` has to reset every field that `dress()` does not write. For the squares 4_5, 4_6, 5_5 and 3_5 together 18 MB instead of 215 outlive the young
heap; every byte that comes out is the same, there and in 13 squares of the country. The peak of seven squares in a row
(Node, three runs each) does not show it: 148 to 167 MB with the old rules, 127 to 168 with these. What had halved it before were the changes in
js/worker.js, js/soi.js and js/piers.js. What is won is time: about 100 ms less for clearing away in those seven squares.

**Phones** (`Q.slim`): near houses to 60 m, in full within 24; the sheet of goods in half size from the start (8 MB on the card, as `spent()` had it before,
but no longer a canvas of 24 MB while it is painted); it goes to the card when its last square is painted, and its canvas is emptied then.
`node tools/test/housecost.mjs [tile] --phone`: 31,000 to 79,000 triangles in the middle, 230,000 at most; 2 to 4.5 MB, 14 at most. A yard adds at most
9,700 triangles and 0.65 MB to a square.

![Phrae before and after, schools in Phrae and Trang, a hospital in Phrae, a sports ground](../shots/houses-courts.jpg)

![Phrae before and after, a school in Trang, a hospital in Phrae, offices in Korat, by night, Phrae and Phatthalung from above](../shots/houses-fronts.jpg)

![Phrae twice, a store and a tower in Chiang Mai: before on the left, after on the right](../shots/houses-public.jpg)
- `OLD_PORTS` in rules.js: set by the names of the old streets in `th/net/` (Si Takua Pa Road, Nakhon Nok Road, Ruangrat Road), not by the middle of the
  town. The rule for merchants' houses fades out over 3 km; sheds and low blocks without a name within 900 m are such rows too, under tiles up to 30 m wide.
  Ranong is in the map since the samples of 950cc85.
- `m.lamp(x, y, z, strength)` in mason.js: a lamp that lights the ground, as a pool of `js/th/roadside/glow.js` (key `house CELL SQUARE`), no draw call more.
  Porches and the ways into stair towers have one.
- Porches stand as far as near houses are built (110 m, 60 m on weak machines), without bikes and boxes further off, and come in with the grain of the rest.
- Karaoke bars (trade 14) open by night only: `late` in `openAt()` and the same sum in `shopWall()`. After midnight a third stay open until dawn: neither
  the worker nor the shader knows the hour, only how dark it is and how many lamps burn.

![Takua Pa from the air and on foot, Trang, a back in Korat at 19:30: before on the left, after on the right](../shots/houses-ports.jpg)
- Maeklong: `js/th/maeklong/ends.js` draws the free ends of its rows (frame, windows, side door, tin, crates). Ordinary rows of timber have boards at the
  ends and the back as well, near (`side()`) and painted (`shopWall()`).

![Nan, Korat, Maeklong: before on the left, after on the right](../shots/houses-doors.jpg)

- Weak: no numbers on the doors.

## Ends of rows, upper floors, flat roofs: a walk through three plain towns (27 December, night)

Yasothon, Phichit and Ranong at ten in the morning. The dullest thing in all three was the bare end of a row of shops, then rows whose upper floor was a strip without windows, then flat roofs seen from above. All of it holds for the country only (`b.reg > 0`, `uAfar > .5`); Bangkok is as it was.

- **Ends of rows**, `side()` in shops.js and `shopWall()` in low.js: three in five keep the paint of the house (`kept()`), two in five of those have a darker foot of 0.95 m; every floor has its windows, under a slab on 60 % of the houses; an old advert on two in five of those long enough, never across a window. Air conditioners hang between the windows (`dressWall()` in signs.js).
- **Upper floors**, rules.js: a row with 5.2 to 6.3 m of wall is raised to 6.4 to 6.9 m, for `lay()` gives an upper floor its shutters only from 2.2 m on.
- **Flat roofs**, `onRoof()` in parts.js: washing and pots on three in ten instead of one.
- **Nothing lies flat on a wall by less than some 2 cm**: corners are rounded to about a centimetre, and a wall cut round its windows is rounded otherwise than one piece before it. The foot flickered in patches at 8 and at 20 mm; now it is a band of the wall itself (`pierced()` twice, then `reveals()`). The old adverts still lie 14 mm before their wall; no patches seen so far.

![Left before, right after: Phichit and Ranong; below two ends as they are now](../shots/houses-ends.jpg)

Weak: a rain pipe may still cross a window seen from the side of the painted wall; end walls have no shop sign round the corner; the ground of empty plots is bare sand.
