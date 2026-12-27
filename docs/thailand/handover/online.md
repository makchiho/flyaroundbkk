# Handover: other players

For whoever takes over the other players. Read `docs/thailand/BRIEF.md` first, then this, then `js/play/online/SEAMS.md` (what the other parts call),
`server/README.md` and `server/COST.md`. What a stranger can do to a child: `docs/thailand/SAFETY.md`.

**Two sentences before all others.** There is no server: nothing has ever been put on Cloudflare, the owner knows the costs and has not decided. Until
the owner has said yes to the lead, nobody deploys, logs in at Cloudflare or touches that account; everything is tried with `wrangler dev` on this
machine. And: the other players in pictures of the whole game are programs on lines of their own (`friends.js`); two people at two computers have
never played it, nor has anybody seen it move at full speed.

## What stands and where
- `js/play/online/index.js` the part as the game sees it: `play.online`, who is near, phrases, seats, rooms, questions, look. `SERVER = ''` = off
- `net.js` connection, one or two halls, back after a break, clock, who hears what; `wire.js` the binary messages, shared with the server; `VERSION`
- `track.js` prediction and smoothing of others; `clock.js` the one clock for everybody (`clock`, `dice`), used by trains, people, weather, waves, sound
- `me.js` what I say about myself; `others.js` how others look (body, vehicle in full, or as passer-by and as traffic further away); `ride.js` the
  mode `guest` on somebody's back seat; `craft.js` what others fly themselves (mode `wing`); `together.js` taxi with a real guest, race, convoy, photo; `words.js` all names, phrases, gestures
- `js/play/online/test.html`, `test.js` two halves of one page, two players, a real server between them
- `js/play/hud/folks.js`, `rooms.js`, `panels.js` belong to `hud`: names over heads, phrases, menu "together"
- `server/index.js` the door, `gate.js` counts and closes when the day's share is used up, `hall.js` up to 60 players, `limits.js` every limit
- **How it begins** (`SAFETY.md`): only rooms (`WORLD` = `no`), seats for friends only. `tools/dev/online/server.sh` has the open world on, for bots and
  friends without a room; `WORLD=no tools/dev/online/server.sh start` is the real beginning
- `server/bots.mjs` many players, `server/test.mjs` the server, `server/pages.mjs` the real client twice

## How to try it
`tools/dev/online/` finds the workshop in `$HOME/thai` (or `$THAI`); the checkout has to be called `online` there, or set `CO`.
- `tools/dev/online/test.sh` everything without a picture, side by side, about two minutes; `test.sh node`, `test.sh server`, `test.sh pages [a word of one
  part]` for a part of it
- `tools/dev/online/server.sh start | stop | log | day` the world on port 8791; gets wrangler the first time. Then the game with others in it is
  `http://localhost:8800/online/index.html?online=8791`
- `tools/dev/online/two.sh $HOME/thai/shots/two.png walk seat drive` the screens of two players side by side, a row for each word
- `tools/dev/online/bench.cjs start &` keeps that same page open: a picture in seconds instead of minutes, see its first lines
- `tools/dev/online/friends.js` other players in the whole game, for `play.js`: `friend({...})`, `crowd(n, r)`, `seat(i, j)`, `ridewith(i)`, `cost()`,
  `names()`. Its first lines show a call. `index.html?still` has other players in it only with `&online=PORT`, names and bubbles only with `&hud`
- `tools/dev/online/many.sh 200` 200 players and what they cost
- `node tools/test/online-same.mjs [map] [-v]` two players see the same trains, rain, lightning, people and lights at the same moment. No server
- `node tools/test/online-words.mjs` 20,000 forged messages: only ready phrases and names from the lists get through. No server
- `node tools/test/online-aboard.mjs` walking about in a moving train, in numbers. `node tools/test/online-bodies.mjs` bodies and vehicles moved and dressed as strangers might. No server; `online-track.mjs` smoothness in numbers

## State of the tests
All pass with the messages as they are now, after the last merge of `thailand` (figures: `COST.md`):
- `server/test.mjs rooms`, `server/pages.mjs rooms`: as it would go out, without an open world: asked before anybody comes, hidden stays hidden in a new
  tab. `closing`: `OPEN` = `no` while people are inside, on a copy of the server whose settings change while it runs. The others run with `WORLD=yes`
- `server/test.mjs open` 16 parts: meet, race, taxi, seat, private room, block, a hall that slept, a broken line, rubbish, forged words and names,
  too fast, wrong origin and old pages; `full`: the world is full, the day's share is used up; `halls`: several halls and their borders
- `server/pages.mjs`: the real client twice, one device 47 s slow: walk, drive side by side at 60 km/h (0.3 to 0.5 m off), bump, phrase, the right seat on
  both sides, taxi with pay, photo, convoy, race, hide, play alone, room by link, two in one running train (within 6 cm of their places)
- `online-gone`: the world full, closed, silent, forbidden, of another version, or gone while one sits on a back seat: the game goes on alone, no
  word, no error. It found that an outdated page asked at every picture
