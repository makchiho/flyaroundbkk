# Handover: ayutthaya

Five places built by hand: four temples of the old capital and the three towers of Lopburi. All five are complete in shape, ground, life and text. **None has ever been seen in the real renderer** (the one page job waited an hour in the queue and was stopped at its first picture for this move): everything below was judged in the sketch, which has no materials, no shadows and no night. That is the first thing to do.

## What stands and where
| folder in js/th | what | triangles far (level 0), parts / copies | level 1, parts / copies | with the eye in it, near things fine |
| --- | --- | --- | --- | --- |
| `chaiwatthanaram` | great prang, four smaller, eight towers, the gallery with 120 headless images, ordination hall, two chedis, river front | 18.0k / 30.5k | 173k / 204k | 326k |
| `mahathat-ayutthaya` | the field of ruins, the foot of the fallen prang, leaning towers, gallery, great hall, the head in the roots | 20.8k / 22.4k | 283k / 152k | **560k** |
| `si-sanphet` | three great chedis with porches, chapels between, the great viharn with its columns, two rows of small chedis; Viharn Phra Mongkhon Bophit whole with its great image | 23.4k / 0.9k | 317k / 14k | **500k** |
| `yai-chai-mongkhon` | the chedi of 62 m with stair and chamber, two chapels, 74 robed images, ubosot one can enter, the reclining Buddha, houses of the monks, two bridges | 15.8k / 26.9k | 229k / 196k | **557k** |
| `sam-yot` | three towers and corridors one walks through, the brick hall, lawn, fence, 24 perches for macaques | 8.4k / 3.8k | 45k / 21k | 155k |

The budget is 25k, 500k. Copies of images reach only 170 to 190 m (`far`), so they do not count from a distance.

Shared tools, `js/th/ayutthaya/` (no `place.js`, so it is not a place), all through `index.js`:
- `worn.js` old masonry. `worn(g, plan, prof, o)` is the heart: a body with mouldings whose edges are eaten, courses missing, top broken off. Also `wornWall`, `wallLine` (walls along points, with gaps), `wornColumn`, `wornStair`, `old(g, plaster, grass, age, mat, colour)` for the ink. All but the last two are generators: `yield*` them.
- `towers.js` `bellTower`, `redentTower` (lists of sections for `tower()`), `prangTower`, `meru`, and `ruin()`: one tower out of a field, by kind, how much is left, how far it leans.
- `images.js` seated images as one skin over limbs. `image()` broken ones, `robed()` whole ones in yellow cloth, `before()` works the skins out in slices ahead of `P.copies`.
- `grounds.js` `hallRuin`, `chapelRuin`, `enclosure`, `heaps`, `tufts`, `floodlight`. `roots.js` the bodhi tree and the head.

Sources stand in the first lines of each `index.js`.

## How to look at it
From the root of the checkout, after `tools/dev/setup.sh ayutthaya`:
- `tools/dev/ayutthaya/sketch.sh sam-yot /tmp/a.png --w 1000 --h 560 --n 2 "eye(-14,2,27, -6,9,0, 60)" "look(0,5,3, 55,30,20, 45)"` seconds, no browser. `--level 0` from afar, `--solids 1` adds what one bumps into.
- `tools/dev/ayutthaya/count.sh PLACE...` triangles of every part. `node tools/test/place.mjs PLACE...` sets a place up without a browser and gives the last column above; all five passed.
- `tools/dev/ayutthaya/page.sh chaiwatthanaram chai "await eye(0,3,118,0,12,0,45)" "await hour(19.6); await eye(20,2,70,0,12,0,60)"` with the light of the game. Four views to a job at most.
- `tools/dev/ayutthaya/plan.sh maha` ground plan from the open map in the frame of the place, then `outlines.py` for the numbers. It reads the origin out of `place.js`.
- `tools/links.sh` after every merge; tests `pads` and `place` pass. `solid` passed before the last merge and ran out of time after it, on a crowded machine: run it again.

Good spots (x, y, z of the eye, then of what it looks at):
- chaiwatthanaram: from the river `eye(0,3,118,0,12,0,45)`, along the images `eye(23,2.7,20,27,1.9,12,55)`
- mahathat-ayutthaya: the head lies at x -39, z 77.8; the great prang at 0, 0
- si-sanphet: the three from the side `eye(52,6,50,0,15,-4,60)`, columns `eye(-3,2.4,143,1,5,90,60)`, inside Bophit `eye(-109.5,3,-66,-109.5,8,-90,75)`
- yai-chai-mongkhon: `eye(24,16,62,0,28,0,75)`, rows `eye(-19.5,1.7,30,-27,2,8,65)`, reclining `eye(49.5,2.4,99,49.5,2,86,65)`, ubosot `eye(0,3,78,0,3.6,50,70)`
- sam-yot: through all three towers `eye(-9.5,2.9,0.3,0,2.7,0.3,75)`

`docs/thailand/shots/ayutthaya-sketch-*.jpg` show two views of each, as sketches.

