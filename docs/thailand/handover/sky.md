# sky: light and weather

The job: light and weather that make people stop and take a picture, anywhere in Thailand, from the ground. The full brief is in docs/thailand/BRIEF.md; the rules of this part are at the end of this file.

## What stands, and where
- `js/sky/index.js`: runs everything (sun, moon, haze, exposure, repainting the sky in strips). `here` says where and when: E, N, lat, lon, day, town (0 dark hills .. 1 Bangkok), floor, relief, coast, ground, high, sun, moon, full. `setHour`, `setDay`, `followClock(on)`. `relight()` turns weather and place into light; `whereabouts()` looks at the land round the eye; `raise()` hands storms and towns to the painter; `blow()` moves the clouds; `nearby()` runs every frame.
- `js/sky/almanac.js`: sun, moon with phase and the turning of the stars from latitude, longitude, day and hour. Checked against known sunrises and full moons.
- `js/sky/climate.js`: `climate(E, N, day, hour, sec)`: the weather of any place as a pure function, so all players share it: region tables by month, single storms (`stormsNear`), sheets of monsoon cloud, mist, smoke, haze, wind; `towns`, `townLight`.
- `js/sky/stars.js`, `stars-data.js` (made by tools/stars.py): 4543 real stars, how many show depends on town light and moon.
- `js/sky/mist.js`: fog in valleys, cloud on hills, rags of steam: a quarter-size march over a 72 km map of valley floors made from `land.at`.
- `js/sky/drift.js`: falling leaves, blossom, ash, fireflies round the eye, one draw call.
- `js/shade/sky.js`: SKY_FS (the painted sky, with a WIN variant that Direct3D can compile), SHAFT_FS (light in the haze), FOG_FS (haze, rain shafts of far storms, rainbow, heat shimmer, steam, moon, sun).
- `js/shade/wind.js`: one wind for all. `WIND_GLSL` gives `windAt(vec2 xz)` in metres a second; `uWind`, `uGust` are in every material made with `mat()`. In JavaScript `windAt(x, z)`. Trees use it already; nobody else does yet.
- `js/shade/rain.js`: rain round the eye, splashes, drips from roof edges, bolts, wet ground; `shelter(matrix, middle, half)` keeps a cabin dry.
- `js/mod/weather.js`: `set(kind, seconds)` with clear, haze, rain, storm, mist, smoke by hand, or `'live'`; `now`; `force` (fields that win, for stories and tests); `word()` for labels; lightning by the shared clock, thunder at distance / 343 s.
- `js/shade/common.js` (sky's lines): `uHere`, `uCells` (shade of storms on the land), cloud shadows, mirage on hot asphalt. `js/shade/post.js`, `js/mod/lens.js`: `uDeep`, the eye that adapts by day when it steps out of the dark.
- `js/ui.js`: leaving the map or the bird switches to `followClock()` and `'live'`, unless the visitor has set hour or weather by hand. The button "As it is" is in index.html and in the menu of the game.
- Tests: `tools/test/sky.mjs` (almanac, climate, storms), `tools/test/firstlight.mjs` (no number in the light may be not a number, at four places, four dates, all weathers).

## How to look at it
- `tools/dev/sky/sim.sh NAME "[{ lon, lat, up, yaw, pit, hour, day: [y, m, d] }, ...]"`: the quickest by far. The page's own sky over the real land with a software rasteriser, 5 to 40 s a view, no browser. The head of the file says everything. It also names every uniform that is not a number.
- `tools/dev/sky/look.sh`: the browser, for `js/sky/test.html` (stand-in trees made of paper squares: they are not the trees of the game), `js/sky/country.html` (real land; **never opened in a browser yet**) and the whole city (`CITY="--rain --lite"`).
- `tools/dev/sky/glsl.mjs` (5 s): do the shaders compile. For Windows: `glsl.mjs '' win`, then `windows.sh SKY_FS` (the compiler itself comes from tools/windows-shaders/run.sh, run that once). The shader of before for comparison: `git show main:js/shade/sky.js`.
- Pictures in docs/thailand/shots: `sky-browser.jpg` (test page in the browser), `sky-noon.jpg`, `sky-round6.jpg`, `sky-round7.jpg` (simulator, the last is the state of this branch).
- Dates worth a look: Milky Way 14 July 22:30 facing south; mist 26 December 7:00 from Doi Pui (98.895, 18.83); smoke 20 March; Andaman monsoon September; Samui's rain November; storms in Isan May, afternoon; full moon 2 March 2026.

## What has really been seen
In the browser, whole city (`--lite`): noon, 17.7, 18.45, 19.2 dry, rain at 18.7 and at 14; Yaowarat on foot at 18.7 in rain. Against `main`: noon alike, dusk, night and rain better. Compile time of SKY_FS on Windows, quiet machine: 2.0 s, three runs (limit 3 s); FOG_FS .75, drift .9, rain-sheen .64, all others under .3.
In the simulator: noon at five places, full moon, storms by day, at sunset and lit from the side, cloud deck lit from below, live rainbow, sea of mist, sun in valley mist, afterglow, smoke, Phuket, cloud on Doi Suthep from the plain.

## Known faults, worst first
1. Frame time: see the table under Cost; nobody has run it on a real phone or a real graphics card.
2. Compile time of SKY_FS on Windows is 2.4 s of the 3 s allowed. Measure after every change to the clouds (`windows.sh SKY_FS`, quiet machine); the next thing to slim is the Milky Way.
3. Cloud on hills is quarter size and a little soft close by; driving up into it and out above it has only been seen in the simulator.
4. Kerb streams are not built. Puddles fill and dry. Wind does not yet move grass, cloth, flags, smoke and water: their owners have to use `windAt`.
5. The live weather is relit whenever any field moves by .02; with quick wind near storms that may repaint the sky more often than needed.
6. A full-moon night in the hills is still rather dark on slopes that face away from the moon.
7. Far storm towers at dusk (18.6) are dark shapes whose feet dissolve in the haze and can look torn off.
## Decisions and dead ends
- three.js drops the filters given to WebGL3DRenderTarget: set them on `t.texture` (done in `volume()`), or the clouds are read in blocks.
- The light must never lean on something the first frame has not set. `setHour` runs before the eye has a place: a missing height made the first picture black. `firstlight.mjs` guards it.
- Clouds go by seconds since midnight times a wind that changes from day to day only. When the weather goes live they jump by tens of kilometres: the painted pictures are shifted with the jump and dissolve. Without that the sky smeared into plain white: this was the "milky noon".
- Lightning, storms and clouds never use Math.random() in live weather. An hour or weather set by hand stays with that player.
- The lamp map's alpha is height above the sea / 32. `uGrade` of `frames` is `uHere.y`.
- Rain on windscreens is drawn by `drive` from uWet and uRain; `lensDrops` is free for a helmet visor.
- Bangkok by hand keeps its old far towers and its 17 February with a young evening moon (`HOUSE_DAY`).

## Who waits for whom
- ground, roadside, kit, animals, houses: tell them about `js/shade/wind.js` (not done yet).
- drive: may call `weather.shelter()` with the cabin of the car in use (not told yet).
- sky needs from landdata: heights without gaps. Where a tile is missing the valley floor counts as 0 m and the mist lies far too low.

## The next ten steps
1. Look at the city against the old pictures: dry noon, 17.7, 19.2, rain at 18.7. Bangkok's dusk in rain must be at least as good.
2. Open country.html at Doi Pui 7:00 with mist and compare it with the simulator.
3. Measure frame time and Windows compile time, slim what is too dear, halve it for phones.
4. Eye level: rain with drips and splashes in Yaowarat, steam after it, leaves, fireflies along a klong, shimmer on Highway 2 in April.
5. A storm arriving: ten minutes of clock in pictures, from towers on the horizon to the wall, the gust, the dark, the sun behind it with a rainbow.
6. Cloud on mountains in August: driving up from Chiang Mai into the fog and out above it.
7. Lightning over the Gulf at night from a beach, with thunder after the right delay.
8. Kerb streams with the owner of the roads; wet leaves.
9. Wind for grass, flags, cloth, smoke and water with their owners.
10. Stars mirrored in a paddy; sky lanterns in the wind in November.

Postcards to aim for: (1) sea of mist from Doi Pui or Doi Inthanon at 6:50 in December, first sun on the crests, a pine near the eye; (2) Yaowarat at 18.7 in rain: steam, drips from an awning, signs in the puddles; (3) a storm over Isan at 17:30 in May: anvil in gold, rain wall, a wet road leading to it, flooded paddies mirroring it.

## Rules of this part
No banding, no flicker, no noise that crawls; cost on average no higher than before; shaders must pass Direct3D; weather a pure function of place, date and clock with the manual override; clouds at real heights; changes in js/engine.js small and in commits of their own.
