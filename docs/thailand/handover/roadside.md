# Handover: roadside

Everything that stands, hangs or is sold along the roads of the country and of Bangkok. The rules, the models, the wires, the stands one can
use and the tests are written, and it has been looked at in the real page: see "What has been seen, and what never".

## What stands and where
All in `js/th/roadside/` unless a path is given. `SEAMS.md` there tells other parts what they may call.

The way of a cell: `index.js` waits for a cell of the map near the eye (900 m, phones 420 m, Bangkok 0.7 of that) -> `collect.js` gathers roads,
houses, walls, land cover -> `worker.js` runs `rules.js` -> back in `index.js` everything is set on the ground (`cutLand`) in slices of 1.5 ms ->
`pile.js` (drawing), `solids.js` (what one runs into), `addLamps`, `signs.js`, `stalls.js`, wires (`js/mod/cables.js`).

- `rules.js` lays out a cell; markets and petrol stations are in it. `along.js` poles, lamps, rails, bends, kilometre stones, stops, footbridges;
  `corners.js` direction boards, lanes' names, village gates, taxi stands; `life.js` carts, scooters, bins, seasonal stands, boards, rice drying.
- `ground.js` what is free: a plan of a cell in square metres (road, house, yard), and circles round what has been put. `lines.js` a road as a line
  with `at`, `beside`, `piece`; `dice()` the same chance for everybody. `towns.js`, `names.js` real towns with distances, invented villages.
- `catalog.js` the hundred kinds with range and shadow range. `form.js` the modelling kit (plain numbers, no three.js), `models/*.js` the models.
- `pile.js` + `shade.js` draw all copies in two draw calls, two more for each shadow map; levels at 0, 1, 2, 3 by distance.
- `sheet.js`, `prints.js`, `blocks.js`, `goods.js` the two printed sheets: signs, menus, adverts, price tags (all businesses invented).
- `signs.js` paints words of direction boards, stones and villages into a few slots, one a frame. `signals.js` lights with count-down.
- `stands.js`, `stalls.js` stands as places to use: goods with prices, opening hours, where to stand and sit, events, who minds them.
- `models/front.js` what people set down before a shop (pots, washing-up corner, stools, laundry, racks, jugs, chairs), what hangs on poles
  (meters, hanks of cable, notes), what lies about (leaves, litter, weeds, oil, puddles) and the shut stands. `fronts()` in `life.js` sets it out:
  it measures how far the wall is and gives nine metres of wall one trade, so that stools, jugs and a tub stand together.
- Shut stands: `shut(kind)` in `stands.js` names what a stand turns into, `hours()` in `stalls.js` does it by the clock (`pile.turn`), and tells
  `index.js` to put its lamps out.
- `glow.js` pools of lamplight on open ground, one draw call. `addLamps` alone only draws the points of light seen from afar.
- `fumes.js` smoke and steam of open stands within 75 m, one draw call. `stead.js` gives Bangkok's hand-made districts the new models.
- `test.html`, `test.js` a stage with the engine's own light and nothing of the city.

## How to look at it
```
node tools/test/roadside.mjs                       real tiles laid out and checked (nothing on a road, in a house, in water)
node tools/test/page.mjs 98.9893,18.7990,60,60,10,2         the whole page on a card that draws nothing, about four minutes; `LOUD=1` tells more
SHOW=1 node tools/test/roadpage.mjs                the whole way from cell to picture without a browser, in Bangkok and Chiang Mai: cost, buying
node tools/street.mjs out.png "E,N,up,turn,tilt,field" ...              a sketch of a real street in 3 to 10 s, no browser
node tools/street.mjs out.png --kinds "spirit pickup" --gap 5 "x,z,up,turn,tilt,field"        models in a row
node tools/dev/roadside/glsl.mjs                   compiles all my shaders and js/shade/road.js (apt install glslang-tools)
tools/dev/roadside/live.sh serve roadside --w 800 --h 450       keeps the whole page open (60 s), then:
tools/dev/roadside/live.sh shot out.jpg --n 2 "E,N,up,turn,tilt,field @hour" "&cartNoodle 0,4,30,1.6,8,62"     about 20 s a picture
tools/dev/roadside/shot.sh NAME "js" ...           pictures of the test page; tools/dev/roadside/city.sh NAME "view" ... of the real page
DUMP=$HOME/thai/work/roadside-dump.json node tools/test/roadside.mjs, then tools/dev/roadside/{spots,find,map}.py       where to look
```
- `spots.py 0 5 4` gives four eyes on roads of class 5 in the first cell, `find.py forecourt 3 14` three eyes on petrol stations, for street.mjs.
- `live.sh`: `&KIND n,dist,side,up,tilt,field` is the front of the n-th nearest thing of a kind, found in the page itself. `@hour` sets the sky and
  the clock, as the clock decides what is open. `serve bkk` opens `main` for comparison. The places `find.py` and `spots.py` give for stations,
  markets and tree shrines are not where the page has them: the dump knows no outlines of buildings, heights or plots made by hand.
