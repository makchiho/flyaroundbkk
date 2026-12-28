# The world of the other players

One Cloudflare Worker with two kinds of Durable Objects. It only passes on what players near each other send; the page itself stays where it is.

| file | what |
|---|---|
| `index.js` | the door: who may come in (origin, version, how many from one place), and to which hall |
| `gate.js` | one object that counts: players, what the day has cost so far, which hall carries which part of the country |
| `hall.js` | up to 60 players: who sees whom, how often, seats, blocking, checking everything that comes in |
| `limits.js` | **every limit in one place** |
| `COST.md` | the sums behind them |
| `pack.mjs`, `check.mjs` | what goes up, made without an account; is it up and right |
| `bots.mjs`, `test.mjs`, `pages.mjs`, `dev.sh` | players made of arithmetic, tests of the server, the real client twice, the server on one's own machine |

Messages, names and phrases are shared with the page: `js/play/online/{wire,words}.js`. A change of the messages needs a higher `VERSION` there,
and server and page brought out together; pages of the old version then play alone until they are loaded again.

## On one's own machine
```
npm i wrangler ws                      # somewhere outside the repository, then WRANGLER=.../node_modules/.bin/wrangler
server/dev.sh                          # port 8791; WORLD=yes server/dev.sh: with the open world
node server/test.mjs                   # starts and stops a server of its own on 8791
node server/pages.mjs                  # two real clients meet (with dev.sh running)
node server/sixteen.mjs                # a full room, eight cars and eight on foot: is anybody missing, does anybody jump (with dev.sh running)
node tools/test/online-same.mjs        # two pages: the same trains, weather, lightning, people and lights at the same moment; needs no server
node tools/test/online-words.mjs       # nothing but ready phrases and names from the lists reaches a screen; needs no server
node server/bots.mjs 30 60             # 30 players for a minute
http://localhost:8800/?online=8791     # the game with them in it (the page has to come from port 8800, or change ORIGINS in dev.sh)
```

