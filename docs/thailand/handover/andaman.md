# andaman: the limestone and the places by the Andaman Sea

Six places in the order of `docs/thailand/places.md`, all built, all through `tools/test/place.mjs`. **None of them, and not one line of
`js/shade/limestone.js`, has ever been drawn by a graphics card.** The queue for pictures never came round. That is the first thing to do.

## What stands, and where
| file | what |
| --- | --- |
| `js/th/karst-field.js` | the rock as a sum in space: `field(rock)` -> `f(x, y, z)` > 0 inside. The head of the file lists every option. `skin()` makes triangles of it, `ledges()` finds where plants can stand. Pure, runs in Node and workers |
| `js/th/karst.js` | `yield* karst(P, name, rock)` = one rock as parts with three levels, trees and solids; `yield* rocks(P, name, list)` = many small ones as one part; `stone(P)` = the skin of the stone, first line of every `build` |
| `js/shade/limestone.js` | `limestone(q, N, px, h, dry, out leaf)` in GLSL: grey, black runs, ochre and rust under overhangs. `LIME_MAIN`: the same for `rock` in a place, with tide line and shrubs, and `sand` by the sea (wet band; foam) |
| `js/th/andaman.js` | sand and foam, long-tails, speedboats, tour boats, ferry, kayaks, buoys, `fleet` (they bob and are solid), `walkway` (piers, stairs, rails), `lane` and `shack` (rows of little shops), `parasol`, `palms` |
| `js/th/ko-tapu/` | Khao Phing Kan and Ko Tapu: both rocks, the leaning face, two beaches, stalls, way round the cliff, buoys, boats |
| `js/th/railay/` | Railay and Phra Nang: headland with cave and dripstone, hidden lagoon, Thaiwand, north wall, islets, two beaches, path, lane, floating pier |
| `js/th/maya-bay/` | the whole of Ko Phi Phi Leh, the bay, boardwalk, floating pier behind, sharks |
| `js/th/ko-panyee/` | 227 houses on piles from their footprints (`houses.js`), mosque, school, floating pitch, piers, fish farm, its rock |
| `js/th/phi-phi/` | isthmus with two beaches, lanes, pier with ferries, great walls on both bays, two viewpoints with their stairs. Other houses are the map's |
| `js/th/tiger-cave/` | cliff and peak, a stair of exactly 1,237 steps with a number at every hundredth, terrace with the golden image, chedi and footprint, cave behind a hall, pagoda, stair and path to the valley |
| `tools/dev/andaman/` | helpers, below |

Triangles by `tools/test/place.mjs` (with the eye in the place; no trees, no people): far / near, meshes:
ko-tapu 10k / 290k, 110. railay 17k / 144k, 56. maya-bay 21k / 350k, 84. ko-panyee 15k / 302k, 99. phi-phi 22k / 122k, 71.
tiger-cave 23k / 339k, 84. Everything of railay at level 1 would be 510k, of maya-bay 580k: check with `stats()` in the middle of the bays.

## How to look
- `node tools/dev/andaman/sketch.mjs tiger-cave out.png --land 1 --stone 1 --w 800 --h 500 "eye(140,40,130,-20,85,90,75)"`: no browser, 10 to 90 s.
  `--stone 1` works out the real `limestone()` dot by dot (translated from the GLSL by `glsl.mjs`, so change the shader and look again);
  `--land 1` puts the survey's land with the pads of the place under it (only tiger-cave and phi-phi have a file in `land/`; make others with
  `landgrid.py PLACE lon lat x0 z0 x1 z1`). Magenta is only the colour that copies bring themselves; trees are green balls.
- `tools/dev/andaman/count.sh PLACE`: triangles at levels 0 and 1. `outline.py`, `footprints.py`: shapes out of a plan of `S/tools/plan.py`.
  `landfit.py`: does the survey lie where the map has the island?
- `node tools/test/place.mjs ko-tapu`: sets it up, says what breaks (10 to 50 s each).
- The job that never got its turn:
  `node S/tools/page.js andaman S/shots/tapu.png "js/th/view.html?place=ko-tapu" --w 900 --h 560 --n 2 --max 1000 "await eye(-98,10,-9,-79.5,9,-90,50)" "await eye(-50,3,-150,-79.5,10,-90,45)" "await eye(-60,3.6,30,-84,9,30,70)" "await hour(17.6); await eye(-101,8.6,-12,-85,6,-30,70)" "await eye(60,8,190,-30,28,0,50); console.log(JSON.stringify(stats()))"`
  The view shows a lawn at 0 instead of the sea unless `&land=1`.

