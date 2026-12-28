# Handover: `sukhothai`

Nine places made by hand. All nine have been seen with real materials and light and on their real land, by day; what has not been looked at is said below.
`docs/thailand/shots/sukhothai-1..26.jpg` are pictures of the real thing.

## What stands, and where
Each place is a folder `js/th/ID/` with `place.js` (pure data: spot, yaw, pads, clear) and `index.js` (`build(P)`). Read `js/th/README.md` first.
Sources, and what is worked out instead of known, are named in the head of every `index.js`.

| place | files | triangles far / with the eye in it |
| --- | --- | --- |
| `sukhothai-mahathat` | `index.js`; `forms.js`: lotus-bud tower, bell chedi, niche towers, columns, walking disciples, ponds with lotus (used by the other two as well) | 14.2k / 479k at the dearest spot (`tools/dev/worst.mjs`; it was 616k: the eight small towers and both chapels are parts of their own now) |
| `si-chum` | `index.js`: the chamber with its slit, the seated image, the two viharns, the trees | 4.8k / 60k |
| `sa-si` | `index.js`: two islands, lake, footbridges, bell chedi, viharn, walking Buddha | 5.7k / 196k |
| `kwai-bridge` | `index.js`: eight curved spans, two straight ones, plank way with bays, piers, square, four restaurant rafts, boats | 4.1k / 27k |
| `erawan-falls` | `steps.js` (the 17 steps of the 7 levels and the pads they need), `rock.js` (rock, falling water, pools, rims, ferns), `brook.js` (pans, dams and falls of the brook between the levels), `ways.js` (line of the brook, trail, bridges, outlines without trees), `water.js` (the look of falls, pools, spray and tufa), `bed.js` (surveyed heights of the ravine), `index.js` (the rest) | 22.5k / 190k |
| `nakhon-pathom` | `index.js`: chedi of 120 m, two terraces, round cloister, four halls with their images, 24 belfries, stairs, stalls, the lawns and the avenue from the station | 23.4k / 404k |
| `si-satchanalai` | `hills.js` (two hills and their stairs), `guard.js` (elephants, their chedi, niches), `towers.js` (towers of the garden, Buddha under the naga, wall of vines), `index.js` (the rest) | 11.2k / 123k |
| `sakae-krang` | Uthai Thani. `lay.js` (both banks, where the 77 rafts lie: pure sums), `raft.js` (six kinds of raft house, cages, beds of pandanus, green afloat, ladders), `temple.js` (Wat Ubosatharam and its hall afloat), `town.js` (promenade, landing, morning market, footbridge), `trip.js` (the boat one rides, `P.rides`), `wake.js` (how the wake lifts rafts and boats), `feed.js` (fish food, page only), `index.js` (the rest: people, the monk's boat, points) | 14.4k / 367k |
| `sangkhalok` | the kilns of Ban Ko Noi. `kiln.js` (a brick kiln: vault, mouth, chimney, the hole in it, feet of older ones, and the same curves for the shader), `pots.js` (dishes and their painting, bottles, stands, wasters, sherds), `light.js` (day through the glass of the roof, light in the chamber, flames), `index.js` (shelter, both pits, tables, the kiln that is fired) | 12.2k / 85k |

The counts are those of `tools/test/place.mjs`; a place takes 3 to 14 draw calls. The budget is 25k far and 500k near, 40 calls.

Beside them: `tools/dev/sukhothai/` with `landsketch.mjs` (a sketch on sloping land), three `relief-*.json` for it, and `erawan-place.mjs`.
`js/th/erawan-falls/place.js` is **written by** `erawan-place.mjs`: change `steps.js` or `ways.js`, run it, then prettier. Never edit it by hand.
`js/th/si-satchanalai/place.js` likewise by `satchanalai-place.mjs`, from `hills.js`. Run `tools/places.mjs` afterwards, or the game keeps the old pads.

## How to look
```
node tools/test/place.mjs erawan-falls        # sets it up without a browser: what breaks, what it costs (3 to 15 s)
node tools/sketch.mjs si-chum out.png "eye(1.4,1.7,34,0,8,0,50)" "look(0,5,0,80,30,20)"        # flat ground, seconds
node tools/dev/sukhothai/landsketch.mjs erawan-falls out.png --relief relief-erawan.json --land -60,-50,50,60,1.2 "eye(-14,2.4,24,-3,6,2)"
S/tools/links.sh sukhothai                    # imports without an export
```
`--land` is x0,z0,x1,z1,step of the piece of ground that is drawn; for Erawan keep it to one level at a time.
The real picture; `show('ID')` brings another place into the same page, so one job shows several (this is the job that never ran, with the newer `show`):
```
node S/tools/page.js sukhothai /abs/out.png "js/th/view.html?place=sukhothai-mahathat" --w 800 --h 500 --n 2 --max 300 \
  "await hour(9); await eye(56,1.7,32,51,3,-15,55)" "await hour(17.6); await eye(3,2.6,58,0,8,0,60)" \
  "await show('si-chum'); await hour(9.5); await eye(1.4,1.7,34,0,8,0,50)" "await show('sa-si'); await hour(17.4); await look(0,5,0,95,115,9,45)"
```
`&land=1` puts a place on the real land; that needs the tiles below.

### The stage: a page that stays open
Opening the page takes most of a minute, so `tools/dev/sukhothai/stage.mjs` keeps it open and answers on a port:
```
node tools/dev/sukhothai/stage.mjs open "js/th/view.html?place=sa-si&land=1&h=6.7&quick&load=400" --port 8811 &
node tools/dev/sukhothai/stage.mjs shot /abs/out.png --port 8811 --w 900 --h 520 "await eye(-60,1.7,44,0,6,-5,60);snap(5)" "= return P.y0"
```
`= ...` prints a value; `reload` and `goto ADDRESS` load anew; with `&quick` nothing is drawn but by `snap(n)`, and that is what makes it bearable
without a graphics card. Run **`node tools/places.mjs` before every load**: the land reads the copy of `place.js` in `js/th/list.js`, and with an
old one the ground is that of yesterday. (`list.js` is not committed by us.) `P.ground(x, z)` is the height to stand on; a camera inside the
hill shows a white void, not a fault.

## What has really been checked
- `place.mjs` all well for all seven; `pads`, `kit`, `solid`, `worker`, `places` pass; `tools/dev/transit/kwai.mjs`: the track lies at x = -.30 over the whole bridge.
- Seen on the real land: Erawan levels 1 to 7, the bridge with a train beside the bay, Nakhon Pathom by day and in evening rain, Sa Si at dawn,
  Mahathat at dawn and in the afternoon, Si Chum in the morning.
- Walked in the whole game with `play.js`: the bridge over the Kwai from the square, Mahathat up the middle flight onto the high viharn,
  Si Chum up on its viharn, Erawan level 3 and the end of the stair down to level 7, Nakhon Pathom up the great stair, Sa Si over the long footbridge to the island.
- `tools/dev/links.sh` was not run: its esbuild was not at hand.
- The trail of Erawan was walked in one go in the game, 1668 m from the road over three bridges to level 7 in under nine minutes, without a halt:
  `tools/dev/sukhothai/follow.mjs` (called from `play.js`, see its head). It was measured too: nowhere too steep, along or across.
- Clear nights at Sa Si and Mahathat, the weathered plaster of Si Chum, and the train seen from the height of the longtail were looked at on the stage.
- Si Satchanalai was walked in the game in lines (`follow.mjs`: the place's name, `fire`, `gold`, `gate`): round the elephants, up the hill of fire and down
  again, through the garden of towers to Wat Nang Phaya and out by its last gate; over the ridge and up the hill of gold. No halts but one in the first
  walk, where the line ran into the wall beside that gate; `gate` is that bit mended. The stair to the niches was climbed by itself.
  Seen in the game: dawn, morning, late afternoon, night. Never: the small sister (175.9, 129.3) from near, rain.
- Never: frame rate on a real graphics card.

- The brook of Erawan was waded upstream in the game with `follow.mjs`, some 700 m of it, level by level, and nothing stops one: the footbridge above level 4 goes up and over the water in steps (`bridge.js`; `sukhothai-16.jpg`). All three footbridges stand on trestles that reach the ground; no post of a rail may stand on the edge of a step, or `kit/solids.js` makes a wall of both. The banks (`banks 1..8`) are solid, the falls are not. The whole trail (1,668 m) was walked afterwards too, nowhere stuck. After a far jump the place stands after 11 s here (4 cores, no graphics card), against 5 s on the drawn land: `whole` has the land's worker give it the true heights.
- Where a stranger arrives (`arrive` in place.js) was looked at in the game at all eight places, by day and at 6:36 with the mist on the water.  Since then Sakae Krang's arrival has moved from a raft to the footbridge (both rows of rafts before one), the Kwai's looks 13 degrees further to the bridge.

## The kilns of Sangkhalok: what is known, what is guessed
**From the open map**: the outline of the shelter over kilns 42 and 123 (a hall at each end, a passage between), the road, the bank of the Yom.
**Published** (the archaeology database of the anthropology centre sac.or.th, the Fine Arts Department): a kiln like a boat turned over, of brick laid in clay; a mouth like a horseshoe; pit for the fire
low in front, pots in the middle, round chimney behind; a floor that rises 10 to 30 degrees; 10 to 15 cm of sand with stands like tubes, 5 to 40 cm high, one to a pot; kiln built upon kiln; an older kind dug
into the ground, about 8 by 4 m, plastered with 10 cm of clay, without a pit for the fire; wares with fish, flowers and wheels, celadon, brown, with lids; more than 200 kilns at Ban Ko Noi.
**Guessed**: walls, roof, glass and floor height of the shelter (1.5 m, because the land is too coarse for a pit in it); which kiln lies in which hall, and how; length, breadth and height of the brick kiln, its hole and how
much of the chimney stands; the feet of three older ones; every piece on the tables and the bowl with two fish (its painting follows the kind, not one known piece); the mounds in the grass.
**As it was, not as it is**: the kiln outside with two potters burns from 17:18 to 6:18 (the potters stay until 23:36). Nothing like it stands there; the board and the text of its spot say so.
Look first: `eye(13.9,.8,-2.35,20,1.6,-2.1)` through the fire mouth, `eye(-.6,3.05,2.75,-.6,2.48,3.3)` the two fish, `hour(18.6)` with `eye(-16,1.7,25,-6,1.5,22.6)` the fire.
A spot is left free for somebody with a story (a sherd that belongs to a bowl in Bangkok): x 8.2, z 3.4, y 1.5, turn 230, at the end of the passage by the last table, with the kiln in view.
The painting is in `paint()` of pots.js: a dish is recognised by its place in `DISHES`, so move it there and nowhere else.
Walked in the whole game (`follow.mjs`, line `sangkhalok`, 145 m): door, passage, down to the fire mouth, up again, round the pit, out to the river, stuck nowhere.
The bank behind it (bank.js): river and slope are those of the map; steps, landing, both boats and the man who sits there in the morning are made up. The line goes on down to the landing, 173 m in all.
Not there: kneeling. Whoever walks sees the mouth over the shoulder of their figure and only part of the chamber; a look with the eye near the ground needs something of `play`.
Needs land squares `-3_22`, `-4_22` and map block `-2_11` in the samples.

## Known faults, worst first
1. In the woods of Erawan it is dark, as it is there; the shafts of light in the air (`air()` in `rock.js`) are hardly to be seen.
2. The brook between the levels (`brook.js`) is a stair of pans behind dams of lime; from more than 170 m it is still the flat ribbon of `stream()`. It does not swell in the rainy season.
3. For some seconds after a jump, and from afar, the floor of the cleft behind level 7 is turquoise: the coarse layer of the ground's colour (`farKind` in js/land/height.js) takes the shaded slope for water; the fine layer knows better.
4. The trail follows the open map except above level 6, where it goes round the spur (the straight way fell 16 m over 11 m). `trail-erawan.json` holds the
   ground along it before it was graded: when a line of it or a step moves, write the place with `erawan-place.mjs --bare`, measure anew, write it again.
5. Worked out by eye, not known: the shapes of the single falls; at Nakhon Pathom the terraces (2.6 and 5.2 m) and the proportions of bell,
   collar and spire; at Si Satchanalai all heights, the state of each single elephant and which small tower has which form; at Mahathat the height of the main tower (26 m); at Sa Si that of the bell chedi (21 m).
6. People on the bridge do not step aside when the train comes; it passes clear of them, for they stand in the bays or walk at the edge.

## Decisions, and ways that led nowhere
- **The rafts of Sakae Krang heave 2 to 4 cm** when the boat passes; the one under the player's feet lies still (it comes to rest between 18 and 10 m), because solids stay where a copy
  was stamped. Whoever wants that one to move has to move its floor too. After any change there: `tools/dev/sukhothai/afloat.mjs` (77 of 77 must bear, stop and let one down).
- **Falling water at Erawan** carries four numbers per point (`falling()` in `rock.js`): how far it has fallen, metres from the edge of the veil, how hard it bursts over a ledge, the height of the whole drop.
  The share of water must not depend on the height fallen much beyond 10 m, nor the sideways bend: that made grey ribbons of the lower half of levels 3 and 7. The sheet lies on the highest rock within 0.24 m, or stone shows through in slots.
- Roofs of rust in one pattern looked like camouflage: they are single sheets now with a colour each (`SHEETS` in `raft.js`), rust only along laps, eaves and nails.
- One swims in the ponds of Mahathat, the lake of Sa Si and the pools of Erawan (`pool` of their pads): tried in the game in the north-eastern pond, the strait
  before the islet and level 3, in and out again. It takes a stated `level` (`pool()` in `js/th/pads.js` is silent without one) and 1.25 m of water.
  `tools/dev/sukhothai/zero.mjs` reads in the game which level to state; asked of `js/land/height.js` directly it came out 45 cm too low.
- **Loy Krathong** (`candles.js` of Mahathat, `sa-si/index.js`): on the full moon of the twelfth month 320 krathongs drift on the lake of Sa Si, clay lamps stand on
  kerbs and terraces there and at Mahathat, and guests come; on other evenings there are some fifty krathongs and no lamps. Date and lamps are those of `js/th/lanna/yipeng.js`.
  To see it: `js=return import('/NAME/js/th/lanna/yipeng.js').then((m) => (m.force(1), m.tonight()))` in `play.js`, after 19:00. Seen in the game at Sa Si and Mahathat.
- The islands of Sa Si have solid kerbs (`kerb()`): under water the soil is too steep to walk out, one pulls oneself up. On holy ground nobody climbs higher
  than 0.7 m; `ledge()` in `js/play/walk.js` counts that from the surface for a swimmer, or nobody would get out.
- **The player's krathong** (`sa-si/afloat.js`; stall and landing: `stage()` in `sa-si/index.js`): 20 baht from 6:00 to 23:30, any evening. "Use" at the end of the landing
  plays `ACTS.krathong` (15.6 s: light it, kneel, wish, set it down, palms together); the times are constants at the top. Whoever moves before it is afloat keeps it. Others in the
  same game see the player stand, for the wire knows only the gestures of `hero/acts.js`.
- **Bicycles for hire** (`sukhothai-mahathat/bikes.js`, `saddle.js`): 30 baht at the gates of Mahathat, Sa Si, Si Chum and Si Satchanalai. In Sukhothai the interface then leads
  round: Mahathat, Sa Si, Si Chum, Mahathat, 5.4 km. The goals (`ROUND` in `saddle.js`) lie on the roads outside, not at the gates: the router ends on the nearest road, and a goal
  inside led through the wall of Si Chum. At 6:50 the sky is pink and mist lies on the ponds; before 6:40 it is night.
- Stairs on a slope lie on short level pads: write them **from the top down**. A later pad wins and its soft edge reaches over its neighbour; from the bottom up
  both stairs of Si Satchanalai lay 13 to 27 cm under the earth. One could walk there, so `follow.mjs` said nothing: only the picture showed it.
  `satchanalai-stairs.mjs` measures it.
- **Erawan has a `level` (116.5) and must keep it.** Without one the zero of the place is the ground at its origin *with* the pads, and the terrace over
  level 3 reaches there: everything stood 14.6 m over its ground.
- The land keeps the level of a river for 60 m on both sides and shows water wherever the ground lies lower. Pads that dig below it are flooded. Hence the
  one great pad at Erawan with `dry` and `cap` at 900 m: it moves nothing and keeps the map's brook out.
- Rock at Erawan: patterns are laid on from the side (two projections), never along the mesh and never bent by a product with the height: that made wood grain.
- Mist as sheets thinned out by dots looks fine in a still picture and is a field of white dots in the game. The water carries it now (`mist.js`, `veil` in
  `kit/shade.js`).
- Workers fetch their modules from the browser's store even when the page does not: start the browser with `--disable-http-cache` (the stage does).
- The stage may keep a module through a reload: after a change of `ways.js` or `steps.js` close it and open a new one, or old lines are measured.
- A bridge must not take its height from `P.ground()` at the edge of a cliff: the land is drawn too coarsely there, and the deck hung a metre too low.
  `BRIDGES` in `ways.js` states it for both the land and the deck.
- The mirror of the pools falls back on dark leaves, not on the sky, where it has no picture.
- The kit is not ours: what is missing goes to `kit` in a line. The walking and standing images come from its `buddha()`.
- `g.size(x, y, z)` takes three numbers; a list gives NaN and a hole in the picture. `place.mjs` and the sketch both report numbers that are not finite.
- `P.copies` measures its distance from the origin of each copy, not from the middle of the model.
- Shared time in `P.tick` is a large number: take `%` before it goes to the card. Everything that moves is worked out from it, so all players see the same.
- The rows of a relief written by `plan.py` lie true to north, whatever `--yaw` said. Reading them turned puts Erawan inside the mountain.
- Copernicus takes the chedi of Nakhon Pathom for a hill (19.7 m at its middle, streets at about 5 to 8): hence `level: 6.6` there. Sa Si has
  `level: 62.2` because its lake lies at 61.5.
- Erawan far away was 33k triangles; fewer rows and columns of rock at level 0 brought it under the limit. Do not refine that level again.
- Respect: no war scenes at the bridge, only a line about the dead; nobody climbs on images; built "in 1345", never by whom.
- One line outside our files: `tools/sketch.mjs` draws on level ground (`{ flat: true }`), or places without land tiles came out as NaN or on made-up hills.

- **Sakae Krang**: banks, footbridge, halls, chedis and mondop lie where the open map has them; the place of every raft, its shape, and the look of the hall afloat are arranged
  or read out of descriptions. Which of the two halls is the ubosot is a guess (the northern one has the stones). `level: 20.7` is the temple's ground, the river lies at -4.6.
- The wall of its promenade stands 2.2 m out in the water (`OUT` in `town.js`): on the line of the map the coarse land stuck through it in points.
- `node tools/dev/sukhothai/afloat.mjs` stands on every raft, runs at its wall and walks down its steps from the bank: run it after any change of `lay.js` or `raft.js`.
- `way()` in `trip.js` is checked against rafts, piers and banks only by hand (at least 3.8 m clear): after a change of `rafts()` measure again.
- The monk's boat goes from 5:24 to 7:48, two boats with goods until the late morning, the market from 4:36 to 11.

- **Kamphaeng Phet** (Wat Phra Kaeo and Wat Phra That): feet of chedis and halls and the paved way round them lie where the open map has them; numbers (32 elephants, 32 lions,
  16 images in the ring) are from descriptions. **Worked out or arranged by eye**: every height, the line of the fence of standing stones and its gates, which elephants, lions
  and images are left and how worn, the columns, colours, trees. The relic chedi and the one with lions were built from descriptions, not from drawings.
- `fence()` in `stone.js` wants all gates for every stretch, also those another stretch sets the piers of (`piers = false`): two of them once ran on across six gates, and no
  test noticed, only the walk did. After any change there walk through all eight: `follow.mjs`, a list of [x, z].
- The worn images (`core()` in `stone.js`) are sheets with hollows; their `U` lays the laterite on in metres, without it the holes are drawn out into streaks.
- The temples in the forest north of the city (Wat Chang Rob, Si Iriyabot) are only points in the open map: not built.

- **Shaders that look at rock from above and from the side: mix what is read, never the coordinates.** `mix(p.xz, p.xy, steep)` draws contour lines on every bend.
- Anything thin that is scattered in dots (`<= g0`) stays dots before moving water: its alpha .98 gives the antialiasing two or three frames of memory. Spray and air of Erawan are
  therefore left out where one looks through them into the pool. A still picture of 6 frames (js/th/view.html) shows dots on rock too; `snap(12)` settles them.
- Light shafts at Erawan: sheets of dots turned to the sun were tried and showed nothing. The pass for it is `SHAFT_FS` (js/shade/sky.js); it lacks a pocket of damp air.
- The note of `pads.mjs` on Sa Si (20 % of the pool out of its water) is right and meant: those are the two islands.

- **Bricks at their real size** (`grown` in `sukhothai-mahathat/forms.js`): `g.size(h)` enlarges the pattern of a material and the worn edges along with the body, so a bell 7 m high
  had bricks 7 times too large. What is drawn in a frame of height 1 goes through `grown(g, h, f)` instead. Used by the bell chedi, the lotus tower, the niche tower and the side towers,
  hence also at Sa Si, Si Chum, Si Satchanalai and Kamphaeng Phet. The weathered images and elephants still use `size` with `U` of their own.
- **Images in every niche of the eight towers** (`relief`, about 250 triangles; the full image only near by). The back wall of `kit/chedi.js` `niche` lay before the image in small frames.
- **The pavilions east of the way in** (x -38, z 176 to 216) are by eye: the map has one roof of 41 x 28 m without a name there, which the game had made a warehouse with cars before it.
- Both walking lines of Mahathat were walked in the whole game at 6:30 and 18:30, nowhere stuck; the visitors' line had led through a small chedi and along a chapel, and goes round them now.
- **The falls of Erawan** (`water.js`, `marble` below .3): the pattern is asked by the time since the water left the lip, `t - 1.35 sqrt(2 h / g)`, so threads lengthen and speed up by themselves;
  the noise is added up to a cover and never cut at a threshold: a threshold in a stretched pattern gives upright white bars. Threads that all have one width look like a comb: three widths.
- The land stays 30 cm under water behind every sill over which one pool runs into the next (`pads()` of `steps.js`): its bank looked out between the veils in dark points.
- At 18:12 the last red sun strikes single trunks at Erawan's third level while the rock lies in shade: they look orange. The colour is that of the light, no bark is wrong.
- **Over a lip fed by the brook** (`fed` not 'pool'): the land lies 34 cm over the rock's edge and dips under water in the shape of `feeder()`; the sheet of water is wider than that bed, so the land
  itself cuts it off along a shore; the rock's top runs over the land beside the water and goes under it 6 m back. The last three metres of every brook lie level with that water (`low` of `pans()`).
- After a change of `pads()`: `erawan-place.mjs`, prettier **and `tools/places.mjs`**, else the game shows the old land.

- **Spray and damp air at Erawan are mist.js now**: soft clouds that are blended, one draw call for all steps, only in the page. They were sheets that left out pixels, which stayed a grid of white dots. Its material is made in tools/test/skinsglsl.mjs.
- **Threads of the fall strike two ledges** (water.js, `led`, `hits`): some burst, jump aside and fall on. They fade in between 5 and 9 m of fall; on the low second level they looked like knotted hair.
- **Nothing grows within 16 m of the arrival at Erawan** (index.js), and the land's shrubs are cleared there (erawan-place.mjs): boughs and big leaves hung before the first look.

- **Damp air at Erawan (`P.damp`) gives no shafts**: tried towards the sun at 8:20 to 8:40, once also with a gap cut in the crowns of level 4. The hill in the south-east stands before the sun as well. It stays a thin haze (k .35).
- **Nakhon Pathom in the evening** (round.js, hands.js, bulbs.js, candle.js): from 17:48 to 21:12 two companies of monks and visitors walk round the chedi with candles, the right shoulder towards it; where they are follows from the shared clock. Candles on four trays of sand, twelve lines of bulbs from under the spire. Walking with candles belongs to holy days and the bulbs to the fair in November: here it is every evening, and number, place and hang of the lines are made up. By day the crowd of the kit walks the same ring, until 17:42.
- **Phones**: `node tools/dev/sukhothai/phone.cjs URL id ...` says what a place holds on a phone's page and which parts have the most triangles there. On 27 December: 1 to 3 MB of arrays a place, 8 to 19 MB of shapes on the card (heaviest: Sakae Krang, Kamphaeng Phet), 41 MB of pictures of the kit's look.
- **The page's process while one arrives on a phone** (packed page, 28 December, graphics side not counted): `node tools/dev/sukhothai/arriving.cjs URL OUT id|lon,lat ...`, with `WHO=1` also which worker holds it. Highest moment, some 25 s after leaving: Nakhon Pathom 1435 to 1630 MB in three runs, the Kwai 1410, Erawan 1202 to 1214, Sakae Krang 1154, Kamphaeng Phet 1108; before leaving some 700 to 770. The town of Nakhon Pathom 1.6 km from the chedi takes 1529 without the place: it is the town with its railway, not the chedi. The place's own worker holds 20 to 70 MB of it; page 400 to 450, land 120 to 210, roadside up to 180, rails up to 170, map tiles up to 270, all at once. `tools/dev/sukhothai/tiles-rest.patch` (not applied) lets the rails' worker go down from 104 to 20 MB when it rests; the highest moment did not change by it.
- **The first look on a phone held upright**: `node tools/dev/sukhothai/upright.cjs URL OUT id ...` goes there as the map does. The picture is only some 27 degrees wide: what one comes for has to stand within 12 degrees of `arrive.yaw`. Nobody may arrive nearer than 40 cm to a railing: the game then takes another spot, at Sakae Krang once down in the river.
- **`close: 0`** for a part whose finest model is not finer: else it is held twice. `node tools/dev/sukhothai/twice.mjs id ...` finds them (parts that follow the ground may differ in the game).
- **The note of pads.mjs about Sa Si is no fault**: "pad 2" is the lake, and the fifth of it that is lifted out is the island of the temple.

## Needed from others
- Nothing in the way of land: the tiles in `th-samples` are those the levels were set on (compared byte by byte; four pixels differ, at the Kwai).
- Files outside ours that were changed, each by a few lines: see the last report to the lead (`js/th/kit/{shade,ruins}.js`, `js/engine.js`,
  and earlier `js/th/transit/lines.js`).

## Next steps
1. A look on a machine with a graphics card: frame rate in the middle of Mahathat and at Erawan level 3.
2. Shafts of light at Erawan (by `SHAFT_FS`, with `sky`), and swallows of mist at level 7 in the morning.
3. After any change of ground at Erawan: walk it again with `follow.mjs`. Pictures did not show that one could not get through.
4. People who step into the bays when the train whistles (`transit` knows when it comes).

## Thi Lo Su (28 December)

- `js/th/thi-lo-su/steps.js` holds every fall as a step of Erawan's kind; rock, water, brook and mist are Erawan's (`rock.js`, `water.js`, `brook.js`, `mist.js`), with a few new words: `dense` (corners to the metre at each level), `form: 'wall'`, `ends`, `ragged`, `seeds` (which stream runs dry first), `skin(fish, [season, denser, older])`, `mist(…, size, far)`. When a step, a brook or the way moves: `node tools/dev/sukhothai/thi-lo-su-place.mjs`, then prettier.
- **Known**: from Thai Wikipedia the three groups (left the broadest, in terraces; the middle sheer, nearly as high; right many streams over a lower wall), the forest of bamboo, the 1.5 km from the station; from the open map the brook, the shelter and the place of the view; from Copernicus the fall of the valley, some 130 m. **Worked out**: every single fall, the pools, the platform, the handrail, the signs. Sources say 200 to 300 m of height and 400 to 500 m of width and that nobody has surveyed it; ours is some 95 m high over the pool at its foot and some 290 m wide, as the land there allows.
- **The season** (`season.js`): from the rains of `js/land/rains.js` with a memory of four months: January .74, April .29, July .99, October 1, today .83.
- **The bow** (`rainbow.js`) is computed from the sun: 42 degrees round the shadow of one's head, the fainter one at 51 to 54 with its colours reversed. The wall looks east, so it stands there in the morning and never in the afternoon.
- Pictures of another month in view.html: put `clock.date` of js/play/online/clock.js over with a function of your own before `hour()`.
- The Mae Klong flows 7 km east of the falls: its rafts are a place of their own, see below.
- `tools/dev/sukhothai/relief.mjs` draws a map of the land round any point; `phone.cjs` now also counts triangles.

## The rafts of Umphang (28 December)

- `js/th/umphang-rafts`: a camp on the inner side of a bend of the Mae Klong and a sandbank 360 m further down. The river (its line, 13 to 15 m of width, its fall of 0.6 m between the landings) is the land data's; **both landings and the camp are made up**. That people go to Thi Lo Su by raft is known; where they land is not from a source.
- **The ride is `transit`'s**: route `umphang` in `water.json`, written by `node pipeline/country/transit_raft.mjs` (run it again after `transit_water.py` or `transit_piers.mjs`, and when `river.js` changes). One raft, five minutes down and five back, 70 s at each landing. New there: the kind `raft` in `TRADES`, which has no room to turn, so it comes back stern first; `step`, how finely a course follows its line; the model in `BOATS` comes from `umphang-rafts/raft.js`.
- `bars.js` is the raft as a list of canes, for the one that runs and for those at the bank.
- The raft's corners stay at least 0.7 m from the edge of the water all the way. Boarding by key was tried at both landings in the whole game, getting off at both too.
- Seen: at the last seconds of a stay's first half every boat of `transit` still offers a ride "to" the pier it lies at (ride.js takes the way from the timetable). Not touched.

