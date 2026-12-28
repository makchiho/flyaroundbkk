# Chiang Mai and Lampang by hand: state of the part

Nine places stand on the real land; the first six have been looked at there with their real materials, by day, at dusk or night, the walls in rain as well.
The naga stair of Doi Suthep and the square of Tha Phae have been walked in the game itself. What has *not* been seen is listed below.
They are the first places anybody visits and set the standard for the others.

`S` is the workshop (`$HOME/thai`), commands run in the checkout. Read `docs/thailand/BRIEF.md`, `docs/thailand/places.md`, `js/th/README.md` first.

## What stands
Each is `js/th/ID/place.js` (plain data: position, yaw, pads, what to clear) and `js/th/ID/index.js` (`build(P)`; first lines: sources and guesses).

Shown: the most triangles drawn at once anywhere on the grounds (`node tools/dev/worst.mjs ID --parts`; who draws them: `node tools/dev/chiangmai/who.mjs ID "PART"`). Draws: from `tools/test/place.mjs`.

| place | far | shown at most | draws | what |
| --- | --- | --- | --- | --- |
| `phra-singh` | 19.9k | 473k | 16 | great hall, Lai Kham hall, gilded chedi with elephants, library on its stucco base, ordination hall, street wall |
| `chedi-luang` | 21.4k | 492k | 24 | the broken brick chedi (44 m) with elephants and niches, great hall, city pillar, yang trees; Wat Phan Tao's teak hall next door |
| `tha-phae` | 3.8k | 74k | 2 | gate, a row of ten shops behind the wall (own, in place of a house of the map), wall, square with its star, trees with seats, stalls, lanterns, pigeons that fly up every 64 s by the common clock |
| `chiangmai-walls` | 4.9k | not counted (the forts lie 700 m off its middle) | 2 | corner forts Si Phum, Katam, Ku Hueang, Hua Lin; four more gates; evening market; 14 fountains in the moat |
| `doi-suthep` | 22.0k | 496k | 16 | naga stair of 306 steps with a file of monks, terrace, cloister, gilded chedi (24 m), lance fence, bells, white elephant, lift with moving cars |
| `lampang-luang` | 21.3k | 458k | 16 | walled hill court, naga stair, gate tower, open great hall, forecourt with three horse carriages, bronze and gold chedi (45 m), Nam Taem and five more halls; three carriages with living ponies go round the village (690 m, `round.js`) and take guests |
| `tha-pai` | 1.9k | 41k | 4 | the old steel bridge over the Pai beside road 1095, 191 m, on foot; sandbank with rafts, two squares |
| `pai-springs` | 5.3k | 46k | 3 | hot springs in the wood: five pools, each cooler than the last, stream, steam, eggs in baskets, boards with the degrees |
| `pai-view` | 4.6k | 56k | 5 | a halt on road 1095: coffee hut, terrace over the valley, swing, huts; 170 m east a hill village with maize on racks |

`P.update` of each takes under 0.1 ms in 95 of 100 frames (Node, empty engine). Frame rate on a real graphics card or phone: never measured.

- What zero and pads mean: NEWS.md, "Heights of a place".
- The lift: a car's floor lies UP over the middle of the track, and both platforms are built to it; change LOW, HIGH or UP and they follow.
- Riding in it: the place says `P.rides = [{ ... }]`, and `js/th/transit/hoist.js` makes a trip for `aboard()` of js/th/transit/ride.js out of it: get on, walk, sit, look from
  outside, get off. Any other lift or cable car can do the same. The place writes the time for which it has drawn its cars into `ride.t`, and the rider is put there, not at a later one.
  Two whole rides in the game (`tools/dev/chiangmai/lift.sh`, up and down): the standing rider and the eye stay where they are in the cabin to a tenth of a millimetre, with a clock that jitters on purpose. Other players see one get on but not where one is in the car (as in a songthaew).
- `clear` asks where the middle of a house of the map lies, not its walls.
- The market at Chiang Mai Gate: stalls along the wall, bulbs, and a floor with tables and stools where the map has a house.
- `js/th/lanna/carriage.js`: `carriage(g, { body, trim, seat, pony })`, a horse carriage of Lampang, and `pony(g, h, { coat, rest })`. Both stand still; nothing walks yet.
- `js/th/lanna/wear.js`: ways trodden into lawns, slabs laid anew, fallen leaves. The heights given must be those of the lawn or paving (its `lift`).
- `js/th/lanna/yipeng.js`: Yi Peng, on the evening of the full moon of the twelfth month and two evenings either side: sky lanterns over the town by the
  clock of all players, oil lamps, and guests who come for the evening. `force(1)` makes it a festival now, `when.t` sets its clock. A place says with
  `P.festival({ lamps, rings, crowd })` where its lamps stand, where people hold a lantern between them, and who comes.
