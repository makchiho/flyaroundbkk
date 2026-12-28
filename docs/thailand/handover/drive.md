# Handover: everything one can get into

For whoever takes over the vehicles. Read `docs/thailand/BRIEF.md` first, then this, then `js/play/garage/SEAMS.md` (what others read from a ride).

**The most important sentence: it has been driven in the browser now, but only by scripts, on a computer without a graphics card.** Getting in, a ride,
parking, getting out and the next scooter work in Yaowarat; nobody has yet held the keys, heard the engines or seen it at sixty pictures a second.

## What stands and where
- `js/play/drive.js` the mode `drive`: phases wait, in, go, halt, out; input to physics, camera numbers, body, `play.ride`, pushes between players
- `js/play/vehicles.js` which vehicles there are around you: parked ones, hailed ones from the traffic, what you left, boats at piers; `near`, `hail`,
  `leave`, `solids`, `bring`, `list`
- `js/play/vehicles-specs.js` numbers of all 20: size, mass, engine, gears, tyres, views, seats, handles, price, horn, sound
- `js/play/wheels.js` the car and the two-wheelers (springs, slip curve, gears, help that fades); `wheels-body.js` rigid body; `wheels-thing.js` walls,
  knocks, back on its feet; `wheels-water.js` boats; `wheels-waves.js` the waves (same for all players, higher in rain)
- `js/play/wheels-fx.js` dust, spray, smoke, drops, sparks, tyre tracks, wake, headlamp cone laid over the picture as a pass
- `js/play/rear.js` what is seen in the mirrors
- `js/play/horn.js` the only file that calls js/mod/sound.js for vehicles
- `js/play/garage/` the models from near: `cars, bikes, big, boats, shapes` build them, `parts.js` the kit, `skin.js` the shaders, `index.js` `make(id)`, `pose()`
- `js/traffic/sim.js` traffic sees players: `foreign`, `obstruct`, `around`, `knock`, `leave`, `join`; `js/traffic.js` draws `strays`
- `tools/test/drive.mjs` the test of the physics; `tools/dev/drive/` helpers, see below

## How to look at it
From the checkout; the Node scripts need `data/` linked and take 10 to 60 s on a free machine.
- `node tools/test/ride-page.mjs` (1 min): the whole page without a card; into four vehicles and out, by name and with the key. Fails on any error and on
  any picture in which the player is missing
- `node tools/test/getin.mjs` gets into four vehicles, drives, gets out: the whole mode without a picture. Run it after every change to drive.js
- `node tools/test/drive.mjs` physics, says `all well`. Also run `walk.mjs` and `solid.mjs`, they share files with us
- `node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/getin.mjs` walk to a parked car, in, off. Same way: `all.mjs` every land vehicle,
  `boats.mjs`, `traffic.mjs` hail a stopped car, `pier.mjs` plan of a mooring, `lanes.mjs` lanes with walls in them,
  `follow.mjs sedan 45` drives along the lanes by itself. `game.mjs` is the page made of nothing they all stand on
- `node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/sketch.mjs /abs/out.png 560 380 3 'taxi|{"open":[1,1]}|125,16' 'van|{"view":"inside"}|0,-8'`
  draws garage models without a browser: `id|options|yaw,pitch,distance`. Shapes only: it does not know the shader, so wheels come out pink or blue, bus
  and lorry red and black, wheel arches yellow
- `node --import ./tools/dev/drive/hook.mjs tools/dev/drive/glsl.mjs [win]` and `glsl-fx.mjs`: all shaders through glslangValidator (apt: glslang-tools)
- `sh tools/dev/drive/road.sh drive` the yard without the city: get in, drive, look out, get out (`js/play/garage/road.html`)
- `js/play/garage/test.html` with page.js: `await car('taxi', { yaw, dist, pit, view, open, steer, rain, seed })`
- The city: `node ~/thai/tools/live.js drive "index.html?still&n=1&lite&at=100.5110,13.7395,160,0,25" --w 960 --h 540 --port 8812` keeps one page open and takes
  scripts by `curl localhost:8812/?/abs/out.jpg --data-binary @file`. Load `tools/dev/drive/stage.js` first: `begin(lon,lat,yaw)`, `go(s,hands)`, `onLane(id)`,
  `pilot(s,kmh)`, `draw(n)`. Weather goes into the address (`&w=rain`); a value set by hand is overwritten

## What has been seen, and what never
Seen in the city: a parked taxi entered on foot and one hailed from the traffic, the seat at night in rain (drops, wipers, needles, mirrors), headlamps on the
road, hands on the wheel in all vehicles, the long-tail with spray and waves, the tuk-tuk from near and on two wheels. Ten minutes by the pilot in two minute legs,
parked, out, on to a scooter. Pictures: `docs/thailand/shots/drive-1.jpg` to `-3.jpg`.
Dust, tyre smoke and marks, dents (yard page). The road up Doi Suthep with a pickup, 108 m at up to 33 km/h: slopes, banks and barriers hold.
Shaders also compile the way Windows sees them (`glsl.mjs win`).

