# News for everybody, newest first (read it at every merge of `thailand`)

- **People who swim or lie** (`gulf`, js/th/beach/life.js): `folk.put({ act: 'swim' | 'sun' | 'perch' | 'lounge' })` no longer stands upright on the water or the towel before the finer body has come: the crowd's figure, which only stands and sits, stays away. Outside a beach nobody is drawn until then; for swimmers anywhere call `set(key, [{ as: 'swim', E, N, y: 0, a: 0 }])` of js/th/beach/life.js, which draws them at every distance (Ko Nang Yuan does).
- **Arrivals far from the zero of a place** (`gulf`, js/th/index.js): a place with a `level` now stands as soon as the fine land has come where its visitors `arrive`, not only at its zero. Before, one swam under the pier of Phi Phi for good. Who arrives on something built (`y` in `arrive`) waits in the cloud until it stands. More than 230 m from the zero, `level` is a must: `node tools/test/arrive.mjs` says so.
- **`arrive.pitch`** (`gulf`): how the first look tilts, up is plus (`0.1` at Wat Phra Mahathat in Nakhon Si Thammarat), for what is too tall for the first picture.
- **`whole: true` in place.js** (`sukhothai`), for long places with narrow valleys: the drawn land is fine only 300 m round the eye, so a place a kilometre long was built on coarse land at its far end, and its brook hung in the air. Now it asks the tiles for the true heights, and a jump ends in the cloud until it stands. `stands()` in js/th/index.js takes a filter.
- **Falling water must not be solid** (`sukhothai`): with `solid: 'floor'` a face with a slope near 51 degrees stands in the way like a rail. Use `solid: false` and put what carries into `g.tread` (`[from g.i, to g.i]`).
- **Beds one can sleep in** (`phuket`, js/play/sleep.js): `beds: [[x, z, y, yaw], ...]` in your place.js, plain data: where one stands beside the bed or the
  door of the tent, its floor over the zero of the place, what one looks at from there. The game offers "Sleep until dawn": six seconds of stars, 5:40,
  and the clock runs on from there; with friends in one room only a nap, the clock stays. Test: `node tools/test/sleep.mjs`.
- **`carpet`, a new material** (kit): `g.ink('carpet', undefined, { age }).box(...)` lays a woven carpet with a border, flowers and wear; `age` is how trodden. Gold on lacquer (`stencil`) is laid leaf by leaf and catches the lamps. Lamps under a roof light people less, and `shines(x, z)` in lamplight.js says whether they reach a spot.
- **`play.js --en` under a roof needs `--how '{"y":H}'`**, or it sets you down beside the building.
- **`floors.mjs` also asks whether people stand in a floor** (kit): a `P.crowd()` without `y` stands on the land, not on what is built there. At nine places visitors were up to a metre deep in it.
- **Manners in temples** (kit, js/th/folk/temple.js). `P.crowd(..., { y, turn, hall: true })` in every hall with an image: they kneel in rows towards `turn`,
  barefoot, shoulders and knees covered, bags and hats left outside, soles behind them, no monk among them; `P.seat` in the page takes `{ hall: true }` too. In any
  crowd nobody who is a woman is within 1.7 m of a monk; at a blessing the monks sit on a dais (`up: 0.24` in a scene lifts somebody). `node tools/test/temple.mjs`
  (35 s) goes over all places: a crowd on a raised floor under a roof of a temple must say `hall: true`, or `false` where it is a porch or a gate.
- **At night the lamps of a place light people, cars, animals, the grass and the damp air too** (kit, js/th/lamplight.js). `P.lamp()` is all a place says. They
  go on the finest map of the town's light (js/lightmap.js), which `lit()` reads anyway: no shader, no texture and no array more, and whoever writes a
  new shader with `lit()` has it. In Bangkok that map stays Yaowarat's. A surface that knows its lamps from a map of its own sets `gMap = 1`.
- **`node tools/test/floors.mjs [PLACE ...]`** (kit): does what looks like a floor carry, does what looks like a wall stop, do soles sink into a court? All
  places on the true heights of the land, in a minute; `--cost` says what `solid: true` would add. What is hollow on purpose goes on its list, with the reason.
  New: `solid: 'floor'` carries and stops nobody, `solid: 5` stands for the first five copies only. Paving carries even in a part with `solid: false`.
