# Seams between the interface and the other parts of the game

## play.input: what the hands say (js/play/input.js), the same for keys, mouse, gamepad, thumbs and a tilted phone

Filled once a frame before `play.step(dt)`. Everything is 0 or false while a panel (map, menu, photo) is open.
Held, true or a number for as long as it is pressed:

- `move` = [right, forward], -1..1 each, never longer than 1. Keys give whole numbers, sticks everything in between: soften it yourself
- `steer` -1..1 (right is plus): keys, stick or tilt. `gas`, `back` 0..1: W and S, triggers, pedals on a phone. For anything with an engine
  read these three and not `move`. `back` is the foot brake while rolling forward and reverse from a stand
- `run`, `brake` (space at the wheel: hand brake), `horn`
  True for exactly one frame:
- `jump` (space on foot), `use` (E: get in, get out, sit down, take the boat), `lights` (F), `view` (V), `reset` (R: back on the wheels)
- `look` = [right, up] in radians since the last frame, already with the player's own speed and inversion
- `kind` 'keys' | 'pad' | 'touch': what was used last. `calm` true: no shake, no roll, no swinging field of view

## What the interface reads

- `play.mode`, `play.me` { x, y, z, yaw, vx, vy, vz }, `play.paused` (set by the interface: stand still, but keep drawing)
- `play.ride` while you sit in something (all optional, what is missing is worked out or not shown):
  `id`, `label` { en, th }, `kind` 'tuktuk' | 'car' | 'pickup' | 'scooter' | 'bus' | 'boat' | 'cycle' ..., `kmh` (else from the speed),
  `gear` 'P' | 'R' | 'N' | 'D' or a number, `revs` 0..1 (a thin line under the speed), `seats`, `lit` (lamps on), `can` { horn, lights, brake }
  for the buttons on a phone (each true unless it is false)
- `play.offer` = `{ id, en, th, say: { en, th }, busy }` or null, set every frame by whoever knows: what `use` would do right now. `id` one of
  'in' 'out' 'sit' 'stand' 'boat' 'board' 'open' 'talk' 'climb' 'swim', or any other word with its own `say`. The hint on the screen and
  the third button on a phone come from it. While driving slowly 'out' is assumed
- events: `play.tell('hint', { en, th }, seconds)` shows a line of your own; `play.tell('bump', 0..1)` shakes the gamepad;
  `play.tell('splash')`, `play.tell('ride', ride or null)`, `play.tell('mode', name, was)`

## What the interface asks for

- `play.enter('foot' | 'drive' | 'fly' | 'map', { x, z, y?, yaw?, ride?: 'tuktuk' })`: x, z in scene metres of the frame that is set
- `play.jump(E, N, how)`: anywhere in the country; how = { mode, yaw, ride }. The interface has a simple one until the frames have theirs
- `vehicles.list` = `[{ id, label: { en, th }, kind, price, top }]` for the garage

## What it gives

- `hud.route` (null or { left, eta, hint, line: [E, N, ...] }), `hud.goal(E, N, name)`, `hud.place` { road, district, province }
- js/play/hud/jobs.js: `jobs.add({...})`, see the head of the file; `purse` in js/play/hud/save.js: `purse.add(baht, why)`
