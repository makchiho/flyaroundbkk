# transit: trains, boats, airliners, riding in them, and flying oneself

State: joined to the page, runs, looked at in many places (list below). What nobody has seen or heard yet is listed too; believe pictures, not this text.

## What stands and where (all in `js/th/transit/`, 8,700 lines; every file says at its head what it does)
- `index.js` the middle: `init()`, `update(dt, eye)`, `life` (what js/mods.js calls), `railTop(line, s)`, `passing()` (who is near), `parts`, `actors`.
- `lines.js` lines, stations, `HANDS` (exceptions made by hand per line, see below); `timetable.js` trains by the clock; `consist.js` what a train is made of.
- `course.js` smooth curves; `way.js` ballast, sleepers, rails, banks, bridges, viaducts; `places.js` stations and platforms; `cars.js` engines and carriages.
- `water.js` / `afloat.js` / `boats.js` 28 boat routes: sums / drawing and piers / models. `air.js` / `aloft.js` / `field.js` / `planes.js` the same for 32 airports.
- `ride.js` mode `aboard`: get on, walk through, sit, look out, get off, sleep on to a station, "Do not wait". `play.transit` = `board, around, menu` for the hud.
- `flight.js` how things fly (pure sums), `wings.js` mode `wing`: aeroplane, helicopter, paramotor, balloon, parachute. `axes.js` small matrix helpers.
- `shape.js` modelling kit, `skin.js` + `kinds.js` the one shader, `many.js` moving things, `still.js` standing things in one buffer, `text.js` lettering, `worker.js`.
- `clear.js` keeps the map's houses, trees and roads off the tracks (js/worker.js asks it); `bed.js` cuts the ground under them; `grade.js` how high the rails lie,
  with dips at the streets of old Bangkok; `crosses.js` lets country roads come up to the rails (js/roadbed.js, option `pins`).
- Level crossings: `barrier.js` when they shut (pure), `gates.js` shapes, `crossing.js` on the page: booms one cannot walk through, bell, cars wait (an entry in the
  `zebra` list of js/traffic/net.js with `shut()`). Places in `data/cross.json`, from `pipeline/country/transit_cross.py`.
- Signals: `lights.js` where and what they show (pure), `signal.js` draws them, and the buffer stops at the ends of the lines (list `ENDS`).
- People: `riders.js` in the seats, and the seller with `snacks.js`; `waiting.js` who waits and who gets off, at stations and piers (pure), `platform.js` puts them there (`folk.put`).
- `street.js` songthaews, tuk-tuks and old open buses of the traffic: wave one down, ride along, ask to stop. `bus.js` is that bus with an inside; while one rides, it
  takes the place of the painted one (`v.own` in js/traffic.js). `together.js` other players in the same carriage (js/play/online).
- `lamps.js` hands the nearest dozen lamps of stations and piers to `skin.js`, which lights walls, roofs, trains and floor with them (`shine()` in shape.js says where
  one hangs). `balloons.js` (pure) and `dawn.js`: hot-air balloons at dawn over Chiang Mai, Chiang Rai, Pai and Pak Chong.
- `journey.js` (pure), `cabin.js`, `clouds.js`: the window seat in an airliner, under three minutes between two airports with heights: take-off, sea of clouds,
  landing. `ride.js` (`flight`, `airport`) runs it; `aloft.js` hides the airliners of the clock near it.
- `coach.js`, `cities.js`, and `tour`, `cross`, `arrive` in `street.js`: the coach between 12 towns. Half a minute of road, eyes shut, half a minute of road, and one stands at
  the kerb at the stop in the town. It keeps 21 m/s and hurries those in front of it (`hurry`). If its road ends or is unloaded, the journey goes on all the same.
- `points.js`: points wherever a line leaves another: long sleepers, frog, check rails, lever. Lines that begin on the rails of another are listed in `SAME` (lines.js).
- `noise.js` engine, joints and horn. The mode of whoever rides is called **`aboard`**: `ride` belongs to js/play/online/ride.js.
- `data/` made by `pipeline/country/transit_*`: fetch, rail, water, air (Python), then piers, air, clear (`.mjs`). Each head says how and in which order.

## How to look at it
- **The whole game, page kept open**: `tools/dev/transit/live.sh 8811 --full` (two minutes), then `node tools/dev/transit/live.cjs do out.png "js" "js" ..`: one picture
  for each piece. The first takes four minutes, the rest half a minute. `return x` prints x. Helpers at the head of `live-page.js`: `T.beside`, `T.people`, `T.meet`,
  `T.cross`, `T.board`, `T.inside`, `T.pier`, `T.field`, `T.street`, `T.lunch` (third class with the seller at the seat), `T.lean` (out of a door), `T.dawn` (among balloons), `T.cost` (our share), `T.ms`. Every piece must set the camera again. New code: start `live.sh` again.
- `tools/dev/transit/look.sh 1|2|3`: pictures on `js/th/transit/test.html` (checkout must be called `transit`). Helpers of that page, see `test.js`:
  `show(cars)`, `line(id, station, {left, up, turn, on, t, h})`, `port(id, stop, ..)`, `field(id, ..)`, `look(..)`; `meet`, `berth`, `landing` give the
  second of the clock at which something is there. A negative `turn` looks towards the track. The page sets `transit.play = false`.