- `js/th/lanna/naga.js`: the great nagas with their stair (`greatStair`), scales, plated chest, seven crowned heads.
- `P.file(...)` in the kit: people one behind the other along a line, here the monks on the stair.
- `js/th/lanna/index.js`: what the northern temples share: relic chedi, vihara, deva, monk, stairs, parasol, lantern strings, fence, hedge.
- `js/th/lanna/walls.js`: town wall, gate tower, gate leaf, ruined wall, fountains, fallen bricks. Neither file is a place; others may import them.
- `tools/dev/chiangmai/`: small scripts, see below. `docs/thailand/shots/chiangmai-sketches.jpg`: one sketch of each place, in the order Phra Singh,
  Chedi Luang, Tha Phae, Doi Suthep, Lampang Luang, fort of Si Phum.

## How to look at it
- Shapes, 2 to 10 s, no browser: `node tools/sketch.mjs doi-suthep out.png "look(12,-14,-50,210,150,26,45)" "eye(0,2.6,6,0,3,-10,60)"`; `--level 0` is
  the far model, `--solids 1` what one bumps into. The ground of a sketch is flat at 0, so Doi Suthep and Lampang seem to hang in the air. They do not.
- Real materials and land, a page that stays open: `node tools/dev/chiangmai/live.mjs` (its first lines say how), then pictures from it with
  `tools/dev/chiangmai/shot.sh PORT /abs/out.png "await eye(...)" "await look(...)"`, 5 to 30 s each. In a piece of js: `again('ID')` loads the place anew,
  `await bring(40)` waits for the land, `size(w, h)`, `later(seconds)` sets the clock people walk by, `await hour(19)`, `await weather('rain')`.
  Restart the page after changes in `place.js`, in the kit or in `js/th/view.js`; `again` reloads only `index.js` and `lanna/`.
- What is made before the land has come stands wrong (retaining walls far too high): after `bring()` always `again()`.
- In the game: `node S/tools/play.js chiangmai out.png --en E,N,YAW --how '{"y":HEIGHT}' ...`. Without `y` it puts you on the nearest pavement, 50 m away.
  Doi Suthep, foot of the stair: `--en -173915.1,559238.6,92 --how '{"y":1023.4}'`. Tha Phae: `--en -166185,557342.7,273 --how '{"y":309.5}'`.
- Triangles really shown: `node tools/dev/chiangmai/shown.mjs ID ...`. It counts the finest models round the eye as well;
  the limit of 500k in `place.mjs` is for level 1 alone. Since gables carry carved tendrils (kit/scroll.js) the four temples show 450k to 560k from their dearest
  standpoint, 290k to 430k from the middle one. `close` was made shorter for it; the rest is the hall one stands in.
- Test: `node tools/test/place.mjs doi-suthep` (all six say "all well", after the merge of `thailand`). Imports: `S/tools/links.sh chiangmai` (silent).
- Numbers: `node tools/dev/chiangmai/pads.mjs ID` land inside each pad and water in it; `node tools/dev/chiangmai/stair.mjs` ground against stair, terrace and
  lift of Doi Suthep; `node tools/dev/chiangmai/heights.mjs LON LAT YAW "x,z ..."`; `python3 tools/dev/chiangmai/list.py out.json 80 building` prints what
  `S/tools/plan.py` found, ready to type in.
- **`js/th/list.js` holds a copy of every `place.js`**, and the workers read pads, level and clearings from there, not from `place.js`. After any change of
  a `place.js`: `node tools/places.mjs`. The lead commits that file, this part does not: `git checkout js/th/list.js` before a commit.

## Bo Sang (`js/th/bo-sang`)
- The yard lies on a plot that is free in the open map, beside Soi 6; lanes and neighbours are real, the yard is made up and says so in its text.
- `umbrella.js`: `umbrella()`, `drying()`, `ribs()`, `closed()`, five painted `MOTIFS`, laid on the paper as flat shapes in units of the radius.
- `index.js`: `FIELD` is worked out from rings round `MID`, less `WAYS`, trees and the stand. `hours()` brings them out from 7.1, takes them in from 17.3
  and when it rains; `LIT` stand there from 18.1 to 22. All of it follows from clock and weather. `WORK` is the row of makers.
- Seen in the game: 9.3, 17, 17.7 (half of them taken in), 19, 19.6, 20.5 h, rain at 11 h, a phone at 9.5 h. Not seen: arriving by car, rain at night.
- Weak: one walks through the umbrellas on the grass; nobody carries them in and out; the makers' hands do not quite touch the paper.

## A khantoke dinner (`js/th/khantoke`)
- The hall stands in a garden that is free in the open map, south of the old town off Wua Lai Road. It is made up and says so. The site and the
  lane are real; six dancers for the fingernail dance, two for the swords and the order of the evening are judged, not taken from one real house.
