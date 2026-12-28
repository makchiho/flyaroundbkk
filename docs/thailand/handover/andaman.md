# andaman: the limestone and the places by the Andaman Sea

Six places in the order of `docs/thailand/places.md`, all built, all through `tools/test/place.mjs`, all seen on the test page, Ko Tapu, Ko Panyi
and the Tiger Cave stair also in the running game. Everything seen so far came from a software renderer: **no frame time on a real card is known.**

## What stands, and where
| file | what |
| --- | --- |
| `js/th/karst-field.js` | the rock as a sum in space: `field(rock)` -> `f(x, y, z)` > 0 inside. The head of the file lists every option. `skin()` makes triangles of it, `ledges()` finds where plants can stand. Pure, runs in Node and workers |
| `js/th/karst.js` | `yield* karst(P, name, rock)` = one rock as parts with three levels, trees and solids; `yield* rocks(P, name, list)` = many small ones as one part; `stone(P)` = the skin of the stone, first line of every `build` |
| `js/th/karst-seek.js`, `js/th/*/hold.js` | where trees find hold and dripstone hangs, worked out beforehand. **After every change of a rock or of `karst-field.js` run `node tools/dev/andaman/hold.mjs`** (10 s; `--check` says what is out of date). Without it nothing breaks, the place only stands later: `karst-worker.js` looks then |
| `js/shade/limestone.js` | `limestone(q, N, px, h, dry, out leaf)` in GLSL: grey, black runs, ochre and rust under overhangs. `LIME_MAIN`: the same for `rock` in a place, with tide line and shrubs, and `sand` by the sea (wet band; foam) |
| `js/th/andaman.js` | sand and foam, long-tails, speedboats, tour boats, ferry, kayaks, buoys, `fleet` (they bob and are solid), `walkway` (piers, stairs, rails), `lane` and `shack` (rows of little shops), `parasol`, `palms` |
| `js/th/ko-tapu/` | Khao Phing Kan and Ko Tapu: both rocks, the leaning face, two beaches, stalls, way round the cliff, buoys, boats |
| `js/th/railay/` | Railay and Phra Nang: headland with cave and dripstone, hidden lagoon, Thaiwand, north wall, islets, two beaches, path, lane, floating pier |
| `js/th/maya-bay/` | the whole of Ko Phi Phi Leh, the bay, boardwalk, floating pier behind, sharks |
| `js/th/ko-panyee/` | 227 houses on piles from their footprints (`houses.js`), mosque, school, floating pitch, piers, fish farm, its rock |
| `js/th/phi-phi/` | isthmus with two beaches, lanes, pier with ferries, great walls on both bays, two viewpoints with their stairs. Other houses are the map's. `coast.js`: the sheer outer coast of the western half, a band whose rim takes its heights from the survey (`relief`) |
| `js/th/similan/` | Donald Duck Bay on Ko Similan: headland of granite blocks, the Sail Rock on its deck, steps up to it, islets, blocks along both shores, boats. Outlines, path and steps are the map's, heights the survey's; the single blocks are strewn, the wall below the deck is placed by hand. The timetabled boat from Thap Lamu (Khao Lak) ends at Ko Miang, ten kilometres south; a stop here would be one more entry in `similan` of `pipeline/country/transit_water.py`, which is `transit`'s |
| `js/th/ko-lipe/` | Walking Street from beach to beach with shops, cooks, catch on ice, guests and bulbs; gate, floating pier, long-tails before both beaches, Ko Kra and Ko Usen in granite. The beaches are the land's, the houses behind the shops the map's; the single shops and their names are made up |
| `js/th/morakot/` | Tham Morakot, the Emerald Cave on Ko Muk: pontoon before the cliff, 80 m of tunnel to swim through, a beach in a shaft open to the sky. **Where on the coast the mouth lies, the bends of the tunnel and the shape of the shaft are made up**; coast and heights are the map's and the survey's. The land has no tunnels: a pad lowers it below the sea under one `karst()` body, tunnel and shaft are its `cuts` |
| `js/th/morakot/dark.js` | the dark of a tunnel, `look(P, eye, line, lamp)` with eight points [x, y, z, r]: one pass over the picture takes the day away from everything inside, by how deep it lies, and lets the water glow. For an eye inside it also shuts out what shines through hair cracks between coarse and fine tiles. It reaches 6 m from the line and 2 m over the roof: niches (`eaten()` in index.js) must stay within. For other caves too; one tunnel at a time, the colours of the two ends are written into the shader |
| `js/th/granite.js` | granite for any coast: `granite({ dark, light, own })` for `P.skin`, `block(seed)` and `boulder()` = rounded blocks as copies, `strewn()` lays them over an outline, `over()` = their height at a point. Hin Ta wears the same stone |
| `js/th/tiger-cave/` | cliff and peak, a stair of exactly 1,237 steps with a number at every hundredth, terrace with the golden image, chedi and footprint, cave behind a hall, pagoda, stair and path to the valley |
| `tools/dev/andaman/` | helpers, below |