- What moves in the wind: `f.hang((x, y, z) => 0..1, () => ...)` in `form.js` marks how loose each corner is; `shade.js` moves it by `windAt`.
- On the test page: `S.row(['pole','lamp'],3); S.look(0,1,0,6); await S.draw()`; `S.road(w,c,f,z,x0,x1)` lays a piece of road, `S.noRoads()`.
  There the boards over the stands go round by number; in the world `C.stand` picks one that suits what is sold.
- `docs/thailand/shots/roadside-carts.jpg` is the test page in the browser, `roadside-sketch.jpg` streets of Chiang Mai in the sketch
  (it draws no prints, no textures, no shadows; signs are blank there and only there).

## What has been seen, and what never
- Seen in the browser: only the test page, twice, early on: poles, and the carts of `roadside-carts.jpg`. They looked good.
- Seen as sketches, about ten rounds: most models, and streets of Chiang Mai and Bangkok's rim (rails, medians, markets, stations, lanes).
- **Never seen in the browser**: anything of `index.js` in the real page, `signs.js`, `signals.js`, `stalls.js` with people, `fumes.js`,
  `stead.js`, the new surfaces in `js/shade/road.js`, night, rain, golden hour. All shaders do compile, and `roadpage.mjs` runs the logic.
  One picture of a street in Chiang Mai was about to be taken when the work moved; nothing came of it.

## Known faults and doubts, worst first
1. Unseen, see above. First suspects: heights on slopes, flat things (drains, manholes, zebra) fighting with the road (`PULL`), words on signs.
2. Bangkok must look at least as good as before: `stead.js` swaps carts, poles, lamps, benches in Siam, Yaowarat, Chatuchak. If something is
   wrong there, take its name out of `stead.js` and the old model is back. `js/hero/furniture.js` still puts its own steam at the place of the
   old noodle cart (0.55, 1.05, 0.05): drop it for carts that were swapped, `fumes.js` has its own.
3. Lanes before detached houses are sparse by intent (see below); together with `houses` they may be too bare, or just right.
4. Triangles: 90,000 to 110,000 in the two tested places, about 17,000 more in the shadow maps (limit 350,000), of which poles, scooters and drains take most. Shorter ranges for
   scooters (160 m) and drains would be the first saving.
5. Moved name boards over thatched and tin stalls have not been looked at again; in the picture the roof still hides part of some.
6. `rules.js` takes 0.3 to 0.9 s a cell in the worker on a busy machine; harmless, but things may pop in when driving fast. The nearest cell goes
   first; the nearest squares of a cell could too.
7. In `js/shade/road.js` the branches are flattened by hand for Direct3D, but nothing has been run through `tools/windows-shaders`.
8. Junctions of hand-made districts keep their old lights; `signals.js` covers all others (24 near the eye).

`tools/test/page.mjs` starts the whole page at the street in Chiang Mai without an error of the roadside. It ends with FAULTS all the same: 15 shapes
stay behind when the scene moves to another frame. By their attributes they belong to cars, people and boats, not to this folder.

