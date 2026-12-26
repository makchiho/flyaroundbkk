# Seams between the interface and the other parts of the game

## play.input: what the hands say (js/play/input.js), the same for keys, mouse, gamepad, thumbs and a tilted phone

Filled once a frame before `play.step(dt)`. Everything is 0 or false while a panel (map, menu, photo) is open.
Held, true or a number for as long as it is pressed:

- `move` = [right, forward], -1..1 each, never longer than 1. Keys give whole numbers, sticks everything in between: soften it yourself
- `steer` -1..1 (right is plus): keys, stick or tilt. `gas`, `back` 0..1: W and S, triggers, pedals on a phone. For anything with an engine
  read these three and not `move`. `back` is the foot brake while rolling forward and reverse from a stand
- `run`, `brake` (space at the wheel: hand brake), `horn`, `ind` (Z -1, C 1, X 2: indicators left, right, both)
  True for exactly one frame:
- `jump` (space on foot), `use` (E: get in, get out, sit down, take the boat), `lights` (F), `view` (V), `reset` (R: back on the wheels)
- `look` = [right, up] in radians since the last frame, already with the player's own speed and inversion
- `shift` -1 | 1 for one frame (gears by hand, on a gamepad), `zoom` what the camera's distance is to be multiplied by (the wheel)
- `kind` 'keys' | 'pad' | 'touch': what was used last. `calm` true: no shake, no roll, no swinging field of view

## What the interface reads

- `play.mode`, `play.me` { x, y, z, yaw, vx, vy, vz }, `play.paused` (set by the interface: stand still, but keep drawing)
- `play.ride` while you sit in something (all optional, what is missing is worked out or not shown):
  `id`, `label` { en, th }, `kind` 'tuktuk' | 'car' | 'pickup' | 'scooter' | 'bus' | 'boat' | 'cycle' ..., `kmh` (else from the speed),
  `gear` 'P' | 'R' | 'N' | 'D' or a number, `revs` 0..1 (a thin line under the speed), `seats`, `lit` (lamps on), `can` { horn, lights, brake }
  for the buttons on a phone (each true unless it is false), `guest` true: somebody else drives, no pedals
- `play.offer` = `{ id, en, th, say: { en, th }, busy }` or null, set every frame by whoever knows: what `use` would do right now. `id` one of
  'in' 'out' 'sit' 'stand' 'boat' 'board' 'open' 'talk' 'climb' 'swim', or any other word with its own `say`. The hint on the screen and
  the third button on a phone come from it. While driving slowly 'out' is assumed
- events: `play.tell('hint', { en, th }, seconds)` shows a line of your own; `play.tell('bump', 0..1)` shakes the gamepad;
  `play.tell('splash')`, `play.tell('ride', ride or null)`, `play.tell('mode', name, was)`

`play.read(dt)` fills all this. js/play/index.js calls it before the player moves; the interface only does so itself when nobody has.

## What the interface asks for

- `play.enter('foot' | 'drive' | 'fly' | 'map', { x, z, y?, yaw?, ride?: 'tuktuk' })`: x, z in scene metres of the frame that is set
- `play.jump(E, N, how)`: anywhere in the country; how = { mode, yaw, ride }. The interface has a simple one until the frames have theirs
- `play.vehicles` = `{ list: [{ id, label: { en, th }, kind, price, top }], bring(id) }` for the garage; `bring` puts it beside the player

## What it gives

- `hud.goal(E, N, name, o)` shows the way, `hud.stop()` ends it. `hud.way` = { goal, route: { line, length, seconds, steps }, now: { left, eta, to, step } }
- `hud.place` { road, district, province }, each [English, Thai] or null. `hud.say(words, seconds)`, `hud.caption(name, under, seconds)`
- `hud.marks`: push { E, N, kind: 'ride' | 'job' | 'place' | 'other', colour } to have it on both maps, take it out again yourself
- `hud.over.add(name, (me) => [...])`: words that stand in the world, see the head of js/play/hud/over.js
- `hud.api.pages.name = (element) => {}`: a page of your own in the menu; its word goes into WORDS of say.js and the list in menu.js
- js/play/hud/jobs.js: `jobs.add({...})`, see the head of the file. `purse.add(baht, why)`, `purse.pay(baht, why)` in js/play/hud/save.js
- `eaten({ id, en, th }, baht)` of js/play/hud/todo.js: something bought from a stall. Pays, remembers the dish, false: not enough money
- events: `play.on('job', (event, job, slip) => {})` 'start' 'step' 'done' 'failed'; `play.on('stamp', (id) => {})`, `play.on('district', (hud.place) => {})` when another one is entered

## Missions: js/play/missions/

Set `hud.story = { ui, who, say, skip, choose, pass, quit, done }` while one is played and `null` afterwards. It is read every frame:

- `ui`: the state from `blank()` in js/play/missions/engine.js, as it is; texts [Thai, English] or { th, en }
- `who(id)` -> { th, en }, the name to put above what they say. `say()`: go on to the next line; `skip()`: the whole scene
- `choose(i)`: the `i` of the answer in `ui.ask.of`; `pass()`: leave out the part that keeps failing; `done()`: the result card was read
- while a story is on there are no small jobs, and `ui.route` { E, N, by } draws the way. The first of `ui.marks` gets the light on the ground
- E (X on a gamepad) is `say()` while a line is up, so do not read `use` for that yourself. `ui.wide` takes everything else off the picture

## The people in the street: js/th/folk/, as `play.folk`

`folk.with` { name, what, ask: [{ key, th, en }] }, `folk.answer(key)`, `folk.head(who)`, and the events 'say' and 'folk' as in their SEAMS.

The menu has a page "Stories" as soon as there is `play.missions = { list() }` -> [{ name, line, part, far, done, locked: false or the reason,
start() }], texts as { th, en }, in the order in which they should be told.

## Other players: js/play/online/, as `play.online`

What it has is in js/play/online/SEAMS.md. The interface reads on, state, alone, many, name, riders, mute, near, groups, said, asks, game and room,
and calls the setters, hide, forgive, visit, say, makeRoom, joinRoom, leaveRoom and quit. Hearing `play.on('photo', { inn: true })` it takes a picture.

## Things to find: js/th/PLACE/

`P.point({ id, name, local, x, y, z, r, kind, about })` is enough. Within 260 m it is a small yellow mark on the maps; whoever stands inside `r` (on foot
or slowly) reads name and `about` once, and has found it: `play.on('find', (id) => {})` with id 'place/point', kept in the passport. `about` may be a
string or { en, th }: with a string alone, players who read Thai get an English line.

## Trains, boats, buses: js/th/transit/, as `play.transit`

`board(id or name)` -> [{ line, name: { th, en }, to: { th, en }, in: seconds }], `around(x, z, metres)` -> stations near by, [{ id, th, en }], nearest
first; `menu()` -> [{ label: { th, en }, use() }] while one is on board. They make the page "Trains and boats".

## Clothes: js/play/hero/, as `play.hero`

`OUTFITS` = [{ id, th, en, look }], `look(outfit)`, `picture(outfit, height)` -> promise of a canvas. The id is kept in `kept.wear` (save.js).