A scooter on the same road in the rain, 200 m at up to 42 km/h without a fault.
One drive in one go, by the pilot: Yaowarat, tollway, Don Mueang, Highway 1 to 14239,51071, 61 km of the route in 84 minutes of the game, 13 of them waiting
(`shots/drive-long.jpg`). It ends where the country's map has no tile yet (8_16 and all to the north-east). On that drive the car fell through a hole in the tollway
(closed since, `js/seam.js`, and driven over twice northbound at 75 km/h; southbound only looked at as a map of the solid shapes) and took a wrong exit once. Step of a frame, all but the drawing: 4.9 ms median, 10.1 ms at 95 %, 413 vehicles.
Never seen or tried: wipers at rest, hairpins at speed, a phone, Windows itself, any sound by ear, real frame time on a graphics card.

## Known faults, worst first
1. Nobody has driven it with keys, sound and a real card. All drives were done by the pilot in `tools/dev/drive/stage.js`
2. 14 places on lanes round Yaowarat are still blocked (`blocked.mjs`, 453 at first): 9 at edges, 3 ramps, a pier, a building
3. About 530 crossings under short bridges stay too low for a car (`js/flyover.js` builds no ramp steeper than 8.5 %); most of them are footpaths. The bridges in
   Bangkok's old tiles are not raised at all; five of their slip roads are still steeper than 12 % for some 10 to 60 m, 20 % at most (`tools/dev/drive/steep.mjs`)
4. Wheel arches from near: a sliver of paint stands off, the wheel houses are light inside.
5. The windscreen pillar is wide from the seat; the little map on the screens is made up, not the real streets
6. The tuk-tuk in the traffic and parked ones have the plain benches; only the one you drive has the good ones, so they change when you get in

7. `decks.mjs` failed once on a busy machine, the reason was not seen; 20 runs afterwards all passed

## Decisions and dead ends
- Crashes: a feeler past the middle of a thin wall is pushed out on the far side and draws the vehicle after it; 212 of 800 crashes ended there. `watch()` in
  js/play/wheels-thing.js holds the middle on this side for a second after every touch and as long as it lies, `berth()` finds where it can stand up, half a metre
  clear. `tools/test/crash.mjs`. Mind the names: `Rig` has a `hold()` of its own
- Main streets that are divided before and after but not in between had half their lanes: js/broad.js (made by tools/dev/drive/broad.mjs) widens 67 stretches, 15.5 km.
  Class 3 only up to 700 m, longer ones may really be narrow. Phetchaburi Road at 17 h stays slow all the same, for want of room further on