- `index.js`: hall, stage, mats, trays, band, garden. `served()` brings the trays at 17.5 and clears them after 21.7. By day only the dancers and the band are there.
- `dance.js`: everything about the show. `COSTUME` (dress), `DANCES` (programme), `on(time)` (what is on), `spot(dance, i, u)` (where dancer i stands
  u seconds after the beginning), gestures `fon lep|dap|tian|mai|wong` (`... on` for walking in a ring at `PACE`) and `mat ...` for sitting on the floor.
  A dance lasts 64 s, then 8 s of rest in which the next dancers wait behind the curtain, so that their bodies are made before they come out.
- The clock alone decides, so all players see the same step. To see a certain dance in a picture, shift `clock.time` (js/play/online/clock.js).
- Lines in files of others, for `people` to know: `folk/shapes.js` (nails, candle, sword, sueng), `folk/worn.js` and `fit.js` (`jewels`: garland, gold
  flowers, necklace, woven hem for her; cloth round the brow and braid for him; the belt of `sash()` now lies on the cloth), `folk/index.js` (`star`: so many
  metres sooner a detailed body, for those on a stage; `under`: stays dry; a stand-in with a seat below 0.2 sits on the ground), `folk/company.js`
  (`star`, `dry` for `folk.put`), `folk/close.js` (finer and coarser places are counted apart: before, the first in rank could wait for good behind
  others who kept theirs), `mod/people.js` (`dry` for `seat`), `traffic/wardrobe.js` (`under()`).

- Seen in the game: 19.4 h from the mats and close to the stage (all six dances), rain and phone settings at 19.8 h, garden and rehearsal at 11 h.
- `P.dim(k)` (kit/place.js, `uDim` in kit/shade.js): all lamps of a place give only that much light. The candle dance uses it (`dusk()` in dance.js); the
  candles themselves are lamps of `folk/lamps.js` (now six at once, a candle is weaker and lights boards instead of tarmac). Seen at 19.2 h.
- Guests on a mat who are only simple figures kneel upright (before: leaning back, legs forward) and hold no phone.
- Music: js/sound/hall.js (owner `sound`) finds the band by the row `P.sound('northern band', ...)` of this place and plays a piece for each dance after
  `on(time)`. Do not rename kind or place; whoever changes the length of a step in dance.js changes js/sound/bank/pace.js too.
- Dancers come and go through the two openings of the wall behind the stage (`stage.js` holds its measures, `plan()` in dance.js who takes which place). The floor runs on
  under the wall in one piece: a gap of 15 cm there was a sill in the solid world, and until 27 December nobody who was in the hall when a dance began saw a dancer.
  `node tools/test/khantoke.mjs` holds all six dances against the walls really built; a whole round in the game had everybody on the boards and nobody pushed aside.
- Trays and guests are solid from 18 to 21.7 h (`settled()` in index.js, posts in js/play/solid.js).
- One whole round with music, 440 s in the running game at 19.5 h: six pieces, seven rounds of applause, no error, no break, nothing dropped; peak -8 dB; drums 5 dB over the
  rest, the candle dance 2.6 dB below. 1606 footfalls lie 4 to 28 ms before the beat (measured 8 mm above the floor). The drum dance has no steps to measure.
- Weak: the long drums are small ones; nobody has listened to it with ears; never seen: arriving by car, a real phone.

- Bo Sang: the drying umbrellas slide from under the feet (only for the one who walks there; other people walk through) and roll back; the seven great
  ones are solid while they are out. Walked through at 10 h in the game; not tried with a vehicle.
- Chedi Luang: the bare shelters of the map along the lane east of the hall are cleared, shade trees stand there instead. The trees are made up.

## The Ping at Nawarat Bridge (`js/th/ping`) and Yi Peng
- The west bank just below the bridge. River, bridge, bank and heights are the open map's and the land's; **steps, quay, stall, stages of bamboo and boats
  are made up** (in truth people go down to the water in several places near the bridge). The boats follow the old kind with a scorpion's tail.
- Every day: promenade, paper lanterns on cords, people on the steps from 16 h, a few krathongs, the stall. On the evenings of Yi Peng some 460 krathongs float
  down the river (`float(i, t)`: a function of the clock; those within 30 m are moved in every picture, the others in turn), lamps on the tiers, full steps.
- The player buys a krathong and sets it on the water from the stage at z 12: `js/th/sa-si/afloat.js`, which now takes `id`, `flow` (m/s) and any landing.
- `js/th/lanna/yipeng.js`: 5000 lanterns, slower and in longer waves. `P.festival({ rings: [[x, z, y]], crowd: [[x, z, n, r, y, turn]], seats })` works for any
  place whose origin lies within 60 m of one of `SITES`. A ring holds one lantern at a time (before, ten were inside each other); the rest come up out of
  the crowd. A lantern in the hands lights faces and floor (`lamps.held` in folk/lamps.js), and in the mirror of the water it is five times as bright.
