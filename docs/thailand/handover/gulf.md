# Gulf: Maeklong, Damnoen Saduak, Pattaya, Sanctuary of Truth, Hua Hin, Samui

Fourteen places by hand; two of them for the evening: `hua-hin-night` and `amphawa` (Samui is two: `samui`, the golden Buddha of Ko Fan, and `plai-laem`, the temple in the lake). All have been seen on the real land with real materials, light and people in the viewer; all seven also in the whole game with `play.js`, on foot: the market along the rails, platform and hall of Maeklong; quay, canal (swimming, and out again) and road of the floating market; the arch and the branch road of Pattaya by night; court, stair, hall and deck of the Sanctuary; through the station of Hua Hin; bank, bridge and lake of Plai Laem; court, stair and image of Samui.

## What stands
| place | triangles far / with the eye in it | seen |
| --- | --- | --- |
| `maeklong` | 16k / 204k (484k in the viewer with the train) | morning and late afternoon, without a train, train coming, train a few metres away |
| `floating-market` | 16k / 116k | half past seven and eight, from boats and from the bridge |
| `pattaya` | 18k / 266k in Walking Street (the test stands on the far shore and says 2k) | rain at night, arch, branch road and letters after dark, bay, beach |
| `sanctuary` | 20k / 498k | morning from the hill, lagoon, from the sea, inside; night from court, deck and inside |
| `hua-hin` | 6k / 186k | station, platforms, beach at sunrise; station at night |
| `hua-hin-night` | 1k / 173k in the evening (`worst.mjs` knows no hour and measures the closed market: 65k) | 20 h and 11 h, on foot in the game |
| `amphawa` | 7k / 163k | 19:30 in the viewer and in the game, 10 h in the viewer |
| `samui` | 6k / 459k | sunrise, dusk, night, from the sea |
| `plai-laem` | 8k / 150k | morning, dusk, night |
| `ang-thong` | 2k / 3k (without wood, land and boats) | morning, on foot in the game: viewpoint, two spots on the trail, beach, beside the pier |
| `hin-ta` | 3k / 36k | morning, on foot in the game: arrival, among the rocks, lane of the shops, view deck |
| `nang-yuan` | 4k / 9k (without wood, land and boats) | morning, late light and night from the viewpoint, on foot in the game: beach, bar, stair, footbridge, pier with the boat of the timetable |
| `mahathat-nakhon` | 21k / 215k, dearest spot 489k (great hall; `tools/dev/worst.mjs`): no more there | morning, late light and night on foot in the game: arrival, gate, court, gallery, stair hall, great hall, from the air at dusk |
| `songkhla-old-town` | 9k / 145k, dearest spot 176k (`worst.mjs`) | morning, late light, dusk and night on foot in the game: arrival, road, mill, lane, quay, pier, swimming in the lake |
| `phraya-nakhon` | 5k / 254k, on phones 127k and 7 MB (`worst.mjs`) | 8, 9:48, 10:30, 11:18, 13, 17:18 and 21 h from the landing; path, lookout, mouth, stair, floor; walked down by keys; iPhone upright at 10:30 and 15 h |

Numbers of `node tools/test/place.mjs NAME`; draw calls 4 to 32. All say "all well".

All pins of these places as an iPhone, upright, by the jump from the map: `tools/dev/gulf/pins-phone.cjs` (it says in metres of the place where one stands). Seen: songkhla-pier at six (on the pier, the sun behind the hut), samila, damnoen, maeklong, amphawa, ko-samui, province-93 in the evening; the other places with `tools/dev/memory/phone-places.cjs`, which sets one down on the next street and not at the gate.

### Files
- `js/th/market/`: shared by all markets: `goods.js`, `stalls.js` (its `parasol` is the canopy alone, 1 m in radius: give it a pole and a height), `boats.js`, `folk.js`, `smoke.js` smoke, steam and incense in one draw call.
- `js/th/maeklong/`, `floating-market/` (`water.js`: silt, wakes), `pattaya/`, `hua-hin/` as their first lines say.
- `js/th/sanctuary/shore.js`: lagoon, scaffold, workshops, deck on the hill, jetty, weathering.
- `js/th/plai-laem/figures.js`: Guanyin, dragon, laughing Buddha, lotus seat.

