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
Never seen or tried: wipers at rest, hairpins at speed, a phone, Windows itself, any sound by ear, real frame time on a graphics card.

## Known faults, worst first
1. The pilot in `stage.js` cuts corners in small sois and hits kerbs and house corners there; that is the pilot, the lanes at those spots are free (`map.mjs`).
   It has therefore never done ten minutes in one go at speed
2. Of 453 blocked places on lanes 272 are left (`lanes.mjs`; 609 of about 38,000 points, 218 of the places in sois). Most went when the walls were put right.
   The rest is not sorted by cause; the owner is `walk`
3. Wheel arches from near: a sliver of paint stands off, the wheel houses are light inside. On the lorry-like bodies the dashboard pokes into the bonnet
4. Mirrors show an invented street in the colours of the real place, not the real cars behind
5. The tuk-tuk in the traffic and parked ones have the plain benches; only the one you drive has the good ones, so they change when you get in

## Decisions and dead ends
- Hands: `clasp()` and `clasped()` in js/play/hero/limbs.js lay fingers on a tube of 16 mm; the numbers were fitted once to the bones of the hand. If a hand
  floats, the arm is too short: `ride()` in modes.js then bows the body, and turns the shoulders with a handlebar. Grips of handlebars are read after the
  vehicle was posed (`holds()` in drive.js), or the hands are one picture late
- Mountain roads: heights are evened out by distance, not by points (js/roadbed.js). `node tools/dev/drive/grades.mjs lon,lat` prints how steep and how kinked
  the roads of a tile are; main roads should stay under 17 % for 99 % of their length. Cuttings are limited by the true ground, see tools/test/hills.mjs
- Under a low bridge the ground is only ever cut down (js/cut.js, pieces with a kind below 0)
- `pilot()` in tools/dev/drive/stage.js drives by itself: ten minutes from Doi Suthep in one go went 5.4 km without leaving the road. It cuts bends, so it
  touches railings and oncoming cars that wait for it; that is the pilot, not the road
- Trees on car streets are not planted (`tarmac()` in js/worker.js); a few whose street belongs to the next square of the map remain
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

## Who waits for whom
- From `hero`: the body is in since the last merge. `drive.js` calls `hero.sit(ride, dt)`, `show`, `head`; nobody has looked at it in a vehicle or tried it with a real ride
- From `walk`: `play.whistle()` brings the flying tuk-tuk, a box with id `flying` in `solid.moving`; modelled places are solid now, so gates and columns stop
  vehicles. `js/play/stage/index.html` is their small stage without the city, good for getting in and for seats
- From `people`: they jump aside by themselves, from `play.ride.size`; merged, never tried together
- For `online`: done. Their boxes carry `player` and `hit(h)`; we take the `player` way first, so a push is sent once
- For `hud`: the garage pane reads `play.vehicles.list` and calls `bring(id)`

## The next steps
1. Somebody holds the keys on a real computer with sound: weight, camera, engines, frame time
2. Wheel arches from near
3. Hairpins at speed, and a long drive on a country road
4. Phones, and Windows
5. The good benches for parked tuk-tuks close by

Postcards: a long-tail at speed against the evening sun, spray lit from behind, Wat Arun in the haze (golden hour); the taxi's windscreen in Yaowarat in rain, neon in
the drops, needles glowing, wipers half way (night); a tuk-tuk's chrome, stitched seat and hanging garland an arm's length away, the street blurred behind (close).
