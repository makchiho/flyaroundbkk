# Handover: missions (the story)

"Many Happy Returns" / "คืนนี้คืนใคร": the lost-property room of the old Bangkok station keeps 77 things nobody ever came for, one from each
province. The player begins by sitting down in tuk-tuk No. 1 (item 1, "do not sit"), which flies, and brings them home one by one. The story
closes on Loy Krathong night. Item 77 is Jaem herself, who runs the room. Mek, 72, the voice of radio 77.7, sits in foggy Betong.
88 missions: 32 on the main line (`bkk/ north/ isan/ east/ south/ end/`), 56 off it (`side/ small/`), every text in Thai and English.

**The honest state in one line: a robot plays all 88 in plain Node, and nobody has yet seen a single one played in the page.**

## What stands, and where
All in `js/play/missions/`; `README.md` there is the interface for the others.
- `steps.js` the words missions are written with (go, ride, say, meet, scene, fly, race, chase, follow, find, photo, cook, tune, carry, sneak, hold, choose, wait, leap, title ...)
- `engine.js` plays one mission; knows neither page nor three.js. The world comes in as `W`, the picture goes out as `ui`. Checkpoint before every step, kind failing, `share()`/`adopt()` for playing together
- `cond.js` conditions, `rides.js` paces of vehicles, `mover.js` rivals and those one follows
- `story/*.js`, `side/*.js` the missions as data. `cast.js` the people: voice, looks, where they are by the hour. `items.js` the 77 things
- `places.js` about 400 places, `ways.js` the lines of races: **written by a script**, do not edit by hand (`tools/dev/missions/`)
- `points.js` which places are points of a famous place that somebody built (`'place/point'`): while it stands, its own point is the goal
- `world.js` is `W` in the game: people, vehicles, moving the player, hour, weather, sounds. `stage.js` cameras of the scenes. `bodies.js` looks and gestures for `js/th/folk`
- `book.js`, `save.js` what is done and open, kept on the device. `index.js` ties it to the page: `play.story`, `play.missions.list()`, `play.hands`
- `js/th/hua-lamphong/` the old station, **a first sketch**, kept off the map by `example: true` in place.js (see below)
- Lines of mine in files of others: `js/mods.js` (import, last in `mods`); `js/play/index.js` (`play.hands?.(play.input)` after `play.read`); `js/play/hud/index.js` and `play.css` (the story may speak during the flight: `air` and the list of `#hud.air`); `js/play/vehicles.js` (`labelOf` exported, the same line as in the branch of drive)

## How to look at it
- `node tools/test/missions.mjs [part of id] [--times] [--cues]` 45 s for all: a robot plays every mission, every answer, every failure, lost races; checks texts, places, lengths. Now "30 things wrong", listed below
- `node tools/test/stage.mjs` 40 s: the camera through all 133 scenes: nobody hidden, nobody in the lens. Clean
- `node tools/dev/missions/steps.mjs bkk/sit` prints a mission step by step; `about.mjs` all of them; `race.mjs isan/rocket` a race second by second
- `S/tools/heavy.sh node tools/dev/missions/run.mjs bkk/sit --real 900`: the **whole page in Node** on a card that draws nothing, `auto.js` plays the mission in it. Needs 1.2 to 1.5 GB. It prints each step reached, `lifted` where the robot was stuck, every error, and `== bkk/sit DONE` at the end. `dummy/` is the pretended browser
- The same in the browser with pictures (never got through here, 423 s to come up and then no memory): `node S/tools/play.js missions $HOME/thai/shots/missions-a.png --at 100.5123,13.7435 --mode fly --log --js "code" "5; shot; 5; shot"`. A `js=` step cannot hold a `;`. Begin a story with `js=play.story.start('bkk/sit')`, read `js=JSON.stringify(play.story.run.ui.goal)`
- `node tools/sketch.mjs hua-lamphong out.png "look(0,8,0,75,20,10)" "eye(0,2.2,-2,0,6,-60,75)"` the station in 3 s, colours only

