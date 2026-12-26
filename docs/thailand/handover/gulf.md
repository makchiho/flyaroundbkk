# Gulf: Maeklong, Damnoen Saduak, Pattaya, Sanctuary of Truth, Hua Hin, Samui

Six places by hand, in this order; brief in `docs/thailand/places.md`, manual in `js/th/README.md`. Five stand in the plain sketch, the sixth is not begun. **None of them has ever been seen with real materials, light, people or land**: the queue for pictures was too long. That is the first thing to do.

## What stands
| place | state | triangles far / with the eye in it | meshes |
| --- | --- | --- | --- |
| `maeklong` | complete in sketch | 16k / 323k | 257, too many |
| `floating-market` | complete in sketch | 15k / 116k | 199 |
| `pattaya` | complete in sketch | 16k / about 200k in the middle of Walking Street (the test stands on the far shore and says 2k) | 113 |
| `sanctuary` | building, hall and workshop complete in sketch; surroundings thin: no sea wall, no path round the headland, no restaurant or pond | 18k / 557k | 71 |
| `hua-hin` | station, pavilion, engine and beach complete in sketch, one round of looking only | 6k / 130k | 93 |
| `samui` | nothing yet, notes below | | |

Numbers from `node tools/test/place.mjs NAME`. Sketches: `docs/thailand/shots/gulf-*-sketch.jpg` (grey signs and round trees are the sketch's way, not faults).

### Files
- `js/th/market/`: shared by all markets. `goods.js` some hundred kinds of fruit, vegetables, fish, sweets, souvenirs from seeds (`good`, `lot`, `THEMES`); `stalls.js` tables, awnings, parasols, scales, stoves, tags; `boats.js` laden paddle boats and boats for visitors.
- `js/th/maeklong/`: `track.js` the line's course in metres of the place, `train.js` when a train is near and how far awnings are folded, `stock.js` what lies on which stall, `station.js`, `hall.js` the covered market, `town.js` houses, `index.js` stalls, awnings, goods on rails, people who step back.
- `js/th/floating-market/index.js`: canal, shops, houses on stilts, three footbridges, stairs into the water, about 60 boats moored or under way.
- `js/th/pattaya/`: `line.js` street, shore and pier as lines (`along`, `street`, `beach`), `sign.js` letters on the hill, `pier.js`, `boats.js`, `street.js` Walking Street, `beach.js`.
- `js/th/sanctuary/`: `wood.js` roofs, storeys of a spire, figures, columns, ceilings; `index.js` the plan and the parts.
- `js/th/hua-hin/`: `timber.js` cream boards in red timbers, `house.js` station, pavilion and platforms, `steam.js` the engine (not named engine.js: the test replaces every import of that name), `beach.js` casuarinas, ponies, prints.
- `tools/dev/gulf/looks.sh PLACE [out.png]`: the views by which each place should be judged. `tools/dev/gulf/line.mjs`: where a railway line runs in the metres of a place.

## How to look
S = `$HOME/thai`, run from the checkout.
- `node tools/sketch.mjs hua-hin $S/shots/a.png --level 1 --w 900 --h 560 --n 2 "eye(-22,7,30,2,4,0,62)" "look(20,3,0,150,30,35,45)"`: seconds, no light, no signs, no people. `--only part,part` draws some parts.
- `tools/dev/gulf/looks.sh maeklong`: real materials, day, golden hour, night. **Newly written from commands that never got their turn, so untested.** If 400 s are not enough, drop views.
- `node tools/test/place.mjs NAME`: sets a place up in Node; all five say "all well". `$S/tools/links.sh gulf js/th/NAME/index.js` checks the imports; clean for all five.
- `python3 $S/tools/plan.py LON LAT RADIUS out.png --yaw Y`: the open map in the metres of a place.
- `floating-market` needs `&land=1`: its canals lie below the ground and the level lawn of the viewer hides them.
- In the viewer Maeklong has a stand-in train with a short round; `globalThis.trainAt = 80` stops the clock with no train near, `121` while it passes.

## Seen and never seen
Seen, in sketch only: every place from above, at eye level and inside. Never: any material, night, neon, water, sign text, crowd, sound, the true ground (tiles -3_-2, -4_-2, 1_-5 and -4_-7 are not in `th/land` yet), a real train in Maeklong or Hua Hin, a phone.

## Known faults, worst first
1. No picture with light, so colours are guesses. Suspects: the wood of the sanctuary (one brown everywhere; it needs grey weathered parts and fresh pale ones), neon in Pattaya too bright or too dark, leaves of the casuarinas.
2. All shore places set their heights by hand from a coarse height model: Pattaya has `level: 0`, the sanctuary 6, Hua Hin 10. Look first where pads meet land: sand, foot of the pier, ledge of the letters (48 m), headland, station street.
3. Maeklong makes 257 meshes. Awnings and trays should be sets of `P.copies` moved with `set(i, row)`, two draw calls a set.
4. Sanctuary: 557k with the eye in it, aim 500k. `close` was shortened at the end (from 922k); the sketch at level 1 still looks right. The arms are the heaviest.
5. Maeklong: road traffic does not stop for the train at the crossing.
6. Hua Hin: the legs of the led ponies are twelve single movers and swing stiffly; the prints do not fade; the guides walk beside ponies without a rope in hand.
7. Pattaya: Walking Street ends hard where the modelled houses stop; houses of the map behind it are not tuned to it.
8. Heights in the sanctuary, apart from 105 m in all, are worked out from the outline.

## Decisions and dead ends
- Everything that moves is a function of `clock.time()`. No random numbers, or two players see different boats.
- Maeklong asks js/th/transit for the timetable (`transit.lines`, `each`); the train itself, track and timetable are theirs. No own train in the game.
- Hua Hin: trains stop at the old wooden station on the ground, not at the new raised one 310 m south. Transit's branch has it (`moved: { 'Hua Hin': 221250 }`); until that is merged the platforms stand in the wrong place. Track at x along, z = -37; their platform reaches to z = -24.85, mine begins there. The ground of the track is a pad at -1.2, so that their platform (1.7 over the ground) is level with my floor (0.5).
- `pattaya` uses `venue`, `neon`, `umbrella`, `guard` from `js/th/patong/`. That is why the first commits of the Phuket part are merged into this branch. Its later work is not in here. If those functions change, look at Walking Street again.
- Coordinates of Pattaya joined from two plans: the second had to be moved by (+1085, -174). Already done in `line.js`.
- `roof()` closes both gables. A wing one looks through from inside needs `wing()` in `sanctuary/wood.js`, or a wall hangs across the nave.
- Sound: `canal` for still water, `surf` at the sea; plain `water` is a running stream.
- `P.path` lies on the ground, and in the flat sketch that is 0: hence `P.flat ? ... : ...` in Pattaya.
- Sanctuary: our own reading of the outline and invented generic figures; never copy a sculpture of the real house. Hua Hin: plain names, no mention of royalty, also not for the pavilion.

## Who waits for whom
- From transit: merge of the moved station. From the land people: tiles -3_-2, -4_-2, 1_-5, -4_-7 and that of Samui. From Phuket: `js/th/patong` in `thailand`.
- To kit: a casuarina as a kind of `P.tree` would help every beach; the one in `hua-hin/beach.js` can be lifted out.
- Others may use `js/th/market/`; nobody was promised a fixed interface.

## The next ten steps
1. `looks.sh floating-market`, then the other four. Write down the three worst things of each, repair, repeat.
2. Fetch land tiles for the region (`pipeline/country/README.md`), look at all five with `&land=1`, correct `level` and pads.
3. Maeklong: awnings and trays into sets; then a real train through the market, seen from 2 m.
4. Floating market: smoke from the cooking boats, ripples, reflections, washing, a cat; it is the strongest place, push it furthest.
5. Sanctuary: weathering by height and by side, scaffolding with carvers on one wing, sea wall, path, waves on the rocks.
6. Pattaya: neon on wet ground, crowds, the letters from the sea at night.
7. Hua Hin: second round of looking; rope, riders, foam line, kites; the street down to the beach.
8. `samui`: Wat Phra Yai on its islet (about 100.060 E, 9.571 N: seated golden Buddha 12 m high from 1972, broad naga stair, ring of bells, causeway, stalls at the foot) and Wat Plai Laem (about 100.067 E, 9.571 N: white Guanyin with many arms, large laughing Buddha, red and gold hall standing in a lake with fish). Check every number and both positions with plan.py and open sources; the folder `big-buddha` belongs to Phuket, use `samui`.
9. Costs again with the place test, then a flight over each place in the whole country.
10. The postcards.

Postcards: (1) Damnoen Saduak at seven in the morning from the water: a laden boat close enough to touch, smoke against the low sun, the footbridge behind. (2) Walking Street after rain at nine at night, neon in the puddles, people as dark shapes. (3) Maeklong with the train a hand's breadth from the baskets, awnings half folded, faces turned to it. In reserve: the sanctuary against the evening sea.
