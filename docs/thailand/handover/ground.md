# ground: the land you see and stand on

State of `js/land/*` (without files.js, mapfiles.js, netfiles.js, frame.js) and `js/shade/land*.js`. Read this first, keep it true.

## In one paragraph
Heights, colours and kinds of ground for the whole country stream into windows round the eye; a quadtree of squares is drawn from them, with
photographed grounds, grass, rice, stones, trees, distant woods and a sea on top. It runs in the browser on real tiles. One view has been called
the best picture of the project so far: the coast north of Phuket (`docs/thailand/shots/ground-coast-north-of-phuket.jpg`). **The owner has seen
it and it is the measure for everything else.** Much was written after that picture and has never been looked at: see "Never seen".

## What stands, and where
- `js/land/height.js`: the height of any place in country metres, without three.js, for page, workers and Node: `need` (fetch), `sample(E, N, step)`
  (fills `S`: water, near, shore, field), `at`, `kind`, `isSea`, `distant`. Bunds, beaches, river banks, gullies, upright limestone walls are made here.
- `js/land/index.js`: `land.at/normal/water/kind/ready` for everybody, the five height windows, GLSL `landW`, `landH`, `landR`.
- `js/land/windows.js`, `stream.js`, `worker.js`: the windows, what is asked for next, the answers (2 ms a frame), the uploads.
- `js/land/cover.js`, `paint.js`, `fields.js`, `built.js`, `sources.js`: kinds and colours; fields with their stage; roads and houses that keep plants off.
- `js/land/quadtree.js`, `show.js`: which squares, how fine (K); the ground, its three shadow casters, what is called once a frame.
- `js/land/plants.js`, `stones.js`, `ring.js`: grass, rice and crops in four rings to 260 m; stones in two.
- `js/land/woods.js`, `forest.js`: single trees by kind of ground to about 1 km (rubber and oil palm in lines, coconuts leaning over beaches,
  yard trees in villages); crowns set out by the graphics card to 8.5 km.
- `js/land/sea.js`: the skin of sea, lakes and rivers. `js/land/soil.js`: the photographed grounds, colour of earth and sand by region.
- `js/shade/land.js` ground, `land-soil.js` which soil lies where, `land-plants.js`, `land-stones.js`, `land-forest.js`, `land-water.js`;
  `js/shade/lotus.js` the red lilies of Kumphawapi (made by `isan`, hooked into the water here).
- `th/soil.webp`, `th/soils.webp` (phones): packed by `tools/soil.py` from CC0 photographs of Poly Haven, credited in index.html.

## How to look at it
- `tools/dev/ground/shot.sh NAME "await look({E,N,up,yaw,pit,h,n:4})" ...`: the land alone, one picture for each piece of js. Yaw in degrees from north,
  clockwise; `up` metres above the ground. Default is `?lite`; `LITE=0` for full quality. By hand: `js/land/test.html?live&at=98.95,18.8&up=2`.
- `node tools/dev/ground/glsl.mjs`: compiles all shaders of this part in two seconds (needs `glslang-tools`). Run it after every change of a shader.
- `node tools/test/land.mjs` (heights on page = heights of the function; squares without gaps), `node tools/test/landpage.mjs` (sets the land up without
  a browser, laptop and phone, and finds uniforms nobody sets), `tools/dev/links.sh`.
- `tools/dev/ground/find.mjs A B kind...` (where a kind of ground lies), `probe.mjs E,N` (heights round a place), `villages.mjs` (yard trees),
  `fly.mjs` (triangles and time of real places in Node).
- Places (E, N): coast north of Phuket -244750, -607100; Patong's sand -243034, -646597; rubber -231784, -609761; oil palm -243620, -593471; mangrove
  -226276, -607300; paddies near Chiang Mai -166276, 566295; jungle -178932, 550239; Suthep -176564, 560029; karst -194934, -598067 and -198215, -609980.

## Really seen (640 x 360, `?lite`, software rendering, all before the last dozen commits)
- Coast north of Phuket, 1.7 m, 16 h: long grass, laterite path, palms, sea behind. Very good.
- Rubber plantation, 10 h: rows are recognisable, floor much too dark and blue (`ground-rubber-too-dark.jpg`).
- Paddy near Chiang Mai, 9 h: stubble, trees and hills good. Bangkok's photograph lay over the field: a fault of the test page, repaired since.
- Basin of Chiang Mai from 60 m, 16.5 h: trees and far hills good, town ground bare, smooth and pinkish (`ground-chiang-mai-basin.jpg`).
- Earlier: grass and footpaths on made-up land (`ground-early-views.jpg`).

## Never seen by anyone
Written, compiled offline, set up in Node, but never in a picture. Expect faults:
- the sea and a beach from close by: waves, breakers, foam, shallows, reflections of hills, two colours of sea, silt before Bangkok; tide line and ripples;
- rock walls, stones, hills' shadows far away, caustics, lakes and rivers, the lilies;
- repairs of what the lead asked for: grass closing to a meadow from 3 to 18 m, sky light on grass in the shade, light through leaves, sprays of
  the light tree models broken into bunches (`bunches()` in js/shade/tree.js), light flecks on the forest floor;