- To see it: `js=return import('/NAME/js/th/lanna/yipeng.js').then((m) => (m.force(1), (m.when.t = 100390), m.tonight()))` in play.js at 19.4 h; a wave leaves this
  bank 29.6 s after every 80 s of a round of 720 s. By the calendar it is the full moon between 31 October and 29 November, less on two evenings either side.
- `js/th/lanna/evening.js`: the evening of Yi Peng (`ping`) or Loy Krathong (`sa-si`) on any day, for one player: `go(id)`, `back()`, `now()`, `next(date)`,
  `play.on('evening', (now, mine) => {})`. It sets the hour first (which stops the clock of all) and then the date, half past seven stands still. It ends
  with sleep, with a story (unless `quiet`), after a jump out of the town, and on the road out in eight seconds of sky. The offers: at the board by the
  stairs, on the quay, at the stall and the arrival of Wat Sa Si. The button in Anywhere is the hud's, the question to friends in a room is online's.
- The people on the steps are groups (`seats` in index.js: `[x, y, z, turn, kind, group]`), kind 'child' sits lower or on a lap. Nobody lies back: the
  figure of the crowd has no such pose. Whoever is far off holds the lantern with the arms of `ACT.bowl` and looks after it with `ACT.strap`.
- The other bank: a walk of brick at WALK along BRINK. The road right behind the brink brings a bank of its own along (js/cut.js: 1 m down for each 1.5 m
  out, up to 16 m), which is drawn over whatever a place cuts out there; so the walk lies at the foot of that slope and not nearer. Above the bridge `above(P)`: four stairs (UP) with landings, two boats with a lamp over the bow, lamps along the
  road, on the festival lamps down the stairs. It is what the river postcard sees under the arch. The flower market of Ton Lamyai is
  not there: it lies on the near side, upstream of the bridge.
- Lines in files of others for this: kit/parts.js (`lantern` round when close), kit/shade.js (sun through paper), kit/place.js and js/mod/people.js
  (`kind` in the rows of `seat`), sa-si/index.js (the offer).
- `js/th/ping/hold.js`: three people at each of the eleven rings hold the hoop, lift it, let go and look after it (acts `hold lantern`, `after lantern`; how long each lantern has
  been in hand comes from yipeng.js in `P.rows.festival.state`). js/th/folk/company.js has room for forty such people in all: twelve rings of four left the ones on the stages out.
- Weak: not seen on a phone, nor in rain. Setting a krathong afloat was tried from the stall to the water.

## What was really looked at, and what never
- Road to Pai: all three in the viewer on real land by day; in the game on foot over the whole bridge and from the lap for cars to the rail of the terrace. By car (`tools/dev/chiangmai/arrive.sh`): turned off the 1095 and stopped on the lot at the bridge and at the coffee hut, got out at the hut; the maize village and the springs walked in the game. Not seen: night, rain.
- The altars were taken out of the halls as parts of their own (27 December): seen afterwards at Doi Suthep (west hall), Chedi Luang (great hall, reclining image, small hall) and Lampang (great hall, hall of the Buddha); not at Phra Singh.
- On the real land: Doi Suthep (day, dawn over mist, stair, terrace, cloister), Tha Phae (evening of Yi Peng), Lampang Luang (afternoon, dusk, night,
  great hall), Chedi Luang and Phra Singh (afternoon, night, great halls), the walls (Si Phum, Hua Lin, north and south gate, moat; dusk, night, rain).
- In the game: up the stair of Doi Suthep on foot; the square of Tha Phae during Yi Peng, there with the settings for phones as well;
  in rain through the gate and down the street, and the front court of Phra Singh.
- Lampang in the whole game, on foot along the village road and over the forecourt to the wall; the main road further out only from above.
- Seen in rain: all four temples and Tha Phae. Never: the small
  halls from inside; sound; a real phone or graphics card.
- Road to Pai at 20 h and in rain: in the viewer on the real land only. The carriage at 20 h: in the game. Never: the carriage in rain, the lift of
  Doi Suthep on its way down (its test passes).

## Known faults and weak spots, worst first
1. Lampang: its white gate and lions are very even; the two carriages that wait have still ponies (the three under way have living ones).
2. A way of the map runs under the wall of the fort of Ku Hueang on its outer side.
3. Golden images look faceted close up; the underside of the cloister roof on Doi Suthep is nearly black (both from the kit).
4. Tha Phae and the forts have room for more detail: 2.4k and 4.9k far where 25k are allowed.
5. Paving and lawns are large even surfaces. They need stains, leaves and wear.
6. Temples of the map (not built by hand) show wavy red and gold stripes on their gables: a matter of the houses, not of this part.
7. The kit's `cloister()` has a back wall that sticks out through its own roof. Lampang goes round it with `close: false` and a wall of its own.