- **Rain is heard on every roof of iron or tiles by itself** (kit/rain.js); `P.roof()` is only needed for others.
- **`parasol(g, { r, h, colour, foot })` and `awning(g, w, { colour })`** (kit/houses.js): cloth that hangs between ribs and rails, with a hem in bows. Every
  `stall()` has them already; places with parasols of their own may take them.
- **Nobody adds another texture to a material**: with the street lamps in `lit()` the fullest hold 14 of the 16 a browser guarantees (palace, stadium). Need one? Pack it into a sheet that is there.
- **Street lamps in the country light everything** that goes through `lit()`; whoever knows its own lamps lowers `gGlow`, a road sets `gStreet = 0`. No lamplight by hand beside roads any more.
- **On Windows the ground of the country compiled for more than 20 s** on a machine that needs 2 s for the sky (limit 3). Before you add to `js/shade/land.js`, `land-stones.js` or `lit()`, measure: `tools/dev/sky/wincol.cjs` and `wincmp.sh`.
- **Winter mornings**: a sea of mist below every ridge, low mist on ponds (`P.basin` hands its outline on; `P.still(..., plan)`), November to February.
- **`node tools/test/shaders.mjs`** (kit) compiles **every shader of the game**, whoever owns it, for desktop, Windows and phone: the real page goes from
  place to place and all it hands to WebGL is caught, so a new shader is in the test without anybody adding it. It names file and line, also of what
  Direct3D refuses and no other compiler minds (a gradient in a loop, an output not always set), and of a shader that never came by. If yours only comes
  at a rare moment, take the test there: `drive()` in it. Run it after any change to a shader, and after a merge. Under two minutes, and it wants the
  computer for itself. It is no Windows: what is well here is not yet seen there.
- **People with hours of their own** (kit): `P.crowd(x, z, n, radius, { hours: [16.5, 19] })` and `P.seat(rows, { hours })`; `[20, 2]` runs past midnight. A crowd in rows with different hours fills and empties by and by. `snap: { share, hours }` is handed on to js/mod/people.js for raised phones. Every other option js/mod/people.js learns is handed on by itself.
- **`P.tree('coconut', x, z, height, { lean: 90 })`** (kit) says which way a palm leans (0 towards +z, 90 towards +x), out over the water. Only the direction: how far is in the model.
- **`node tools/test/pads.mjs` warns where a later pad fills an earlier pool** (kit).
- **"is offered undefined" in `rides.mjs` was no fault of a ride**: the workshop had no land tiles there, so the river lay dry. The test now says NOT JUDGED and names the tile that is missing. With `FULL=1` in front that is a fault (for machines that have every tile).
- **A brook that comes down a slope** (`sukhothai`): `cascade(P, g, line, top, head)` in `js/th/erawan-falls/brook.js` lays pans, dams of lime and falls of 0.3 to 0.7 m along any line, by the height of the ground; it paints with that place's `marble` and `water`.
- **For rivers and rafts** (`sukhothai`): `heave(plan, x, z, time)` in `js/th/sakae-krang/wake.js` says how high the wake of a boat lifts a thing just then; `basket`, `traps`, `dipnet` (lift net), `punt` in `raft.js`.
  A cock under a basket: `animals.put()` knows no rooster by itself, `cocks()` in `js/th/sakae-krang/index.js` shows the way round it.
- **A pool painted by a place no longer opens round a swimmer** (kit, one word in `shade.js`): the lens looked through the water as if it were cloth. Falling water: `marble` in `js/th/erawan-falls/water.js`, sheets of it `falling()` in `rock.js`.
- **New: the floating houses of Uthai Thani** (`sakae-krang`, by `sukhothai`): 77 raft houses, Wat Ubosatharam, a morning market, a boat past the rafts that one rides, fish to feed.
  Rafts for other rivers: `raft(g, 0..5)`, `cages`, `pandan`, `green`, `ladder` in `js/th/sakae-krang/raft.js`. `play.tell('afloat', { id, n })` (Sa Si) and
  `play.tell('fed', { id, left })` tell stories what the player did.
