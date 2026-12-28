# Handover: ayutthaya

Five places built by hand: four temples of the old capital and the three towers of Lopburi, complete in shape, material, light, life and text. All were looked at on the test page with the light of the game; two of them, so far, in the game itself (see "Seen and never seen").

## What stands and where
| folder in js/th | what | triangles far | with the eye in it |
| --- | --- | --- | --- |
| `chaiwatthanaram` | great prang, four smaller, eight towers, the gallery with 120 headless images, ordination hall, two chedis, river front; swifts, two long-tail boats, the mirror in the river, a landing on the other bank | 18.3k | 310k |
| `mahathat-ayutthaya` | the field of ruins, the foot of the fallen prang, leaning towers, gallery, great hall, the head in the roots | 22.6k | 302k |
| `si-sanphet` | three great chedis with porches one can climb to, chapels between, the great viharn, two rows of small chedis; Viharn Phra Mongkhon Bophit with its great image | 23.5k | 466k |
| `yai-chai-mongkhon` | the chedi of 62 m with stair and chamber, two chapels, 74 robed images, ubosot one can enter, the reclining Buddha, houses of the monks, two bridges; swifts | 16.0k | 281k |
| `sam-yot` | three towers and corridors one walks through, the brick hall, lawn, fence, fruit laid out on a plinth, a troop of macaques in nine nests, four of them round the fruit; swifts | 8.6k | 175k |

Numbers of `node tools/test/place.mjs NAME`. Budget 25k, 500k: Mahathat is on the line, whoever adds something there takes something away. Draw calls: `place.mjs` counts 8 to 24 a place; counted on the page from two or three spots each it was 14 to 38 (Chaiwatthanaram only by `place.mjs`: 24).

Shared tools, `js/th/ayutthaya/` (no `place.js`, so it is not a place), all through `index.js`:
- `worn.js` old masonry. `worn(g, plan, prof, o)` is the heart: a body with mouldings whose edges are eaten, courses missing, top broken off. Also `wornWall`, `wallLine` (walls along points, with gaps), `wornColumn`, `wornStair`, `old(g, plaster, grass, age, mat, colour)` for the ink. All but the last two are generators: `yield*` them.
- `towers.js` `bellTower`, `redentTower` (lists of sections for `tower()`), `prangTower`, `meru`, and `ruin()`: one tower out of a field, by kind, how much is left, how far it leans.
- `images.js` seated images as one skin over limbs. `image()` broken ones, `robed()` whole ones in yellow cloth, `before()` works the skins out in slices ahead of `P.copies`.
- `grounds.js` `hallRuin`, `chapelRuin`, `enclosure`, `heaps`, `tufts`, `floodlight`. `roots.js` the bodhi tree and the head; `stone()` is the ink for carved stone (never `sandstone`, it has joints, nor `stucco`, it has flowers).
- `skin.js` the looks: brick, plaster, laterite, stucco, stone, bark, boat foam, and up to 32 floodlight beams, `[x, y, z, turn, strength, metres, tilt]` in the table `LIGHTS` of each place.
- `life.js` `swifts(P, towers, n)` and `longtails(P, line, y, boats)`, functions of the shared clock.
- `wornStair(..., { ramp: true })`: steps too steep for the player are not solid; the place lays a slope under them with `P.bump({ floors })`.

Sources stand in the first lines of each `index.js`.

## How to look at it
From the root of the checkout, after `tools/dev/setup.sh ayutthaya`:
- `tools/dev/ayutthaya/sketch.sh sam-yot /tmp/a.png --w 1000 --h 560 --n 2 "eye(-14,2,27, -6,9,0, 60)" "look(0,5,3, 55,30,20, 45)"` seconds, no browser. `--level 0` from afar, `--solids 1` adds what one bumps into.
- `tools/dev/ayutthaya/count.sh PLACE...` triangles of every part. `node tools/test/place.mjs PLACE...` sets a place up without a browser and gives the last column above; all five passed.
- `tools/dev/ayutthaya/page.sh chaiwatthanaram chai "await eye(0,3,118,0,12,0,45)" "await hour(19.6); await eye(20,2,70,0,12,0,60)"` with the light of the game. Four views to a job at most.
- `node tools/dev/ayutthaya/stage.mjs PLACE OUT.png [--new] [--land] "await hour(18); await eye(...)"` keeps one page open between calls (`--new` loads it again, `--land` puts it on the real land with map and trees).
- `tools/dev/ayutthaya/reach.sh PLACE "x,z" 120 "[['name',x,y,z]]"` floods the place from a point as the player walks and says how near one gets to each target. The start must be free ground; steps under a floor count as the floor below.
- In the game: `play.js` with `--en E,N,yaw` (E, N from `site(place).toCountry(x, z)`); it may move the start to the nearest street, `js=walk.put(x, 80000 - N, yaw, y)` puts the player exactly.
- `tools/dev/ayutthaya/plan.sh maha` ground plan from the open map in the frame of the place, then `outlines.py` for the numbers. It reads the origin out of `place.js`.
- `tools/links.sh` after every merge; tests `pads` and `place` pass. `solid` passed before the last merge and ran out of time after it, on a crowded machine: run it again.

