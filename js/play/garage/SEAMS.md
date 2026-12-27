# Seams between the vehicles and the other parts of the game

Vehicle axes: +x forward, +y up, +z to the right (where the driver sits); 0, 0, 0 lies on the ground in the middle between the axles.

## For the player's body (js/play/hero/)
Drawing. Body and vehicle travel with the camera, which the temporal antialiasing would smear. Both are drawn in the ordinary `E.scene`
with materials passed through `E.riding(material)`; `E.ride.matrix` (scene metres, set once a frame before `E.frame`) says where the
player is, and those pixels are looked up in the last picture by that rigid motion. AO, haze, sun, street light and rain come free.
On foot set it to the root of the body, at the wheel js/play/drive.js sets it to the vehicle. Casters go into `E.shadowScene` as usual.

`play.ride` while you sit in something:
- `matrix`: THREE.Matrix4 to scene metres; `speed` m/s along x; `g` = [ax, ay, az] felt acceleration, m/s2, for swaying
- `seat` = `{ style, hip: [x, y, z], lean, helmet }`: middle between the hip joints; lean backwards in radians;
  style `car | tuk | bike | cycle | boat | stand`. `seats` = the same for passengers
- `grips` = [left, right]: middle of the palm; `gripDir` = [left, right] unit vector along the rim or bar, towards the thumb
- `pedals` = [left, right]: under the ball of the foot
- `look` = [yaw, pitch] of the head
- `way` 0..1: 0 beside the open door, 1 sitting; `door` = [x, 0, z] where one stands to get in, `side` 1 right, -1 left
- `hinge`: [right, left] `{ at: [x, y, z], len }`, the edge a front door turns on and how long the door is, or nothing; how far it stands open at `way`
  is `ajar(way)` of js/play/hero/getin.js, so that hand and door agree
- `size` = [width, height, length]
All of them are updated every frame. Wanted: `hero.sit(ride, dt)`, `hero.stand()`, `hero.head(false)` for the view from the seat.

## For walking (js/play/walk.js)
- `vehicles.near(x, y, z, r)` -> `null` or `{ ride, door: [x, y, z], yaw, side, label: { th, en }, busy }`; walk to `door`, then
  `play.enter('drive', { ride })`. `vehicles.hail(ride)` once when "use" is pressed: a car in the traffic stops, its driver gets out.
- out: `play.enter('foot', { x, y, z, yaw, from: 'drive' })` beside it on the free side
- `vehicles.solids(x, z, r, out)` -> `[{ x, z, y0, y1, yaw, hl, hw, v, id, ride }]`: everything that stands or drives nearby as boxes
- wanted from solid.js: `ground().kind` tells asphalt, earth, sand, grass, water apart; smooth normals on decks and ramps
- `camera()` of the mode returns `{ at: [x, y, z], yaw, pitch, back, up, fov, roll, view: 'chase' | 'bonnet' | 'inside', matrix }`
  plus `eye` for the views from inside, `turned`: by how much the vehicle has turned since the last frame, `tip`: how far it points up

## For the menus (js/play/hud/)
- `play.ride`: `id`, `label` { en, th }, `kind`, `kmh`, `gear`, `revs` 0..1, `lit`, `ind` (-1 left, 1 right, 2 both), `can` { horn, lights, brake }
- `play.vehicles.list` = `[{ id, label, kind, price, top }]`, `play.vehicles.bring(id)`: beside the player, or under them at the wheel.
  `play.enter('drive', { ride: 'tuktuk', x, z, yaw })` puts one on the nearest street, a boat on the nearest water
- `play.assist` 1..0: how much the vehicle helps to stay on the road; `play.on('hint', ({ en, th }, seconds) => {})`: a line to show

## For the other players (js/play/online/)
- `play.ride.id`, `matrix`, `speed`, `steer`, `lean`, `colour` (three numbers, linear), `lit`, `ind`, `horn`, `brake`
- `play.vehicles.piers`: push [E, N] in country metres, and boats lie there

## For places (js/th/, missions)
- `vehicles.leave({ id, x, z, a, look })` of js/play/vehicles.js puts one somewhere (`a`: heading from east towards north). `play.crowds`:
  push `f(x, z, r, out)` that adds boxes `{ x, z, y0, y1, yaw, hl, hw, v, m, hit(h) }` of whatever else a vehicle can run into

## For the sound
js/play/horn.js is the only file that calls js/mod/sound.js for vehicles. Engine kinds are the `sound` of js/play/vehicles-specs.js.