## Guessed or worked out (say so, do not harden into facts)
- Road to Pai: the bridge's line and length are from the open map; its six equal spans, their height and the piers are judged. Where its steel came from is disputed (many say the old Nawarat bridge of Chiang Mai, allaboutpai.com says photographs disprove it), so the texts leave it out. At the springs only the source and the footpath are mapped; the pools are drawn to suit the valley, and the degrees on the boards are typical ones (sources agree on about 80 at the top, not on the lower pools). `pai-view` is an invented halt and village at a real bend, away from Doi Kiew Lom.
- Heights of nearly all halls, from their width. City wall 4.4 m and gate towers 6.4 m at Tha Phae, 3.6 m at the other gates.
- The outline of Ku Hueang (missing in the open map, taken from the bend of the moat). The paving pattern of the square.
- Chedi Luang: 44 m today, places of the elephants on the south side, two of the three yang trees.
- Doi Suthep: 306 steps (Wikipedia now says 309), places of small shrines and of the white elephant, width of the stair.
- Lampang: the surveyed heights are level there, so `level` and the pads raise the hill (7.6 m, from coarse height data). The great hall is "probably of 1476", and the texts say so. Tha Phae: rebuilt 1985 and 1986 (sources differ by a year).

## Decisions and dead ends
- Walking streets: `js/th/walking-street/index.js` builds both (`sunday-street` Ratchadamnoen, `saturday-street` Wua Lai) along a line from the open map; `goods.js` has the crafts, cooks and tables come from Hua Hin's night market. They are places of their own that stand only while the traffic has closed their street (`street` in place.js, ids of `js/traffic/closed.js`): Sundays and Saturdays from 16 to 23. Each is made of sections of 7 m (`sections` in walking-street/index.js) with their own times for setting up (16:03 to 16:45) and packing away (22:12 to 22:54); a section changes only behind the player or more than 62 m off, and what does not stand is neither solid nor peopled. Whoever keeps looking until 22:54 sees a section packed up in steps of about a minute: `LIGHTS`, `GOODS`, `FRAME`. The guests walk off when the lights go out, the sellers with their goods (`leave()` in js/mod/people.js), for a minute, then they are gone. The three yards of the cooks are swept on all days and have two old trees each: they belong to `chiangmai-walls`. Dearest spots at 19 h: 139k triangles on Sundays, 99k on Saturdays (`tools/dev/worst.mjs`).
- `lay: true` in a place.js: no monks among its people. Near a temple the crowd is otherwise one fifth monks, even in massage chairs.
- Pai by night: no lamp without something it hangs on. `caneLantern` (js/th/lanna) stands round the warm pools and in the village, strings hang over the terrace. The land itself does not take the light of `P.lamp`, only what a place lays on it: that is why the yard of the village is paved with mud. Of two pads that overlap the later one wins: the lowest pool is last, or the platform beside it lifts the ground into the water.
- The lamps of the old bridge hang on the upright in the middle of each span; carriages burn two lamps before and two small red ones behind.
- Carriages of Lampang: `round.js` holds the line (middle of the streets from the map, driven on the left), the timetable (pure function of the clock, a lap of 305 s, two rests) and the team. Heights come from the street (`solid.street`), not from the land: beside the temple's hill they differ by metres. The traffic sees each carriage as a box (`sim.foreign`, pushed anew in every tick): it queues behind and pulls out when nobody comes. A carriage cannot wait, since it goes by the clock, so whoever hangs about in front of it is urged on (`v.pass`). The points of the streets are those of the simulation itself; drawn by hand they wandered half a metre and it brushed the oncoming cars. Over a whole lap of all three what is left are near passes at junctions. The view from outside is `cabin.outside`.
- Dark halls by day: the fourth number of `P.flood(colour, strength, height, halls)` lets the lamps in a hall burn by day, only where the sky does not reach. Phra Singh has 3. At night nothing changes. (`js/th/kit/shade.js` `uHall`, `js/th/kit/place.js` `flood`; 0 for whoever does not ask.) Do not call the uniform `uDay`: that is the true sun.
- `node tools/test/rides.mjs`: rides everything that has `P.rides`, both ways, in the whole page without a card. It fails if the page loses `P.rides`.
- A place whose `build()` hands over no function (`P.tick`, `P.moves` ...) is not run in the page at all: an `import()` in it (smoke, sellers) then never happens. One empty `P.tick(() => {})` is enough.
- Lift: a gate before each cabin opens only while that cabin stands there. The barrier is firm all the time, since one gets on with the key, not by walking.
- Triangles are ruled by `near` and `close` of each part. Before making a part finer, look at these two numbers; split what stands apart into parts of its own.
- A part that draws nothing at level 0 used to count as standing in the middle of the place and vanished near by; the smith now asks its finer levels where it is.
- Floodlight: `P.flood(colour, strength, height)`. Dark brick wants 2 to 3. `g.base(y)` puts the lights on a terrace.
- Pads of Doi Suthep lie in strips under stair and lift, with `cap: true` where they may only lower the ground; later pads win. The order matters.
- Long stairs have foundations (`foundation()` in doi-suthep, brick beams in lampang-luang), else their sides hang over the lower ground.
- What moves (pigeons, lift cars) is a function of the clock handed to `P.tick`, never of time since loading. No `Math.random()`.
- Goods of the kit's stalls: 'cloth', not 'clothes'. Kinds of points: shrine, view, food, door. Every point has its text in English and Thai.
- Temples: no climbing on images, no driving into halls, no mention or picture of the royal family; dates without names. The monument at Phra Singh and
  the giants' shrines are own shapes.