## Seen and not seen
Seen, in sketches: the shapes of all six from several sides; the stone (counted out) on ko-tapu, maya-bay and tiger-cave, see `docs/thailand/shots/andaman-*.jpg`;
phi-phi and tiger-cave on the survey's land.
Never seen: the shader on a card (does it compile? on Windows?), its relief and bumps, wet sand, foam, real trees on the ledges, people, lamps,
night, the real sea, any place in the running game, walking on any of it, a boat meeting a rock. No frame time was measured.

## Known faults, worst first
1. **The rock is too smooth.** Without `--stone` it looks like clay. With it the runs and the rust are there, but the shape under them is still
   round and soft. Real karst has sharp flutes, crisp ledges with a shadow below them, black mouths of caves, deep overhangs, curtains and rows of
   stalactites under every one of them, not only at Phra Nang.
2. **No tree hangs over an edge.** `ledges()` in karst-field.js plants only where there is rock 2.6 m and 5 m below, upright. Wanted: trees that
   lean out from the lip, roots down the face, creepers and curtains of leaves from the edges, cycads and pandanus on the walls.
3. The runs are a little like a zebra from the middle distance: too even in width. Vary `run` and `thin` with `big`, let some start at a ledge.
4. Level 1 of large rocks has a grain of 3 to 4 m, so ledges below that vanish; at 40 m the finer level comes and one may see it pop.
5. phi-phi: the hills between the modelled walls and the land are the survey's, round and without cliffs; the seams were seen only from afar.
6. tiger-cave: steps are bare concrete; no monkeys; walls of the gorge to the valley are plain; the hall before the cave is grander than the real,
   low one; where things stand on the terrace, and which way the image looks, is a guess, as are height and storeys of the pagoda.
7. ko-panyee has lanes of 47k triangles in one part (above the 40k agreed): cut it in two.
8. Interiors are rows of shelves. Nobody cooks, no laundry, no nets being mended, no cats.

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
- A build runs twice (page and worker): the same parts in the same order, no Math.random().

## Waiting for each other
- New in `js/land/height.js`: the land raises towers of limestone out of the survey's cones by itself. Written after these places; nobody has checked
  yet whether it now sticks out of our rocks at Railay, Phi Phi and the Tiger Cave.
- From us: `ground` waits for the word that `limestone()` is right. `animals` could give monkeys at tiger-cave and Phra Nang, monitor lizards.
- From others: nothing blocks. The pictures need `th/` tiles of Phang Nga and Krabi for the land round the places.

## The next ten steps
1. `S/tools/links.sh andaman`, then the page job above. Make the shader compile, then look at ko-tapu by day, 17:30 and at night.
2. Correct the colours against the sketch pictures; tell `ground`.
3. Sharper rock: fluting and pockets as real shape at level 2 and as strong relief at level 1; ledges with a hard lip; deeper `notch` and `hollow`.
4. Dripstone everywhere: rows of stalactites (copies, three or four models) under every overhang that `dry` finds, columns in the caves.
5. Trees over the edge, creepers, roots (a second pass in `ledges()` that looks for lips and leans the tree outwards along the normal).
6. All six with `&land=1`: seams, floating things, sand against water, trees on paths; `stats()`; people on the right heights.
7. Walk with `S/tools/play.js`: up the 1,237 steps, round Ko Tapu, over the piers and lanes, into both caves. Drive a boat against a rock.
8. Water at the foot: pale turquoise over sand, dark over rock, foam that breathes, wet black band. Settle with `ground` who draws the shallows.
9. Life: long-tails coming and going with spray, cooks, laundry, nets, football on the floating pitch, monkeys on the stair, swifts at the cliffs.
10. Night: lanterns in the lanes, squid boats with green lamps on the horizon, the lit image on the peak, glowing plankton at Maya Bay.

Three postcards to aim for:
- Ko Tapu at 17:40 from under the dripstone of the cave opposite, a long-tail drawing a bright line through the water between.
- Maya Bay from the water line, bow with its coloured cloths very near, the walls closing round it, one beam of sun on the sand.
- Wat Tham Suea before sunrise: the last flight of steps with its lamps, the golden image above, towers of rock standing in mist as far as the sea.