## What has really been seen, and what never
Seen: the robot's results; the numbers of the cameras; the station as a coloured sketch (`docs/thailand/shots/missions-station-sketch.jpg`).
The page in Node came up in 181 s and `bkk/sit` ran to its third step (the opening words, taking the handlebars, then the flight). There the
robot of that time was put back every 45 s although the flight to the station is 2 km. `auto.js` now waits 160 s and flies to the gate it was
sent to, and `dummy/page.mjs` gives written HTML children (hud needed them). **Both repairs have not been run.**
Never seen: any person, scene, camera, dialogue or result card of a mission in a picture; walking into a scene; people of the story in daily life
(`world.life`); two players in one mission; music and noises.

## Known faults, worst first
1. Nothing proves that a mission can be finished in the page. That comes before everything else.
2. `tools/test/missions.mjs`, 30 complaints. Five where the robot cannot finish: `east/light` step 6, `south/pole` 1, `side/phrae` 1 (cooking missed) and 2, `side/tak` 3: it spills what it carries. The robot must slow down for `carry`, or the loads are too strict for people as well: decide after trying by hand. The rest is length: too long above all `end/pass` 24 min, `north/scarf` 19, `south/seas` 18, `east/light` 16; too short `south/paint`, `north/spectacles`, `side/tak`, `side/chaiyaphum`, under 2
3. Four places stand in water: `bangpu-pier`, `kret-kiln`, `lighthouse`, `pathumthani-road`. Three legs have no good way on the map: `krabi-pier-road>krabi-water`, `samet-water>samet-beach`, `sangkhla-bridge>sangkhla-mon`
4. Outside Bangkok no place has been checked against the real ground, only against the open map. Trees, fences and houses may stand in the way
5. Dog Tok is in the story but not in the world (animals had no `index.js`), trains are only a dark screen with sound (`W.train`), nothing is held in hands, company does not sit visibly in the vehicle
6. These rides are asked for by name and fall back to something else until drive has them: saleng, etan (farm truck), soundtruck, rowboat, kolae, paramotor, ferry
7. `js/play/hud/say.js` has the key `now` twice (lines 68 and 126), from a merge; the second wins. It belongs to hud

## The old station: the lead has asked for it, with real care
It is the first thing a player sees of the story, and nobody else builds it. Wanted: the arched hall with its half-round window, platforms, low
wings in front, light falling through the arch, benches, departure board, people waiting, and the lost-property hatch at the side.
What stands in `js/th/hua-lamphong/index.js` is a guess made before the plan was read. Its rooms, hatch with shelves, board and ticket windows can
stay, the measures must change. The plan (`tools/dev/plan.py 100.516714 13.7387 95 out.png --yaw 8.5`) and photographs say, x from the middle, z = 0 the glass, in metres:
- colonnade in front x ±34, z 0..10, its middle ±7 steps out to 12.5; two-storey blocks x 20.5..34 both sides, 1 m further out than the wall between; no domes (mine are invented: take them away); a further low wing on the left x -50..-31, front at z 10.5: **the hatch belongs there**, about x -41, under an awning
- the hall z 0..-66, walls at x ±20.5 with shops below, a balcony with rail at 3.6 m, louvred windows above; the roof springs at 8.5 and rises to 19.5, brown lattice arches with two chords, a skylight along the ridge; dark terrazzo floor with white bands, polished
- its window: a flat arch (part of a circle), half width 19.6, rise 10.3, foot at 7; many small panes in a grid, pale green glass; the clock (1.6 m across) hangs inside at the top; three small oval openings above it
- the train shed z -66..-150, half width 22, arches springing at 4.5, same skylight; buffers at z -77.6; a platform 15 m wide in the middle, a pair of tracks on each side at x ±9.3 and ±12.3; more tracks outside on the left at x -31 and -42 under plain canopies. At its north end hangs a second fan of glass, **amber with white stripes**, trains run out below it
- Idea for the light, ready to be written: `P.skin` with the two windows as formulas. For the floor, follow the ray to the sun back to the window: a coloured patch where it passes a pane. Mirror the eye's ray in the floor: the window shows in the polish. Eight steps along the eye's ray inside the hall: shafts of light. The panes themselves: `plain` with a mark in `p`, lit from behind by `envMap` (glass is overwritten after the skin runs)
- Two coaches in cream and maroon at the platforms, without any badge. The hall has royal portraits and the fountain with the three-headed elephant carries one: **leave them out**
- In Bangkok the houses of the map are cleared through `js/lm/clear.js`, not through `clear` in place.js. Then add `'hlp-counter'`, `'hlp-front'`, `'hlp-hall'` to `points.js` (`hua-lamphong/hatch`, `front`, `board`), set `hlp-roof` to the top of the vault, and take `example` out