## Between the parts
- Walking streets: `js/th/index.js` (`open`), `js/mod/people.js` (`lay`), `js/th/kit/place.js` (`lay` in `folk()`, `hours` of `P.walk`), `js/th/hua-hin-night/index.js` (four functions exported).
- Changed in files of others: `js/th/kit/smith.js` (`extent`: where a part is that has no far model), `js/th/kit/place.js` (`P.file`, `P.festival`, the hour as fourth argument of what is given to `P.tick`),
  `js/th/kit/paper.js` (both do nothing there), `js/mod/people.js` (`file()`), `js/mods.js` (yipeng), `js/th/view.js` (yipeng, `show(name, from)`, `window.patience`).
- `js/th/kit/place.js`, `page()`: `P.rides` goes to the place itself; since the notes of the worker are played back it was lost and no lift could be ridden.
- `js/th/transit/ride.js`, `hoist.js`: `cabin.outside` { up, pitch, swing } for the view from outside.
- `js/th/transit/hoist.js`: `cabin.sit`: whoever gets on sits down at once and looks ahead (agreed through the lead).
- Needed: `node tools/places.mjs` after every merge of this part; the back wall of `cloister()` from the kit.

## Bua Tong, the sticky waterfall (`js/th/bua-tong`)

One walks up the falling water: three levels of pale lime, 8, 10 and 7 m high, with a pool under each. `rock.js` is the shape. The land, the feet
and the mesh all read it: `form` is the smooth gully, `surface` adds the lobes one steps on, `crust` is what lies between the land's height and the
drawn rock, `film` is how deep the water over it is (7 cm on the slopes, more in the pools). `water.js` is the look. The slopes stay under what
`walk` allows, and as there is water everywhere on them nobody slides.

**From the open map:** where the falls, the car park, its two huts, the loop road and the spring lie, and the heights of the land all round (the gully
really falls from 508 to 476 m there).

**Guessed, because no open source says it:** the exact shape, height and width of the levels and pools; the course of the brook from the spring and
below the falls (it follows the land downhill); the stairs on the west bank and the paths; ropes, mats, stalls, the roof and the sign; which trees
stand there. That there are three levels, ropes, stairs, picnic places and a spring that feeds the falls is told by several travel pages.

**Small lines in files of others:** `js/th/pads.js` hands on `crust` and `film` of a place's rock; `js/land/patch.js` lets feet stand on ground +
crust and gives the film as water; `tools/test/floors.mjs` measures feet against that same sum; `js/play/hud/thailand.js` lists the falls among the famous places.

`js/play/hero/index.js`: where `rock.js` of a place says `barefoot(x, z)` the shoes come off (and are carried along, not left at a door).

