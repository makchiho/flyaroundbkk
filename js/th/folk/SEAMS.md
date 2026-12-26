# Seams between the people you meet and the other parts of the game

`import { folk } from '../../th/folk/index.js'` (from js/play/NAME/). Everything may be called before anybody is there. Places are scene
metres unless a name says E, N (country metres, js/land/frame.js). Text always comes as `{ th, en }`.

## Talking (js/play/hud, js/play/walk.js)
- `folk.offer()` -> null or `{ id: 'talk', who, d, en, th, say: { en, th } }`: whom `use` would speak to right now, in the form of
  `play.offer`; `d` metres away, so that whoever sets `play.offer` can weigh it against a car door. Cheap, once a frame.
- `folk.talk(who)` when `use` is pressed: they stop, turn to you, and speak. While you talk, `folk.with` = `{ who, name, what, ask }`:
  `name` and `what` (what they do) as text, `ask` = `[{ key, th, en }]`, what you can say next (at most four, the last one is goodbye).
  `folk.answer(key)` says it. `folk.bye()` or three metres' distance ends it.
- `play.on('say', (line) => ...)`: a speech bubble. `line` = `{ who, name, th, en, secs, mood, you }`; `you` true when it is the player who
  speaks; `mood` 'plain' | 'glad' | 'laugh' | 'cross' | 'shy' | 'shout'. `folk.head(who)` -> `[x, y, z]` a hand above their head, or null once
  they are gone; ask every frame, bubbles move with people. People in the street also call out by themselves, a few a minute.
- `play.on('folk', (what, d) => ...)`: `talk` { who }, `bye` { who }, `buy` { who, item: { th, en }, baht }, `lift` { who, name, to: { E, N, th, en }, baht },
  `rumour` { E, N, th, en }, `way` { E, N, th, en }, `gather` { x, z, n }, `wai` { who }
- `play.wai()`-like gestures: `folk.gesture('wai' | 'wave' | 'horn' | 'music' | 'dance', on)`: tell us what the player does, people answer it.

## A lift (js/play/hud/jobs.js, js/play/missions)
`lift` comes when somebody asks to be taken somewhere and you say yes. Whoever runs jobs answers with `folk.board(who, ride, seat)` to have
them sit in (js/play/hero/SEAMS.md, `sit`), and `folk.alight(who, x, y, z)` to let them out; they walk off by themselves.

## Your own people (js/play/missions, js/th/roadside, js/th/transit, js/th/kit)
`const p = folk.put({ id, E, N, y, yaw, role, name, look, act, with, lines, ask, reach })` puts somebody in the country who is there whenever
you come near; y only where it is not the ground. `role`, `look`, `act` are names from js/th/folk/cast.js, all optional. `lines` = `[{ th, en, mood }]`
or a function `(topic) => line`. Then `p.walk([[E, N], ...], pace)`, `p.act('mend')`, `p.face(E, N)`, `p.say({ th, en })`, `p.move(E, N, y, yaw)`,
`p.remove()`. For crowds: `folk.scene(name, { E, N, yaw, seed })`, a small group with its things (`noodles`, `chess`, `alms`, `nets`,
`football`, `drums`, ...: the list is in js/th/folk/scenes.js) and `.remove()`.
`folk.stall({ id, E, N, yaw, kind, goods: [{ th, en, baht }], open: [from, to] })`: a stall that you model; we send its keeper and customers.
The old calls of js/mod/people.js (walkway, crowd, seat, lead) stay, and also give people who can be spoken to.

## What we take from others
- `play.me` and `play.mode`; `vehicles.solids()` if it is there, to jump aside; `play.on('bump')`, `play.input.horn`
- `land.at`, `land.kind`, `ground()` of js/play/solid.js; `hooks.cell` / `hooks.shift` / `hooks.drop`
- `th/places*` for directions. `hud.goal(E, N, name)` is called when you say yes to being shown the way