## Seen and never seen
Seen, in the sketch: shape, proportions, level 0 silhouettes, level 1 from many sides, insides of Bophit, the ubosot, the chamber and the corridors, solids of Chaiwatthanaram, Yai Chai Mongkhon and Sam Yot.
Never seen: the solids of Si Sanphet and Mahathat (made, not looked at); brick, plaster, laterite, grass, gold and cloth as materials; shadows; night, lamps, floodlights; rain; trees, people and sound in place; any of them in the country with its real land, water and roads. Nobody has walked in them with the player: the stairs have steps below the 0.46 m a person can climb, but that is arithmetic, not a walk.

## Known faults, worst first
1. Materials and light unjudged (above). Ink is `p` share of plaster, `q` grass and moss, both guesses. Likely trouble: everything the same orange, too much `age`.
2. Mahathat and Yai Chai Mongkhon are about 12 % over the budget with the eye inside, Si Sanphet is on the line. Remedy: smaller `near` (180 to 240 now) for halls beside, small chedis and `halls of the monks`, smaller `near` and `close` for the images (30 to 34 and 9 now).
3. 90 to 115 meshes are made for each temple, over all levels; how many are drawn at once has not been measured (budget 40).
4. Land. The heights of the country were not there for Ayutthaya, so the river bank at Chaiwatthanaram and the canal under the bridges of Yai Chai Mongkhon (piers go 4 m down) are guesses. Check that water meets bank.
5. Heights without a source, worked out from proportions: chedis of Si Sanphet 38 m, towers of Sam Yot 21 and 18 m, Bophit's roof, most small towers, the reclining image 11.6 m. Known: Chaiwatthanaram 35 m; Yai Chai Mongkhon 62.1 m, base 15 m, corner chedis 12 m (one travel page that names the Fine Arts Department).
6. Trees at Yai Chai Mongkhon and Sam Yot are placed by judgement; the open map has none there. At the others they are where the map has them.
7. The walls round Yai Chai Mongkhon are old brick; what they really look like was not checked.
8. The upper walls of Sam Yot's brick hall show a straight joint between the kit's wall and the broken crest on it.
9. Building is slow: 14 to 32 s for a temple in `place.mjs` on a machine with load 30 to 40. Masonry costs about 5 microseconds a triangle. Everything yields, but watch for hitches on arrival.

## Decisions and dead ends
- Broken tops: running the cap to one point gave scallop shells, averaging neighbours closed the doors. Now the rim keeps its own height for the thickness of the wall, then drops to a smoothed low. Walls use `even`, columns `small`.
- Images made of balls and tubes looked like toys. One skin over limbs, eaten by noise, looks like brick and stucco; it is dear, so it is kept by its options (`before()` fills the store). All levels of a set of copies are cast in one job, so prepare them first.
- Cloth is cut along a smooth line through the faces; leaving whole faces out gave steps like stairs.
- From afar low walls are plain blocks and plans lose their notches: that is what keeps level 0 in the budget.
- Doors of the great prangs are dark plates; only the chamber of Yai Chai Mongkhon and the whole of Sam Yot are hollow. For Sam Yot the towers of `prangTower` (`base: [], porches: false`) stand on four corner piers.
- No royal names or likenesses anywhere, only years. The shrine at Yai Chai Mongkhon that shows such a figure is left out on purpose. Keep it so.
- No climbing on images: they are solid and nothing leads up to them.

## Waiting for each other
- `animals`: perches of Sam Yot are `P.point` with `kind: 'perch'`, an empty name and a height `y` over the zero of the place. Its code reads exactly that.
- `hud`, `missions`: whoever lists points as finds must leave out `kind: 'perch'`.
- `kit`: nothing missing. The branch `kit` had `show(name)` for the viewer (another place in the same page) before main did; with it one job can look at several places.
- From `landdata`, `ground`: heights and water for Ayutthaya and Lopburi.
- `js/th/list.js` is never committed from here.

## The next ten steps
1. `page.sh` for Chaiwatthanaram by day, close and far. Judge brick, plaster, grass; correct `old()` and the inks once for all places.
2. The same at 17.6 and 19.6: warm floodlights from below, dark sky, no flat white.
3. Mahathat: the head in the roots at arm's length. It is the one picture everybody knows.
4. The other three, inside Bophit and the corridors of Sam Yot as well.
5. Bring Mahathat, Yai Chai Mongkhon and Si Sanphet under 500k; measure draw calls.
6. Walk each with `play.js`: up the stair of Yai Chai Mongkhon to the chamber, through the corridors, into Bophit and the ubosot.
7. Where things meet the ground: dirt, fallen plaster, more grass and creepers in the joints, dead leaves under the bodhi tree, dark rain runs below ledges.
8. Something moving in every view: the ends of the yellow cloth, incense smoke, pigeons lifting off the prang, a longtail boat on the river, a train past Sam Yot.
9. Set them on the real land when it is there: bank, canal, roads up to the gates.
10. Rain: wet brick turns dark, puddles stand in the worn floors.

Three postcards to aim for:
1. Chaiwatthanaram at golden hour from across the water: the prangs against the sun, their reflection, a boat's wake leading in.
2. Yai Chai Mongkhon at night or after rain: the row of robed images running away into the dark, lamps on wet brick, the great chedi lit above.
3. The stone face in the roots, close enough to touch: moss, a dead leaf, one gold flake, morning light from the side.