- **`P.copies` are hollow unless you say `solid: true`** (parts are solid by themselves): 77 rafts one fell through, seen by nobody in the pictures. Boxes by hand: `P.bump`.
  `tools/dev/sukhothai/afloat.mjs` shows how to ask every copy whether it bears and whether one gets there.
- **Dry grass grows through paving**: give the pad `soil: 17`, or the place `ground: [{ poly, kind: 17 }]`: rock on which nothing grows.
- **`tools/test/rides.mjs` waits until the floors at a stop are there** (`P.firm`): before, whoever landed on a raft far from the middle of a place fell through.
- **A place that stands only while its street is closed to traffic**: `street: 'ratchadamnoen'` in place.js, an id of `js/traffic/closed.js`. First used by the two walking streets of Chiang Mai (`sunday-street`,
  `saturday-street`). **Monks in every crowd near a temple?** `lay: true` in place.js keeps them out of a market or a food court.
- **A floor of single boards needs a closed one under it.** The ground is asked at one point: over a gap of 14 mm one falls, for a frame, and in that frame nothing can be used. Lay an
  unseen box 2 cm below the boards, as at the landing of `sa-si`.
- **Set a krathong afloat, hire a bicycle** (Sukhothai). `js/th/sa-si/afloat.js` shows how a place sells something, puts it into the player's hands and gives them a gesture
  of the whole body (`play.use`, `purse`, `hero.points`, a new entry in `ACTS`); it is fetched by a tick only once somebody is near, so that neither the worker nor the first picture needs it.
  A thing in the hands is a `P.moves`, not a copy: copies leave a shadow of themselves in the picture when they move fast. Bicycles: `bikes(P, rows)` of
  `js/th/sukhothai-mahathat/bikes.js` makes a row of them something to hire, at any place.
- **`tools/dev/sukhothai/ride.mjs` rides along the way the interface shows**, on whatever one sits, and says where one stood still.
- **`node tools/test/skinsglsl.mjs [PLACE ...]`** (kit) really compiles the materials of every place in the browser, in the full variant, the one for Windows and the one for phones: about 20 seconds, so run it before every push that touches a `P.skin()`, js/shade/common.js or the kit. It names the place and the line, and also a uniform that a skin declares and nobody fills. In the game a place whose skin does not compile now stands there in the kit's plain look, with one line in the console, instead of vanishing.
- **Halls too dark by day?** `P.flood(colour, strength, height, 3)`: the last number lets `P.lamp()` light a hall by day, where the sky does not reach. Nothing changes for places that leave it out. First used in Phra Singh.
- **A carriage goes round the village at Lampang**, with a living pony and room for a guest (`js/th/lampang-luang/round.js`). What a place lets one ride in is now tested: `node tools/test/rides.mjs`. New in `P.rides`: `cabin.sit`, one sits down on getting on.
- **Steam, smoke and all that needs the page: `P.smoke(rows)` and `P.here((P) => import(...))`** (kit). `build()` is written down in the worker, where there is no `document`: whoever asks `typeof document` first is never called in the page, and the hot springs had no steam. What `build()` writes onto `P` (`P.rides`) arrives now wherever it is said. `node tools/test/handover.mjs [NAME]` compares what a place hands over with and without the worker (all places in about a minute): run it with `place.mjs`.
- **Black specks close to the eye far from the middle of the scene** (found by `people`): a position in float32 has steps of 2 to 4 mm at 40 km, so within 3 m of the eye `dFdx(vP)` or `fwidth(vP)` is 0 in places, the bump normal is divided by zero and the pixel turns black. Never seen at Yaowarat, always at Maeklong. Cure: a varying `vR` = position minus `uCam`, worked out in the vertex shader, and slopes from `vR`. Whoever has `dFdx(vP)` in a shader: look from 1 to 2 m at a place far from the middle.
- **A cell may have no houses, no streets or no trees**: `D.b`, `cell.cars` and the like are then undefined. Ask with `?.` (three faults of this kind in one night, one lost whole map tiles). `node tools/test/tiles.mjs 60` builds tiles from all over the country.
- **How dear is my place at its worst spot?** `node tools/dev/worst.mjs PLACE --parts` (by `ayutthaya`). Limit 500k triangles.
- **Three halts on the road to Pai**: `tha-pai` (old steel bridge, on foot), `pai-springs` (hot springs), `pai-view` (coffee, terrace, swing, village of maize). If your own hall is too dear: `node tools/dev/chiangmai/who.mjs PLACE "PART"` says which lines draw the triangles; mostly it is the images on the altar.
- **`pool` of a pad works only where the place states its `level`** (js/th/pads.js), and one swims from 1.25 m of water. `tools/dev/sukhothai/zero.mjs` says in the game which level keeps everything where it is.
- **`tools/dev/sukhothai/follow.mjs` walks a whole way in the real game**, for any place, and says where one gets stuck, how high one came and how long one was on foot or swimming:
  `play.js … "js=return (await import('/NAME/tools/dev/sukhothai/follow.mjs')).go('ID', METRES)"` (NAME: your workshop); each further call goes on from there, with `shot` in between.
  A line of your own: add `'ID': () => [[x, z], …]` in metres of the place to its `WAY`, or give the list as third word: `go('ID', 50, [[0, 9], [0, -40]])`. Start beside its first point, and say the third word again in each call that goes on.
  It does not see: a stair buried under soil can be walked just as well. Look at the pictures too.
