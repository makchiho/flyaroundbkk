# The player's body and the other parts of the game

`import * as hero from './hero/index.js'`. Everything may be called before the model has been built; it just does not show yet.

## On foot (js/play/walk.js)
Once a frame, after you have moved: `hero.place(x, y, z, yaw)` (scene metres; y = the surface under the feet, or the soles in the air; yaw
0 looks north, clockwise), then `hero.pose(state, dt)`. All of `state` is optional:
- `mode`: `foot` (default) | `air` | `swim` | `dive` | `climb` | `sit` | `down`
- `vx, vy, vz`: what you really moved, m/s in the scene. Walk, jog or sprint, stride, starts and stops follow from it (best at 1.4, 3.2, 6.2)
- `crouch` 0..1, `wet` 0..1, `hot` 0..1 (wipes sweat now and then), `water`: height of the water's surface while swimming
- `act`: a movement by name, see `hero.ACTS` (`time` = seconds it lasts): wai wave phone photo eat drink scratch wipe point pick push open
  roll land knock up sitfloor stretch. It starts when it first appears, or give `t` in seconds. `roll` covers 2.4 m in 0.75 s.
- `mode: 'climb'` with `ledge: [x, y, z]` and `t`: move `place` by `hero.climb(t, height)` -> `[forward, up]` metres; 1.1 s for up to 2.2 m
- `look`: `[x, y, z]`, a scene point to look at; without it the body looks where it goes and glances about
- `knock`: `[vx, vz]`, the push when something hits you, together with `act: 'knock'`; afterwards `act: 'up'`
- `ground`: `(x, z, y) -> { y, nx, ny, nz }`, by default the one of js/play/solid.js. 4 to 6 calls a frame. Do not smooth y on stairs: the hips
  are eased here.

Back come `hero.points` = `{ head, eyes, chest, hips, handL, handR, footL, footR }` in scene metres, and `hero.on('step', (x, y, z, left, hard) => {})`
at each footfall. `hero.head(false)` hides the head for the view through the eyes.

## At the wheel (js/play/drive.js)
`hero.sit(ride, dt)` once a frame, with `ride` as in js/play/garage/SEAMS.md; `hero.stand()` to go back to walking. A passenger:
`const a = hero.extra(); a.look(outfit); a.sit(ride, dt, 1)`, the number being the place in `ride.seats`.

## Clothes (js/play/hud)
`hero.OUTFITS` = `[{ id, th, en, look }]`, `hero.CHOICES` = what can be chosen for each part, `hero.look(outfit)`, `hero.random(seed)`,
`hero.picture(outfit, size)` -> a promise of a canvas. `hero.pack(outfit)` and `hero.unpack(bytes)`: a few bytes, for sending to others.
`hero.packPose(state)` / `hero.unpackPose(bytes)` likewise.
