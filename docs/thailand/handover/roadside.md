# Handover: roadside

Everything that stands, hangs or is sold along the roads of the country and of Bangkok. The rules, the models, the wires, the stands one can
use and the tests are written, and most of it has been looked at in the real page: see "What has been seen, and what never".

## What stands and where
All in `js/th/roadside/` unless a path is given. `SEAMS.md` there tells other parts what they may call.

The way of a cell: `index.js` waits for a cell of the map near the eye (900 m, phones 420 m, Bangkok 0.7 of that) -> `collect.js` gathers roads,
houses, walls, land cover -> `worker.js` runs `rules.js` -> back in `index.js` everything is set on the ground (`cutLand`) in slices of 1.5 ms ->
`pile.js` (drawing), `solids.js` (what one runs into), `addLamps`, `signs.js`, `stalls.js`, wires (`js/mod/cables.js`).

- `fuel.js`: petrol stations. The map's canopy (kind 8, short side over 6.5 m, 90 to 1,100 m2) within 48 m of a petrol point is the roof: band, white
  ceiling, lamps, islands, pumps, concrete to the road, shop, coffee, toilets where a lot is free. No canopy: a lot of 46 x 36 m, as before.
- `fishing.js`: what fishermen keep (nets, crab traps, squid, ice boxes, boats on trestles), within 520 m of the open sea (`C.sea`, a coarse grid
  from `collect.js`; needs 12 % of water round the house, so that a river does not count). Neighbours within 70 m share a trade.
- `forecourt.js`: the concrete between a shop, a row or a block of flats (kinds 0, 2, 5 with a front bit) and its kerb or pavement, up to 25 m deep,
  worked out column by column; cars where it is deeper than 7.5 m, scooters, tubs. `ground.js` bit 64 (`g.pave`, `g.walk`) is the pavement: slabs stop
  there. A front ignores the plan within 1.3 m of its own wall (whole metres take that strip for the house). `v` over 99 on a slab: metres to the
  lamps + 100, for the street light on it. `index.js` tells `pave()` of js/land/stream.js about all slabs, so that nothing grows through them.
- `seafront.js`: before shops and guest houses within 520 m of the sea in a resort: one trade a door (`TRADES`), boards from the block `tour` (the
  first printed sheet is 2240 high for it).
- Shop signs of the houses: 144, nine for each kind of shop, three in `js/mod/shopart.js` and six in `js/mod/boards.js`; `js/mod/boardgrid.js` says
  how the sheet is divided and is read by the painter, `js/shade/low.js`, `js/mod/signs.js` and `js/th/houses`. Change the sheet only there.
- First printed sheet: 2048 x 2384. Boards from `STORES` on belong to village shops; the block `number` holds number plates, a scooter's `v` picks one.
  There is no material number left for another block before `stain` (44): add cells to a block instead.
- Bus stops: `shelter` in towns; outside, `sala` or `salaWood`, never before a pole or across a door within 9 m.
- `C.next`: roads of the neighbouring cells close to the edge (`D.beside`, js/worker.js): marked in the plan, furnished
  by their own cell.
- Lanes on islands without cars (`trodden()` of js/traffic/isles.js, called in `lanes()` of js/worker.js): 1.8 to 3.4 m wide, flag 256 (`WALKED`).
  js/shade/road.js makes them of paving blocks or concrete, unpaved ones of sand (`footway`); slabs before houses end at their edge. It costs every
  visitor about 0.25 s more in the compiler of Windows (1.95 -> 2.2 s for the shader of the roads).
- Before a guest house 2.6 m to either side of the middle stay free for its reception and the way to it (`GATE` in `seafront.js`).
- Slabs lie from edge to edge on `lieLand()` of js/cut.js, which goes down with the ground beside a road, and end 50 cm under the asphalt.
- Evening behind a beach: `bar` among the TRADES, strings of `bulbs` and `lightBox` where nothing else stands (`evening()` in `seafront.js`). A lamp with
  a strength below 0 is coloured light: only a glow on the ground (`glow.js`), never in the light map. No real light sources anywhere.