## How to look
- `tools/dev/gulf/page.sh open PLACE [--train]`, then `page.sh shot out.png "await hour(8); await eye(x,y,z, tx,ty,tz, fov)" ...`, `again` after a change, `close`. `PORT=8812` for a second page; not more than two. **Write `await`**, else the picture is black.
- `--train` brings the real train to Maeklong: `await trainAt(4, -1)` stops the clock with its front 4 m from the middle, coming in; `trainAt(null)` nobody near.
- `tools/dev/gulf/walk.sh PLACE x,z,yaw HOUR "put=x,z,yaw,height; 5 w; shot=name"` walks in the whole game and says where the player stood in metres of the place. `put=` sets the player down exactly, `play.js` alone moves a start to the nearest way of the map.
- `pass=LINE,s` in walk.sh turns the clock on to the next train of any line at `s` metres of it: `pass=namtok,119290` has one on the steel of the Kwai bridge.
- `train=20` in walk.sh turns the shared clock on to the next arriving train of the timetable whose front is 20 m along the rail of Maeklong; from then on time runs with the steps. The best spot for the player is `put=-12,-1.85,100`: north of the rail, between the baskets and the train.
- `tools/dev/gulf/above.sh PLACE HOUR x,z,distance ...` looks straight down on a place in the whole game: the quickest way to see what of the map stands where it should not.
- A white floor in a picture means the eye is under the ground: the town of Pattaya lies 2.6 m above the zero of its place.
- `js/th/list.js` must be made again (`page.sh` does it) before the workers know changed pads. It is not committed.

- `arrive: { of, x, z, y, yaw }` in a place.js says where somebody who goes to that place on foot (map, search, wishes) stands first: metres of the place, `y` over its zero (only for decks and bridges), `yaw` as `put=` in walk.sh, `of` the id of its point in `js/play/hud/thailand.js` if that lies more than 40 m off. `jump()` in `js/play/hud/panels.js` asks `arrival()` of `js/th/index.js`; `js/play/index.js` puts the player exactly there, without looking for a pavement, and once more when the place comes late. Not for missions and other players, who bring a `yaw`. Any place may have one; without it all is as before. `node tools/test/arrive.mjs` checks them, `arrive-late.mjs` the late case; `node tools/dev/gulf/at.mjs PLACE x,z,y` says whether a spot is free. Leave 3 m free behind for the camera.
- To choose an `arrive` for a place: `node tools/sketch.mjs PLACE out.png "eye(x,2.2,z,tx,4.7,tz,62)"` (seconds; no land), then `at.mjs PLACE x,z` (what is ground there, what is solid), `node tools/places.mjs`, `node tools/test/arrive.mjs`, and one look in the game.
- `js/th/maeklong/aside.js`: whoever stands on the rails walks aside by themselves 5 s before the train; from 2.2 s on nothing can hold them there; who is set down where the train already is stands beside it. `node tools/test/maeklong-aside.mjs` (`SAY=1` tells every step).
- Railings: the kit bumps into nothing thinner than 7 cm. The bars of the bridges of Damnoen Saduak were 5 to 6 cm and one fell through them; `beam(..., 0.075, 0.075)` holds.
- On a footbridge between two railings (under 3.4 m wide) js/play/camera.js comes closer (2.2 m) and 0.45 m higher, so that the rear railing stays out of the picture (`bridge`, `narrow`).