## Bringing it out
Nothing of this has been done; it needs the owner's yes. About five minutes, by nothing but requests; whoever has `wrangler login` can do 4 and 5
with `npx wrangler deploy` in `server/` instead. `ACC` is the number of the account, `KEY` a token with the one right *Workers Scripts: Edit* on that
account alone (Cloudflare's page > My profile > API tokens), typed into the shell and never into a file of the repository.
```
API=https://api.cloudflare.com/client/v4/accounts/$ACC/workers
AUTH="Authorization: Bearer $KEY"
```
1. **The address of the page.** `ORIGINS` in `wrangler.jsonc` must be exactly what the browser shows, without a slash at the end; several with a space
   between them. Any other page is refused, previews of the page as well.
2. **Make what goes up.** `node server/pack.mjs /tmp/up` asks nobody and sends nothing. It writes `index.js` (the whole server, 48 kB),
   `metadata.json` and, for later, `closed.json`. Read what it prints: `OPEN yes, WORLD no`.
3. **Look before.** The first must give a name (`"subdomain":"NAME"`), the second must say 404, or something of that name is there already.
   ```
   curl -sS -H "$AUTH" $API/subdomain
   curl -sS -o /dev/null -w '%{http_code}\n' -H "$AUTH" $API/scripts/flyaroundbkk-online/settings
   ```
   No name yet: `curl -sS -X PUT -H "$AUTH" -H 'Content-Type: application/json' --data '{"subdomain":"NAME"}' $API/subdomain`. It becomes part of the
   address, for all to see and for every Worker of the account.
4. **Upload.** No page knows of it yet.
   ```
   curl -sS -X PUT -H "$AUTH" $API/scripts/flyaroundbkk-online \
     -F 'metadata=@/tmp/up/metadata.json;type=application/json' \
     -F 'index.js=@/tmp/up/index.js;type=application/javascript+module'
   ```
   `metadata.json` is this, on one line. `exports` makes the two classes of objects with SQLite storage; it takes the place of `migrations`, and the two
   may not be sent together:
   ```
   { "main_module": "index.js", "compatibility_date": "2026-12-20",
     "bindings": [
       { "name": "ORIGINS", "type": "plain_text", "text": "https://flyaroundbkk-test.pk-code-pk.workers.dev https://flyaroundbkk.vercel.app" },
       { "name": "OPEN", "type": "plain_text", "text": "yes" },
       { "name": "WORLD", "type": "plain_text", "text": "no" },
       { "name": "GATE", "type": "durable_object_namespace", "class_name": "Gate" },
       { "name": "HALL", "type": "durable_object_namespace", "class_name": "Hall" },
       { "name": "DOOR", "type": "ratelimit", "namespace_id": "8791", "simple": { "limit": 20, "period": 60 } } ],
     "exports": { "Gate": { "type": "durable-object", "storage": "sqlite" }, "Hall": { "type": "durable-object", "storage": "sqlite" } },
     "code_update_strategy": { "mode": "immediate" },
     "observability": { "enabled": false } }
   ```
5. **Open the address**, and none for previews:
   ```
   curl -sS -X POST -H "$AUTH" -H 'Content-Type: application/json' \
     --data '{"enabled":true,"previews_enabled":false}' $API/scripts/flyaroundbkk-online/subdomain
   ```
   It is `https://flyaroundbkk-online.NAME.workers.dev`. A new name may take some minutes to be found.
6. **Check it**, before any page knows of it. Every answer above must hold `"success":true`; then
   ```
   curl -sS -H "$AUTH" $API/scripts/flyaroundbkk-online/settings        # the six bindings, WORLD no
   curl -sS -H "$AUTH" $API/scripts/flyaroundbkk-online/subdomain       # enabled true, previews_enabled false
   node server/check.mjs wss://flyaroundbkk-online.NAME.workers.dev https://flyaroundbkk.vercel.app
   ```
   The last lets two made-up players meet in a room of their own, and tries a wrong page and a visit without a room: four times `ok`.
7. **Tell the page.** One line in one file, `js/play/online/index.js`: `SERVER = 'wss://flyaroundbkk-online.NAME.workers.dev'`, and bring out the page.
   While it is empty nothing is asked of any server and the menu does not mention other players. The page has no content security policy today; if it
   ever gets one, `connect-src` needs that address.
8. **After the first busy day** look at Workers & Pages > flyaroundbkk-online > Metrics: requests, and *duration* of the Durable Objects (COST.md).
   Or ask `https://api.cloudflare.com/client/v4/graphql` for `durableObjectsInvocationsAdaptiveGroups` and `durableObjectsPeriodicGroups`; that
   takes the right *Account Analytics: Read* as well.

A new version of the server goes up with 2 and 4 alone. Everybody's line breaks for a moment and their pages knock again by themselves.

**Off again**, from the mildest to the last:
- **Shut the door**: 4 with `closed.json` in place of `metadata.json` (`npx wrangler deploy --var OPEN:no`). Everybody inside is put out and plays on
  alone; open pages ask again after an hour. `node server/check.mjs wss://... https://... closed` must say `ok` twice. Open again: 4 as it was.
- **Take the address away**: 5 with `"enabled":false`. Nobody new finds it; for those who are inside do the first as well.
- **Remove it all**, storage too: `curl -sS -X DELETE -H "$AUTH" "$API/scripts/flyaroundbkk-online?force=true"` (`npx wrangler delete`).
- Then empty `SERVER` in the page, or it goes on knocking now and then. Nothing is lost, for nothing is kept.

**How sure this is.** Step 4 and 5 are what wrangler 4.177 itself sends, recorded on this machine with a made-up account and compared with
Cloudflare's description of December 2026. No request has ever gone to Cloudflare. `immediate` is set because otherwise a change may take up to
300 seconds to reach those who are inside. Not known until it is tried: how long the putting out takes there (1.4 s here).

**Only rooms, or an open world:** `WORLD` in `wrangler.jsonc` is `no`: players meet only in rooms, by link or code. With `yes` strangers meet in an
open world as well, and the page offers it by itself, within a day. Read `docs/thailand/SAFETY.md` before.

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
