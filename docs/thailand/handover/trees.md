# Trees

## How it hangs together
| file | does |
| --- | --- |
| `js/species.js` | all 33 kinds: 32 fill the five bits of a tree, and number 32, the tree fern, is packed as an oil palm in lamplight 1 of 7 (`pack()`, `kindOf()`; the shader of the pictures knows it too, another needs the same line): height, width, colours; `GIRTH` and `FOOT`, how thick the solid trunk and its foot are; `SEASON`, what flowers in which month; `pack()`; which kind stands where in a town |
| `js/tree/skeleton.js` | growth: the wood grows toward points strewn through the crown, thickness from what each limb carries |
| `js/tree/broadleaf.js`, `kinds.js` | a branching tree from a short description: trunk, swollen foot, limbs, hanging roots, stilts, leaf cards |
| `js/tree/special.js`, `model.js` | what does not branch like that: palms, banana, bamboo, mast tree, frangipani, shrub, casuarina, pine, screw pine |
| `js/tree/mesh.js` | tubes and cards into triangles, three weights (arm's length, near, middle), light inside the crown |
| `js/grow.js` | the worker that does all of it, one kind at a time when first asked for (`need()`) |
| `js/trees.js` | who shows which weight; the pictures of every kind for further out |
| `js/shade/tree.js` | all shaders; `js/shade/land-forest.js` derives the far crowns from `TREE_VS` by replacing strings: change both together |
| `js/land/woods.js` | what grows where in the country. The shares are repeated in `land-forest.js`: change both |
| `js/land/noise.js` | `fallow()`: the patches of thicket and young wood on grass and scrub, the same sums in JS and GLSL |
| `js/shade/land-plants.js` | what grows knee high; `formOf()` belongs to trees, the rest to ground |
| `tools/leaves.py`, `tools/bark.py` | draw `js/tree/leaves.webp` and `bark.webp`; nothing in them is a photograph |

A lighter weight takes over twig by twig: the next is wholly there before the last one goes. No dots.

The page starts with `leaves-half.webp`; the big sheet comes some seconds after the first picture (`sharpen()` in `js/trees.js`), never on phones. `leaves.py` has to write both (`half()`).

Solid: a trunk is a post (`GIRTH`), one with a wide foot has a second, low one (`FOOT`, measured by `tools/dev/trees/feet.mjs`). Trees put up with `plant()` are solid too. Trees and palms of the hand-made blocks (`k.tree`, `k.palm` in `js/hero`) go through `plant()`; `k.shrub` is still the old small model.

Who builds something where trees would stand uses `hooks.room` (`js/hooks.js`): the wood keeps out.

## Looking and measuring
- `node tools/dev/trees/stage.cjs &`, then `tools/dev/trees/see.sh NAME "{set:[[x,z,height,'rain',yaw]],from:[-22,20],pit:18,h:16}"`: trees set by hand on a field, about 25 s a picture. Restart it after changes outside `js/shade/`.
- `node tools/dev/ground/glsl.mjs`: do the shaders compile, 2 s.
- `node tools/dev/trees/windows.mjs DIR && SHADERS=DIR tools/windows-shaders/run.sh`: the same with the compiler of Windows. It needs a display that asks for no key (`Xvfb :97 -ac`, `DISPLAY=:97`): under `xvfb-run` it stops without a word. Read the lines it prints, not only the exit code of a pipe. Slowest at the last count: 1.3 s, limit 3 s.
- `node tools/test/seat.mjs [lon,lat]`: does every trunk stand where its solid post is, at ten places. It does not look at the feet.
- `th/` here is a sample: where `th/land/index.json` lacks a square, `H.kind()` is 0 everywhere and the ground is a stand-in. Look there first when a place seems wrong.
- A picture taken while something heavy runs beside it, or as the first of a row, may lack whole groups of trees that have not come yet. Do not conclude from one picture that a tree is gone.

## Numbers
Main picture, triangles: Silom 1.90 M and Oldtown 1.16 M, of which trees 51 k and 18 k (the far woods draw nothing there); Khao Lak, driving, 0.63 M. Handing the trees of the hand-made blocks over raised one view of Rama I from 3.34 M to 3.45 M in the whole frame, all passes.

## Open
- Time on a real graphics card is unknown: overdraw of the leaves, and how long the strips of the big leaf sheet take.
- The foot is one round post: between two plank roots one is stopped early, the longest root tips are not solid.
- The floor of the woods is thin from some 30 m on; which plants stand at a spot can change with the place one came from.
- No maize in rows on upland grass. Village yards: `formOf()` has a form for kind 6.
- Fig bark redrawn, not looked at in rain. Far trunks still go pale in rain: the flat veil in `js/shade/rain.js`, told to its builder.
- On phones the model at arm's length is grown lighter (`lighten` in `js/tree/mesh.js`); not seen on a phone.
- Not done: night outside Lumphini, a storm looked at in motion, rubber rows from inside.
- Bangkok does not read the streets of the next 5 km tile. The trees that stood on them are listed once in `js/tree/lanes.js`; `node tools/dev/trees/lanes.mjs` makes the list and has to run again after new `data/` (empty the list first).
- The pine (`kesiya()`) is one lopsided shape. On high flat tops (`mesa` in `js/land/woods.js` and in `js/shade/land-forest.js`, change both) it stands alone over grass. Its needles are brushes (`brushes()` in `tools/leaves.py`), its bark long flat plates (`pine()` in `tools/bark.py`).
- After a long jump the near wood shares the worker with the colours of the ground (`spare()` in `js/land/stream.js`): up to four squares within 420 m go in beside them, further ones one at a time. Until December 2026 it had to wait for the last colour, 12 to 40 s. Squares that meet ground still coarse are asked for again (`take()` in `js/land/forest.js`). A landing on foot waits for the trees within 60 m (`land.planted()`), 8 s at most. `node tools/test/jump.mjs` checks the jump.
- The foot of a trunk: `rootSwell()`, `surfaceRoots()` and `litter()` in `js/tree/broadleaf.js`. After a change there run `tools/dev/trees/feet.mjs` for `FOOT`; its numbers for mangrove, banyan and screw pine are too large and set by hand. What lies below the soil is stretched four times downwards in `NEAR_VS`, so that no cut edge shows on a slope.
- `js/land/floors.js`: nothing grows on the floors of a place made by hand, nor within half a metre. It hears of them from `add()` in `js/play/solid.js` (`hooks.floor`), only ids that begin with `th:`: with the rails beside the roads in it too, the fig on the 1095 disappeared. Test: `tools/test/bare-floors.mjs`.
- Old gardens of Bangkok: `gardens` in `js/city.js` (ellipses; so far Bang Kachao). `planted()` in `js/species.js` deals coconuts, bananas, few tall crowns and gaps there; `floor()` beside it tells where undergrowth stands (under trees, not in houses or on streets), the worker sends it with the cell, `js/land/floors.js` puts it into the same map as the floors at half brightness, and `js/shade/land-plants.js` grows it on the city's flat ground. Colour of the earth: `js/shade/ground.js`. Another park needs one line in `js/city.js`. Test: `tools/test/gardens.mjs`.
- Nipa has no kind of its own (all 32 are taken): it is an oil palm sunk to its head, `P.tree('oilpalm', x, z, h, { y: -0.76 * h })`.
- Cloud forest, north, from 1500 m: trees lower and broader with tree ferns under them (`cloud` in `js/land/woods.js`; `treefern`, a model of its own in `js/tree/special.js`), moss on trunks and limbs from 1200 m up (`moss` in `foliage()`, `js/shade/tree.js`: any tree, by the height of its foot). Coconuts, bananas and frangipani are not planted above 1000 m (`garden()`). Ang Ka (`js/th/inthanon-summit`) has our trees along its boardwalk; ferns for trunks are in `js/th/kit/ferns.js`. Mist comes from the weather: cloud hangs up there from May to October only (`hill` in `js/sky/climate.js`). To see it: `W.set('live', true)` with `Object.assign(W.force, { hill: 0.9 })` from `js/mod/weather.js`.
- Undergrowth beyond 16 m is one triangle to a leaf, and that stands on its point (`turned` in `js/shade/land-plants.js`). With its broad end down it was a quarter as wide and as dark as the soil: floors looked bare.
- **Cards in a wood** (`TREE_VS`, `TREE_FS`): every card faces the eye, so two that stand close would cut through each other in a dead straight line.
  For the depth alone they all count as upright and parallel. Wood looks for its shade just beyond its own card, leaves 1.25 crown radii nearer
  the sun; with the leaves' step the end of a trunk under its neighbours' crowns shone and looked sawn off. If a trunk seems to have no crown, give
  every tree its own colour first (`vI.x` in both programs): in the wood of the Emerald Pool each had one, hidden by the tree in front.
- Far crowns (`js/shade/land-forest.js`) are stretched to fill their gap, up to nine times, but only in closed wood, where they make a roof. On open
  land (`loose`) at most twice, and a third taller from 12 m of gap on: the groves of Phu Chi Fa lay there as flat plates.
- Sugar palms: `dry` and `sweet` (30 km round Ban Lat, Phetchaburi) in `js/land/woods.js`, repeated in `js/shade/land-forest.js`: change both.
- A card leans back only for an eye above its middle; from below it stands upright, or the foot of a tall tree lifts off the ground. A field with few
  trees never shows such faults, all are models there: look in a wood, where the 250 models are used up within some 25 m.
- Phones (`slim` in `js/trees.js`): one kind is grown at a time, the nearest first, each in a worker of its own that goes when it has delivered, and
  none before the programs that photograph them are there. Arm and near models exist only for kinds within 25 m and go 12 s after the last such
  tree was left; until they are there the middling models stand in. Pictures are 96 x 80 a view, bark is half size. `held()` says what is on the card:
  some 48 MB (was 92; 29 of them the two sheets of pictures, 11 the leaves). The worker takes 25 MB at most (was 102).
- Until a kind has its pictures on a phone its trees borrow those of one that has (`lend()` in `js/trees.js`, `uPic` in `TREE_VS`): palms from palms, slender from
  slender, bananas from pandans, the rest from the crown most like it in width, in the tree's own colours. One of each form is photographed first, then what
  stands nearest. So no wood is bare from the moment the loading screen goes; crowns change their outline once when their own picture comes.
- `guests: { nests, ferns }` in `js/tree/kinds.js`: bird's nest ferns on limbs and small ferns along them (`guests()` in `js/tree/broadleaf.js`), on rain trees,
  banyans, angsanas and `jungle1`. Their luck is their own: taking them away leaves the tree as it was. A nest is 24 narrow pointed fronds with a dark rib, and
  at arm's length one or two dead ones, thin and brown; quads marked `extra` (ribs, the second small fern) stay away on phones. They are marked as kind 10, because all other leaves give way
  round an eye inside a crown (`vOpen` in `NEAR_VS`) and these must not. The far pictures are taken of the near model, so the nests are in them too.
- The stem hands its width on to its strongest limb from the ground up, and the bend between them is spread over both (`skeleton()`); before, limbs that left below
  the top took the width with them and the trunk ended in a shoulder. `tube()` keeps every ring above the one before it.
- `tools/dev/trees/see.sh` keeps its page: after a change of a shader call it with `-r`, or the old one is what you see. It gives up after 110 s without a word
  and leaves the old picture: `M=500` for more than three views.
- A tree is at most 47 m high: the height has eight bits, sevenths of a metre up to 32 m, half metres beyond. Read it with `heightOf()`.
- Beach palms in lamplight 1 of 7 lean and bend up again (`LEAN`); sugar palms have round fans, their dead ones are grey.
- The sheet of tree pictures: `SHEET` in `js/shade/tree.js`, rows and columns, read by both sides. When only one side knew of two new rows, every distant tree lost its head and all tests passed; `tools/test/pictures.mjs` now compares the two.
- Limbs at arm's length: `tube()` in `js/tree/mesh.js` first drops nodes, then curves between those that stay, with rings close to the bends. Costs a sixth more than before; phones have the old way.
- Stills always draw the river's mirror (`Q.keen`), in play it comes some frames after water has been seen (answers of the first four frames do not count: what will hide the water is missing yet): the path of Bang Kachao counts 3.86 M in a still and 2.76 M in play. Measure with `?still&live` and 40 frames.
- Lakes: `ashore()` in `js/shade/land-soil.js` takes the satellite's blue out of banks, out of a bed that stands above its water and out of low hills the satellite has under the lake.
- Woods come down to lakes and rivers in a thicket (`inland < 24` in `js/land/woods.js`, not repeated in `land-forest.js`). `ashore()` in `js/shade/land-soil.js` takes the lake's colour out of its banks.
- The cloud after a long jump (`js/clouds.js`) also waits for the wood within 150 m, `planted()` in `js/land/forest.js`; high up, asleep or far from the eye it says yes at once. It holds the picture for 6 s at most (`most` in `need()`). Looked at in a browser with `HOW=foot:98.849,19.1348 node tools/dev/walk/farjump.cjs`: the wood stands before the ground does.
