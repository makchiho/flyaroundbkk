# What the other players cost

Prices and limits as Cloudflare gave them in December 2026; players as measured with `bots.mjs` against the server on one machine.
Nothing has been measured on Cloudflare itself, because nothing has been put there yet.

## What is counted
| in a day, free plan, whole account | allowance | what this world does with it |
|---|---|---|
| requests to Durable Objects | 100,000 | one **unit** for 20 messages that come in, one for a connection; what goes out is free |
| time of Durable Objects | 13,000 GB-s = 101,562 s of one object | the objects may hibernate: Cloudflare charges only the time they compute |
| requests to Workers | 100,000 | one for each connection |
| rows written | 100,000 | one for each connection, one for 1,000 messages |

When an allowance is used up, **every** Worker or object of the account that needs it stops until 00:00 UTC. So this world takes at most 65 % of
each (`SHARE` in `limits.js`), counts itself and closes before that: "the world is full for today", and everybody plays on alone.

## What a player costs
A page speaks only when the others would guess wrong: they carry on with the last speed and bend, so somebody who drives straight on, stands or
looks at the map says nothing. How often it speaks at most depends on how near the nearest other player is; with nobody near it is once in some
seconds. The server decides who hears what, how often, and that costs nothing.

| measured | messages/s each | bytes each | units an hour | hours of play from 65,000 units |
|---|---|---|---|---|
| 2 players side by side | 0.43 | 30 | 78 | 830 |
| 30 within 300 m, everybody in everybody's sight | 1.06 | 31 | 191 | 340 |
| 30 within 3 km, 40 % of them alone in the country | 0.25 | 31 | 46 | 1,420 |
| 21 within 50 m, everybody walks or drives about | 1.12 | 26 | 202 | 320 |
| 61 within 50 m, the same (a full hall in one square) | 1.00 | 25 | 180 | 360 |
| 200 within 2.5 km, 20 % alone; each sees 40 others | 0.42 | 37 | 75 | 860 |

An hour with two connections of 30 minutes adds 4 units. From the server: 10 messages and 0.4 kB a second for each player in the last
row; 0.6 kB a second with 20 others within 50 m, 1.6 kB with 60 (57 messages): 5.6 MB for an hour in the thickest crowd there can be.

## The free plan
- **By messages**: 340 to 1,400 hours of play a day, 860 in a normal mixture: 36 players round the clock, or 60 for 14 hours.
- **By time, if it were charged as long as the object stays in memory** (it should not be): 66,000 s, 18 hours a day with somebody there. One
  hall holds the whole country, so it does not matter how many they are. `limits.js` counts this way for now, to be on the safe side.
- **Set**: 60 players at once, 20,000 connections a day. From half of the day's share on, pages are asked to speak less often (to 70, 50, 35 %).

So: **up to 60 at once, 30 to 40 on average over the day, for nothing**, with 35 % of the account left to the other workers.

## The paid plan: $5 a month, for the whole account
Included each month: 1 million units, 400,000 GB-s, 10 million Worker requests, 50 million rows. Then $0.15 a million units, $12.50 a million GB-s,
$0.30 a million requests. Nothing is cut off at the end of an allowance; a spending limit can be set on the dashboard.

| players at once, all day, all month | 100 | 1,000 |
|---|---|---|
| hours of play (× 730) | 73,000 | 730,000 |
| units (× 79) | 5.8 million | 58 million |
| for units | $0.75 | $8.55 |
| halls of 45 to 60 players, and the gate | 3 + 1 | 23 + 1 |
| time, if charged for all of the month (336,000 GB-s each) | 1.3 million GB-s: $12.50 | 8.1 million GB-s: $100 |
| connections, two an hour | 0.15 million: in the $5 | 1.5 million: in the $5 |
| **a month, with the $5** | **$6 to $18** | **$14 to $114** |

The low figure holds if time is charged as Cloudflare describes it, the high one if objects were charged for every second in memory. With 100 or
1,000 players at the peak and a third of that on average, it is a third of what is above the $5. If everybody stood in one place (191 units an
hour) the row for units would be 2.5 times as much.

To go there: `players`, `halls` (players ÷ 45, rounded up), `SHARE` with the allowances of the month ÷ 30 in `limits.js`, then deploy. The
halls share the country and pages near a border listen to two of them; tried here with several halls side by side, not with 1,000 players.

## What the limits do not cover
- **The address of the server is public.** Whoever wants to do harm can call it without the game. Refused calls never reach an object, but each is
  one of the 100,000 Worker requests a day of the *whole account*; the limit for each address (20 a minute) stops one caller from coming in, not
  the counting. The only complete protection of the other workers is an account of its own for this one (free, five minutes), or the paid plan
  with a spending limit. `OPEN: "no"` or `wrangler delete` ends it at once.
- **Somebody who plays by the rules, but without pause.** One connection may send 3 messages a second in the long run (540 units an hour), one
  address have 10 of them. A few such callers can use up the day's share: then this world is closed until 00:00 UTC, the rest of the account is not
  touched.
- **After the first busy day** compare *Durable Objects > Duration* on the dashboard with what is written here. If it is a few hundred GB-s, set
  `awake: Infinity` in `limits.js`.
