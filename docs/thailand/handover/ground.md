# ground: the land you see and stand on

State of `js/land/*` (without files.js, mapfiles.js, netfiles.js, frame.js) and `js/shade/land*.js`. Read this first, keep it true.

## In one paragraph
Heights, colours and kinds of ground for the whole country stream into windows round the eye; a quadtree of squares is drawn from them, with
photographed grounds, grass, rice, stones, trees, distant woods and a sea on top. The measure is in `docs/thailand/shots/ground-1.jpg` (flooded fields
at sunset), `-2` (Patong by night), `-3` (the surf at one's feet): full quality, 1600 x 900, from the land's test page, not from the whole game.

## What stands, and where
- `js/land/height.js`: the height of any place in country metres, without three.js, for page, workers and Node: `need` (fetch), `sample(E, N, step)`
  (fills `S`: water, near, shore, field), `at`, `kind`, `isSea`, `distant`. Bunds, beaches, river banks, gullies, upright limestone walls are made here.
- `js/land/index.js`: `land.at/normal/water/kind/ready` for everybody, the five height windows, GLSL `landW`, `landH`, `landR`.
- `js/land/windows.js`, `stream.js`, `worker.js`: the windows, what is asked for next, the answers (2 ms a frame), the uploads.
- `js/land/cover.js`, `paint.js`, `fields.js`, `built.js`, `sources.js`: kinds and colours; fields with their stage; roads and houses that keep plants off.
- `js/land/quadtree.js`, `show.js`: which squares, how fine (K); the ground, its three shadow casters, what is called once a frame.
- `js/land/squares.js`, `coarse.js`: the meshes. A square is drawn whole with few corners in its middle, or by its quarters, each as fine as it needs;
  every mesh keeps all corners of its rim, so any two fit and no crack can open. `coarse.js` measures what a coarser one would lose against the real
  ground (shores, roads and yards each have their own limit) a few rows a frame; until then a square is fine. Under a road the ground is a hand lower,
  but only on rims and in full meshes: in a coarse one such a corner would pull too much down. `iP.w` in LAND_VS and SEA_VS says which part is drawn.
  The sea's skin goes by quarters too, only where there is water. `relief()` returns the same array until `changes` (js/land/index.js) counts on:
  whoever changes heights or road beds must count there. Look with `tools/dev/ground/tris.cjs`; test: `tools/test/squares.mjs`.
  `shades()` there says whether a square can throw a shadow at all: only then does it go into the shadow maps (caster() in show.js). Do not give those
  maps coarser meshes: in the mountains that moves the shadows by metres (docs/thailand/fast/ground.md).
- `js/land/plants.js`, `stones.js`, `ring.js`: grass, rice and crops in four rings to 260 m; stones in two. `boulders.js`: the big ones, set out on the
  processor for the picture and for js/play/solid.js alike; at most 900 are drawn, tools/test/boulders.mjs watches that.
- `js/land/woods.js`, `forest.js`: single trees by kind of ground to about 1 km (rubber and oil palm in lines, coconuts leaning over beaches,
  yard trees in villages); crowns set out by the graphics card to 8.5 km.
- `js/land/sea.js`: the skin of sea, lakes and rivers. `js/land/soil.js`: the photographed grounds, colour of earth and sand by region.
- `js/shade/land.js` ground, `land-soil.js` which soil lies where, `land-plants.js`, `land-stones.js`, `land-forest.js`, `land-water.js`;
  `js/shade/lotus.js` the red lilies of Kumphawapi (made by `isan`, hooked into the water here).
- `th/soil.webp`, `th/soils.webp` (phones): packed by `tools/soil.py` from CC0 photographs of Poly Haven, credited in index.html.

## How to look at it
- `tools/dev/ground/open.sh`, then `tools/dev/ground/see.sh NAME "{E:-243071,N:-646545,up:1.7,yaw:20,pit:-4,h:16,n:3}" ...` -> `~/thai/shots/NAME.png`.
  The page stays open and takes changed texts of `js/shade/` before every job: 10 to 20 s a view after 40 to 80 s for the first. Everything else
  needs `see.sh -r`. `w:'rain'`, `'mist'`, `'haze'`; `fov:7` looks through a telescope. `LITE=0 W=1600 H=900 open.sh` for full quality.
- `tools/dev/ground/step.js`: what fewer triangles change in the picture, to the dot (everything else stands still). Look at `eye` and `light` first: they prove
  that it sees anything. `tools/dev/ground/peak.cjs`: the highest moment in memory while a phone arrives, several checkouts in turns.
- **`GAME=lon,lat open.sh`** holds the whole game open there, with the same views: roads cut into the hills, houses, cars. **The land alone has no road
  cuttings**: hills bury mountain roads there, and only there.
- **Before every push that touches land, sea or sand: `tools/dev/ground/favourites.sh`**, and look: surf, fields at sunset, road 1004, kept left, new right.
  The surf had got worse unseen for two days. `clip.sh` makes a film; `fetched.cjs` counts what a phone fetches after a jump.
- Black or blinking bits: let the shader say it. Replace its last line on the open page (a view can be any js) by one that paints isnan().
- By hand: `js/land/test.html?live&at=98.95,18.8&up=2`. `shot.sh` is the older, slower way.
- `node tools/dev/ground/glsl.mjs`: compiles all shaders of this part in two seconds (needs `glslang-tools`). Run it after every change of a shader.
- `node tools/test/bays.mjs` (water where a place cuts the land below the sea), `node tools/dev/ground/parcels.cjs` (GLSL fields = `field()`; run it when
  either changes).
- `node tools/test/land.mjs` (heights on page = heights of the function; squares without gaps), `node tools/test/landpage.mjs` (sets the land up without
  a browser, laptop and phone, and finds uniforms nobody sets), `tools/dev/links.sh`.
- `tools/dev/ground/find.mjs A B kind...` (where a kind of ground lies), `probe.mjs E,N` (heights round a place), `villages.mjs` (yard trees),
  `fly.mjs` (triangles and time of real places in Node).
- Places (E, N): coast north of Phuket -244750, -607100; Patong's sand -243034, -646597; rubber -231784, -609761; oil palm -243620, -593471; mangrove
  -226276, -607300; paddies near Chiang Mai -166276, 566295; jungle -178932, 550239; Suthep -176564, 560029; karst -194934, -598067 and -198215, -609980.

## Really seen
Land alone, software rendering, brightness as in the game:
- Patong at 1.7 m by day and night, from 120 m; the surf; coast north of Phuket; rubber; karst wall; jungle of Suthep.
- Paddies near Chiang Mai at 9 h, sunset, in rain, from the air; Chiang Mai from Doi Suthep, and a sea of mist below it at sunrise (`w:'mist'`).
- `shots/ground-regions.jpg`: the lily lake at 7.6 h on its real tile, oil palms, ridges in haze, Isan's fields, mangrove from the air, jungle floor.
- Isan by day, evening and dawn, from 1.7 m and 60 m: red earth, cane, sugar palms. The Mekong (0_37) at evening from 250 m.
Whole game (lite): road 1004 to Doi Suthep on foot, Patong, all four edges of old Bangkok (`shots/ground-bangkok-edge.jpg`), the Gulf across the border.

Also in the whole game (lite): the forest floor at Doi Suthep (`shots/ground-forest-foot.jpg`), Lumphini, Phimai, the Mekong at Sop Ruak from 3 m to
2500 m, the bridge at Kwai, Chiang Mai's moat, Chaiwatthanaram, Promthep, Ko Tapu's neighbours, Phi Phi from 2.5 and 7 km.
After that: Phanom Rung's plain up to 1500 m, Isan's stubble, flooded and ploughed fields on foot (`shots/ground-stubble.jpg`), Nan's lawns, Maya Bay,
the pier of Phi Phi, Inthanon's chedis, Promthep's shore, Khao Lak's beach.

## Never seen
Erawan and Sam Yot after the change of leaves. Houses and piers on high river banks other than at Kwai and Sop Ruak: the banks are flatter now.
Southern hills, a phone, Windows, a real graphics card, a long drive or flight.

## Known faults and doubts, worst first
1. Bangkok's outskirts (js/shade/ground.js, more than about 22 km from the centre) draw the country's fields: `js/shade/parcels.js` is `field()` once more
   in GLSL, the photograph says what grows. Drawn only: no bunds raised, no blades, so on foot a field there is a flat carpet. In the last 400 m
   the two grounds change places in patches (`frames`' blend); the parcels are the same on both sides, their crops are not.
2. No frame time on a graphics card is known. `tris.mjs` in flight: 390 to 470 k triangles for the whole game. On foot on road 1004 a still has 1.1 to
   1.2 million (`lite`), the flooded fields 2.5 million at full quality, shadows and mirror included. Limit of the lead: 4 million.
   `F=1 P=2 fly.mjs`, paddies: ground 410 k, plants 569 k, crowns 254 k; `draw()` 1.9 ms, `follow()` 0.4 ms of processor time.
3. In rain and mist the first metres of a stubble field look washed out.
4. Bamboo far off shows its stems as a yellow stump under a green ball.
5. (Done: hairline cracks between squares; every mesh now keeps its whole rim.)
6. Grass still sways by its own formula, not by the shared wind of `js/shade/wind.js`.
7. Mangroves: mud in the shade is still bluish. Their ground is pressed down to the tide (`tidal()` in height.js) tile by tile, so where a mangrove's
   edge meets the border of a tile there can be a step.
8. Of the list of `eyes`: pale far woods not begun. Leaves within 34 m of the eye (`sprays()` in
   js/shade/tree.js) cost two more reads a dot; no time known. Some thin river banks still show a hairline of light at 12 degrees zoom.
   `levelled()` (places' pads on the far land) is tested by numbers (bays.mjs) and looked at from Phi Phi only.
9. Cliffs use this part's own rock, not `karstWall()` of `andaman`; not compared.

10. Fields beyond the near cover (from about 600 m) are worked out for every dot by `parcel()`: 18 hashes and more. Its price on a card is not known.
11. `crowns()` in height.js works across tile edges now; measured by numbers, not looked at there.

12. Terraces: only the finest table (1.2 m, some 300 m round the eye) has the steps in its heights. The next one keeps the smooth slope and land.js draws treads,
    walls and level water by the pixel from the height (`terr`), with the same line for `stair()` as height.js: change both. Seen above Mae Chaem from 60 m.
14. Limestone hills that the height filter had cut down (docs/thailand/lost-hills.md) are given back by a patch: see "Hills given back". They come back as wooded cones; bare rock faces show only where the ground gets steep enough, mostly by the sea.
13. The high bank behind the beach at Khao Lak is 16 m in the survey; whether tree tops are in it is not known.

14. From far off a thin greenish line still crosses the Gulf at Bangkok's border (country metres 7586, -13730, 900 m up, looking 180, fov 15; or 9000, -27370, 532 m up). From near it is gone.

## Decisions, and roads not to walk again

- **Since 28 December the one by the sea is three**: COAST, PRINTS (`TROD`: the player's footprints, only squares within 26 m of the eye) and DEEP (`DIVING`:
  the bed as a diver sees it, only with the eye less than a metre above the sea); `ELSE` in js/land/show.js says what stands in until one has come.
  `soilOf()` and `sward()` read tables instead of a chain of else-if. Windows, before rain, single runs that scatter by a tenth: far 3.4 s, plains 3.4, hills 4.4,
  coast 4.8 (was 6.0), footprints 5.9, diving 5.1. Still over 3. What the rest goes by (one part taken out at a time, plains): all that shows only
  near the eye 1.6, the sky and hills mirrored in flooded fields 0.6, the ragged end of a beach 0.4; in the far one the parcels of fields 1.1, the bed 0.8; by the coast
  the walls of rock 0.7. `lit()` alone is 0.25. No gain: integer division, the branch round the near part, hashing four corners at once in `parcel()`, fewer footprints,
  constant tables or uniforms (the same). A program for level beaches: nearly every beach has a steep square, so it was one more to wait for.
- **Near the eye there are three programs since then**: PLAIN (`DRY` and `GENTLE`: no sea near, no steep land), SLOPE (`DRY`) and WHOLE; `needs()`
  in js/land/show.js says which a square takes, and each is made when the first square asks. What stands inside `#ifndef DRY` or `#ifndef GENTLE` must
  come to nothing on the squares that leave it out, or their edges show. Bit 4 of a level's `wet`: a water level is known. Until the first rain all are
  made with `UNSOAKED` (js/shade/common.js leaves out `soak()`); then the wet ones are built beside them and take over one by one, and stay.
  Windows, before rain: far 3.7 s, plains 3.7, hills 4.7, coast 6.9; with rain 4.6, 4.9, 5.7, 7.7. Half of each is `lit()`. The next lines are older.
- **The ground has two programs** (`FAR` in js/shade/land.js, `sheets` in js/land/show.js): one for squares wholly beyond 260 m, one for near the eye. The
  far one is ready first and draws everything until the other is there. Whoever adds something that only shows near the eye puts it inside `#ifndef FAR`; what
  is for land beyond the finest table of kinds goes inside `#ifdef FAR`. Milliseconds in Microsoft's compiler (wine, tools/dev/sky/wincol.cjs and
  win*.sh): 13500 before, now 4100 far and 7300 near; the fine sheet of rock 12600, now about 6700
  (runs scatter by a tenth), but only within 9 km of a place with `relief` (Sam Phan Bok), nowhere else. Wanted: far 4500, met; near the eye there is no
  such number yet. Leaving fields, village, mangroves and sea out of the sheet's program gained nothing. What it goes by is the amount of code:
  loops the compiler cannot write out (a limit from a uniform) saved nothing, and a loop round a big block doubled the time. `shadow()` called twice was 4 s
  (now once: `gSun` keeps it), two searches for blocks in `parcel()` 2 s; near the eye each feature (broom, edge of the sand, beach, footprints) is 0.5 to 1 s. Next
  would be a third program for squares by the sea (5200 for the rest). Seven views and four more, drawn with both versions and time standing still: no dot
  differs by more than between two drawings with the same version.
- **Roads by the sea** are laid on `even()`, which now has the rules of the shore as `sample()` has them, and lies 1.2 m above the sea at least.
  `node tools/dev/ground/causeways.mjs` counts over all coasts what stands more than 6 m above the ground on both sides: 21 km before, 0.11 km now.
- The heights count woods as ground. Behind a beach `crowns()` takes that away; farther inland nobody does, so the edge of a wood can be a bank.
- They count roofs and rows of trees by the sea too: Nathon lay 30 m up on a wall, Ko Samet's guest houses on tree tops (13 m, now 5). `towns()` and
  `waterfront()` lay a ramp from the shore to the low ground 90 m and more behind it, in towns only. The sums of a tile reach beyond its edge and are
  added up in the question, so there is no seam. A hill is spared: ground that rises inland (40-110 m
  from the shore against 150-260 m) or stands clearly above the ground by the shore, unless it is no higher than trees (14 to 28 m, for Ko Samet). Of 6400 places in towns 60 m from the sea 487 are still higher than 8 m (1030 before); most lie on real
  slopes, not looked at one by one. Whatever `sample()` takes off by the sea `even()` must take off as well, or roads hang in the air (worker.mjs).
- Colour of the rock by region: `earthAt()` in soil.js sets `uStone` (limestone, sandstone on the plateau, granite by `graniteAt()`); a place names its
  own with `rock: { tint: 0xae9c7e, r: 400 }` in place.js (then `node tools/places.mjs`). Seen: Phuket, Three Whales, Erawan. Not yet used by any place.
  Never measure along a wall by its direction times a map position: every bend becomes a contour line. Read along both axes, mix what is seen.
- Surf by the room it has: js/land/swell.js counts of 12 directions those with 2300 m of open sea (0-1: a hand's breadth, 4 and more: a coast), one a
  frame; fresh water (kind 24, known 600 m round the eye) never has any. Cliffs a place has built are not in the ground: `calm: 300` in place.js (Maya
  Bay); Chalong stands by name in sea.js. One number for the whole picture, by the eye. Test: tools/test/swell.mjs.
  The swell comes in groups with wandering crests (`surge()`): even waves crossed in a lattice of patches.
- Rice by the calendar: from July to October `rice()` (js/land/rice.js, once in JS and once in GLSL: change both) sets how far a paddy has come, by the
  month of js/play/online/clock.js, the real one; else the satellite's picture does. Other crops do not follow yet. To see a month:
  replace `clock.date` in the page.
- Green in the rains: `greenness()` (js/land/rains.js) says from the wetness of the last two months (js/sky/climate.js) how green the land round the eye is,
  0 to 1; `rained()` in js/land/cover.js turns the picture's dry colours by it, by kind of ground. One number for the whole picture, by the eye.
- `heap()` in boulders.js: large blocks at the foot of capes and in the shallows, washed dark below; drawn to 230 m, beyond 150 m only those over 1 m.
- `foot()` in paint.js: where the ground rises steeply out of the open sea its foot is bare rock, 8 to 22 m, sand only in coves. Trees do not know of it.
- Slopes of loose ground are limited (`lean` in land.js), or dents in sand turn blue-black.
- The sea within 700 m outside Bangkok's border has the level of the city's river (-1.6 m); land-water.js tells it from a river by its depth.
- `GRANITE` (height.js): tiles without limestone walls: Ko Tao, Pha Ngan, Samui, Phuket. The Similan islands have no fine tile, so nothing can be set there.
- High ground behind sand comes down to the sea as a slope (`bank()`): half levelled it was a wall of spikes in the surf.
- The bed of the sea has one rule near and far (`sea_`, `meadow()`); two rules drew a straight line through the water 150 m out.
- Heights are baked in the worker and read by the same steps in JavaScript and GLSL. Never add a height in only one of the two.
- Limestone from the 30 m survey looks like cones; `upright()` pushes heights to foot or top. Modelled rock belongs to `andaman`, hung before my cliffs.
- Bangkok's water is drawn through a stencil that the land clears. The land's bed must not be drawn where one looks at it through that water
  (`thru` in js/shade/land.js), or a green strip lies along the border at sea.
- The land throws a shadow only where its height is known and it is steep enough; hills in the shadow maps have every other corner.
- Pale patches where no water is have had four causes, one by one: the foot of a bank marked as river, a paddy or a lake of the coarse map on a slope
  (only level ground mirrors now), and the sea's own sheet climbing a cliff (`vDry` in land-water.js). Hide one mesh at a time before you guess.
- Rivers' banks are slopes (`bank()` in height.js), about 30 degrees; the sea keeps its cliffs. Fresh water lies on dark mud.
- Undergrowth is cut out of its strip dot by dot (`vLf` in land-plants.js): leaf, fern, or blade.
- No footpaths from noise: they looked like veins. A path needs two ends.
- A uniform that is missing is silently 0. That switched hills' shadows off and stopped phones from starting; landpage.mjs now catches it.
- The test page must change frames with `E.shift()`, never by writing `O`. Deep sea squares (`wet === 1`) skip their bed: nothing shows below 25 m.
- What is asked for with `qn` (from `uNear`, always small numbers) must repeat in 480 m: use it for all that is seen at one's feet, and take slopes from
  `vR`, never from `vP`: at some thousand metres a float's step is as wide as a dot, and sand breaks into squares. js/land/patch.js has its own copy of `vR`.
- A picture magnified gives a jump of light at each of its dots; `rounded()` in land-soil.js cures it, for fine pictures only (coarse ones turn to squares).
- Sand ends some three metres above the sea (`behind()` in height.js): scrub, then wood. It changes the kind only; the shape goes by what the map said.
- Reeds stand in stretches at the foot of fresh water's banks (`reeds()` in paint.js, kind 10 in the near table only). A place whose `clear` outline reaches the water has none there, unless it says `grass: true`.
- `see.sh` without `-r` does not change the finer sheet of rock at Sam Phan Bok: js/land/patch.js copies the text of land.js when the page starts. A test there needs `-r`, or it shows the old picture and one believes it.
- The faint dotted lines on that rock come from the relief (`H` in land.js). They show at three times the size (fov 18), not at the normal view; fading the wall pictures' share of `H` did not remove them.
- The photographs of stone have burnt-out lichen; `soilTex()` turns it into pale spots.
- A field leaves the ground by at most 0.4 m; on a slope it is parted into terraces (`paddies()`); edges.mjs keeps watch near Pai.
- Brown stripes in the sea at Pattaya were the plate round Bangkok (`ground()` in js/engine.js), 60 km wider than the city and at height 0. `besideOld()` ends it at the border now. If something will not change its colour with land.js, it is not the land.
- The first seconds: `tools/dev/ground/late.cjs` holds the land's files back and shows what one sees until they come. `uStand` says how far round the eye the coarsest tables are there. Up to 15 km from Bangkok the plate stands in for the rest, further out it is deep sea.
- Rivers and canals in reach of the tide stand as low as the sea, so their level does not tell them from it. The water asks the table of the ground (24, `inland()` in js/shade/land-water.js), the bed asks the near table for the kind of water (second number, `waterKind` * 40), and sand on their banks becomes grass or mud (`silty()` in js/land/paint.js). Paknam's water is Bangkok's own.
- Woods in the mirror (`hillsIn()`) were tried and taken out: six more reads, and no picture showed a gain.
- `new THREE.Vector4()` has w = 1. A uniform whose w means "it is here" was on everywhere that way, and tore whole triangles out of the shallow sea.
- Where no fine tile is, `sample()` answers from the coarse table, with the pads of the places.
- The ground must have the same height whoever asks, in whatever order: never average two tiles, never keep what the first question found, never cut a
  reach off at a tile's edge (`join()`, `paddies()`, `gullies()` in height.js did). `node tools/test/edges.mjs` looks for steps between tiles.
- The far parcels cost a few hundredths of a frame in software (1.25 s with and without); an array for the block centres made them half as slow again.
- Villages: `NEAR` in built.js (17 m round a house) turns wood and scrub into village ground, or jungle grew between the houses; the fourth number of the table
  says for kind 6 how well it is swept (`swept` in land.js: bare earth, single leaves). The trees stay: woods.js asks for `YARD`.
- Lamps: the third number of `cutAt()` is the lamplight beside a street (js/cut.js, out to 16 m), `lampSpill()` lays it on ground and grass. Trees, walls
  and stones do not get it yet. Small streets are dimmed where the night is dark (`uHere.x`, js/shade/road.js).
- A tree hung in the air when a tile had failed to load: heights then came from the coarse map. `need()` now asks until all is there (`again` in
  sources.js, `lost()` in windows.js); `node tools/test/standing.mjs` fails files on purpose and measures 170,000 trees (`CALM=1`: none fail).
- `uCorner` jumps every 9600 m, so patterns must repeat in 9600 m. No derivatives and no `texture2D` in branches: Windows refuses them.
- Gusts on the sea come in three sizes, turned by whole numbers over 9600 for that reason; js/shade/water.js has the same for Bangkok's side.
- Beside a road the normal comes from the finished heights (`cutAt` of `landH`, four of them), never from the triangles: those looked folded.
- `mirrored()` looks four times: the picture is half size and unsmoothed, and light copings lay in ponds as a saw blade.
- Trees in the air and lanes that are missing can mean old samples: run tools/dev/setup.sh ground again before looking for a fault.
- `LAND_DEPTH` throws no shadow inside Bangkok's border: the bed's drop of 26 m there, itself never drawn, laid a dark strip over the water.
- What lies loose near the feet has its slope worked out for every dot (`grainH()`, `dH` in js/shade/land.js): `dFdx` of the height goes in blocks of
  2 x 2 dots, and low light made squares of them, on lawns a woven carpet. Use `dH` for anything new. A woven pattern in half-shadow is only the
  shadow's dither: take n:24. Lawns: `hue_` (dry and lush patches), `way_.y` in `m` (the trodden strip along roads).
- Walls of rock from afar (a dot wider than 0.3 m) take the photograph of the cliff at 160 m instead of 9 m (`big` in js/shade/land.js), same reads.
- Hills in still water are not in the mirror's picture (js/engine.js leaves the land out), the water looks for them: `hillsIn()`, 16 steps of one read. Only
  in the water's own program does it find the exact place and give walls the colour of rock (`WALLS`). Its ray must tilt as little as `mirrored()`
  does (`Rh`), or the trees on a rim lie in the lake without the wall. Phones have neither this search nor any mirror picture; only `?lite` has the picture without the search, so there trees float: a test view, no device.
- Compile times scatter by a tenth and by the hour: compare in turns, six rounds, never with yesterday's number.
- Never let the height of a step change with the place when steps are counted from the sea (`stair()`): 500 m up it tilts every terrace. And never average two
  level things: between wide steps and terraces there is a bank (`steep`).
- The photographs are shares of their own mean: brown earth in a green one is pink (`pale`, for SPROUTS).
- A program asked for only at some places never comes by in tools/test/shaders.mjs: make it there by hand (`atOnce()` of js/land/patch.js).
  `shareOf()` in cover.js says how much of a kind is around, for soft borders between two.
- Edit by script only with a check that the text was found; silent replacements cost an hour.
- Dry grass and soil have next to no shine. With the usual one all that lies in the shade turns grey, because at a flat angle it mirrors the sky.
- The satellite's colour is used for plants only where it is a colour (`vivid()`), and straw only where the picture is yellow (`parched()`).
- Outside Bangkok the tree slots 7 and 14 are rubber and sugar palm (`WILD` in js/species.js).
- One mirror a frame: the nearest flooded field or fresh water asks for it (`pool()` in show.js).

## Who waits for whom
- From here to others: `frames` cuts roads through `cutAt()` and takes `level()` from js/th/pads.js. `mapdata` plants trees only in cells where `c[k][7]` is
  above 0; all others are planted here. `isan` wants the lily lake at 167.5 m; land tile 14_20 exists and the lilies lie on it.
- To here: `andaman` offers `limestone()` in js/shade/limestone.js, meant for the `steep` branch of js/shade/land.js; they had not yet said that it looks
  right. `landdata` replaces tiles in place. `sky` owns haze, mist, night and wind.
- Lines in files of others: js/species.js, js/grow.js (trunk, limbs), js/trees.js (`WILD`), js/shade/tree.js (bark, `sprays()`, `lean()`, `vRoot`, `bunches()`), js/shade/mirror.js (level
  tolerance .9 m), js/shade/ground.js (the outskirts), js/engine.js (the mirror leaves out meshes named 'sea'), js/play/cells.js and solid.js (`StoneSource`), js/hooks.js (a comment), js/th/pads.js (`dry`, `touched`), js/cut.js (light in the third number), js/shade/cut.js (`lampSpill()`), js/shade/road.js (one line in `lampPool()`), js/land/patch.js (`vR`), index.html and DATA.md (credits).

## Next steps
1. The list "Never seen", and a drive of 20 km without a hole or a jolt.
2. What is left of the list of `eyes` (fault 8). 3. The shared wind in the grass. 4. A graphics card: milliseconds; then `?phone` and Windows.
5. `karstWall()` beside this part's own rock, and the better of the two. 6. Every region to be known at a glance: southern hills, central plain.

## Hills given back

- `js/land/hills.js` adds to the heights of a tile what the filter took from small hills: `raise()` for fine and coarse tiles, `raiseWide()` for the
  squares of 80 km. Called in `js/land/sources.js`, so everybody who asks js/land/height.js has them. The sheet of the whole country does not know them.
- Data: `js/land/hills/A_B.png`, one small file for a square of 80 km, asked for with the first tile in it. Bangkok's own ground has none.
- Made by `tools/dev/ground/hills/`: `survey.mjs` (heights, cover, houses, roads of a tile), `around.mjs` (places, main roads), `hills.py` (the rule, at
  its head). RAW is the surface model on our points, by `DEM.on()` of pipeline/country/land_sources.py. When the country is computed again with a better
  filter, the patch has to go or be made anew, or the hills stand twice.
- Only sure ones, 2,133 of the 10,800 places of lost-hills.md: at least 36 m are missing (50 among hills), an older model of the heights (NASADEM, 2000) shows
  the hill too, and the map of tree heights (GLAD, 2019) lacks 18 m to explain it by trees. `RAW/../s` and `RAW/../t` hold the two on our points: `SPARE.on()` and `Trees.on()` of
  pipeline/country/land_sources.py. Whoever wants more hills lowers SURE and ROCK, and looks at each: with 28 and 14 a mound stood in a flat town of Isan.
- Within 56 m of a house the ground stays as it is, and a hill that would move it by half a metre under a house or road is left out. `feet.mjs` counts it in
  the game's own heights and writes what is worse off to `bad*.json`; then `hills.py` again, until it finds none (0 of 148,000 houses, 0 of 278,000 pieces of road).
  Places keep 900 m free of it, those with rocks of their own up to 8 km (`ROCKS` in around.mjs).
- Test: `node tools/test/lost-hills.mjs`.

## Memory of the worker

`node --expose-gc tools/dev/ground/worker-memory.mjs [lon,lat]` counts what js/land/worker.js holds on a phone, where one worker does all (its name is
'land, all in one'; its shelves are smaller, js/land/worker.js). Pictures are unpacked by quarters, 4 MB each, and thrown away after 6 s; that of
the whole country, 28 MB, only where a square of 80 km is lacking. A tile keeps its metres to the shore in full only within 250 m of water
(`squared()` in height.js); its raw heights are gone as soon as it is made.

28 December, in the browser as a phone (`PLACE=ko-lipe node tools/dev/ground/worker-live.cjs URL 45`: the most there was from arriving on): 133 to 153 MB
before, 93 to 102 after, three runs each. What did it, and what to keep in mind:
- Two thirds of the peak was rubbish. bytes() of js/data.js reads the packed files piece by piece now and gives every piece back.
  Of the 48 tiles further out only the heights are unpacked (`files.tile(A, B, ['h'])`).
- Large tables go by `scrap()` the moment they are given up: tiles in height.js, pictures and tables of houses through js/land/spent.js, which waits until
  every piece of work that was under way is done. Whoever keeps a tile over an `await` holds an empty one: ask `tile()` again.
- The distance to the shore is worked out in strips of 256 rows; the picture of the whole country is unpacked in 16 parts (it was 28 MB in one).
- `sum` in worker-memory.mjs is a checksum of all pieces: it must stay the same when only memory was the aim. `peak` there does not see the browser's rubbish.

Files the land can do without (hills, rock.js of a place, map tiles, pictures) may be missing, broken or silent: `node tools/test/lost-files.mjs`. The tiles and
the wide squares are the land itself; without them it waits and asks again.

## Ponds that are shade

The satellite saw the shade of cliffs by the sea as ponds, up to 200 m high on a slope, and the sea at their foot climbed towards them. `shades()` in
js/land/height.js sorts them out while a tile is made: ponds (kinds 3 and 5, up to 400 points of 39 m, near the sea) beside which the ground falls away, or
in which it stands 8 m above the water at a quarter of the points. Touching the sea they become sea, else dry land (`dried()` sets the metres to the shore
anew). 194 along all coasts. Larger ones and those far from the sea are left alone. Test: tools/test/edges.mjs.
- What the land's worker holds is packed: js/land/tight.js (`tight`, `byte`, `sparse`). Read `t.k`, `t.town`, `whole.d` only through `byte()`; the water's level `t.w` is whole numbers, `surface()` makes metres of them.
  Who holds what: `WHO=1 node --expose-gc tools/dev/ground/worker-memory.mjs LON,LAT`; who makes rubbish: tools/dev/ground/young.cjs; seconds until the land stands: tools/dev/ground/arrive.cjs.
- js/th/pads.js is asked for every blade and every dot of the windows: nothing in it may make an object or a list. An outline knows distances only up to `soft`.
- Wide squares: tools/wide.py makes th/land/ms and, with `--phones`, th/half/mg (cover at 78 m, for phones only, not before the post) from th/land/mg; index.json says `slim` and `half` when they are there (js/land/sources.js, `thrift`). In the workshop the server's own copy of
  the index counts: .work/th/land/index.json.
- `node tools/shore.mjs` whenever data/water.png, watercut.png or major.png is new (`--check`): js/land/shore.bin, cut.bin, mains.bin.