## Decisions and dead ends
- `level` belongs in every place by water. Without it the zero of the floating market was the bed of the canal, and the water of the map stood over the boats.
- `pool: -0.7` at a pad of `place.js` says how high the water stands that a place draws itself (needs `level`): only then does one fall in and swim. Used by the floating market, Plai Laem and the Sanctuary; the moats of `sukhothai-mahathat`, `sa-si` and the pond of `white-temple` do not have it yet, there one still walks on the bed.
- Maeklong's rails are those of js/th/transit. The last 100 m of every line had none until `level()` in transit/index.js asked for the last knot of the heights.
- The awnings, struts, carts and people of Maeklong follow the train of the timetable (`drawnBack` in train.js): they fold some 20 m before its front and are let down again within 9 m behind its end.
- The iron roofs of Maeklong rust sheet by sheet (`js/th/maeklong/rust.js`, a skin of 0.76 x 2.4 m sheets; `age` of the ink sets how far it has gone). Any place can take it over with `P.skin(RUST)`.
- What looked like a tree in the sky (Samui, Maya Bay) was a flock of sixty pigeons on 16 m, each drawn larger with the distance (js/mod/air.js). They fly looser now and have no homes over water.
- `hua-hin-night` is a place of its own for the sake of its budget: Dechanuchit Road between Sa Song and Phetkasem roads after the open map, what is sold made up. Open from 16:30 to midnight (`OPEN`); by day the boards lie under sheets. The page gets its people from the notes of the worker, so `P.rows.people` must not be emptied in `build()`: the tick swaps the list and calls `P.people()`.
- `smoke(P, rows, { bulbs: [r, g, b] })`: what the lamps of a night market throw on the smoke after dark; without it smoke is black at night.
- Maeklong: the voices of the market fall to 0.28 while the train is at them and return with the awnings (`VOICES` in index.js). The horn is js/th/transit/noise.js, two calls, 13 s and 5 s before the crossing.
- Amphawa: line, width and footbridge of the canal are those of the open map; houses, signs and wares are ours. Open from 14:30 to 22 h every day (`OPEN`), in truth only from Friday to Sunday. The fireflies are those of js/th/animals (`sites.js`): they choose the trees nearest to the water, so the trees below z 100 stand there for them, with `lamp: 0`, because lit trees swallow them.
- `veils` in js/play/solid.js: boxes the camera keeps out of though one can walk through them. Maeklong fills them in with the folded awnings within 12 m of the eye; `veiled()` leaves out a box in which the player stands.
- `folk.sit` takes the height of the feet, the seat is `folk.LAP` higher; `P.seat` takes the seat.
- `planted()` in js/th/animals/index.js gives the fireflies the trees of places with the breadth of their crowns; `thick` in sites.js: how many in one tree.
- Do not reset `js/th/list.js` while a picture of the game is being taken: the place is then missing.
- `P.moves` is hidden by the distance to its `at`. What travels far must change that very array as it goes (the legs of the led ponies, beach.js); before, they walked without legs.
- Film of a pass, six pictures a second: `gulf-train.mp4`. Taken with walk.sh from the lane `put=0.6,-2.1,96`, `train=27`, then 200 times `0.1667;shot`. At `put=-12,-1.85` a folded awning hides the train.
- Sand of Hua Hin is `ground` in place.js; the strip in beach.js is only for the viewer without land.
- Everything that moves is a function of `clock.time()`; no random numbers.
- Maeklong asks js/th/transit for the timetable; the train, track and timetable are theirs.
- `roof()` closes both gables. A wing one looks through from inside needs `wing()` in `sanctuary/wood.js`.
- The survey from space takes roofs and trees for ground: a wide `cap: true` pad first in the list takes such a false hill away (Samui, Pattaya).
- `P.path` lies on the ground, 0 in the flat sketch: hence `P.flat ? ... : ...` in Pattaya.
- Images in the Sanctuary and at Plai Laem are generic figures of our own; never copy a real sculpture. Hua Hin: plain names, no mention of royalty.
- Plai Laem: heights (about 15 m with the seat) are worked out from the width of the bases in the open map; no source gave a figure. Samui: sources say 12 m or 15 m; it is 12 m on a seat of 4.4 m.
- `js/shade/mirror.js`: a ripple that points just past the rim of the picture takes the colour at the rim; before, bright rags of sky stood along it.