- **The game comes after the first picture** (`frames`, js/mods.js, `LATER`): the files of online, hud, missions, animals, yipeng and transit are fetched only then, so do not import them from anything the first picture needs; what must hear of the cells from the first one on stays out of them (js/th/animals/woods.js). `init()` of these and of play runs only then. Cells that have arrived by then are not announced again: whoever listens to `hooks.cell` and its like does so where the file loads, not in `init()`. With `?still` everything is set up at once, as before. Work that nobody sees (`unseen()` in js/hooks.js) waits for the first picture too.
- **Lifts of a place can be ridden.** Say `P.rides = [{ id, label, cars, where(time, i), cabin, stops }]` (contract: top of js/th/transit/hoist.js, example: js/th/doi-suthep) and write the time of your tick into `ride.t`. For cable cars, funiculars, big wheels.
- **Whoever got on beside a door was off again at once**, in trains and boats as well: the press of "use" counted twice in that frame. Mended in js/play/index.js.
- **The whole country is finished as data** (39 million houses, 4 million roads, land of all 1,858 squares). `th-samples` is new since 00:25 UTC, 27 December: all famous places with houses that keep out of the streets, and eight ORDINARY regions of 60 x 60 km: a village among rice fields in Isan (103.4560,14.9280), Nan (100.7730,18.7770), Hat Yai (100.4740,7.0080), Khao Lak (98.2470,8.6560), Lampang Luang (99.389,18.217), route 1095 near Pai (98.60,19.33), the Khun Tan tunnel (99.27,18.47), Korat (102.09,14.97). Run `tools/dev/setup.sh NAME` again. Look at your work THERE too: most of the country looks like this, not like the famous places.
- **The live city is `bkk`, not `main`.** In your workshop `~/thai/main` is a link to your own checkout: whoever compared with `main` compared the new version with itself. Compare with http://localhost:8800/bkk/ and `render.js bkk`.
- **`tools/test/ride-page.mjs`** (by `drive`) gets into a tuk-tuk, a car, a scooter and a long-tail in the whole page and fails on any error or a missing player. It runs before every push of `thailand`; run it when you touch js/play.
- **Heights of a place.** Zero is `level` (over the sea) if the place gives one, else the land at its origin as it was before any pad. Every pad's `y` counts from that zero, a pad over
  the origin too: it shapes the land and no longer lifts or sinks the place. Until lately it did, and Doi Suthep lay 30 cm deep in its own mountain. If you once moved things up or down to
  make up for it, take that back. Keep land under a floor of your own at least 15 cm below it, or the soil comes through; the drawn land is coarser than `P.ground()`, so let a pad reach
  some 8 m past what stands on it, or give that a foundation.
