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
All of them are updated every frame. Wanted: `hero.sit(ride, dt)`, `hero.stand()`, `hero.head(false)` for the view from the seat.

## For walking (js/play/walk.js)
- `vehicles.near(x, y, z, r)` -> `null` or `{ ride, door: [x, y, z], yaw, side, label: { th, en }, busy }`; walk to `door`, then
  `play.enter('drive', { ride })`. `vehicles.hail(ride)` once when "use" is pressed: a car in the traffic stops, its driver gets out.
- out: `play.enter('foot', { x, y, z, yaw, from: 'drive' })` beside it on the free side
- `vehicles.solids(x, z, r, out)` -> `[{ x, z, y0, y1, yaw, hl, hw, v, id, ride }]`: everything that stands or drives nearby as boxes
- wanted from solid.js: `ground().kind` tells asphalt, earth, sand, grass, water apart; smooth normals on decks and ramps
- `camera()` of the mode returns `{ at: [x, y, z], yaw, pitch, back, up, fov, roll, view: 'chase' | 'bonnet' | 'inside', matrix }`