- `online-gate`: no connection of any kind before the button "Play together", whatever else is done, nor by a friend's link
- `online-stride`: nobody does the splits after a pause of the page or at three pictures a second (it was up to 3.9 m between the feet)
- `online-apart`: which cars fade and which stay. In the whole game (Yaowarat, a friend in the road, one crossing, one driving against the traffic)
  335 pictures had a car of mine where a friend was, and in none of them was it to be seen
- `online-words`, `online-track`, `online-aboard`, `online-bodies` (225,000 frames, 20 kinds of vehicles in every make), `online-same` with and without `map`

## State of the picture
Light page, two players: walking, back seat of a tuk-tuk and waving from it, one roof on both screens, two in one train at the same place on both.
Whole game, others as programs: Yaowarat at dusk and at night in the rain, on foot and from the back seat of a tuk-tuk, a second tuk-tuk with a guest
alongside, names, bubbles, "Get in"; with 60 around. Repaired on the way: the back seat took the place of the trains' mode; the hint "Get off" flickered;
the view key did nothing for a guest; names of a crowd lay on top of each other; whoever flew a small aeroplane was a person standing in the sky;
a driver vanished for some seconds whenever one came close, because their detailed body was still being made (now the simple one stays until it is there).
Thalang Road in Phuket from the pillion of a scooter, from behind and through the eyes; helicopter, paramotor and balloon of others over Promthep Cape.
**Not seen**: an aeroplane of another player from close by in the whole game, a ferry together, and anything of it in motion at full speed.

## What is known to be weak, worst first
1. Two people at two computers have never tried it. Everything here was drawn slowly on a machine without a graphics card
2. Traffic is each page's own. A car that only you see fades where a friend is (`apart.js`), and drivers stop for friends on foot, so nobody stands in a
   car any more; but two friends still do not see the same cars. Shared ones would need one page that steers them for the others
3. In a train a friend is shown 0.4 s late and at worst 1.8 m from their place (a message lost just when they turn round), 8 cm on average
4. Aeroplanes flown by others: seen from the ground only; the airscrew turns at one speed, the burner is on or off. Airliners cannot be boarded at all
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
`js/traffic.js`, `js/traffic/shade.js`, `shade-win.js` (`car.fade`: flags from 32 on), `js/play/vehicles.js`, `js/mod/sound.js`, `js/th/folk/aboard.js` (a car that
has faded is not solid, not heard and carries nobody);
`js/play/hero/motion.js`, `gait.js` (`carry`: the feet come along when the body has gone further than the legs had time for);
`js/play/hud/rooms.js`, `say.js`, `play.css` (`first`: what the others see of me; its button is the only way in), `js/play/hud/index.js` (opens it for whoever comes by a link);
`js/mods.js` (entry); `js/mod/people.js` (`settle()`: seed from country metres); `js/traffic/net.js` (phase of the lights from country metres);
`js/traffic/sim.js` and `js/traffic.js` (`settle()`, `onTime`, jumps of the clock); `js/mod/weather.js` (`spot`, `cut` after a jump, how wet the streets
already are); `js/play/drive.js` (`play.online?.doing` to `hero.sit`); `js/play/hero/index.js` (`sit` with a gesture, `aboard`), `motion.js` (looped
gestures end softly); `js/th/transit/ride.js`, `riders.js` (seats of other players stay free), `together.js` (`sits`), `index.js` (`hold(true)`);
`js/play/hero/gait.js` (one condition: a foot lifted early crashed the walk in one of seven tries with uneven frames).

## Who waits for whom
- We wait for the owner's yes or no (through the lead). `js/th/transit/together.js` belongs to `transit` and fills in `carrier` and `aboard`
- `hud` shows what `play.online` says; tell them when a field changes. `drive` gives `play.ride.stand.look`, and calls `solids` and `bump`

## What they cost a page
Whole game, Yaowarat, processor of a small server that was busy drawing: 0.6 ms of each picture with 3 others, 0.8 with 19, 1.2 with 59 (the slowest
5 %: 0.9, 1.0, 1.6). Most of it are the two or three bodies and the vehicle that are built in full; everybody else is about 0.01 ms.

## The next steps
1. Two computers, two people, twenty minutes. Write down whatever makes them laugh for the wrong reason
2. `online-same.mjs` for boats, buses, planes, animals and the middle of Bangkok
3. A ferry together (the sums are the same as in a train, nobody has looked)
4. A convoy of five and a race through real streets, all moving
5. The photo together: everybody looks into the camera and does the same gesture, place and names in the corner
6. Names, bubbles and "Play alone" with `hud` on a small telephone, in Thai and in English

## The three postcards
In `docs/thailand/shots/`. The other players in them are programs, the pictures are the game as it is, with its own names and bubbles.
1. `online-1.jpg` late afternoon: a convoy through Thalang Road in Phuket, from a friend's scooter
2. `online-2.jpg` night in the rain: Yaowarat from the back seat of a friend's tuk-tuk, another with a guest alongside
3. `online-3.jpg` sunset: friends together at Promthep Cape, others in the air over the sea. Meant for Wat Arun, which is not built yet