## Decisions and dead ends
- Everything is a function of place and clock, so all players see the same. Never `Math.random()`, never "since the page opened".
- One texture holds all models as packed vertices; a copy is 16 numbers. Instanced meshes for each kind were given up: over 100 draw calls.
- `js/shade/road.js` DECK_VS packs the flags of a road with its side as `side * 1000 + flags` (was 100: flags go beyond 100).
- Before a house of kind 1 (it stands alone) the fence of `js/mod/signs.js` stands 1.1 m from the road. The ground from there to the wall, at most
  5 m, belongs to `houses` (bit 4 in the plan of `ground.js`); mine is the strip before it: a bin, a planter, a scooter parked lengthwise.
  Before shops, flats and sheds the first 2.3 m from the road are mine, everything behind them belongs to `houses`. They proposed it, the
  rules follow it; they have had no answer yet.
- The bed of the road decides heights: always `cutLand(x, z)`, not `land.at`. One call costs about 25 millionths of a second, hence the slices.
- Kilometre stones and shields carry no emblem, posters look nothing like an election, brands are invented. Keep it so.
- `street.mjs` skips every other face of clear glass on purpose. Windows with half a pane there are no fault of the model.
- In Node, `js/engine.js` cannot start; `roadpage.mjs` puts a small stand-in in its place (see `STUBS`). Good for other parts too.

## Between the parts
- Pumps, roofs and shops of petrol stations are mine; `houses` leaves the lot free and draws only roofs that tiles mark as such (use 10).
- `drive` has no fuel yet. When it has: listen to `play.on('stall', (what, stall, item) => ...)` with `what === 'fuel'`. `'taxi'` waits for them too.
- `people` stands somebody behind each open counter through `play.folk.stall(...)`; money goes through `eaten()` of `js/play/hud/todo.js`.
- `walk` finds seats by their height (`bench()` in `js/play/walk.js`): the stools at my tables are solids 0.45 m high
  for that. Not tried together.
- `mapdata` will send points beside the road (stops, crossings, lights, petrol stations, markets, kilometre stones; `sx sy sk sq`). `js/worker.js`
  hands them on as `D.points`; `along.js` uses stops, `rules.js` petrol stations and markets. Today's samples have none, then the rules guess.
- Lines changed in files of others: `js/mod/cables.js` (kinds of wires, leaning poles), `js/shade/road.js` (laterite, slabs, frayed edges,
  patches, no kerb without lamps), `js/hero/furniture.js` (`instead()`), `js/worker.js` (points).

## The next ten steps
1. `city.sh a "98.9893,18.7990,32,60,6,1.5 @16 street #await RS()"`. Read the console first, then the picture. Repair until it stands.
2. The same on a slope (the road up to Doi Suthep, near 98.9212,18.8047), a road by the sea on Phuket (98.2965,7.8965),
   the rim of Bangkok (100.62,14.02), a laterite track.
3. Bangkok: an ordinary street, Siam, Yaowarat, Chatuchak, next to pictures of `main`. Nothing may have become worse.
4. The test page for what was never seen in the light: shrines, places, signs, signals, things, road surfaces, smoke. Then the same at night.
5. Night: pools of light at stands and stations, the strings of bulbs over a market, tubes on poles. Closed stands should look closed: lamps out,
   a sheet over the goods. They only lose their keeper now.
6. A morning and a night market worth a detour: denser rows, a roof of tarpaulins, people between them (`people`), steam against the light.
7. Dirt where things meet the ground: leaves and dust at the foot of poles and kerbs, stains under carts, oil at the pumps, litter at bins.
8. Movement: nothing of mine moves yet but smoke, steam and the figures of the traffic lights. Flags, pennants, awnings, garlands and leaves
   need a sway in the vertex shader of `shade.js` (materials `cloth` and `leaf`), with the wind of `js/mod/weather.js`.
9. Rain: umbrellas dripping, plastic sheets over the goods, puddles in the holes of the road.
10. Cost on a phone and in Bangkok, Windows shaders, then the postcards.

Postcards to aim for: **golden hour**, the hairpin road to Doi Suthep, a grilled-chicken stand in the foreground with smoke lit from behind, wires
leading into the haze; **night in rain**, a noodle cart under a bulb, its steam, the road a mirror of a petrol station's tubes; **close enough to
touch**, a spirit house at the foot of a wrapped tree: garlands, red soda with straws, incense, wax on the tiles.