## Decisions and dead ends
- Bangkok first and complete, the rest as data that is played when its places stream. Failing costs seconds, never a restart: limits grow by a fifth, after three tries one may go on. No crime, no weapons, no jokes at anybody's cost; no kings, politics or real persons
- Lines are at most two rows on a phone; what the player says has no gendered particles. The test measures it
- Steps only lead forward, so in company whoever is furthest is right and no referee is needed
- Rivals never go faster than their machine; losing a race has its own scene in most missions
- Places come from the open map by script because by hand half of them stood in houses or in the river. Ways that ran past their end to the next crossing and back stopped a race dead: `write.py` cuts them now
- Looking at the story through a browser on the shared machine cost hours and gave nothing: hence the page in Node

## Tools in `tools/dev/missions/`
`places.txt` is the source (name, kind, hint). `place.py` puts each on the real road, shore or water -> `places.json`; `legs.mjs` lists the ways needed -> `legs-in.json`; `route.py` finds only new and moved ones -> `legs.json` (minutes, through heavy.sh); `write.py` writes `places.js`, `ways.js` and the lengths for the test. Then `node tools/test/missions.mjs --times > $HOME/thai/work/missions/test.txt` and `python3 minutes.py` put `minutes` and `time` right in the data. `place.py` and `route.py` need the raw map (64 MB, not kept): `fetch.py` gets it by `areas.txt`, `wet.py` the water, both into `$HOME/thai/work/missions/`. `near.py`, `trim.py` find a point so many metres along a way; `used.mjs` who uses which place; `points.mjs` which of my places lie by a famous one. The paths of these scripts were changed for the move: the JavaScript ones and `write.py` have been run since, the other Python ones not.

## What others wait for, and what I wait for
- hud draws `ui`, `hud.story` and `play.missions.list()`; it leaves its finds alone while a story runs; finds are `'place/point'` too
- sound: all moods and noises exist by name (`node tools/test/missions.mjs --cues`). `W.cue(name, 'music')` marks music, `cook` hands over `{ bpm, beats, rounds }`. Never heard
- online: sends `share()`, gives it to `adopt()`; `W.crew` must be filled for steps with `who: 'all'`
- From drive the rides of fault 6 and seats for company; from animals a dog that follows; from transit `W.train`: riding along inside; from people the figures of `bodies.js` seen once close up

## The next ten steps
1. `run.mjs bkk/sit`, repair, until `DONE`; then `bkk/stool`, and with `--pick 1` the other answer
2. The same in the browser with a picture at every step; look at each camera of the opening as somebody who has never seen it
3. Send the lead the commit: "ready to merge" (asked for twice), even if it is plain
4. The station, as above, first in the sketch, then with light
5. The first ten minutes with a watch: wonder within one minute, a real choice within ten, no tutorial text; five rounds of repairs
6. `carry` and the robot; the 30 complaints down to none; cut `end/pass`, `north/scarf`, `south/seas`
7. The other missions of `bkk/` in the page, then one each in Ayutthaya, Chiang Mai, Phuket, where samples of the country stand
8. Tok the dog, things in hands, company in the vehicle
9. Two players in `bkk/stool`, with online
10. More goals from the points of famous places as they are built (`points.mjs`)

Three postcards: (1) late afternoon in the station, low sun through the great window, coloured light on the polished floor, somebody waiting on a bench, tuk-tuk No. 1 small under the arch; (2) night and rain at the hatch: one warm lamp, shelves full of things, Jaem over her ledger, the tuk-tuk wet in front; (3) close enough to touch: the counter with the red stool, an old camera and a paper tag, Tok asleep below.
