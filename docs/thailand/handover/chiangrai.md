# Handover: chiangrai (seven places of the north)

Branch `th/chiangrai`. Folders `js/th/ID/`, each with `place.js` (where, level ground, what is cleared, text) and `index.js` (`build(P)`).
All six places of the list are built, plus one more: the summit of Doi Inthanon, 5 km from its chedis, is a place of its own.
**Everything was looked at only as plain sketches. No picture with materials, light, night, mirror or rain has ever been seen.** That is the first thing to do.

## What stands
| folder | what | triangles far / with the eye in it (tools/test/place.mjs) |
| --- | --- | --- |
| `white-temple/` | Wat Rong Khun: white hall with its layers of roofs, bridge over the pond, golden buildings, wishing well, way of wishes with hanging leaves, plain white houses | 20k / 545k |
| `blue-temple/` | Wat Rong Suea Ten: blue and gold hall, white image inside, two nagas at the stair, standing image behind, chedi, fountain, stalls | 9k / 248k |
| `inthanon/` | the twin chedis on their terraces, stairs, gardens with flowers, pavilions, mountain houses (`cabin.js`, also used by the summit) | 7k / 77k at the test's spot, 425k when all is counted at level 1 |
| `inthanon-summit/` | Ang Ka boardwalk on its real line, bog, mossy trees, ferns, rhododendrons, height sign, small old chedi, thermometer board | 4k / 10k at the test's spot, 360k when all is counted at level 1 |
| `mae-hong-son/` | lake Nong Chong Kham with quay, park path and two jetties, Wat Chong Klang and Wat Chong Kham; `shan.js` = tiers of zinc, metal lace, towers, a whole Shan hall `chong`, white chedi | 16k / 498k |
| `phumin/` | Wat Phumin in Nan: cross-shaped hall on two nagas, four doors, four images back to back, library, long boat, house of the hells | 10k / 381k |
| `golden-triangle/` | Sop Ruak: great golden image on a ship, gate, two elephants, river bank with two stairs and landing stages, long boats (two under way), on the hill the viewpoint and Wat Phra That Pu Khao | 11k / 215k |

The first comment in every `index.js` says what is known and what is guessed. Keep it true when you change something.

## How to look
Run from the checkout. `D=tools/dev/chiangrai`.
- Sketch, 2 to 4 s, no browser: `node tools/sketch.mjs phumin ../shots/a.png [--level 0|1|2] [--only roof,wall] "look(0,5,0,60,30,12)" "eye(0,1.7,30,0,5,0,60)"`. look = x, y, z, distance, turn, tilt, field; eye = from x, y, z to x, y, z, field.
- Sketch on the real hill: `node $D/hill.mjs golden-triangle ../shots/a.png --land $D/land-golden-triangle.json --cell 4 "look(0,3,0,120,40,16,50)" "stand(18,-112,30,-132,1.7,0,65)"`. `stand(x, z, toX, toZ, height of the eye, tilt, field)` stands on the ground; `--ask "0,0;20,-30"` prints heights. The `land-*.json` hold only the heights of plan.py. The hill is drawn in squares of 4 m, so small teeth beside pads are the sketch, not the place.
- Where can one walk to, without a browser: `node $D/walk.mjs phumin ../shots/w.png 0,30 --r 60 [--land $D/land-ID.json] "door:0,8,2"`. It floods over the same walls and floors the game reads off the models and checks every `P.point`, `P.crowd`, `P.walk` and what you name. "NOT REACHED" is also said of all that lies outside `--r`, and of a start inside water or a fountain. It draws a plan. 10 to 60 s.
- Cost and faults: `node tools/test/place.mjs mae-hong-son` (or no name: all). `node tools/test/pads.mjs`.
- Plan from the open map: `python3 S/tools/plan.py LON LAT RADIUS out.png [--yaw Y]`, then `python3 $D/show.py out.json 200 building,segment,wall,water` as text. `python3 $D/source.py LON LAT R` says whether an outline was drawn by people or found by a machine.
- With light: `node S/tools/page.js chiangrai S/shots/a.png "js/th/view.html?place=white-temple" --max 400 "await hour(9.5)" "await eye(-22,1.7,66,0,6,8,50)"`. Add `&land=1` for inthanon, inthanon-summit, golden-triangle, mae-hong-son.
- After adding or changing a `place.js`: `node tools/places.mjs`. Its `js/th/list.js` was never committed from here; it is written again on the main branch.

## What has been seen, what never
- Seen as sketches at levels 0 and 1: all seven, from above, from eye height, inside every hall one can enter. Pictures: `docs/thailand/shots/chiangrai-sketch-{wt,bt,in,su,mh,ph,gt}.jpg`.
- Walked with `walk.mjs`: white temple up to z -18 (hall, bridge and forecourt are fine; the way of wishes lay outside the radius), blue temple, Phumin, both temples and the lake of Mae Hong Son, Golden Triangle below and on the hill: all fine. Inthanon and its summit: everything within the radius is fine; not tested: the sunset terrace (-90, -60) and the western half of the boardwalk (x below -122).
- Never seen: any material, light, night, floodlight, mirror in a pond or the lake, rain, people, trees as they really are, signs with their letters, the moving boats, the places in the streamed country, any step between two levels. Never played with play.js.
- One page job for the white temple ran and was stopped at the default limit of 120 s with seven views on a crowded machine. Use `--max 400` or fewer views.

