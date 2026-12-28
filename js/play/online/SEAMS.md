# Other players and the rest of the game

`js/mods.js` calls `init(ctx)` and `update(dt)`. Everything else goes through `play.online`, which is only there when there is a server
(`SERVER` in index.js; on this machine `?online=8791` with `server/dev.sh` running, `?online=no` switches it off). Always ask `play.online?.`.
Nothing in here ever throws at the player: no server, a full world or a day that is used up means playing alone.

## For the interface (js/play/hud/)
- `on`, `state` 'alone' | 'joining' | 'on' | 'full' | 'closed' (for today) | 'down' | 'old' (the page must be loaded again) | 'rooms' (the server has only rooms and I am in none), event `play.on('online', f)`
- `met`, `meet()`: before the button "Play together" has been pressed once, no line is opened and nobody is seen. Only that button calls `meet()`;
  `invited`: come by the link of a room and not asked yet, the interface opens the page "Together" by itself
- `alone`, `setAlone(yes)`, `many`; `name` { en, th }, `rename()`; `riders` 'all' | 'friends' | 'none', `setRiders(k)`; `mute`, `setMute(yes)`
- `near` = [{ id, name: { en, th }, E, N, y, yaw, d, friend, colour, vehicle, away, seen, say }]: `away` looks at the map just now (do not
  draw a name), `seen` false: a wall stands between, better no name. The list is kept in place and filled anew every picture
- `hide(id)`: neither sees the other again; `forgive()` lets all of them back
- `visit(id)`: asks a friend of my room whether I may come; only after a yes I am put a few steps behind them. false for strangers. Who is asked has
  `asks` with `visit: true`; no answer is a no. `world`: is there an open world at all; if not, offer only rooms. `hidden`: how many this device has hidden
- `sit(id)`: on a free seat of theirs
- `room` null | { code, link, open }, `makeRoom({ open })`, `joinRoom(code, { open })` -> false, `leaveRoom()`. A room is a world of its own;
  with `open` its friends meet among all the others and see each other from any distance. Links: `#room=CODE`, `#meet=CODE`
- `groups`, `say(one of them)`: phrases, gestures and things to do together in one. `said`: what I said myself, while its bubble stands
- `asks` null | { name, words, answer(yes) }; `game` the game I am in or null, `start()` (a race before all have come), `quit()`
- `play.on('player', (name, words) => {})`: somebody said something, for a line that is read aloud. `play.on('photo', ({ by, inn }) => {})`: now
- the evening of a festival: `play.tell('evening', { id: 'ping' | 'sa-si' } | null, mine)` from `js/th/lanna/evening.js`. With `mine` the friends of my
  room are asked, also those who come later; whoever says yes is taken there with `go(id, { with: true })` of that file. Whoever does not is asked no more
  and keeps their own ordinary evening. `null` ends it for me alone. Strangers never hear of it, and a server that does not know it is not told
- it asks for `hud.goal(E, N, name)`, `hud.way.goal`, `purse.add(baht, why)`, `play.jump(E, N, { mode, yaw })`

## For driving (js/play/drive.js)
- `play.online?.solids(x, z, r, out)`: the others' vehicles as `vehicles.solids` gives them, `yaw` as for `solid.moving()`, with `player` = id
- ran into one: react to it yourself, then `play.online.bump(player, ix, iz, { along, side }, [mx, mz])`: the speed they get from it in m/s in the scene
  (at most 15), where on their vehicle (-1 .. 1 of half its length and width), and the speed I got. Their picture gives way here at once. The other one
  hears `play.on('pushed', (ix, iz, id, { along, side }) => {})`: a knock at that place, already limited, and only what their own page has not felt by
  itself (`crash.js`, `tools/test/online-crash.mjs`). Among strangers nobody is pushed by whoever makes a sport of it
- read from `play.ride`: `id` (place in LIST), `matrix`, `speed`, `lit`, `colour` (three numbers, linear), and `variant`, `tone`, `seed` of `stand.look`
- a guest on somebody's seat is in the mode 'guest' ('aboard' is the trains' own), with `play.ride.guest` = true

## For the body (js/play/hero/)
- `extra()` for up to four others within 32 m: `look`, `place`, `pose`, `sit(ride, dt, seat)`, `show(yes)`. They are used again and again
- `pack(outfit())`: what I wear, at most 23 bytes, each below 64 (the server lets nothing pass that could be a letter). `unpack(bytes)` of nonsense gives something that makes sense. `random(number)` when there is nothing
- `sit(ride, dt, seat, doing)`: `doing` = `play.online?.doing` = null | { act, t }, what my hands do just now. Whoever sits my own body gives it on
- `aboard(matrix | null)`: from then on `place` and `pose` are in the axes of that carriage
- acts: `dance` and `cheer` beside the ones there are. New ones go at the end of ACTS in words.js

## For trains, ferries and planes (js/th/transit/)
What everybody has at the same place at the same time needs no messages, only the place inside. `js/th/transit/together.js` answers both questions:
- `play.online.carrier(id)` -> Matrix4 to scene metres, or null; id: a whole number below 2^32 that means the same car for all: line, train, way
  and carriage. Lines and carriages must therefore keep their order
- `play.online.aboard()` -> null | { id, x, y, z, yaw, sits }: where I am in there, in its own axes; yaw against its forward axis x
- `play.online.taken(x, y, z)` (scene): does another player sit there? The seats offered and the passengers made up leave that place free
- `craft.js`: the mode `wing`. Reads `transit.flying()` (kind, liv, seed, power, open, on) and draws with `poolFor` and `emit` as the parked ones are.
  A new kind goes at the end of its KINDS

## For the traffic (js/traffic.js)
`car.fade` 0 .. 1: another player is where only I have that car (`apart.js`). From 0.5 on it is not solid and not heard, at 1 it is not drawn, and after three
seconds it leaves. Whoever puts something on a car of the traffic looks at it. Friends on foot stand in `sim.guests`.

## For walking
`play.movers` gets the others' vehicles that stand still as boxes; moving ones go through whoever walks, so nobody is run over by a stranger.

## Sound
`play.on('honk', (x, y, z, vehicle) => {})` in scene metres, once for each time somebody presses the horn.
