# Played: what stands along the road and gives way

Driven in the real page (computer, 960x540, few details) with a hand that holds the gas, stepped picture by picture and looked at from outside:
`tools/dev/missions/live.cjs`. How bad: 1 stops or looks broken, 2 disturbs, 3 small.

| what | seen | fault | bad | state |
| --- | --- | --- | --- | --- |
| Siam, roti cart, bins, cones, signs | flies, tumbles, lies; the pickup keeps 36 km/h | a heavy cart was pushed along upright | 2 | mended: it goes over |
| Siam, evening kitchen between tables | 25 things at once | tabletops hit again and again climbed to the second floor | 2 | mended: a ceiling for what rises |
| Siam, rows of five scooters, tables with parasols, taxi rank | come apart into single things and fly | stood like walls | 1 | mended (`sets.js`) |
| Siam, Henri Dunant Road, posts at the kerb | fall and roll | one drove through them | 2 | mended |
| Yaowarat, stalls, tables, tents, heaps | 60 things over 25 m, 36 to 49 km/h | a stall stopped a pickup dead | 1 | mended (`sets.js`, `Field.shift` in `js/hero/pool.js`) |
| Yaowarat, a stall gone | | its sign and its steam hung in the air | 2 | mended |
| Yaowarat, Siam, guests at tables | | they sat on where no stool was | 2 | `people`: they jump up at 'knock' (their branch) |
| Asok, fruit stall, nine motorbikes, posts | fly | one drove through them | 2 | mended |
| Chiang Mai, planters, noodle stall, jars | shards, bowls, crates | | | right |
| Chiang Mai, concrete poles | hold | hit dead centre one drove through | 1 | mended by `drive` (their branch) |
| cabinets, phone boxes, letter boxes, cash machines | hold | one drove through them | 2 | mended (`js/hero/furniture.js`) |
| 400 m away and back | after 30 s all still lies, after 70 s all stands | | | right |
| Hua Hin, wide junctions | | the second traffic light stood in the opposite carriageway | 2 | mended (`signals.js`) |
| Hua Hin, Victory Monument | | hedge and kerbs of a median across a side street and on a ramp that has come down | 1 | mended (`rules.js`) |
| Chatuchak | | tables and kerbs on a street that belongs to the next cell; now the median is planted | 1 | mended (`collect.js`) |
| Yaowarat, market lanes | | barrows in the middle of lanes that cars use | 2 | moved to the side |
| Asok | | columns of the station stand in the outer lane, 3151..3250, 776..823 | 2 | `transit` |
| Korat, a stand that has shut | by day and at night | it flew off, and its posts and counter stayed as something unseen that stopped the car dead; so did every covered cart | 1 | mended (`loose.js`, `stalls.js`), tested |
| dust | | a few round balls | 3 | mended: large, middling and small puffs |
| motorbike, Chiang Mai, Yaowarat | tables, planters, bins fly, 34 to 63 km/h | against a heavy stall the rider goes down | | meant so |
| Siam on a phone (emulated iPhone 14) | tables, parasol, stools; the guests sit on the ground afterwards | | | right |
| Chiang Mai, garden walls of concrete | hold | | | right |
| stalls and tables from a moving car | | keepers and guests came at 26 to 70 m | 2 | mended: from 150 m on |

`tools/dev/roadside/inlane.js` lists what stands on every car lane within 300 m of the player: Siam, Asok, Silom, Sathorn, Thong Lo, Victory
Monument, Chatuchak, Khao San, Chiang Mai, Korat, Phuket, Hua Hin and a village in Isan have nothing of the roadside on a lane any more.

Cost: nobody hits anything: the list of what is near, 2.5 ms once in 1.5 s while driving. 25 to 30 flying: 0.3 to 0.6 ms a picture in the page,
0.05 ms in Node. No program is compiled at the crash.

Not played: with real fingers on the phone; a petrol station and a market of tents were looked at but not hit; fences, hydrants, big signs; the merged models of Gaysorn
(`few`), Chatuchak's and Lumphini's own copies (cars go through or are held as before).