## Known faults and doubts, worst first
1. No picture with light (above). Whites may burn out (white temple, chedis), gold may be flat, `glow` values are pure guesses.
2. Mae Hong Son: the reflection of the temples in the lake is what everybody remembers. The water is an own flat with `P.still`; whether the mirror works at that size is unknown. Look from the north shore: `eye(-30,1.4,-90,14,9,40,40)`, at dusk with the lights on.
3. White temple: 545k with the eye in it, a little over 500k. Split its hall as in Mae Hong Son (house, images, roofs) or shorten `close`.
4. Golden Triangle: ship and gate are designs of our own, that the image faces the river is a guess, its height too (sources say about 15 m, 9.99 m across the knees). The prow stands before the image when you are close in front of it. The path from the elephants to the terrace has not been checked on the real land. The ends of the river wall need plants. The shops along the road are the city's plain houses. The 30 m heights put a hill on the road, so three pads cut a shelf: look at their edges.
5. Phumin: outlines there are found by a machine only; the hall's place comes from them, from its known position and from the axis of the gate. Heights, colours and the places of library, boat house and house of the hells are guessed.
6. Mae Hong Son: number of tiers, heights, colours of doors and the use of the houses behind are guessed.
7. Inthanon summit: small chedi, houses, shelter and the look of the sign are guessed; the boardwalk's line is real.
8. The golden buildings at the white temple are closed: their doors are lit panels.
9. Hard edges everywhere: little dirt, moss, stains or plants where walls meet the ground, hardly anything that moves except bells, leaves, flags and boats.

## Decisions and dead ends
- Works by living artists (white and blue temple): our own model of the building as seen from outside. No copies of murals or of single sculptures; murals inside are the kit's patterns. Keep it so.
- No royal portraits, emblems or mentions, not even in `about` texts; the two chedis are only "twin chedis". No brands on shops.
- Nobody climbs on images; the elephants' stair ends beside them.
- Generators: a part's function may be a generator, but `g.at(..., generator)` does not run one. Use push, move, `yield*`, pop.
- Mae Hong Son was 907k until each hall became three parts with their own `close` (7, 6, never). Roofs need no level 2. A part that is empty at level 0 gets its box at the origin and appears at the wrong distance: always draw something small at level 0.
- Images inside halls are left out at level 0.
- Shore places need `level` in place.js and `cap: true` pads that only dig; the river bed at the Golden Triangle is such a pad, and later pads win.
- Tiered roofs: close the top with a small hipped roof, else one looks in. Walls under stepped lower roofs must stay below the lowest lap (Phumin: 4.05 m).
- `P.tree` moves a trunk a little, so test its real spot against a path (inthanon-summit does).
- Sources read as text: Wikipedia, the Muang Boran museum, travel pages, the open map. No measurements of the ship at Sop Ruak were found; more searching is not worth it.

## What others wait for, what I wait for
- Nobody waits for anything from here. `shan.js` could serve another Shan temple; `cabin.js` other mountain villages.
- The kit is asked for nothing. New there: whatever lies under a roof gets dim, dry and warm by itself; up to 128 parts for a place.
- The river and the lake meet the water of the land module: at Sop Ruak and Mae Hong Son check that the two surfaces do not flicker through each other (lake at -1.45 m of its place, river at -7.95 m).

## Next ten steps
1. `node tools/places.mjs`, links and `place.mjs`, then a page job for the white temple: morning, before the bridge, inside, night.
2. Correct whites, gold and `glow` there; carry the numbers over to the other places.
3. Mae Hong Son at dusk from the north shore; get the mirror right before anything else there.
4. Golden Triangle with `&land=1`: bank, shelf of the road, hill, boats; then blue temple, Phumin, Inthanon, summit.
5. White temple under 500k.
6. Dirt, stains, moss and plants along every foot of a wall; worn steps; puddles on terraces.
7. Life: mist that drifts over the Inthanon terraces and through the bog at dawn, fish that ring the pond of the white temple, monks' robes on a line, lamps on the lake of Mae Hong Son, swallows round the chedis.
8. play.js through each place: gate, stair, hall, altar, back; and by boat past Sop Ruak.
9. Look at every place from 2 km and from the air, in the streamed country, and at the steps between levels.
10. The three postcards, as `docs/thailand/shots/chiangrai-1.jpg` to `-3.jpg`:
    - Mae Hong Son in the blue hour: the zinc tiers with their strings of light doubled in the still lake, reeds near, mist on the hills.
    - The white temple in low sun after rain: from the forecourt along the bridge, glass glittering, the hall upside down in the pond.
    - Inthanon at sunrise: one chedi close with its flowers wet with dew, the other behind it above a sea of cloud.
