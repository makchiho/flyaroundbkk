# Animals: state of the part

Everything alive that is neither person nor plant, `js/th/animals/`. Bodies grown in code, movement worked out in code, nothing downloaded.

**In one line:** 37 kinds are modelled and move, the whole country knows who lives where, and the living world has been looked at in the city, in the country, at night and under water; it is switched on.

## Files
| file | what |
| --- | --- |
| `field.js`, `flesh.js`, `worker.js` | from a kind's `shape(b)` (round forms melted together) to a skin with bones, in three levels of detail; `loose()` for kinds put together from rows of points. Runs in a worker, one kind at a time, on demand |
| `rig.js` | `Rig` for walkers (pose vector `P`, foot offsets `F`, legs solved to the ground), `Loose` for snakes, fish, crabs, frogs, gibbons (`K.swing`: every bone swings with `P.beat`) |
| `gait.js` | `Feet`: walk, trot, gallop; a foot that stands does not move |
| `shade.js`, `show.js` | skin, fur, feathers, scales, eyes; bodies instanced, all bones in one texture (96 at a time, 48 on phones), soft shadows from a sheet of small silhouettes |
| `water.js` | what is under the surface is drawn on the surface where its light breaks through; works with any water |
| `swarm.js` | small and many: birds, bats, butterflies, fish, glow points. Three herds, four draw calls |
| `habitat.js` | `KIND` table: who lives on what ground, when they do what. `settle` a square of 128 m, `plan` its places, `where` is member m at second T. Pure |
| `sum.js` | the length of a vector without what `Math.hypot` costs |
| `sites.js` | known places by lon, lat: parks, elephants, macaques, fireflies, bat caves, swallow roosts, flying foxes, catfish piers, reefs, dolphins, whale sharks |
| `meal.js` | Macaques at laid out fruit: what is within reach of a perch, and by the common clock who reaches, eats, rests or runs off. Pure |
| `seats.js` | Who of a troop sits in which nest at what hour: a nest may be open only from one hour to another. Pure |
| `travel.js` | The way of a macaque between two seats: over ground and steps, a leap, up or down a wall with something to hold on to. Searched in small pieces. Pure |
| `trips.js` | Macaques on the way before somebody's eyes: three of a troop at a time, round people. Pure |
| `pieces.js` | The pieces in hands and mouths: one call, up to 40 |
| `bath.js` | The evening bath of elephants in people's care (every site `elephant` without `wild`): `ford()` finds the river and a place of the right depth for each, the calf at its mother's flank; who throws, soaks or stands, and where the people stand. Pure |
| `spray.js` | The water they throw and the rings round them: two calls, only while somebody bathes. Transparent: never through `moving()`, which writes an alpha of .98 |
| `keepers.js` | Puts two keepers at the water and six visitors behind the rail through `play.folk.put`; takes them away in rain and after the hour |
| `life.js` | `Beast`: follows `where`, answers to the player, vehicles, food; posture, gaze, tail, ears, blinking. Pure |
| `flocks.js`, `swimmers.js` | paths of all that stays in the air or in the water, functions of the clock |
| `reef.js` | corals: nine sorts, giant clams and rubble (boulder, brain, plates in tiers, sponge, leaves, fans, staghorn, soft, cauliflower), five draw calls, only near a reef; relief and colour in the shader by metres, growth on every large boulder; small fish that keep to one coral each, and over at most two large heads near by a cloud of small orange ones. Heads, plates and clams from 0.35 m are solid (`solid.add('reef:…')`); branches, leaves and fans shrink away from an eye that swims into them. Which corals are drawn is worked out aside in pieces of 0.25 ms a frame (`choose`) and shown all at once. Among corals the free camera gets `camera.closest` 0.121, or it cuts branches open below half a metre; one that is set already (the player's) is left alone. Colours get red back with the length of the way through water, so that a reef from 15 m is brown, ochre and violet |
| `pinnacle.js` | rocks that come up out of deep water, as one sum of towers, ledges and slots for land, feet, fish and corals: `rock.js` of `js/th/sail-rock` and `js/th/richelieu` |
| `deep.js` | the eye under water: colour, sight, the window overhead, shafts of sun. A full-screen pass, only while the eye is under the surface |
| `smoke.js` | the evening flight of a bat cave, thousands in one ribbon, placed by the graphics card alone |
| `twigs.js` | the branches flying foxes hang on, made by `tools/dev/animals/twigs.mjs` |
| `woods.js` | where the trees really stand, how wide their crowns are and of what sort, for fireflies and flying foxes |
| `clutter.js` | things standing about that are not solid (goods of a market): nobody settles in them |
| `world.js` | the only file that asks land, solid, cables and lamps |
| `guests.js` | one animal placed by hand, for stories |
| `index.js` | squares come and go, drawing, sounds, `play.animals` |
| `kinds/` | the kinds; `kinds/index.js` lists them with their coats |
| `test.html`, `test.js` | empty stage: `look`, `put`, `shot` |

For stories: `play.animals.put({ kind: 'dog', E, N, y, yaw, pose, coat, marks, tips })` places one animal by hand and returns a handle: `act('sit', yaw)`, `walk([[E, N], ...], { v, then, yaw }, done)`, `follow()`, `look('me' | [E, N])`, `glad(1)`, `remove()`, and `x y z E N d busy doing hidden`. All of it at the top of `guests.js`. `rooster`, `chick` and `stag` can be placed too. It is not frightened, keeps to the heel, sits down when the player stops, is gone in a vehicle and there again afterwards. Not for birds, fish and swarms. The dog Tok: `coat: ['a9713f', '92602f', 'd9b68a', '2b2019'], tips: [0, 1.3], pose: 'sit' | 'sleep'` (`shots/animals-tok.jpg`).

For the others: `play.animals.near(x, z, r)` -> `[{ id, kind, en, th, x, y, z, d, can, doing }]`; `play.animals.act(id, 'feed' | 'pet' | 'photo')`; `play.on('animal', f)` with `what`: fed, petted, met, snatched. The use key offers to stroke dogs, cats, cattle. Large animals are boxes in `play.movers` and `Tr.sim.guests`, so cars wait. A macaque snatches when `play.body.act` is eat or drink.

Lines in files of others: `js/mods.js` (import, `mods`), `tools/build.mjs` (worker), `js/lights.js` (exports `lampSets`), `js/mod/cables.js` (exports `sets`), `js/play/places.js` (lakes of Lumphini are not walkable), `js/play/solid.js` (`watered`), `js/mod/signs.js` (`wares`), `js/lm/yaowarat/goods.js` (tells `clutter`), `js/lm/lumphini/lake.js` (own lizards removed).

## How to look
```
node tools/test/animals.mjs            # 25 s, 1,855 checks: same twice, no leaps, feet, joints, cars, slopes, seats on the wires, the cock at dawn, flying foxes
node tools/test/animalsglsl.mjs        # 10 s, 47 shaders through glslangValidator (apt: glslang-tools)
tools/dev/animals/kinds.sh, poses.sh   # shapes and postures without a browser, 10 s a kind
node tools/dev/animals/dry.mjs "Karon,98.293,7.846,7"   # the whole part on real ground without a picture: who, how many, ms
python3 tools/dev/animals/names.py     # do the coordinates of sites.js lie where the open map has the name?
# a browser that stays open; every look after the first takes seconds:
node tools/dev/animals/stay.cjs animals 8902 "index.html?still&n=1&lite&at=100.5085,13.7405,30,30,12,1" 800 450 &
curl localhost:8902/run --data-binary @tools/dev/animals/city.js
curl "localhost:8902/shot?/tmp/a.png" --data-binary 'return find_("dog",{d:3.2,yaw:35,pit:12})'
```
`city.js` gives `goto_`, `fill_`, `who_`, `find_`, `to_` and the free eye `eye_([x,y,z],[x,y,z],{fov})`. Start the browser anew after a change; the tool empties its cache. When a place has moved the origin, scene coordinates noted before are worthless: ask `world.js` again.

## An animal led from outside

`play.animals.puppet({ kind: 'pony', coat: 0, seed, scale })` gives `{ put(x, y, z, yaw, speed, dt), gone() }`: call `put` every frame with the middle of the body on the ground in scene metres; yaw 0 looks east, against the clock. The feet follow from how it is led (walk 1.6 m/s, trot 3 m/s); after three seconds of standing it tips one hind hoof. It moves with the scene when the origin shifts, so read `beast.x` again rather than keeping old numbers. `coat` is 0 bay, 1 chestnut, 2 dark, or four colours [body, legs and mane, belly, muzzle]; the sun makes brown coats much brighter, so choose them dark. Shoulder 1.3 m. Picture: `animals-pony.jpg`.

## Seen, and not seen
- **City:** dogs, cats, sparrows, pigeons, mynas in Yaowarat by day and evening; monitors before the swan boats of Lumphini; swallows on the wires of Si Lom at dusk.
- **Country:** the macaques of Phra Prang Sam Yot on plinth, lawn and running; bats out of Khao Luk Chang; fireflies in the trees of Amphawa; the reef of Ko Tao from above, in the water and looking up.
- **Stage:** elephant skin at 1, 3 and 10 m, turtle, ray, whale shark, gibbon, cats, macaques.
- **Seen on real land since:** elephants at Mae Taeng and at the lake of Khao Yai (`animals-elephant.jpg`), buffalo and cattle in a village of Isan (`animals-cattle.jpg`), Tok at Hua Lamphong. A known elephant place has one herd in two groups; in the big parks a herd is rare; no cattle in parks; only buffalo and water birds in flooded fields.
- **Rain:** buffalo lying in a flooded field of Isan (`animals-rain.jpg`). While it rains cats are gone, about a third of the dogs and hens stay out and no dog sleeps in the open. Those that go home trot to the nearest wall, stall or roof within 18 m (`refuge` in `world.js`), sit there side by side facing out, and stop being drawn only when out of view (`animals-shelter.jpg`: two dogs at a stall before Hua Lamphong; for that picture the test made them go, by their own dice these two stay out).
- **A full street** (before Hua Lamphong, 17.2 h, 300 steps, no graphics card): animals 0.6 ms in the middle, 2.1 at the 95th percentile, 4.5 at most; people 2.5, 3.8, 8.6.
- **Slopes:** on the meadow of Mae Taeng (23 %), 60 m off: buffalo lying, grazing and getting up, uphill, downhill and across, egrets between them (put there for the picture). Every beast on four legs asks for its slope from afar as well (`tilt` in `life.js`), feet, folded legs and tails keep to it. The test holds seven kinds, near and far, in three levels of detail, on a slope of 18 degrees: no end more than 5 cm over the ground, nothing more than 10 cm in it, also while they lie down and get up. An egret keeps its own body down to 20 pixels, below that the swarm draws it with neck and legs.
- **Before a house** (Lampang Luang, Lampang town): hens rake with one leg and the other, then peck; whoever runs from the player beats its wings. From 4.6 to 7 h a cock sits on something by the house (`fence` in `life.js`, `rail` in `world.js`: any still solid thing 0.45 to 2.4 m high within 15 m: a wall, a scooter, a cart), crows from there two times a minute or so with its head thrown back, and comes down for the day or for whoever comes too near (`animals-dawn.jpg`: in the basket of a scooter). In a picture taken with `still` it may seem to hover: solids come before their models do. Call `update` of `roadside/pile.js` until `settled()`; a block that seemed not to be drawn was a stack of straw.
- **Geckos** hang first on walls within 6 m of a lamp. Until now most of them were never drawn: the group was asked for only within 14 m of its middle while the walls are up to 38 m from it; and some clung to a bank of earth. Four on four walls of Lampang looked at, by night.
- **Swifts** race in a pack over the roofs of towns, 6 to 8 and 16.5 to 18.5 h; from the street they are specks, as they are.
- **Flying foxes** at Wat Pho Bang Khla and at Phanat Nikhom: by day some 340 in each of three trees (the freest standing of the tallest), in rows along branches that are really there, wrapped in their wings and fanning (`animals-foxes-day.jpg`); from 18.3 h for a good quarter of an hour they wheel over the trees and leave in two winding streams (`animals-foxes.jpg`), before dawn they come back the same way. Three thousand more than hang there, moved by the graphics card (`exodus` in `flocks.js`, `EXODUS_VS` in `swarm.js`; the path is there twice, `off()`: change both).
- **Swallows over ordinary towns**, October to March: about every five hundred metres of town a flock of 140 to 360 gathers from 17.3 h and spends the night on the wires (`throng` in `habitat.js`, `animals-town.jpg`: a back street of Lampang). It is a small roost like the one of Si Lom, at most three at once. In the air one hardly notices them from the street, the lens softens the sky; on the wires one does.
- **The trees of the foxes:** `twigs.js` has the branches of the yang tree that one sees from the ground, both places have only yang among their tallest; after a change to that tree in `js/tree/kinds.js` make it again with `node tools/dev/animals/twigs.mjs yang`. In another sort of tree they hang round a ball, some of them beside the leaves.
- **Ponies before the carriages** of Lampang Luang: a clean trot at 2.8 m/s in diagonal pairs, hooves stay where they are put. For pictures the clock has to run with the frames: `eye_` lets the animals go on while the carriage stands, and the pony then leans into its legs.
- **Temple dogs:** every temple of the list (`list.js`: Wat ..., That Phanom, Pathom Chedi) has a pack of up to four. They are given their places only once the temple stands (`p.firm`, not `p.rough`), and those that lie down look for shade first: `w.shade` in `world.js` casts rays to the sun of eleven and of half past two. Better one dog in the shade than six in the sun. Looked at in Lampang Luang, Phra Singh and Chaiwatthanaram (`animals-temple.jpg`). Whoever walks up within 2.4 m wakes them (`rouse` in `life.js`): up, a look of two seconds, a few steps aside, down again; whoever stands still is greeted. Street dogs do so every second time.
- **Squirrels on cables** of Lampang: sitting, running and leaping (`animals-squirrel.jpg`); the tail is bushy now. Four coats, as Finlayson's squirrel has them in Thailand: olive brown, cream, dark red, grey with a rusty belly; sun makes fur much brighter, so the numbers are dark. **House geckos** are pale, as they are under a lamp.
- **Swallows:** at Si Lom and Nakhon Sawan (Sawanwithi Road; it stood in the river before) a cloud over the occupied wires in the last light, then rows on the wires, fluffed up (`animals-swallows.jpg`, `animals-roost.jpg`). Far birds are never drawn thinner than a pixel, or they flicker and vanish. Nakhon Sawan has no wires in the small set of data here: seen at Si Lom only.
- **Whale sharks:** one each at Chumphon Pinnacle, Sail Rock and Richelieu Rock, going round 1.6 to 4 m under the surface; the first looked at from all sides (`animals-whaleshark.jpg`). Eight to nine metres: a head broader and flatter than the body with the mouth right at the front, three real ridges along each side (`swell` in `flesh.js`), dots in rows between pale bars, remoras under the belly, small golden fish before the mouth (`pilots()` in `index.js`). At the two rocks it keeps to a round of its own outside the walls (`whaleshark` in `sites.js`). Before, 17 of them went round one rock; the pods of dolphins off Khanom and Bang Pakong are down to a few as well. Whatever swims has no light at the edge of its coat any more: it made the back of every fin white.
- **Buffalo in the evening** in a harvested field of Isan (103.456, 14.928): four of five herds have two to five egrets with them. Each keeps a step from the flank of a buffalo of its own (`place` in `habitat.js`), the first rides on a back about half of the time (`ride` in `life.js`, `back` in `kinds/buffalo.js`), hops down when the beast runs or bathes (`animals-buffalo.jpg`). All that fly up from the ground now rise and land gently.
- **Sam Yot** in the late afternoon: a troop on the wall of the brick hall (`animals-lopburi.jpg`). **Phi Phi:** turtle, rays, jellyfish off Maya Bay (`animals-turtle.jpg`).
- **Not seen in the world:** hens and cats running for cover (only in the test in Node), sponges close by, a real phone, a real graphics card.

## Cost
**Now** (28 December, `docs/thailand/fast/animals.md`): on the computer 0.15 to 0.9 ms a frame among them, 0.1 to 0.55 with the back to them; the phone page 0.1 to 0.35 and 0.1 to 0.2; the slowest single frame while a herd
comes in 10 ms. The rules: who is not in the picture, his shadow too, thinks ten times a second and is neither posed nor drawn (`live` in `index.js`, `size` and `seen` in `show.js`); birds, fish and glows are asked `seen` before they are
listed; far herds and squares wait until the eye has come nearer (`skip`, `settled`, `waits`). Whoever adds something that is drawn asks `show.seen(x, y, z, r)` first, and adds its mesh to the scene with the first of its kind.
Measure with `tools/dev/animals/cost.js`, compare two versions with `tools/dev/animals/pair.js`. The figures below are older.

On a machine without a graphics card: 0.4 to 3.4 ms a frame on average, peaks to 57 ms when a place is new. 1 to 7 draw calls in every place looked at. 3,000 to 6,500 triangles in a street, 24,000 to 41,000 with a roost, 36,000 for the bats of a full machine, 294,000 over the thickest reef of Ko Tao in full quality, 7 to 9 calls. Swimming there at full number of fish: 0.8 ms on average, 1.4 at the 95th percentile, 3.2 at most, over 1.5 in 2 of 100 frames; the reef alone 0.2, 0.5 and 1.8. While pictures are drawn on the same machine the counter shows up to 1.6. Budget: 300,000, 25 calls, 1.5 ms, half on phones. Each kind in view costs a call per level of detail, so many large kinds together may pass 25. Look at `play.animals.stat`.

Without a graphics card, 1,200 steps each: a village at dawn or a town in the evening and at night under 0.3 ms; the flying foxes 1.2 ms for the whole part while they leave, 1.6 at the 95th percentile, up to 170,000 triangles; a town with its swallows 0.8 ms.

The swallows of Si Lom, 2,400 of them, are moved by the graphics card (`CLOUD_VS` in `swarm.js`): it gets once what each is like (`roost`, `phases` in `flocks.js`) and then only the time. Only those on a wire within 22 m of the eye are put one by one, for the finer body (`sitters`). On the processor 0.03 ms at most; the whole part takes 1.3 ms on average there at dusk, 0.7 at noon.

**Growth on blocks in the sea** (`stones.js`): a place calls `overgrow(P, rows, { free })` in its `build()`; build runs in a worker, so the corals come to the page as one point of kind `growth` (`index.js` hands it to `grown()`), and `reef.js` plants those tiles again. Clumps on the shaded sides (north, below) and at the feet, tops half bare, only crusts where one swims through. First use: the 16 sunken blocks of Similan (`animals-cleft.jpg`, 12:00).

**Calves** of buffalo and cow are the grown body, smaller: `calf` in the kind (seat of the right horn, and the height above which only horns are of matter 2) lets the vertex shader draw the horns in to stubs below a scale of 0.88, and `girth` makes them narrower. No model of their own.

**Emerald Cave, Ko Muk** (`cave.js`; the place is `andaman`'s): `dorm(P, rock, line, way)` in `build()` looks for the highest spots of a roof by the rock's own sum and hangs some twenty bats there; on the page each asks `solid.ray` for the roof as it is drawn, 13 to 30 cm lower. Seven let go within four minutes from 18:15 and fly out by the shaft, home from 5:27. In the shallow water at the tunnel's end 26 sergeants (`sites.js`). `animals-bats.jpg`, `animals-muk.jpg`, 12:00. On a phone 0.18 MB for all of this part there. From nearer than a metre a sleeper looks like a folded umbrella.

**In a still picture** (`?still`): `pending()` in `index.js` says whether a herd near the camera still looks for its places or a body still grows; `js/main.js` waits for it, six seconds at most, before the title says ready. Without it the picture had no animals at all, or had them only when it was taken late enough (a body takes two or three seconds here). A herd asks for its bodies when it is within 150 m (phone 60), not when somebody turns round to it. `node tools/test/census.mjs` counts them at five places against numbers taken from the versions before and after the speed steps, and wants everybody drawn who is in the picture.

**Unseen** (`lazy()` in `index.js`): who is beyond 34 m, out of the picture, calm and undisturbed is not moved but put in its place twice a second by the clock. A new state of a beast that the clock does not know (a trip, a visit, a hop) must be named there, or it is interrupted. `planning()` in `habitat.js` finds the places of a herd bit by bit, 1.2 ms a frame (`plans`); whoever empties `h.way` must empty `h.job` too. The dice of a flying bird lie in `par()`, those of a pack in `pack()` (`flocks.js`): both begin anew when `h.seed` changes.

**Phones** (`Q.slim`): the worker grows small bodies (at most 2.2 times the middle level, no single hairs) and is closed when it has nothing left to do; half of every herd; whoever is small on the screen thinks every other frame; the outlines for the shadows are drawn every other frame while the same animals are there. As a phone (390 x 780, twice the points, in Chromium on this machine): Sam Yot at 16:30 from 2.9 to 0.5 MB on the page, from 2.9 to 0.6 MB on the card (and there 0.4 MB of bones and shadow sheet as before), 1.43 to 0.75 ms a frame; the wallow at 12:30 from 1.6 to 0.5 and 0.7 MB, 0.66 to 0.44 ms. All 38 kinds together would be 5 MB instead of 18. On every machine the page lets go of a body once the card has it, and the numbers of one animal lie side by side in one buffer (`rows()` in `show.js`), which saves most of the copying. Under water (at Sail Rock 0.45 to 0.27 ms): a phone draws 280 fish at most, and who comes last is left out, so of every school half comes and the shoal of the corals is 110 at most; else whole schools were missing. Sail Rock 0.5 MB, Similan 0.3 MB with the corals. Not measured on a real phone.

**The ribbon of bats** climbs 175 m within 480 m (`CLIMB` in `flocks.js`, used by `smoke.js` too), so that it stands against the sky (`animals-bats.jpg`). Its root wanders to a cave mouth that finer ground shows elsewhere instead of jumping (`wander()` in `index.js`), and its bends run on a clock that wraps where all its sines do.

**Khao Chong Phran** (`js/th/khao-chong-phran`, only pads): the height data level this ridge of 40 m, so the bats rose out of a field; now it stands there again (`animals-chong-phran.jpg`). Other small hills in the plain may be missing the same way.

**Phanat Nikhom:** the foxes set out over Wat Luang Phrommawat (`animals-phanat-nikhom.jpg`), whose position is right, but the open map has no outline of its buildings: they fly over a meadow until somebody builds the temple.

**Single ones that belong to a spot** are a line in `PETS` (`sites.js`): Songkhla's cat before the painted fish (`animals-songkhla-cat.jpg`) and one asleep on the quay bench. They are away in the rain.

**The two rocks:** `pinnacle.js` leans three shoulders on every large tower and a crown on those under water; from above, corals on them vanish as soon as their rock does (`uSteep` in `reef.js`); what stands further off than 13 m is paler (`deep.js`).

**Rain:** hens and cats run, a dog trots; the first of a family to find a wall calls the others there (`h.shelter` in `life.js`, `animals-hens-rain.jpg`).

**Blacktip reef sharks:** five half-grown ones in the shallows of Maya Bay (`blacktip` in `sites.js`, `swimmers.js`): they turn away at 6 to 9 m, never up the beach. They live only where `sites.js` has them.

## Known faults, worst first
1. Under water nearly the whole budget is spent on corals and fish: a whale shark or turtle beside them may pass it. Not measured on a phone (there it has 0.45 of the corals).
2. Khao Chong Phran is flat in the ground data, so its bats rise from among the trees. The coordinate is right by the open map.
3. An animal over a new level (stairs, plinth) looks for its height through `life.level`; only Sam Yot has been checked.
4. In Bangkok animals live only within 300 m, where `solid` is ready. Plans made far off in the country are made again when houses arrive, so an animal may change place at about 300 m.
5. The first animal of a kind appears only when its body is grown (seconds).
6. Legs may be too short by up to 30 % of the height for a moment in sharp turns (the test allows it).
7. The tail of the loaf cat sticks up a little. Sleepers lie on the grass without pressing it down.
8. No line where the surface cuts the eye: the picture changes at once on diving.

Not begun: hens leading chicks in a row, nests, dung and tracks, rings and splashes round swimmers, hoof dust, animals on the hud's map, fear of thunder.

## Decisions and dead ends
- Place is a function of clock and square; only the answer to a player differs, and every animal finds back into the common course. Do not use `Math.random()`, and do not store steps: `where` must answer for any second without the ones before.
- `shares` asks `cover`, never the streets: otherwise two players at different distances would settle a square differently.
- `solid.push` gives how far to move, not where to.
- Elephants and deer only in parks with `big: true`: a radius round Doi Suthep put wild elephants into Chiang Mai.
- Vertex animation for the small ones, bones only for what is large on the screen (42 pixels for birds).
- Relief from noise without a limit on its slope glitters. Keep the limit in `shade.js`.

## Who waits for whom
- From us: `missions` and `hud` can use `play.animals` (feeding, photographs). Neither does yet.
- `ayutthaya`: Phra Prang Sam Yot offers 24 points of kind `perch`; `sites()` in `index.js` reads them; every macaque has one of its own. Its table of fruit gives ten points of kind `feast` (meal.js; `animals-feast.jpg`). They reach one after the other: member m has its own slot of 2.1 s in a round of 36 (`course`). Perches with `from` and `to` are open only then: whoever's nest closes sets out within half an hour, whoever nobody sees is simply there. Some carry a piece up onto a wall and come back. A nest without an honest way (wires) keeps its animals until nobody looks. At night the floodlights of a place that calls `P.flood()` fall on the animals as well (`uGlow` in `shade.js`).
- `sound`: names from `js/sound/names.md` are played through `mod/sound.js`; not heard.
- `people`, `drive`: vehicles of the player are avoided through `play.movers`.

## The next steps
1. Rain, a phone and a real graphics card: look, and measure.
2. A herd of buffalo on a slope.
3. Rings round swimming monitors and turtles that come up for air; a line where the surface cuts the eye.
4. The theft at Sam Yot with `play.body.act = 'eat'`; dogs and vehicles with `play.js`.
5. Dust under hooves, grass pressed down under sleepers.

**Sand under water** is coloured in `js/shade/land.js` (`dive`): seen from above it has the way of the light down and up in it, for a diver only the way down, and ripples.

**Rocks in the open sea** (Sail Rock, Richelieu Rock): places by hand whose `relief` is a rock. Where the country has no land tile the sea floor of the map was the last word; now such a place shapes it too (`js/land/height.js`). The bed of the deep sea is drawn only for an eye under water, within 400 m (`js/land/show.js`). Corals grow out of the walls (`wall` of the site in `sites.js`: 'soft' purple, 'mixed'), crusts and sponges between them are colour in the ground's shader (`uReef` in `js/land/sea.js`: middle, reach, height of the sand; set by `reef.js`). Schools that keep to a rock are `schools` in `sites.js` and swim in `ring()` of `flocks.js`; they do not ask for the ground, and a turtle grazes round each rock (`turtle` there, `track` in `swimmers.js`); so after moving one run the test, which measures how far they stay from the rock. Weak: heights are one per point, so the chimney of Sail Rock is an open slot and no cave, and nothing hangs over; the shapes of both rocks follow descriptions, not a survey. Heads are domes with shoulders; further than single corals are drawn (13 to 72 m) the growth goes on as painted lumps and thins out (`grown` in `js/shade/land.js`). Sail Rock lies on the islet the map has there; its `relief` reaches 460 m, because the map guesses a bright shelf round every islet. From 420 m on it is a plain body (`landmark()` in `js/th/sail-rock/boat.js`), or the land would lose it a mile out; Richelieu only just breaks the surface and has none.

**The dive boat** of both rocks is `js/th/sail-rock/boat.js`: tanks in racks, crates of fins, masks, wetsuits on a rail, wheelhouse, ladder, flags; `moor()` lays boats out and makes deck, benches and wheelhouse solid, `aboard()` gives points on deck. People stand there from 7 to 17 o'clock. The deck one stands on does not rock, the drawn boat does.

After a change in a `place.js` run `node tools/places.mjs`: the land reads `js/th/list.js`, not the file itself.

Measured without a graphics card: 265,000 to 290,000 triangles of all animals, 8 or 9 calls, 1.4 to 1.8 ms.

**Coral gardens on sand** (Similan, Lipe, Nang Yuan, Ko Tao and the other reefs): only the nearest thousand corals or so are drawn, about 12 to 40 m. The ground between and beyond them wears rubble and low growth by the same two waves that plant the corals: `plant()` in `reef.js` and `bed` in `js/shade/land.js` (`uBeds`, `uRich`) have to be changed together. Off the bays of Similan, Lipe and Nang Yuan a school of fusiliers and clouds of snappers and sergeants have their place (`shoal` in `sites.js`). A `garden` there (middle, radius) makes the two waves stand high in one bay, whatever they say: Nang Yuan's Japanese gardens, Ko Kra off Lipe, Donald Duck Bay (`plotAt()` in `reef.js`, `uPlot` in the shader). Three have `bommies`: heads grown together two storeys high with everything on them. At Similan the bed falls eight metres beside the garden (a `cap` pad in `js/th/similan/place.js`), with fusiliers along the edge (`animals-similan-edge.jpg`). What grows where is `garden.js`, without three.js, so the test can plant it. Undersides get light back from the sand (`reef.js`). The edge is cut into spurs with gullies of sand (the teeth of that pad); on steep ground `plant()` sets plates, fans and soft corals that stand out from it. **Patches:** corals stand in patches of seven metres, three out of four in one patch of one kind, sand between; `lobe()` in `garden.js` and `uPatch` in `js/shade/land.js` are the same wave and change together. Triangles: corals at most 207,000, the fullest scene measured (turtle at Richelieu) 278,000 with everything alive. Weak: no overhangs; andaman's sunk granite blocks there are bare. The green strip at the lower edge with the eye a hand above deep water is gone: the camera's near plane followed the height over the bed and cut the surface away (`camera.near` in `js/engine.js`).

**Postcards:** `animals-similan.jpg`, `-lipe` and `-nangyuan` the gardens off the three beaches at noon (the first and the last with a bommie); `animals-sailrock.jpg` and `-richelieu` the two rocks under water at noon, `-sailrock-above` and `-richelieu-boat` what one sees first there, on deck, at noon; `-whaleshark` at Richelieu and `-blacktip` in Maya Bay at noon; `-richelieu-wall` the towers one behind the other at noon; `-turtle` the turtle of Richelieu at a quarter past five in the afternoon, still with the former whale shark; `animals-reef.jpg` is the reef as it is now; `animals-dawn.jpg` the cock on the scooter before sunrise; `animals-foxes.jpg` flying foxes over their tree at Bang Khla, `-foxes-day` asleep in it; `-town` swallows on the wires of Lampang, `-town-flock` the same before sunset, over the roofs; `shots/animals-1.jpg` the bats leaving Khao Luk Chang at dusk; `-2.jpg` fireflies on the bank at Amphawa; `-3.jpg` in the reef of Ko Tao, close enough to touch. `animals-temple.jpg`, `-squirrel`, `-swallows`, `-roost`, `-whaleshark`, `-lopburi`, `-turtle` and `-buffalo` are told of above. Other good ones: the monitor before the swan boats of Lumphini in the morning; swallows on the wires of Si Lom under a red sky.

**The troop on the move:** `animals-feast.jpg` the fruit of Sam Yot at half past four, `animals-bedtime.jpg` the same evening on the way up to the roofs. Pictures of moving animals: `animals.hold.still = true` stops them where they are. When measuring by calling `update()` in a loop: the call after `setHour()` waits about five seconds for the new sky on a computer without a graphics card, and `gl.finish()` doubles the time; neither is ours.

**The elephants' evening bath** (16:00 to 18:15): a place of its own, `js/th/elephant-river` (rail, shelter, food, board, no tall grass on the bank), in a bend of the Mae Taeng; the herd of `sites.js` stands beside it. River and meadow are of the open map, the camp is made up. Nobody rides, no chains, the calf never leaves her. `animals-bath.jpg`: 17:24, sun behind the bank. The other camps (Mae Wang, Hang Chat, Khwae Noi) go into their rivers too if `ford()` finds one within 150 m; none of them has been looked at, and they have no rail, so tall grass may hide the bath there. Rings are cut off where a second animal's rings begin; the mist is soft discs, one sees them against a dark wood from very near.

**Mud of the wallows** (`js/th/buffalo-wallow/mud.js`, `P.skin(MUD)`): one uneven sheet from the water into the field, wet by its height over the water, with hoofprints and a ragged edge (`animals-suphan.jpg`). A shoe sinks 5 cm into it.

**Bats asleep** (`sleeper.js`, `animals-bats-near.jpg`): the two nearest within three metres have a face and folded wings.

**The buffalo wallow:** `js/th/buffalo-wallow`, a mud hole by a road in the rice plain east of Chiang Mai (the hole is made up, road and fields are the map's). Its herd is a site with `one` and `mire` (how far from the middle they lie, metres) in `sites.js`: six buffalo, two of them calves, lie in it round the middle with their heads outward from about ten to four, and graze round it before and after. Five egrets belong to them, one to each back; the others stand on the rim. `animals-wallow.jpg`. Another wallow: a second place of this kind and a line in `sites.js`; the surface is 0.20 m over the floor (`life.js` counts on it). A second one is `js/th/buffalo-wallow-suphan`, by a bend of a country road north-west of Suphan Buri, with a hut and seven buffalo (`animals-suphan.jpg`, 15:12); it digs with `dig()` of the first. Before one digs into a field: some stand under water (`land.flood(x, z)`), and pads leave islands in them. `pool()` of js/th/pads.js answers null in the page there, so whoever walks into the hole does not splash.

**Nakhon Sawan:** nothing was wrong with the roost, the workshop had no map of the town. With `tools/dev/setup.sh` of December (the server fetches what the samples lack) 2,400 swallows come down on the wires of Sawanwithi Road: `animals-sawan.jpg`, 18:16.
