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
- `tools/dev/sky/look.sh`: the browser, for `js/sky/test.html` (stand-in trees made of paper squares: they are not the trees of the game), `js/sky/country.html` (real land, 100 s a view) and the whole city (`CITY="--rain --lite"`).
- `tools/dev/sky/glsl.mjs` (5 s): do the shaders compile. For Windows: `glsl.mjs '' win`, then `windows.sh SKY_FS` (the compiler itself comes from tools/windows-shaders/run.sh, run that once). The shader of before for comparison: `git show main:js/shade/sky.js`.
- Pictures in docs/thailand/shots: `sky-browser.jpg` (test page in the browser), `sky-noon.jpg`, `sky-round6.jpg`, `sky-round7.jpg` (simulator, the last is the state of this branch).
- Dates worth a look: Milky Way 14 July 22:30 facing south; mist 26 December 7:00 from Doi Pui (98.895, 18.83); smoke 20 March; Andaman monsoon September; Samui's rain November; storms in Isan May, afternoon; full moon 2 March 2026.

## What has really been seen
In the browser, whole city: noon, 17.7, 18.45, 19.2 dry, rain at 18.7 and at 14; Yaowarat on foot at 18.8 in rain, with drips under the awnings. Against `main`: noon alike, dusk, night and rain better.
In the browser, country.html: Doi Pui at sunrise over the sea of mist and at sunset in cloud, Doi Suthep's cloud from Chiang Mai at 9.5, 18.0 and 18.2, storms with anvils over Korat and Thung Kula in the last sun.
In the simulator: noon at five places, full moon, storms by day, at sunset and lit from the side, cloud deck lit from below, live rainbow, sea of mist, sun in valley mist, afterglow, smoke, Phuket, cloud on Doi Suthep from the plain.

## Cost
Milliseconds a pass with the software renderer (800 x 450, every pass waited for, nothing else running). Only the comparison means anything: a graphics card is a hundred times quicker and spreads the work differently.

| the city, `--lite` | `main` | this sky |
| --- | --- | --- |
| dry, noon: scene / haze / shafts | 2583 / 93 / 49 | 2650 / 92 / 48 |
| rain, dusk: scene / haze / sheen / veil | 3772 / 87 / 118 / 121 | 4130 / 95 / 120 / 123 |
| painting the sky once, dry noon | 9450 to 10033 | 12942 to 13205 |
| painting the sky once, rain | 2363 to 2501 | 2442 to 2510 |

So: dry the same as before within 3 %, in rain about 9 % more (drips and splashes), and the painted sky a third dearer on a clear day; that is spread over 60 to 150 frames, so no single frame feels it. Out in the country the mist adds about 6 % of a frame when there is any (28 for the march, 34 for laying it on), nothing otherwise. Phones march 28 steps instead of 44 and get 1800 drips instead of 6500.
The mist was measured before its march was rewritten (two looks at the hem of a cloud, nine points instead of four when it is laid on): measure it again.

## Known faults, worst first
1. Frame time has only been compared as above: nobody has run it on a real phone or a real graphics card.
2. Compile time of SKY_FS on Windows is 2.4 to 2.7 s of the 3 s allowed (FOG_FS 1.3, mist .3); a busy machine shows up to 4, so time two versions in turns. Cumulus takes about .7 of it, the wet deck .5, the Milky Way .1 to .2. Measure after every change to the clouds (`windows.sh SKY_FS`, quiet machine).
3. Cloud on hills is quarter size and a little soft close by; driving up into it and out above it has only been seen in the simulator.
4. Kerb streams are not built. Puddles fill and dry. Wind does not yet move grass, cloth, flags, smoke and water: their owners have to use `windAt`.
5. From July to September the high veil of the monsoon lies over the anvils and flattens storms seen with the sun behind you; in April and May they stand clear.
6. The live weather is relit whenever any field moves by .02; with quick wind near storms that may repaint the sky more often than needed.
7. A full-moon night in the hills is still rather dark on slopes that face away from the moon.
8. Far storm towers at dusk (18.6) are dark shapes whose feet dissolve in the haze and can look torn off.

## Decisions and dead ends
- three.js drops the filters given to WebGL3DRenderTarget: set them on `t.texture` (done in `volume()`), or the clouds are read in blocks.
- The light must never lean on something the first frame has not set. `setHour` runs before the eye has a place: a missing height made the first picture black. `firstlight.mjs` guards it.
- Clouds go by seconds since midnight times a wind that changes from day to day only. When the weather goes live they jump by tens of kilometres: the painted pictures are shifted with the jump and dissolve. Without that the sky smeared into plain white: this was the "milky noon".
- Mist: a step counted with the density at its start shows bands on slopes, and noise turns them into a weave. It is summed as the mean of both ends, with a last look at the ground, and a ray that has leapt into a cloud goes back for its edge.
- A colour cut off in one channel is what made flat orange plates round a low sun: the sky pales from orange over gold, and the lens (post.js) lets colours pale above .8 at the same brightness.
- Lightning, storms and clouds never use Math.random() in live weather. An hour or weather set by hand stays with that player.
- The lamp map's alpha is height above the sea / 32. `uGrade` of `frames` is `uHere.y`.
- Rain on windscreens is drawn by `drive` from uWet and uRain; `lensDrops` is free for a helmet visor.
- Bangkok by hand keeps its old far towers and its 17 February with a young evening moon (`HOUSE_DAY`).

## Who waits for whom
- ground, roadside, kit, animals, houses: tell them about `js/shade/wind.js` (not done yet).
- drive: may call `weather.shelter()` with the cabin of the car in use (not told yet).
- sky needs from landdata: heights without gaps. Where a tile is missing the valley floor counts as 0 m and the mist lies far too low.

## The next steps
1. A real graphics card and a real phone: frame time, and the first minute of a rain.
2. A storm arriving: ten minutes of clock in pictures, from towers on the horizon to the wall, the gust, the dark, the sun behind it with a rainbow.
3. Driving up from Chiang Mai into the August cloud and out above it.
4. Fireflies along the klong at Amphawa (they show from a town light of .7 down; never seen in the browser), shimmer on Highway 2 in April.
5. Lightning over the Gulf at night from a beach, with thunder after the right delay.
6. Kerb streams with the owner of the roads; wet leaves.
7. Wind for grass, flags, cloth, smoke and water with their owners.
8. Stars mirrored in a paddy; sky lanterns in the wind in November.

How the postcards were made: `sky-1.jpg` country.html, Doi Pui, 26 December 7.0, yaw 105; `sky-2.jpg` play.js on foot in Yaowarat, 18.8, rain; `sky-3.jpg` country.html, 103.70 / 15.52, 14 May 18.3, yaw 358, two storms set by hand. Trees need a first view and twelve seconds of waiting; put another hour between two views of one place, or the sky stays at its middle size.

## Rules of this part
No banding, no flicker, no noise that crawls; cost on average no higher than before; shaders must pass Direct3D; weather a pure function of place, date and clock with the manual override; clouds at real heights; changes in js/engine.js small and in commits of their own.