- `beachLamp`: a lantern on a post where a lane comes down to the sand (between them `houses` hangs `bulbs`, js/th/beach/lay.js), 19 m from the water, in the resorts of `fishing.js` and wherever a cell has
  two bars. `lamps()` in `terrain.js` finds the points (the tile knows the sand), `lanterns()` in `seafront.js` sets them within 60 m of a house.
- The morning: `EARLY` in `stands.js` says who sells breakfast at the spot of an evening's stand until half past nine (`cartPorridge`, `cartDough`, `cartCoffee`);
  `trade()` in `stalls.js` changes kind, board, goods, seller and seats of the same stall. `cooks()` in `life.js` sets one such place about every eighty
  metres before the shops of towns, on each side of a street. `alms`: a low table by the wall for the monks' round, 5:36 to 8; `schoolKerb` at school gates, 6:30 to
  8:24 and 14:48 to 16:24. What is only there at certain hours has `hours` in `catalog.js` and belongs
  to `hours.js`: each copy comes and goes some minutes earlier or later, not while it is looked at, and is solid only while it stands there. Ask `there(key, i)`.
- What is brought in the morning (`deliveries()` in `life.js`, models in `models/brought.js`): a pickup with ice in sacks and three of them set down, a pickup
  hung with bags of vegetables, a scooter with gas bottles, bundles of papers. Hours in `catalog.js`. Their ground is kept free all day, for parked cars as well.
  In Bangkok they are set before `street()` and so take the place of other things: three corners at 7:00 -0.04, -0.02, -0.01 M triangles against the same without
  them, at 19:30 -0.03, +0.01, -0.01 M.
- `sands()` in `seafront.js`: mats, low tables and three-cornered pillows on the sea side of beach bars, from half past three to five in the morning. Only
  where the view is open for 12 m, off slabs and other people's yards. Up to four of the nearest seats are taken (`company.js`).
- A cook is shown only when the model of the stand is here (`pile.ready(name)`, which also asks for it); the same before a stand changes its trade.
- `company.js`: people who belong to things, by `folk.put`: the giver behind the table, a volunteer in a vest at `schoolKerb` (school days only), up to three who
  eat at `tables` beside an open stand. `watched()` in `hours.js` puts a change of trade off while the stand is in the picture (within 70 m); a jump of the
  hour by more than 0.2 (the menu) shows at once. Seen in Nan: dough while looked at, a covered roti cart after a walk of 90 m.
- Stands and whatever has `hours` go by the hour of the sky (`hour` of the engine), no longer by the clock of all players: whoever picked the morning in the menu
  saw sheets over everything when it was night in Thailand.
- Washing: `laundry`, `laundry2..4`, no two near each other alike (`rules.js`); as rain begins they are drawn as the empty `laundryRack` one after the other
  (`pile.indoors(share)`), and come out again when it has dried. What hangs on lines and balconies of houses is `houses`' and stays out.
- Pavements of country towns go to `pave()` as well (`pavements()` in `index.js`): grass stood on the kerbs of Nan and Korat.
- `ramp`: the last 60 cm of a forecourt, down to the pavement; only where the plan has a pavement there, else the slab still ends in a step.
- Who minds a stand: `minder()` in `stalls.js`. They stand, or sit where `stands.js` says `sit`; a seat may not be solid where they sit, as people are
  pushed out of solid things. `tools/test/roadside.mjs` holds every keeper against their own stand, `tools/test/feet.mjs` looks for feet on
  benches and tables in 21 streets (some 4 minutes).
- `carless.js`: islands without cars. Everything with a motor or for drivers is taken out there after all rules have run; add islands to `ISLANDS`.
- `C.inn(x, y)` (forecourt.js, `hire`): is it before a guest house? Bus shelters keep away from there, as `houses` grows a hedge towards the street.
- No forecourt where the floor is more than 0.6 m (`HIGH` in `collect.js`) above the ground before a wall. What a household sets out stands behind the
  pavement where there is one (`household()` in `life.js`), except in old Bangkok.
- What nobody lays or sets on a bank (`STEEP` in `index.js`): a slab on ground steeper than 24 %, tables, boards, scooters from about 30 % go 1,000 m
  below, with their solid shapes, so nothing is solid that is not seen.
