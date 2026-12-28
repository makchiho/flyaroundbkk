# The player's body and the other parts of the game

`import * as hero from './hero/index.js'`. Everything may be called before the model has been built; it just does not show yet.

## On foot (js/play/walk.js)
Once a frame, after you have moved: `hero.place(x, y, z, yaw)` (scene metres; y = the surface under the feet, or the soles in the air; yaw
0 looks north, clockwise), then `hero.pose(state, dt)`. All of `state` is optional:
- `mode`: `foot` (default) | `air` | `swim` | `dive` | `climb` | `sit` | `down`
- `vx, vy, vz`: what you really moved, m/s in the scene. Walk, jog or sprint, stride, starts and stops follow from it (best at 1.4, 3.2, 6.2)
- `crouch` 0..1: up to .5 the stoop of someone who sneaks, 1 a squat, eyes .82 to .95 m, crown at most 1.15 m, creeps at up to .85 m/s
- `wet` 0..1, `hot` 0..1 (wipes sweat now and then), `water`: height of the water's surface while swimming
- `act`: a movement by name, see `hero.ACTS` (`time` = seconds it lasts): wai wave phone photo eat drink scratch wipe point pick push open
  roll land knock sitfloor stretch. It starts when it first appears, or give `t` in seconds. `roll` covers 2.4 m in 0.75 s.
- `mode: 'climb'` with `ledge: [x, y, z]` and `t`: move `place` by `hero.climb(t, height)` -> `[forward, up]` metres; 1.1 s for up to 2.2 m
- `look`: `[x, y, z]`, a scene point to look at; without it the body looks where it goes and glances about
- `umbrella`: without it an umbrella comes out by itself after a second and a half in the rain and goes away for running, a gesture, a
  helmet, a roof or a vehicle; `true` or `false` decides it. What the hands hold (phone, bowl, chopsticks, bottle, umbrella) is in `goods.js`
- `act: 'knock'` with `fall`: what `fall()` of tumble.js has begun (js/play/walk.js does it in `knock(vx, vz, { kind, from })`): flying, lying and
  getting up are all in it, `t` the seconds since. Without `fall`, of others, it is made from `vx, vz`. `from: 'saddle'`: thrown over a handlebar;
  the first `pose()` after a `sit()` then goes on from the seat, and the helmet stays on until one stands
- `ground`: `(x, z, y) -> { y, nx, ny, nz }`, by default the one of js/play/solid.js. 4 to 6 calls a frame. Do not smooth y on stairs: the hips
  are eased here.

- `camera`: `{ x, y, z, shots }`, a camera to pose for, `holy: true` at a temple. `hero.faces(dt)`: radians by which the body wants to turn on the spot in
  this frame, towards whom one talks to or a camera; add it to the yaw

Back come `hero.points` = `{ head, eyes, chest, hips, handL, handR, footL, footR }` in scene metres, and `hero.on('step', (x, y, z, left, hard) => {})`
at each footfall. `hero.head(false)` hides the head for the view through the eyes.

## At the wheel (js/play/drive.js)
`hero.sit(ride, dt)` once a frame, with `ride` as in js/play/garage/SEAMS.md; `hero.stand()` to go back to walking. A passenger:
`const a = hero.extra(); a.look(outfit); a.sit(ride, dt, 1)`, the number being the place in `ride.seats`.
The fourth argument, `{ act, t, look }` or null, is a gesture with the hands while sitting: `wave`, `point`, `wai`, `cheer` and so on, `t` its seconds, and
`look` a point of the scene to look at. Gestures that need the legs are ignored. A driver on the move only waves and points; in a car the arms stay below
the roof. `aboard(matrix)`: `place` and `pose` count in the axes of that carriage until `aboard(null)`.

## Clothes (js/play/hud)
`hero.OUTFITS` = `[{ id, th, en, look }]`, `hero.CHOICES` = what can be chosen for each part, `hero.look(outfit)`, `hero.random(seed)`,
`hero.picture(outfit, size)` -> a promise of a canvas. `hero.pack(outfit)` and `hero.unpack(bytes)`: a few bytes, for sending to others.
`hero.packPose(state)` / `hero.unpackPose(bytes)` likewise.
An outfit is flat: `{ sex, build, face, skin, hair, dye, top, topc, legs, legsc, feet, feetc, head, headc, back, backc, eyes }`, every value the
`id` of an entry of `hero.CHOICES[name].list`; `CHOICES[name]` = `{ en, th, colour, list: [{ id, en, th, c? }] }`. Whatever is missing is filled in.
`hero.picture(outfit, size, { part })`: `part` `'head'` for a portrait. More acts since: `sitfloor`, `dance`, `cheer`.

## Getting in and out, helmets
Happens by itself: the first `sit()` within 1.5 s and 4.5 m of the last `pose()` glides from where one stood (0.7 s on two wheels, 1.1 s
otherwise), the first `pose()` after a `sit()` glides back (0.8 s). A seat with `helmet: true` puts one on and gives the old hat back afterwards.

## Bodies for others (js/th/folk)
`make(look, detail, own)` of build.js, `cut` and `paint` of wardrobe.js, SKINNING and the three fragment shaders of shade.js. The names of the
uniforms stay as they are. `own`: more cuts, found by `look.top.kind`, and `own.hair(C, STUFF, SLOT)` in place of `hair()` of hair.js.