- gardens in towns, patches in far fields, yard trees of villages, level ground drawn with a quarter of the triangles, coarse skin for far water;
- the whole city page with this land in it, the seam at Bangkok's old edge, night, rain, haze, a phone, and anything at full quality.

## Known faults and doubts, worst first
1. The list above. One wrong sign there can spoil every view, so look before you build.
2. The seam at Bangkok's old area (E -25500..44500, N -30000..30000) has never been checked, neither in height nor in colour.
3. Cost is above the wish (1.2 million triangles, 60 draws, 3 ms). The only browser numbers are of old code: 1.8 to 3.4 million triangles in the
   whole test page, 5 to 44 ms for `draw()` on a machine with ten times its load. Several cuts were made since. Measured in Node with
   `F=1 P=2 fly.mjs`, one place only, the paddies near Chiang Mai: ground 464 k triangles, plants 644 k, distant crowns 254 k, together 1.36 million; 12 draws;
   `draw()` 4.3 ms of processor time. Single trees, shadows and the mirror are not in that.
4. Beside one another, squares of full and of quarter mesh may show hairline cracks (`flat` in quadtree.js). In theory below a pixel.
5. Under heavy load the windows took 86 s to fill in Node, and one frame of `follow()` 157 ms. On a normal machine never measured. `far` and `wide` answer meanwhile.
6. Isan has no look of its own beyond earth colours and scattered trees. No sugar palms: all sixteen slots for kinds of tree are taken.
7. Grass still sways by its own formula, not by the shared wind of `js/shade/wind.js`.
8. `tools/test/page.mjs` (the whole page in Node, by `frames`) did not finish in 200 s after the last merge, on a machine with fifteen times its load, so nobody
   knows whether it passes with this land in it. Run it first. `walk.mjs` was not run again either. land, landpage, frame, solid and worker pass.

## Decisions, and roads not to walk again
- Heights are baked in the worker and read by the same steps in JavaScript and GLSL. Never add a height in only one of the two.
- Limestone from the 30 m survey looks like cones; `upright()` pushes heights to foot or top. Modelled rock belongs to `andaman`, hung before my cliffs.
- A uniform that is missing is silently 0. That switched hills' shadows off and stopped phones from starting; landpage.mjs now catches it.
- The test page must change frames with `E.shift()`, never by writing `O`. Deep sea squares (`wet === 1`) skip their bed: nothing shows below 25 m.
- `uCorner` jumps every 9600 m, so patterns must repeat in 9600 m. No derivatives and no `texture2D` in branches: Windows refuses them.
- Edit by script only with a check that the text was found; silent replacements cost an hour.

## Who waits for whom
- From here to others: `frames` cuts roads through `cutAt()` and takes `level()` from js/th/pads.js. `mapdata` plants trees only in cells where `c[k][7]` is
  above 0; all others are planted here. `isan` wants the lake at 167.5 m and should read `land.water()` once land tile 14_20 exists.
- To here: `andaman` offers `limestone()` in js/shade/limestone.js, meant for the `steep` branch of js/shade/land.js; they had not yet said that it looks
  right. `landdata` replaces tiles in place. `sky` owns haze, mist, night and wind.
- Lines in files of others: js/shade/tree.js (`lean()`, `vRoot`, sky light through leaves, `bunches()`), js/engine.js (the mirror leaves out meshes named
  'sea'), js/th/pads.js (`dry`), index.html and DATA.md (credits).

## The next ten steps
1. Tests, then four pictures: Patong's beach, the coast north of Phuket, rubber, paddies. Repair what is broken before anything new.
2. The coast again at full quality, 1600 x 900, until crowns, shade and meadow satisfy: this was the lead's order of wishes.
3. The first ten metres everywhere: grass, soil, stones, leaves, paths. They come before the karst.
4. Beach and sea from 1.7 m, 100 m and 300 m; then rocks and foam.
5. The seam at Bangkok's edge, in the whole city, from 400 m and from the road.
6. Measure triangles, draws and milliseconds in the page; bring them under the wish; then `?phone`.
7. Karst bay with `limestone()`; check that towers stand as towers from 3 km.
8. Northern hills in mist, Isan, southern hills: each to be known at a glance.
9. Golden hour, moonlight, rain, haze; the shared wind in the grass.
10. Drive and fly 20 km without a hole or a jolt.

Postcards to aim for: (1) low sun through palms on the coast north of Phuket, wet sand and foam in front; (2) paddies under water near Chiang Mai in the blue
hour, bunds leading to Doi Suthep in mist, moon in the water; (3) the path at your feet after rain, laterite, grass and fallen leaves close enough to touch.