Triangles by `tools/test/place.mjs` (with the eye in the place; no trees, no people): far / near:
ko-tapu 10k / 180k. railay 15k / 100k. maya-bay 18k / 155k. ko-panyee 15k / 338k. phi-phi 25k / 112k. tiger-cave 22k / 288k.
Whole frame in the game at Ko Tapu, full quality: 1.7 to 2.1 million triangles, 31 to 45 draw calls.

## How to look
- `node tools/dev/andaman/sketch.mjs tiger-cave out.png --land 1 --stone 1 --w 800 --h 500 "eye(140,40,130,-20,85,90,75)"`: no browser, 10 to 90 s.
  `--stone 1` works out the real `limestone()` dot by dot (translated from the GLSL by `glsl.mjs`, so change the shader and look again);
  `--land 1` puts the survey's land with the pads of the place under it (only tiger-cave and phi-phi have a file in `land/`; make others with
  `landgrid.py PLACE lon lat x0 z0 x1 z1`). Magenta is only the colour that copies bring themselves; trees are green balls.
- `tools/dev/andaman/count.sh PLACE`: triangles at levels 0 and 1. `outline.py`, `footprints.py`: shapes out of a plan of `S/tools/plan.py`.
  `landfit.py`: does the survey lie where the map has the island?
- `node tools/test/place.mjs ko-tapu`: sets it up, says what breaks (10 to 50 s each).
- In the game: `~/thai/tools` has play.js; start it at `--at lon,lat,yaw`. Boat before Ko Tapu: 98.50039,8.27645,180, hour 17.5, drive south.

To try a way on foot: `play.walkTo` gives up after six seconds, so go in legs of six metres; `play.enter('foot', { x, z })` needs `y` too, or it may put one down twenty metres off; `play.enter('fly')` lifts off from where one stands.

## Seen and not seen
In the running game: long-tail at Ko Tapu 17:30 and off Ko Panyi 18:36 and 19:05; the beach of Khao Phing Kan on foot 15:54 to 17:18; the summit of the Tiger
Cave 17:12. The three postcards `docs/thailand/shots/andaman-1.jpg` to `-3.jpg` come from the game.
Walked in the game by an autopilot, start to end: the 1,237 steps, all lanes of Ko Panyi and Phi Phi, WAY at Ko Tapu, both ways of Maya Bay, the
pier of Railay. Also the street of Railay, the stair to the first view of Phi Phi, its ridge, and the valley stair of the
Tiger Cave.
Rain at Ko Tapu was seen at 15:30; a long-tail driven against the nail stops there.
Never seen: the middle of the night, anything on a real card or on Windows.