Good spots (x, y, z of the eye, then of what it looks at):
- chaiwatthanaram: from the river `eye(0,3,118,0,12,0,45)`, along the images `eye(23,2.7,20,27,1.9,12,55)`
- mahathat-ayutthaya: the head lies at x -39, z 77.8; the great prang at 0, 0
- si-sanphet: the three from the side `eye(52,6,50,0,15,-4,60)`, columns `eye(-3,2.4,143,1,5,90,60)`, inside Bophit `eye(-109.5,3,-66,-109.5,8,-90,75)`
- yai-chai-mongkhon: `eye(24,16,62,0,28,0,75)`, rows `eye(-19.5,1.7,30,-27,2,8,65)`, reclining `eye(49.5,2.4,99,49.5,2,86,65)`, ubosot `eye(0,3,78,0,3.6,50,70)`
- sam-yot: through all three towers `eye(-9.5,2.9,0.3,0,2.7,0.3,75)`

`docs/thailand/shots/ayutthaya-1.jpg` (river, last sun, boat), `-2.jpg` (Yai Chai Mongkhon, rain at night), `-3.jpg` (the stone face), `-glow.jpg` (Chaiwatthanaram from the land side), `-macaque.jpg` (two mothers with young by the walk), `-mahathat.jpg` (its night), `-three.jpg` (the three chedis at 18:48, from the lawn at 54, 46), `-sanphet.jpg` and `-samyot.jpg` (theirs), `-brick.jpg` (Yai Chai Mongkhon's high wall at night), `-night.jpg` (from across the river), `-walk.jpg` (the walk to the temple): all out of the game. In `-1`, `-night` and `-walk` the blur of the lens was switched off; in `-1` and `-night` the shared clock was set to the second in which the boat passes. `ayutthaya-sketch-*.jpg` are the old sketches.

## Seen and never seen
**In the game, with the player** (`play.js`, one or two standpoints each, software renderer, late December 2026): Chaiwatthanaram from the landing across the river in the last sun and the walk over the gallery into the inner court; Yai Chai Mongkhon from the court, up the great stair, in the chamber, and the court in rain at night; Mahathat from the front, at the rope and at the head; Bophit from the forecourt to the great image; Sam Yot's lawn, cell, corridor and a macaque on the terrace.
**On the test page:** all five by day from several sides; night at all five; storm at Sam Yot only; swifts and boats at Chaiwatthanaram.
**By `reach.sh`, over the real solids and land:** gallery and inner court of Chaiwatthanaram, chamber and ubosot of Yai Chai Mongkhon, all three cells and corridors of Sam Yot, porches of two of the three chedis and Bophit, prang terrace, great hall and rope at Mahathat.
**Never seen:** the swifts at Yai Chai Mongkhon and Sam Yot, any place from a vehicle or from the air in the game, any frame time on a real graphics card, phones.

## Known faults, worst first
1. `tools/dev/worst.mjs PLACE` finds the spot of a place where most triangles are drawn; `place.mjs` looks from one spot only. Yai Chai Mongkhon was 426k there and 793k before its ordination hall. Now: Mahathat 383k, Si Sanphet 414k, Yai Chai Mongkhon 489k, Chaiwatthanaram 366k, Sam Yot 145k (without trees, people and animals).
2. The great stair of Mahathat's prang is too steep for the player (steps of 0.3 m in 0.29 m) and has no slope under it: one stops at its foot. The real one is closed too.
3. A player set down by `put()` before the solids have arrived stands under the floor and squats there. Nobody who walks or drives up meets that, but a teleport into the middle of a place could.
4. The middle towers of Chaiwatthanaram look like ways through and are not: their floor lies 1.4 m up. One crosses beside them, over the gallery.
5. Doorways of the great prangs are flat dark plates.
6. Night colours were softened after the last look in the game at Chaiwatthanaram, Mahathat, Si Sanphet and Sam Yot; only Yai Chai Mongkhon was looked at again.
7. Heights without a source, worked out from proportions: chedis of Si Sanphet 38 m, towers of Sam Yot 21 and 18 m, Bophit's roof, most small towers, the reclining image 11.6 m. Known: Chaiwatthanaram 35 m; Yai Chai Mongkhon 62.1 m, base 15 m, corner chedis 12 m (one travel page that names the Fine Arts Department).
8. The landing across the river from Chaiwatthanaram is an invention: the bank there is a public one, a landing at that spot is not on the map.
9. Trees at Yai Chai Mongkhon and Sam Yot are placed by judgement, and its walls of old brick were not checked against a picture.

## Decisions and dead ends
- Broken tops: running the cap to one point gave scallop shells, averaging neighbours closed the doors. Now the rim keeps its own height for the thickness of the wall, then drops to a smoothed low. Walls use `even`, columns `small`.
- Images made of balls and tubes looked like toys. One skin over limbs, eaten by noise, looks like brick and stucco; it is dear, so it is kept by its options (`before()` fills the store). All levels of a set of copies are cast in one job, so prepare them first.
- Cloth is cut along a smooth line through the faces; leaving whole faces out gave steps like stairs.
- From afar low walls are plain blocks and plans lose their notches: that is what keeps level 0 in the budget.
- Doors of the great prangs are dark plates; only the chamber of Yai Chai Mongkhon and the whole of Sam Yot are hollow. For Sam Yot the towers of `prangTower` (`base: [], porches: false`) stand on four corner piers.
- No royal names or likenesses anywhere, only years. The shrine at Yai Chai Mongkhon that shows such a figure is left out on purpose. Keep it so.
- No climbing on images: they are solid and nothing leads up to them.

## Waiting for each other
- `animals`: the 34 macaques of Sam Yot live in nests: points of `kind: 'perch'` with a `nest` (a name) and the exact height `y`, measured on the model. The places of one nest must be such that one can go between them on foot (a ridge, a wall top, a lawn). Every animal has a place of its own; every fifth is young, somewhat over half as big, beside the one before it. Two nests more are made on the street's wires once its poles are there (`js/th/animals/index.js`). Perches without `nest` work as before, with `y` 0 on a floor.
- `hud`, `missions`: whoever lists points as finds must leave out `kind: 'perch'`.
- `kit`: nothing missing. The branch `kit` had `show(name)` for the viewer (another place in the same page) before main did; with it one job can look at several places.
- From `landdata`, `ground`: heights and water for Ayutthaya and Lopburi.
- `js/th/list.js` is never committed from here.

## What would help next
1. The nights of Mahathat, Si Sanphet and Sam Yot were looked at on the test page only (they hold); look at them in the game.
2. A slope under the stair of Mahathat's prang, or a rope before it.
3. Creepers and dead leaves where walls meet the ground, incense smoke in Bophit, pigeons on the prangs.
4. Frame time on a real card: Chaiwatthanaram from the landing, with the mirror, is the dearest view.

## Walks and beams
`skin(LIGHTS, ways)` takes the walks of brick, `[[[x, z], ...], width]`: earth and straw spread from them into the lawn and the outer stones sink in; at most 48 pieces a place. `verge(ways, not)` gives short grass along them. No floodlight may stand on a walk.
What moves (`P.moves`) is drawn round its own zero, so to the shader it stands in the middle of the temple. `g.lit(0)` keeps the beams of `skin.js` off it; the lamps of the kit (`tPool` in `js/th/kit/shade.js`) still shine on it as if it stood there.

## Fifth round

- **The ferry of Chaiwatthanaram** (`ferry()` in `js/th/ayutthaya/life.js`, called in `js/th/chaiwatthanaram/index.js`): two long-tail boats on one closed course `COURSE`, half a round apart, 90 s under way and 35 s at a landing; ridden through `P.rides` (`js/th/transit/hoist.js`). The two boats that only pass by come every 250 s, the length of a whole round, so that nobody ever meets: change one number and check the distances again.
- The river runs between z = 136 and 217 there since the land was made anew; the quay at z = 122 stands on grass. `stage()` builds the two landing stages over the slope.
- `tools/dev/ayutthaya/ferry.mjs`, for play.js: `until(s)` waits for a second of the boats' round (their clock is the real one, a script cannot hurry it), `plan()` prints the river from above, `spots()` heights of the ground, `put()` sets one down.
- Every place states its `level`.
- `tools/test/skins.mjs`: names that a skin declares and the engine too. The engine once took `uWide`, and five places were gone.
- (The faceless guests of this round are gone, see the sixth.)
- Reeds and grass grow on the bank on both sides of the landing stages (`grass: true` strips in `clear`, `place.js`); the ways to the stages and the view across stay open. A row of pictures of one ride at 17:45: `shots/ayutthaya-ride.jpg`.

## Sixth round

- **People in moving boats** (`js/th/ayutthaya/aboard.js`): `board(P, boats)` puts guests of the minds of `js/th/folk` into anything that has a `pose(time) -> { p, turn }`, the way `js/th/transit/riders.js` does it for trains: people of the crowd from afar, whole bodies with faces near by. `longtails()` gives such boats back, `ferry()` gives `{ ride, boats }`; `crew(P, boats)` in `life.js` starts it, in the page only.
- **Ayutthaya Island Boat**: a timetabled route like the ferries of Bangkok, id `ayutthaya`, 5.8 km: Wat Chaiwatthanaram, Wat Phutthaisawan, Wat Phanan Choeng, Chao Phrom market; 23 minutes one way, a boat every 12.5. No ferry line of the open map runs there: `pipeline/country/transit_tour.mjs` takes the middle of the river from `th/land` and writes the route into `water.json`. Run it again after `transit_water.py`. `tools/dev/ayutthaya/tour.mjs` says how near it comes to land and other boats: middles 14 m apart between two of its own, 11 m to a long-tail, 48 m or more to the ferry (`map` as an argument prints the river across); `afloat.mjs` puts one on board in the page.
- It goes round the southern half only. The old arm in the north is under 20 m wide in places, too narrow for this boat to pass another.
- **Wat Ratchaburana** (`js/th/ratchaburana/`), a new place after the outlines of the open map, turned to its own axis (263.2 degrees). `street.js`: the walking street on the pavement towards Wat Mahathat, where the open map has it, open 16:48 to 22:24. By day only frames and bare tables. `shots/ayutthaya-evening.jpg`: 18:45 in the game.
- The grass on the bank before the towers of Chaiwatthanaram is short between x = -46 and 46 (`clear` in `place.js`), so that one sees them down to the quay from a boat. The relief was not touched: no picture from the air was looked at.
- `hallRuin` knows `rear` and `gate`. `tools/dev/ayutthaya/stand.mjs` puts one at a spot of any place, looking at another.
- Weak: Wat Phutthaisawan and Wat Phanan Choeng do not exist as places, ordinary houses stand at their piers; blades of the road's verge come through the pavement of the walking street; traffic drives on while the street is open; nobody has climbed the stair of the prang at Ratchaburana yet, nor ridden the island boat from pier to pier in one go; nobody stands at its wheel; on board the own body was seen without a head, some metres before the camera, after the clock had jumped 40 s between two frames (not looked at in steady play).
- Boarding was seen in the game at Wat Phutthaisawan: `meet(name)` of `afloat.mjs`, with the job started at that pier (`--en`). No frame is drawn while a step of play.js waits, so a pier one is only just set down at is not built and one falls into the river. `deck()` prints the heights across a pontoon.
- `alone: true` in `TRADES` (`js/th/transit/water.js`): boats of that kind lie at the middle of a pier.
- Its first pier lies 235 m down the river from the axis of the temple, outside the loop of the ferry. For some hours it lay at x = -175, in that loop, and boats went through each other: `tour.mjs` had turned the place the wrong way round. It asks `site()` now. After any change to `COURSE`, the line of the long-tails, their beat or this pier, run it.
- The long-tails have an awning of their own (`rig` in `life.js`, only the hull is the one of the kit): its posts stand between the benches, so that none is before the eye of who looks at the bank. Seen from the front bench at 17:18.

## Seventh round

- **From Chaiwatthanaram to the pier on foot** (`js/th/chaiwatthanaram/bank.js`): a paved walk with lamps, a small bridge and signs, from the quay of the temple to the pier of the island boat.
- The island boat makes 4.7 m/s and waits 84 s at its two end piers (`top` in `js/th/transit/water.js`, `pipeline/country/transit_tour.mjs`). One ride from Chaiwatthanaram to Wat Phutthaisawan was made in the game at 17:36.
- **Wat Phutthaisawan** (`js/th/phutthaisawan/`) and **Wat Phanan Choeng** (`js/th/phanan-choeng/`), both after the outlines of the open map, each at a pier of the boat. That the great image of Phanan Choeng looks east is read from the plan; no source says so. Its cloth is a part of `P.moves`.
- The gangway of a pontoon does not end where the pier's point in `water.json` is: at Phutthaisawan at (64.4, 13.6), at Phanan Choeng at x = -11. After any change to a pier print the ground with `line()` of `stand.mjs`, then walk it with `go()` of `tools/dev/sukhothai/follow.mjs`. A gap of 70 cm before the lowest step looked whole in the picture and stopped everybody.
- `tools/dev/ayutthaya/heights.mjs`: zero and level of the river for points. `eyes.mjs`: how far the camera is from the eyes of the own body; `steady()` for pictures aboard.
- The body without a head aboard (sixth round) is made by the tool: the head is left out because the camera stands in it, and `play.js` moves the boat on between its slow frames without the camera.
- Real, and open: standing aboard one sees a large brown slab at the lower edge of the picture, seemingly the own neck right under the camera (`body()` in `js/th/transit/ride.js` leaves out only the head).
- Weak: nobody at the wheel of the island boat; the outer walls of the cloister at Phutthaisawan are plain red; its prang, cloister, lying image and ordination hall were seen close by on the test page more than in the game; nobody has climbed the stair of its prang. (Wheel and walls: eighth round.)
- Courses of brick in walls broken off at the top stay level now and are cut (`course()` in `js/th/ayutthaya/worn.js`); before they bent down with the edge like cloth, seen at Sam Yot. No height changed, the perches of the macaques stay. All places here have an `arrive`.

## Eighth round

- **The market pier could not be left**: the street ends 5.5 m above the sea, the gangway came up at 3.9. `HANDS.ayutthaya.land` in `js/th/transit/water.js` says how high the street before a pier is, where the land under it is lower; the gangway there is 12 m long (`STOPS` in `pipeline/country/transit_tour.mjs`). All three legs of the boat have been ridden in the game now: Phutthaisawan to Phanan Choeng, and on to the market in 396 s; from the gangway into the street on foot.
- **Somebody steers**: a stool and a seat with `crew: true` in `cross()` of `js/th/transit/boats.js`. Such a seat is always taken, whoever sits there steers and looks ahead (`riders.js`), and it is not offered to the player (`ride.js`). This holds for every boat of that model.
- **A day at Phanan Choeng** (`js/th/phanan-choeng/day.js`): `drape()`, the robe, drawn up over the chest of the image by two cords from the roof every ten minutes, a function of the clock (`up(t)`); nobody climbs. `CHEST` was measured at the model: after a change to `buddha()` measure again. `bread()`: the stall and what is thrown (`crumb(i, t)`); `people()`: who stands where, through `folk.put`, 7 to 18:30.
- **Wat Phutthaisawan**: the back of its cloister has a plinth, pilasters and barred windows (`outside()`); the two chapels beside the prang are lit at night as it is; one bumps into the gilded images now, before one walked through them.
- `tools/dev/ayutthaya/spot.mjs`: heights round a point of the country as a table, and the player set down there. `toward(name)` in `afloat.mjs`: on to the boat that goes to a stop.
- Weak: the pier of the market has nothing of a market, the first stalls are streets away; the bread in the air is small and was seen in one picture only; the robe going up was seen on the test page, in the game only when it was up; the chapels at night and the windows of the cloister were seen in the game at 20 h, not by day; the step from the boat on to the market pontoon was not walked, the walk began at the gangway.

## Ninth round

- **A market where the street meets the water** (`js/th/chao-phrom/`): two decks on piles beside the head of the gangway, noodles, seven stalls, tables by the rail; the street between stays free. The house in the north stands as far out as x 2: `plan(id, x0, x1, z0, z1)` in `tools/dev/ayutthaya/spot.mjs` shows as a table what stands over a place in the whole game, which the test page does not know. Decks, stalls and names are made up, the end of the street is real. Goods come and go with the hour (5.6 to 20), only while nobody is within 34 m.
- **Alms at daybreak** (`js/th/ayutthaya/alms.js`, `alms(P, rows)`, 5.6 to 7.1): the scene `alms` of the folk, with rice, small bags, flowers and the shoes behind the mat. At the market and in the court of Phanan Choeng, where seven monks also go in file to the gate of the river. The walkers and the crowd of the court are away then: they shared the way of the monks.
- **Altars are parts of their own** at Phanan Choeng, Phutthaisawan and Yai Chai Mongkhon. The finer altars and robes of the kit had brought them to 644k, 521k and 538k triangles; now 458k, 466k, 480k. Whoever puts `altar: true` into a hall pays for each candle as far as `close` of the hall reaches.
- The wall of the cloister and the two chapels of Phutthaisawan were seen by day in the game: good as they are.
- Weak: passers-by of the town (not of the place) may still walk close by the monks at the market, seen once; the shoes behind the mat are hidden by those who kneel, nobody has looked at them from close by; the stalls stand empty of goods if one waits beside them past closing; the smoke over the pots was not seen for certain; no frame time on a real card.

## Tenth round

- **The ground before the gates** (`js/th/ayutthaya/fore.js`): `ragged()` breaks the straight edge of a paving, `apron()` lays gravel, grass and a kerb with gaps along it, `sellers()` (flowers, incense, cold drinks), `parked()` motorbikes, `waiting()` tuk-tuks with a driver, `asleep()` dogs, `shoes()` before a stair. At Phanan Choeng before the gate in the west, where the path runs on to the street now, and a kerb with grass towards the river; at Phutthaisawan before the gate on the way from the pier. Any temple in use can take them: rows are metres of the place.
- Patches of grass are ovals with 18 corners: finer ones leave slivers that carry no feet (`tools/test/floors.mjs`).
- **Gold under a roof** (found by the kit): in `skin.js` the floodlights hardly reach what is metal or deep under a roof. The gilded images of Phutthaisawan have shape at night again; their lamps are 0.9 instead of 0.5. Looked at after it: Phutthaisawan, Mahathat, one chapel of Yai Chai Mongkhon; in the eleventh round Si Sanphet, Ratchaburana, Chaiwatthanaram and Sam Yot, from where one arrives, at 19.7 h.
- Weak: the tuk-tuk is the one of Patong, not the round-nosed one of Ayutthaya; the gate of Phutthaisawan in the south has nothing before it.

## Eleventh round

- **Stalls shut one after the other, in view** (`js/th/ayutthaya/closing.js`, `closing(P, name, rows, { goods, hung })`): what hangs comes down, a cloth is drawn over the table in some twenty seconds, whoever sold there takes a bag and walks home; in the morning the cloth comes off. All a function of the hour. At Chao Phrom from 19.2 to 19.8, the noodles stay until 20; at the gates of Phanan Choeng and Phutthaisawan too.
- **The street of the market** is laid once more as dark tar: the map's own road takes the light of the town's lamps like sand (`lamplight` in `js/shade/ground.js`, everywhere after dark; not touched). From x = -3 on it lies on a height of its own, the land falls away below the road. The arrival stands clear of the concrete post.
- Steam over the noodles is stronger and lit by the bulbs; the sandals behind the alms mat lay inside the slab, they lie on it now.
- `hour=` is no step of `tools/play.js`, it only says so in the log. `tools/dev/ayutthaya/smoke.mjs`: `hour(h)` sets the clock, `arrive(id)` stands where a visitor arrives, `heights(id, points)`; `afloat.mjs`: `bow(name, seconds)` stands on the boat down the river.
- **The ride at dawn**: market to Phanan Choeng, on the open bow, in mist (`weather.set('mist', 0)`) at 6.6 h. Nothing had to be built. The mist of `ayutthaya-boat-mist.jpg` was set by hand to 1. The live weather never brings that much here: at 6.6 h from November to February over ten years `climate()` gives at most 0.59, over 0.35 on half of the mornings, over 0.45 on one in five; hardly any from March to September. Low mist on the water (`lowMist()`) comes on top on clear mornings from December to February. `ayutthaya-boat-dawn.jpg` is the live weather with 0.32.
- Weak: the tar has no cracks or puddles; it begins at x = -62 with a straight edge; nothing before the south gate of Phutthaisawan.

## Twelfth round

- **Flagstones** (`js/th/ayutthaya/ways.js`, `flags()`): the ways of Phanan Choeng stone by stone, in courses, darker where one walks, corners broken off at the edge, over a bed of gravel. Every stone is in `g.tread`, so it carries.
- **The tuk-tuk of Ayutthaya** (`js/th/ayutthaya/frog.js`, `frog(g, colour, trim)`): three wheels, the round nose with two eyes, helmet roof, two benches. `skin(a, y, o)` gives a point of the nose for whatever is put on it. Only parked so far, nobody can ride it.
- **Evening at the gate**: parasols fold and are tied, a cloth goes over the table, who sat gets up and walks off (`sunk` in `closing()`). The tables themselves stay where they are: they are solid.
- Grass in the gravel is blades on earth hardly greener than the gravel. Flat patches of `lawn` with small ones round them were tried: they look like stickers.
- The face of the great image does not show from the arrival, the door hides it, as doors of that hall do; left so.

## Thirteenth round

- **The flagstones carried nobody** in the twelfth round: their faces were wound downwards. They look the same from above, and floors.mjs does not see it; `heights()` of smoke.mjs does (first number: feet, second: bare land). Turned. `P.path()` of the kit has the same fault, see NEWS.
- `flags(..., { curve: true })` lets the courses fan round a bend; corners split into spikes otherwise.
- **Phutthaisawan**: a way of flagstones winds from the pier to the gate, another leads through the gate in the west, with three stalls, motorbikes and a tuk-tuk. `whole: true` in place.js, because the bank slopes and the stones were laid on the coarse land of the first moment: half of them lay under the grass. After a change of `clear` or `whole` run `node tools/places.mjs`, or the game does not know of it.
- **The street of Chao Phrom** (`street()`): patched, cracked, and it runs out ragged where the lane meets the wide road, 38 m up. From 4:48 to 9:00 damp hollows with a little shining water (`glaze`; the `water` of the kit has waves and looked like a dark hole).
- The covers come off one by one between 5:12 and 6:12 h; at 5:12 h they lie on the goods, nothing hangs in the air.
- Weak: the gate in the east of Phutthaisawan has only a short way before it. The tuk-tuk is not a ride. No frame time on a real card.

## Fourteenth round

- **The way home** of the sellers: `sellers(P, rows, { to: [[x, z], ...] })`. Without it they walk `away` metres straight out, which at the river gate of Phutthaisawan led down the bank. With three tables all shut in the same minute; now one after the other.
- To watch it in the game step the hour by hand (`smoke.mjs hour()`), the clock stands still after it: 19.37 sits, 19.3835 the cloth, 19.388 stands, 19.394 walks; the walk itself runs in real seconds.
- **Tar** is `concrete` in a dark colour: `granite` shines at a flat angle like after rain. A damp hollow is five rings that grow darker with an edge that follows the grain, only the innermost shines (`granite`). It mirrors the sky, not the houses: a real mirror for each would draw the street again.
- **The gate in the east** of Phutthaisawan: the way leads on between the two long houses, two frangipani, a bench, motorbikes, someone sweeping from 6:12 to 9:30.

## Fifteenth round

- **The five first places by day** after the merge of th/next (kit's `path()` carries now). One fault: at the head in the roots a torn brown skirt hung round the trunk. The engine's trees have roots of their own since ca46af56, and everything under their foot is drawn four times as deep; a tree planted with `y` high above the land shows them in the air. The crown now stands on the land inside our trunk (`y: -0.4`, 15.2 m). Never plant a crown in the air again.
- **Bark** has its colour from `skin.js`, not from the ink: pale below, from about 3 m up it turns to the dark of the engine's boughs.
- To see the head whole, stand at -40.2, 79.4 and look to -44.1, 79.8; after a jump its face takes up to half a minute on a slow machine.

## Sixteenth round

- **Where one arrives**: Chaiwatthanaram on its axis in the hall before the towers (0, 84), Mahathat before the head in the roots, Sam Yot before the fruit with the three towers behind.
- **Sam Yot**: 34 macaques in nine nests all over the place were two small dark animals from any one spot. Now fruit lies on a plinth with a red cloth (`FEAST` in its index.js, from 7:00 to 17:30), and four of the nests are round it and on it. The nests on the fence, both lawns and the east wall of the hall are gone for that. The number of animals per nest is 34 / nests: a nest needs at least four places.
- After a long jump the game shows the place from above until its ground has come (js/play/index.js, `waiting`): in pictures wait about a minute, that is no fault.
- The sellers of the west gate and of Phanan Choeng were watched packing and setting off as well.

## Seventeenth round

- **Why the head in the roots was an egg at first**: the kit orders all models of level 1 within reach by distance and only then those of level 2 (`update()` in kit/place.js), and the face was in level 2 alone. After a jump from Lopburi it came as model 105 of 107. Now `headInRoots()` draws its finest shape at level 1 already (`close: 0`, 8k triangles more within 70 m): model 48 of 106. The order goes by the distance to the eye, which still hangs high above during a jump.
- `whole: true` in Mahathat's place.js: a jump ends only when what stands within 8 m is there at level 1 (or after the patience of js/play/index.js).
- `tools/dev/ayutthaya/first.mjs` counts it: `watch(id)` before a jump from far away, `seen(name)` after it.

## Eighteenth round

- **Sam Yot, the troop at the fruit**: one arrives 4.6 m before it, the towers fill the upper half. `FRUIT`, `ROUND` and `late` in its index.js are the nests: six at the cloth, others on the bench, the cheeks of the steps, the terrace, the porch, the ridge, the wall and the kiosk's roof. From 15:30 to 17:48 ridge and wall are given up for three more at the fruit. Counted at 16:36 with `--full`: 34 in the troop, 20 within 5 m of the fruit, 29 within 25 m.
- The nests have hours (`from`, `to`) since js/th/animals/seats.js: the troop walks, leaps and climbs from one to the next while one watches. Every hour needs seats for all 34, and a new nest a wall within half a metre to climb or a leap of at most 2.6 m.
- **play.js shows a phone's share of the animals** (six in ten) unless it is given `--full`. `tools/dev/ayutthaya/troop.mjs` counts and lists them.
- **Tracks without bricks**: a line in the list of `skin(LIGHTS, [[line, width], ...])` without a `P.path()` is trodden earth in the lawn (`TRACKS` in Sam Yot).
- **At night** (18:00 to 6:00) the cloth is empty and the troop sits on ridges, porches, platform and wall (`NIGHT`; they go there from 18:00 on).
- **Floodlights** (`skin.js`): what they add has a soft shoulder now, so pale plaster close to a lamp keeps its folds. An ink `glow` below 0.035 is only grazed by the beams: `robed(g, h, { glow: 0.016 })` takes half for the two great images of Yai Chai Mongkhon, which stand before a lit wall. Phutthaisawan and Phanan Choeng were looked at with it at 20:00.
- Walked: the brick way beside the hall of Phutthaisawan, feet 7 cm above the land at five spots on three ways. Seen from the arrivals: Chaiwatthanaram, Mahathat, Si Sanphet, Yai Chai Mongkhon at dusk; these and Sam Yot in rain at 15:00 and at night at 20:30.
- **Chaiwatthanaram by night**: `P.flood` nearly white, so plaster stays plaster; the lamps carry 5.5 to 10 m only, one of the two at each corner tower is weak, the great prang is brightest from the south-west. The lamps along the middle way are down by half.
- **All 34 macaques of Sam Yot** were found with a radius of 160 m: 30 at the place, 4 on the wires of the street.
- `flags(..., { wear })`: 1 for the ways of ruins, 0 at Phanan Choeng, whose court is in use and swept.
- **Pictures after a jump**: the smith is asked for five models at a time, and only when a frame is drawn. A script that waits in one piece (`js=await ... 12000`) stops it, and everything stays plain: wait in many short pieces with `0.1` between them. `first.mjs` `drawn(id, words)` says which model is drawn.

## Nineteenth round: the boat round the island

- **The line** `ayutthaya-round` (12.7 km, 30 minutes one way, two long-tails, back the same way) is written by `pipeline/country/transit_tour.mjs` beside the old `ayutthaya`. Its stops: Phanan Choeng, Phutthaisawan, Chaiwatthanaram, Hua Ro, Phet Fort. Between Chaiwatthanaram and Hua Ro it goes through the old arm in the north, 18 m wide. A route in water.json may now have manners of its own (`trade`, read in js/th/transit/water.js). Its round of 4000 s keeps the two boats from meeting in the narrow part.
- **The banks**: six places `river-south`, `-bend`, `-west`, `-north`, `-hua-ro`, `-east` share `js/th/ayutthaya/banks.js`. Six, because a place only has its fine land within about 1 km of its middle. Where each thing stands is an arrangement, worked out by `pipeline/country/river_banks.mjs` (needs `plan.py` pictures of the six middles, see its head): it keeps off streets, bridges, temples, piers, the ways of the boats and everything built by hand. Do not edit `banks-data.js`.
- Four houses on stilts, six rafts of `sakae-krang`, rice barges, kitchens afloat with guests from 16:30 to 22:30, landings, lift nets. Rows are over the water at that spot, for the river falls by 1 to 2 m within a stretch.
- **To steer oneself**: a long-tail lies beside each landing of the line (`own` in the data; that of Phanan Choeng in its own index.js).
- `tools/dev/ayutthaya/voyage.mjs`: `sit(line, seconds)` puts one aboard at any point of the round, `before(stretch, kind, n)` in a boat before a thing, `pier`, `beside`, `say`.
- **Phones**: `images.js` keeps its skins packed in the worker, `roots.js` is plainer with `g.thrift`. The highest moment of the page is while the game itself loads, before any place stands (`tools/dev/ayutthaya/phone.cjs URL -`).

## Twentieth round: the whole way there and back, and phones

- **Ridden once without a break** by the timetable, 18:12, on foot from the pier of Phanan Choeng and back to it (two minutes between pictures), and looked at by day and in rain at single points. Tools: `afloat.mjs` (`use('ayutthaya-round')`, `soon(stop, s)` puts the timetable forward so that a boat comes in soon, `meet`, `sail`).
- The round takes 3750 s with phase 550: shorter rests at the ends, and by sums over 22500 s no boat of the tour comes nearer than 6.5 m between middles (4.5 before).
- `river_banks.mjs` clears buildings the map has set into the river within 90 m of a boat's way (39 of them; `SAY=1` lists them).
- **Which places stand** is decided in js/th/stay.js (pure, tools/test/stay.mjs): `beside: true` in place.js marks surroundings. They come after all others, at most 2 on phones (the second one costs the page about 20 MB there, docs/thailand/fast/ayutthaya.md) and 4 elsewhere, and never take a stand. Whoever is within 300 m of the middle of a place, or 150 m of its arrival, has that place first.
- The motor of the long-tail is a real one now (`motor()` in js/th/transit/boats.js).
- `upright.cjs`: the first picture of a place on a phone, through the menu, or with BACK=1 as a page that opens again after it was closed.
- Weak: at Mahathat a dark stem of the world's tree shows between the pale limbs. In rain the grass banks shine nearly white.
- Pictures from a boat under way that show one's own back are a fault of tools/play.js: it draws again without moving the camera along, and the boat goes on by the clock of the world. `bow.cjs` looks in the page's own loop: there the eye stays 13 to 18 cm from the body.
- `wait.cjs URL id`: what somebody on a phone waits for after the menu, with seconds. At Mahathat and Chaiwatthanaram on a quiet machine 18 to 20 s until all is done, but 25 to 33 s when the rough shape is begun because the land was still coarse when that was decided (js/th/index.js, `bring`; told to those who work on the streaming).
