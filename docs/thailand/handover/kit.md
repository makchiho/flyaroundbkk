# kit: the modelling kit for places made by hand, their loader and their viewer

Read js/th/README.md first: it is the contract with everybody who models a place, with worked examples. This file is the state behind it.

## What stands
| file | what |
| --- | --- |
| `js/th/index.js` | the loader: brings places in by `reach`, lets go of them, budgets memory, survives a shift of the frame, works in frame 0, 0; `standing` |
| `js/th/site.js` | where a place lies: country metres, frame, turn |
| `js/th/list.js` | made by `node tools/places.mjs` from every `js/th/*/place.js`; empty in the repo so far, **not to be committed from here** (the lead makes it at a merge) |
| `js/th/view.html`, `view.js` | the viewer: `look`, `eye`, `walkTo`, `show(NAME)`, `hour`, `weather`, `level`, `stats`; `?land` puts the place on the real ground |
| `js/th/kit/place.js` | `P`, what `build(P)` gets, on the main thread: parts by three levels, copies, movers, lamps, trees, people, still waters, solids, points |
| `js/th/kit/pool.js` | the shared buffers of a place: pages of 65 thousand corners, one draw call each for the picture and one for each shadow map; chooses what each camera sees |
| `js/th/kit/paper.js` | the same `P` without three.js, for the worker, the sketch and the tests |
| `js/th/kit/forge.js`, `smith.js`, `smith-worker.js` | the worker pipeline: `build(P)` runs again in a worker, every part is made there; without a worker it runs on the page, in slices |
| `js/th/kit/mesh.js` | `Shape`, the one mesh class: box, round, loft, courses, sweep, tube, sheet, plate with holes, at/ring/both |
| `js/th/kit/mats.js`, `reliefs.js`, `reliefs-worker.js` | the table of about 40 materials and the 512 px reliefs they are drawn with |
| `js/th/kit/shade.js` | the one shader (and its shadow twin, a slim Windows version, and `skin()` for a place's own pattern) |
| `js/th/kit/cover.js` | a map per place, seen from above, of what covers the ground: under a roof it is dim, warm, dry, free of moss. Builders need do nothing |
| `js/th/kit/solids.js` | walls and floors to bump into, read off the meshes |
| `js/th/kit/signs.js`, `lettering.js` | boards on one sheet of 1024 x 2048, Thai and English; packed along a skyline, `wrong` names those without room |
| `js/th/kit/chairs.js` | chairs the visitor can sit down on, `P.chairs` |
| `js/th/kit/roof.js halls.js chedi.js parts.js ruins.js houses.js town.js grounds.js figures.js` | the vocabulary |
| `js/th/kit/flesh.js`, `image.js` | bodies of one piece as nets over fields; the images of the Buddha made with it: seated, standing, walking, lying, with hands, feet, a robe with hems. Below a metre or so, and far away, the tubes of figures.js stand in |
| `js/th/folk/temple.js` | manners in temples, for js/mod/people.js and the scenes: who kneels in a hall, how dressed, how far from a monk; pose 8 of js/traffic/gait.js and gait-win.js; tools/test/temple.mjs |
| `js/th/village-wat`, `js/th/brick-ruin` | the two examples, the bar for the others |
| `js/th/forms`, `js/th/swatches` | the whole vocabulary, and all materials on balls and walls |

## How to look at it
- `node tools/sketch.mjs village-wat out.png --level 2 --n 2 "look(0,4,0,62,30,18)" "eye(0,1.7,34,0,4,0,60)"`: seconds, no browser, no textures. Shapes only.
- `node S/tools/page.js kit out.png "js/th/view.html?place=forms" --w 800 --h 450 --n 3 "await look(...)" "await hour(19.6);await eye(...)"`: the real shader. `&win=1` in the address gives the Windows version.
- `node tools/test/kit.mjs` (vocabulary at all levels), `node tools/test/place.mjs [NAME]` (a place stands, moves, goes, and what it costs; without a name also the loader, after `node tools/places.mjs`; then `git checkout js/th/list.js`).
- `node tools/dev/kit/glsl.mjs [--win] [--skin]`: compiles the shaders with glslangValidator. Run it after every change to shade.js.
- `tools/dev/kit/bench.mjs` keeps a viewer page open, so that a picture takes seconds; `light.mjs` lays out the materials of `js/th/stuff` by distance and light.
- For speed: docs/thailand/fast/kit.md. `tools/dev/kit/census.mjs [--phone]` (triangles by shape), `same.mjs --was=OTHER/` (is every model the same as before, and both times), `coplanar.mjs` (two floors at one height), `who.mjs PLACE PART` (which lines draw a part).
- Floors at one height that are left (coplanar.mjs): small ones only; at Mae Klong the gravel rises over the sleepers on purpose, worn ways of js/th/lanna/wear.js cross one another.
- Copies outside the picture are not drawn: `see()` in place.js, `insight.cjs` proves it in the game. Whoever moves a copy by other ways than `set(i, row)` must set `c.seen = null`.
- `tools/dev/kit/`: also `reliefs.mjs` (reliefs as lit tiles), `cover.mjs`, `smith.mjs` (cost in the worker), `winding.mjs`, `flesh.mjs`.

## What has really been seen, and what never
Seen in the viewer with the real shader, on a software renderer (`docs/thailand/shots/kit-1.jpg` to `-3.jpg`, `kit-vocabulary.jpg`; `kit-1.jpg` is from the game: the great hall of Wat Phra Singh from its door at 6:36, the rows on their knees before the image):
- the great materials of `stuff` at 1, 15 and 300 m by day, in low sun, at night and in rain; roof tiles and teak at 300 m and at night not again after their last change;
- village-wat by day, at dusk and at night, inside and out; chaiwatthanaram, phra-singh, white-temple, phuket-old-town, ko-tapu, railay and maeklong in one or two views each.
**Never seen**: the Windows version (compiled only), phones, a real graphics card, any place in the real game, whether you can walk up its stairs there, hitches while a place comes in, and whether Bangkok is unchanged with the loader running. Most places of others have only been set up in Node.
The 45 places of the eight builders (as their branches were that evening) were set up in Node with the kit of about commit 7beecd4. All stand; that says nothing about how they look.

## Known faults, worst first
1. The gilded beam under the porch gable in `js/th/lanna/index.js` (`vihara()`) is as wide as the floor and pierces the roof (phra-singh). Not the kit's file: it should end where `H.under(x, z)` is lower than its upper edge.
2. Images of the Buddha, triangles at level 1 / 2 since their nets are thinned (`SPARE` in flesh.js, 8 % of a cell; thin() of js/th/karst-thin.js): about 4 / 15 thousand at 1.5 m, 6 / 20 at 2.5 m, 12 / 38 at 5 m. More than 0.1 shows: facets in the shine, robe seams that wander.
3. Interiors took the full sky (columns turned violet, floors blue). cover.js is the answer; check that nothing outdoors turned dark by mistake, for instance under wide eaves, and that metals inside still shine.
4. Lanna roofs looked like slate. Now `field: 0x94694a` in roof.js and less moss; check it.
5. Reliefs: carvings, plaster and laterite are turned over tile by tile, courses of brick and rows of murals are moved (`flip`, `at` in shade.js). `sandstone`, `stencil` and roof tiles still repeat plainly.
6. What a place costs near by: `node tools/dev/kit/cost.mjs -v PLACE`. Levels 1 and 2 of a gable differ only for who stands within some 12 m, so `close` of a hall need not be more. A gable behind a lower roof keeps its simple carving (`behind`).
7. `srivijaya` (32k triangles at level 1) and the elephants round a chedi (86k for 24) are heavy: use `P.copies` for what repeats.
8. Roofs of ordinary temple halls: `js/th/kit/roofs.js` (plain numbers and the same table for a shader), eight kinds with shares for each part of the country. The shares are a judgement, not a count. Meant for `houses`; how it fits there is tried in `tools/dev/kit/temple-roofs.patch`, picture `shots/kit-roofs.jpg` (above near, below painted).
9. What moves (`P.moves`) is drawn round a zero of its own: a shader that looks into a map of the place (lamps, eaves) takes `spot` and `home` in shade.js, never `vL`.
9b. Temples: the test knows only what places lay out with `P.crowd`. People who walk (`P.walk`) through a hall are dressed as in the street and only take their shoes off once somebody is near; the rows of slippers stand at halls with a porch and at open halls beside the stair, not yet at halls with a front wall and no porch. Lamps under a roof give people a third to a half of their light (`indoors()` in place.js), since people take it from four sides.
10. Images at level 1 hold from 6 to 10 m on: from 1.28 m up they are the same net as near by, only coarser; a coloured robe is there at every level.
11. Time until a place stands: `node tools/dev/kit/stand.mjs CHECKOUT PLACE`. Since `build()` is written down in the worker (paper.js, `adopt()` and `page()` in place.js) the page works 20 to 60 ms for a place. What is left is the worker's: at Railay and Maya Bay 0.3 to 0.5 s for each tile of rock (js/th/karst.js), one after another, the nearest first. A second worker for the near parts is not tried: it would need `build()` and the floors of the whole place (`stands`) as well.
12. Costs of places by others: mae-hong-son 907k and sanctuary 922k triangles with the eye in them, They have been told. Draw calls are no longer their affair (see Decisions).
13. `rows.sounds` is filled, and nobody reads it yet.
14. At arm's length (docs/thailand/shots/kit-close.jpg, left before, right after). Repaired: a box or beam of teak whose face is narrower than 36 cm is one piece of timber, its grain along it (`quad` in mesh.js), a round post one trunk; the last millimetres of every box bend over (`rub` in shade.js; the lowest bit of the first edge distance says whose edges); small turned bodies get points between (`turned`); drum, bell, potted bush, muzzle of the singha. The naga has a smooth head with jaws, brows and lips, and flames for crests (`nagaHead`, `lick`); the spirit house is a thing of its own with its gifts (`spiritHouse`, `tinyRoof`); leaves of doors have plain edges and, near by, carved panels in a frame (`leaf` in mesh.js: any upright box of `door` thinner than 12 cm); robes of cloth have folds (`seatedFolds` and its sisters in image.js say which way they run, shade.js draws them; gilded robes cling and have none); thin things of `bamboo` are canes with knots, not the woven mat (`cane`). What is drawn while `solid(false)` holds, and cloth, is left out by the shader when it stands between the camera and the player (lowest bit of the second edge distance); a figure (`figure`, so every image of the Buddha with its robe) never is. Then (kit-close3.jpg): lawn of fine blades in tufts (`grass` in reliefs.js), broader round flames of the singha's mane, benches of boards or cast in one piece near by, crests of a naga in a closed row that lies back along its body, also on steep stairs (kit-3.jpg, with the parasols and awnings of the stalls), folds that do not meet between hip and lap. Still like a computer model, seen at arm's length: (robes of cloth are clean now: `seam` in image.js, `cross` and `robe()` in flesh.js, which halves long triangles where the folds turn; the shader draws no weave on them, as their u and w are angles); lawn from closer than a metre is flat. A head of a naga costs about half of what it did, with the same shape; stairs with nagas are the dearest thing in many places, so look there first. `forms` (817k triangles) is the test sheet and stands nowhere in the country.
15. Rock from files: `node tools/karst.mjs` (12 s) writes th/karst/, 7.4 MB for six places, levels 0 and 1 of every piece; it is country data, so not in git. Run it after a change of karst-field.js, karst-thin.js, karst-tiles.js, `hew` in karst.js or a rock in a place, and commit js/th/karst-stamp.js with it; `node tools/karst.mjs --check` fails when they do not fit. Old files are never used by mistake: the name of a piece holds the state of the code. Without files the worker makes them. Railay stands after 0.82 s instead of 1.27 and has all near parts after 1.9 instead of 4.1; Maya Bay 0.78 / 1.56 and 3.8 / 7.9 (server on the same machine: no slow line, no phone tried).
16. What is handed over: `tools/test/handover.mjs` runs `build()` once in one piece and once by way of the worker, and compares notes, ticks, movers, import() and what was written onto `P`. It does not see what happens after an import() has come, nor whether a model is the same. `P.smoke` is a note, `P.here` marks a place whose whole `build()` runs in the page. `tools/test/shell.mjs` is the empty engine for tests, formerly the head of place.mjs.

   Since then (docs/thailand/shots/kit-close4.jpg): the spirit house has its guardian with sword and purse, turned posts, a garland of jasmine and shutters; what lies on a `stall` is drawn as what it is (baskets of fruit, bundles of greens, lotus buds and garlands, pots, trays, parcels, folded cloth), 3k to 8k triangles at level 2. Before, all eight baskets of a stall lay on one another in its middle and the goods hung beside them.
15. In the game itself, on real land: Nakhon Pathom, Phumin, Chalong, Tiger Cave and Maeklong were walked, a few steps each; the packed build (`tools/build.mjs --country th`) was opened once at Nakhon Pathom and the place stood whole. A `?still` page stops before the places have come: drive it with `mods.places.update`, `E.stream` and `tickStill`. Never seen: a phone, a ride on the lift, the fallback skin in the whole game.

## Decisions and dead ends
- js/lm/ (Bangkok's places made by hand) belongs to this part for the work on speed: yard.js + yard-worker.js (shapes in a worker), steps.js (`inOrder`, `slowly`, `pace`, `board`). Numbers and what is
  left in docs/thailand/fast/kit.md. A counter in a closure made Soi Cowboy come out different when its pieces ran later: samelm.cjs finds such things, looking does not.
- One shader for everything, with the material as a number at each corner; the reliefs are layers of one texture array. Splitting it would cost draw calls. Triangles must not span two materials.
- Levels are 0 far, 1 near, 2 very near. Which part shows what is one uniform per part (`uShow`, at most 128 parts); far geometry is one mesh for the whole place, in which each part is a stretch of its own.
- Draw calls: every model lies in a `Page` of pool.js and is drawn by `multiDrawElementsInstancedWEBGL`, reached by calling a mesh a BatchedMesh (three r170; `_multiDraw*` are its private fields: look at them again when three is changed). The corner says to which part or row it belongs (`aX.w`, 128 and up: rows of copies) and at which level (top bits of `aC.a` and `aG.y`, set in smith.js; so at most 128 materials). Copies lie in textures (`tHead`, `tList`, `tCopy`). Without the extension three draws the stretches one by one. The index buffer must be bound as such first, or WebGL refuses it.
- Since then near parts and near copies throw their shadow in every shadow map. Before, the sun shone through the roof you stood under.
- Mirrors: use `E.mirrorAt` of the engine through `P.still(...)`. A second mirror of the kit's own was thrown away.
- `uLevel` belongs to the engine's mirror. The covers are `tCap`/`uCap`, because `tCover`/`uCover` are the engine's.
- Moves and ticks get `clock.time()`, never time since the page opened. No Math.random() anywhere in the kit.
- Windows: no `texture2D` with derivatives inside branches or loops; `textureLod` there. No huge functions.
- Every hall roof is stacked from tiers with `drop` limited so that people pass under the eaves; do not lower `drop` for looks.
- Far places (js/th/index.js): the fine land is only there within about 1 km. Beyond, a place stands `rough`: level 0 only, no solids, people, mirrors or moving things, on the land as it is drawn there. When `land.ready()` turns true it is made again `hidden` and takes over in one picture (`swap()`). The coarse land has no pads: so a rough place with a `level` over 2 m is lifted to the land that is drawn, and parts on pads more than 8 m above it (`aloft()`) are left out until then.
- Gables (`scroll.js`): a wheel, and spirals packed into the outline, each growing from its neighbour; under it the small pattern. For the materials `gable` and `kanok`, above 1.8 m (1 m near by); `art: false` in `pediment` gives the pattern alone. About 1.4k triangles at level 1, 9.5k at level 2.
- Stairs: `stair()` in grounds.js draws one step with a worn nose; `steps`, `nagaStair` and `hall` use it. Flights of 60 steps and more stay plain.
- Faces of images are one modelled net (`relief()` in figures.js). There is no pupil any more: a `skin` function is asked for `eye` (a sliver in the shadow of the lid), and for `lip` only if it has `paint: true`.
- A corner that comes with the normal 0, 0, 0 takes that of its first face (`lean()` in mesh.js). Worn walls and Khmer towers hand in thousands of them; they were pitch black.
- The engine's `soak()` squares colours to wet them, which brightens pale ones; shade.js lowers them first, so that wet marble gets darker and mirrors.
- `g.figure(f)`: what f draws gives no shelter in cover.js. Without it the chest of a statue counted as indoors, below its own shoulders.
- Metals of the kit replace the engine's reflection of the sky by a softer one (shade.js, `soft`): the engine's ends in a hard line at the horizon, which drew patches on every smooth golden body.
- Images of the Buddha: the robe lies over the left shoulder, which is +x when the figure looks to +z. No seats, steps or points that lead onto an image.

## Who waits for what
- The builders of places wait for nothing at the moment; they write when something in the kit is missing or ugly, and they come before the own list.
- `hud` reads `rows.points` with `about: { en, th }`. `sound` could read `rows.sounds`. `frames` owns js/th/pads.js, which reads list.js and site.js.
- Trees with `y` more than 1 m over the land have no roots near by nor in the far picture (`roots: true` keeps them, see place.js). plant() in js/trees.js adds 100 km to the height of such a tree and the shader takes it off again; the stem is cut at .034 of the height. Seen at 70 m in the game with a rain tree and a fig, one rain tree beside them with its roots. The seven places with `roots: true` look as before.
- `P.chairs` (chairs.js): sat down and got up again in the game at one table under the opera stage in Songkhla, sat down in a yard of the Sunday street of Chiang Mai (every day made a Sunday by `--js`, see `CLOSED` in js/traffic/closed.js). Chiang Khan and Phuket only by `place.mjs` and by numbers (each guest looks the way his chair does), not in a picture.
- Outlines in the relief pictures (reliefs.js, `scallop`, `scales`, `petal`): a row that lies on another has to come in over three dots across its outline, `on` there, never by a bare `if`; otherwise its joint is a comb at arm's length. Seen on the naga of Phumin in the game before and after, all three as swatches. Chips in lime: their outline comes from noise without its finest grain, and the slope of an edge is limited (`edge`, for plaster on brick too); seen in the game at Mahathat Nakhon Si Thammarat and Mahathat Ayutthaya.
- Scales are domed (`scales` in reliefs.js); a keel in the middle of each made strips of flat faces along the whole body of a naga (Phumin).
- `granite` on a level face is sawn slabs of 60 cm with fine joints, drawn in shade.js by the place's own metres; upright faces stay plain. Before, a court of it was one bare sheet (That Phanom).
- `urn(g, r)` in halls.js: the bronze urn with sand and incense that stands before a temple (Nakhon Pathom). `incense(g, r)` stays the small bowl on a table; both share `sticks`.
- Walk every bridge to its end when a place has one: at Plai Laem two stopped short of their isles and one fell into the lake; floors.mjs does not see such a gap.
- Gables on phones (`g.thrift`): one hidden behind a lower roof keeps the small foliage of its ground and loses the carving; the one in front is carved with a third fewer triangles. The bold repeated pattern instead looked blotchy in the narrow bands (Chalong). `node tools/dev/kit/gables.mjs [--root=OTHER/] PLACE` counts. There is no third model beyond 25 m: it would be one more model of each hall to load.
- Still like a computer model there: the edges of rain stains on grey concrete are blue and orange in the shade (Phumin); the frangipani's crown lies flat on bare stumps (js/tree/special.js, not the kit's). Chalong has not been looked at up close.
- Edges of layers (`layer`, `steep` in shade.js): seen at arm's length on the elephants of Si Satchanalai, and Mahathat Ayutthaya beside the old state. Their ears and lower lips are still cut in straight edges; that is their shape (guard.js), not the skin.
- Lawn by lamps: share 1.5 (`byLamps`), chosen by eye at Phu Chi Fa (tea stall, car park), seen once in the lowlands (Nakhon Pathom). The lamp map needs some dozens of drawn frames; until then the grass beside a lit floor is black, for how long on a real machine was not measured.
- Order of the models (`rank`, `ASKED`, `await` in place.js): five at a time are with the smith. Jump to Mahathat Ayutthaya, two runs each: the finest models within 10 m were numbers 82 to 95 of about 90, now 31 to 44. Counted, not timed; other places not counted. The visitor does not land sooner.
- Trees and lamps (`lampOn` in place.js): none or 4 of 15. Of 3758 trees without a word 591 stand by a lamp. Seen at Phanom Rung, Nakhon Pathom and That Phanom.
- From `ground`: wet ground and grass that meet the edge of a pad without a line.

## Next steps, in order
0. `pool.js` has been seen in the viewer only, on a software renderer: try it in the real game, on Windows and on a phone.
1. Rain at 300 m.
2. Bodies: a face of the same net as the neck, robes of the other schools (`manner` changes only the head so far).
3. Golden hour: light through the carved gable and doors, dust in it; a rim of light on the chofa.
4. Rain: runs of water from eaves, puddles on slabs that mirror, dark wet laterite.
5. Break the repetition of reliefs: two scales blended by noise, or tiles turned by a hash.
6. The Windows version and phones: compare side by side with the full one.
7. One place in the real game: walk through the gate, up the stairs, round the hall; drive in and out of `reach` and watch the frame time (`play.js --log`).
8. Dirt, plants and shadow where walls meet the ground: a skirt of splashed earth, weeds in the corner.
9. Something that moves in every view: bells and tung in the wind, incense smoke, a flame before the image.
10. Merge `thailand`, run all places through `tools/test/place.mjs` once more, and thin what costs more than 500k near or 25k far.

Three postcards to aim for: the village wat at 18:05 from inside the gate, naga stairs leading in and the last sun on the gable; the brick prang in rain at dusk, its floodlit foot mirrored in wet laterite; the hand of the image touching the earth, close, gold leaf and dust in a shaft of light from a side door.

Lamps of a place on what is not of the place: `js/th/lamplight.js`, 384 m round the eye at 0.75 m, made again every 48 m, in the slot of the light map that
is Yaowarat's in Bangkok (`places()` in js/lightmap.js). So a place inside Bangkok (Hua Lamphong) has none of it. Light goes through walls, as in glow.js.
First light: `FIRST` = 120 m round the feet, then all of it. 8 and 51 steps with 300 lamps, longest step 7 to 11 ms on the slow machine (wished: 4).
Floodlights are not in it: beside a lit chedi a person gets nothing of its light. `tools/test/lamplight.mjs`.

Bargeboards (`bargeboard()` in roof.js): gilded rims with a field of green glass between them, and on halls wider than 13 m they no longer grow in step with
the width. Before, the hall at Tiger Cave (25 m) had smooth boards 65 cm high that looked like yellow plastic. `glass: 0` leaves the field out.

Hollow things: `tools/test/floors.mjs`, its list `AIRY` with the reasons. It does not see what a place makes solid while it stands (the walking streets), nor
whether one gets up to a floor.

All shaders of the game: `tools/test/shaders.mjs`. A WebGL that does nothing (`listen()`) takes down the sources, `drive()` goes to where they are made,
one empty page builds them all, and `tools/dev/kit/d3d.mjs` searches the tree of `glslangValidator -i` for what Direct3D refuses. The server marks each
`void main` with its file and line, so a shader that never came by is a fault too. `KNOWN` holds six old findings of others (loops with a fixed number of
rounds, outputs nobody looks at after a `false`); it is not proven on Windows that they are harmless. `NEVER` holds the lights of the airliners, for
Bangkok has no runway in `js/city.js`.

Skins that do not compile: `listen()` in shade.js hears it from the renderer and gives every material with that text the plain shader; `tools/test/skinsglsl.mjs` breaks one on purpose to see that. Whoever makes a material beside the kit's in a place's folder is told by that test to add it there (`OWN`).

Seen by lamplight in the game (19:30): the great hall of Wat Phra Singh (image, altar set, carpets, people: good; a bright slit along the ridge from inside, now
closed by a board in `roof()`), and the gilded row at Phutthaisawan. That row looks like yellow clay: the beams for its prang (js/th/ayutthaya/skin.js, last lines) go
through the roof of the cloister and light gold like paint. Tried and good: `alb * (1. - me * .75) * (1. - .92 * deep) * e ...`; the file is Ayutthaya's.

"Invalid URL" in the log of `tools/test/place.mjs`, three times, is always `data/hero-ground.json` (js/hero/ground.js): node has no page to resolve it
against. In a browser it is an ordinary address.

Altars: the small images at the sides step out of the way of columns when `hall()` sets the altar itself. An altar in a part of its own does not know its hall: say
`attend: [x, z]` there. At Wat Phra Singh they still stand in the columns; `attend: [4.65, 0.4]` was tried and is right (the file is Chiang Mai's). Doi Suthep (the two
halls by the chedi) and Chedi Luang are free of it; at Lampang a column stands before both altars of the great hall (told to Chiang Mai, with the line that mends it). On phones (`g.thrift`) a lotus bud has 43 % of its triangles.

Triangles: images, lions and tables of offerings are nooks (`Shape.nook()`, `Smith.split()`, `split()` and `inner()` in place.js): parts that exist only while the
finest model of their part is there. That model waits until its nooks have come, so nothing is missing in between. `tools/dev/worst.mjs` counts them so. Compared
in the viewer, all finest against by distance, at Chedi Luang (1.8 to 5 m), Phumin, Doi Suthep and Phra Singh; walking up to
the altar of Phra Singh in the game, nine pictures through the change, nothing was missing or jumped; the same good in an emulated phone (not a real one).

Gold by lamplight (shade.js, `foil`): each leaf lies a little askew, more only for lamps. Seen in the game at 19:30 at Wat Phra Singh and round the chedi of Doi Suthep; a
stronger tilt looked like peeling skin on an image, so do not raise it. Floodlight falls off as exp(-height / (0.27 uFlood.w)) and gold leaves lie askew in it as under lamps; looked at in the game at Doi Suthep and Chedi Luang at 19:30, not at the other floodlit places. The warm pools of candles come from `g.flames` (halls.js, kept in the far model) through glow.js; people and the town's light map do not know them. `grow()` in mesh.js keeps the measure of masonry; flesh.js measures in real metres by itself and divides by `g.big`. Own figures of some places still use `size()` on masonry: sala-kaeo-ku/cement.js, pha-sorn-kaew, plai-laem/figures.js, si-satchanalai and sukhothai-mahathat. Flames: `p` 0.9 is 229 in the buffer;
seen to move in the viewer, whose clock runs slowly, not timed in the game.

Lawn (shade.js, `KIND.grass`): the relief has too few dots for one blade from near, so two finer layers of it lie over it below 9 mm a pixel. Seen in the viewer at Chedi Luang
from 0.5 m to 40 m, sun and shade. Round columns: `LONG` in mesh.js makes a pattern go a whole number of times round; the foot of a column (`courses`) still has its seam.

Rain running straight down (n3, n5 in shade.js) costs two more texture reads per pixel, since each run is seen from two sides; `frames` measures it. `path()` must wind its quads so that they look up: tools/test/kit.mjs asks for ways in every direction, floors.mjs for every `tread` in the country.

Lamps: `most * 1.7` in shade.js (what the place built) and `2.4 * most` in lamplight.js (people, cars, land) say how soon the eye gets used to them, `.32` in both how much of their colour goes. People take more because their shader sums four sides. Seen at Doi Suthep (court, terrace), Phra Singh, Phanom Rung and Mae Hong Son at 19 h, not at the other places and not on a phone.

## Phones: what a place holds (tools/dev/chiangrai/hold.cjs, iPhone 15 emulated, not a real one)

MB of the place alone on the card, before and after; thousands of triangles held at levels 0, 1, 2:

| place | card | triangles |
| --- | --- | --- |
| Kad Kong Ta | 22.8 to 5.5 | 4, 47, 240 to 4, 41, 1 |
| Mahathat, Ayutthaya | 16.6 to 15.2 | 23, 134, 110 to 23, 125, 86 |
| Phanom Rung | 17.0 to 17.4 | 14, 219, 1 to 14, 219, 0 |
| White Temple | 11.4 to 11.6 | 21, 121, 1, the same |
| Breakfast in Trang | 2.4 to 2.5 | 1, 18, 1 to 1, 18, 0 |

The smith at Ayutthaya: 24.5 to 7.2 MB, for it kept the skins of worn images for good. On the page a place takes 0.5 to 13 MB of scripts and arrays; walls and floors of copies were lists of numbers and are typed arrays now.
Then tried for large temples (more than 10 000 triangles at level 0): plain models of parts lower than 7 m only within 80 m (`nearer()` in place.js). 1.7 MB less at Phanom Rung, nothing at Mahathat and the White Temple, whose parts are nearer than that. All parts at 0.6 of the distance was seen at once: the tower of Phanom Rung lost its carving at the foot of the stairs, so what is tall keeps its distance.
Maps of cover and glow have half the dots a side on phones: Phra Singh and Chedi Luang together 1.38 to 0.34 MB. The map of lamplight is made of 256 x 256 dots there, which takes 7.3 to 1.8 MB from the page at night (reckoned from its two arrays; the sheet on the card stays as it is) and they go when no lamp is near. Compared on the phone page, upright: Kad Kong Ta and Phra Singh at 20 h, Phra Singh at 10 h.
Rows of copies: the finer models come and go in `comeAndGo()` (place.js), and are asked for earlier the faster the eye goes (`pace`, what it covers in 1.5 s). Tried with tools/dev/kit/rows.js on an emulated phone, every answer of the smith 0.8 s late: running up and down at Kad Kong Ta, Si Satchanalai and Kamphaeng Phet, driving through Kad Kong Ta at 17 m/s: no copy was ever missing and no finest model late (without `pace` the car had come within 3 to 7 m first). Leaving Si Satchanalai three times while models were being made left nothing behind. On the card at the arrival: Kamphaeng Phet 9.8 MB, Si Satchanalai 4.9.
**Weak**: the large temples hold as much as before, 11 to 17 MB of plain models. Next would be a shorter corner than 44 bytes.

**Pictures of the look on the card**: the reliefs are one set for all places that stand: 256 x 256 x 33 on phones, 11.5 MB; 512 on computers, 46 MB. They are made when the first place is due, the page keeps no copy, and since now they go 20 s (computers: 2 min) after the last place. Compared on a phone's page at about 2 m, 256 against 512, at Mahathat, Phanom Rung and Phra Singh: joints of tiles and stones are a little wider, else no difference seen. Whoever has flown a mission with a model from js/play/missions/things.js keeps them: it never gives its look back.
tools/test/place.mjs watches it: at three places as on a phone, the finest comes within reach and all of it goes when the eye does.