- Resort beaches (`RESORTS` in fishing.js, or many buildings over 11 m) have hardly any nets and traps.
- `ground.js`: bit 32 of the plan is a bridge overhead; poles, lamps, wires and station lots keep off (`g.below`).
- Phones and lite draw the cables in one draw (`FS(3)`, at most 1,500 strands), dots chosen by `ign()`; without the temporal antialiasing they are dotted.
- `rules.js` lays out a cell; markets are in it. `along.js` poles, lamps, rails, bends, kilometre stones, stops, footbridges;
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
- `models/village.js` the shop of a village, open and boarded up; `street()` in `life.js` puts one to every few hundred metres outside towns.
- `M.bush`, `M.crown` in `form.js`: a ball or box of this material is dense foliage, loose leaves go over it.
- `shade.js` moves whole things a hand's breadth towards the eye, never their feet alone: faces then tip and swallow what is printed on them.
- `collect.js` hands its work out in slices (`rest()`); the scene's origin may move in between, so the cell's middle is read afresh each time.
- `country.js` what a village shares (hall with loudspeakers, gate of a school) and the fences of its plots; models in `models/country.js`. A cell of
  1,250 m with fewer than `TOWN` = 1,000 houses (`catalog.js`) is a village: no pavement on its lanes (js/mod/citystreets.js), no gutters, no city
  fences (js/mod/signs.js), bins of old tyres. Rain jars, walking tractors, straw and drying rice stand by the houses (`GEAR` in `yards.js`), by part
  of the country; in dense cells up to 2,200 houses less often. Schools are the houses the map knows as such.
- `yards.js` what a household keeps behind and beside its house (never before the wall with the door, found as `houses` finds it): hens, bananas,
  washing, firewood, a tin roof for the pickup. Models in `models/yards.js`. Outside Bangkok only.
- `plots.js` the empty plots of a town: 9 to 70 m between two houses or lanes get a wall of blocks, old roofing iron or posts and wire behind the pavement,
  one piece left open, now and then a board (land for sale, to let). Longer gaps stay open (a park or a field, the map does not say which). `paved(C, l)`
  tells how wide the pavement of a line is: no crash barrier (unless the land falls away), no guide post stands on one. Models in `models/plots.js`.
- `walks.js` comes last and only fills: where nothing stands for some 10 m of a town's pavement, a bench between tubs, bins, scooters or the cabinet of
  the telephone (`telBox`, models/plots.js). Not in Bangkok.
- `strings.js`: the bulbs over a market and in its tents go off half an hour after its last stand (kinds `festoonOut`, `tentOut`: the same without light).
  Who minds a stand goes home when it is under its sheet (stalls.js), and the tables beside it empty with it (company.js).
- `homeward.js`: before somebody's eyes the guests get up first, eight seconds later the sheet goes over the stand, and its keeper walks off along the pavement
  (`goHome(who, seed)`, for anybody `folk.put` made). `wayAlong()` looks for a free line every 3 m, round parked things over the kerb if need be; who is stuck
  steps back and tries again, turns round once, and is taken away when nobody looks or 60 m off. After a jump of the hour they are simply gone (`leap()`).
  The fourteen keepers stand at the nearest open stands; it used to be the first fourteen met, and a stand right before the player could stay without one.
- Shops by the hour: `js/shade/opening.js`, one sum for the painted walls, the near houses, the goods and light before the doors and the upright signs. Three
  turns of trades (`TURN`); in an ordinary town about half are shut at nine, noodles and the corner store last. `LIVELY` lists where the evening is long:
  there, and in Bangkok, 0.75 of the shops are open from noon to dusk, then fewer as the windows go dark (`calm()` is 0); only noodles and the corner store open
  in the evening, up to 0.85. It was 0.7 by day and 0.85 at nightfall for all, and once shutters moved goldsmiths were seen to open in the dark. More than 0.75
  by day breaks the limit of housemove.mjs: every open shop is a furnished room.
- `glow.js` pools of lamplight on open ground, one draw call; lamps that stand close share the ground. `addLamps` alone only draws the points of light seen from afar.
  A pool follows the ground: slope, bend along both axes and twist from eight heights, within 8 cm on the slopes of Samet; as a flat disc it was cut off hard.
