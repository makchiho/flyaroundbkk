# The world of the other players

One Cloudflare Worker with two kinds of Durable Objects. It only passes on what players near each other send; the page itself stays where it is.

| file | what |
|---|---|
| `index.js` | the door: who may come in (origin, version, how many from one place), and to which hall |
| `gate.js` | one object that counts: players, what the day has cost so far, which hall carries which part of the country |
| `hall.js` | up to 60 players: who sees whom, how often, seats, blocking, checking everything that comes in |
| `limits.js` | **every limit in one place** |
| `COST.md` | the sums behind them |
| `bots.mjs`, `test.mjs`, `pages.mjs`, `dev.sh` | players made of arithmetic, tests of the server, the real client twice, the server on one's own machine |

Messages, names and phrases are shared with the page: `js/play/online/{wire,words}.js`. A change of the messages needs a higher `VERSION` there,
and server and page brought out together; pages of the old version then play alone until they are loaded again.

## On one's own machine
```
npm i wrangler ws                      # somewhere outside the repository, then WRANGLER=.../node_modules/.bin/wrangler
server/dev.sh                          # port 8791; WORLD=yes server/dev.sh: with the open world
node server/test.mjs                   # starts and stops a server of its own on 8791
node server/pages.mjs                  # two real clients meet (with dev.sh running)
node tools/test/online-same.mjs        # two pages: the same trains, weather, lightning, people and lights at the same moment; needs no server
node tools/test/online-words.mjs       # nothing but ready phrases and names from the lists reaches a screen; needs no server
node server/bots.mjs 30 60             # 30 players for a minute
http://localhost:8800/?online=8791     # the game with them in it (the page has to come from port 8800, or change ORIGINS in dev.sh)
```

## Bringing it out
Nothing of this has been done. It takes an account at Cloudflare and about five minutes.
1. `server/wrangler.jsonc`: `ORIGINS` must hold the exact address of the page, several with a space between them.
2. `cd server && npx wrangler login && npx wrangler deploy`. This creates the Worker `flyaroundbkk-online`, its two classes of objects with
   SQLite storage and the rate limit. No database, no domain, no secret has to be made. It prints `https://flyaroundbkk-online.NAME.workers.dev`.
3. `js/play/online/index.js`: `SERVER = 'wss://flyaroundbkk-online.NAME.workers.dev'`, and bring out the page. If the page is sent with a
   content security policy, `connect-src` needs that address too.
4. After the first busy day look at Workers & Pages > flyaroundbkk-online > Metrics: requests, and *duration* of the Durable Objects (COST.md).

**Only rooms, or an open world:** `WORLD` in `wrangler.jsonc` is `no`: players meet only in rooms, by link or code. With `yes` strangers meet in an
open world as well, and the page offers it by itself, within a day. Read `docs/thailand/SAFETY.md` before.

**Off again:** `npx wrangler deploy --var OPEN:no` closes the door, puts out whoever is in, and everybody plays alone; or empty `SERVER` in the page;
`npx wrangler delete` removes everything. Nothing is lost, for nothing is kept.

## What is known about players
A number made from a random secret of the browser tab, a name out of two lists, clothes and vehicle, the place: in memory and with the open
connection, gone when it closes. A second random number stays on the device, so that somebody hidden stays hidden in a new tab: only the server is told
it, and forgets it with the connection. Who has hidden somebody keeps a mark made of both numbers, from which nobody can tell who it was. Addresses are only used to count how many connections come from one: as a number made with a salt that changes
every day, kept with the connection. The gate stores counts, the names of areas and of rooms in use, never who. Logs are off in `wrangler.jsonc`
on purpose: Cloudflare's own logs would keep addresses.

There is no text anywhere in the messages, only numbers of phrases and names, looked up in the lists of `words.js` by whoever receives them. The
server turns away numbers that are not on the lists and, among the clothes, anything that could be a letter; the page would show a harmless name
even if one came through. So nobody can write anything to anybody, with a changed page either.

What it cannot do: tell a child from an adult or stop anybody who writes a page of their own from lying about where they are, within what a player
could do anyway. The checks keep that from hurting the others.
