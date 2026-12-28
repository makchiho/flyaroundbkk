# Seams between the people you meet and the other parts of the game

`import { folk } from '../../th/folk/index.js'` (from js/play/NAME/). Everything may be called before anybody is there. Places are scene
metres unless a name says E, N (country metres, js/land/frame.js). Text always comes as `{ th, en }`. The same object is `play.folk` once the
city stands, for parts that must not wait for it; talking is also `play.use('talk', ...)`, so that whoever sets `play.offer` need not know us.

## Talking (js/play/hud, js/play/walk.js)
- `folk.offer()` -> null or `{ id: 'talk', who, d, en, th, say: { en, th }, go() }`: whom `use` would speak to right now, in the form of
  `play.offer`; `d` metres away, so that whoever sets `play.offer` can weigh it against a car door. Cheap, once a frame.
- `folk.talk(who)` when `use` is pressed: they stop, turn to you, and speak. While you talk, `folk.with` = `{ who, name, what, ask }`:
  `name` and `what` (what they do) as text, `ask` = `[{ key, th, en }]`, what you can say next (at most four, the last one is goodbye).
  `folk.answer(key)` says it. `folk.bye()` or three metres' distance ends it.
- `play.on('say', (line) => ...)`: a speech bubble. `line` = `{ who, name, th, en, secs, mood, you }`; `you` true when it is the player who
  speaks; `mood` 'plain' | 'glad' | 'laugh' | 'cross' | 'shy' | 'shout'. `folk.head(who)` -> `[x, y, z]` a hand above their head, or null once
  they are gone; ask every frame, bubbles move with people. People in the street also call out by themselves, a few a minute.
- `play.on('folk', (what, d) => ...)`: `talk` { who }, `bye` { who }, `buy` { who, item: { th, en }, baht, ok }
  (set `ok` to false at once when the purse is empty: they say so kindly and keep the food), `lift` { who, name, to: { E, N, th, en }, baht },
  `rumour` { E, N, th, en }, `way` { E, N, th, en }, `gather` { x, z, n }, `wai` { who }, `board` { who, ride, seat, look, name }
- `play.wai()`-like gestures: `folk.gesture('wai' | 'wave' | 'horn' | 'music' | 'dance', on)`: tell us what the player does, people answer it.

## A lift (js/play/hud/jobs.js, js/play/missions)
One in seven asks to be taken somewhere instead of saying hello; the answers are `lift` and `nolift`. `lift` comes when you say yes, and they
wait a minute at the kerb. `folk.board(who, ride, seat)` puts them on seat `seat` of `ride.seats` (or on `ride.seat`); from then on they go
where `play.ride.matrix` goes. `folk.alight(who, x, y, z)` lets them out beside the vehicle; they thank you and stay until nobody looks.
`who` is an id or what `folk.put` gave you.

## Your own people (js/play/missions, js/th/roadside, js/th/transit, js/th/kit)
`folk.knock(person or id, [vx, vz], { kind })`: somebody awake is knocked over by what comes with that speed (metres a second in the scene). They
fly, slide, stop at walls and edges, lie, sit up, get up, brush the dust off and go back to what they did. Without `kind` it is chosen by the speed:
`stumble` `sit` `back` `roll` `bonnet`. Meanwhile `person.fall.phase` is `air`, `lie`, `sit`, `up`, `brush`: the moments to say something. Whom one
does not hit is for the caller to know: `spared(person)` in js/th/folk/crash.js, which does all this for whatever the player drives (`play.bodies`). Comes back null for somebody who lies there already or sits in a vehicle.

`const p = folk.put({ id, E, N, y, yaw, role, name, look, act, with, lines, ask, reach })` puts somebody in the country who is there whenever
you come near; y only where it is not the ground. `role`, `look`, `act` are names from js/th/folk/cast.js, all optional. `sit` (metres, height of the
seat), `hat` ('ngob' | 'cap' | 'sun' | 'hardhat'), `prop` ([thing, where]), `goods` ([{ th, en, baht }]: they sell), `mute` (cannot be spoken to), `row` (twelve numbers of
js/traffic/wardrobe.js: exactly this dress). `lines` = `[{ th, en, mood }]`
or a function `(topic) => line`. Then `p.walk([[E, N], ...], pace)`, `p.act('mend')`, `p.face(E, N)`, `p.say({ th, en })`, `p.move(E, N, y, yaw)`,
`p.remove()`. For crowds: `folk.scene(name, { E, N, yaw, seed })`, a small group with its things (`noodles`, `chess`, `alms`, `crossing`, `rank`, `hoeing`, `stove`, `hammock`, `yard`, `nets`,
`football`, `drums`, ...: the list is in js/th/folk/scenes.js) and `.remove()`.
Everybody whose dress is not a grown person's (js/th/folk/cast.js, `grown`) stays the simple figure of the crowd at every distance.
`rate`: strokes a second for the acts `drum` (1.9) and `strum` (2.1), with `same: true` for all who play the same song.
`folk.stall({ id, E, N, yaw, kind, goods: [{ th, en, baht }], open: [from, to] })`: a stall that you model; we send its keeper and customers.
The old calls of js/mod/people.js (walkway, crowd, seat, lead) stay, and also give people who can be spoken to.

## What we take from others
- `play.me` and `play.mode`; `vehicles.solids()` if it is there, to jump aside; `play.on('bump')`, `play.input.horn`
- `land.at`, `land.kind`, `ground()` of js/play/solid.js; `hooks.cell` / `hooks.shift` / `hooks.drop`
- `th/places*` for directions. `hud.goal(E, N, name)` is called when you say yes to being shown the way
- `desk.route()` of js/play/hud/desk.js for the way along the streets; `sim.cars` of js/traffic/ for people on the back of pick-ups

## The crowd (js/mod/people.js)
`people.seat(key, rows, { pose, who, snap })`: `pose` and `who` are one name for all or a list, one for each row (nothing: just sitting, dressed by
the place). Poses and their seats over the height in the row, which is the floor, are in js/th/folk/seats.js: `recline` (0.42 m, back at 45
degrees, heels on a stool 0.4 m high and 0.85 m in front; `who: 'guest'` is barefoot and without bag or glasses), `rub` (0.28 m, 1.36 m in
front of the guest's seat and facing it: hands on the feet), `salo`, `sueng`, `taphon` (on a mat, about 0.95 m apart; `who: 'elder'` is grey and
in northern cotton). They bring their instruments; chairs, stools and mats are yours, or take the whole of `folk.scene('northern' | 'footrub', ...)`.
Outside Bangkok, `walkway`, `crowd` and `seat` dress people by the place they are in (js/th/folk/local.js): nothing to be done by the caller.

`people.skirt(key, [{ x, z, r, hours: [5.5, 8] }])`: spots the crowd walks round, in scene metres (`P.toScene(x, z)` in a place): monks at their
alms, a dance, a prayer. Without `hours` at any time; `[22, 2]` goes past midnight; `[]` takes them away, so call it when the place goes. Rounds
are laid beside the spot or end before it, whoever is awake makes a bow round it, monks walk through. People put there with `crowd` or `seat`
stay. A round never changes within 25 m of the player: say it when the place comes, not when the monks do. The scene `alms` has its own spot.
