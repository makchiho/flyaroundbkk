# Handover: phuket

Six sights of Phuket and three ordinary shores between them, made by hand with the kit of `js/th/kit`. The six have been seen with materials and light on the test page (`view.html`
with `&land=1`). What was seen after its last change and what was not stands under "Seen and not seen".

Read first: `docs/thailand/BRIEF.md`, `docs/thailand/places.md`, `js/th/README.md`.

## What stands
Each folder has `place.js` (where, level ground, what of the map gives way) and `index.js` (`build(P)`); the top of `index.js` names the sources
and says what is guessed.

- `js/th/phuket-old-town/` Thalang Road, Soi Romanee: 140 shophouses on the real outlines.
  `plan.js` the outlines, row by row; `house.js` one house (arcade, shutters, garlands, air wells, side walls); `shops.js` invented shops,
  colours, signs; `corner.js` clock tower and corner building with the domed roof.
- `js/th/big-buddha/` the seated Buddha of 45 m on its lotus, facing east, terrace, naga stair, halls. The figure
  is the kit's image with wider shoulders and a skin of marble slabs.
- `js/th/patong/` Bangla Road, beach road, sand. `street.js` a venue with an open front; `things.js` neon shapes, tuk-tuk, umbrellas, letters.
- `js/th/chalong/` Wat Chalong. `pagoda.js` the great chedi: shell, spire, small corner spires; rooms and stairs in `index.js`.
- `js/th/promthep/` terrace, lighthouse with a small museum, Brahma among 94 elephants, the sugar palms of the map (`P.tree`), trail, last rocks. `lighthouse.js`, `things.js`.
- `js/th/phuket-old-town/shrine.js` the Shrine of the Serene Light off the side lane (x -148, z 68; outline from the map, that it looks to the lane and its carving are worked out, not
  measured), `devout.js` how one prays before the urn, `cafe.js` the room of every coffee house (`seatsOf` says where guests sit), `vine.js` bougainvillea out of folded bracts.
  Each vine is a part of its own, and the lanterns have no `close`: their boxes reach over the whole lane. 497 is near the limit: what is added to the lane needs something taken away.
- Pictures of this: docs/thailand/shots/phuket-old-town-evening.jpg, phuket-shrine-evening.jpg, phuket-promthep-evening.jpg. The grey sheds round the shrine are asked of `houses`.
- Chalong: bells, stalls and the fruit stall are parts of their own, so that they switch to the finest level only near by.
- Patong: the paving of the street and the forecourt lies in a part without solids, so thin floors (`P.bump({ floors })` in index.js) lie on it: only they keep the grass away, `ground` alone is
  written over beside houses. They come a few seconds after the rest. The musicians have `star` in band.js: in a crowd only the nearest have whole bodies and things in their hands.
- Promthep: three small pads after RIDGE take away a lump of the height model at (-16, 136), eight more a wall over the trail at x -106, z 205 to 268; the paving of the terrace follows EDGE, the line of the wall.
- `js/th/sarasin/` the old bridge: 23 low spans, raised roofed middle, a pavilion at each end, a small court on the island. `parts.js` the pieces.
  Its place is measured from the sea (`level: 0`), z runs along the bridge, the mainland is at -z.

- `js/th/emerald-pool/` the Emerald Pool at Khlong Thom, Krabi (not Phuket, but ours). `ways.js` every outline and way from the open map; `place.js` is written by
  `node tools/dev/phuket/emerald.mjs`: change it there. `water.js` Erawan's water, paler and greener, by replacing words of its shader (it throws nothing if a word is gone: look at it when
  erawan-falls/water.js changes); `basins.js` one travertine tub with lip, water and veil (`tub`, `fill`); `wood.js` planks, rails, buttress roots; `life.js` bathers from 7.6 to 17.6 h.
  Guessed: heights of the basins, the deck's width, the boards, the rope, the roots. The forest is `P.tree` and, since `ground` kind 1 grows one too, the land's own: a band of 10 m along
  the way is cleared of it. Not more than 190 trees are models at once (js/trees.js), so undergrowth is dear: each shrub near by turns a giant further off into a flat picture, and such a
  picture seen steeply from below leans back and loses its foot. So the giants have a trunk of their own in `wings()`. Worst spot 115k. Weak: the veils of the basins are a little hard.
  Seen in the game on foot at 9 to 17.2 h; not seen at night, in rain or on a phone.
- `js/th/hot-waterfall/` the hot waterfall of Khlong Thom, Krabi. `ways.js` has the river, the basins (`TUBS`) and the ways; `place.js` is written by `node tools/dev/phuket/hot.mjs`.
  The loop above is the open map's; river, basins, stone steps and deck are drawn after their kind, no measure of them is known to us.
  **One can sit in the water**: a tub with `seat: true` has a ledge 0.39 m over its floor, and `seats(TUBS)` gives it to `P.bump` as boxes (a sheet of rock counts as a thin wall and pushes a
  sitter to its wrong side); js/play/walk.js then offers "Sit down". The water is only drawn, for the game it is dry ground: nobody swims or splashes there.
  Bathers of js/th/folk need 0.34 m of air to every wall behind them and must be put 2 cm over the ledge, or they are pushed down to the floor. The small platform at the end of the deck
  leads over the lip. Worst spot 93k. Seen in the game on foot at 8, 8.5 and 18.3 h (after 18 h nobody bathes), walked in and sat down; not seen: noon, night, rain, phone.

