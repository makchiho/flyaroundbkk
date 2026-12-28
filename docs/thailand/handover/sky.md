# sky: light and weather

The job: light and weather that make people stop and take a picture, anywhere in Thailand, from the ground. The full brief is in docs/thailand/BRIEF.md; the rules of this part are at the end of this file.

## What stands, and where
- `js/sky/index.js`: runs everything (sun, moon, haze, exposure, repainting the sky in strips). `here` says where and when: E, N, lat, lon, day, town (0 dark hills .. 1 Bangkok), floor, relief, coast, ground, high, sun, moon, full. `setHour`, `setDay`, `followClock(on)`. `relight()` turns weather and place into light; `whereabouts()` looks at the land round the eye; `raise()` hands storms and towns to the painter; `blow()` moves the clouds; `nearby()` runs every frame.
- `js/sky/almanac.js`: sun, moon with phase and the turning of the stars from latitude, longitude, day and hour. Checked against known sunrises and full moons.
- `js/sky/climate.js`: `climate(E, N, day, hour, sec)`: the weather of any place as a pure function, so all players share it: region tables by month, single storms (`stormsNear`), sheets of monsoon cloud, mist, smoke, haze, wind; `towns`, `townLight`.
- `js/sky/stars.js`, `stars-data.js` (made by tools/stars.py): 4543 real stars, how many show depends on town light and moon.
- `js/sky/mist.js`: fog in valleys, cloud on hills, rags of steam: a quarter-size march over a 72 km map of valley floors made from `land.at`.
- `js/sky/drift.js`: falling leaves, blossom, ash, fireflies round the eye, one draw call.
- `js/shade/sky.js`: SKY_FS (the painted sky, with a WIN variant that Direct3D can compile), FAR_FS (the far storm towers, drawn first into a strip of their own and laid in by SKY_FS; a program apart so that both compile quickly), SHAFT_FS (light in the haze), FOG_FS (haze, rain shafts of far storms, rainbow, heat shimmer, steam, moon, sun).
- `js/shade/wind.js`: one wind for all. `WIND_GLSL` gives `windAt(vec2 xz)` in metres a second; `uWind`, `uGust` are in every material made with `mat()`. In JavaScript `windAt(x, z)`. Trees use it already; nobody else does yet.
- `js/shade/rain.js`: rain round the eye, splashes, drips from roof edges, bolts, wet ground; `shelter(matrix, middle, half)` keeps a cabin dry.
- `js/mod/weather.js`: `set(kind, seconds)` with clear, haze, rain, storm, mist, smoke by hand, or `'live'`; `now`; `force` (fields that win, for stories and tests); `word()` for labels; lightning by the shared clock, thunder at distance / 343 s.
- `js/shade/common.js` (sky's lines): `uHere`, `uCells` (shade of storms on the land), cloud shadows, mirage on hot asphalt. `js/shade/post.js`, `js/mod/lens.js`: `uDeep`, the eye that adapts by day when it steps out of the dark.
- `js/ui.js`: leaving the map or the bird switches to `followClock()` and `'live'`, unless the visitor has set hour or weather by hand. The button "As it is" is in index.html and in the menu of the game.
- Tests: `tools/test/sky.mjs` (almanac, climate, storms), `tools/test/firstlight.mjs` (no number in the light may be not a number, at four places, four dates, all weathers).

**A first visit** (`js/sky/welcome.js`, asked by `js/ui.js`): the opening flight is always fair; a first visit stays fair for ten minutes and
passes over within five into the shared weather. It begins at 16:30 and the clock runs on from there; "Now" gives the real hour. A mission's
own weather and clock win, a room with friends ends it at once, "As it is" too. Kept on the device: `flyaround.first`, when it began. Pictures
made with `?still` are not touched. The clearing itself is `clearUp()` in `js/sky/climate.js`. Test: `tools/test/welcome.mjs`.

**Street lamps on everything** (`lit()` in `js/shade/common.js`): out in the country the light of a street's lamps, drawn into the blue
of the wide sheet of `js/shade/cut.js`, falls on all that is lit by `lit()`: walls, roofs, trees, people, goods, ground, grass. It fades with
height, is strongest on what faces the street, and obeys `gGlow` (whoever knows its own lamps says so). The road draws its own (`gStreet = 0`).
Bangkok's old ground has none in that sheet and stays as it was. The floor of the night away from towns is `dark` in `js/sky/index.js`.

**Mist in the mountains and on ponds** (`js/sky/mist.js`): the sea of mist is measured from the valley at the feet of the eye (`valley()`),
not from the lowest land for 13 km around, so it fills at Mae Salong and Pha Sorn Kaew too, some 80 m below a low ridge. Low mist on still
water (`sheet()` in the shader, `sound()` for the map of water, `lowMist()` in `climate.js` for when): November to February, north of about
14.5 degrees, densest 5:45 to 6:45, gone by eight; cloud, rain and storms take it away. A place's own ponds count by themselves through
`P.basin()`; `P.still(x0, z0, x1, z1, y, plan)` takes an outline. It lies in the weather "clear" too, for the date the city shows is in February.

**An arriving storm** (`squall` in `relight()`, `js/sky/index.js`): under a single storm, from the first cold gust to the end of its rain, sky and
picture are darker than on a grey day; before, it grew lighter as the rain came. A good one to look at: 12 September 2026, 16:36 to 16:46,
103.4409, 14.9297, looking south-west, with `clock.time` set to 2496600 s + the seconds since 15:45. Open: small smooth white "eggs" beside
its tower at 16:31 (not the closed floor of the small clouds, that was tried); the far bank hardly vanishes in the rain. Seen as single moments;
in motion only the brightness was followed, in steps of 3 s. Where painting a sky takes long, the change to it now takes longer as well.

## How to look at it
- `tools/dev/sky/sim.sh NAME "[{ lon, lat, up, yaw, pit, hour, day: [y, m, d] }, ...]"`: the quickest by far. The page's own sky over the real land with a software rasteriser, 5 to 40 s a view, no browser. The head of the file says everything. It also names every uniform that is not a number.
- `tools/dev/sky/look.sh`: the browser, for `js/sky/test.html` (stand-in trees made of paper squares: they are not the trees of the game), `js/sky/country.html` (real land, 100 s a view) and the whole city (`CITY="--rain --lite"`).
- `tools/dev/sky/wincol.cjs` and `wincmp.sh`: all programs of a view through the compiler of Windows, two states against each other. The lamp term in
  `lit()`: 0 to 10 % (near houses, road, roadside, land, people, hero), less than the scatter. Much too slow with or without it, on a machine that
  took 1.7 to 2.5 s for SKY_FS: land and limestone 20 to 25 s, Chatuchak's stalls 80 to 90 s and the palace 23 to 32 s (both the same on `main`),
  aphiwat 11 to 20 s, the hero's cloth 14 s. In land the pattern of the fields and `lit()` take about a quarter each, no single piece takes it all.
- `tools/dev/sky/glsl.mjs` (5 s): do the shaders compile. For Windows: `glsl.mjs '' win`, then `windows.sh SKY_FS` (the compiler itself comes from tools/windows-shaders/run.sh, run that once). The shader of before for comparison: `git show main:js/shade/sky.js`.
- Pictures in docs/thailand/shots: `sky-golden.jpg` (the game itself, Bangkok from over the river, 18.1), `sky-storm-town.jpg` (country.html, a storm set by hand 12 km east of Chiang Mai, 17.6, rain over the town itself held at 0), `sky-lightning.jpg` (country.html, off Patong, a stroke set by hand 3.3 km away, depth of field off), `sky-browser.jpg` (test page in the browser), `sky-noon.jpg`, `sky-round6.jpg`, `sky-round7.jpg` (simulator, the last is the state of this branch).
- Dates worth a look: Milky Way 14 July 22:30 facing south; mist 26 December 7:00 from Doi Pui (98.895, 18.83); smoke 20 March; Andaman monsoon September; Samui's rain November; storms in Isan May, afternoon; full moon 2 March 2026.

## What has really been seen
In the browser, whole city: noon, 17.7, 18.45, 19.2 dry, rain at 18.7 and at 14; Yaowarat on foot at 18.8 in rain, with drips under the awnings. Against `main`: noon alike, dusk, night and rain better.
In the browser, country.html: Doi Pui at sunrise over the sea of mist and at sunset in cloud, Doi Suthep's cloud from Chiang Mai at 9.5, 18.0 and 18.2, storms with anvils over Korat and Thung Kula in the last sun.
Also in the browser: Bangkok at 17.7, 17.9 from high up and 19.5 beside `main`: every third of each picture within 3 % of its brightness. A storm arriving over Chiang Mai in six steps (simulator) and close by (browser), Patong in a storm at night, lightning over the sea off Patong at 17, 4, 3 and 2 km.
In the simulator: noon at five places, full moon, storms by day, at sunset and lit from the side, cloud deck lit from below, live rainbow, sea of mist, sun in valley mist, afterglow, smoke, Phuket, cloud on Doi Suthep from the plain.

## Cost
Milliseconds a pass with the software renderer (800 x 450, every pass waited for, nothing else running). Only the comparison means anything: a graphics card is a hundred times quicker and spreads the work differently.

| the city, `--lite` | `main` | this sky |
| --- | --- | --- |
| dry, noon: scene / haze / shafts | 2583 / 93 / 49 | 2650 / 92 / 48 |
| rain, dusk: scene / haze / sheen / veil | 3772 / 87 / 118 / 121 | 4130 / 95 / 120 / 123 |
| painting the sky once, dry noon | 9450 to 10033 | 12942 to 13205 |
| painting the sky once, rain | 2363 to 2501 | 2442 to 2510 |

So: dry the same as before within 3 %, in rain about 9 % more (drips and splashes), and the painted sky a third dearer on a clear day; that is spread over 60 to 150 frames, so no single frame feels it. Out in the country the mist adds about 6 % of a frame when there is any (31 for the march, 34 to 39 for laying it on), nothing otherwise. Phones march 28 steps instead of 44 and get 1800 drips instead of 6500.
After that table was made the far towers moved to a pass of their own. Painting a sky full of storms once (test page): 10550 and 11641 before, 6943 + 5031 after, so up to a tenth dearer; under a closed deck the pass is left out.
The city was measured before the last changes to mist and lens, which touch neither the scene nor the rain; the mist after them.

### Phones (`PHONE` in js/shade/common.js: coarse pointer, or `?phone=1`)
What the dots of one frame cost, in ms of the software renderer, corners taken off (`tools/dev/sky/cost.js`; a phone's settings, scene 390 x 664 shown at 780 x 1328). The same view differs by up to 15 % between runs, and by who walks past the eye. Pictures: `docs/thailand/shots/sky-phone-before-after.jpg` (left before, right after).

| | day | day, rain | night, rain | night |
| --- | --- | --- | --- | --- |
| on foot at START, before / after | 2273 / 1250 (55 %) | 4701 / 2065 (44 %) | 4050 / 2755 (68 %) | 2585 / 1550 (60 %) |
| 700 m over Siam, before / after (before the last two cuts) | 2260 / 948 (42 %) | 3210 / 2196 (68 %) | 3184 / 1983 (62 %) | 2467 / 1244 (50 %) |

| a dot of | before | now |
| --- | --- | --- |
| Bangkok's ground | big picture, two sizes of photographs and the hand-made ground, each worked out in full, one over the other | only the uppermost (`TOPMOST` in js/engine.js) |
| antialiasing, at the shown size | 21 reads | 10, and 15 once for every four dots (`AROUND_FS`) |
| the print, at the shown size | 12 reads | 5; no fringe, streak or grain |
| haze: sky / ambient shade / shafts | 14 reads / 9 reads / 18 steps | 6 / 4 / 10 |
| glow | begins at half size | begins at a quarter |
| shadow | 5 looks | 3 |
| lamps mirrored in dry streets | 8 steps | 3 |
| wet ground, for the sheen and again for every mirrored lamp | the whole reckoning each time | once (`SKIN_FS`), then 1 read |

A program with `discard` in it is run for every dot, also for those another ground hides: that alone was 290 of the 300 ms that remained after sorting the grounds. So only what lies at Bangkok's edge has it (`EDGE`). A lit or full-screen shader for phones should have none. How far a real phone follows these numbers nobody has measured.

### The stadium's program (js/lm/stadium/skin.js)
Seventeen surfaces in one program: 8.0 s with Microsoft's compiler here, any one of them alone .9 to 2.1. Now every surface is a switch (`M0` .. `M16`), and each mesh is cut into at most three parts whose programs know only their own: 2.1 to 2.7 s solid things, 2.1 to 2.9 stand and concourses, 2.3 to 2.7 crowd and seats. Same picture by day, from afar and on the evening of a match; one or two draws more. The same cut will do for any program that is a long list of `if (kind == ..)`.

## Known faults, worst first
1. Frame time has only been compared as above: nobody has run it on a real phone or a real graphics card.
2. Compile time on Windows, fastest of four: SKY_FS 1.3 s (it was 2.6), FAR_FS .7, FOG_FS 1.3, mist .3, of 3 s allowed each. The simulated numbers jump by half when the machine is busy: always take the fastest of several and compare two versions in turns.
3. Cloud on hills is quarter size and a little soft close by; driving up into it and out above it has only been seen in the simulator.
4. Kerb streams are not built. Puddles fill and dry. Wind does not yet move grass, cloth, flags, smoke and water: their owners have to use `windAt`.
5. From July to September the high veil of the monsoon lies over the anvils and flattens storms seen with the sun behind you; in April and May they stand clear.
6. The live weather is relit whenever any field moves by .02; with quick wind near storms that may repaint the sky more often than needed.
7. A full-moon night in the hills is still rather dark on slopes that face away from the moon.
8. Fireflies near Amphawa are more and brighter than before, but still sparse in a picture: ten or so in view at the height of a flash, none between two. They do not gather in trees, as they should.
9. Far storm towers at dusk (18.6) are dark shapes whose feet dissolve in the haze and can look torn off.

## Decisions and dead ends

- The grey rectangles low in the evening sky were the far towers (proved by leaving them out): `tower()` was a cylinder with a flat lid and
  a cut-off foot. Now every height leans its own way, the top is a dome, the foot dissolves, the anvil frays. It stands twice in
  `js/shade/sky.js`, for Windows and for the rest: change both.

- Small clouds were rings when seen from below: the billows are thin where a small cloud ought to be thickest. `cuLow()` in
  `js/shade/sky.js` now gives every cloud a closed floor. Tried before and worse: more cloud everywhere (cones and slabs), a blurred cloud
  map (small clouds vanish), the blurred map as a filling (clouds grow together into bands).
- Rain on mountain roads turned trunks pale and left crowns black: the spray in VEIL_FS was a level layer at the height of the eye's own
  ground. `uFlat` (`level()` in `js/shade/rain.js`) says how level the land is within 60 m; on a slope only the ground carries spray.
- `play.js` of an old workshop puts one in the wrong place far from Bangkok: run `tools/dev/setup.sh` again now and then.

- Pale, sharp shards on wet streets beside plants and people were not wrong mirror rays: `lawn()` in `js/shade/rain.js` asks the neighbourhood
  for grass, and a pot plant or a shirt answered, so its outline stayed dry. Near the eye only what lies within 9 cm of the ground may answer
  now, and people never. Left over: a small patch at the foot of some pots; a steep lawn close by may show its bare spots wet. The change to
  the mirror rays (`hid` in TRACE_FS) made no visible difference at that spot; it stays for rays that come out behind something.
- three.js drops the filters given to WebGL3DRenderTarget: set them on `t.texture` (done in `volume()`), or the clouds are read in blocks.
- The light must never lean on something the first frame has not set. `setHour` runs before the eye has a place: a missing height made the first picture black. `firstlight.mjs` guards it.
- Clouds go by seconds since midnight times a wind that changes from day to day only. When the weather goes live they jump by tens of kilometres: the painted pictures are shifted with the jump and dissolve. Without that the sky smeared into plain white: this was the "milky noon".
- Mist: a step counted with the density at its start shows bands on slopes, and noise turns them into a weave. It is summed as the mean of both ends, with a last look at the ground, and a ray that has leapt into a cloud goes back for its edge.
- A colour cut off in one channel is what made flat orange plates round a low sun: the sky pales from orange over gold, and the lens (post.js) lets colours pale above .8 at the same brightness.
- The haze over the ground takes its colour from the lowest rows of the painted sky. Seen from high up the feet of far towers stood there and were smeared over the ground as a grey box: `feet` in SKY_FS takes them out. The other grey box, a flat dark core in a storm before a low sun, is gone by letting light count less deep there.
- Dark specks at the horizon in haze were not houses: they were the lamps of the city (points.js), drawn by day with their cover but hardly any light. The cover now goes with the darkness.
- Bangkok keeps its own look: the eye that closes in neon and the paling of burnt colours are off in its frame (`home()` in lens.js).
- A stroke of lightning has 700 pieces. The channel is laid first and the branches after it, or it ends in the air. Its width and halo follow the exposure and the distance.
- country.html focuses at 60 m: far lamps, stars and bolts open into discs there. Set `dof` of the lens to 0 to judge them.
- Lightning, storms and clouds never use Math.random() in live weather. An hour or weather set by hand stays with that player.
- The lamp map's alpha is height above the sea / 32. `uGrade` of `frames` is `uHere.y`.
- Rain on windscreens is drawn by `drive` from uWet and uRain; `lensDrops` is free for a helmet visor.
- Bangkok by hand keeps its old far towers and its 17 February with a young evening moon (`HOUSE_DAY`).
- Dark nights: where no lamp is, the eye opens by `OWL`, `wild` and `owl` in `relight()` (js/sky/index.js). It is given to the light of the sky and
  not to the exposure, so headlights stay what they are and nothing pumps. Goal 35 to 45 of 255 as the mean of the lower half; measured at new
  moon at 21 h: road 1095 in rain 45, Khao Yai 39, Phu Chi Fa 39, open land on Ko Kood 36, a field in Isan 35, Cheow Lan 31; before 8 to 22. Always test at new moon
  (`setDay(HOUSE_DAY - 6)`) and at full moon: the house day has a quarter moon and hides both ends. Behind a rain deck the moon counts for
  nothing. Under stars the light is for the ground alone: the dome (`uDark`) and the film curve stay as they were, or the sky turns grey blue
  and the Milky Way drowns; `uRim` is a faint glimmer in the lowest ten degrees. Among the lamps of a place the eye closes again (`amid()` in
  js/th/lamplight.js), or a terrace with a string of lamps turns cold. Water shows the sky, so a lake stays darker (30). `uRods` in post.js takes colour out of what is dim and turns it blue; without it such a night looks like a grey evening.
- Tar by lamplight was as pale as sand for two reasons: the lamps' colour came back at full strength (eyes adapt to it) and the mirrored lamps
  (`lampGlint`) lay over all of it. Both in js/shade/road.js. From far off a street still glows as a line.
- The low sun: its disc is a multiple of the sky round it in every channel (`heavens()`), or the film curve makes it a dark spot in the haze.
- Mist needs sixteen frames to lose its grain. After a jump `stepMist` takes several looks in one frame (8, 4, 2) and averages them.
- Fog at dawn swings between thin (most mornings) and thick (about one in three) by `still` in climate.js; Bangkok itself stays thin.
- Pockets of damp air: `js/sky/damp.js`, asked for by `P.damp()` of a place. Judged at Erawan's fourth pool at 8.5 h
  (`P.damp(28, 21, -112, 17, 10)`): shafts through the leaves on to the water, best with the sun ahead and to one side. Keep a pocket below the
  crowns, or the haze in front of the leaves turns flat. Not seen yet: inside a hall, more than one pocket at once, its cost on a real card.
- Dark squares on a wet lane were the foot of a green wall: `lawn()` (js/shade/rain.js) took its lowest 9 cm for grass and left copies of it dry.
  It now asks a second height a little further up the picture, which climbs on a wall and stays on a lawn.
- `shadow()`, `cloudSh()` and `lit()` (js/shade/common.js) are laid out for Microsoft's compiler: one way through, places worked out first, one
  look at the sky for the mirror and the mirage. Do not put loops or early returns back. A land program fell from about 10.7 to 9 s on a slow
  machine (runs scatter by a third). The mirage itself has not been seen in a picture since: on the road tried it showed neither before nor after.
- Microsoft's compiler: its time grows faster than the size of a program, so several small ones beat one big one. Long `else if` chains (forty and
  more) run out of memory: four chains with a counter instead (js/th/transit/skin.js). Clothes are drawn in four sorts (`sortOf()`, close.js).
  tools/test/shaders.mjs reports shaders as missed when the machine is busy: run it alone before believing that.

## Who waits for whom
- ground, roadside, kit, animals, houses: tell them about `js/shade/wind.js` (not done yet).
- drive: may call `weather.shelter()` with the cabin of the car in use (not told yet).
- sky needs from landdata: heights without gaps. Where a tile is missing the valley floor counts as 0 m and the mist lies far too low.

## The next steps
1. A real graphics card and a real phone: frame time, and the first minute of a rain.
2. A storm arriving in the browser over ten real minutes, with gust and wall; the steps have only been looked at one by one.
3. Driving up from Chiang Mai into the August cloud and out above it.
4. Fireflies gathered in the trees along the klong at Amphawa, shimmer on Highway 2 in April.
5. The sound of it: thunder after the right delay has not been listened to.
6. Kerb streams with the owner of the roads; wet leaves.
7. Wind for grass, flags, cloth, smoke and water with their owners.
8. Stars mirrored in a paddy; sky lanterns in the wind in November.

How the postcards were made: `sky-1.jpg` country.html, Doi Pui, 26 December 7.0, yaw 105; `sky-2.jpg` play.js on foot in Yaowarat, 18.8, rain; `sky-3.jpg` country.html, 103.70 / 15.52, 14 May 18.3, yaw 358, two storms set by hand. Trees need a first view and twelve seconds of waiting; put another hour between two views of one place, or the sky stays at its middle size.

## Rules of this part
No banding, no flicker, no noise that crawls; cost on average no higher than before; shaders must pass Direct3D; weather a pure function of place, date and clock with the manual override; clouds at real heights; changes in js/engine.js small and in commits of their own.

### The favourite picture (surf, 26 December), light of the signs, a street's end
- `docs/thailand/fast/surf.jpg`: that day, before this repair, after it. Two things had taken its depth. (1) The far towers had been given lumps so strong that holes went through their
  heart, and light came through a cloud that stands before the sun. Lumps now shape the rim only (`tower()` in js/shade/sky.js, two copies: keep them alike). (2) `uPale` (js/mod/lens.js)
  turned all bright colours white by day; it is only for a sun near the horizon. From a height of 0.3 (sine) it is off, below 0.17 fully on, or a face in the evening sun turns orange.
- Siam's map of light (js/hero/glow.js) waited until every block stood. A weak phone does not build those beyond 1500 m, so from the edge of the district it could have none all night.
  Now it is made from the blocks that stand once no nearer one is to come (`beyond()` in js/hooks.js), and again when more have come. `hero.kits` also holds places that are not Siam's
  (Silom, Asok): only those with `at` count.
- On phones only the outline of the hand-made ground keeps the city's streets out (stencil 32), not the ground itself: the underside of a bridge reaches 5 m over the outline.
- The water's mirror is drawn with left and right exchanged and read so (js/shade/mirror.js, js/shade/water.js); no material changes its side.

### Light while playing (28 December; what was played: `docs/thailand/play/sky.md`)
- `lightAt(h)` (js/sky/index.js) relights between two told hours without repainting: the sun of a scene moves with it in every picture.
- Under rain clouds the exposure opens before sunset, so that no dusk is darker than its night. `tools/test/firstlight.mjs` checks this, and that dawn and dusk have no steps.
- `js/hero/flush.js`: walls of hand-made houses that lie in one plane get a rank, and the shader pushes the hinder one back in depth only. Test: `tools/test/flush.mjs`.
- After a cut the map of roofs is drawn at once (`lookUp`, js/shade/rain.js), or it rains indoors.
- By day the lamp of a scene is a white board: a share of the sky's light (js/play/missions/world.js).
- Open: about 58 of the 101 scenes in the list have not been looked at for their light.