- Colours when you get in and out: flags and seed travel to the card in one number, and the seed's last digits changed with the flags; hashed, that gave other
  colours (roof of the tuk-tuk, riders' shirts when they brake). `steady()` in js/traffic/fleet.js rounds to 1/1024. The garage takes the marked colours from the
  street's shader (`WORN` in js/traffic/shade.js), before it showed the roof as raw blue. `tools/test/repaint.mjs`; by eye `tools/dev/drive/same.js` (`shots/drive-same.jpg`)
- The planner's line against the roads that are driven on: `wayline.mjs` (72 routes, 3,323 km). It led into underpasses, which Bangkok's files do not have:
  closed in js/play/hud/nets.js. 19 pieces of main road were missing, 485 m: js/gaps.js, made by `gaps.mjs`. The 4 places left are lines up to 6 m beside
  the road, and one sharp turn. `holes.mjs` lists main roads that are missing altogether (one of 384 m at the edge of the map, one of 282 m at 6205,12545, not mended)
- One-way roads with the opposite side on the left (0.8 km): no fault, small two-way roads beside a big one
- Step time: `steptime.mjs` in two checkouts in turns. Against 54ffbb78 Siam is 10 to 20 % quicker, Phetchaburi Road at 17 h some 15 % slower with 5 % more vehicles
- In `shots/drive-long.jpg`, third row, first picture, a lorry comes towards us: we are on the wrong carriageway, the pilot had lost its way and was turning round
- The border of Bangkok's own files and the country's map: a road lies in the square of its middle, so a piece could be in neither. `js/seam.js` holds the seven missing
  pieces and three bridge ends; `tools/test/seam.mjs [-v]` finds holes and steps of classes 0 to 4. Run it when a map of the strip is made anew
- Slip roads of old tiles: `gentle()` in js/flyover.js spreads a fall along the line, level where it lies beside another road, and never takes the room above or below one
- Traffic knows a long road where it passes, not only near the cell of its middle (`beyond()` in js/traffic.js)
- Signals: red at most 35 s (`green.mjs`; `--me` with the player in the queue: 41 of 42 set off within 3 s). At merges one goes after the other (`zip` in sim.js).
  `overlap.mjs` counts vehicles that stand in each other: 1.9 %, mostly motorbikes beside cars behind junctions; letting them look sideways made it worse. `flow.mjs E N` tells
  why a place is jammed. See Phetchaburi Road above
- Crossheads of piers keep out of other roads (`open()`, `span()` in js/piers.js); 0 of 5,886 stand in one
- Light pools under street lamps only lift what is dark (js/traffic/lights.js). On a dark country road and in rain not yet looked at
- Buses: no seats and nobody at the doors on the kerb side (`KERB` in js/traffic/shade-big.js). The coaches at Chatuchak stand herringbone, their tails were in the hall
- Mirrors (`js/play/rear.js`): one small picture backwards, from the seat only, every 2nd or 4th frame, not on tier 0. The shaders look it up by direction in
  `behind()`. It costs about 0.75M triangles in Yaowarat in the frame that draws it; what is too small for a mirror is listed in `SMALL`
- Lanes keep to the free middle between houses: `room()` in js/soi.js measures it in the worker, `L.room` goes to js/traffic/net.js, `e.free` holds it. Sois
  narrower than 2.2 m have no lanes for cars (`way.slim`), 62.6 of 933 km round Yaowarat
- In lanes oncoming cars get past a player with two wheels on the verge (`around()` in js/traffic/sim.js). To test it, send cars on purpose and clear the stands
  between two tries: old wrecks of the test looked like a fault of the traffic twice
- Whatever looks for vehicles, streets or crossings by x and z alone finds the street under an elevated road too. Cars on expressways braked for the cars below
  (`mind()` in js/traffic/sim.js, test `decks.mjs`), trains stopped the motorway above them (js/th/transit/crossing.js), and "set right" put a car down on the
  street 14 m lower (`room()` in js/play/vehicles.js). Ask for the height as well
- The ten minutes from the expressway at -1251, 794: along the deck at 80 km/h, down the ramp and 2 km through the city, 3.2 km in all. In the city the pilot
  waits in the queues, cuts corners and touches posts
- Houses that reach into main streets are set back to the kerb, those in the middle of the road left out (js/aside.js). Large buildings (over 400 m2) too: they
  keep at least a third or go. One stood across Phaya Thai Road and the railway
- js/th/roadside knows only the streets of its own cell of 1,250 m: lamps and water machines stood on the lanes of the next one (Victory Monument). `look()` in
  its ground.js now takes 7 m along the edge for road. Trees ask for the streets of the next cells too (`near()` in js/worker.js)
- Streets closed at certain hours: js/traffic/closed.js is the list and a function of the clock, `sim.close(test)` empties and refills, js/traffic/mouths.js puts
  up the barriers, `closes()` in js/play/route.js makes them 25 times slower for a car, not forbidden, so that a door in one can still be reached. The lines run
  along th/net from junction to junction; test `closed.mjs`. The markets themselves belong to whoever owns the place: ask `open(id)`
- Knots in the traffic: who has waited while merging pushes on for 8 m (`push`), who stands in a short way inside a junction for 15 s goes regardless (`shove`).
  Patience must not start again after a hand's breadth, or a whole queue stands through the green. Stuck behind others for more than 12 s
  (`driver.jam`), the player sees fewer come in, and cars over 75 m away dissolve (`quit`). Reds last 35 s at most, all on the shared clock
- Which vehicles where: js/traffic/region.js by region, town and class of road; js/traffic/farm.js the walking tractor with its cart and the bicycle taxi with its
  rider. They count as motorbikes (`k: 'moto'`, `m` the model) on the lanes of cars, and `SLOW` in sim.js holds their speed
- Headlights on the ground multiply what is under them (`LIGHT` in js/traffic/lights.js: new = old x (1 + k)). `there` in the shader is a guess of the light that
  is on the ground already; where it guesses too low the ground glows orange, so k is held down softly. Bikes have one narrow yellowish beam
- "Get in" only belongs to what stands (under 0.5 m/s), your own car first, and is asked again at the door (`still()` in js/play/vehicles.js)
- Parked cars out of Bangkok stand on the verge, one side of a lane only; `hooks.stuff` tells js/traffic.js where poles and stalls are, and a car in one is not there
- Headlights on the ground fade to 30 % from 50 to 320 m (js/traffic/lights.js), or a town from above looks full of searchlights
- js/land/built.js knows the roads that run over from the next tile; without that a jungle grew on route 1095
- Hands: `clasp()` and `clasped()` in js/play/hero/limbs.js lay fingers on a tube of 16 mm; the numbers were fitted once to the bones of the hand. If a hand
  floats, the arm is too short: `ride()` in modes.js then bows the body, and turns the shoulders with a handlebar. Grips of handlebars are read after the
  vehicle was posed (`holds()` in drive.js), or the hands are one picture late
- Mountain roads: heights are evened out by distance, not by points (js/roadbed.js). `node tools/dev/drive/grades.mjs lon,lat` prints how steep and how kinked
  the roads of a tile are; main roads should stay under 17 % for 99 % of their length. Cuttings are limited by the true ground, see tools/test/hills.mjs
- Under a low bridge the ground is only ever cut down (js/cut.js, pieces with a kind below 0)
- `pilot()` in tools/dev/drive/stage.js drives by itself: ten minutes from Doi Suthep in one go went 5.4 km without leaving the road, route 1095 through Pai 5.9 km
  (scooter in rain 5.2), an Isan village at 103.4560,14.9280 5.0 km (`cls: 6` for village lanes), Yaowarat 1.8 to 1.9 km in dense traffic. It cuts bends, so it
  touches railings; oncoming cars go to the edge for it (`gives()` in js/traffic/sim.js, tools/test/oncoming.mjs). With `route: line` (from `desk.route`) and `ri` it follows the planner
- Piers of elevated roads and railways: js/piers.js says where each stands, once, for the picture (js/worker.js) and the boxes (js/play/cells.js). Order: single in the
  middle, single up to 7 m beside it with an arm (so it finds the median), for rails a slim one (1.3 x 2.2 m) in a narrow median, and only then two legs with a beam.
  Tracks less than 7.6 m apart share one row; the westernmost builds it. tools/test/piers.mjs counts how they stand (five tiles, across cells) and fails above 10 %
  gates under rails. Old Bangkok tiles count from the middle of a cell. Open: 14 short bridges have none; for a moment after a jump of the camera the far
  model (js/static.js, which knows no streets) shows its own row beside the near one, until all cells of the 5 km file are there; no kerbed island yet where a wide road has no median.
- The town's lamplight on cars, and the lit road and shops they mirror, are times `uHere.x` (0 out in the country, 1 in the city), as in
  js/shade/common.js: before, every car glowed on a dark road. docs/thailand/shots/drive-darkroad.jpg: left as it is, right with the factor at 1.
- Chai Khong Road in Chiang Khan has 10 ways in: at the east the line in closed.js ended 45 m short of the junction, so there was no barrier and a
  car stood inside. A line has to run from junction to junction. `ends` in mouths.js: a first piece that goes on by hand is closed like the lanes.
- Houses kept as outlines (`T.pn`) were never looked at by js/aside.js: 248 in Bangkok and 28 in the ten largest towns reached into a main street,
  up to right across. Now `outlines()` there: moved, cut straight along the kerb (133), or hung over the street with legs (`T.hang`, 8 elevated
  stations, docs/thailand/shots/drive-stations.jpg). Lost 0.01 % of the ground they cover. `node tools/dev/drive/across.mjs [all] [see]` counts what
  is left in the country: 1 in 84 squares of ten towns, 2 in 220 squares all over.
- Driven once from Siam to Ayutthaya by road (75 km, autopilot along the planner's route, planned anew every 40 s). What stood in the way and is
  repaired: a block of flats across Phahon Yothin at Rangsit, because js/aside.js knew only the streets of its own square (js/next/aside.js now lists
  the pieces of streets next door that houses of Bangkok reach into; written by tools/next-aside.mjs, run it when data/t*.png changes; the
  country's squares ask their neighbours in js/worker.js instead, which are there anyway); railings of canal bridges across side roads, and a guard rail across the Asian Highway
  (`meets()` in js/th/roadside/along.js); the shadow of the driver on the road, through the roof of the car (`uShut` in js/play/hero/draw.js).
- tools/test/standing-player.mjs has no fixed dice: a long bus brushed the player about once in 2,000 passes. Not at a corner, as we thought: it pulled
  out round the player and its tail cut in. Now it stops further back and swings wider (`see`, `around` in js/traffic/sim.js): 0 in 27,708 passes. The
  test allows one, none deeper than 0.15 m.
- Ayutthaya's tuk-tuk with the nose of a frog: js/traffic/frog.js, after the parked one of js/th/ayutthaya/frog.js; id `frog` in the garage, model
  `frog` in the traffic, where the simulation knows it as `tuk` (`frogs` in js/traffic/region.js: all tuk-tuks of the town). Taken from the traffic and
  driven in the browser: shots/drive-frog.jpg. As a passenger: shots/drive-frog-ride.jpg (KIND.frog in js/th/transit/street.js; `sat`: eyes lower than
  elsewhere, the helmet is low). The player sits on the bench by the kerb, up to two real people on the other one (FROG in js/th/folk/aboard.js; the painted
  passengers of the model stay away then, `v.real`). Asking to stop and getting off were tried by script. Not tried: with other players, on a phone.
- Expressways (js/traffic/express.js, models js/th/roadside/models/express.js, picture shots/drive-tollway.jpg): posts under the lights of js/static.js,
  boards with the real exits, walls against the noise, kilometres, toll gates at the ways up. Where they belong comes from the open map with
  `node tools/express.mjs` into js/next/express.js (run it again when th/net or data/t*.png change); the test is tools/test/express.mjs. 299 of 319 boards,
  109 of 163 gates and 457 kilometre plates stand; the others lie beside our roads or have no room (28 gates: a street or a house, 12: the way up starts
  too steep). Judged by rule, not by a survey: kilometres count from where a name begins on the map, not as on the real plates; a wall stands where twelve
  houses are near; every way up has a gate, although some real ones may cost nothing (not checked); the real big toll plazas across
  all lanes are missing. A line belongs to one cell and runs on into the next, hence `taken` and the look at the cells round about.
  Joints every 40 m knock under one axle after the other (`seam` there, `seams` in js/play/drive.js; 1.2 m/s2 in a car), the gate beeps for the player.
  Cost measured in triangles of the whole picture: worst view near Din Daeng +0.3 %, with many walls (Phloen Chit) +3.1 %, no draw call more. From the
  seat at dusk: shots/drive-tollway-seat.jpg. Not heard by anybody yet.
  The arm is two models: copies of the roadside pile can slope or lean but not turn, and a leaning one that lies flat is as thin as paper.
- Foot of a ramp: where a way left the ground between two points of its line neither road nor deck was drawn (125 places, 2.1 km in six tiles round the
  middle of Bangkok); `footed()` in js/worker.js adds a point there. Before the gates bars and arrows lie on the road. shots/drive-gate-light.jpg.
- Light on the road at night: pools and tail lights in js/traffic/lights.js (the pool has to know the lamps of the road, or it turns into an orange disc),
  the glint of the lamps in js/shade/road.js (`lampGlint`: measured from the slope of the road, much weaker on ramps).
- Whoever stands on a slope stays there (`stay()` in js/play/wheels.js); before, everything crept, 0.8 m in two minutes across one in five.
- Somebody on foot (`giveWay()`, `meets()` in sim.js): a driver with nobody else near did not look for people at all, and one in a bend only straight
  ahead. In the middle of a lane 50 of 210 went through whoever stood there. Now all drivers near by roll on in thought, tail included, and stop, or
  step aside by up to 0.9 m for whoever stands at the edge. tools/test/kerb.mjs: kerb 0 of 288, corners (-c) 0 of 332, in the lane (-m) 1 of 199.
- Somebody walking: `meets(..., soon)` in js/traffic/sim.js looks at where the guest will be (`me.vx, me.vy` in js/play/around.js) when the vehicle gets
  there. tools/test/cross.mjs (walks or runs straight off the pavement at the starting place and in other streets, `-s` in slow steps): 0 of 125, 0 of 300.
- Bus stops: `stops` in js/traffic/sim.js, for now the shelters of data/hero-ground.json. A city bus in the kerb lane pulls up for 10 to 15 s with
  `v.doors = true`; near the eye the next one is sent if none has come for 20 s. The model's doors do not move and nobody gets on yet.
  tools/test/halts.mjs. In tests the signals follow the clock of the machine: move `performance.now` along, or a red lasts minutes.
- Windscreens: `WIPE` in js/traffic/shade-car.js paints a pair of moving blades and what they leave clear on the panes of the traffic, only in rain; the
  modelled wipers at rest are part 14 of the mesh (gone in rain). Own vehicle: GLASS_FS in js/play/garage/skin.js. shots/drive-glass.jpg. Buses and
  lorries have neither moving blades nor streaks yet; nor has the pane of the Windows shader streaks (blades and film only).
- Headlamps on the ground (PO_FS in js/traffic/lights.js): what the eye bears is worked out first and the form of the two cones laid over it last. The
  other way round a dark lane was one even field from kerb to kerb. Cars: brightest at 8 to 20 m, gone at 45; motorbikes: gone at 25. shots/drive-lamps.jpg.
- Memory: all models of the traffic are 13.4 MB of corners (`tools/dev/drive/hold.mjs`), once on the page and once on the card. The page lets go of its copy
  after the upload (`cardOnly` in js/traffic/fleet.js, also for the own vehicle), and on phones (`Q.slim`) the middle and near models are made when first
  wanted, the near ones within 14 m only. On Sukhumvit, phone emulated: 1.8 MB on the page and 4.4 on the card. What an own vehicle was built with (2 to 6 MB)
  goes at once. Pictures by script: the traffic chooses what lies in view when the game ticks, not in `E.frame` alone, so turn the camera before that.
- Hanging fast: five seconds with the pedal down and not a metre further (`on.hung`, `loose()` in js/play/drive.js) puts one on the street beside it, along the
  street; behind a standing car it takes five times as long, with the brake on it does not count.
- Somebody new (`calm` in js/traffic/sim.js, set by js/play/around.js until 150 s after their first drive began): hardly any vehicles are sent into the streets
  that end at a signal within 160 m, and no bus pulls in once they drive. From START to the first corner 21 to 53 s, before that more than 200 (six runs each,
  16:30, the clock moved along with the game); 43 to 52 vehicles stand and drive within 70 m all the same. A shorter red would not do: on a full street only
  one car a lane gets away with each green, the junction itself is what is full.
- Mouths of streets in the country: js/traffic/mouth.js tells the worker which stretches of an edge lie on the asphalt of another street; `mouths()` in
  js/worker.js cuts the ribbon there, and `street()` in js/shade/road.js leaves out kerb stones and edge line (8192 left, 16384 right in the last number of
  aR, read as `vM`). Some 57 % more points for the asphalt of a dense town (tools/test/mouth.mjs). Bangkok's squares are as they were.
- What windscreens, wipers and headlamps cost: by the software renderer, heavy rain at night, 960 wide, six turns each with and without: nothing that
  stands out of the noise of 3 %. So phones keep them. Not measured on a real phone.
- Bus stops, people and doors (picture drive-bus-stop.jpg): `v.ajar` (0 to 1) is how far the doors are open; it goes to the shader as the fraction of the
  variant (0.45 at most, so that rounding still finds the variant). js/traffic/boarding.js, called by js/play/around.js: within 85 m of a stop up to
  three people wait (one on phones), get in at the front door, one to three get out at the middle one, new ones come along the pavement. They are people of
  js/th/folk (`put`, `walk`), beside the crowd that stands there anyway. The kerb railing is open 6 m to either side of a shelter (js/hero/open-rail.js).
  Tests: tools/test/boarding.mjs, halts.mjs. Coaches (look 4) do not open, the old red ones (1) always stand open.
- The first ride, played on an emulated phone (tools/dev/eyes/phone.mjs, the clock of the signals moved along with the game; picture drive-first-phone.jpg).
  "Drive" used to begin 450 m before the first light and right behind a side street where everybody waited for everybody: 120 to 130 s to the first corner,
  141 s to Siam Square. Now 250 m before it (LANE in js/play/hud/panels.js): about 80 s and 98 s. "Walk": 6 s to the tuk-tuk, the corner some 20 s after
  getting in, the square after 85 s. One ride each; in the simulation (36 rides each) the mean to the corner went from 155 to 102 s.
  What did it: on pieces shorter than 40 m cars stay in lane (`keep` in sim.js; both lanes used to choose the same "emptier" one on a stub of 5 m);
  `calm.r`: whoever drives finds short queues at lights up to 450 m off, on foot 160 m. The rest is the red light itself.
  Tried without gain, so not in: swapping no lanes on long pieces, and right of way for the main street over a soi.
- The pink line keeps 1.7 m off a median (js/play/hud/clear.js, tools/test/clear.mjs): the map knows only the middle of the whole of Rama I Road, and the
  line ran less than a metre from the kerb with the pillars.
- Known: junctions let few through from the side street at 17 h, since the next queue stands across them. More green after the people on foot was
  tried and measured (8 runs each): no gain, taken out again.
  Not tried: a person who walks.
- The farm truck (รถอีแต๋น) drives in Isan and the north, on class 2.5 and smaller, never in towns: `dok` in js/traffic/region.js (one in 25 or so early
  and late in the day, `day.h`, a third of that at noon, hardly any at night), 30 km/h (`SLOW` in sim.js), as `k: 'truck'`, because a pickup of variant 2
  is a songthaew to js/th/transit/street.js. Its farmer and loads (family, sacks, grass, nothing) are `dok()` in js/traffic/farm.js; the garage builds
  the bare one. It sounds like the one-cylinder engine it has, and so does the walking tractor. shots/drive-farmtruck.jpg. Rowing boat and sound truck
  are not in the traffic.
- One frog that can be driven stands at Wat Phanan Choeng, west gate (`rank` of js/th/airport/rank.js, in js/th/phanan-choeng/index.js).
- Wheel arches (js/traffic/cars.js): the swell over a wheel runs out towards the sill, the lip ends at the lower edge of the body in front of and behind
  the wheel (`foot`), and close by the sheet has columns of its own there (`stations`). Bumper seams end at the wheel. Letters on the tyres. A van's
  front door lies over the wheel: its card, edges, sill and floor are cut at the arch in js/play/garage/cars.js. shots/drive-arches.jpg.
- Rain: the wet pass of js/shade/rain.js (`someone`) took level sheet metal for road and laid puddles on roofs and bonnets; vehicles (marks .96, .98)
  are left out now and have only the drops of their own paint. shots/drive-rain.jpg.
- Motorbikes, tuk-tuks and carts are not let onto motorways (class 0): `route()` in sim.js, test tools/test/motorway.mjs.
- The map draws four pieces of main street at Siam (456 m: Rama I, Phaya Thai) as one line both ways although they have a median: `divided()` in
  js/traffic/net.js makes two one-way streets of such a line, each on its measured carriageway. Before, everybody drove along the median and through
  the columns. docs/thailand/shots/drive-rama1.jpg.
- Open, not in files of `drive`: 14 of the 22 stairs of the walkway in data/hero-ground.json (`stair`) end up to 4.5 m inside the carriageway; the
  platform of the halt Ratchaprarop lay across its level crossing (repaired by `transit`, driven over again: open).
- A column within half a metre of the asphalt gets a kerbed island round its foot: part 3 of js/piers.js, only in the picture (js/worker.js, painted in
  js/shade/road.js), not in the solid shapes. docs/thailand/shots/drive-islands.jpg.
- The sixteen cells of a square arrive one by one, the far model of it goes with the last. Until then a cell is `early` (js/engine.js) and its
  viaducts are not drawn, or two rows of piers would stand side by side. `node tools/next.mjs` whenever js/piers.js, seam, gaps, broad or data/ change.
- Somebody who stands in the road: the traffic stops some 6 m behind, waits 3 to 5 s and goes round (`see()`, `around()` in js/traffic/sim.js); what counts is where a lane really lies
  (`mid`: streets between houses are narrowed). What it touches all the same never moves the player (`soft` in js/play/wheels-thing.js). tools/test/standing-player.mjs: twelve places, ten minutes each.
- Closed streets (js/traffic/mouths.js): barriers swing open before whoever drives out from inside and shut behind them; tools/test/mouths.mjs drives out of all 45
- A closed street made by hand, whose lines are taken out of the map (js/th/chiang-khan), is not known to the traffic. The lanes to it end up to
  25 m short of its line: `loose()` in sim.js finds them, they rest while it is closed and get barriers as well.
  Once the houses are there (`settle()` in mouths.js) such a barrier moves to the narrowest place between them, and planters, pots or a parked cart
  fill the sides, 1.1 m apart: people get through, cars do not (docs/thailand/shots/drive-chiangkhan.jpg).
- Islands without cars: the list is js/traffic/isles.js. `mixOf` (region.js) turns it into `only`: none, bikes or songs (songthaews and motorbikes),
  for what drives and what is parked. Test `carless.mjs`; side-car taxis of those islands have no model yet.
- A step of the traffic: `mind()` prepares, `look()` looks about, a quarter in the same step and the rest in the next, so that no step is twice as
  heavy as the other. Phetchaburi Road at 17 h, 95 %: 7.6 ms before, 6.1 now, 5.8 in 54ffbb78; the median is some 20 % above that one, with 8 %
  more vehicles. Letting those who stand look half as often gained nothing. No eyes on the heads behind the glass: they stare.
- Drivers behind the glass are rays against round shapes: `body_` in shade-car.js, also used by shade-big.js. The hands go to `gWheel`, which each
  cabin sets before. Look at them with tools/dev/drive/fronts.js (docs/thailand/shots/drive-fronts.jpg). The slim shaders for Windows show no people.
- Motorbikes keep 0.6 m inside the asphalt (`kerb` in js/traffic/net.js); tools/test/bikes.mjs
- Those four tests need `node --import ./tools/dev/drive/hook-game.mjs`. Long drives in the browser run from a frozen git worktree: a page that loads its worker after an edit
  mixes old and new code, which once put invisible walls on the road
- Level crossings: tools/dev/drive/barriers.mjs measures how long each stays shut; the one at Phaya Thai station (334,1366) up to 288 s, told to `transit`.
- Skytrain stations over a street (js/aside.js marks them in `T.up`) hang 6.4 m up, kind 9; standing on the ground they were walls across the main roads
- js/play/between.js: a vehicle of the traffic between the lens and your own is drawn thin (`v.thin`, picture only); parked ones and what you left are not
- Queues: whoever waits longer than 14 s sees cars of the queue in front dissolve from 75 m on (`ease()` in js/traffic/sim.js). `queue.mjs` measures it: about a quarter further in
  four minutes; the longest single wait did not clearly get shorter. `hold.mjs E N` tells what the first of a queue waits for
- Trees on car streets are not planted (`tarmac()` in js/worker.js); those of the next cell count too, only over the edge of a whole tile (5 km) not
- Blocked lanes: `tools/dev/drive/blocked.mjs` sorts them by cause, the list is drive-blocked.json beside this note
- Far from Bangkok the scene's 0, 0 is many kilometres away. Whatever the camera reads must be true from the first picture: one picture from 0, 0 and the
  streets under the player are let go, the ground is raw mountain for a second and `safety()` puts the car somewhere else
- `S.tips` in the specs: how far a three-wheeler lifts its inner wheel (radians) before the driver opens the bend. Its sign must follow asin(R[7]); wrong way round it rolls over
- `centre` and `bar` decide how much a body leans: less of both, more lean. A saloon does 3.5 degrees now
- Getting out you look along the car, not away from it: otherwise the camera stands on its roof
- A rig stands on `solid.ground` with `out.fixed`, and meets what moves as boxes. Otherwise it climbs on its own box and on scooters
- The vehicle you drive is left out of `vehicles.solids`; boats are not pushed up the bank
- `play.ride.matrix` is a THREE.Matrix4, `colour` three linear numbers, `size` [width, height, length]. Body, sound, menus and other players read them
- The headlamp cone is added in a pass over `T.main` onto the hazy picture. Real lights in the street's shader were not tried
- Bus and lorry have two models, one from outside, one from the seat: the street's own has painted windows
- From the saddle of bicycle and samlor the handlebar is only seen when looking down; the eye is at its true height
- Free water ahead must be tested with the boat's width: one thin ray slips past a corner of the bank
- Use tools/page.js for small pages and at most four views; a home-made variant that took a slot for whole cities was a mistake, it is gone

## Lines of ours in files of others
`js/play/index.js` (loads drive.js; "use" walks round corners through `v.way`; walkTo gives in after 4 s within 3.2 m), `js/play/camera.js` (`tip`),
`js/play/solid.js` (`push` with `me === false`, `ground` with `out.fixed`). The owner of walking has agreed to all three.
Since then: `js/traffic.js` (`park`: cars in narrow sois stand half on the pavement, on one side), `js/traffic/shade.js` (mirrors `behind`, chrome, leathercloth),
`js/traffic/shade-car.js` (ceiling light in cabins), `js/play/hero/modes.js` (grip of the hands), `tools/dev/play.js` (runs queued jobs).

And: `js/worker.js` (`raise`, `aside`, `tarmac`, `room`), `js/soi.js`, `js/land/built.js`, `js/cut.js`, `js/traffic/net.js`, `sim.js`, `lights.js`, `js/engine.js` (exports `posed`), `js/th/transit/crossing.js` (a line: no barrier on bridges).
New files beside them: `js/flyover.js`, `js/aside.js`, each with a test of its name.

js/th/transit/street.js (benches of the `frog`), js/play/online/others.js (a line for it), js/th/roadside/catalog.js, models/index.js (nine kinds along the expressways), js/main.js (hands the lights to `express.lit`).

js/engine.js: `early` of a cell, five lines (pose(), the shadow of a deck, where the cells arrive).

## Who waits for whom
- From `hero`: the body is in since the last merge. `drive.js` calls `hero.sit(ride, dt)`, `show`, `head`; nobody has looked at it in a vehicle or tried it with a real ride
- From `walk`: `play.whistle()` brings the flying tuk-tuk, a box with id `flying` in `solid.moving`; modelled places are solid now, so gates and columns stop
  vehicles. `js/play/stage/index.html` is their small stage without the city, good for getting in and for seats
- From `people`: they jump aside by themselves, from `play.ride.size`; merged, never tried together
- For `online`: done. Their boxes carry `player` and `hit(h)`; we take the `player` way first, so a push is sent once
- For `hud`: the garage pane reads `play.vehicles.list` and calls `bring(id)`
- Speed (docs/thailand/fast/drive.md has the numbers): whatever js/traffic keeps by the thousand (vehicle, way, lane, street) gets ALL its fields where it is
  made, numbers with a fraction started with 0.5. A field added later on makes the browser throw away the compiled step. `tools/dev/drive/ms-sim.mjs` says what
  a step costs and prints a sum that must stay the same unless the driving itself was meant to change; `ms.cjs` measures it in the page, `tris.cjs` counts triangles
- Streets come in bit by bit (`stream()` in js/traffic.js), one thing at a time, 1.2 ms a picture: a square (`coming`), its crossings (`tying`), what is closed
  (`shutter()`, only within 2.5 km of a closed street), its parked cars, and every 45 m who wakes and who sleeps (`waking`). A jump does it all at once. In
  js/traffic/net.js and sim.js each of these is a generator beside the function that runs it through; tools/test/bits.mjs holds them to the same result
- Models: those for afar are there with the first picture, the better ones and the ten rare kinds after it (`unseen()` in js/traffic/fleet.js), so are the figures
  of the crowd (js/mod/people.js)

- 28 December, by `walk` while `drive` rests: the garbage of js/traffic.js, sim.js, net.js, fleet.js, river.js and about.js (docs/thailand/fast/walk.md, "The traffic's garbage"). For whoever changes them: a new field of a
  car, way or lane belongs into its constructor (`mould()` then sees to it), lists like `all`, `hot`, `near` are counted and not emptied, `meets` and `zebra` take and give their decimals in `walks` and `ask`.
  `tools/dev/drive/same-pictures.mjs` says whether what is drawn is still the same, `ms-sim.mjs` whether the drive is.

## Since the evening of 28 December: arcade (docs/thailand/PLAY.md)
- Numbers that must stay: tools/test/arcade.mjs (0-100, braking, answer to the wheel, hand-brake, walls, poles, kerbs, people, roof) and shunt.mjs
- js/play/wheels-thing.js: walls and vehicles (`glance`, `swing`, `press`: seconds with the pedal down against something; then it turns off, or
  pushes whatever stands there). js/play/vehicles-specs.js: `zip` (pull at low speed), `tail` (grip behind with the hand-brake)
- js/play/shunt.js: what a vehicle does that was hit; `shove`, `mend`, `home` in js/play/vehicles.js. A car of the traffic leaves the simulation
  (`sim.leave`), slides, blinks, finds its lane and joins again (`sim.join`). Its rider goes down with the bike (`thrown`, by js/th/folk)
- Events: `knock` { what, who, x, y, z, vx, vz, mass, speed } for people and things, `crash` { x, y, z, speed, mass, into } for vehicles, `bump` 0..1.
  People come from `play.bodies` (js/th/folk/crash.js), loose things from js/th/roadside/loose.js
- js/play/drive.js: `flung` (over the handlebar when a bike loses more than 6 m/s at once), `safety` (free again after 2 s, 6 s if one can go the other way),
  `on.shake`, `on.bend`, `on.pull` for the camera
- tools/dev/drive/clumsy.py plays badly by itself, see docs/thailand/play/drive.md

## The next steps
1. Somebody holds the keys on a real computer with sound: weight, camera, engines, frame time
2. Wheel arches from near
3. Dust: done in the sun on dry earth at 56 km/h (`wheels-fx.js`); not yet looked at from the seat and at dusk
4. Phones, and Windows
5. The good benches for parked tuk-tuks close by

Postcards: a long-tail at speed against the evening sun, spray lit from behind, Wat Arun in the haze (golden hour); the taxi's windscreen in Yaowarat in rain, neon in
the drops, needles glowing, wipers half way (night); a tuk-tuk's chrome, stitched seat and hanging garland an arm's length away, the street blurred behind (close). Also: the taxi's cockpit at dusk with real mirrors (drive-6); the expressway in the evening (drive-7).