- `js/th/trang-breakfast/` breakfast in Trang, open 5.5 to 11 h (`HOURS`), behind folding doors for the rest of the day. Not at the map's old spot (99.6114, 7.5591): that is among police
  quarters beside a monument. It stands about 380 m to the south-west on Ratchadamnoen Road, in place of one block of the map, 4.4 m back from its line because the lanes run up to the houses.
  `house.js` the hall, `food.js` what is eaten, `life.js` who is there, `chairs.js` **chairs with a direction**: `P.here((P) => chairs(P, [[x, z, turn, high, floor], ...]))`, for any place; one sits
  facing the table and gets up backwards. js/play/walk.js finds benches alone, but there one looks to where one came from, and wants 48 cm of width.
  What stands in `P.moves` is drawn at level 1 only: `g.close` is never true there. The neighbours are Songkhla's `house()`, the tuk-tuk Ayutthaya's.
  `order.js` **a word at a counter, and it stands on the table where one sits down**, eaten in four mouthfuls by itself: `order(P, { at, hours, dish, ask, answer, by, tray, bites })` in build(), for any place whose
  seats come from chairs(). Paid through `eaten()` of js/play/hud/todo.js. Only oneself sees it. Each press of the key is a mouthful: `seat.offer` (js/play/walk.js of `walk`), filled from `meals` in chairs.js; without that
  change of `walk` it is eaten by itself.
  The tables empty one by one from 10.1 to 10.9 h; at 11 the doors wait until the visitor is out (`front.open`), then they shut and are solid. The clock on the back wall follows the hour of the sky.
  Guessed: the house, its neighbours, the shop and its name. Worst spot 60k before order.js. Seen in the game on foot at 5.7, 7.3, 10.9, 11.03 and 14 h (phuket-trang-order.jpg). Not seen: rain, phone.

- Rawai's catch has buyers round each of its two sheets and a cat (`cat()` in js/th/rawai/morning.js, through `animals.put()`), which goes from one basket to the next about every 45 s; its clock is
  each visitor's own, not that of all. Seen at 7.2 h at the western sheet only (docs/thailand/shots/phuket-rawai-catch.jpg).
- Karon: two blocks of the map turn bare backs to the beach at z 659 to 722; palms and tamarinds stand before them now. Seen at 16.5 h from the water and from the grass
  (phuket-karon-back.jpg), the road by day before that. The shrine's roof in the Old Town is orange-brown at noon.

- Hot waterfall: `rings.js` **water that answers**, for any still water: `rings(P)` draws up to 96 rings and drops in one call, `touch(P, water, at)` of `touch.js` puts them round the visitor's own body, `at(x, y, z)` says where
  water is. A third of the bathers stays until 20 h under two lanterns. Whoever sits in water has `dry: true`, or an umbrella hovers over them in the rain. Seen at 16 and 19.3 h and in the rain at 15 h
  (phuket-hot-evening.jpg). Not heard: the splash.
- Old Town: `ways()` in index.js lays the rounds of Thalang Road house by house, only where a person fits between kerb and pillars (`strip()`); no pots where the pavement is narrow. In the game 0 of 84
  rounds touched anything solid (solid.push, 0.12 m, near x -75 and x 60); the old lines gave 1 of 43 by the same measure.
- Samet Nangshe: the coffee stall has a flat lean-to, its top 2.8 m over the deck, so that the bay is seen from the tents behind it (phuket-samet-hut.jpg).

- Karon: `kites.js` what goes on where one arrives, 14.5 to 18.4 h: four kites on their strings (a star, a snake, two with tails), who holds them, a sandcastle with two builders, football from 15.5 h. Where a
  kite hangs follows from the clock. In the rain (`dry()`) all of them are gone and the castle stands alone. `acts.js`: the gestures `kite` and `build`. The wind there is drawn, not taken from the weather.
  Seen on foot at 16.4, 17.2 and 17.6 h and in the rain at 16.4 (phuket-karon-kites.jpg). Not seen: phone.

- Emerald Pool: the giants have their full height; `wings()` (wood.js, also used by the hot waterfall) is only the wings at the foot, sunk into the trunk of the tree itself.

- On a phone (iPhone 14 emulated, 19 h, at the arrival; buffers of the place on the card, the signs and shared pictures not counted): Old Town 36 MB (was 42), Patong 24 (was 28), Chalong 23, Trang 7, Emerald
  Pool 6, Karon 5, hot waterfall 5. On the page's side their buffers hold nothing. `P.small` is true there: no folding door leaves in the Old Town (only open or shut), lanterns without their finest shape, bulbs of
  four sides in Bangla Road. The beach road of Patong is three parts now, on every machine. Not seen on a phone: the doors at their hour.