### Wat Phra Mahathat, Nakhon Si Thammarat
- The outlines (terrace, stair hall, cloister, great hall, hall of the gate) and the height of the chedi (55.78 m) are the open map's. Heights of the parts, the number and places of the small chedis, the stalls and lawns are made up.
- The cloister leaves out the second small court in its north-west, and the halls outside in the north and south are the map's plain ones.
- `arrive.pitch` (new, js/th/index.js, js/play/index.js, `cut(yaw, pitch)` of js/play/camera.js) tilts the first look, so that the golden tip is in the picture; it goes back to the usual tilt when one walks. Any place with something tall may use it.
- The bell is lit from its terrace: `g.base(UP).lit(1)` in `great()`, with `P.flood()` for the height.
- Not looked at: a phone, and what a frame costs there.

### Ko Nang Yuan
- `map.js`: outlines, sand, footbridges, pier, stair (open map) and the survey's heights every 35 m. `rock.js`: the ground of all three islands and the sand as one sum (`relief` in place.js); it may also say what covers it: `kind(x, z)`, new in js/th/pads.js. The survey counts crowns as ground, so north of the viewpoint the slope is lowered until the wood stays under the line of sight.
- The rock head at the viewpoint (`HEAD` in rock.js, `HIGH` in index.js, `arrive.y`) are three numbers that go together: `node tools/dev/gulf/at.mjs nang-yuan -26.6,401,47.4`.
- Boat: route `nangyuan` in water.json (Mae Hat to the pier of the place, 3.9 km), drawn by hand round the north-west of Ko Tao; `transit_water.py` only knows its two ends, `transit_piers.mjs` leaves the pier alone. Mae Hat's own pier is the timetable's, not modelled.
- Changed for all on the way: `stands()` in js/th/index.js asks a place as far out as its `arrive` lies (before, whoever arrived more than 260 m from the middle was set down under decks and rocks not yet built); sand is never painted with the green of the shallows beside it (js/shade/land.js); `GRANITE` in js/land/height.js names tiles without limestone walls and with a slope down to the sea, so far only Ko Tao. Samui and Pha Ngan (-2_-22, -2_-21) are granite too and still have walls.
- Not looked at: phone, the ride on the boat from end to end, Mae Hat itself.

- Swimming: the buoys of the eastern bay go round the corals (the "Japanese gardens", x 62, z 222, a point to find), and five people swim rounds of nine metres there (`CORALS` in index.js, by js/th/beach/life.js). The corals and fish belong to js/th/animals: the reef west of the bar is rich, the eastern bay still thin.

### Ang Thong and Hin Ta
- `ang-thong` is Ko Wua Ta Lap. Way, beach, pier and resting places follow the open map, the islands are the land's own; `TRAIL`, `PATH` and `BEACH` stand in place.js because pads and clear need them too. The wood along the steps is planted by the place, never higher than the view allows; `clear` takes away the wood of the land before the platform and works only after `node tools/places.mjs`.
- The boat: route `angthong` in js/th/transit/data/water.json (Nathon to Ko Wua Ta Lap, straight over the open sea), also in pipeline/country/transit_water.py. Its last stop uses the pier of the place (last number 0). `transit_piers.mjs` would write a pier of its own across it: put the stop back after running it.
- `hin-ta`: the granite is a skin of its own (`granite()` in js/th/granite.js, shared with Ko Nang Yuan and Similan). The noise repeats after one unit, so nothing in it is scaled above 2, or a grid of dots shows. The rock itself is a plain weathered pillar; its neighbour is not modelled and not named.
- `node tools/dev/gulf/heights.mjs PLACE x,z ...` or `PLACE grid x0,z0,x1,z1,step` prints heights of the land; `node tools/dev/gulf/lane.mjs ROUTE` says where a boat of the timetable comes within 60 m of a shore (this one: nowhere).

### Plai Laem, the rim of the lake
- The map's lake fills whatever lies below its level (about 4 m) within 60 m of its shore, also ground a pad has lowered. The first pad (`y: 90, cap, dry`) moves no ground and only keeps that water away; without it glassy sheets lie on the grass.
- The banks have `soft: 26`. With 10 they were so steep that the drawn land lay a metre above the walked one and visitors sank to the waist.
- `put` of walk.sh sets one down on the bare land; beside a road on a raised bed that is under the drawn ground. Whoever walks there stands right.

