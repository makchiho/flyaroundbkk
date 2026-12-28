# Playing together: what you would be switching on

The server is up since 28 December, in your account at Cloudflare, for rooms by link only. The game does not look for it yet: nobody plays together until its
address stands in the page, and that comes once playing together has been tried out. The ten things to know:

1. **What is switched on:** a small server at Cloudflare that passes on where players are, so that friends see each other in the same Thailand. The game itself stays where it is.
2. **Who meets whom:** only people who have the link or the code of the same room, 16 at most. Since 28 December, evening, the second switch is on as well: everybody who is online meets in one Thailand, 60 at the same moment at most, and whoever does not want that presses "Singleplayer".
3. **What they can do together:** ride in one vehicle, train or ferry, drive in a row, race, take one picture together, play a story for two, go to the evening of the lanterns.
4. **10 visitors a day:** $0. It uses about 1 % of what Cloudflare gives away each day.
5. **100 visitors a day:** $0, about 5 to 10 %.
6. **1,000 visitors a day:** $0, but at the edge. 60 can play at the same moment; whoever comes after that, or once the day's share is used up, plays alone until there is room, or until 7 in the morning in Thailand. On the free plan there is no bill: it stops, it does not charge. The paid plan starts at $5 a month and can cost more with many players; set a spending limit there first.
7. **What others can do to a player:** wave, use ready-made phrases, ask "Come along?", crash into their vehicle (it is pushed and dented, nobody is hurt), sit on a free seat. Each of them can be hidden with one press; it holds until they come back with another device or browser.
8. **What they cannot do:** write or say anything of their own, send pictures or links, see a real name, an age or a real place, move somebody without a yes, or hold somebody on a seat.
9. **What stays open:** the server cannot tell a child from an adult, and a room is as private as its link. Whoever gets the link comes in. More in [SAFETY.md](SAFETY.md).
10. **Switching it off:** one command, `npx wrangler deploy --var OPEN:no` in the folder `server`, or the same switch (`OPEN` = `no`) on Cloudflare's page. Everybody is out and plays on alone (1.4 seconds with four players on our own machine; not yet tried at Cloudflare). Nothing is lost, because nothing is kept.

## How sure are the numbers?
They are worked out, not measured: the messages were counted with made-up players on one machine, the prices are Cloudflare's of December 2026
([COST.md](../../server/COST.md)). Taken as a visit: half an hour together with friends, 100 to 200 units an hour, of 100,000 a day. The share
the game allows itself is 65 %, so that other things in the same account go on working. One doubt is left: whether Cloudflare counts the time in
which players are connected but silent. The game assumes the worse, and may then close for the last hours of a day on which somebody is always
there. After the first busy day the answer stands on Cloudflare's page.

## What is left to do
The address of the server goes into the page (one line) as soon as the tries with two and more players are good. Each new version of the server goes up
together with the page: the steps are in [server/README.md](../../server/README.md), "Bringing it out".