- First pictures upright on a phone (390x844), all looked at: turned or moved were Patong (the arch, not the painted wall), Karon (sea, castle, kites), Kata, Chalong, Big Buddha (nearer, `pitch` 0.2). The Old Town
  stands as it was: its lane showed in all of six tries, reopened page or not.
- Triangles on a phone: `node tools/dev/worst.mjs PLACE --phone`. Worst spots: Patong 241k (was 337k; on a computer 498k), Old Town 282k (336k), Promthep 169k (307k), Big Buddha 329k (347k), Chalong 298k (398k). On
- Chalong's lightness: `lean()` in its index.js leaves out, on a phone, what is smaller than 0.2 m at the middle distance; `gabled()` in pagoda.js carves only the outer gable of the ground floor. A gable's carving (`tendrils`) costs 4,700 triangles at level 1, also those hidden behind another: worth knowing for every temple.
- Memory of the page at the arrival in the Old Town (phone-places.cjs, unpacked, highest moment, all with th/next of 28 December): whole 1465 (1458 to 1479, three runs), left empty 1344 (1242 to 1473), without people 1366. Boards were tried before that merge: 1509 without, 1558 with; the finest models: nothing. So its people were most of it. The long streets now have 0.12 walkers a metre on phones instead of 0.3, the lane as before: 1349 (1267 to 1408, four runs). The spread is wide; no real phone.
- Airport: the first look goes along the front of the hall (yaw 9); it was over the tarmac, away from the building.
  a phone the houses of Bangla Road are parts of their own (64 parts, the most there may be), those of the Old Town a side each.
- `patong/index.js` asks for the large boards first, in a fixed order: the sheet of signs is nearly full there, and parts are made in the order one comes to them. New boards: look whether "the sheet is full" is said.
- Kites of Karon (`karon/kites.js`) stand down the wind of js/shade/wind.js; who holds them steps round when it turns.
- Rawai's pier: `anglers.js`, gesture `angle` in `rawai/acts.js`. `haul(t, i)` says what a rod does; a catch every 170 s for each, by the clock. To look at one, make ROUND small for the picture. In the rain all lean the rod on the rail (`held`) and walk under the middle roof, two fish on there; dry again, they walk back. Far from the eye only the metres are counted (`q.s`). Seen in the game: one leaving, fishing under the roof, walking back. Not seen: the four from the landward end arriving after two minutes.
- Kata's arrival: the surf school (`kata/school.js`, gestures `surf 1..4`, `surf lead` in `kata/lesson.js`, one beat of 14 s by the clock, 8 to 17.5 h). In the rain the class runs under the thatch of the bar at z -104; `BAR` there repeats by hand what `coast()` works out: move the bar, move it too. Seen on foot and upright, dry and wet.
- All 14 arrivals looked at upright on 28 December. Kata was the weakest (now the school), Promthep hid the cape behind the visitor's back (now on the terrace, yaw 207). Next weakest: Karon, much bare sand.
- Old Town, phones: a second set of walkers (hours `[0, 0, 'later']`, 0.08 a metre) is let in street by street once the page has been idle for 40 s of real time, none within 28 m. The rows of the place are the worker's copy, not what build() pushed in the page: change `P.rows.people`. The page's memory went on falling while they came.

Newer files: `patong/grime.js` (painted flanks, machines, crates, scooters, poles, cables), `patong/hotel.js` (hotels and thatched restaurants
along the beach road, on their outlines), `phuket-old-town/worn.js` (plaster gone, drains, cables, washing, strings of rain at the eaves),
`promthep/cliffs.js` (cliffs, foam, the green flash; its shader).

The shores between the sights: `js/th/kata/coast.js` furnishes any beach that looks west from two lines, the shore and the road behind it (umbrellas,
mats, chairs, massage huts, scooters and boards for hire, petrol from bottles, stalls, trees, people); `kata/` and `karon/` (its southern 650 m) only
call it. `tools/dev/phuket/shore.mjs` measures the shore line from the land. `js/th/rawai/`: the pier of 330 m, 31 long-tails, a promenade.
`phuket-old-town/market.js`: 24 stands and about sixty people in Soi Romanee from 16:30 to 22:00 by the game's clock. In life the market is on Sundays
and in Thalang Road; here it is every evening and in the lane beside it, as no road can be closed to cars by the hour yet. `vine.js` the bougainvillea.

`phuket-old-town/morning.js`: from 5:36 to 9:18 breakfast stands and four tables in Soi Romanee and before food houses of Thalang Road, monks on their round from 6 to 7:48,
people with rice for them (`folk.scene('alms')`); folding doors stand shut before the open shops from 22:24 to 7:36, 8:36 or 9:24, and are solid while they do. Cooks and guests
are `folk.put`, there from 42 m on. People now walk on both pavements of Thalang Road; before, they walked in the middle of the cars.

`rawai/market.js`: the seafood market between the walk and the road (tanks, ice, grills under one roof, FROM to TO metres along the shore), twelve tables by
the sand. `patong/yard.js`: three food trucks and sixteen tables in the open ground north of Bangla Road; its `table` is Rawai's.

