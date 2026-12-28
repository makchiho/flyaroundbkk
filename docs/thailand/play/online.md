# Played through: together with others

What was played, what was wrong, and who mends it. Kinds: 1 stops the game or looks broken, 2 disturbs, 3 small. Everything against the server on our own
machine (`server/dev.sh`, rooms by link only). The two pages are whole games, a computer with keys and a phone; the machine has no graphics card and makes
about one picture a second with them, so smoothness is judged by the sums below, not by eye.

| played | with | how far |
| --- | --- | --- |
| open the link on a phone, say yes, be brought to the friend | two pages | all of it, by touch; also pressed before the game was there |
| walk, two cars, one into the back of the other, ride along, get out | two pages | seen by both alike: 0.5 to 0.7 m off on the average while they crash, a dent on each car |
| the network gone for 25 s, back; page closed and loaded again | two pages | all of it |
| hide, show again, leave the room | two pages | all of it, before today's changes |
| four in one street, one drives into another, one closes the page | four pages, two of them phones | all of it |
| a photo together, a race (won by the one who drove), the first three scenes of a story for two | two pages | the guest did not drive in the race; the story up to getting into the tuk-tuk |
| eighteen crashes at 25, 100 and 180 ms | sums, `tools/test/online-crash.mjs` | end as in one world, but for "into the side of one that drives by", see below |
| a full room: eight cars, eight on foot | sixteen times the game's own code without a picture, `server/sixteen.mjs` | 34,000 pictures: nobody missing, no jump over 0.11 m, 0.7 ms a picture |

| what was wrong | kind | |
| --- | --- | --- |
| whoever opened a friend's link saw the three stories and not a word of the invitation; it came only after Walk or Drive | 1 | mended: it is the first thing one reads, and says how it stands until one is with the friend |
| whoever was not heard of for 25 s (lost network, a tunnel) was never seen again by the other, though the line was well | 1 | mended, `online-gone.mjs back` |
| two cars that met were each thrown back twice | 1 | mended, `online-crash.mjs` |
| a page under ten pictures a second told a speed it did not make: the others saw it far ahead, jumping back | 2 | mended, `online-pace.mjs` |
| the car one hit in the tail did not turn on one's own page until the other had answered | 2 | mended |
| asking to come ran out after 15 s | 2 | mended, half a minute |
| friends who press the same word arrived at the same spot, one body or car inside the other; the cars pushed each other off the road | 1 | mended: one of the two steps aside or stands behind; `server/pages.mjs rooms` |
| a photo together with somebody 7 to 15 m away showed each of them alone | 2 | mended: whoever says yes stands beside the one who asked |
| names of friends in a row lay on each other | 2 | mended, `online-names.mjs` |
| Loy Krathong at Sukhothai did not load after a function had moved | 1 | mended, `js/th/sa-si/afloat.js` |
| into the side of one that drives by: both pages end alike, but not as in one world, where the car behind would just have missed | 3 | stays: it is the delay of the line |
| everybody begins in the same shirt: two new friends look like twins | 3 | for `hero`: another outfit by lot for whoever has not chosen |
| after a reload one is over Bangkok again, not where one was; the first page leads back to the friend | 3 | stays |

Not played with today's game: sleep, a story for two to its end, a phone that sleeps for minutes, more than four whole pages. On 27 December they were, and
their tests pass. Not to be had here: a real phone, a real mobile network.
