# Handover: chiangrai (ten places of the north)

Branch `th/chiangrai`. Folders `js/th/ID/`, each with `place.js` (where, level ground, what is cleared, text) and `index.js` (`build(P)`).
All six places of the list are built, plus one more: the summit of Doi Inthanon, 5 km from its chedis, is a place of its own.
An eighth is new: the tea hills of Mae Salong. A ninth too: the morning market of Mae Salong. A tenth, asked for by the owner: Wat Ming Mueang in Chiang Rai.
The first seven have been seen with materials, light and the real land on the test page. Each was also walked in the game itself, half a minute at most.

## What stands
| folder | what | triangles far / near (level 1) / more round the eye (level 2), from tools/test/place.mjs |
| --- | --- | --- |
| `white-temple/` | Wat Rong Khun: white hall with its layers of roofs, bridge over the pond, golden buildings, wishing well, way of wishes with hanging leaves, plain white houses | 20k / 305k / 160k |
| `blue-temple/` | Wat Rong Suea Ten: blue and gold hall, white image inside, two nagas at the stair, two turquoise guardians (`guardian.js`), bowls with floating candles, standing image behind, chedi, fountain, stalls | 10k / 173k / 346k |
| `inthanon/` | the twin chedis on their terraces, stairs, gardens with flowers, pavilions, mountain houses (`cabin.js`, also used by the summit) | 6k / 50k / 75k |
| `inthanon-summit/` | Ang Ka boardwalk on its real line, bog, mossy trees, ferns, rhododendrons, height sign, small old chedi, thermometer board | 4k / 7k / 3k at the test's spot |
| `mae-hong-son/` | lake Nong Chong Kham with quay, park path and two jetties, Wat Chong Klang and Wat Chong Kham; `shan.js` = tiers of zinc, metal lace, towers, a whole Shan hall `chong`, white chedi | 16k / 308k / 160k |
| `phumin/` | Wat Phumin in Nan: cross-shaped hall on two nagas, four doors, four images back to back, library, long boat, house of the hells | 10k / 221k / 586k |
| `golden-triangle/` | Sop Ruak: great golden image on a ship, gate, two elephants, river bank with two stairs and landing stages, long boats (two under way), on the hill the viewpoint and Wat Phra That Pu Khao | 12k / 126k / 292k |
| `mae-salong/` | tea hills: `rows.js` lays hedges along the contours of the real land (three real outlines, 26 km of rows in one of them), `pick.js` = women who pick, a gesture of its own; tea house, terrace, pavilion, lookout | 25k / 68k without the tea, which the test cannot count (its land is flat) |
| `mae-salong-market/` | the village street, 70 m, on the real lane of the village's morning market (99.6259, 20.1660), just above the main street: `houses.js` (14 Yunnanese shophouses, the gate), `wares.js` (noodles, dough sticks, steamers, mats of greens, tea shelves), `index.js` (stalls, terrace, lanterns, folk). `mae-salong/yunnan.js` holds what both share (grey roofs, fretwork, lanterns, tea tables) | 176k at the worst spot, 17 draws |
| `ming-mueang/` | Wat Ming Mueang in Chiang Rai (not the one in Nan): `red.js` = ordination hall, `white.js` = assembly hall, `gable.js` = their roofs: slopes that hang through, a ridge that climbs to the front, barge boards in steps with painted naga heads, panelled gables, valances; `yard.js` = bronze image under its cloth, chedi, gate, well, pillars, `ornament.js` = crest, birds, devas, plinth, `behind.js` = monks' house and small hall | 10k / 161k / 13k; worst spot 339k, 10 draws of its own |

The limit of 500k is meant for level 1. Whole frames while walking in the game: 0.8 to 2.5 million triangles, 44 to 238 calls (play.js).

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

## Own pieces worth knowing
- `white-temple/lawn.js` (mown stripes, blades, fallen leaves, stains at the feet of white walls), `glitter.js`, `flame.js`, `lilies.js` (lilies also used at Mae Hong Son); `blue-temple/serpent.js` (nagas: also Phumin's two and the ship's prow at Sop Ruak); `mae-hong-son/breath.js` (sheet of mist over a lake at dawn, a `P.skin` with `after`), `reeds.js`.
- `P.skin({ after })` runs when everything is lit, water too, and may change gl_FragColor. The uniform `uDay` is the true direction of the sun; `uSun` is the moon after dark.
- The sea of cloud below Inthanon is in `js/sky/mist.js`: in mist it deepens for whoever stands high. It acts on every high mountain; Doi Suthep was not looked at.
- With a warm page: `node tools/dev/chiangrai/bench.cjs` (first lines say how), triangles part by part: `node tools/dev/chiangrai/cost.mjs ID`.