### Sanctuary, the hill of the deck
- The deck with the first view stands 17 m above the sea. The land below towns by the sea was lowered (th/ground) and the hill went with it: a pad of its own (r 24, soft 62) carries it now, before the pad of the court, which cuts its foot.

### Songkhla Old Town
- Nakhon Nok Road with 38 houses, the red rice mill (one walks through it), lane, quay and pier. Second part, 180 m inland (`ngam.js`): Nang Ngam Road from z 50 to 138 with 27 houses, baker, rice cakes, egg cakes, frozen egg ice cream, and a court where noodles are eaten under an opera stage. Line and width of the road come from the open map; houses, names, stage and its painting are made up.
- From the open map: line of the road, outline of the mill, which side stands open to the lake. Made up: fronts, shops, signs, machines, height of the chimney (24 m), length of the pier, and the painting of the cat, which is our own drawing (painting.js) and not one of the town's murals. No year and no meaning of the mill's name are given: no source was found for them.
- The heights of the survey are roofs here, hence `cap` in place.js. The lake is the game's own water over a pad at -3.6 m; that pad must not be `dry`, or grass grows where the lake should be. The ground under mill and quay is lowered to -0.6 so that no grass comes through the floors, but not under the lane, whose setts follow the land: lowered too, the quay was a step nobody could climb. `put` of walk.sh needs `,=0.05` on the quay, or one stands knee-deep in the slabs.

## Known faults, worst first
1. People within about 3 m of the eye have dark specks, in the viewer and in the game (seen at Maeklong): js/people or js/th/folk, not ours.
2. Some houses of the map near Plai Laem and Pattaya have flat black or white openings on the ground floor.
3. Pattaya: the lawn before the arch is bare earth in places; Walking Street ends hard where the modelled houses stop. The sheet of signs is full there, a few boards repeat others.
4. Hua Hin: casuarinas are coarse from the middle distance; legs of the ponies swing stiffly.
5. Maeklong: traffic does not stop for the train at the crossing.
6. The bare twigs at the ends of frangipani boughs hang down like hooks when one stands under the tree (js/trees.js, not ours).
7. Bare banks of the Mae Klong and its canals (13.4240, 99.9546) have surf like the sea, seen while the place was not standing; js/land or js/shade, not ours.
8. Night market: the grills all carry the same skewers; nothing was heard, only read in the code. Nothing of ours was seen on a phone.

- Ang Thong: the green lake inside Ko Mae Ko is not modelled. The steps are more regular than the real rough path. Nobody has been seen riding the boat from Nathon in the game; only the timetable is tested.

## Next
1. Fish that crowd round the bridges of Plai Laem.

- Mahathat: the small chedis have a finest model within 4.5 m (rounder, a jar of incense and a lotus at the foot towards +z).

Postcards: `gulf-city-pillar.jpg`, `gulf-pier-sunset.jpg` Songkhla; `gulf-nang-talung.jpg`, `gulf-thale-noi.jpg` Phatthalung; `gulf-songkhla.jpg` the arrival, `gulf-songkhla-lake.jpg` the quay at sunset, `gulf-ang-thong.jpg` the view over the park, `gulf-hin-ta.jpg` the granite by the sea; `docs/thailand/shots/gulf-1.jpg` floating market in the morning, `gulf-2.jpg` the train in Maeklong, with the player beside it in the whole game, `gulf-3.jpg` Guanyin at dusk. Besides: `gulf-night-market.jpg`, `gulf-amphawa.jpg` the canal from the footbridge, `gulf-fireflies.jpg`, `gulf-kwai.jpg` the train on the bridge of `kwai-bridge`, `gulf-train.mp4`.