- `terrain.js` keeps two tiles of land at most (up to 18 MB each) and nothing four seconds after the last cell. The sheet of the whole country (14 MB) comes only
  where a tile is missing (`H.keep.far = false`) and goes too (`H.forget()`). The worker holds 2.4 MB of arrays at rest on Ko Lipe and 1.8 in Patong; it was 16 in both, and
  34 for whoever measured while a cell had just been laid out. Ten places by the sea, inland and at the border gave the same answers before and after.
- `fumes.js` smoke and steam of open stands within 75 m, one draw call. `stead.js` gives Bangkok's hand-made districts the new models.
- `siam.js` sets the pavements of Rama I Road at Siam by hand (a list: side of the road, east, metres from the kerb, what): sellers, a queue,
  motorcycle taxis, a market of eight awnings, two guards. Called at the end of `js/hero/furniture.js`; `lay()` in `stead.js` does the laying.
  `tools/test/siam.mjs` finds whatever stands in something, on the road, or leaves less than 1.6 m to walk; run it after moving anything.
  Cost: 0 to 2 draw calls and 17,000 to 30,000 triangles of its own in three views measured (before two sheds became awnings). Seen in the game on foot at 16:30 in two places and at
  19:30 before the way in to the garages; the flower sellers by the temple, the north side further east and rain were not.
- `test.html`, `test.js` a stage with the engine's own light and nothing of the city.

`terrain.js` (worker) reads cover, sea and heights of a cell from the country's own tiles, never from the windows round the eye: those are rough or
empty far off, and the edge of a village on Lipe was taken for sea there, so that things came and went with the way one arrived. To check: count
`pile.places(kind)` after going straight to a place and after coming by another one.

Beach bars (`S1.BAR` of `houses`) keep 3.6 m clear round their walls and 30 m clear of nets and traps (`BAR_ROOM` in `rules.js`, `fishing.js`).
`carless.js` also takes out crash barriers, delineators and tyre boards where nobody drives.