`js/th/chalong-pier/`: the pier in Chalong bay, 737 m along the map's own line, with a hall, a floating walk with speedboats, yachts at anchor. `at(s, e)` in
its `place.js` gives a point s metres out and e metres to the left (north). A dam (`pads`) carries its foot as high as the street. Its last 15 m fall to 0.7 m, where the gangway of
a pontoon of `js/th/transit` meets it. **The boat to Coral Island** is a route for `js/th/transit/data/water.json`, ready in
`tools/dev/phuket/coral-island.json` (the map's ferry line, 9 km, 18 minutes, one boat every 36): to be added by whoever owns that file. Tried with it, uncommitted:
boarded at Chalong, seen on the way and in the island's bay. `P.rides` cannot carry it: a place is only awake near the eye, so the boat would vanish at
sea on a phone and would not be offered to somebody on the island. At the dearest spot of the pier 41 thousand triangles.

Cost, from `tools/test/place.mjs` (thousands of triangles: far / level 1 / more round the eye; draws from the count before it): old town
18 / 197 / 218, 20; big-buddha 18 / 176 / 283, 16; patong 24 / 244 / 157, 28; chalong 21 / 401 / 161, 22;
promthep 5 / 65 / 31, 11; sarasin 9 / 77 / 101, 12; at the dearest spot (cost.mjs, all levels): kata 51, karon 38, rawai 162. All parts of a place share a few buffers, so the number of parts hardly matters.
The dearest spot of each, from `tools/dev/worst.mjs` (limit 500): Chalong 441 (its altars are the kit's nooks now), Patong 490, Big Buddha 393, old town 497, Promthep 325, Sarasin 171, Rawai 141,
Karon 75, Kata 65. What did it: a part for every storey, side and image; what stands on an altar is a part of its own, shown from the door on (`altar, NAME`).
Lamps: their strength counts little (0.5 + s) and lamps over one another add up in one map, so rooms above rooms need lamps of a dimmer COLOUR.

In the whole game, main picture on foot: 57 calls and 1.0 M triangles at Promthep, 105 and 1.6 M in Bangla Road, 123 and 1.5 M in Thalang Road.

## Cheow Lan lake, Khao Sok
`js/th/cheow-lan/`: the Three Friends (four bodies: ragged, pointed, small, broad), the island with its tower, and a village of rafts ("แพสายหมอก", invented) under the wall. Heights count from
the lake (`level: 85`). `rafts.js` has metres of its own, `at(x, z)` in `place.js` turns them into those of the place: x along the shore, z out over the lake. `water.js`: drowned trees and two
visitors' boats that go round the rocks, a function of the time alone.
- The small rocks are given their form by `profile` and `adds` (`[x, height, z, radius]`), which must begin deep in the body, or the smith drops them as loose pieces.
- Five pieces of karst stand before the survey's own cliffs (`wall`, `bastion`, `headland`, `great wall`, `tower`), for the land is stretched to curtains where it is steeper than its grid. All need
  files from `tools/karst.mjs`. After a change of a rock: `node tools/dev/andaman/hold.mjs cheow-lan`.
- Ground beside the lake must be `kind` 1 or 8: the picture from space shows water there, and earth or grass takes its blue.
- The mist at dawn is the engine's own low mist, which the climate gives to the north alone. `tools/dev/phuket/lake-mist.patch` (js/sky, not mine) gives it to this lake; without it there is none.
- Known: the rock behind and beside those five pieces, and all other cliffs of the lake, are still curtains. A bed is there, but the game has no way to sleep in it. No pier at the dam yet.
- Guessed: how the rocks stand to each other, the height of the tower, the plan of the rafts. From pictures on Commons: forms and heights of the rocks, huts, gangway, boats.
- Dearest spot 321 thousand triangles (worst.mjs, in the wood behind the rafts), on the deck far less; far 19 thousand.

## How to look
From the checkout, with `S` = `$HOME/thai` (after `tools/dev/setup.sh phuket`). First `node tools/places.mjs`: it writes `js/th/list.js`, without
which `view.html` does not find a place. Do not commit that file.

- Shapes, two to ten seconds, no browser, on the real land:
  `node tools/dev/phuket/sketch.mjs chalong $HOME/thai/shots/a.png --r 200 --step 5 "look(45,20,-21,115,-15,12)" "walkTo(-24,-4,-10,-33,1.7,65,8)"`
  (`look(x,y,z,distance,turn,tilt,field)`, `eye(x,y,z,tx,ty,tz,field)`, `walkTo(x,z,tx,tz,up,field,dy)`, `--level 0|1|2`, `--only part,part`).
- Can one walk there? `node tools/dev/phuket/sketch.mjs sarasin a.png --y0 6 --only "pavilion,stairs,span,bay,middle" --walk "0,120 0,66 5,62.3 6.9,62.1 6.9,48 0,48.8 0,0"`
  prints the height reached at each point and every wall touched. It reads the same solids as the game, but its walker is my own, not the game's.
- Materials and light: a page that stays open. `node tools/dev/phuket/live.cjs` in the background, then `tools/dev/phuket/live.sh open
  "patong&land=1&load=350&h=17" 960 540` (two minutes), then `live.sh NAME "js" "js" …` (25 s a picture, to `S/shots/NAME.jpg`) and
  `live.sh re patong` to take in changed models without opening it again (`place.js` still wants a new page, after `node tools/places.mjs`).
  `tools/dev/phuket/pages.sh` holds good views of all six.
- Logic: `node tools/test/place.mjs chalong` (5 to 30 s for each place; without a name it takes minutes), `S/tools/links.sh phuket`.
- The ground plan: `python3 S/tools/plan.py LON LAT RADIUS out.png`. Centres used: old town 98.3892 7.8850 260; Buddha 98.3128 7.8277 160;
  Patong 98.2950 7.8940 330; Chalong 98.3370 7.8465 170; Promthep 98.3045 7.7625 230; Sarasin 98.2985 8.2010 520.
- Small helpers in `tools/dev/phuket/`, each explained in its first line: `heights.mjs`, `near.mjs`, `roads.mjs` (what a place clears), `turn.mjs`,
  `houses.mjs`; `rows.py`, `gen_old.py`, `clear_old.py`, `old.json` made `plan.js` of the old town (they want the plan saved as
  `S/shots/phuket-plan-old.png` and are run inside their folder).
- `docs/thailand/shots/phuket-sketch-*.jpg`: how each place looks in the sketch now.

## Seen and not seen
On foot in the whole game (`play.js`): Bangla Road at 23:00 in the rain, the terrace of Promthep at 18:09, Thalang Road at 16:30, the great stair of
the Big Buddha from its foot to the door of the hall, his terrace and court, Chalong through the gate into the yard,
Sarasin from the deck to the pavilion. The market in Soi Romanee at 20:00, the beach of Karon at 17:30 and of Kata at 09:00, the promenade of Rawai
at 08:00, its road and pier at 17:50, the three rooms in the chedi of Chalong at 10:00 and 19:30.
On the test page with materials, light and the real land:
- Old town: Thalang Road and Soi Romanee by day and in the rain, the covered way from three places.
- Big Buddha: morning, evening, floodlit; the great stair from its foot.
- Patong: from the air by day and at dusk, the beach at sunset, the street at night, hotels of the beach road.
- Chalong: from the air, the chedi by day and at night.
- Promthep: from the air, terrace, the grass before the sea. The green flash: it stands for about a minute of the day, while the sun is 0.2 to 0.4
  degrees under the horizon (on the test page at `hour(18.591)`), in clear weather only.
- Sarasin: from the water, on the deck, the roofed middle, from the road bridges.

Seen in the whole game in the last round: a thatched restaurant, a drinks board and a neon sign of Patong at 20:00, its sand and Rawai's by day (nothing twice);
at Promthep the full terrace, the minibuses, the western rocks from the water and the trail down the ridge at 17:30 to 18:15.
Rawai's market at 18:00 and 18:54, Promthep's trail and terrace at 17:48 with the palms of the map.
A night walk at 20:30 from the sand of Patong through Bangla Road, Soi San Sabai and over Phra Metta Road. Mended: Bangla Road ended in lawn (now paved to
the road behind, with a second arch), an empty lawn beside it (now the yard), blank backs of the thatched restaurants (now open to the sea). Left, not of this
place: village houses, a house on stilts and a shed among the hotels, lawn between houses where Patong has concrete, nobody on foot east of Bangla Road.
Not seen: the lighthouse museum;
anything on a phone; the second lamps of the great sala at Chalong; the lamps of the market stands since they were made dimmer.
The bars of Patong were seen from inside at 21:00 with guests on their stools, Kata and Karon after the ordinary beach things were kept out, Promthep from the water.
Promthep states its `level` (44.9): without it the zero followed the land, which had changed, and all rock hung 2.6 m over the sea. Its
western shore has `outcrops()` (promthep/cliffs.js): the rock field of js/th/karst-field.js in a frame whose zero is the sea, cut along three joint planes. They
are made on the spot (0.5 s in the worker), not taken from files. `RIDGE` in its place.js evens the back of the cape along the trail: the land has a wall there.
The crowd's phones are held low, a raised one (`photo`) comes with `snap` (js/mod/people.js, by `people`): the place names it already, js/th/kit/place.js has to hand it on. Known faults: `play.enter('foot', { x, z })` without a height looks for the nearest pavement of the map. Bangla Road has none, as the place takes the
map's road away, so one arrives in the lane behind the shops. Behind the first row of Patong stand sheds under big trees.
West of the Big Buddha the court falls steeply under the eaves of the halls, and moss shows as hairlines between its slabs.

## Guessed, not known
- Old town: outlines are real, fronts are made up from the manner of the street. Clock tower and domed corner worked out from their outlines.
- Big Buddha: how the 45 m divide into lotus and body (about 12 m of lotus), the eastern stair, roofs of the halls, the place of the golden image.
- Patong: storeys, fronts, the arch, the ring in the forecourt.
- Chalong: the map has no outline for the great chedi. Its name lies in an empty ring of paths, 26 x 20 m, round (44.6, -21.4), so it stands there,
  made narrow enough to fit. The building at (94, 9.6) in its own yard was taken for the ordination hall. Published: about 61 m, three floors, 2001.
- Promthep: openings and ornament of the lighthouse, tiers of the shrine. Published: 50 feet, 1996.
- Sarasin: lengths of the spans, heights of deck (4.6 m) and middle (11.3 m), arches, roofs. From the map: 580 m, 12 m wide, about 100 m raised.
  Published: opened 1967, walkers only since 2011, ten metres of clearance.

## Decisions and dead ends
- Shop names are invented, never the real ones of the plan. Living artists' murals are not copied. No royal names, statues or occasions anywhere: the
  map's names for the chedi and the lighthouse contain them, so the places carry plain ones. Patong is for families: music, food, lights.
- Things all players see alike are sums of place and clock (`rough()`, `t` in `P.moves`), never `Math.random`.
- The kit's Buddha enlarged to 45 m looked poor; a net over a smooth field works. A lotus at level 2 took 168k triangles, so it is a part apart.
- Chedi of Chalong: the first one was 27 m wide and stood in the hall behind it. Do not widen it again.
- Sarasin: the ends come down to the roads on banks of earth (two pads each); one large pad raised the main road beside it. `clear` with
  `roads: true` takes away the map's own footway, which lies 13 m beside the bridge in the middle. The two road bridges at x = 21 and 41 belong to the roads.
- `P.path(g, line, width, …)` takes no `P` first, though the functions in `kit/grounds.js` do. `g.each` wants a list, not a number.
- An ink of `COPY` lasts only until the next ink: set it again after a pole or a trunk.

- What leans over open ground counts as a roof for the kit (`cover.js`): the breast of the Big Buddha was dark in jagged patches, in the
  shade only. Every figure larger than two metres has to go into `g.bare` (see the statue in his `index.js`).
- Flat bands on sheets of ground: a sheet a few centimetres over the land is pierced by it from afar. The meadow at Promthep lies 0.8 to 1.6 m
  high and dissolves within forty metres of the eye, where the land's own blades stand.
- Under the great stair of the Big Buddha five small pads keep the hill below the steps; they must come after the round pad in the list.

- `play.js` puts the walker down before the places stand, and without a height on the nearest pavement of the map. Enter again after half a second
  with `y`: `play.enter('foot', { x, z, y: ground(x, z, 2000).y, yaw })`, `ground` from `js/play/solid.js`, x and z from `toScene(E, N)`.
- `ground: [{ poly, kind }]` in `place.js` sets lawn or built up, the first outline that holds the point wins, but it blends over metres. What keeps
  blades, poles and trees of the map off a paved court is an outline in `clear` without `grass: true`.
- The game reads `pads`, `clear` and `ground` from the generated `js/th/list.js`: run `node tools/places.mjs` before looking, or you see the old ones.

## Who waits for whom
- From `houses`: big outlines without a kind become industrial sheds; behind the first row Patong should be hotels and flats.

## The next steps
1. Patong behind the first row: hotels and flats instead of sheds, with `houses`.
2. Old town: the backs of the houses and the lanes between them.
3. Chalong: the inside of the ordination hall.
4. Promthep: `index.js` names `hours` for each group of the crowd (from 16:30, full 17:45, gone half an hour after sunset) and Patong's yard and Rawai's tables
   for their guests; js/th/kit/place.js does not take them up yet, so all stay all day. A few leaning palms want `lean` in `P.tree`.
5. Sarasin: the shores at both ends, boats that go somewhere.
6. Big Buddha: monkeys on the way up, monks at the morning round.

## Arriving by plane, going to Promthep for the sunset

`docs/thailand/shots/phuket-arriving.jpg`, eight pictures from the game (the player was put at each spot; the way between them was not driven): above the clouds, the west coast, the
reef before the runway, the wheels down, the airport's street, the road over the hill from Karon, the foot of the cape, the path at 18:21. The airport's land side, a lawn and a bus
shelter in that row, is built since (`phuket-airport`).

## Airports on their land side: `js/th/airport/`

- `terminal.js`: `shape({ x0, x1, back, front, bulge, high, waves, swell, reach })`, then `roof walls columns inside` with it; `panes()` for `P.bump` where glass is left out to be seen
  through. `waves: 1, swell: 0` gives a plain roof. Samui's open huts need roofs of their own (kit/roof.js); kerb, rank, car park and signs serve as they are.
- `forecourt.js`: `tar lanes arrow zebra pavement gull bay bed trolley car welcome board`. y 0 is the road, the pavement `KERB` above it.
- `rank.js`, page only: real taxis and vans at the bays that can be driven away (`leave()` of js/play/vehicles.js), and at each post "Taxi to Patong": one is there at once.
- `phuket-airport`: `airport: 'hkt'` says whose airport it is; js/th/transit/ride.js reads it now (`terminal(f.id)`; not flown again since). Before that one gets off at the small aeroplanes on the
  apron. `arrive` is the pavement under the canopy, the hall on the left, the taxis across the road.
- Weak: no traffic drives on the forecourt, only standing cars; nobody checks tickets; the hall for flights from abroad is a front without an inside.

## Where a stranger stands first

`arrive` in each place.js, chosen by picture in the game. Regenerate the list (`node tools/places.mjs`) before looking: the page reads it from there. Whoever jumps to Sarasin from far
away may swim under the bridge until its deck stands, then is put on it. Big Buddha's head is above the picture: `arrive` has no upward look.

## Karon viewpoint (`karon-viewpoint`)

A round pavilion on a drum of concrete, a terrace round it, a fan of the hillside (`VIEW` in place.js) without forest: `ground` kind 2 there, since js/land/forest.js plants by the kind of
the ground and does not ask `clear`. The nearest beach, Kata Noi, still lies hidden behind the ridge 250 m to the north, as the heights of the land have it.

## Sunday market in Thalang Road (`thalang-market`)

Stands on Sundays from 16 to 22 while `thalang` of js/traffic/closed.js is closed; its metres are those of `phuket-old-town`. Built by `market()` of js/th/walking-street with
`edge` (tables along both kerbs, looking inwards), `hours`, `keep` (where the scooters of the old town stand) and a rest of kind `'show'`. The lane's own evening stands stay away while
the road is closed (js/th/phuket-old-town/market.js), so the two are never there together. The lion (`lion.js`) goes by the clock alone from 16:48 to 21:12. To see it on another day
of the week the date has to be a Sunday. Old town and market
built together: 499k at the worst spot (x 97, z 32), so nothing more may be added to either without taking something away.

Folding doors of the old town: one mesh for each group while they stand still, two halves for every shop only during the five seconds in which they move (morning.js, `leaves`).

## The far rocks of Phang Nga bay (`phang-nga-rocks`)

- Nine rocks behind Ko Phra Wat Noi, one coarse net each (34k triangles together, no nearer level, no trees, no dripstone): made for the view from Samet
  Nangshe, 5 to 11 km away, and for flying over. Close by they are rough: whoever wants to land there gives that rock a place of its own.
- `survey.js` is written by `node tools/dev/phuket/bay.mjs` (needs the land tiles -11_-29, -10_-29 and neighbours): outline at 12 m, heights of the survey with the
  steep parts lifted, because the survey turns cliffs into slopes. So the walls are a guess from the kind of rock, the outlines and summits are not (summits up to 7 % higher, needles 12 %, plus crags).
- Needs karst files (`node tools/karst.mjs`). Seen in the game from the deck at 7.6 o'clock only; not from a boat, not from the air.

## Sleep until dawn (`js/play/sleep.js`)

- A place names its beds in place.js as plain data, `beds: [[x, z, y, yaw], ...]`: where one stands beside the bed (metres of the place), its floor over the
  zero of the place, what one looks at from there (compass). Nothing else is needed; `node tools/places.mjs` brings them into list.js.
- Six seconds: one looks up at the stars, the clock runs to 5:40, the look sinks to the horizon, one stands beside the bed. Press again: awake at once.
  Not offered from 5:16 to 7:40 nor in a story. The hour is this visitor's own (`followClock(true, 5.67)`); in a room with friends (`play.online.room`) it is a nap of
  six seconds that leaves the clock alone. In the open world among strangers one does sleep: they may have another hour there anyway.
- Beds so far: ten tents at Samet Nangshe, the eleven raft huts on Cheow Lan. Test: `node tools/test/sleep.mjs` (every place with beds whose land is there).

## Samet Nangshe viewpoint (`samet-nangshe`) and the great rock (`phra-wat-noi`)

- The viewpoint stands on the ridge where the open map has it, 276 m over the bay, `level: 270`. Heights in the model: tents 5.66, upper decks 2.2,
  lower deck with the frame 0.2, the end of the track 0.2. The slope to the east is kept open by `VIEW` in place.js: without it one looks into trees.
- Guessed: the plan of the decks, net, nest, coffee hut, tents. Known from one open picture: the white frame with a bench, the rock behind it.
- `phra-wat-noi` is a place of its own, 3.6 km off, `reach: 6500`, so that it stands in the picture from the deck. Two rocks of karst over the survey's
  own hills: the great rock (survey 363 m, model 384 m, because it has to swallow the survey's flat top) and Ko Daeng north of it. Under them the
  survey's trees are cleared; the long tail to the south-west is the survey's. The four `adds` make the crown: without them the top is a cut-off plug.
- After any change of a rock: `node tools/dev/andaman/hold.mjs phra-wat-noi`.
- Sunrise: right of the rock most of the year, behind it from May to the beginning of August (bearing of the rock 72 degrees).
- Seen in the game at 5.5, 6.8 to 7 and 12 o'clock, on foot; the rock from the air at 8. Not seen: rain, a telephone, the whole road on foot, the rock from a boat.
- Passengers (`pair()` in shuttle.js): two in the last two seats, up 4.4 to 9 and 15.5 to 18.6 o'clock, down 6.6 to 11 and 17.6 to 20.8; in the middle of each rest one
  pair has walked off along the track and the next comes. Headlights: `strays` of js/traffic.js with `bare`. Never `glass` in a vehicle: at night it is a lit room.
- The mist over the mangroves at dawn is in js/sky/climate.js (thin
  valley fog within 9 to 18 km of the bay's head, 3.5 to 8.6 o'clock). The postcard is made with that fog.
- Pickups (shuttle.js): three go up and down between the halt at the foot (609, 383) and the end of the track (-20, 90), a lap of 372 s, 22 s of rest at each
  end; sit in the back of any that stands. `ROAD` in place.js is the road as the *game* lays it (street() in js/play/solid.js), up to 11 m off the open map in
  the bends: if the road data or its smoothing changes, sample it again, or the cars drive beside it. Test: `node tools/test/rides.mjs samet-nangshe`.
- Postcard: docs/thailand/shots/phuket-samet-nangshe.jpg (samet-nangshe 8.1 0.6, looking 78, 6.85 o'clock, live weather with `force`: clear, mist 0.4; `--clear` shows no valley fog).

## Evening and rain, looked at anew

- Twelve older places at their arrival, 19.5 o'clock clear and 17.5 in rain. Kata and Karon were dark: `bars` in `coast()` of js/th/kata/coast.js puts a bar on the upper sand
  (counter, stools, bottles, bean bags, strings of bulbs; guests from 15.5, the low seats from 17), two on each beach; Karon's visitors look at one when they arrive.
- `cloth` with `glow` left over from the ink before shines at night: say `glow: 0`.
- Checking arrivals: tools that step the game's clock (48 s in 2 s of the wall) run past the 14 and 20 seconds of js/play/index.js, and one stands under the deck of Sarasin,
  Rawai or Samet Nangshe. Use `HOW=foot:LON,LAT LAG=0 node tools/dev/walk/farjump.cjs` (real time). There, on a very slow machine: Sarasin and Rawai out of the cloud on
  to the deck. Samet Nangshe: under the deck for one picture, then on it, since the cloud lifts after some 25 s and the fine land was not there yet.
- Guests on the ground: js/th/kata/sand.js has the acts `mat sand` + ` l`, ` r` (cross-legged, the friend on that side), ` back` (leaning on both hands), ` side l/r` (lying,
  the head to that side, a cushion 0.38 high under the elbow), ` lean l/r` (head on the friend's shoulder) and ` rest l/r` (the friend), for `folk.put` with `sit: 0.05`. `PAIRS` and
  `WAYS` in coast.js say who does what on the two mats of each bar, 17 to 23.9. Mats are `carpet`, not `cloth`: only what one can stand on keeps the plants away.
  On the edge of the lower deck of Samet Nangshe they sit with `sit: 0.42`, their feet 0.42 below the boards, legs under the rail (dawn and evening).
- Patong at night: js/th/patong/band.js has the street musicians (a trio before the painted wall by the arch, one alone before the ring, 18 to 24) with their listeners, and the cooks
  of the food stalls (16 to 24). The pools of light in the street are paler than the signs and of like strength (`pale`, `even` in index.js), or green swallows the faces.
  `P.sound('street music', ...)` is silent until js/sound plays it (asked of `sound`). Patong stands at 488k triangles at its fullest spot: nothing more near x 121, z 5.
- `P.sound('beach bar', x, y, z)`: the radio and the bottles of a bar, played by js/sound/beach.js (`sound`): the bars of Kata and Karon, and in Bangla Road one bar to every
  fifty metres.
- Karon: the map has strips of grass in the open sand; `ground` with `kind: 8` in place.js says it is sand. `grass: true` in `clear` KEEPS the grass of the map. One arrives at
  z 676 before a gap in the sunshades, with the bar ahead on the right.
- Thalang market on foot from the street, 19.2 o'clock on a Sunday, four spots: good, nothing changed.
- Rawai in the morning (js/th/rawai/morning.js, sorting.js; 5.7 to 9.2 h): two long-tails come in by the clock (353 s a round), two men carry the catch ashore on a pole, it is sorted on a blue sheet; nets are mended beside it until noon. All of it follows from `time`; what is not there lies at y -40. Landings: LANDINGS, metres along the shore; the trodden sand is in `clear` of place.js. Look at it from (-251, -106) towards 150 degrees at 6.9 h.
- Nobody stands within 12 m of the arrival at Old Town: keep it so (the last line of P.crowd in index.js). The tufts over the edge of Promthep's trail are copies of their own; the dry skirts of the sugar palms belong to the trees.
- `yaw` in `arrive` counts from the place as it is turned (`yaw` in place.js), not from north. The airport is turned by 284 degrees: its visitors faced a wall for a day. Look at an arrival by jumping
  to it (`tools/dev/gulf/phone-table.cjs` leaves a picture), and run `node tools/test/firstview.mjs PLACE`.
- What each place costs a phone, and what was done about it: docs/thailand/fast/phuket.md.
