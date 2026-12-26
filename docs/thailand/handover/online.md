# Handover: other players

For whoever takes over the other players. Read `docs/thailand/BRIEF.md` first, then this, then `js/play/online/SEAMS.md` (what the other parts call),
`server/README.md` and `server/COST.md`.

**Two sentences before all others.** There is no server: nothing has ever been put on Cloudflare, the owner knows the costs and has not decided. Until
the owner has said yes to the lead, nobody deploys, logs in at Cloudflare or touches that account; everything is tried with `wrangler dev` on this
machine. And: the clients and the server are well tried with programs, but only one picture of two players has ever been seen, on the light test page,
and never one of the whole game with a second player in it.

## What stands and where
- `js/play/online/index.js` the part as the game sees it: `play.online`, who is near, phrases, seats, rooms, questions, look. `SERVER = ''` = off
- `net.js` connection, one or two halls, back after a break, clock, who hears what; `wire.js` the binary messages, shared with the server; `VERSION`
- `track.js` prediction and smoothing of others; `clock.js` the one clock for everybody (`clock`, `dice`), used by trains, people, weather, waves, sound
- `me.js` what I say about myself; `others.js` how others look (body, vehicle in full, or as passer-by and as traffic further away); `ride.js` the
  mode `ride` on somebody's back seat; `together.js` taxi with a real guest, race, convoy, photo; `words.js` all names, phrases, gestures
- `js/play/online/test.html`, `test.js` two halves of one page, two players, a real server between them
- `js/play/hud/folks.js`, `rooms.js`, `panels.js` belong to `hud`: names over heads, phrases, menu "together"
- `server/index.js` the door, `gate.js` counts and closes when the day's share is used up, `hall.js` up to 60 players, `limits.js` every limit
- `server/bots.mjs` many players, `server/test.mjs` the server, `server/pages.mjs` the real client twice

## How to try it
`tools/dev/online/` finds the workshop in `$HOME/thai` (or `$THAI`); the checkout has to be called `online` there, or set `CO`.
- `tools/dev/online/test.sh` everything without a picture, about 12 minutes; `test.sh node`, `test.sh server`, `test.sh pages` for a part of it
- `tools/dev/online/server.sh start | stop | log | day` the world on port 8791; gets wrangler the first time. Then the game with others in it is
  `http://localhost:8800/online/index.html?online=8791`
- `tools/dev/online/two.sh $HOME/thai/shots/two.png walk seat drive` the screens of two players side by side, a row for each word
- `tools/dev/online/many.sh 200` 200 players and what they cost
- `node tools/test/online-same.mjs [map] [-v]` two players see the same trains, rain, lightning, people and lights at the same moment. No server
- `node tools/test/online-words.mjs` 20,000 forged messages: only ready phrases and names from the lists get through. No server
- `node tools/test/online-bodies.mjs` bodies and vehicles moved and dressed as strangers might. No server; `online-track.mjs` smoothness in numbers

## State of the tests
Everything below ran on the last evening with the messages as they are now, and passed:
- `server/test.mjs open` 13 parts: meet, race, taxi, seat, private room, block, a hall that slept, a broken line, rubbish, forged words and names,
  too fast, wrong origin and old pages; `full`: the world is full, the day's share is used up; `halls`: several halls and their borders
- `server/pages.mjs`: the real client twice, one device 47 s slow: walk, drive side by side at 60 km/h (0.3 to 0.4 m off), bump, phrase, the right seat on
  both sides, taxi with pay, photo, convoy, race, hide, play alone, room by link
- `online-words`, `online-track`, `online-bodies` (225,000 frames, 20 kinds of vehicles in every make), `online-same`; `online-same map` last passed an
  hour earlier, before the last two merges
- 200 players were last measured before the look grew by 4 bytes (it is sent only when somebody changes clothes or vehicle)

## State of the picture
Seen once (light page, tuk-tuk and two people on a field). Good: both see each other at the right place, name over the head, the gesture that goes with
the phrase, clothes, tuk-tuk with driver and guest. It showed two faults that no program had found:
- the guest sat on the driver's lap on their own screen (`ride.js` did not pass the seat on). Repaired, checked by `pages.mjs`
- another roof on each screen: make, second colour and random number of a vehicle were never sent. Repaired, 4 bytes more in the look, checked too
- a row of forty copies behind the tuk-tuk was a fault of the test page (it moved the players without the crowd). Repaired, **not seen again yet**
The second and third attempt died: the machine was out of memory. `two.sh` is that same job, tidied up but not yet run to the end in this form.

