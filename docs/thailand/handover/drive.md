# Handover: everything one can get into

For whoever takes over the vehicles. Read `docs/thailand/BRIEF.md` first, then this, then `js/play/garage/SEAMS.md` (what others read from a ride).

**The most important sentence: nobody has ever seen the drive mode in a browser.** Physics, getting in and out, traffic and boats work in Node
with the real streets of Yaowarat; the models were seen on a test page; the two together never. Get that picture first (step 1 below).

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
- The city (a line like this one timed out here, so the script in it has never run): `node S/tools/play.js drive /abs/out.png --at 100.5290,13.7275 --hour 16 --js "$(cat tools/dev/drive/help.js)" "0.5; js=return goCar(['sedan','taxi']); 1; use; 4; shot=in; 4 gas; shot=off; js=return tell()"`

## What has been seen, and what never
Seen: taxi and saloon on the garage page, outside and from the seat (`docs/thailand/shots/drive-garage.jpg`), before two repairs: the glass did not
compile, the doors swung inwards. All 20 as sketches (`drive-sketch-outside.jpg`, `drive-sketch-inside.jpg`), there the doors open outwards.
The yard page once, one frame only: yard, taxi and tuk-tuk are there, the camera hung high above, because `at()` put the player down wrongly.
`at()` is changed since, and the page was made cheaper; neither has been seen working.

Tried in Node only: getting in and out, traffic, dents, three boats at one single pier. `all.mjs`: 17 land vehicles start, gather speed for three seconds and
let you out; 15 of them also take the bend after it, the motorbike and the sports car are in the wall by then, so their steering at speed is known from
`tools/test/drive.mjs` alone. (Until the last day the script left each vehicle standing in the way of the next, so older results of it say little.)
Headlamp, dust and glass: the shaders compile, no more.
Against other parts: pushes between players only with stand-ins on both sides.

Never seen or tried: glass, rain on it, dust, spray, tracks, wake, headlamps, any vehicle but taxi and saloon with its real paint, the driver who gets out and waves,
the player's body in a seat, any sound of ours by ear, the frame time in a browser, a phone, Windows, a drive outside Bangkok, a hill road.

## Known faults, worst first
1. The whole city did not come up within 270 s for play.js on the crowded machine, so there is no picture of a street. Not known to be a fault of ours
2. On `drive-garage.jpg`: a sliver of paint stands off at the front wheel arches, the wheel houses are open and light inside, the side mirrors are empty,
   the cabin is one brown
3. In the small sois 1,995 of 24,466 points along the first car lane (1.5 km round Yaowarat) lie in something solid, at 453 places; on larger streets about
   100 of 13,700. Not looked into: houses, roadside things or the lanes may be off
4. `follow.mjs` got stuck in two of three runs; at one place its own steering cut the corner, the others are open
5. Pier in `boats.mjs` is the only one tried. A long-tail used to lie there boxed in by the bank; repaired by looking ahead over its whole width
6. The saloon is still in first gear at 40 km/h after three seconds of full gas, at 0.92 of its revs: probably right, but listen to it
7. `play.vehicles.light(id)` (a cheap model for others) does not exist. The other players do not need it any more

## Decisions and dead ends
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

## Who waits for whom
- From `hero`: the body is in since the last merge. `drive.js` calls `hero.sit(ride, dt)`, `show`, `head`; nobody has looked at it in a vehicle or tried it with a real ride
- From `walk`: `play.whistle()` brings the flying tuk-tuk, a box with id `flying` in `solid.moving`; modelled places are solid now, so gates and columns stop
  vehicles. `js/play/stage/index.html` is their small stage without the city, good for getting in and for seats
- From `people`: they jump aside by themselves, from `play.ride.size`; merged, never tried together
- For `online`: done. Their boxes carry `player` and `hit(h)`; we take the `player` way first, so a push is sent once
- For `hud`: the garage pane reads `play.vehicles.list` and calls `bring(id)`

## The next ten steps
1. A car driving on a real street in Yaowarat, whatever it looks like: `road.sh` first, then play.js
2. Repair what these two show; then get in and out of a parked taxi and of a hailed car, watching door, driver and body
3. The body in the seat: hands, feet and head in all kinds of vehicles, getting in and out
4. Glass, rain and wipers, headlamps on road and walls: Yaowarat at night in rain
5. Every vehicle with its real paint from three metres behind and from the seat; wheel houses, mirrors, cabin colours
6. Dust, spray, tracks and wake, one picture each; the long-tail on the river
7. Feel: `follow.mjs`, then hairpins and slopes at Doi Suthep; Rama VIII bridge, a U-turn on Sathorn, a soi with the scooter
8. Blocked lanes in the sois: find out whose they are, tell the owner with a plan from `map.mjs`
9. Measure: frame time, draw calls, phones, `?win`
10. Listen to every engine, horn, door

Postcards: a long-tail at speed against the evening sun, spray lit from behind, Wat Arun in the haze (golden hour); the taxi's windscreen in Yaowarat in rain, neon in
the drops, needles glowing, wipers half way (night); a tuk-tuk's chrome, stitched seat and hanging garland an arm's length away, the street blurred behind (close).