`js/land/brands.js` takes the names of real companies off roads and stops as the map is read, for the map, the signs and the search alike.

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
tools/dev/roadside/windows.sh [name]                the shaders of the open page (`serve roadside --win`) through the compiler of Windows
tools/dev/roadside/shot.sh NAME "js" ...           pictures of the test page; tools/dev/roadside/city.sh NAME "view" ... of the real page
DUMP=$HOME/thai/work/roadside-dump.json node tools/test/roadside.mjs, then tools/dev/roadside/{spots,find,map}.py       where to look
```
- `spots.py 0 5 4` gives four eyes on roads of class 5 in the first cell, `find.py forecourt 3 14` three eyes on petrol stations, for street.mjs.
- After a change in the rules use `stop` and `serve`, not `reload`: the browser keeps old files of the worker.
- `live.sh`: `&KIND n,dist,side,up,tilt,field` (a seventh number sets the focus) is the front of the n-th nearest thing of a kind, found in the page itself. `@hour` sets the sky and
  the clock, as the clock decides what is open. `serve bkk` opens `main` for comparison. The places `find.py` and `spots.py` give for stations,
  markets and tree shrines are not where the page has them: the dump knows no outlines of buildings, heights or plots made by hand.
- What moves in the wind: `f.hang((x, y, z) => 0..1, () => ...)` in `form.js` marks how loose each corner is; `shade.js` moves it by `windAt`.
- On the test page: `S.row(['pole','lamp'],3); S.look(0,1,0,6); await S.draw()`; `S.road(w,c,f,z,x0,x1)` lays a piece of road, `S.noRoads()`.
  There the boards over the stands go round by number; in the world `C.stand` picks one that suits what is sold.
- `docs/thailand/shots/roadside-carts.jpg` is the test page in the browser, `roadside-sketch.jpg` streets of Chiang Mai in the sketch
  (it draws no prints, no textures, no shadows; signs are blank there and only there).

## What has been seen, and what never
All of it in the real page through `live.sh`, on a software card at 800 x 450 with the lighter settings such a card gets, unless it says otherwise.
- Chiang Mai, old town: day, dusk, night. Carts, tables under bulbs, shop fronts, shut stands, pools of lamplight.
- Bangkok's rim: petrol station day and night, market, fruit stand, tree shrine.
- Bangkok's middle, next to `main`: Siam three times, Yaowarat twice, an ordinary street, two of them at night. Tables, benches, scooters and taxi
  ranks of the old city were better and stay (`stead.js`); my carts are better; plain streets have gained most.
- The hill road to Doi Suthep, a sala, a village shop by day, at dusk, at night and shut, rain at night with the food carts.
- At full quality, 1600 x 900: a street, a spirit house and a wrapped tree of Chiang Mai, a noodle cart in the rain. Whole frame 3.0 to 3.3 million
  triangles and 249 to 358 calls; of these 155,000 to 314,000 triangles are mine, shadows included (limit 350,000). A dense market on a clear night:
  335,000 mine, 4.7 million the whole frame, above the limit of 4. A street with the yards behind it: 317,000 and 324,000 mine. From 320,000 on
  `pile.js` draws the levels of detail nearer (`ease`); it settles within a step or two, walking on it touched 357,000 once.
- The shaders went through the compiler of Windows (`windows.sh`): 2.0 to 2.7 s for the big one (limit 3 s, so add nothing to it), 20 and 41 ms for smoke and lamplight.
- Only on the test page: bus shelter, coffee stand, station shop, hedges and clipped trees.
- Direction boards, names of lanes and villages, kilometre stones, traffic lights with their count-down, by day and at night, in Chiang Mai.
- Lanes between houses, a market from its side at dusk and at night, washing and temple cloths at two moments (they move, knots stay).
- Bangkok's bins, bags, crates, stools, planters, sandwich boards and poles from close by, beside those of `main`: none worse. Chatuchak looks as on
  `main` (one stall seen).
- An Isan village (103.4560,14.9280) and streets by Lampang at eye level, day and night; one street in Nan. Mine there: 165,000 to 285,000 triangles at
  full quality, whole frame 2.6 to 3.2 million.
- In the real game: Hat Sai Kaeo at 19:30, 89 to 97 calls, 0.9 M triangles; a lane on Lipe in rain by day; the walking street of Lipe from the gate to the first
  shops at 19:30 (nothing of mine stands in it). Never seen: the middle of that street, and the street in rain. The backs of its shops are bare planks (`andaman`).
- Trees of the forest may grow through a school's gate or before a hall: the rules do not know them.
- **Never seen**: a phone, a real graphics card, fences and signs on a high mountain since `js/mod/signs.js` asks for the height above the ground.
- Streets behind the beach in the test page, by day and at 20:00: Kata, Ao Nang, Hua Hin, Pattaya, Chaweng. Bangkok beside `main`: Ari, Thonglor,
  Yaowarat. In the game on foot, a few steps each: Ao Nang and Kata by day, Chaweng at 20:00, Ao Nang in the phone view (0.7 to 0.8 M triangles,
  75 to 89 calls). Not on a real phone.

## Known faults and doubts, worst first

- Forecourts: blocks well back from the road keep their grass.
- Two neighbouring shops have the same board about once in 48 (16 trades, three boards each). The choice is written in js/shade/low.js,
  js/th/houses/shops.js and js/mod/signs.js, which must agree: a matter for `houses`. More boards would help more than another rule.
- At 1080 lines a lit board can be read from about 30 m, not from 60.
1. `js/worker.js` knows the trees of the map, and `ground.js` keeps clear of them (`trunk`); trees that `js/land/woods.js` plants in villages are
   not known to the rules, so a stand may still meet one there.
2. **Heights**: `eye.y` is above the sea, `alt()` above the ground; Chiang Mai lies at 310 m. Until 26 December boards were blank there, lights hung
   in the sky, smoke and lamplight were missing. `roadpage.mjs` now checks boards and lights there. The way of a car (`net.at`) has absolute
   heights where land rises and heights above the ground on the plain.
3. Before detached houses `household()` in `life.js` sets things on the metre beside the lane, each house with its own habits. The plan of `ground.js`
   knows whole metres only: ask the middle of a narrow strip, not `free()`, or hardly anything finds room.
4. The table of models is a texture that grows by 128 rows of 32 KB (`grow()` in `pile.js`, copied by the card itself). One place needs 200 to 650 rows, all
   223 kinds 1439, the limit is `HIGH` = 2048; until 27 December it was fixed at 1152 and the last kinds of a long journey were missing.
5. `rules.js` takes 0.1 to 0.2 s a cell in the worker; things may pop in when driving fast. The nearest cell goes first; the nearest squares of a
   cell could too.
6. The materials in `shade.js` are four chains of `if`, not one: the parser of Windows runs out of memory at a long `else if`.
7. Junctions of hand-made districts keep their old lights; `signals.js` covers all others (24 near the eye).

`tools/test/page.mjs` starts the whole page at the street in Chiang Mai without an error of the roadside. It ends with FAULTS all the same: 15 shapes
stay behind when the scene moves to another frame. By their attributes they belong to cars, people and boats, not to this folder.

## Phones
`node tools/dev/roadside/phone.cjs URL 60` opens the page as a phone (`Q.slim`), walks for a minute at the usual start and tells what the roadside holds and
which of its functions took the main thread. On a computer without a graphics card; a real phone has not been seen. Before and after 27 December:

| | before | after |
|---|---|---|
| main thread in the first minute | 610 ms | 136 ms (two earlier runs of nearly the same code: 468 and 248) |
| of it `apart()` in js/traffic.js | 270 ms at once | 24 ms, with laying out its squares |
| models on the card | 37.7 MB | 8.4 MB |
| second printed sheet on the card, reckoned | 26 MB | 6.5 MB |
| canvas of the first sheet while loading, reckoned | 19.5 MB | 5 MB |

- The data of cells that wait to be furnished (38 MB before the walk, 16 after) are not freed by forgetting them here: js/mod/signs.js and js/th/houses/near.js hold
  the same object as long as the cell lives, and so does the engine (`cell.plan`), which empties it (`poly`, `g`) for all of them at once beyond `Q.plan`,
  1,500 m on phones. What signs and houses hold is therefore nothing extra; copies in signs.js or near.js would only add to it. A copy of what `collect.js` needs was tried and made it worse (24 MB instead of 16): dead end.
- `copyTextureToTexture()` of three.js asks the card for its state, and each answer waits for all that was sent before: `pile.js` writes by hand.

- Pictures: `again()` and `blob()` in js/data.js. One that cannot be unpacked (an iPhone short of memory) is asked for three times, a photograph of the
  ground again after 20 s, the grounds of the country after 30 s. Tried in the page with the first 2, 4 and 5 calls of `createImageBitmap` failing in
  every worker: all ground was there in the end. Only the bark of the trees stays plain if it fails three times.

## Decisions and dead ends
- **Yards of schools, hospitals and offices**: `yard()` in `ground.js` reckons them from the same streets as `court()` of `houses`, since `hooks.room` names a yard
  only when somebody stands near it, long after the stalls were set. `look()` calls them a house, so every rule keeps out. In Phrae 254 things stood in 48 of 90
  yards, now 5 (of 31,000). Not covered: public buildings drawn as outlines, whose fronts `collect.js` does not know.
- **The pickup** (`models/auto.js`) is the body of js/traffic/cars.js, its wheel openings cut out, with lamps, grille and doors laid on. 11,900 triangles within 13 m,
  5,700 to 40 m, 2,000 to 115 m, then 280. For this the kit of the traffic's models lies in js/traffic/kit.js, without three.js; mesh.js only adds the geometry.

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
- A cable thinner than a dot is blended, never dithered. The fog paints the sky over every dot without depth and adds what stands there, so before
  the sky a strand gives its colour less the sky's (`FS(1)` in `cables.js`). Anything else half-transparent before the sky needs the same.
- In Node, `js/engine.js` cannot start; `roadpage.mjs` puts a small stand-in in its place (see `STUBS`). Good for other parts too.

## Between the parts

- `plinth()` and `steps()` in js/th/houses/parts.js: foundations over 0.6 m as built walls, narrower stairs over 0.9 m. Written here, owned by `houses`.
- Guest houses (kind 2, style HOTEL): the 4.5 m at the right end of a front over 14 m, 3 m out, belong to the motorbikes of `houses`; `hire()` in
  `forecourt.js` takes them first. `collect.js` hands the style over in `fronts` (bits 4 and up). Schools, offices and private houses get no trade.
- Pumps, roofs and shops of petrol stations are mine; `houses` leaves the lot free and draws only roofs that tiles mark as such (use 10).
- `drive` has no fuel yet. When it has: listen to `play.on('stall', (what, stall, item) => ...)` with `what === 'fuel'`. `'taxi'` waits for them too.
- `people` stands somebody behind each open counter through `play.folk.stall(...)`; money goes through `eaten()` of `js/play/hud/todo.js`.
- `walk` finds seats by their height (`bench()` in `js/play/walk.js`): the stools at my tables are solids 0.45 m high
  for that. Not tried together.
- `mapdata` will send points beside the road (stops, crossings, lights, petrol stations, markets, kilometre stones; `sx sy sk sq`). `js/worker.js`
  hands them on as `D.points`; `along.js` uses stops, `rules.js` petrol stations and markets. Today's samples have none, then the rules guess.
- `hooks.room` (js/hooks.js) tells the country's trees where halls and school gates stand; `js/land/forest.js` has to listen, `trees` has been asked.
- `js/cut.js`: the road table of a cell is built in flat arrays, 0.65 ms instead of 1.2 in Node on average, about 4 for the first; same answers as
  before at 640,000 places. It is still made in one go: whoever asks for a height needs all of it.
- Lines changed in files of others: `js/traffic.js` (`apart()` looks up squares of 16 m), `js/traffic/mesh.js` (its kit moved to `kit.js`), `js/mod/cables.js` (kinds of wires, leaning poles; three parts, see there), `js/shade/road.js` (laterite, slabs, frayed edges,
  patches, no kerb without lamps), `js/hero/furniture.js` (`instead()`), `js/worker.js` (points), `js/shade/land-plants.js`
  (one line: nothing grows where the ground is paved, also at a frayed edge).

## The next steps
1. Rain: umbrellas dripping, plastic sheets over the goods. Wet surfaces and reflections are there already.
2. Country towns (Nan, Korat): the wide lawns between road and houses want forecourts, pickups, signs on posts, benches, goods. With `houses`.
3. The bare yards behind the lanes, together with `houses`.
4. A market worth a detour: a roof of tarpaulins, a crowd between the rows, steam against the light. `market()` in `rules.js` has the rows,
   bulbs across the aisle, tables and boxes.
5. More of Chatuchak and the rest of Bangkok next to `main`; the things of `stead.js` in the hand-made districts from close by.
6. Cost on a phone and at full quality on a real card.

Postcards, all at full quality in the real page near Chiang Mai: `docs/thailand/shots/roadside-1.jpg` the wrapped tree in low sun, `-2` a noodle cart
in the rain, `-3` the spirit house at arm's length. `live.sh serve roadside --full --w 1600 --h 900`, then `"&treeShrine 0,5.2,24,1.15,-7,60 @17.4"`.

## Things that stay (28 December)

- js/pack.js: many kinds of props in one draw call; js/hero/pool.js does the same for what never moves and sends less. Whoever adds a kind to a pack adds no call.
- A worker that is let go (js/turns.js on phones) or fails loses its questions: `onlost` tells the page, models and squares are asked for again. Before that, poles and stands could be missing for good.
  What is missing within 40 m of the eye is built first.
- The tables on Siam's pavements (`stools`, js/hero/streetmodels.js) stand in a row at the kerb; those who eat sit on the stools at their ends (`SEATS`, js/mod/people.js). Change both together.
- What flies (28 December): `loose.js` finds what a car meets, `tumble.js` lets it fall, `weights.js` says how heavy it is and into what it
  breaks. What is not in `weights.js` holds. `solid.gone(key, [[x, z], ..])` takes boxes and posts away for the drivers at once.
- Bangkok's hand-made furniture and the copies of the hand-made places come apart by `sets.js`: a new stall there needs one entry in `SETS` or
  `COPIES`. Whatever else belongs to it (a sign on its roof) listens in `theirs.with` (`stead.js`).
- `play.on('knock', {what, stuff, x, y, z, vx, vz, mass, speed})` at the hit, `clatter` when it comes down.
