# Handover: missions (the story)

"Many Happy Returns" / "คืนนี้คืนใคร": the lost-property room of the old Bangkok station keeps 77 things nobody ever came for, one from each
province. The player begins by sitting down in tuk-tuk No. 1 (item 1, "do not sit"), which flies, and brings them home one by one. The story
closes on Loy Krathong night. Item 77 is Jaem herself, who runs the room. Mek, 72, the voice of radio 77.7, sits in foggy Betong.
88 missions: 32 on the main line (`bkk/ north/ isan/ east/ south/ end/`), 56 off it (`side/ small/`), every text in Thai and English.

**The honest state in one line: a robot plays all 88 in plain Node; about 48 of them have been watched in the page to the card, nearly each showed faults no test had: the other 40 will hide more.**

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

- `models.js` the lost things as bodies (23 of 77, in decimetres, drawn with the kit) and their paper tags; `things.js` puts one on the counter, the floor or into the air for an `insert`, and red stools under whoever sits (`sit`, `eat`; pose `floor`: on the ground)
- Lines of mine since: `js/play/vehicles.js` (`led`: a stand somebody of the story steers; it is drawn and solid, cannot be taken), `js/mod/people.js` (`spare(lines)`, `away`: extras are sent home while a picture is taken), `js/th/folk/mind.js` (the same for those awake), `js/th/folk/acts.js` (offer, lean, write, peruse, tinker, steer), `js/play/hero/key.js` with one line in each shader of `shade.js` (the crew's lamp, black outside of scenes), `js/play/hero/modes.js` (`S.still`: no yawning on stage), `js/lm/clear.js`, `js/mod/signs.js`, `play.css`, `js/play/hud/story.js`

- `rocket.js` the bamboo rocket of `isan/rocket`: tower, launch, smoke in one draw call, stuck in the ground (mission field `rocket`); the shot `['after', ...]` follows it. Mud: `soil` in `js/play/hero/index.js`, `you: [r, a, yaw, 'mud']`
- Mission field `deck`: people who stand on the player's own vehicle and go on singing and dancing (`onDeck` in `world.js`, used by the sound truck of `isan/morlam`). Whoever is carried must tell the crowd where they are now: `goes()` in `js/th/folk/company.js`
- `guest.js` a story for two: words, aim, clock and a question for whoever sits in the back; `online` sends them. `node tools/test/missions-guest.mjs`. **Never seen with two real pages**
- `openings.js` and `assets/openings/` the three stories of the start screen, pictures out of the game itself
- `js/play/garage/story.js` farm truck, sound truck, rowboat; `parade.js` the fair's procession
- In the air the player's own figure sits at the bars of the flying tuk-tuk: `ways.seat` in `js/mod/bird.js`, set by `js/play/index.js`; `bird.own()` in `js/bird/draw.js` leaves the old driver out, keeps the lamps' glare off the body and lights it from the dials. Until the figure is there the old driver flies

## How to look at it
- `node tools/dev/missions/live.cjs open` keeps one page open (80 s to come up; port 8810); then `story bkk/stool /abs/prefix --every 6 --real 420` plays it with the robot and leaves a picture every so many seconds, `js "code"` asks the page something, `shot out.png`, `stack` says where a hanging page hangs, `close`. After a change of code close and open. `--from N` begins at a step, but the player is then not where the steps before would have brought them
- `python3 tools/dev/missions/sheet.py out.jpg 4 480 pics...` puts them on one sheet: read it like a film strip. **This is what finds faults.**
- `node tools/test/missions.mjs [part of id] [--times] [--cues]` a robot plays every mission, every answer, every failure, lost races; checks texts, places, lengths. `node tools/test/stage.mjs` the camera through all 133 scenes
- `node tools/dev/missions/steps.mjs bkk/sit` prints a mission; `race.mjs isan/rocket` a race second by second
- `node tools/sketch.mjs ../../tools/dev/missions/shelf out.png --level 2 --n 1 "eye(0,5,11,0,1.2,0,58)"` the things on a shelf

## What the page has taught
- Rivals had never been drawn: a stand that is `driven` is taken for the player's own. Now `led`, with whoever steers in the seat
- Whoever was cast before `js/th/folk` had loaded never got a body. Now they get it as soon as it is there
- Places from the map are right to the metre and wrong to the eye: Uncle Seng's stall stood in a back lane; now under the neon. Look at every `at:` of a scene
- Losing a race left the player kilometres from the finish: now a cut takes them there. A round course was won in its first second. In `isan/rocket` a scene took away the truck needed for the race
- `go` has `until: share`: a long leg ends there with a cut. `end/pass` went from 24 minutes to 13

- Chases led into oncoming traffic: ways of cars come from `drive.mjs PLACE PLACE` now (one-way streets kept), `left:` keeps a rival on its side. Done for `bkk/camera`, `north/scarf`, `south/paint`; the last two not yet seen
- Somebody cast beside a road stood on the roof of a passing taxi and was driven off: heights ignore what moves (`G.fixed`), and a scene at a `side` place turns until nobody stands on the road (`aside`)
- A place of kind `roof` needs something solid there; people of old landmarks (`S.folk` in `js/lm/`) are part of the building and cannot be sent home
- Hours round dawn and dusk go with the real sun of the day (`byTheSun`): write 6.1 for sunrise, 18.4 for sunset
- `node tools/dev/missions/survey.mjs [id]` goes to the place of every scene in the open page (live.cjs) and says who would stand in a wall or in water, and where there is room: all 130 in three minutes. Far from Bangkok only the samples are there, so `panyee-pitch` could not be judged. The three `lotus-*` are on the water on purpose
- After a cut the curtain rose on half-built places: `settled` said yes in the first picture. It now wants every place near to stand and 20 quiet pictures; a story called up from far away also begins in the dark
- Children never get the detailed body (`grown` in `js/th/folk/cast.js`, on purpose); they are drawn by the crowd. `away` in `js/mod/people.js` took them for extras and hid them in every scene
- When a branch is merged, look again: the kit's `mat()` had other arguments and every lost thing was pure white

- **Ground first.** A mission whose place comes from the map by script stands in a lane, a pond or between houses more often than not. What cured the poor ones was always the same: a small place of their own in `js/th/` (one or two hours), one point linked in `points.js`, an ending scene there. Compute (E,N) with `lonlat`/`geo`, never guess
- Built this way: `football pitch`, `pai-launch`, `ridge-school`, `likay-fair`, `gem-tables`, `cathedral`, `kachao-walk`, `koh-kret` (stupa and path real; kiln and sizes made up), `flower-market` (the lane is the real one), `wedding-yard`, `drum-yard`, `drum-school`, `jar-landing`, `salt-pans` (these five made up on open ground of the map), `fire-boat` (made up, on the real Mekong; the eye of the naga is lit by `W.cue('fireboat')` through `js/th/fire-boat/state.js`)
- `candle-yard` and `candle-float` (field real, all else made up) share `js/th/kit/wax.js`: angel, face, crown, candle, petals
- `samila-tables` (the beach is real) and `nora-ground`: both made up, for the endings of songkhla and nakhonsi
- On water give the place `level` (the surface, not the bed: ask `solid.ground(x, z, 200).water`), and lay a slab under every deck of boards: one falls through a gap of 2 cm
- Inside old Bangkok ("home") tiles do not ask `js/th` for `clear`: add `js/lm/NAME/clear.js` and one line in `js/lm/clear.js`
- Shots: `spot` [right, ahead, up] from and to, relative to the place of the scene, is the one that tells stories. Whoever stands nearer than about 1.6 m to the lens is hidden: a `close` made by hand must keep off that far
- A scene with `keep: true` changes only the shots; cast, poses and places stay those of the scene before
- Children dance (`[x, y, turn, 'dance']`): they hop as the crowd's aerobics do; grown people dance slowly
- `carry`: one knock never takes everything; after a loss one goes on from the last good place (every 100 m), in the same car; the word on the meter fits the thing (bruised, broken, creased, spilled)
- What is carried in a pickup is seen in its bed: `loads.js` (cabbage, durian, dimsum, jar, drum, sap, tea, star), drawn at the matrix of the car; the harm on the meter takes away what was drawn last, so draw the top of the heap last. Other vehicles show nothing yet. It is taken away three steps after the last `W.cargo()`, counted only while time runs, or a pause would empty the bed
- `go` knows `lane` (narrow, one may fall off), `way: 'place'` (a path no street map knows, drawn as the ordinary route), `open: true` (open ground, no route at all), `hour` with `quick`
- The robot follows the drawn route and, when stuck, is lifted 30 m along it. It drives badly in traffic: that it loses a load says nothing about a player

- `play.story.begin()` goes on with what was left, else begins the next open story. Whoever gets off in the middle of the opening flight finds it
  waiting in the air. Three stories are open from the start: `bkk/sit`, `side/saensaep`, `side/phetchabun`. `play.story.giver` is the nearest
  who has one to tell; they stand at its beginning and wave (`W.life`, third argument), and after a minute on foot one line says so.
- Loads at the wheel: bends and braking cost nothing up to 5.5 m/s2 (99 % of a calm drive is below that), a knock counts once (`sore`), a full
  crash costs about a fifth. Clocks with a load run a quarter longer. The robot of `auto.js` keeps its distance now, brakes too late now and then.
- A sitting dog's head is higher than a standing one's: `eyes` of an animal come from its rig. Named by `look`, whoever stands turns their body.
- `tools/test/missions-slopes.mjs`: a drive that says up or down does so. `stage.mjs`: heads of those a shot is named after stay in the picture
  (it knows no walls and not the pose, so it did not know of the headless dog). `missions.mjs` refuses a name given twice in `cast.js`.
- **Whoever comes along is seen**: `walkers()` in `world.js` puts them on `play.ride.seats[1...]` (`inside: { seat }`, js/th/folk does the rest). Before,
  company was sunk out of sight. A flying tuk-tuk and whatever has too few seats still hide them. Watched on scooter and tuk-tuk, not on boats.
- The likay fair stood across a canal. It is now in the yard below the Golden Mount; `side/likay` begins on Arun Ammarin Road, no longer in the lane
  whose bends run along a canal. `floors.mjs` says when a crowd, a walk or seats of any place are over open water.
- `gifts.js` has the names of stamps, stations and clothes for the card (they were ids), `missions.mjs` refuses one without. The clothes hang in
  `hero.OUTFITS`, but all people one can be have `outfits: false` now, so the card leaves clothes out until somebody can change.
- **`node tools/dev/missions/lacking.mjs`** names the places whose land tile this workshop does not have (25 tiles on 27 December, Khanom, Betong,
  Tha Rae among them): a field without a road there is the workshop's fault, and nothing seen or measured there counts.

## Known faults, worst first
1. **About 67 of 88 watched from start to card** (the names that follow are the first 48; still unwatched: `side/{surin,tak,uthaithani,uttaradit}`, most of `small/`) by the robot, the long drives only in part (it is lifted on where it gets stuck): `bkk/*` but `ledger`, `north/{scarf,brick,shoe,mailbag,spectacles}`, `south/{key,ball,pole,seas}`, `isan/{doors,complete,rocket,morlam,ring,naga}`, `end/{tonight,fog,pass}` (the last two in pieces), `east/{elephants,champion,pebble}`, `side/{likay,saensaep,bangkachao,kret,flowers,angthong,ratchaburi,samutsakhon,nakhonphanom,ubon,sakon,songkhla,trang}`, `side/phetchabun` in pieces. Ending only: `side/nakhonsi`. First minutes only: `side/{phitsanulok,sukhothai}`, `small/{lamphun,singburi,nakhonpathom,pathumthani}`. **All others only pass the test in Node**
   - `side/saensaep`: the race runs on the big road 150 m from the canal, so the rival's boat is not seen on the way; the bank itself would be the better track. Name, words and picture say so now, and the race can be won (`stops`, `waits` in `engine.js` `moved()`; `tap.mjs --slow 19` shows it lost)
   - bad starts: `side/kret` (298 m to walk), `side/angthong` (a turn right at the start), `north/whistle` (242 m; its far end lies 240 m off the road)
   - `small/nakhonpathom`: the robot drove the samlor into the canal at Rotfai Road
2. Long drives with a load have not been judged by a human hand; the robot, which still hits things, brings drum, dumplings and cabbages home with the new rule, though not at the first try every time
3. Stamp, hint and title lie over each other in low windows; the stamp stays long in a slow page
4. `north/mailbag` rides in the dark at 06:36; a pickup tips over on slopes; in `side/kret` a pillar of a house stands close to the path
5. The hall of the station is 113 meshes where 40 are wanted; Tok has not been seen in it
6. The words on the paint of `south/paint` and its insert are unchecked

## The old station
`js/th/hua-lamphong/`: built after the plan and on the map: colonnade, hall with its glass fan and lattice arches, shops, train shed, platforms, coaches in cream and maroon, yard with tracks and signals, and the hatch of the lost property in the low wing on the left. The hall has royal portraits and the fountain with the three-headed elephant carries one: **left out**. The map's own block is cleared in `js/lm/clear.js`. `place.mjs hua-lamphong` is content but for the number of meshes.

## Decisions and dead ends
- Bangkok first and complete, the rest as data that is played when its places stream. Failing costs seconds, never a restart: limits grow by a fifth, after three tries one may go on. No crime, no weapons, no jokes at anybody's cost; no kings, politics or real persons
- Lines are at most two rows on a phone; what the player says has no gendered particles. The test measures it
- Steps only lead forward, so in company whoever is furthest is right and no referee is needed
- Rivals never go faster than their machine; losing a race has its own scene in most missions
- Places come from the open map by script because by hand half of them stood in houses or in the river. Ways that ran past their end to the next crossing and back stopped a race dead: `write.py` cuts them now
- One page kept open is worth ten opened anew: hence `live.cjs`

## Tools in `tools/dev/missions/`
`places.txt` is the source (name, kind, hint). `place.py` puts each on the real road, shore or water -> `places.json`; `legs.mjs` lists the ways needed -> `legs-in.json`; `route.py` finds only new and moved ones -> `legs.json` (minutes, through heavy.sh); `write.py` writes `places.js`, `ways.js` and the lengths for the test. Then `node tools/test/missions.mjs --times > $HOME/thai/work/missions/test.txt` and `python3 minutes.py` put `minutes` and `time` right in the data. `place.py` and `route.py` need the raw map (64 MB, not kept): `fetch.py` gets it by `areas.txt`, `wet.py` the water, both into `$HOME/thai/work/missions/`. `near.py`, `trim.py` find a point so many metres along a way; `used.mjs` who uses which place; `points.mjs` which of my places lie by a famous one. The paths of these scripts were changed for the move: the JavaScript ones and `write.py` have been run since, the other Python ones not.

## What others wait for, and what I wait for
- hud draws `ui`, `hud.story` and `play.missions.list()`; it leaves its finds alone while a story runs; finds are `'place/point'` too
- sound: all moods and noises exist by name (`node tools/test/missions.mjs --cues`). `W.cue(name, 'music')` marks music, `cook` hands over `{ bpm, beats, rounds }`. Never heard
- online: sends `share()`, gives it to `adopt()`; `W.crew` must be filled for steps with `who: 'all'`
- From drive the rides of fault 6 and seats for company; from animals a dog that follows; from transit `W.train`: riding along inside; from people the figures of `bodies.js` seen once close up

## The next steps
1. The hairpins of `side/phetchabun`, then the rest of `side/{phitsanulok,sukhothai}` and `small/*`
2. A human hand on the drives with a load
3. Two players in `bkk/stool`, with online

Three postcards: (1) late afternoon in the station, low sun through the great window, coloured light on the polished floor, somebody waiting on a bench, tuk-tuk No. 1 small under the arch; (2) night and rain at the hatch: one warm lamp, shelves full of things, Jaem over her ledger, the tuk-tuk wet in front; (3) close enough to touch: the counter with the red stool, an old camera and a paper tag, Tok asleep below.

## Lately: the lighthouse, the lake, kneeling

- `east/light` ends at a real lighthouse on the cape of Bang Bao (`js/th/bang-bao-light`). `light.js` there says `light.out`; the story puts it out and
  lights it again. The boats of the storm are `js/play/missions/fleet.js`, from the mission's `fleet: { boats: [[E, N], ...], lit: step }`.
- Lights that must be seen through rain and mist go through `js/th/late.js`: laid over the picture after haze and sky, with a look at its depth. Anything
  added in the scene itself is drowned by the haze.
- `js/th/tilok-aram`: the temple in the lake of Phayao, open to everybody; the boat there is route `kwan`, written by
  `pipeline/country/transit_kwan.mjs`, to be run again after `transit_water.py` and `transit_piers.mjs`. The lake lies 392 m above the sea, and `level`
  in a `place.js` means above the sea: with 0 the island hung in the air under the lake, and no test noticed.
- The fourth word of a scene's `you` now moves the player too: `kneel`, `sit`, `floor`, `drum` (the last three sit on the floor), `lamp`, `mud`.
- A story whose last point is of kind `path` may still lie in open water: look at the end of every story in the page, Node does not see it.
- With something breakable in the hands (`carry`) walking is safe and running is not; the robot runs.

## Lately: the bell over the lake

- `tune` takes `peaks: [[E, N, height, th, en], [...]]`: two summits to be brought into line instead of a signal to be found. Both are marked, the bar says "In line".
- `pupils: { step, line, near, from, way, yaw, level }` of a mission (`js/play/missions/pupils.js`): twenty boats with somebody in each come out from behind a rock at that line and draw up before the player at the next. Low mist hides whatever lies flat on the water from about 90 m on: film such boats from nearer.
- A scene at a place of kind `water`: whoever is in its cast (but `row` and `floor`) sits in the player's boat. They used to stand on the bed of the lake. When the place says which way one looks, the boat one sits in is shifted there (`play.ride.put(x, y, z, heading)` of `drive.js`), so no second one is left behind. A close-up of somebody who rides is taken from the way they face, not from the side of whoever they talk to.
- A camera of the stage never goes below the water.
- south/shadow goes where Thale Noi has something: through the round of the swimming herd, round the hut of the pier, into the lilies, where three buds are picked. It used to lead a kilometre out over empty water.

## Lately: the paint on the prow

- `kolae` is a vehicle of its own (last in `LIST`): hull and pattern in `js/play/garage/kolae.js`, drawn into any clay; `js/th/kolae-yard/boat.js` turns
  the same boat into the material of the places, for boats ashore. `js/traffic/kit.js` is `mesh.js` without three.js, so places may use it in Node.
- `js/th/kolae-yard`: the boatyard of Sai Buri, open to everybody. On the last boat the wave at the bow is missing. The story paints it with the beat
  (`paints: true` on the `cook` step, `wave()` in `index.js`, `painted(share)` in `world.js`), and once the story is done it stays.
- A race takes `mates: [[who, metres before or behind the rival, to the left], ...]`: a whole fleet that weaves, gives way to the player and runs out when
  the race is over (`fleet`, `coast` in `engine.js`).
- `run.i` counts the steps without their labels: look things up in `run.steps`, never in `run.mission.steps`.

## Lately: the town in the fog, and the relay home

- `js/th/betong-hut` (the hut of 77.7 above the town, wireless and telephone on the veranda) and `js/th/betong-square` (clock tower, giant postbox) are open to
  everybody. A place needs `place.js` and `index.js`, else `tools/places.mjs` leaves it out without a word.
- Weather `mist` is real fog in the valleys: `end/fog` drives through it, past Bunmi, who sleeps on the road (`dogs`).
- After a leap across the country the story waits until one really sits in the new seat (`travels()` in `world.js`); before, it told people to go back to a
  vehicle they sat in. A vehicle that lies under a street that came later is lifted onto it (`safety()` in `drive.js`, checked in `getin.mjs`).
- Dark glasses are drawn on people near by as well (`look.eyes` in `js/th/folk/fit.js`); Mek looks past whoever speaks, and `act: 'stand'` gets somebody up.
- `pod: [from, to]` on a boat leg: three dolphins keep the boat company (`escort()` in `js/th/animals/index.js`, `beside()` in `swimmers.js`).
- A vehicle known by its colour stands in `PAINT` of `world.js`; the paint comes along on a leap too. Tuk-tuk Number One is red before it flies as well.
- The sound truck has benches on its deck: four more seats.
- A leg must go where its lines are true: "fourteen salt pans, three windmills" was said in the middle of Hua Hin. `keep` (a speed to be kept) is unfair where there
  are traffic lights: the robot failed four times at a red one.
- A scene that needs room needs open ground: kind `field` puts a vehicle exactly there (`stands` of the scene), `road` puts it on the nearest street.
- `side/loei` plays inside the feast of Dan Sai. `feast: 'dan-sai'` on a step or in a scene goes to that day (`W.feast`, `js/th/lanna/evening.js`); put it on
  every step from there on, so that whoever comes back in the middle has it too. A person's pose `ghost` or `ghost 2` puts them into a mask and rags.
- `side/buengkan` climbs the real rock (`js/th/phu-thok`): gate, plank steps, fourth level, fifth, bridge, chapel. In `points.js` `'place/@4.5'` says: here, on whatever floor lies
  4.5 m over the zero of that place. Such a goal is only reached on its own floor, its mark hangs there, and after a failure one is put back on the floor one stood on.
  The ways round the rock are in `ways.js` (`way:` of a `go`), made from `js/th/phu-thok/way.js`; they have to be made anew when that changes.
- Poses: `lap` for a monk who receives people; the fourth word of `you` (`kneel`) works in the scene of a `meet` too.
- `side/chachoengsao` walks under the angsana in which `js/th/animals` hangs its colony at Bang Khla (`bat-tree-1` is that tree: the tallest that stands free; if the trees there change, look
  again) and turns round at the river, where they fly over one's head. They leave by the light now, not by the clock.
- **Is what is told really there?** Three stories spoke of things nobody saw. Now they are: `js/th/wind-ridge`, nine wind turbines over the lane of `side/chaiyaphum` (which chases its hat
  800 m, not three kilometres); `passage` in `js/th/animals` (sites.js, flocks.js, swarm.js), 4,312 birds of prey that climb over Khao Dinso and glide south from column to column, moved by
  the graphics card, for `side/chumphon`, whose rings hang in the columns; and `side/chiangrai` ends on the terrace of `js/th/mae-salong`, over the tea.
- A scene on a floor (`points.js`, `@`) that follows a drive waits for that floor before it sets the player down (`open` in `move()`, world.js).
- **Five more sides now show what they tell.** `js/th/mon-bridge` (Sangkhla: the timber bridge at first light, on foot, with way and floor of its own), `js/th/phu-wiang` (the roofed quarry with bone 207 in its gap, a long neck and a hunter of concrete by the road), `js/th/khaen-stage` (Maha Sarakham: boards, curtain, chairs, an audience; the act and the thing `khaen` are in `js/th/folk`), `js/th/bang-pu` (the Sukta pier with its rail and hall) with `js/th/animals/gulls.js` (over a thousand gulls by the clock of all, fewer in the hot months), and the two colours of the river at Pak Nam Pho (`uTwin`, `SEAM`, `twins()` in `js/shade/land-water.js`).
- **Taught by these**: a map's road over the water draws street houses beside itself: `clear` must reach 30 m to each side. South of Bangkok as far as Bang Pu the map is the old one of the city: `js/lm/clear.js` clears there, `js/lm/bridges/clear.js` for what stands on legs, and the sea lies at -1.6 m. A pad lower than the floor over it: the player is put on the pad unless the floor is known, so `point()` in `world.js` looks at that. `meet` and `photo` take `way:` as `go` does. A foot is one point: no gap in a floor, however small. Nobody of the story calls out phrases of the street any more.

## Lately: the pier of Prachuap, palm sugar, the dye yard

- Built and watched from the start to the card: `side/prachuap` (places `prachuap-pier`, squid boats), `side/phetchaburi` (`palm-grove`, `sugar-hut`), `side/phrae` (`dye-yard`, which also has the flagpole of the school 420 m away).
- `js/th/kit/pier-plan.js` and `pier.js`: a long pier from a list of floors (deck, edges, rails, legs). `bang-pu` and `prachuap-pier` use it. Bang Pu has not been looked at in the page since it was moved over; its floors and edges are the same numbers.
- `fleet: { calm: true, boats, crew, blink }` lights every boat, puts two people on those near by and lets one blink. Whoever stands on such a boat is known to the scene's camera through `aboard` in `world.js`.
- `ride` takes a `way` like `go` and `meet`: then the vehicle stands exactly at its place, without looking for a berth.
- Somebody high up in a scene: a floor in `points.js` (`'tan-top': 'palm-grove/@10.4'`) and a `scene` there without `you`; the player stays below.
- `stir` is a pose for a pan or a vat (`js/th/folk/acts.js`), about a metre before the feet and half a metre high.
- `W.people(steps)` has the bodies of everybody in the story sewn when it begins (`folk.expect`). Before, the first of them stood there as the crowd's plain figure for some seconds, with empty hands. On a phone it still waits until the place around has been made.
- On narrow lanes the robot gets stuck behind oncoming and parked cars and is lifted on (three times to the sugar hut). A person can drive round them; nobody has tried yet whether 260 s are fair.

## Lately: a kite, a flute, a stone

- `side/narathiwat`: `kite.js` flies a moon kite behind, over and then ahead of whoever runs (`kite: { step, end, from, look, ahead }` on the mission). The two models are `moonkite` and `kitepole` in `loads.js`. In fast motion its paper shows streaks, for the antialiasing does not know that it moves.
- `side/rayong`: starts on the new place `banphe-pier`, goes round the north cape of Samet by three points at sea (a straight line runs over land), and ends at the statues of `ko-samet`. `nap: { play, sleep }` lets the player play and the beach fall asleep: `told` in `js/th/ko-samet/flute.js`.
- `side/satun`: could not be finished before, the "beach" of Hin Ngam was a cliff. Now `hin-ngam` has one of stones.
- `js/th/kit/pier.js` has `ramp` and `landing` (the stage for boats with its stairs) besides `deck` and `legs`; `prachuap-pier` and `banphe-pier` use them.
- New hat `kapiyoh` in `js/traffic/figure.js` and `js/th/folk/worn.js`. With it all seven numbers for hats are taken.
- `side/suphanburi` can be finished, but its old wooden market is a lawn, and the straight way to the landing leads through the river. It needs a place.

## Lately: the first three stories as a phone has them

- `tools/dev/missions/tap.mjs` taps a card of the start screen on the packed page and plays to the end; `cost.mjs` times the start of a story. Numbers: `docs/thailand/fast/missions.md`.
  tap.mjs draws only what it photographs, but the beds of the roads (`js/cut.js`, 1024 x 1024) must always be drawn: without them the hill lies over the road, and that looks like a
  fault of the game.
- A lost race that ends with a journey in the dark no longer counts as won (`engine.js`, `m.tow`), and `tools/test/missions.mjs` asks for it: the slowest has not won, and it is light.
- Whoever lands in a story keeps its hour and weather (`js/ui.js`).
- The cast of a story is marked `told` (`js/th/folk/company.js`) and does not thin out before the lens in a scene.