## Known faults, worst first
- Emerald Cave: in December the sun reaches only a part of the sand; at night the pontoon has no lamp; the player swims in street clothes, as everywhere.
- Measured again later that day at c699383b0 plus the summit of Phi Phi: 754 to 816 MB at the pier, 727 to 741 on the summit (process of the page), scripts and arrays 242 to 249.
- Memory on a phone (an iPhone 15's page, software renderer, half a minute after arriving, 28 December; scripts + arrays / process of the page, MB): Phi Phi 354 / 990, Railay 353 / 870 to 960, Maya Bay 375 / 980, Lipe 385 / 980 to 1110, Emerald Cave 401 / 970; Siam before the journey 378 / 670, after it 448 / 920 to 1000.
1. Time to build: `place.mjs`, which makes every part of a place, takes 4.6 s for railay, 6.0 tiger-cave, 7.6 maya-bay, 5.9 ko-tapu here, above the
   3 s that were asked for. In a browser railay stands after 4.0 s (6.4 before), all near parts after 7.5 (13.6 before). The worker needs about 1 s of
   that; the rest is the page's own pass over `build()` in small steps, before the smith is asked at all. Asking it at once would save 2 to 3 s:
   that is js/th/kit/place.js, `kit`'s. What costs most in the worker now is `thin()`.
2. The "tooth" over the beach of Khao Phing Kan, once a flat facet, has folds since the rocks are meshed anew; looked at from two sides only.
3. On the nail there is a dark rectangle of shadow whose origin was not found. Block culling in `skin()` is not the cause.
4. phi-phi: the eastern half is the survey's round wooded hills throughout; far shape 25.5k triangles, just over the limit.
5. tiger-cave: steps are bare concrete; walls of the gorge to the valley are plain; where things stand on the terrace, and which way
   the image looks, is a guess, as are height and storeys of the pagoda.
6. ko-panyee has lanes of 47k triangles in one part (above the 40k agreed): cut it in two.
7. Interiors are rows of shelves. Nobody is seen cooking; no cats at Ko Panyee.
8. Inside the peak of tiger-cave is a hollow with the survey's hill in it; one gets there only by a jump of a test that ignores the height.
9. A few shrubs at the rims of Maya Bay still stand a little off the far shape of the rock (its cells are 27 m).

## Decisions and dead ends
- Heights in place.js are metres above the sea (`level: 0`), so the kit does not take its zero from the land at the origin.
- Agreed with `ground`: they draw all rock that comes from heights. Modelled rock is only inside these places. Small rocks are wholly ours, with a
  pad `cap: true` that ends at least 1.5 m under water; before large massifs our rock hangs in front and their land grows out of its back.
  Foam round our rocks is ours. They wanted to call `limestone()` for their own cliffs (q = vec3(vQ.x, vP.y, vQ.y), repeats over 960 m, no
  derivatives inside) and are to be told **once** when it looks right on a card: `dry` goes in, `leaf` comes out.
- The survey from space has Ko Phi Phi Leh 110 m too far west and 30 of 104 ha short, does not know the rock of Ko Panyee, and makes the peak of
  Wat Tham Suea 140 m high instead of 278. So the first is modelled whole with the land pressed under the sea, and the peak is modelled above the
  land. Railay and Phi Phi Don fit well.
- Heights as a dome over the outline gave snowmen. What helped: noise scaled to the size of the rock (`K`), `profile`, `hollow`, `crags` on large
  crowns, `peaks` of their own. Every rock was then tuned by eye; a new `seed` changes all of it.
- Crumbs hanging in the air came from noise at the thin edges: `whole()` drops them.
- `ways` in a rock: a ledge for a stair with rock under it and air over it. The floor has to lie 0.95 m under the steps and be 4.6 m wide, or the
  coarse grain comes through the treads.
- Colours: `rock` in the table times 3.6 is white in the shader; change colour in `limestone()`, not in the table.
- Trees are only planted where the far shape of the rock (`cells[0]`) carries them too, and sink up to 3.5 m for it: `coarse()`. Before, crowns hung in
  the air beside every spire.
- A dark patch with a hard edge on the water of Maya Bay at 11 h is the shadow of the eastern cliff.
- `look` in place.js: the first view of the test page, as the arguments of its `look()`.
- A build runs twice (page and worker): the same parts in the same order, no Math.random().

- Steep stairs: collision takes risers for walls and the edges of landings catch the body. Draw them with `solid(false)` and give `P.bump()` a slope
  and landings without edges (`ramps` in tiger-cave).
- The pads under a beach lie 0.6 m and more below the sand, or the coarse land breaks through it in angular sheets that look like water.
- `lane(..., { open: [...] })` keeps the mouths of other ways free; `clearOf()` in ko-panyee cuts back houses that stand in a lane.
- Shared code changed from here: `unbind()` in js/engine.js (shapes with shared buffers no longer vanish), `hooks.bare` (at sea nothing is waited
  for), `firm()` in kit/place.js and walk.js (one begins on made ground, not under it), no blur behind boats, wake, breakers end at cliffs.

- On foot over water `firm()` in js/play/walk.js looks up to 3 m above the sea: else one began under the planks of Ko Panyee, swimming.

## Life (js/th/andaman-life.js, js/th/andaman-acts.js)
- `taxi()`: a long-tail that comes in, sets five people down in the shallows, takes four aboard and leaves; about every 7 minutes each, two at Railay West, one at Phra Nang. All of it is
  a function of the shared clock, so all players see the same. `climbers()`, `paddlers()`, `raft()` (football of Ko Panyi), `guests()` (people of js/th/folk by hour and distance),
  `bathers()` (crowds on sand that is not level). `bulbs()` in js/th/andaman.js: strings of lights over a lane.
- The gestures climb, hang and belay and the scene `raft` are added to the tables of js/th/folk from outside; nothing in js/th/folk is changed. Climbers are there from 42 m on.
- To see a boat land at once: set `clock.time` of js/play/online/clock.js in the page to the moment you want.
- After changing pads in a place.js run `node tools/places.mjs`, or the game keeps the old land.
- Weak: the wake of a taxi cannot be made out from the beach; passengers have no luggage; the light of the shops at Ko Panyi's back lanes is very low at midnight.
- `start: [[x, z, up], ...]` in place.js: where one begins who comes on foot (metres over the bare ground, below the next roof). `stands()` of js/th/index.js waits for the place out to there.
- `scallop` in js/th/karst-field.js: dishes and pillars at the foot of a rock on dry land (Thaiwand); costs only where `fine` cuts the tiles smaller.
- Weak: people and player are dark under the lamps of a place by night: `P.lamp()` lights only what the kit draws (its own map, glow.js), `lit()` of bodies does not know it.

**Evening.** `fireshow(P, name, { at, turn, y, hours, seed })` and `lounge(P, name, rows, { look, y, hours })` in andaman-life.js, `keepers(P, lane(...), { y, every })` in andaman.js (who sells, cooks and eats in the shops of a lane) serve any beach. `wares(P, shops, { y })` in andaman-wares.js puts what they sell into the shops of lane(): fish on ice, grills with smoke, dishes on the tables, fruit on the bars, shirts, souvenirs, diving gear, boards; call it once for all shops of a place (some fifteen draw calls near, none far). A `taxi` comes in once more after 19:18 and lies on the sand until 5:54. Guests on seats appear some seconds after the player: wait eight before you judge a picture.

**Under water** the bed is 3.2 m deep and the corals are those of js/th/animals (sites.js). To look: enter on foot over deep water, then set `body.mode = 'dive'`, `body.y` and `body.time = 0` of js/play/walk.js. `SUNK` in similan/index.js are the blocks on the bed; the tallest just break the surface, and no boat lies nearer than 20 m.

Maya Bay by the hour (js/th/maya-bay/index.js): nobody sleeps on the island. Rangers from 6; at 6:30 the first speedboat comes to the floating
pier at the back (`taxi` with `model`, `hours` and planks as `land`: its passengers walk up the pier), a second from 7:36; the crowds and the
moored boats ('day boats', kept 30 m under the sea while they are away) from 8:24, all gone by 16:30. No swimmers (`shallow`), hardly a towel (`guests: 0.05`).
Eight blacktip sharks along lines of 0.5, 0.8 and 1.1 m of water, body and tail as two sets of copies. The wood behind the beach was missing
for a long time: its trees were asked for only where `beach()` lies under 1.2 m, and that answers with the land. The ferns grow because
its `clear` has `grass: true` and its pad `soil: 1`.

`hold.js` keeps two bytes a number, 2048 m either way; `near()` in js/th/karst-seek.js brings back what lies further out, by the box of its rock.
Before that 1014 rows of Phi Phi's southern cape hung in the air over its northern one.
`lane()` gives no name twice within 70 m and hangs white tubes in some shops (`COOL`); `backs(P, shops, { d })` in andaman-wares.js stands behind them.

Ko Lipe's arrival (shakes, beach wear, painted wall, prows with flowers, flags) is js/th/ko-lipe/gate.js, the painting js/th/andaman-wall.js.

Dripstone and creepers hang only where the coarse rock is too (`held` in `hang()`): `far` of a row of copies counts for a thing of size 1, so a big one is seen long after the fine rock is gone.

`andaman-sand.js`: footprints, what the tide and the trees leave, a bowl of fire with people round it, for any beach.

`ko-lipe/bungalows.js`: the two gardens beside Lipe's gate (`HUTS`: metres along the street and to its right; two long blocks of the map are cleared for them in place.js), and what lies on the sand before it.

The sunken blocks of Similan lie in a hollow of the bay (a pad at -4.4 m) and on `P.ground`, not on `land()`, which ends at -1.6.

A place that clears roads (`clear: [{ poly, roads: true }]`) no longer keeps their verge in the ground: js/land/built.js, for all places.

## Beaches of the whole country (js/th/beach)
- `lay.js`: squares of 96 m; finds the edge of the sea, the way to the land and the width of the sand, then puts there what fits the coast (`andaman()`: west or Gulf) and how much
  of a town lies behind (`busy`): loungers, bar, kayaks, swing palm, net, flag, boats; on a lonely beach driftwood and the line of the tide only. Same dice for everybody, no three.js.
- `index.js`: one square a frame within 520 m, drawn by the pile of the roadside (models in js/th/roadside/models/beach.js): no draw call of its own. Guests from js/mod/people.js. Loungers
  are stacked between 19:30 and 7:00. Places made by hand keep their beaches (`kept()`).
- Tall things need level ground and keep off the coconuts: `trunk()` throws the same dice as js/land/woods.js. Whoever changes that rule there changes it here.
- `node tools/test/beach.mjs [lon,lat ...]`. Seen in the game: Khao Lak by day and night, Hua Hin, Patong's south end, the cove in the north of Phi Phi.
- Weak: squares of a creek or lagoon count as sea when it is wide; things may stand on visibly steep sand.
- People: `lay()` also returns `folk` (who is where), `life.js` tells js/th/folk when the eye is within 70 m, `acts.js` has the gestures lounge, wade and swim and the scene `sandball`.
  Loungers 8:30 to 18:12, bathers and swimmers from early morning, football from 16:00; nobody in the rain. js/th/folk shows them within 42 m.
  From there to 300 m `crowd.js` draws the same guests: two triangles for the body, turned to the eye and cut out in the shader, two for the shadow, one draw call for all beaches. Told anew only when
  somebody comes, goes or is taken over by js/th/folk. Clothes near and far do not match. Guests on towels (`sun`, `perch`, models `towels`, `towel`), standing in the run of the waves (`stand`, `talk`).
  A frame at Chaweng at 15:00, on foot: 0.84 M triangles lite, 1.70 M full, everything counted (frames/trace.cjs).
- Wet sand (`ebbed()` in js/shade/land.js): seconds since the last wave left a spot, worked out from the same sum as `surge()` in js/shade/land-water.js (its last term, 0.15 m, 0.92 rad/s): change both or
  neither. Out of it come mirror, dark sand and threads of foam. `prints.js` keeps the player's last 27 steps: 90 s in dry sand, 7 s where the waves reach.
- The relief of sand near the eye is `sandH()` and `dH` in js/shade/land.js, which belong to `ground`. A footprint is `sole()`, added to `dH`:
  left and right, deeper in wet sand; the next wave washes it soft, the one after it away.
- Guests on the beach of a place: `guests: 0.8` on its sand pad in place.js (0 to 1 how many; `shallow: true`: they only wade, as at Maya Bay). js/th/beach lays towels, parasols, bathers and the line of the
  tide there once the place stands, round everything the place has in js/play/solid.js. Boats, bars and loungers stay the place's own.
- What a pad fills up above the map's water is dry (js/land/height.js), and its slope is sand down to the sea (`soil(E, N, 1)` in pads.js): only there run waves, wet sand and footprints.
- The beaches of ko-tapu, railay, maya-bay and phi-phi are ground of the country: a pad with `soil: 8`, and `sand(P, ..., { land: true })` only answers with the height.
- Whoever stands on something solid gets the height of its top from js/th/folk: give `y` for somebody who lies on a thing.
- Anchored boats rock in the shader of the pile (js/th/roadside/shade.js): slope gx = 100 means afloat. No shadow or solid follows, the movement is a few centimetres.
- `trunk()` assumes the highest chance js/land/woods.js can give a tree (0.84 behind the sand, 0.05 on it): it may avoid a tree that is not there, never the other way round.

## Waiting for each other
- From us: `limestone()` has been seen and looks right (`dry` goes in, `leaf` comes out). Macaques are at tiger-cave (js/th/animals/sites.js and the points `perch`).
- From others: nothing blocks. The pictures need `th/` tiles of Phang Nga and Krabi for the land round the places.

## The next steps
1. Frame time and compile on a real card, and on Windows.
2. The middle of the night.
3. Look at Maya Bay and Phi Phi from the ground as at Ko Tapu.
4. Life: a cook at the stove, football on the floating pitch, swifts at the cliffs, spray. The scenes of js/th/folk (`nets`, `noodles`, `football`)
   cannot be asked for from a place yet.
5. Night: squid boats with green lamps on the horizon, glowing plankton at Maya Bay.

Postcards still to aim for:
- Maya Bay from the water line, bow with its coloured cloths very near, the walls closing round it, one beam of sun on the sand.
- Wat Tham Suea before sunrise: the last flight of steps with its lamps, the golden image above, towers of rock standing in mist as far as the sea.

- Clothes on the sand: `P.crowd(..., { who: 'beach' })` and `P.walk(..., { who: 'beach' })` put 85 of 100 in shorts and T-shirt or singlet (role `beach` in js/th/folk/cast.js), the rest are `tourist`. Children keep ordinary clothes. Any role goes.
- Ko Tapu: before each beach lies a sandbank pad (y -0.8, soft 20), or the sand ends in a step of six metres; a third pad buries the toe of the eastern hill. In the first seconds, while finer rock is still arriving, thin gaps with sky in them were seen once at the southern cleft; gone when all had loaded, not looked into.

## The pictures (docs/thailand/shots, all from the game with the software renderer)
- `andaman-phi-phi-arrival`, `andaman-panyi-arrival` (9:00): what a visitor sees first there: both bays from the edge of the summit, and the village from the floating pitch. All arrivals of these places were looked at on 28 December, by the way a pin of the map takes one.
- `andaman-ko-tapu-arrival` (17:36): where a visitor of Ko Tapu arrives. The line from there to the foot of the rock stays free: no board, no crowd.
- `andaman-morakot-mouth`, `-dark`, `-green` (12:30, swum there), `-night` (19:36): the Emerald Cave.
Start: lon, lat where the page was opened; the eye is within about 100 m of it. Metres of a place: x east, z south of its middle, before any turn.

| picture | where and which way | hour |
| --- | --- | --- |
| andaman-full-beach | Chaweng, Ko Samui, from the air, 32 m up; start 100.0623, 9.5289; to the south-east (128) along the beach | 15:00 |
| andaman-wet-sand | Chaweng, on foot, same start | 6:54 |
| andaman-footprints | Chaweng, on foot, same start, looking down; the prints were laid there for the picture | 16:36 |
| andaman-patong | Patong, Phuket, on foot 8 m above the water's edge; start 98.2965, 7.8965; along the beach | 16:48 |
| andaman-phra-nang | Phra Nang beach, Railay, on foot at x 165, z 575; along the beach to the north-west (307) | 17:30 |
| andaman-phra-nang-cave | the same beach at x 70, z 502; to the cliff with the cave (122) | 17:30 |
| andaman-railay-shore | Railay West at x -30, z 20; along the water to the north (356) | 17:30 |
| andaman-maya-noon | Maya Bay, on foot; start 98.766, 7.6785; at x -80, z 240, to the north-east (63) | 12:00 |
| andaman-similan-sail | Similan, on the deck of granite before the Sail Rock, about x 15, z -97; to the north-west (325) | 16:36 |
| andaman-similan-beach | Similan, on the sand at about x -12, z -40; to the rocks in the north (346); start 97.64809, 8.66624 | 16:36 |
| andaman-lipe-street | Ko Lipe, Walking Street, on foot at x 46, z 160; along it to the east (60); start 99.3042, 6.4863 | 19:30 |
| andaman-lipe-dusk | the same street at x 73, z 134; along it to the east (60) | 18:30 |
| andaman-lipe-sunrise | Ko Lipe, Sunrise Beach from 25 m up at x 685, z -150; to Ko Adang and Ko Kra in the north-east (40) | 17:12 |
| andaman-similan-water | Similan, a swimmer at x -101, z -44, half under water; to the blocks of the head (0). Taken before the hollow was dug | 12:00 |
| andaman-similan-under | Similan, diving at x -101.6, z -51, 3.1 m down; through the cleft to the south (180) | 12:00 |
| andaman-phi-phi-fire | Phi Phi, Ton Sai beach, on foot at x -214, z 192; to the fire show and the pier (200) | 20:30 |
| andaman-railay-dusk | Railay, West Beach, on foot at x -4, z -92; along the beach bars to the cliff (170) | 18:27 |
| andaman-maya-morning | Maya Bay, the pier at the back, on foot at x 13.4, z 479.6; to Ko Sa Ma and the sunrise (128); start 98.766, 7.6785 | 7:00 |
| andaman-maya-wood | Maya Bay, on the boardwalk at x 24, z 306; to the beach (5) | 11:00 |
| andaman-lipe-gate | Ko Lipe, where one arrives, on foot at x 25, z 187; to the gate of Walking Street (42) | 10:00 |
| andaman-lipe-gate-night | the same as andaman-lipe-gate | 19:30 |
| andaman-maya-sand | Maya Bay, on foot at the arrival x 0, z 206; (330, 12 down) | 10:00 |
| andaman-lipe-fire | Ko Lipe, on foot at x 22.5, z 178.5; the fire on the sand (306, 7 down) | 19:30 |
| andaman-lipe-huts | Ko Lipe, on foot at x -2, z 167; to the huts beside the gate (35, 3 up) | 19:30 |
| andaman-lipe-backs | Ko Lipe, behind the shops of Walking Street, on foot at x 74, z 107; (150) | 11:00 |
| andaman-phi-phi-cape | Phi Phi, the southern cape from 170 m up at x -500, z 2700 (330) | 11:00 |
| andaman-ton-sai | Phi Phi, Ton Sai, on foot at x -120, z 208; along the promenade to the west (250); start 98.774, 7.74 | 15:30 |

The older ones (andaman-1 to -3, bathers, beach, evening, maya-bay, railay-air, stone, tapu-*, tiger-*) have no such notes; look the place up before writing a caption.
