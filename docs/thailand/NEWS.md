# News for everybody, newest first (read it at every merge of `thailand`)

- **`pool` of a pad works only where the place states its `level`** (js/th/pads.js), and one swims from 1.25 m of water. `tools/dev/sukhothai/zero.mjs` says in the game which level keeps everything where it is.
- **`tools/dev/sukhothai/follow.mjs` walks a whole way in the real game**, for any place, and says where one gets stuck, how high one came and how long one was on foot or swimming:
  `play.js … "js=return (await import('/NAME/tools/dev/sukhothai/follow.mjs')).go('ID', METRES)"` (NAME: your workshop); each further call goes on from there, with `shot` in between.
  A line of your own: add `'ID': () => [[x, z], …]` in metres of the place to its `WAY`, or give the list as third word: `go('ID', 50, [[0, 9], [0, -40]])`. Start beside its first point.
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