## What is known to be weak, worst first
1. The whole game with a second player has never been drawn, on foot, driving or in the menu. Expect surprises in names, bubbles, camera of the back seat
2. **Together in one train, ferry or plane does not work yet.** Both see the same train at the same place, but `play.online.carrier` and `aboard`
   (SEAMS.md) are set by nobody: a friend in the next seat is drawn by dead reckoning and will swim about in the carriage
3. Traffic is each page's own: a friend may drive through a car that only you see. On purpose (the cost), and one gets used to it, but in a jam it shows
4. `sit()` of js/play/hero/ takes no gesture yet (we give `{ act, t }` as the fourth): nobody waves from the back seat
5. `online-same.mjs` does not cover boats, buses, planes and animals, nor the hand-made middle of Bangkok
6. An hour or a weather that somebody sets by hand is only theirs. Meant so; the menu could say it
7. Nothing measured on Cloudflare itself, nor over a real mobile network; 200 ms and 5 % loss are simulated
8. The Thai words want to be read once by somebody whose language it is, before children read them
9. Halls side by side (paid plan) tried with a few, not with 1,000 players

## Decisions, and ways that lead nowhere
- **No free text, ever**, not even filtered: numbers of phrases and names only. It is a game children play. Room codes are made, not chosen
- One Worker, SQLite objects that hibernate, one object for the whole country on the free plan. An object for each tile would
  cost a request for every border crossed and keep many awake (worked out, not tried)
- A page speaks only when the others would guess wrong. A fixed rate of 10 a second would use up our share of the free plan with two players round the clock
- At most 65 % of each allowance, counted by ourselves, because an allowance that is used up stops **all** Workers of the account until midnight UTC.
  A free account of its own for the game would be safer still: a public address can be flooded, and refused calls count as well
- Trains, passers-by, rain and lights are not sent. They follow from the place and the clock; that is why nothing in there may use `Math.random`,
  `performance.now` or `O.x` as a seed. `online-same.mjs` finds whoever does it. Four such faults are repaired (people, lights, traffic clock, wet streets)
- Players near the edge of a frame can have different `O`: messages are in country metres, `carrier` ids are numbers, never scene positions
- In the test page everything is loaded and drawn once **before** the players start to move. Both halves share one thread; whoever draws for a minute is
  silent for a minute, and the other one rightly sees them leave
- Messages may be changed freely (look, moves) as long as nothing is online. After that: higher `VERSION`, server and page together

## Lines of ours in files of others
`js/mods.js` (entry); `js/mod/people.js` (`settle()`: seed from country metres); `js/traffic/net.js` (phase of the lights from country metres);
`js/traffic/sim.js` and `js/traffic.js` (`settle()`, `onTime`, jumps of the clock); `js/mod/weather.js` (`spot`, `cut` after a jump, how wet the streets
already are); `js/play/hero/gait.js` (one condition: a foot lifted early crashed the walk in one of seven tries with uneven frames).

## Who waits for whom
- We wait for: the owner's yes or no (through the lead); `transit` for `carrier` and `aboard`; `hero` for gestures while sitting
- `hud` shows what `play.online` says; tell them when a field changes. `drive` gives `play.ride.stand.look`, and calls `solids` and `bump`

## The next ten steps
1. `test.sh`, then `two.sh ... walk seat drive`. Look, repair, look again, until both halves tell the same story
2. The whole game twice: `render.js`/`play.js` with `?online=8791`, a few of `server/bots.mjs` walking and driving around the player. Yaowarat, evening
3. With `transit`: `carrier` and `aboard`, two friends side by side in a train, on a ferry, in a plane. Test in `online-same.mjs` and `pages.mjs`
4. `online-same.mjs` for boats, buses, planes, animals and the middle of Bangkok
5. The view from the back seat: camera, looking about, the driver's back, waving, getting off on the pavement
6. A convoy of five and a race through real streets with bots: names that do not overlap, a line to the finish
7. The photo together: everybody looks into the camera and does the same gesture, place and names in the corner
8. Names, bubbles and "Play alone" with `hud` on a small telephone, in Thai and in English
9. Milliseconds a picture with 40 others in sight (goal: under 1 ms of the main thread), triangles with four bodies and two vehicles in full
10. Bring COST.md up to date with the figures of `many.sh`, so that the owner decides on what is true

## The three postcards
1. Golden hour: five scooters in convoy along the coast road of Phuket, names over the heads, the sea on the left, taken from the last one
2. Night in the rain: Yaowarat from the back seat of a friend's tuk-tuk, neon on the wet street, another tuk-tuk full of friends alongside
3. Close enough to touch: four players close together for the photo in front of Wat Arun, one waves, one wais, one looks at the wrong camera