- `node tools/dev/transit/draw.mjs out.png 400 300 "{make:CARS.third.make(0,text),eye:[14,4,9],at:[0,2,0]}"`: a model in seconds, no browser. Magenta = a face
  wound the wrong way (or seen from inside). `docs/thailand/shots/transit-craft.jpg` was made so.
- Tests, all well, a second each: `tools/test/transit.mjs`, `transit-flight`, `transit-boats`, `transit-air`, `transit-waiting` (people), `transit-signals` (no train
  passes a red light or an open crossing), `transit-balloons`, `transit-trees` (needs the samples of the land), `transit-tunnels` (and the bus), `transit-journey` (flight), `transit-coach`, `transit-points`, `transit-same`.
- `node tools/dev/transit/page.mjs`: compiles the shaders (needs glslangValidator) and runs 13 places with a stand-in engine. Takes up to two minutes.
- `ride.mjs`, `wings.mjs` in the same folder play riding and flying and print each step; they assert nothing, read them. `kwai.mjs`, `clear.mjs`, `field.mjs`, `size.mjs`, `check.mjs`: small ones.
- In Node there are no land tiles near these places: `land.at` is 0. Every height against the real ground is therefore untested.

## What has really been seen (in the whole game, still pictures from a software renderer)
- Good to very good: Tham Krasae from the open door (shots/transit-1); third class at sunset with the seller and flooded fields (transit-3); a lit train in the rain
  at Nakhon Pathom (transit-2); balloons over Chiang Mai at dawn (transit-4); inside the old Bangkok bus with passengers; signals at dusk; the express pier Si Phraya
  with people and a boat; the ferry at Phi Phi; Nakhon Lampang at night in rain; the end of the line at Chiang Mai; the Kwai bridge; a songthaew ride in Bangkok.
- Also: the flight (transit-7, transit-8), the coach from Bangkok to Chiang Mai from getting on to the kerb (transit-9), points at Taling Chan and Hat Yai, the tunnels:
  both mouths of Khun Tan and its inside, one mouth each of the other three of `north`, of `buayai` and of `south` 777695. `lid` in way.js closes the hill over the first 34 m behind
  a mouth; grass lies on it, but nothing grows there.
- Not looked at: the other mouths, `south` 212440 and 14360, `mahachai`, points at Hua Lamphong, Bang Sue and Thung Song, coaches between any other two towns, getting on an airliner at
  its stand and leaving it on the apron, the four airports whose heights came last.
- Never: anything moving at full speed, a phone, a real graphics card. Never heard: any sound (horn, joints, crossing bell, chime 26 s before a train, hand bell before
  it leaves); that they start at the right second is checked in sums.
- Pictures are taken with the clock held. Two faults came from that: rain under roofs (the map of roofs needs one frame), and dots on people. The dots are the dither of a body
  that fades in over the crowd's figure (js/th/folk/close.js), frozen after a step of .1 ms; `T.inside` now waits until everybody is dressed. By day nobody saw them, at night the fine
  body was much darker than the crowd's figure, for nothing lit it: `p.lit` (riders.js) puts both under the lamps of the carriage.
- Dark specks by day, far from the middle of the scene, were another matter: slopes taken from positions with steps of millimetres. Cured in skin.js (`vR`), and for the crowd by its owner in js/traffic/gait.js,
  (`vE`); in gait-win.js, the slim version for Windows and phones, it is called `vR`; that one has been compiled, not seen.
- A man without a head in a picture is the player: `T.lunch` returned "nobody" and left the clock standing between sitting down and the next camera. Not so in play.
- `node tools/dev/transit/heads.mjs 160` sews passengers in Node and says whose body has no head (none of 308).
- In a full carriage only four people have the fine body. js/th/folk/index.js lets them keep it until somebody is .5 m nearer, or they would change with every sway.
- Straps of bags sink into clothes here and there (yellow or green patches on shoulders): js/th/folk, not cured.
- `p.along` (js/th/folk/close.js) has nothing to do with the dots: it tells the antialiasing that a passenger moves with the player's own train.

## The bridge over the Kwai (for sukhothai)
- `HANDS.namtok = { rails: [119222, 119545], high: 32.25, slow: [[119200, 119560, 3]] }`. Between those metres of line `namtok` only rails are drawn: no sleepers,
  planks, girders, trusses, piers or bank. Top of rails 32.25 m above the sea, level; within 100 m on either side it blends to the usual height. Trains do 3 m/s and
  one is on the steel for about 100 s. The station Saphan Khwae Yai (119040) is ours.
- `js/th/kwai-bridge` has `level: 32`, rails at its y = .25: the heights agree. Steel z 123.7 .. -123.7 is s 119222 .. 119470, the viaduct ends at s 119545, z -198.5.
- The course is laid dead straight at x = -0.3 there (`straight` in `HANDS`): trains run in the middle of the trusses.