### Arrivals
- Every place on land has an `arrive` or shares its site with one that has (chiang-khan-street with chiang-khan, thalang-market with phuket-old-town), but for the places of `missions` that get theirs there. phang-nga-rocks and phra-wat-noi are rocks in the sea: nothing to stand on, so none.
- Bangkok's sights without a place.js: js/th/sights.js. Tilts of the first look: `arrive.pitch`, sheet docs/thailand/shots/gulf-first-looks.jpg.
- Open: likay-fair lies across a canal south of z 8 (shots/gulf-likay-canal.jpg): people, strings and the arch hang over water or stand in houses there. Told to `missions`.

## Songkhla: the city pillar, and the pier at sunset
- The shrine of the city pillar stands in its yard at the south end of Nang Ngam Road (x 179 to 199, z 137 to 157; parcel and name of the shrine are the open map's). It is `shrine()` of phuket-old-town/shrine.js, which now takes `{ size, id, pillar, name }`; with `pillar` the gilded pillar in its silks stands in the niche. The real house looks otherwise; ours is worked out from the manner of such shrines.
- Old town and pier are pins of their own (`songkhla-town`, `songkhla-pier`). The pier uses `views` in place.js: further arrivals of a place, each as `arrive`, found by its `of` alone (js/th/index.js, arrival(); tests/arrive). Tested by code; the jump itself from the map was not watched, the spot was.
- In js/th/folk (cast, company, temple): whoever gives alms, holds incense or prays before an image is drawn again until they wear no Muslim headscarf.

## Boats, floats and sellers
- js/th/andaman.js, for all places with its boats: `speedboat` (and so `tourboat`) had no bottom; now keel, chine, strakes, legs and screws. `buoys` have a rope between the floats. Nang Yuan's boats lie on anchor lines.
- js/th/market/keepers.js: `keepers(P, [[x, z, turn, y]], [from, to], first)` puts a stool and a seated seller behind stalls of kit/houses.js. Used at Samui, Pattaya, Phatthalung, Thale Noi.
- Samui's image has a second row of lamps on the terrace (`aloft`), since the lamps were lowered it was dark at 19 h.

## Phatthalung: the shadow theatre (`nang-talung`) and the lake (`thale-noi`)

- `nang-talung`: a hut on the green by the road to the cave temple; that one stands there is made up. Show from 19 to 23 h: a round of 120 s (LOOP) that follows the common clock: tree, hermit, two clowns with arm and jaw of their own, giant, the rider on the cloud from the story `south/shadow`. Figures in `puppets.js`, all our own. By day the carver's table and finished hides. The story's point `phatthalung-stage` and the pin of the province lie before the cloth now.
- Its sound (`js/sound/shadow.js`, `bank/south.js`, times in `js/th/nang-talung/play.js`): band (two goblet drums, a barrel drum, gongs, cymbals) and oboe as two loops of 20 s, six to a round; the oboe rests while somebody speaks. Hermit, two clowns, giant: wordless voices at the moment their mouths move; laughter from the mats. `sound.mjs` holds mouths and voices together. Heard in the page (`tools/dev/sound/live.mjs`), judged by levels and spectrogram, not by ear.
- The story borrows the cloth: `told` in `play.js`; the shot `['screen', what]` (`stage.js`) films it: `pilot`, `blur`, `land`, `counter`, `low`, `fog`, `dark`. Used by south/shadow, seen upright and wide (`tools/dev/missions/live.cjs story south/shadow PRE --from 6 --to 7`; that page wants a link `~/thai/missions` to the repository).
- Not done: no voice and no drums are heard; the mats and chairs stay out all day; behind the cloth nobody holds the sticks.
- `thale-noi`: the long pier of the open map with its hut. Eight buffalo (js/th/animals, `put`) swim a round of their own beside it from 6 to 18.4 h; the first follows the common clock gently, so two players may see them some metres apart. Lilies and egrets are those of `lotus-lake` (two functions exported there). No boat can be hired. The road on stilts over the lake is not built.
- In `js/th/animals/index.js` one line: the box of a large animal is never lower than a step, or a calf climbs its own back into the sky.
- Look at the land with `th-samples` of 27 December 17:39 or later: without it Thale Noi is a field.

## Samila: the mermaid (`samila-mermaid`)

- The point of the beach with rounded rocks, a mermaid of bronze, a paved way, lamps, two stalls, casuarinas and people who take pictures. Spot and plaza come from the open map; rocks, stalls and trees are made up.
- The figure (`mermaid.js`) is our own drawing with our own pose and a shawl, not a copy of the statue that sits there: that one is the work of a sculptor. The text of the place says so.
- `js/th/beach/index.js` got one condition: the strollers along the water walk straight between two heights, and no longer through a mound between them.

## Hin Ta on the lowered land

- The lane from the village has a pad of its own that takes the hill of the survey away; two puddles of the map's sea are dried. `dry: true` also gives the land its height of the survey back (the lowering by the sea ends there): a large dry pad raised towers of rock at its rim. Give each dry pad a height of its own.

## Phraya Nakhon Cave (`phraya-nakhon`, the pin sam-roi-yot)
Picture: shots/gulf-cave.jpg. Real: the hill (survey), the path from Laem Sala beach and the mouth (open map). Made up: form, depth and stair of both chambers, and where in them the pavilion stands.
- `place.js` presses the land down to 100 m under the outline `PIT`; over it stands one hollow rock (`karst()`, `CUTS` in index.js), whose crown is the survey's (`LAND`, every 10 m). `ways` puts rock
  under the stair. After any change to the rock: `node tools/dev/andaman/hold.mjs phraya-nakhon`; the files of th/karst want `node tools/karst.mjs`.
- **The beam is the sun itself**: `P.damp(..., { day: true })` makes the air thick, the shadow maps cut it. The hole lies 22 m east of the pavilion and is 62 m long from north to south, worked out
  with `heavens()` of js/sky/almanac.js so that the sun is on the roof at 10:30 from December to June. Seen at 10:30 on 28 December, 20 March, 21 June and 10 October (`E.setDay`): in June it first fell beside the roof, so the hole reaches far to the north.
- `dark.js` runs before the haze (`hooks.pass.lit`), or the beam would go dark with the walls. It asks the shadow maps what the sun strikes; everything else gets what sky it sees through the two holes, and
  light from the spot on the floor. For an eye down there, what is not seen through a hole is black: cracks between tiles of rock. By night it lets the lanterns be (`LAMPS`; their places stand in the shader too).
- `close: 62` of the rock keeps the whole chamber in fine tiles: with 34 there was a seam full of daylight beside the beam.
- `seal` (js/th/karst.js): the rims of the tiles go on into the rock. Tiles of 0.4 and of 0.8 m grain meet at x = 0, and through the gap a blue line of sky stood in the roof.
- The beam's left edge shows a woven grain: 16 steps through the damp air (SHAFT_FS in js/shade/sky.js). The start already shifts per dot and per picture (`j`), so that alone does not cure it;
  64 steps do (so was the clip of 28 December drawn), 24 to 32 on computers only would be the next thing to try. Put off: it costs time.
- `pitch` of `arrive` is in radians.
- The air is only thick while the sun falls into the chamber (end of `look()`); at other hours it would be a grey veil. `HOUR` of tools/dev/sukhothai/upright.cjs holds since then: before, the clock took it away.
- Weak: the way back up has not been walked by keys; no monkeys, no bats; the hut at the start of the path is a hut of the kit; the crown of the hill between the trees shows moss drawn out long.
- `js/th/trail.js`: `even()` and `lay()`, paths over uneven ground, taken out of ang-thong.

## Speed
Numbers, pairs and what did not help: docs/thailand/fast/gulf.md. `js/th/groups.js` splits a part of things that stand far apart into groups of neighbours. Tools in tools/dev/gulf:
`phone-table.cjs` (what the arrival costs a phone; packed page; take three runs, one alone wavers by up to 140k triangles), `frame-split.cjs` (what a frame consists of), `copies.cjs` (rows of copies
in the picture), `weigh.mjs` (which source lines a part's triangles come from). Compare only two pages that differ by the one change: th/next brings other people's work with it.
Pictures of Maeklong: a train may be passing; then the awnings hang folded and the player has been moved aside. Take the picture again.