## What has been seen, what never
- Test page with real land: all eight, by day.
- Game, on foot: White Temple over the bridge into the hall; Blue Temple up to the image; Phumin up between the nagas and round the four images; the Golden Triangle's terrace and down the river stair to the raft; both great stairs of Inthanon and the small one from the car park, to the top; the first stretch of the summit's boardwalk; the Golden Triangle's hill by both stairs to the old temple and the viewpoint; Mae Hong Son in all four halls, and out of the lake up the steps. Swum in the White Temple's pond and in Mae Hong Son's lake.
- Game, in rain, from a tuktuk on or beside the nearest road, and from the air at about 300 m: all seven, one or two pictures each (the two on Inthanon from the air in clear weather only).
- Game, on foot, last round: the boardwalk's loop and its spur to the bog; Inthanon's garden pond swum across and climbed out of; the bog waded; Mae Salong's yard, terrace and tea house; Phumin in by the north door, round the images, out by the south door.
- Mist in the game: `weather.set('mist', 0)` of js/mod/weather.js; `force` counts only while the weather is live, not after `--clear`.
- The morning market of Mae Salong: its own `clear` (with `roads: true`) takes the map's canopies, small sheds and lane away; `js/aside.js` has no part in it. The long shed stays behind trees. Stalls, breakfast tables and steam are there from 5:24 to 9:12; they come and go only while the player is 24 m away. Tea is tasted from 9:24 to 17:30. Walked in the game at 5:42, 7:00 and 10:30 from the road to the far end and on to the terrace: nowhere stuck, 880k to 1180k triangles and 86 to 116 calls for the whole picture. The end of the street, the alley, two tea shops, the noodle shop and the one with dried plums were walked at 7:00, a purchase made at the first stall and the street seen in rain. The one who sells stands 0.8 m behind the middle of her table: further back, the talk went to whoever strolled by. Bare gables have `bare: 1 | -1` in `HOUSES` (window, round fretwork, firewood). Not tried: a phone.
- Striped jackets: `hill` in js/th/folk/who.js weighs 1.5 instead of 5, so that about one in three above 750 m wears one, the others are farmers, sellers and villagers; the sellers here and the pickers of the tea hills are mixed the same way. New dresses for `hill` in js/th/folk/cast.js would still be welcome.
- `arrive` is set in all nine places and each was looked at in the game (put down by `play.enter` with the spot of `arrival()`, not by the menu's own jump). At Sop Ruak one has to stand 40 m off: nearer, the picture cuts off the head of the image. 'mae-salong' in js/play/hud/thailand.js is the tea hills, 3.7 km east of the village; the market has a line of its own there now, 'mae-salong-market'.
- The land folds into sharp triangles where a lane is cut into a slope (its mesh is coarse); beside the tea house bushes hide it. Pads along the lane made it worse.
- Game: Mae Salong's footpath down to the lookout, over the road; the White Temple's bridge at 18:33; past the great image at Sop Ruak and up the river in a longtail boat.
- Never seen: Mae Salong in the game at night or in rain; the murals on a phone; the steps between levels while moving; frame rate on a real graphics card.

- Ming Mueang: seen on the bench at noon and dusk, arrival in the game at 11:00 and 18:54, walked in the game from the yard out to the street and back through the gate, up into both halls, round the chedi to the houses behind. Set down between the offering tables and the foot of the standing image, the walker could not get out by himself (the tool had put him there). Never seen: rain, night after eight, phone.

## Known faults and doubts, worst first
1. Inthanon, great stairs: now and then a visitor close to the player stands in the steps up to the waist; those further off are right. The near ones belong to `js/th/folk`. Cause not found.
2. Dearest spots by tools/dev/worst.mjs, with the thinner images of the kit: Mae Hong Son in the hall of Chong Kham 342k, White Temple 328k, Phumin 342k, Blue Temple 304k.
3. Houses on slopes stand on a foot of concrete as high as the ground falls under them (`floor()` in js/worker.js, up to 4 m and more). Looked at closely at the Golden Triangle: plain, but right. None left at Mae Hong Son since the town was levelled.
4. Mae Salong: the mist lies only in the bottom of the valley, not as a sea below the terrace: `over` in js/sky/mist.js needs the eye 500 m over the floor, here it is about 195. The real squares round it are in the samples now: roads run where the rows had been left out for them. A row of tea stops the player (`wood()`: a hard core under the leaves, only in the model at level 1); with a run and a jump one goes over it. `trumpet` stands in for cherry trees. Tea house and terrace are designs of our own. The White Temple's canal and moat: nobody has swum there. The player is lit on its porch after dark by `uRoom` (js/play/hero/key.js); the other people are not.
5. Golden Triangle: ship and gate are designs of our own; that the image faces the river and its height are guesses. Bare earth on the slope cleared for the view.
6. Inthanon: steep cut banks beside the great stairs; some shrubs stand on stems like lollipops.
7. Phumin: outlines are found by a machine only; heights, colours and the places of library, boat house and house of the hells are guessed.
8. Mae Hong Son: number of tiers, heights and door colours are guessed. Its `level` was set by eye so that the lake lies in the town.
9. Pads: `land-*.json` hold raw radar heights with the trees in them. The land of the game has the wood taken off and is smoother, by 20 to 30 m on wooded hills. Set pads by asking `land.at` in the page, never from those files: pads taken from them made a shaft on the summit and a tower of rock at the Golden Triangle.
10. Stairs steeper than about 40 degrees stop the player (White Temple, repaired with a slope by `P.bump`). The others here are between 24 and 36 degrees.

- Ming Mueang: from the map come the outlines of both halls, the streets and the houses at the back. From free photographs: that the southern outline is the red hall and the northern the white one, colours, roofs, what stands in the yard. Estimated: all heights, the exact places of chedi, well, small pavilions and the southern way in. The carving is the kit's, not a copy of the real panels; the figures are stylised. The paper lanterns between the halls are my addition, not in the photographs. On the test page a faint round edge shows high in the evening sky over the lamps; it was not in the one evening picture from the game.

- The market of Mae Salong was moved 3.7 km west into the village (the open map has "Mae Salong Morning Market" and "Fresh Market" there, by Shin Sane Guest House). The lane lies along the hill: the street, 70 m long, varies by about a metre there, and the land falls 15 % across it. The map's houses within the outlines of `clear` give way (not counted), one of them only because the front steps the game adds to it stood across the gate: tools/dev/gulf/at.mjs does not show such steps, a walk in the game does. The lane from below had a profile of its own 3 m under the level ground, so its last 30 m are cleared (`roads: true`) and built as a ramp of our own (`lane()`), 26 % at its steepest. The tea garden under the terrace is an addition. Walked in the game at 7:18, 141 m without a stop, from the foot of the ramp through the street, over the terrace and out at the western end, where the paving meets the real lane; notes above that speak of the long shed, the road or the mist below the terrace are about the old place. Its rows are those of the tea hills (`mae-salong/rows.js`, `mae-salong/hedge.js`, now shared); the land shows bare earth wherever it is steep, so a skin of grass (`turf`), tufts and ferns lie over it. Rain at 7:30 and haze at 6:36 (on an emulated phone) were seen at the new place, mist and deep night not.

- White Temple, fresh look: `glitter.js` had darkened plaster, tiles and carving by 5 to 30 % to leave room for the glitter, so the white was grey by day; now 0.95, 0.84 and 0.70 to 0.96. The pits hold `lick()` of `flame.js`: swaying hooked flames of our own, close together. The real pits hold sculpted hands: they stay out (living artist, no copies of single sculptures). Lamp posts end in a flame instead of a globe: an invention, no source. The golden hall and the washrooms are drawn in full only from 34 and 20 m: worst spot 437k before, 328k now. No description or caption found speaks of chimes under the eaves (open photographs could not be looked through: Wikimedia refused the requests of this machine), so none belong there; the nearest is the covered way, whose tin leaves one visitor likens to chimes.
- Wat Ming Mueang: no lamp posts in the yard any more (no photograph shows them); one arrives further left, so that the posts of the canopy stand beside the Buddha.
- The game's `--at` of tools/dev/play.js, fed from an own sum of longitude and latitude, put the player up to 25 m off at Mae Salong and outside the fence of the White Temple: to judge an arrival use `arrival()` of js/th/index.js.
- Seen in the game this round: both temples in rain at 15:00 and by day, both at dusk on an emulated phone (size and touch only, not its speed); the bridge walked to the door, nothing in the way.

## Decisions and dead ends
- No cliff in the pads beside a road of the map: js/cut.js keeps the road's bank with a dot a metre, and at a cliff it stands up as a ridge of earth. Let the bed slope (Mae Hong Son: `soft: 3.7` under the quay).
- Water to swim in: a pad with `pool` needs `level` in place.js, or nobody knows of the water (White Temple). The bed keeps 2.4 to 3 m inside the rim, for the net of the land is coarse; a second pad with `pool` that leaves the height alone reaches to the rim.
- A pond with a wall of its own: the bed pad lies inside the outline (`inner()` of Inthanon's place.js) and the wall goes down 1.7 m, else a trench opens outside the wall and nobody gets in.
- On the grounds of a temple the player climbs 0.7 m at most: whoever falls into the water needs steps to walk out by (Mae Hong Son's quay).
- A lawn or paving with holes (`P.paving`) takes its height from the land at every corner, those round a pond too, and sinks: give it `y`.
- `turn` of a pad: the long side d points along (sin turn, cos turn) in x, z. Inthanon's pads had the wrong sign and the lawn lay over the stairs. `under()` in its place.js cuts pads for a stair and works the angle out.
- `cap: true` pads with a long `soft` make a river bank; a short one makes a cliff (Golden Triangle).
- Start the test page only after `node tools/places.mjs`: pads come from the generated list.js.
- Works by living artists (white and blue temple): our own model of the building as seen from outside. No copies of murals or of single sculptures there. Phumin's paintings are from the 1890s; `phumin/mural.js` draws our own figures in that manner on a canvas, not after a photograph. It paints within 60 m and gives the picture (about 40 MB with its smaller copies, a quarter of that on phones: 2048 wide) back beyond 110 m.
- No royal portraits, emblems or mentions, not even in `about` texts; the two chedis are only "twin chedis". No brands on shops.
- Nobody climbs on images; the elephants' stair ends beside them.
- Generators: a part's function may be a generator, but `g.at(..., generator)` does not run one. Use push, move, `yield*`, pop.
- Mae Hong Son was 907k until each hall became three parts with their own `close` (7, 6, never). Roofs need no level 2. A part that is empty at level 0 gets its box at the origin and appears at the wrong distance: always draw something small at level 0.
- Images inside halls are left out at level 0.
- Shore places need `level` in place.js and `cap: true` pads that only dig; the river bed at the Golden Triangle is such a pad, and later pads win.
- Tiered roofs: close the top with a small hipped roof, else one looks in. Walls under stepped lower roofs must stay below the lowest lap (Phumin: 4.05 m).
- `P.tree` moves a trunk a little, so test its real spot against a path (inthanon-summit does).
- Sources read as text: Wikipedia, the Muang Boran museum, travel pages, the open map. No measurements of the ship at Sop Ruak were found; more searching is not worth it.

- Ming Mueang: `level` is 397.25, not the 398.3 of the first height read: that stood a metre over every street round it. Lamps there are 0.14 to 0.34, only the altars 0.8; at 0.8 throughout the yard was as flat as noon. The red roof is `pantile` in a brown red, because glazed `tile` turns magenta under a blue sky. The halls reckon with a muted roof (`mute: true`) 0.16 m below the drawn one (`SKIN`); without that their eave brackets come through the hollow slopes.

## What others wait for, what I wait for
- Nobody waits for anything from here. `shan.js` could serve another Shan temple; `cabin.js` other mountain villages.
- The kit is asked for nothing. New there: whatever lies under a roof gets dim, dry and warm by itself; up to 128 parts for a place.
- The river and the lake meet the water of the land module: at Sop Ruak and Mae Hong Son check that the two surfaces do not flicker through each other (lake at -1.45 m of its place, river at -7.95 m).

## Next steps
1. A real phone: nobody has seen these places on one.
2. Mist that drifts over the Inthanon terraces at dawn, monks' robes on a line, swallows round the chedis.
3. Dirt, moss and plants along the feet of the walls that still look new; worn steps.

`chiangrai-6.jpg` (White Temple, 18:33) is new again with the thin veined lily leaves and flowers of 17 narrow petals; `chiangrai-7.jpg` is the market of Mae Salong at 7:00 at its new place, `chiangrai-11.jpg` the same from over the garden at 7:36 (`h=7.6`, `eye(-14,13,44,6,1,0,60)`), `place=mae-salong-market&land=1&w=clear&h=7`, `eye(9.5,2.3,2.2,30,3.0,-1.6,62)`.

`chiangrai-6.jpg` was taken again with the whiter plaster and the new pits, `chiangrai-12.jpg` is the way between the pits, both `place=white-temple&land=1&w=clear&h=18.55`, `eye(-22,1.7,66,0,6,8,50)` and `eye(0,2.4,59,0,5.5,0,56)`.

`chiangrai-8.jpg` and `chiangrai-10.jpg` (Wat Ming Mueang, 11:00 and 18:36) were taken again without the lamp posts: `eye(-14.2,2.2,19.3,0,3.9,14.4,62)`. `chiangrai-9.jpg` is older: one of the lamp posts taken away since still stands small at its left.

`chiangrai-13.jpg` and `chiangrai-14.jpg` are the Blue Temple from the plaza at 19:00 and inside at 18:36: `place=blue-temple&land=1&w=clear&h=19` (18.6), `eye(-5.5,1.7,38,0,6,0,66)` and `eye(0,3.5,9.5,0,5.1,-10,60)`.

## The Blue Temple, second round

- By day the white image was grey and at dusk the front lay in the dark. A lamp of `P.lamp` lights nothing much higher than itself less four metres (kit/glow.js), so the one over the image hangs at 12 m; the lamps of the hall burn by day too (fourth number of `P.flood`).
- Sources: a pair of nagas, angel-like guardians in turquoise at the entrance, bowls of water with lotus candles for donations, blue with gold inside and out are described by visitors. Guessed: how many guardians there are, where they stand, what they look like (ours is the common type of temple guardian, not the sculptures there), the violet of the nagas' fins, where the bowls stand, the lamp posts in the shape of a lotus bud, the colour and strength of the light. Left out: the sculpted mouth of a demon at the way out.
- In kit/shade.js the scales of nagas no longer get "odd pieces of other colours": those drew green stripes across every blue naga.
- Seen in the game at 10:00, in rain at 15:00, at 18:48 on an emulated phone, and walked from the plaza to the image at 19:00.

## Fresh eyes on Mae Hong Son, Phumin, the Golden Triangle and the summit

- **Mae Hong Son**: one arrived 160 m away and saw a strip of roofs. Now one stands on the round jetty in the lake. The street between lake and temples is `clear` without `roads`, so it stays but has no power poles and wires (whether there are any in fact was not checked).
- **Phumin**: one arrived behind a pier of the gate; now on the cross way, nagas and hall before one. Four lamp posts on the way in are gone.
- **Golden Triangle**: looked at at dawn and by day, nothing changed.
- **The summit**: the lamp posts at the sign and at the trail are gone, the crooked trees stand 0.9 m further from the planks. The way to the boardwalk began on the road with slabs that floated, and one stuck in them: beside a road the game cuts the land lower than `P.ground()` says, `tools/dev/gulf/at.mjs` shows the true height. Slabs begin on the levelled ground now. Walked in the game: from the road onto the boardwalk, and from the car park to the highest spot. The last metres before the boardwalk are half overgrown.
- `chiangrai-15.jpg` Mae Hong Son 18:36 (`h=18.6`, `eye(-4,1.7,-1,-20,0.4,-2,60)`, the bank before the wall), `chiangrai-16.jpg` Phumin 8:36 (`eye(-8.2,1.8,28,1,4.2,8,62)`), `chiangrai-17.jpg` the boardwalk in cloud, from the game itself (`W.force.hill = 0.9`; the bench has no cloud).
- Blue Temple and Phumin tilt the first look up a little (`pitch`): roof and spire are whole in the first picture, seen in the game.

## Phu Chi Fa (`js/th/phu-chi-fa/`)
- The ground is `rock.js` (`relief` in place.js): LAND is the open survey (Copernicus, every 45 m; the land of the game was about 60 m too low at the tip), RIM the cliff line of the open map, which faces south and south-east, PATHS and WAY_UP its footpaths. Get the same numbers with `tools/dev/plan.py 100.45407 19.85027 900 out.png`.
- Sourced: rim, paths, viewpoint, car park, 1,628 m, path of earth steep at the end, 750 m from the car park. Guessed: how upright the wall is and how deep (some 80 m at the tip), the bay in the rim west of the tip (made so that one sees the wall on arrival), rope and posts, boards, stalls, stones, how many people sit where. Children who sing on the way up are told of in an article and are left out.
- People come for the sunrise by hours: from 4:54 on, most are gone by 8:36.
- The sea of mist is the sky's own (`js/sky/climate.js`, `js/sky/mist.js`) and needs no rule for this place: counted day by day, its strength at 6:30 is over 0.6 on 87 % of the mornings of November, 97 % in December, all of January, 68 % in February; it thins from 7:36 and is gone by ten. At Mae Hong Son 84 to 90 % from November to January, at Pai 97 to 100 %. The test tool starts with clear weather: say `W.set('live', true)` (js/mod/weather.js) or there is none. The bench has none.
- Before the sun (4:24 to 6:30) people climb the path, every second one with a light: the copies `torches` follow the walkers through `rowsOf` and `roundOf` of js/mod/people.js, 24 numbers to a person. A tea stall stands at the edge of the meadow. Both guessed.
- The lawn round the tea stall takes the light of its lamp since the kit was mended; `chiangrai-22.jpg` shows it (`8; shot; 1 gas; shot`, the second picture). `tools/dev/chiangrai/probe.mjs` tells who and what stands of a place in the running game.
- Seen in the game: arrival 6:54 (also emulated phone), 9:00; walked from the car park to the tip, nothing stuck. Not seen: rain, driving up the road, a real phone. Blades of grass still come through the path here and there outside the hill of rock.js.
- `chiangrai-18.jpg` from the air at 7:09, `chiangrai-19.jpg` where one arrives at 7:00, `chiangrai-22.jpg` the tea stall at 5:15 (-129, 27, bearing 22), all from the game with its own weather, nothing forced.

## Su Tong Pae (`js/th/su-tong-pae/`)
- `line.js` holds the line of the bridge from the open map and the height of its floor. The last stretch, bend to hill, is drawn as one straight line (at most 1.3 m off the map), because `P.file` walks monks only from one point to one other.
- The fields are the game's own: `ground: kind 5` over VALLEY, trees and houses cleared with `grass: true`. Water, stubble and young rice come from js/land by field. The stream under the bridge was in the game's land already.
- Sourced: line, steps, places of the small houses, 2 m wide, floor of bamboo on given posts that are all different, about seven monks at six in the morning, golden image in the Burmese manner in a hall on the hill, open since 2012, a coffee shop at the temple end. The articles say 500 to 600 m; the bridge here is 298 m, 421 m with the way up as walked.
- Guessed: rail, shelter at the bend, flags, boards, the shape of the hall (the kit of Chong Klang, made smaller), huts of the monks, height of the floor (some 1.5 m over the fields).
- The monks go from 5:42 to 7:36, a little later than told, because in December it is light only then.
- Walked in the game from the lane to the image, nothing stuck. Seen at 6:42, 7:03, 7:12, 9:00, 17:36 (emulated phone), 21:00. Not seen: rain, a real phone.
- `chiangrai-20.jpg` monks on the bridge 7:03 (16, -8, bearing 63), `chiangrai-21.jpg` the arrival 7:12, both in clear weather; `chiangrai-23.jpg` the arrival 7:18 in the fog that lies there by itself on most mornings of the cool season.
- The mats of the floor: each begins its weave somewhere else, one in three lies the other way about, two in five are old (darker, sagging up to 6 cm), three in ten are mended with a piece under a lath, their ends lie askew over the next one, and loose straw sticks out at the edges near the eye. How worn they are is guessed.
- The small pale ball in the sky left of the Blue Temple at night is the moon, no lamp: seen from two spots 8 m apart it keeps its place against the clouds.

## Phrae: teak house and dye yard (`js/th/phrae-teak/`)
- `lace.js` = fretwork (hanging lace, balusters, arches, half-sun gables, barge boards), `house.js` = walls, stair, verandahs, roofs, `rooms.js` = furniture, `yard.js` = vats, shirts, lengths of cloth, racks, `held.js` = what the dyers hold, drawn in the axes of a hand that does the act `shovel`; another act needs other axes.
- It stands on Charoen Mueang Road at the roundabout in place of nameless houses of the map, 39 m from the pin of Phrae (100.1403, 18.1446). Arrival works from there because the limit is 40 m; the pin would sit better on the house: 100.14035, 18.14425. The long hall beside the yard is the map's own; its edge sets the limit at x -16.7.
- Sourced (articles on the old houses of Phrae and on mo hom): two storeys, high hipped roof, carving on gables, eaves and over the windows, a carved open band, a square porch in front, base of masonry about a metre high, craftsmen from China; earthen jars, cotton that comes out green and turns blue in the air, dipped again and again, shirts without collar with short sleeves and ties.
- Guessed: this house as a whole (it copies none), measures, plan, stair, colours, coloured glass, furniture, the merchant's marks, the map on the wall. The dyers of Phrae work in Ban Thung Hong, some 4 km north; a yard beside a house in the old town is made up, so are its vats, racks, froth, stick and the hours (7:00 to 19:36).
- The two dyers use the act `shovel`: his stick goes through both hands into the dye, her cloth over the rim. Whoever moves a vat has to move its dyer.
- `pyramid()` with much `sag` lets the tiles dip through the boards beneath (12 cm); here it is 0.02.
- Walked in the game: street, porch, hall, stair, upper hall, upper verandah; gate of the yard, vats, cloth; nothing stuck. The dyers were seen at work there as well. Seen at 9:00 (also emulated phone) and 19:00. Not seen: rain, a real phone, the menu's own jump to Phrae.
- `chiangrai-24.jpg` the vats 9:00 `eye(-15.7,1.65,-20.9,-12.6,1.05,-17,66)`, `chiangrai-25.jpg` the house 19:00 `eye(-9.5,1.75,9.6,-4.2,4,-7,66)`, `chiangrai-26.jpg` the upper verandah 19:00 `eye(-5.9,6.4,-7.5,3,5.95,-7,70)`, `chiangrai-27.jpg` the mats of Su Tong Pae 7:12, all from the bench with `&land=1`.

## Parked vehicles in walls
- Wherever a place of mine takes roads away it now says `parked: true` too, else vehicles stay parked along the road that is gone. Phumin has a second outline 1.5 m beyond its wall for this alone.
- `js/traffic.js` asked only whether the middle of the road lies in such an outline; now also where the vehicle stands. It acts on every place with `parked: true`. `parked()` of `tools/dev/chiangrai/probe.mjs` lists what is parked and drives near a point, in metres of the place.

## What my places hold on a phone
`node tools/dev/chiangrai/hold.cjs http://localhost:8800/NAME/index.html PLACE x z yaw [seconds] [shot.png]` opens the game with a phone's page, waits until the place stands, counts, takes the place
out of the list and counts again; the difference is the place's own. `LONG=1` lists every worker and the largest textures with their maker. MB, one run each, scatter 1-2 MB (workers and textures more):

| | scripts + arrays | smith | buffers on the card | textures | the whole page there: scripts + arrays / workers / buffers / textures |
| --- | --- | --- | --- | --- | --- |
| Mae Hong Son | 8.4 | 1.2 | 19.5 | 1.4 | 303 / 123 / 150 / 326 |
| Ming Mueang | 1.9 | 0.1 | 12.3 | 0.1 | 323 / 114 / 154 / 325 |
| Phumin | 3.0 | 0.3 | 11.4 | 0.3 | 315 / 112 / 144 / 334 |
| White Temple | 5.8 | 1.2 | 9.8 | not clear | 284 / 217 / 125 / 303 |
| Phrae (from the street) | 0.1 | 0.2 | 3.2 | 0.8, was 11.3 | 307 / 147 / 140 / 302 |

- So the models are not what fills a phone. Leaving out twice as large details at middle distance would save only some 8 % of the triangles of my places; not done.
- What was too much: the sheet of the boards, 1024 x 2048 for every place, 11 MB on the card and 8 MB of canvas on the page. 91 of 101 places with boards use less than 600 of its 2048 rows.
  It is as tall as needed now and grows when more boards come (js/th/kit/lettering.js; js/th/kit/shade.js asks the picture for its height). Seen at Mae Salong's market and Patong.
- Found on the way: on phones no place outside Bangkok's frame came at all, because js/th/kit/place.js told js/hooks.js its position in scene metres. Mended; Phumin, Ming Mueang, Mae Hong Son and the White Temple stand.
- All thirteen places have come up on the phone page and were looked at there, one view each: Phrae, the White Temple, the Golden Triangle and the summit only from the road, Mae Hong Son only with a yard and its wall in view. Mae Salong's market holds most, 26 MB on the card: rows of copies keep all three levels as long as the place stands,
  parts do not. Fetching the finest level of a row only when somebody is near would save 6.6 MB there, 12.6 at Kad Kong Ta, 8 at the other large street markets, next to nothing at most places; it is the kit's to decide.
- `chiangrai-18.jpg` was taken again after the far trees were mended.
- Not done: a real phone; what the page takes in the first seconds, while a place comes in.

### The highest moment of a phone's page
`tools/dev/chiangrai/peak.cjs URL OUT PLACE [without]` opens the page at the gate of the place as an iPhone and writes down its course: the process ten times a second, scripts and arrays of the page and of every
worker. `without` strikes the place off the list. `TIDY=1` cleans up every second, `DUMP=12,55` prints the browser's own account at these seconds. This machine draws with the processor: on a phone all of it is faster.

| at most, MB | as the browser likes | cleaned up every second |
| --- | --- | --- |
| Phumin | 1401-1423 | 1007 |
| Phumin, same spot without the place | 1469 | |
| Ming Mueang | 1497 | 1018 |
| Mae Hong Son | 1436 | 1042 |
| White Temple | 1591 | 1283 |
| White Temple, same spot without the place | | 1132 |

- Some 400 MB of the highest moment are waste that Chrome lets lie on a machine with much memory, 107 are the browser's own program file. Compare changes with `TIDY=1`; even so two runs differ by some 50, near the White Temple 100.
- The first height comes at 10 to 16 s, behind the loading screen: the land's worker 200-290 (tiles of 14 MB, unpacked pictures of 16), `js/worker.js` some 100, the page 250.
  The second at 55 to 75 s, when the workers of roadside (up to 206), helper (up to 140), tailor (up to 109) and land are at it at the same time. The worker that builds the places had 6 MB there at most.
- A page that goes on far from Bangkok still makes Bangkok's rivers (27 MB), main roads (39), avenues, one square and the ground of Siam first, and moves to the country at 7 s.
- Tried, not kept: starting in the country at once (Phumin, first height 932 instead of 1007, later as high as before; one run); at most 5 tiles and 2 + 2 pictures in the land's worker, let go of after 4 s and 2 s
  (White Temple 1165 and 1189 instead of 1283; Phumin no gain; at rest 36 instead of 62). Too little to be sure of, and not my files.
- Tried, not kept: the workers of roadside, helper and tailor one after another, helper and tailor closed when done (61dc2e92e, taken back in the commit after it; `git cherry-pick 61dc2e92e` brings it).
  Highest moment after the page stands, mean of three runs each, before and after: START 974 -> 928 as Chrome likes and 715 -> 668 cleaned up; White Temple 1449 -> 1405 and 1064 -> 1070 (five runs after).
  Single runs lie up to 190 apart. The small map of a phone would have filled later for it. In the second height arrays are 350-490 MB, some 160-200 of them the page's own, and buffers for the card grow from 83 to 133.

### Who holds the arrays once the picture stands still
From a heap snapshot (`tools/dev/chiangrai/arrays.cjs URL PLACE|START`), MB at the White Temple / at START, on a phone's page. 159 / 191 in all after 220 s.
| what, file | MB | needed after upload |
| --- | --- | --- |
| sorted lists of what one bumps into, `js/play/solid.js` | 16.5 / 20.0 | yes, but 13.1 / - of it were river banks with 12 numbers where 4 do: 4.4 now (the change that stands is the one of th/frames) |
| corners of the water, same file | 3.4 / 3.2 | yes |
| shapes of the vehicles, `js/traffic/mesh.js` | 11.1 / 11.4 | no: static, never let go |
| windows of land, `js/land` | 12 / - | yes, heights are read |
| heights of the whole country, `js/land/height.js` | 13.3 / - | yes |
| map of light, `js/lightmap.js` | 6.9 + 2.0 | yes; two tables of 6.4 beside it are made only when it is lit, so a visit by day has none |
| people close by, `js/th/folk/close.js` | 10 / - | yes, written all the time |
| `tLamp` in `js/hero/ground.js`, `tMark` in `js/bird/draw.js` | 4 + 4 / - | no: never uploaded there, so never let go |
| `bench` in `js/hero/kit.js` | - / 10.5 | no |
| rows in `js/hero/pool.js` | - / 6 | yes |
| plans of the cells, `js/engine.js` | - / 12 | not looked into |

Five runs each, before and after the two changes (banks, map of light), everything tidied up first, MB of the whole page: White Temple while loading 911 to 874, highest after it stands
1081 to 1079, at the end 840 to 793; START 760 to 747, 720 to 746, 657 to 631. So 26 to 47 MB less at rest, and the highest moment after standing is the same within the scatter.

## Arrivals upright on a phone, looked at one by one
All thirteen places were seen as a journey ends. The Golden Triangle was thought the weakest, wrongly: the tool had put the visitor on the
road. Its arrival is as it was. What was mended there all the same: three broad steps over the ragged slope between road and terrace (`FRONT` in place.js, measured), a name on the gate that
can be read, blue rivers in the triangle. A stepped, too green strip on the river bank at about (55, 2) shows only from high above, and is still there. The shed on the corner of the terrace is cleared.
The weakest was the summit of Inthanon: a brown board before a bare yard. One now comes up the steps out of the wood, with the chedi, marigolds, red rhododendrons and the sign ahead
(postcard 29). New: old trees with ferns, tree ferns, moss, slabs in place of gravel; the path no longer sinks into the slope; the puddles of the bog are round, they were stars.
Which plants stand round the sign itself, and the pots, are guessed.

Two traps with pictures:
- `play.js --at` puts the walker on the nearest road: 52 m off at the summit. `tools/dev/chiangrai/where.mjs` puts one exactly on x, z of a place and tells how far off it came out.
- A page opened again counts the direction the other way than a compass: `peak.cjs` did it wrong until now, so its older pictures look the wrong way. Its figures are right.

## Something to do within twenty steps
Tried in the game with the key of the player, step by step (`use()` in `tools/dev/chiangrai/where.mjs`); the sound of the bell was not listened to, nor any of it done with a finger on a real phone.
- Phu Chi Fa: "Buy hot tea, 20 baht" at the stall (moved from (-122, 8) to (-130, 27.5), so `chiangrai-22.jpg` shows its old spot), then "Sit down" on a bench by the rope, "Drink the tea" four times. Sold 4:30 to 18:30.
  One arrives at the rope now, 2.5 m from the edge, or the lawn hides the valley: the rope runs 1.1 m from the edge there and 3.4 m elsewhere. `chiangrai-30.jpg`, 6:54, the game's own weather.
- Mae Salong: "Buy oolong tea, 60 baht" from the host on the terrace, three stools over the fields. 6:00 to 18:30.
- Summit of Inthanon: "Ring the bell", three bells on the slabs (`bell.js`), the middle one swings. That bells hang there is guessed.
- `js/th/mae-salong/tea.js` is for any place, slopes too: `tea(P, { at, hours, dish, ask, answer, by, seats, top, reach, cup })`. Whoever has paid and walks off gets the cup at the next seat of that place.
  Benches and stools can be used without tea. All prices are guessed.
- In the packed page tea could not be bought at first: the packer follows only `import('...')` with the name written out. Try what is new on the packed page too. On 28 December the offer was seen there at Mae Salong; not bought, and Phu Chi Fa was not tried.
- Speed on a phone, place by place: `docs/thailand/fast/chiangrai.md`.