**Looked at (9, 10.30, 16.30, 20.30 and 21 h, dry weather, desktop):** the climb by holding one key from the lowest pool over all three levels to
the brook above, feet on the rock to the centimetre; each level from below, the stairs climbed from the middle to the top, bare feet in the water,
the picnic mats, the stalls from 20 m, the brook above and below, the spring. **Never looked at:** rain, a phone, the way down by foot, other players.
**Weak:** one climbs upright as on a road, without a hand on the rope (a pose for steep ground is the hero's); other visitors keep their shoes on
and stand in the pools with bags; the brook below ends in the wood after 50 m; the lime is soft when seen from less than two metres.

## Lampang: Kad Kong Ta (`js/th/kad-kong-ta`, `js/th/kad-kong-ta-street`)
The old market street on the Wang, 250 m of it, x along the street, the river towards -z.
- `plan.js` where the houses stand (`ROWS`: kinds in their order, each row stretched to fill its gap), `house.js` nine kinds, `fret.js` the fretwork
  (`lace`, `spandrel`, `fan`, `rail`, `barge`: cut hole by hole from near, a strip of the kit's `lattice` further off; use it elsewhere),
  `bridge.js` the White Bridge, `ways.js` the carriages.
- The carriages run on `js/th/lanna/round.js`, made out of `lampang-luang/round.js`: `carriages(P, { id, line, halts, stops, other })`. `other` is a second way with
  the same timetable, here the river road while the market stands. A carriage changes over only outside the part in which the two ways differ.
- The market is a place of its own, open while `kongta` in `js/traffic/closed.js` is closed: Saturday and Sunday, 17 to 22 h.
- **From the open map:** line of the street and its lanes, both bridges with width and height of the deck, the river road, the other bank.
- **Published:** the street was the market of the teak trade, Burmese, Chinese, northern and European manners side by side; the bridge was finished in 1917,
  has four bows and white cockerels at its heads.
- **Guessed:** every single house, its place and colours; the height of the bows, parapets, piers, lamps of the bridge; where the carriages halt; what is
  sold. The bridge bears other emblems as well, which are left out on purpose; it is called by its popular name only.
- The deck that carries people is the map's; `bridge.js` lays a roadway of its own a finger over it (the map's has a gap where the bank falls away) and
  dresses it with parapets, girders, bows and piers.
- **Looked at in the game:** the street at 9 h and 18.6 h, the market on a Saturday, the bridge on foot, getting on in the street and on the river road, the
  ride over the bridge and on the other bank. Pictures of the carriages need the clock held still: it is the real clock, and a slow picture misses them.
- **Weak:** in a narrow lane the outside view behind the carriage comes so close that one's own shirt fills the lower half; the houses of the other bank are
  the map's plain ones.

## Lamphun: Wat Phra That Hariphunchai (`js/th/hariphunchai`)
The chedi at 0, 0, the front with gate and lions towards the river (+z), north is +x.
- `index.js` court, hall, chedi, lanterns, life; `stepped.js` the Suwanna chedi (its 60 images are copies, `images()` says where); `scripture.js` the
  scripture hall; `gong.js` the tower and the gong, which one can strike (`play.use`, offered 2.4 m before it; it swings and sounds for the player alone).
- **From the open map:** outlines of the chedi's fence (29 x 29 m), the great hall, all lesser halls, the 5 x 5 m tower, the lanes round the court.
- **Published:** the chedi's 46 m (other sources differ), the stepped chedi's 21 m, the gong of 1860, the scripture hall left of the great hall, lions at the gate.
- **Guessed:** that the 16 x 16 m outline in the north-west is the Suwanna chedi and the 5 x 5 m one the gong tower; place and look of the gate; colour of the
  lions; heights of the halls; the shrines at the corners of the chedi; what the halls in the west are; how many lanterns hang and where.
- **Looked at in the game, 18.6 h:** arrival, gate, lantern field, the chedi from its corner, the gong (offered, struck, then at rest). In the viewer by day and
  at 19 h: hall with its image, gong tower, Suwanna chedi, the court from above.
- **Never heard or seen:** the sound of the gong, and its swing in motion (pictures stand still); the inside of the lesser halls; a phone.
- **Weak:** the open ground beside the forecourt is bare earth of the map; the great hall hides most of the chedi from the gate, as the plan has it;
  friends online do not hear one's stroke on the gong.
- Postcards: `chiangmai-6.jpg` Kad Kong Ta, `chiangmai-7.jpg` Hariphunchai.
- `chiangmai-8.jpg`: the Silver Temple.

## Wua Lai, the street of the silversmiths (`js/th/wua-lai`)

Stands every day at the same origin as the Saturday market (`saturday-street`), which therefore has no arrival of its own: `arrive` finds one place per spot.

- From the open map: street and lanes.
- Guessed: which houses are workshops and what they look like, the gate at the mouth of the lane.
- The workshops are `house()` of `chiang-khan` with a room of our own: `below` may be a function `(g, { w, d, h, r })`.
- Smiths: act `hammer`. Their hammering is silent: a sound for it is still missing.

## The Silver Temple, Wat Si Suphan (`js/th/silver-temple`)

- From the open map: place, size and direction of the ordination hall (19.7 x 10 m, zero of the place) and of the older hall beside it (16.5 x 8.1 m).
- From what is written about it: clad in silver, aluminium and tin by the smiths of the quarter, coloured light after dark, only men go inside.
- Guessed: that the front is the north-eastern end, all heights and patterns, the nagas and lions at the stair, seven boundary stones, the forecourt (two small houses of the map were taken away for it), the look of the older hall, the colours of the light and that each lasts a quarter of a minute.
- The court near the hall is laid in squares of 0.8 m (4 m far off) whose `glow` fades with the distance to the hall, so the coloured light lies on it; `P.flood(..., { under })` says how much of the light gets in under a roof (0.08 everywhere else, 0.4 here for the porch).
- The older hall has no `glow`: before, the coloured light turned its gilding green.
- The light is `uFlood`, written in `P.tick`: the page plays `P.flood()` back only once, a second call does nothing.

## Bricks

- `js/th/kit/shade.js`: a brick's tone comes from its place in the wall, no longer from the tile, which holds four to a course; repeated, those drew waves over long walls. Every place with `brick` gets this.
- Tha Phae and the town walls: less red, `mends()` in `lanna/walls.js` lays fields of paler and darker brick over a stretch.

## Phones

`node tools/dev/worst.mjs --phone PLACE` walks a place with a phone's distances and says how many MB its models take on the card at the dearest spot (images, trees and people not counted).
Before and after `far()` (`lanna/index.js`), which draws the long distances of halls and walls in on phones: Hariphunchai 30.9 and 25.1 MB, Phra Singh 29.2 and 25.4, Chedi Luang 30.0 and 31.2 (at another spot; the median there fell from 259k to 178k triangles), Doi Suthep 24.6 and 23.8, Lampang Luang 24.1 and 23.7.
Not measured: the memory of the whole page at these places, and a real phone.
`tools/dev/memory/phone-places.cjs` puts the visitor at the gate the way a real arrival does, waits for the veil to lift and says how far from the gate they stand.
Looked at on such a phone at 10 h, at the gate: every place here but the three evening markets. Repaired by it: at Chiang Mai Gate one arrived inside a shop (and was moved aside), at the springs of Pai a tree stood in the camera's way, the lanterns on the Ping hung 42 cm under their cords.
On weekdays `sunday-street` does not stand; visitors arrive on its spot in the lane all the same (`zero()` in `js/th/index.js` answers with the `level` of a market that is away). For a minute there on a Monday at 10 h no vehicle touched the player; one scooter waited close behind.
Phones hold three places at a time (`MOST`), those deepest within their reach: the Sunday market came fourth at its own east end and never stood there, hence its reach of 1500. `node tools/test/crowded.mjs` looks for that at every place of the country.
Evening markets on such a phone at 19 h: `HOUR=19 DAY=0 WITH=sunday-street WALK=25 node tools/dev/memory/phone-places.cjs URL OUT sunday-street`.
What the Sunday market costs a phone, 28 December, highest moment of the page's process after arriving, about 16:30, unpacked page, four runs each: Sunday 1411, 1417, 1429, 1539 (mean 1449); an ordinary Monday at the same spot 1356, 1361, 1451, 1521 (mean 1422). Two runs each with the place left empty 1385, 1444, and with the market but without its people 1398, 1460. The market is lost in the spread; the peak mostly comes 5 to 15 s after landing and belongs to the page and its helpers. At the end, a minute after landing, Sunday held about 100 MB more on average (985 to 1322, wide spread); after a collection both hold the same. At 19 h: 1334 and 1406. The 1712 measured before came from a checkout without `th/half` (`tools/half.py`) and an older state of the code; which of the two made how much was not taken apart.
The visitor stands at the side of the lane and looks along it, the stalls ahead on the right: turned 13 degrees further towards them, walking straight on ended at the first table after 10 m; now 64 m in 25 s.
In the markets the grills are solid now, tables were already; walked against in the game in the four streets that have grills (the Saturday street has none).

## Arrivals, the mountain road, the night on both banks

- 18 arrivals seen on the real page at phone size, half past four. The three weakest were mended: `pai-springs` (now over the steaming pool; flat stones at the
  rim of pools 4 and 5 and a bench to sit on), `pai-view` (in front of the swing, which one can sit on: `swing.js`, a seat that moves; it has `out`, where one
  gets off, which `js/play/walk.js` reads), `chiangmai-walls` (on the pavement at the Chiang Mai Gate, with the stools of the market to sit on).
  The swing ride was seen in the still mode only, not played on the live page. Little to do within twenty steps: `doi-suthep`, `chedi-luang`, `phra-singh`,
  `hariphunchai`, `khantoke`, `pai-launch`.
- Up Doi Suthep: no songthaew can be asked to go there, they drive wherever the road goes. At the wheel of one it works, driven by a pilot in rounds from about
  1 km up Huay Kaew Road to the last houses below the temple (route index 874 of 908); the pilot lost the route there, so the last bends were not driven.
  No jumps, no holes; 36 km/h is a good pace. In several hairpins one runs up behind cars that stand in a queue. With nobody at the wheel nearby the same
  three bends showed no jam in 150 s each, so it is likely the player's own car that starts it; not proven.
- The lower flight at the road was 2.5 m too low: its naga heads stood in the lane, sunk to the neck. It now has 44 steps from a verge at -43.95. The number of
  steps and that height come from the land of the page, not from a survey.
- Ping, evening of Yi Peng: the east bank had lamps and one person. It now has guests along the brink and two rings with a lantern.