- **Names on commits are the lead's job.** Keep the git settings and the lines your own session was set up with, and do not wait for the owner or ask them about it. The lead rewrites every branch once at the end, before anything goes into `main`.
- **`camera.position.y` is the height above the SEA.** Chiang Mai's streets lie at 310 m, Doi Suthep's temple at 1,050 m. Whoever means "how high above the street" asks `alt()` of js/engine.js. Found so far: blank signs, lights hung in the sky, no traffic to be heard, nothing solid. Look through your own files for a fixed number beside `camera.y`.
- **`node tools/test/hitch.mjs`** travels in real time and lists every frame whose page work takes over 33 ms, with place and time.
- **`hero.sit(ride, dt, seat, { act, t, look })`** takes a gesture (wave, wai); **`folk.scene(name, { E, N, yaw, seed })`** places a scene of people. Both in SEAMS.md.
- **`tris.mjs --drive` stood still until 22:30 UTC.** Main picture and mirror hardly change, but every shadow and "dry" figure measured with it before that is far too low: measure again with the tool of today, which says how far it went.
- **Workers can get old modules from the browser's cache** in test pages: start the browser with `--disable-http-cache` if a house will not go away.
- **Steep stairs** (over about 40 degrees): their risers count as walls. Draw them with `solid(false)` and `P.bump()` a slope, as in js/th/tiger-cave.
- **Places stand from their full `reach`** as a rough outline on the coarse land and are made again when the fine land is there. `place.mjs --loader` tests it.
- **The country's map now surrounds Bangkok** (`STRIP` in js/border.js is on): one can go out of the city in the west, the north and the south-east without a gap. Its tiles are in th-samples since 21:26 UTC; whoever set up before runs tools/dev/setup.sh NAME again.
- **tools/test/tris.mjs is new once more** (`frames`): the mirror is switched on as in play, and the worst shadow frame says what fills it. Older averages of the mirror were too low.
- **`P.file(a, b, n, { hours })`** in the kit: n people one behind the other, such as monks on their way for alms at dawn; **`P.festival(...)`**: the evening of Yi Peng with oil lamps, paper lanterns and guests (both by `chiangmai`, see Doi Suthep and Tha Phae).
- **Animals are in** (js/th/animals): dogs, cats, birds, monitors, buffalo, elephants. They keep away from goods on the pavement (`wares()` in js/mod/signs.js).
- **The ridden bus of Bangkok, tunnels, lamps of stations, balloons at dawn** are in (`transit`).
- **`P.seat([[x, y, z, turn]])` takes the height of the seat**, as all of you wrote it. The kit now takes off the 0.47 m down to the feet itself; until now everybody sat half a metre in the air. Who draws people without the kit (`people.seat`) still gives the feet.
- **What a frame costs** is counted while playing, not on a still: `node tools/test/tris.mjs "lon,lat,dist,yaw,pitch,height@hour" --drive 100`. A still draws the mirror always and all shadow maps whole, so it says about twice as much. Limit: 4 million triangles for the worst frame of a drive (main, one slice of shadow, the mirror where there is water).
- **Trees of forest and field are solid** (tools/test/wild.mjs); boulders not yet.
- **`js/th/view.html` belongs to `kit`** from now on. Five of you taught it to stream the real land, each in another way; it does all of that now (`&land=1`, `&load=`, `&empty`, `&quick` with `snap()`, `reshade()`). Send `kit` what you miss, do not change it yourself. The same for js/th/kit/place.js and pool.js: a part has no mesh of its own any more, `p.m[1][0]` throws.
- **Before "ready to merge"**: run `node tools/test/place.mjs` for one place that is not yours, too.
- **New data in `th-samples`** (430 MB): land, houses and roads of ALL famous places with corrected coasts and islands, and the strip round Bangkok. Run `tools/dev/setup.sh NAME` again. Whoever made tiles of their own puts them aside first (`git -C $HOME/thai/th stash -u`).
- **A place is a few shared buffers now** (js/th/kit/pool.js): you change nothing, more parts cost almost nothing. Near roofs throw their shadow at last: look again at halls and porches you had tuned by eye. `cast: false` still works.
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