## Other agreements
- Mae Klong market (`gulf`): the train stops at s 33897; from 33560 on they lay ground and we draw rails flush with it (`low: .1`); their platform and buffer stop.
- Hua Hin (`gulf`): trains stop at s 221250, on the ground, not on the new viaduct (`moved`, `level`). We lay track, ballast and platforms: 8.5 m to the left, 5 m to the
  right, 125 m each way, 1.08 m above the foot of the rails. They build the house, the siding and the pad from 12.2 to 28 m left.
- `docs/thailand/transit-asks.md` is the older wish list. Of it `bed()`, `transit.near`, `transit.place`, `transit.on` and `transit.stations` with E, N were never made;
  getting on goes through `play.use('transit', ..)` instead.

## Lines changed in files of others
js/mods.js (import and `mods.transit`), js/city.js (`runway` and the `express` and `ferry` boats of Bangkok taken out, since ours run to a timetable; js/mod/air.js
then draws no airliner of its own), js/play/index.js (one line in `offers()`: a mode may offer something when nothing else is near), js/traffic.js (`own`), js/th/folk/close.js (`p.along`: the antialiasing takes passengers along with the player's train), js/th/folk/index.js (who keeps the finer body), js/worker.js (nothing of the map on
our tracks, no path across a platform even if its corners lie outside (`gaps`), its own flat rails dropped where ours lie, `pins`), js/roadbed.js (option `pins`: heights that are given), js/traffic/net.js (`on` exported, `busyZebra` asks
`shut`), js/traffic.js (`roll(dt)`: whoever rides along lets the traffic move on before the camera is set; `tarmac` exported), js/play/solid.js (one line),
js/th/roadside/worker.js (nothing on tracks), js/land/woods.js (no trees on tracks), js/shade/rain.js (`roofsDirty`), js/mod/signs.js (one `!!`), js/traffic/gait-win.js (`vE`), js/traffic/sim.js (`add` takes `fit`, `place()` puts one vehicle on a lane), js/sound/passers.js (`VOICE.cabin`, one's own flight), js/mod/sound.js (muffled in a flight), js/cut.js (only cells whose pieces changed are sorted again; `dig`), js/trees.js, js/shade/tree.js, js/shade/land.js, js/shade/road.js, js/engine.js (`RAILS`), js/th/folk/index.js (`carried`: functions called with the people aboard vehicles).

## Known faults, worst first
1. Never seen: see above. Never heard: any of the sounds (all their names exist in the sound bank).
2. Not built: helicopters that fly by themselves.
3. A songthaew belongs to the player's own street: others do not see him in it, and it ends where the loaded streets end.
4. Rail heights come from a running mean of the land: look at slopes, above all where the finest land tiles are missing.
5. Three piers are guessed, the land there is not surveyed: Pak Bara, the Similan islands, Ranong (`piers guessed` in the test of the boats). At Nathon the land itself is wrong: the town
   lies 25 to 40 m up behind a cliff at the shore, streets and lamp posts stand in the sea.
6. Airports: all have heights now. Sakon Nakhon, Trang, Narathiwat and Mae Sot were last and have not been looked at since.
7. Single frames while loading: `node tools/test/transit-ms.mjs [from to]` gives our share of each frame, with names. In Node, coming to Chiang Mai: half .2 ms, 99 of 100 under 2.5 to 2.9 ms, the slowest 9 to 13 ms from run to run, 1 to 5 of 1200 over 6 ms. What is left: `clubs`/`seek` (wings.js, looks for the airfield near by, up to 9 ms), the first trains placed (5 to 7 ms), collecting rubbish. Aim: 6 ms.
8. `online` treats `wing` as on foot. Several players in one carriage (`together.js`): the sums are checked, never tried with two players.
9. (cured) The diver is left out in the view from inside; `Shape.box` puts its corners in order itself, so no box can be inside out.
10. Phones get the same models; only distances shrink, and at most five fellow passengers are drawn. Measured with `live.sh 8811 --full --phone --w 844 --h 390` (touch, no real phone): in the street at Nana 2.1 M triangles
   and 329 calls, aboard a city train 2.5 M and 445 in one frame, in a bus 2.1 M and 319. The limit is 2 M and 350, so trains are over it. The ride from Nana to Siam works there.

## Cost
Most triangles counted near one place: 105,000 moving in 18 draws at Kaeng Khoi, with 30,000 standing. Aim: 300,000 and 30 draws. On a graphics card: never measured. In the whole game, riding a full bus at Si Phraya (`T.cost()`, passengers not counted): ours 24 calls and 56,000 triangles; the rest of Bangkok there 843 calls and 6.5 million. That was a still, which draws the mirror and all shadow maps whole: about twice what it costs in play (tools/test/tris.mjs --drive).

## Decisions and dead ends
- All positions follow from `clock.time()` and `dice`; "Do not wait" and sleeping move the player to another train and never the clock.
- Single track: trains only meet in stations; `timetable.js` finds the meeting places. Do not give trains their own speeds afterwards, it breaks that.
- Things are placed from an anchor near the eye, not from the origin: 32-bit numbers shake 40 km out.
- Rolling to the right is a negative camera roll: use `lean()` of axes.js. W and S ask for a path up or down; steering the pitch itself stalled the plane at once.
- A riding player lives in the metres of the carriage; `E.ride` carries the picture. Alpha .98 = moves by itself, .96 = travels with the camera (flag 4).
- More than five views in one picture job never came through.

## The next steps, best first
1. Look at it moving on a real graphics card, with sound: one stop on foot at a platform, on board, off again. Then on a phone.
2. `T.ms()` in a full third class on a real graphics card; it has never been measured.
3. Something growing on the closed hill over the mouths of tunnels; inside, the track is lit as if by day, weeds grow in the ballast and petals fall.
4. Two players in one carriage (`together.js`).
5. City trains: look at the lines nobody has seen since their viaducts changed (see the last section), and listen to them.
6. (done) Cooled city buses, see the last section.
7. Run piers, air and clear of the pipeline again when the last land is there (piers also works out the river's ferries again: keep their old values unless the river changed); smooth the sea routes.

Three postcards: the train on the wooden viaduct of Tham Krasae above the river at golden hour, seen from the open door; Hua Hin or Bangkok's old platform at night in rain,
sleeper waiting, lamps in the wet; arm's length in third class, green seat, fan, the fields going by behind the open window. Balloons at dawn over Chiang Mai as a fourth.

## Lines on the same rails (new)

`shares` in rail.json tells only of the first kilometres. Beyond that, 190 km more lay twice on the same place: rails, platforms, crossings, signals. `SAME` in lines.js names those stretches. Ask `line.same(s)` whose rails these are, `line.kin(s)` which lines have trains there; booms and signals heed them all. The line to Nam Tok now runs every 30 minutes (was 20), twice the beat of the south, or its trains would drift through others; `never` keeps passing loops off the Kwai bridge and the viaducts of Tham Krasae. `tools/test/transit-same.mjs` checks all of it.

## Streets and tracks
`js/worker.js` (`onRails`) cuts a street of the map where it lies on the tracks for more than about 40 m; before, 25 on 14 tiles did, most by the Maeklong line. `node tools/test/transit-streets.mjs
[a_b ...]` checks it, and that crossings keep their street: 8 of 101 have none, paths of 1.4 m or lanes by Chumphon. (Two of a main road at Lampang were taken out: the map has no such road there, `NOT` in transit_cross.py.)

Riding the bus street at Si Phraya in play: 2.0 M triangles and 317 calls a frame, 3.05 M and 467 with the river's mirror (`tris.mjs --drive 25`). The worst frames come to about 4.2 M.

## What a frame costs aboard, and the ground under the tracks (27 December)
- `T.bill()` in tools/dev/transit/live-page.js counts what a frame of play costs in the running game, by pass and by thing, in seconds and without drawing. Six rides measured: average 2.0 to 3.2 M triangles,
  worst 3.8 M and 694 calls (limits 4 M and 700). Bangkok's city lines, piers and phones were not measured.
- It was not the passengers (70 thousand) but the land's stones: 64 balls a square, thrown away only on the card. js/land/stones.js now sends only places where a stone can lie (839 to 27 thousand).
- A pond mirrors only what rises a degree above its bank (`lost` and `pose` in js/engine.js, as the river did).
- Where there is no house or road for 5 km the game has no cell, and js/cut.js did nothing there: tracks without bank or cutting, weeds on the platform. It now makes `bare` cells wherever `lay()` puts something.
- The bank ends under the soil (`SHOULDER` in bed.js, `foot` in way.js). Ballast and bank take the photographed grounds of the land (`ground()` in skin.js).

## Tunnels, cuttings, city trains (27 December, later)
- Trees stood on the uncut land: over cuttings they hung in the air. Now `cutAt` lowers them in js/shade/tree.js (`uDig`) and `dig.at` (js/cut.js) those that are models; who stood where the
  way itself runs is left out. Trees that a place plants (`plant()`) stay as they are.
- What has been dug shows earth, never limestone (`dug` in js/shade/land.js).
- **A second track in the sky** came from the far view of the country (js/distance.js): it stays wherever the map has no tile, and that is where the tunnels are. Its rails now begin 1,400 m from the eye
  (`RAILS` in js/engine.js, `uPh.w` -1 in js/shade/road.js). On phones our own tracks reach 750 m only: between 750 and 1,400 m there is none.
- `laid(E, N)` in clear.js: does a track of ours run there, be it in a tunnel? The worker asks this for the map's rails; `free` says yes above a tunnel, where houses may stand.
- The 21 piers of `drive-blocked.json`: one is left, at -1135.7, 396.2 of the scene (`node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/blocked.mjs`).
- **City trains, measured** (js/rail; the eye at a window, `T.bill`, half past five in the afternoon): Siam 3.4 million triangles and 530 calls in the worst frame, Ratchadamri 5.2 and 899, by Sala Daeng 4.4 and 874,
  by Chong Nonsi 4.7 to 5.8 and 947 to 1,020. Over the budget of 4 million and 700 calls. The mirror takes 1.3 to 1.7 million and about 300 to 350 calls of it, at Sala Daeng for the lake in Lumphini Park
  (`lost`, `pose(mirror)`, `waterNear` in js/engine.js); then `cell box`, 0.9 to 1 million. The hand-made track ends at Chong Nonsi, so a ride from Siam to Saphan Taksin does not exist,
  and nobody can get into these trains: the eye was put there. Milliseconds on a real card: not measured. `frames/trace.cjs` is not in the tree.

## City trains on all seven lines (27 December, last)
The hand-made trains of js/rail are gone. All city trains are those of the timetable, on the clock everybody shares. Seen in play with the keys only: on at Nana, stops at Phloen Chit and Chit Lom, out through the open door at Siam.
- `RUNS` in index.js: which lines run. `rails(l)` loads `data/decks.json` (where each track lies and how high, every 10 m) and lends the trains to js/rail/train.js (`lend`), which asks for the clock,
  the cars and `rows()`: what js/sound/metro.js hears. Pass `() => transit.time()`, never the function itself.
- `metro.js` the cars, `iron.js` rails, third rail and monorail beams, `halls.js` the stations, `passengers.js` who waits, walks and gets in (pure), `platform.js` puts them there. From the street nobody
  is on the platform: they come when the eye is above the concourse. After a leap of the clock on to a standing train the platform is empty, as those people never came; begin 20 s earlier.
- `data/viaducts.json`: one viaduct without a hole for every line, in the place of the map's pieces (`fold` and `viaducts` in city.js, used by js/worker.js). The map had some 40 holes. No slope over 4 %.
- **The columns under a station are the viaduct's piers.** Take them away and it hangs in the air (tried, by mistake). `transit-columns.mjs` watches it.
- Order of the pipeline: `transit_rail.py`, `transit_halls.mjs`, `transit_decks.mjs` (writes decks, stops and viaducts).
- Tests: `transit-city` (beat, slopes, bends, both tracks beside every platform, a gap in the barrier at every door), `transit-halls`, `transit-passengers`, `transit-columns`.
- A bare frame in the air in a picture may be a house seen from within: walls are not drawn from behind. The "portal beside Ari" was that.
- Seen since the viaducts changed: Nana, Ari, Phaya Thai, Siam, Samrong, Sirindhorn, Tao Poon, Bang Kapi. Also Hua Mak, Lak Si, Sai Ma, Krung Thon Buri and, at night, Phrom Phong. Never heard: any of it.
- Cost at the eye's height: Nana's platform 3.2 to 3.9 M triangles and 450 to 550 calls; aboard 4.1 M at Nana and 4.4 M at Siam, over the budget. From 40 m above Sirindhorn 858 calls, nearly all of them the
  houses of the city (`cell poly`, `cell box`, `far box`); ours are about 20 in each pass.
- The pink line ends at Bang Chan and the yellow one at Thipphawan, where the map's data ends; the real ones go on to Min Buri and Samrong.
- Goods trains are cut to a length that leaves the next main road free while they wait (`goods` in consist.js): the crossing beside Phaya Thai is shut for 73 s at most, it was 288.
- Lines changed in files of others: js/worker.js (`viaducts`, lines of width 0 are skipped), js/piers.js (rails may have legs 6 m further out), js/rail/train.js, js/rail/station.js (`WAIT`), js/hero/rail.js,
  js/play/hero/shade-whole.js (`vGone`: the head is discarded in first person, not moved away).
- **Piers at the coast** keep 48 m from each other, 70 m from a car ferry's slip, ashore and at the outer end (`APART`, `SLIP` in transit_piers.mjs). Before, routes with the same landing lay in each other for up to
  an hour and a half a day, and the test did not see it: it only looked at the river of Bangkok. Now it looks at the sea over a whole day as well. What is left are courses that cross at sea, under a minute a day.
- **Cooled city buses** (`cool.js`): `cool` (blue, orange, white) and `volt` (electric, low), models and seats from one builder, in the place of variants 2 and 3 of the traffic's bus; the paint comes from
  the livery (`bus...` in kinds.js). Their doors slide open once the bus stands because somebody asked, and shut when one has got on (`gape` in street.js). In the test page: `T.street('bus', { vr: 2 })`, 3 for the electric one.
  They all show line 47, as the old bus does. Nobody stands in the aisle yet. Asked to stop, got out and seen it drive off with the keys only.
- Wheels of road vehicles have tyres now (`seed: 1` with `K.wheel` in skin.js); before, the old bus and the coach ran on railway wheels.
- Whoever gets off in the street is set down over the kerb if it is within 6.5 m and as high as the road (`ashore` in street.js); on the carriageway passing motorbikes pushed one along.
- **Nobody gets from a platform onto the rails** (`transit-edges.mjs`: somebody walks, climbs and falls everywhere they can at all 138 stations). The barrier looks 1.4 m high and stops one up to 2.6 m, or it would be climbed. At curved stations floor, barrier and walls are solid in pieces of 10 m that follow the curve (`solid()` in halls.js).
- **A train never goes through a player**: `aside.js`. Five seconds before it comes one walks off the track, in the last two one is set beside it, whatever key is held. Tried on the ground at Ban Chimphli, standing still and running back. On viaducts nobody can stand on the track: whoever falls there falls through to the storey below or the street. Maeklong has its own. Who sits in a car on the rails is not looked after.
- `first` in `HANDS`: at Hua Lamphong the longest train stops three metres from the buffers; a railcar, which is shorter, about 34 m, because all trains of a line share one place for their middle.
- Aboard, the eyes sit 16 cm before the neck (`FORE` in ride.js): one's own shoulders filled the lower edge of the picture.
- `tail` in boats.js is a long-tail. `cheowlan`: from the dam to the raft houses, the way found by a search over the lake that keeps off the shores. `similan` goes on from Ko Miang to Donald Duck Bay; that end was drawn by hand on the coarse land, for the survey has no tile there: run transit_piers.mjs when it comes, and look.
- A pier inland is built only once its land has come (`known` in afloat.js): before, that of the lake lay 85 m under water. Boats of other lakes and rivers go the same way.
- js/sound/metro.js gets what it needs from `rows()` in index.js (`mine`, `due`, `since`).
- Postcards 23 to 26: the platform of Nana at 17:15, the city from the train, the viaduct from the air, the long-tail on Cheow Lan.
- **Lifts** (`elevator.js`): 252 glass lifts between pavement and concourse, where they are is a function of the clock. The shafts are in halls.js, with a way in on both sides along the street and a gap in the wall of the concourse (`doors`). One asks for it, waits, is taken in when it stands there, and walks out at the other end by oneself. Test: `transit-lifts.mjs`.
- **Platforms make room for roads**: `cuts(q)` and `ground(q)` in waiting.js say which parts stay level, `pieces`/`room` in places.js do the sums; the house, benches, boards, whoever waits and the doors in use move on to those parts. Footpaths (under 2.5 m) lead over the platform. 45 stations; `transit-platforms.mjs`. Not moved: roofsOf (rain on roofs) still thinks of the middle.
- **City buses** are offered only where they would drive on at once (`leaves` in street.js: no queue, no red light within 45 m); measured, they set off after 0.1 to 1.6 s. A coach of the long roads is not to be waved to in the middle of Bangkok. One is set down over the kerb up to 15 m away.
- `haze.js`: aboard a train or a bus in Bangkok the far city is drawn a step coarser (Q.near, mid, trees), eased over 4 s; never below 2000 on a computer, for that number means a phone. Whoever chooses another quality meanwhile wins. Measured at the stop: Nana 4.0 -> 3.0 M and 508 calls, Siam 4.4 -> 3.8 M and 632.
- The name of a stop goes 3 s after one has got off, or as soon as one walks on (`unname` in ride.js): the page gives words more time where pictures come slowly.
- The five stations made by hand (Siam, Chit Lom, Phloen Chit, National Stadium, Ratchadamri; js/rail/station.js) have passengers of their own in that file. Those of passengers.js never go there.
- Not looked at again: the two dark slabs near scene 774, 2616 were gone in four views, from above and from the street. Siam aboard is still over its goal (3.5 M on a computer, 1.8 M on a phone), what is left there belongs to the hand-made centre and the trees. On the phone page: Nana 1.73 M and 335 calls, Siam 2.27 M and 393.
- **The five stations made by hand** (js/rail/station.js): `tools/test/rail-folk.mjs` walks every way of their people through the drawn shapes, with and without `--street`. It found them walking through ticket office, machines, columns and railings; all ways go round them now. The upper stair at Siam ended over the opening of the stair below and stands 5 m further on; the stair at National Stadium that came up behind the gates stands 3 m further out. Steps count as ground at any height (`step` in js/play/soup.js): above 13 m one sank half a metre into them.
- **Viaduct decks of the city trains are solid**: js/worker.js hands them on as `cell.decks`, js/play/cells.js makes them like any bridge.
- `haze.js` now takes `mid` to 0.3 and `trees` to 0.5. In the same seat at Siam 0.45/0.55 took 4.22 M / 694 calls to 4.00 M / 671, 0.3/0.5 another 0.1 M; the view from Ari looked the same. Lower than that gains nothing. What is left are the squares of js/engine.js: a box and a poly call each.
- **Away from Bangkok** `transit-away.mjs` begins the page at Chiang Mai, Hat Yai and Cheow Lan. The parts of index.js that come late are called through `safely`: one that throws no longer takes the trains of that picture with it, and is left out after twenty times.
- **Bridges over nothing**: the map has bridges over streams that its water leaves out, and the bridge lay flat on a field. `streams` and `hollow` in index.js dig 4.4 m under those (dry, ground less than 3.4 m below the rails, no crossing road known within 15 m), the water is drawn by way.js. Looked at: Nong Khai line km 297. Not looked for: a road beside the track that would dip into the hollow.
- **Railways of the map that are not ours** (sidings, second tracks) are drawn by `siding` in js/shade/road.js: flat rails, sleepers, gravel, weeds.
- **The flight along the lines**: done for the whole country on 28 December, one picture every 2 km on city and short lines, every 8 km on the long ones, 288 of them on the 2500 km where there had only been lawn before. All were looked at. Found: a bridge over the rails too low, piers and boulders on the tracks (next section). `high bank` at ubon 193, north 513 and 537 is right, the line runs along a slope there. Between the pictures nobody has looked.
- **The flight as a script**: `node tools/dev/transit/flight.mjs OUT` opens its own page, flies 95 minutes at most, goes on where it stopped, and writes pictures, sheets of 24 and `wrong.txt` (something solid where a train passes, ground over or under the rails, water over them, a station without platform, banks of a wrong height; country railways only, 120 m to either side of a picture). `--list` says what it would do. Tried with a wall, a floor and a missing platform put on the line at Lamphun: all three are found.
- **Boats**: `hull` closes the bow too (that of `cross` was open by a metre); the wake is froth of fine bubbles in skin.js, no longer a sheet with dark holes.
- **No hollow where a road runs** (js/th/transit/roads.js, asked of the worker once a bridge): of 223 bridges with a map tile here 105 have a road within reach, there the ground stays level as before. `tools/test/transit-hollows.mjs` checks it against a plain search and covers the whole country where all tiles are. `land.at` is the land before anything is dug; what one stands on is `solid.ground`.
- **Taksin Bridge at night**: js/lm/bridges/shade.js lets the lamps of a road light nothing that lies below it, for all bridges of the river; before, the light map lit piers and soffits as if the deck let it through. Its floodlights (river.js) are down to a trace, those of the other bridges are as they were.


## Out of Bangkok as a passenger (27 December, evening)
- **From the hall to the seat.** At Hua Lamphong and at Krung Thep Aphiwat a path-finder has walked from the street to a carriage door through what is solid: 286 to 290 m at Aphiwat, by the front doors, the entrance hall (`js/lm/aphiwat/foyer.js`), the stairs and tracks 6 and 7. It needs a grid of .3 m or finer, the moving stairs are only 1.1 m wide: coarser, it says there is no way where there is one.
- **The lines lie on the hall's own rails** (`APHIWAT` in lines.js): `straight` holds the course, `hall.theirs` says the platforms belong to the landmark, `rise` how high they are. The landmark's own made-up trains to the north are gone, and with them the masts of their overhead line.
- **Viaducts of the main lines** (`slab: [[s, height], ...]` in the same place, `slabbed` and `slabEnd` in way.js): north to s 17050, south to s 8500. Before, trains flew some ten metres up with nothing under them. `transit_decks.mjs` builds the slab and drops the map's pieces beside it; only the rails are ours (iron.js, `narrow`). Where the slab ends, a stretch is two pieces with two keys (`... slab` and the usual one).
  After any change of course or `slab`: run `transit_decks.mjs`, then `transit.mjs`, which looks at height, slope, holes and columns closer than 2.6 m to a track.
- **Stations on the slab** (eight, Don Mueang among them) have platforms, a wall along their back and a glass lift on each side (`lifts` in lines.js: side, metres along, metres behind; below 0 the shaft stands inside the platform, in a hole of its floor). The shafts are drawn in places.js, the cabins are those of the city's stations (`more` in elevator.js).
  Where they stand was searched among roads, viaducts, houses and columns, and is written down by hand: look again when streets or `slab` change. All 16 have free footing at both ends; ridden up and down at Bang Khen and Don Mueang. `transit-lifts.mjs` wants one for every platform there. No stairs.
- **Missing at Aphiwat**: the boards show a fixed made-up timetable, not our trains; the moving stairs stand still; the trains on the other tracks are for show; the upper level is empty; no way in from the west side.
- **Ferries by day and dusk**: the deckhand with the rope and the lights are in the files of the boats; seen from the pier and from the stern.
- **Siam**: far stations throw no shadow and end 5 km out (3 km on a phone) instead of 7: 140,000 triangles became 26,000 to 51,000 there. The whole frame hardly moved: 4.0 to 4.3 M and 627 to 657 calls, over the goal of 3.5 M and 500. Of our own nothing big is left; the shadow squares of the city (a box, a deck and a poly call each) are about 1000 calls and 5 M triangles in a still that draws every shadow map.
- Seen of the slab, in still pictures: north 285, 4500, 4560, 6300, 6900, 9000, 10190, 13700 (Don Mueang), 16985; south 420, 3000, 4200, 8420 to 8470. Not looked at: the rest, a train where the two lines part (s 272 to 350), any of it at night.
- Postcards 27 and 28: a train on the viaduct near Thung Song Hong at sunset, the platform at Aphiwat.

## What we hold in memory (27 December, night)
- **`node tools/dev/transit/hold.cjs [BASE] [--pc] [lon,lat ...]`** goes from place to place on a phone's page and lists our meshes and the sheet of letters. Before: letters 22.4 MB everywhere for good, meshes up to 32.9 MB (and as much again on the card), nothing ever let go. Now: letters 5.6 MB on a phone and only near writing, meshes .4 to 4.2 MB, nothing but the sleepers in empty hills. Our worker holds 5 MB (Mae Hong Son).
- The sheet of letters (text.js) is there while something with writing is near (`needed`: 260 m on a phone, 900 m and models far away too on a computer), goes 12 s (60 s) after that, and is painted anew, name boards first, 12 pieces a picture. In between `tText` is one clear texel. In still pictures give it a few frames.
- `Still` begins small, grows with what is put in and goes when it has stood empty as long. Never keep `at` or an attribute of it: they change when it grows. Models nobody has asked for (`poolFor`) in that time go as well and come anew from the worker.

## The floating train over the Pa Sak lake (28 December)
- **A line without a file**: `pasak` ("Pa Sak Lake Line", Aphiwat to Khok Salung) is put together in lines.js (`JOIN`, `FLOAT`, `join()`) from `ubon` and `buayai`. It lays no rails (`joined`), its trains run on theirs,
  and the timetable leaves the turns to each other (`-1` in `plan.order`; `given()` in timetable.js). s on `pasak` = s on `buayai` + 105487.2. pipeline/country/transit_clear.mjs leaves joined lines out.
- It stands on the water (`LAKE`, km 57.25 of `buayai`, water 40.0 m, rails 44.4 m) for 20 minutes, four times in six hours; 2 h 50 from Aphiwat. `node tools/test/transit-lake.mjs --say` prints the times. Hua Lamphong is not on it.
- **People** (lake.js, pure): some 60 by day, 18 by night get off, stand at the rail, take pictures, are back in a minute before it leaves. Who does what is a function of the turn, so all players see the same.
- **The bridge there** (way.js `halted`, `WALK`): paved walk and rail on both sides, solid. The map has a plain low bridge.
- **Sunflowers** (sunflower.js what and where, bloom.js drawing): 50,000 plants, three levels of 60, 18 and 6 triangles, the heads turn with the sun. 430,000 triangles at most on a computer, 216,000 on a phone; no mirror draws them.
  `FIELDS` has the two places; a third is one line. They bloom all year, the real ones from November to January.
- **How to get there**: "Floating train: on the Pa Sak lake now / in N min" in the menu of every station it calls at (ride.js `floating`), "Sleep until Pa Sak Lake" aboard.
- `camera.near` in js/engine.js goes by the height above the water below, not above the sea. Before, a rail one metre away was cut off on any lake in the hills.
- Seen: day, sunset, night; getting off and in again on the page. By number only: that nobody falls through the walk or over the rail. Not seen: the whole journey at one go, the train coming in, any of it on a real phone.

## Moving stairs, time boards, the way in from the west, viaducts at night (27 and 28 December)
- `steps.js` (pure) and `stairs.js`: the moving stairs of the city stations; `strips()` says where they run, one rides them on foot. `timeboard.js` writes the boards with the next trains. Aphiwat has a way in from the west (js/lm/aphiwat).
- By night the lamps of the viaducts light the deck and not what lies below. Phones: our share of a frame there was small, nothing left worth cutting.

## Bridges of roads over the tracks, piers, boulders (28 December)
- **115 of 249 road bridges lay on the roofs of the trains** (the map gives them 5.5 m, less towards their ends). `lift()` in clear.js raises them to `HEAD`, 6.2 m, by a list of places: data/low.json. Where a ramp had hardly begun (-1 in the list) the
  road now crosses level and climbs behind the rails. js/worker.js calls it where it reads the heights. `node tools/test/transit-headroom.mjs --all --map URL` measures every bridge in ten minutes, `--write` makes the list anew. Two are left:
  nakhonsi km 21.9 (half a metre high at the rails) and north km 387.0 (2.2 m, right beside a good one).
- **No pier stands on our tracks**: js/worker.js takes the map's railway away where ours runs, so js/piers.js no longer knew of it. `Field.shut` tells it now.
- **No boulder lies on the tracks** (js/land/boulders.js waits for `clearNear`). Pebbles under .3 m come from the graphics card and may still lie there.

## Speed, 28 December

Numbers, pairs and what was left alone: `docs/thailand/fast/transit.md`. Tools, all on the page of `live.sh 8811 --full` (`--phone --w 844 --h 390` for the phone):
`tools/dev/transit/pace.mjs` milliseconds by part at twelve places, `cost.mjs` triangles and calls there, `live.cjs hitch "js"` the longest pieces of work,
`clip.mjs` a film picture by picture. In what runs every frame: `js/play/len.js` and not `Math.hypot`; the clock once a frame (`clockAt` in index.js).

`clear.js` marks tracks and airfields in pieces on the page, at one go in workers. Whoever changes it: the marks have to stay the same to the point, houses and
trees of the whole country depend on them.

Looked at from the water, 1.7 m up, for flicker far away after the change of `camera.near` in js/engine.js: Cheow Lan and the lake of the Bhumibol dam, four pictures
2 cm apart, by day. Hills and shores hold still. Not looked at from inside a boat with its rail in front.

Begun by nobody yet: better sunflowers on the way to the Pa Sak lake (bent heart-shaped leaves, two or three to a stalk near by; from the second step on a disc with a
dark middle and a ragged rim; faces and not backs on arrival; trees only at the edge of the field). It waits until the lead says that the speed is reached.
